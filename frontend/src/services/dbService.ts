import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  UserProfile,
  Farm,
  Crop,
  Expense,
  SaleRevenue,
  AgriculturalAnnouncement,
  SystemAuditLog,
  CropStage,
} from '../types';
import {
  initialProfiles,
  initialFarms,
  initialCrops,
  initialExpenses,
  initialSales,
  initialAnnouncements,
  initialAuditLogs,
} from '../data/mockData';

// ─────────────────────────────────────────────────────────────────────────────
//  GENERIC LOCAL-STORAGE HELPERS (fallback when Supabase is not configured)
// ─────────────────────────────────────────────────────────────────────────────

function lsGet<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota errors */
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  AUTH / PROFILES
// ─────────────────────────────────────────────────────────────────────────────

export async function logoutUser(): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('[dbService] Supabase signOut warning:', e);
    }
  }
}

/**
 * Option 2: Supabase Auth Email + Password login (with private Admin login fallback).
 */
export async function loginWithEmail(
  identifier: string,
  password: string
): Promise<{ profile: UserProfile | null; error?: string }> {
  const cleanId = identifier.trim();
  const cleanPassword = password.trim();

  // 1. When non-email identifier (mobile number) is entered:
  //    a) Check private server-side Admin authentication
  //    b) Look up farmer's linked email in profiles and authenticate via Supabase Auth
  //    c) Fall back to legacy mobile + password lookup if no email is linked
  if (!cleanId.includes('@')) {
    const cleanMobile = cleanId.replace(/\D/g, '');
    try {
      const adminRes = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: cleanMobile, password: cleanPassword }),
      });
      if (adminRes.ok) {
        const data = await adminRes.json();
        if (data?.authenticated && data.profile) {
          return { profile: data.profile as UserProfile };
        }
      }
    } catch {
      // Ignore if /api/admin-login is unavailable locally
    }

    if (cleanMobile.length < 10) {
      return { profile: null, error: 'Please enter a valid email address or 10-digit mobile number.' };
    }

    if (isSupabaseConfigured()) {
      try {
        const { data: mobileProfile } = await supabase
          .from('profiles')
          .select('*')
          .eq('mobile', cleanMobile)
          .neq('role', 'admin')
          .maybeSingle();

        if (mobileProfile?.email) {
          const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
            email: String(mobileProfile.email).toLowerCase(),
            password: cleanPassword,
          });
          if (!authErr && authData.user) {
            const mapped = mapProfile(mobileProfile as Record<string, unknown>);
            return { profile: mapped };
          }
          if (authErr) {
            return { profile: null, error: authErr.message };
          }
        }
      } catch (e) {
        console.warn('[dbService] Mobile-to-email lookup warning:', e);
      }
    }

    const legacyProfile = await loginFarmer(cleanMobile, cleanPassword);
    if (legacyProfile) {
      return { profile: legacyProfile };
    }

    return { profile: null, error: 'Invalid mobile number or password.' };
  }

  const cleanEmail = cleanId.toLowerCase();

  if (!isSupabaseConfigured()) {
    return { profile: null, error: 'Supabase is not configured.' };
  }

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password: cleanPassword,
  });

  if (authError || !authData.user) {
    return { profile: null, error: authError?.message || 'Invalid email or password.' };
  }

  const authUser = authData.user;

  // Fetch matching profile row by auth.uid()
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (existingProfile) {
    const mapped = mapProfile(existingProfile as Record<string, unknown>);
    lsSet('kisan_profiles', [
      mapped,
      ...lsGet<UserProfile[]>('kisan_profiles', initialProfiles).filter((p) => p.id !== mapped.id),
    ]);
    return { profile: mapped };
  }

  // If user confirmed email and is signing in for the first time, create their profile from metadata
  const meta = (authUser.user_metadata || {}) as Record<string, any>;
  const newProfile: UserProfile = {
    id: authUser.id,
    name: meta.name || cleanEmail.split('@')[0],
    nameTe: meta.nameTe || meta.name || cleanEmail.split('@')[0],
    role: 'farmer',
    mobile: meta.mobile || '',
    email: cleanEmail,
    state: 'Andhra Pradesh',
    district: meta.district || 'Guntur',
    village: meta.village || 'గ్రామం',
    language: meta.language || 'te',
    preferredMode: 'simple',
    avatarUrl: '',
  };

  await supabase.from('profiles').upsert(profileToDb(newProfile));
  return { profile: newProfile };
}

/**
 * Option 2: Register a new farmer using Supabase Auth (Email + Password).
 * Uses authData.user.id so auth.uid()::text matches RLS policies in schema.sql.
 */
export async function registerWithEmail(params: {
  email: string;
  password: string;
  name: string;
  nameTe: string;
  mobile: string;
  district: string;
  village: string;
  language: 'te' | 'en';
  farm?: Omit<Farm, 'id' | 'userId'>;
  crop?: Omit<Crop, 'id' | 'farmId'>;
}): Promise<{
  success: boolean;
  requiresEmailConfirmation?: boolean;
  profile?: UserProfile;
  farm?: Farm;
  crop?: Crop;
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: 'Supabase is not configured.' };
  }

  const cleanEmail = params.email.trim().toLowerCase();
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: cleanEmail,
    password: params.password.trim(),
    options: {
      data: {
        name: params.name.trim(),
        nameTe: params.nameTe.trim() || params.name.trim(),
        mobile: params.mobile.replace(/\D/g, ''),
        district: params.district,
        village: params.village.trim() || 'గ్రామం',
        language: params.language,
      },
    },
  });

  if (authError || !authData.user) {
    return { success: false, error: authError?.message || 'Registration failed.' };
  }

  const userId = authData.user.id;
  const profile: UserProfile = {
    id: userId,
    name: params.name.trim(),
    nameTe: params.nameTe.trim() || params.name.trim(),
    role: 'farmer',
    mobile: params.mobile.replace(/\D/g, ''),
    email: cleanEmail,
    state: 'Andhra Pradesh',
    district: params.district,
    village: params.village.trim() || 'గ్రామం',
    language: params.language,
    preferredMode: 'simple',
    avatarUrl: '',
  };

  // If Supabase requires email confirmation before issuing a session, inform the user cleanly
  if (!authData.session) {
    return {
      success: true,
      requiresEmailConfirmation: true,
      profile,
    };
  }

  const { error: profErr } = await supabase.from('profiles').upsert(profileToDb(profile));
  if (profErr) {
    return { success: false, error: profErr.message };
  }

  let createdFarm: Farm | undefined;
  let createdCrop: Crop | undefined;

  if (params.farm) {
    createdFarm = { ...params.farm, id: `farm-${Date.now()}`, userId };
    await supabase.from('farms').upsert(farmToDb(createdFarm));
  }

  if (params.crop && createdFarm) {
    createdCrop = { ...params.crop, id: `crop-${Date.now()}`, farmId: createdFarm.id };
    await supabase.from('crops').upsert(cropToDb(createdCrop));
  }

  return {
    success: true,
    requiresEmailConfirmation: false,
    profile,
    farm: createdFarm,
    crop: createdCrop,
  };
}

/**
 * Authenticate a farmer by mobile + PIN.
 * Tries Supabase first if available; safely falls back to local storage
 * if Supabase errors out or is unreachable.
 */
export async function loginFarmer(
  mobile: string,
  pin: string
): Promise<UserProfile | null> {
  const cleanMobile = mobile.replace(/\D/g, '');
  const cleanSecret = pin.trim();

  // 1. Check private server-side Admin authentication first
  try {
    const adminRes = await fetch('/api/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: cleanMobile, password: cleanSecret }),
    });
    if (adminRes.ok) {
      const data = await adminRes.json();
      if (data?.authenticated && data.profile) {
        return data.profile as UserProfile;
      }
    }
  } catch {
    // Ignore if /api/admin-login is unavailable locally
  }

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('mobile', cleanMobile)
        .eq('pin', cleanSecret)
        .neq('role', 'admin')
        .maybeSingle();

      if (!error && data) {
        return mapProfile(data as Record<string, unknown>);
      }
    } catch (e) {
      console.warn('[dbService] Supabase login error, falling back to local profiles:', e);
    }
  }

  // Fallback: search in-memory / localStorage non-admin profiles
  const profiles = lsGet<UserProfile[]>('kisan_profiles', initialProfiles);
  const localMatch =
    profiles.find(
      (p) =>
        p.role !== 'admin' &&
        p.mobile.replace(/\D/g, '') === cleanMobile &&
        (p.pin || '1234') === cleanSecret
    ) ?? null;

  // Auto-heal: if matched locally (e.g. registered before the Supabase column-mapping fix),
  // persist it into Supabase immediately so future logins work everywhere.
  if (localMatch && isSupabaseConfigured()) {
    try {
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('mobile', cleanMobile)
        .maybeSingle();

      if (!existing) {
        await supabase.from('profiles').insert(profileToDb(localMatch));
        const localFarms = lsGet<Farm[]>('kisan_farms', initialFarms).filter(
          (f) => f.userId === localMatch.id
        );
        for (const f of localFarms) {
          await supabase.from('farms').upsert(farmToDb(f));
        }
        const farmIds = new Set(localFarms.map((f) => f.id));
        const localCrops = lsGet<Crop[]>('kisan_crops', initialCrops).filter((c) =>
          farmIds.has(c.farmId)
        );
        for (const c of localCrops) {
          await supabase.from('crops').upsert(cropToDb(c));
        }
      }
    } catch (err) {
      console.warn('[dbService] Auto-heal Supabase sync error:', err);
    }
  }

  return localMatch;
}

/**
 * Register a new farmer profile + optionally seed their first farm & crop.
 * Saves to localStorage immediately AND persists to Supabase with proper snake_case mapping.
 */
export async function registerFarmer(
  profile: UserProfile,
  farm?: Farm,
  crop?: Crop
): Promise<{ success: boolean; error?: string }> {
  const cleanMobile = profile.mobile.replace(/\D/g, '');

  // 1. Check Supabase for duplicate mobile number first (source of truth)
  if (isSupabaseConfigured()) {
    try {
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('mobile', cleanMobile)
        .maybeSingle();

      if (existing) {
        return { success: false, error: 'Mobile number already registered.' };
      }
    } catch (err) {
      console.warn('[dbService] Supabase duplicate check warning:', err);
    }
  }

  // 2. Always persist to localStorage for instant local reliability
  const localProfiles = lsGet<UserProfile[]>('kisan_profiles', initialProfiles);
  const updatedProfiles = [
    profile,
    ...localProfiles.filter((p) => p.id !== profile.id && p.mobile.replace(/\D/g, '') !== cleanMobile),
  ];
  lsSet('kisan_profiles', updatedProfiles);

  if (farm) {
    const farms = lsGet<Farm[]>('kisan_farms', initialFarms);
    lsSet('kisan_farms', [farm, ...farms.filter((f) => f.id !== farm.id)]);
  }
  if (crop) {
    const crops = lsGet<Crop[]>('kisan_crops', initialCrops);
    lsSet('kisan_crops', [crop, ...crops.filter((c) => c.id !== crop.id)]);
  }

  // 3. Persist to Supabase and surface any real insert error
  if (isSupabaseConfigured()) {
    try {
      const { error: profErr } = await supabase.from('profiles').insert(profileToDb(profile));
      if (profErr) {
        console.warn('[dbService] Supabase profile insert failed:', profErr.message);
        return { success: false, error: profErr.message };
      }
      if (farm) {
        const { error: farmErr } = await supabase.from('farms').insert(farmToDb(farm));
        if (farmErr) console.warn('[dbService] Supabase farm insert failed:', farmErr.message);
      }
      if (crop) {
        const { error: cropErr } = await supabase.from('crops').insert(cropToDb(crop));
        if (cropErr) console.warn('[dbService] Supabase crop insert failed:', cropErr.message);
      }
    } catch (err: any) {
      console.warn('[dbService] Supabase sync deferred (local saved):', err);
      return { success: false, error: err?.message || 'Database connection failed.' };
    }
  }

  return { success: true };
}

/**
 * Syncs any locally saved non-admin farmer profiles that are missing from Supabase.
 */
export async function syncLocalProfilesToSupabase(): Promise<number> {
  if (!isSupabaseConfigured()) return 0;
  try {
    const localProfiles = lsGet<UserProfile[]>('kisan_profiles', []);
    if (localProfiles.length === 0) return 0;

    const { data: dbRows, error } = await supabase.from('profiles').select('mobile');
    if (error) return 0;

    const dbMobiles = new Set((dbRows ?? []).map((r: any) => String(r.mobile || '').replace(/\D/g, '')));
    const missing = localProfiles.filter(
      (p) => p.role !== 'admin' && !dbMobiles.has(String(p.mobile || '').replace(/\D/g, ''))
    );
    if (missing.length === 0) return 0;

    const localFarms = lsGet<Farm[]>('kisan_farms', []);
    const localCrops = lsGet<Crop[]>('kisan_crops', []);
    let synced = 0;

    for (const p of missing) {
      const { error: insErr } = await supabase.from('profiles').insert(profileToDb(p));
      if (!insErr) {
        synced += 1;
        const pFarms = localFarms.filter((f) => f.userId === p.id);
        for (const f of pFarms) {
          await supabase.from('farms').upsert(farmToDb(f));
        }
        const fIds = new Set(pFarms.map((f) => f.id));
        const pCrops = localCrops.filter((c) => fIds.has(c.farmId));
        for (const c of pCrops) {
          await supabase.from('crops').upsert(cropToDb(c));
        }
      }
    }
    return synced;
  } catch (err) {
    console.warn('[dbService] syncLocalProfilesToSupabase error:', err);
    return 0;
  }
}

/** Fetch all profiles (admin view) */
export async function fetchProfiles(): Promise<UserProfile[]> {
  const local = lsGet<UserProfile[]>('kisan_profiles', initialProfiles);
  if (!isSupabaseConfigured()) {
    return local;
  }
  try {
    const { data, error } = await supabase.from('profiles').select('*');
    if (error || !data || data.length === 0) return local;

    // Merge Supabase profiles with local ones, preferring latest
    const localMap = new Map(local.map(p => [p.id, p]));
    (data as Record<string, unknown>[]).map(mapProfile).forEach(p => localMap.set(p.id, p));
    return Array.from(localMap.values());
  } catch {
    return local;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  FARMS
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchFarms(userId: string, isAdmin = false): Promise<Farm[]> {
  if (!isSupabaseConfigured()) {
    const all = lsGet<Farm[]>('kisan_farms', initialFarms);
    return isAdmin ? all : all.filter((f) => f.userId === userId);
  }

  let query = supabase.from('farms').select('*');
  if (!isAdmin) query = query.eq('user_id', userId);

  const { data, error } = await query;
  if (error) {
    const all = lsGet<Farm[]>('kisan_farms', initialFarms);
    return isAdmin ? all : all.filter((f) => f.userId === userId);
  }
  // Map snake_case to camelCase
  return (data ?? []).map(mapFarm);
}

export async function addFarm(farm: Farm): Promise<void> {
  if (!isSupabaseConfigured()) {
    const farms = lsGet<Farm[]>('kisan_farms', initialFarms);
    farms.push(farm);
    lsSet('kisan_farms', farms);
    return;
  }
  await supabase.from('farms').insert(farmToDb(farm));
}

// ─────────────────────────────────────────────────────────────────────────────
//  CROPS
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchCrops(farmIds: string[], isAdmin = false): Promise<Crop[]> {
  if (!isSupabaseConfigured()) {
    const all = lsGet<Crop[]>('kisan_crops', initialCrops);
    return isAdmin ? all : all.filter((c) => farmIds.includes(c.farmId));
  }

  let query = supabase.from('crops').select('*');
  if (!isAdmin && farmIds.length > 0) {
    query = query.in('farm_id', farmIds);
  }

  const { data, error } = await query;
  if (error) {
    const all = lsGet<Crop[]>('kisan_crops', initialCrops);
    return isAdmin ? all : all.filter((c) => farmIds.includes(c.farmId));
  }
  return (data ?? []).map(mapCrop);
}

export async function addCrop(crop: Crop): Promise<void> {
  if (!isSupabaseConfigured()) {
    const crops = lsGet<Crop[]>('kisan_crops', initialCrops);
    crops.push(crop);
    lsSet('kisan_crops', crops);
    return;
  }
  await supabase.from('crops').insert(cropToDb(crop));
}

export async function updateCropStage(cropId: string, stage: CropStage, stageProgress: number): Promise<void> {
  if (!isSupabaseConfigured()) {
    const crops = lsGet<Crop[]>('kisan_crops', initialCrops);
    const updated = crops.map((c) =>
      c.id === cropId ? { ...c, stage, stageProgress } : c
    );
    lsSet('kisan_crops', updated);
    return;
  }
  await supabase.from('crops').update({ stage, stage_progress: stageProgress }).eq('id', cropId);
}

/**
 * Marks a harvested crop as 'completed' so it is removed from the active crop list
 * while preserving all linked expenses and sales in the Finance module.
 */
export async function updateCropStatus(
  cropId: string,
  status: 'active' | 'harvested' | 'completed'
): Promise<void> {
  const crops = lsGet<Crop[]>('kisan_crops', initialCrops);
  const updated = crops.map((c) =>
    c.id === cropId
      ? {
          ...c,
          status,
          ...(status === 'completed' ? { stage: 'sold' as CropStage, stageProgress: 100 } : {}),
        }
      : c
  );
  lsSet('kisan_crops', updated);

  if (!isSupabaseConfigured()) return;
  await supabase
    .from('crops')
    .update(
      status === 'completed'
        ? { status, stage: 'sold', stage_progress: 100 }
        : { status }
    )
    .eq('id', cropId);
}

// ─────────────────────────────────────────────────────────────────────────────
//  EXPENSES
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchExpenses(farmIds: string[], isAdmin = false): Promise<Expense[]> {
  if (!isSupabaseConfigured()) {
    const all = lsGet<Expense[]>('kisan_expenses', initialExpenses);
    return isAdmin ? all : all.filter((e) => farmIds.includes(e.farmId));
  }

  let query = supabase.from('expenses').select('*').order('date', { ascending: false });
  if (!isAdmin && farmIds.length > 0) {
    query = query.in('farm_id', farmIds);
  }

  const { data, error } = await query;
  if (error) {
    const all = lsGet<Expense[]>('kisan_expenses', initialExpenses);
    return isAdmin ? all : all.filter((e) => farmIds.includes(e.farmId));
  }
  return (data ?? []).map(mapExpense);
}

export async function addExpense(expense: Expense): Promise<void> {
  if (!isSupabaseConfigured()) {
    const expenses = lsGet<Expense[]>('kisan_expenses', initialExpenses);
    expenses.unshift(expense);
    lsSet('kisan_expenses', expenses);
    return;
  }
  await supabase.from('expenses').insert(expenseToDb(expense));
}

export async function deleteExpense(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const expenses = lsGet<Expense[]>('kisan_expenses', initialExpenses);
    lsSet('kisan_expenses', expenses.filter((e) => e.id !== id));
    return;
  }
  await supabase.from('expenses').delete().eq('id', id);
}

// ─────────────────────────────────────────────────────────────────────────────
//  SALES
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchSales(cropIds: string[], isAdmin = false): Promise<SaleRevenue[]> {
  if (!isSupabaseConfigured()) {
    const all = lsGet<SaleRevenue[]>('kisan_sales', initialSales);
    return isAdmin ? all : all.filter((s) => cropIds.includes(s.cropId));
  }

  let query = supabase.from('sales').select('*').order('sale_date', { ascending: false });
  if (!isAdmin && cropIds.length > 0) {
    query = query.in('crop_id', cropIds);
  }

  const { data, error } = await query;
  if (error) {
    const all = lsGet<SaleRevenue[]>('kisan_sales', initialSales);
    return isAdmin ? all : all.filter((s) => cropIds.includes(s.cropId));
  }
  return (data ?? []).map(mapSale);
}

export async function addSale(sale: SaleRevenue): Promise<void> {
  if (!isSupabaseConfigured()) {
    const sales = lsGet<SaleRevenue[]>('kisan_sales', initialSales);
    sales.unshift(sale);
    lsSet('kisan_sales', sales);
    return;
  }
  await supabase.from('sales').insert(saleToDb(sale));
}

// ─────────────────────────────────────────────────────────────────────────────
//  ANNOUNCEMENTS
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchAnnouncements(): Promise<AgriculturalAnnouncement[]> {
  if (!isSupabaseConfigured()) {
    return lsGet('kisan_announcements', initialAnnouncements);
  }

  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('date', { ascending: false });

  if (error) return lsGet('kisan_announcements', initialAnnouncements);
  return (data ?? []).map(mapAnnouncement);
}

export async function publishAnnouncement(ann: AgriculturalAnnouncement): Promise<void> {
  if (!isSupabaseConfigured()) {
    const anns = lsGet<AgriculturalAnnouncement[]>('kisan_announcements', initialAnnouncements);
    anns.unshift(ann);
    lsSet('kisan_announcements', anns);
    return;
  }
  await supabase.from('announcements').insert(announcementToDb(ann));
}

// ─────────────────────────────────────────────────────────────────────────────
//  AUDIT LOGS
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchAuditLogs(): Promise<SystemAuditLog[]> {
  if (!isSupabaseConfigured()) {
    return lsGet('kisan_audit', initialAuditLogs);
  }

  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(100);

  if (error) return lsGet('kisan_audit', initialAuditLogs);
  return (data ?? []).map(mapAuditLog);
}

export async function appendAuditLog(log: SystemAuditLog): Promise<void> {
  if (!isSupabaseConfigured()) {
    const logs = lsGet<SystemAuditLog[]>('kisan_audit', initialAuditLogs);
    logs.unshift(log);
    lsSet('kisan_audit', logs);
    return;
  }
  await supabase.from('audit_logs').insert(auditLogToDb(log));
}

// ─────────────────────────────────────────────────────────────────────────────
//  MAPPERS  (DB snake_case  ↔  App camelCase)
// ─────────────────────────────────────────────────────────────────────────────

function mapProfile(r: Record<string, unknown>): UserProfile {
  return {
    id: r.id as string,
    name: (r.name ?? '') as string,
    nameTe: (r.name_te ?? r.nameTe ?? r.name ?? '') as string,
    role: ((r.role as UserProfile['role']) || 'farmer'),
    mobile: String(r.mobile ?? ''),
    email: (r.email ?? undefined) as string | undefined,
    state: (r.state ?? 'Andhra Pradesh') as string,
    district: (r.district ?? 'Guntur') as string,
    village: (r.village ?? '') as string,
    language: ((r.language as UserProfile['language']) || 'te'),
    preferredMode: ((r.preferred_mode ?? r.preferredMode ?? 'simple') as UserProfile['preferredMode']),
    avatarUrl: (r.avatar_url ?? r.avatarUrl ?? '') as string,
    pin: (r.pin ?? undefined) as string | undefined,
  };
}

function profileToDb(p: UserProfile): Record<string, unknown> {
  return {
    id: p.id,
    name: p.name,
    name_te: p.nameTe,
    role: p.role,
    mobile: p.mobile,
    email: p.email ?? null,
    state: p.state,
    district: p.district,
    village: p.village,
    language: p.language,
    preferred_mode: p.preferredMode,
    avatar_url: p.avatarUrl || '',
    pin: p.pin ?? null,
  };
}

function mapFarm(r: Record<string, unknown>): Farm {
  return {
    id: r.id as string,
    userId: (r.user_id ?? r.userId) as string,
    name: r.name as string,
    nameTe: (r.name_te ?? r.nameTe ?? '') as string,
    village: r.village as string,
    district: r.district as string,
    totalArea: Number(r.total_area ?? r.totalArea ?? 0),
    soilType: (r.soil_type ?? r.soilType ?? '') as string,
    soilTypeTe: (r.soil_type_te ?? r.soilTypeTe ?? '') as string,
    irrigationSource: (r.irrigation_source ?? r.irrigationSource ?? '') as string,
    irrigationSourceTe: (r.irrigation_source_te ?? r.irrigationSourceTe ?? '') as string,
    imageUrl: (r.image_url ?? r.imageUrl ?? '') as string,
  };
}

function farmToDb(f: Farm): Record<string, unknown> {
  return {
    id: f.id,
    user_id: f.userId,
    name: f.name,
    name_te: f.nameTe,
    village: f.village,
    district: f.district,
    total_area: f.totalArea,
    soil_type: f.soilType,
    soil_type_te: f.soilTypeTe,
    irrigation_source: f.irrigationSource,
    irrigation_source_te: f.irrigationSourceTe,
    image_url: f.imageUrl,
  };
}

function mapCrop(r: Record<string, unknown>): Crop {
  return {
    id: r.id as string,
    farmId: (r.farm_id ?? r.farmId) as string,
    cropType: (r.crop_type ?? r.cropType) as Crop['cropType'],
    name: r.name as string,
    nameTe: (r.name_te ?? r.nameTe ?? '') as string,
    variety: (r.variety ?? '') as string,
    cultivationArea: Number(r.cultivation_area ?? r.cultivationArea ?? 0),
    sowingDate: (r.sowing_date ?? r.sowingDate ?? '') as string,
    expectedHarvestDate: (r.expected_harvest_date ?? r.expectedHarvestDate ?? '') as string,
    stage: (r.stage ?? 'sowing') as Crop['stage'],
    stageProgress: Number(r.stage_progress ?? r.stageProgress ?? 0),
    imageUrl: (r.image_url ?? r.imageUrl ?? '') as string,
    expectedYieldQuintals: Number(r.expected_yield_quintals ?? r.expectedYieldQuintals ?? 0),
    actualHarvestQuintals: r.actual_harvest_quintals != null
      ? Number(r.actual_harvest_quintals)
      : undefined,
    status: (r.status ?? 'active') as Crop['status'],
  };
}

function cropToDb(c: Crop): Record<string, unknown> {
  return {
    id: c.id,
    farm_id: c.farmId,
    crop_type: c.cropType,
    name: c.name,
    name_te: c.nameTe,
    variety: c.variety,
    cultivation_area: c.cultivationArea,
    sowing_date: c.sowingDate,
    expected_harvest_date: c.expectedHarvestDate,
    stage: c.stage,
    stage_progress: c.stageProgress,
    image_url: c.imageUrl,
    expected_yield_quintals: c.expectedYieldQuintals,
    actual_harvest_quintals: c.actualHarvestQuintals ?? null,
    status: c.status,
  };
}

function mapExpense(r: Record<string, unknown>): Expense {
  return {
    id: r.id as string,
    farmId: (r.farm_id ?? r.farmId) as string,
    cropId: (r.crop_id ?? r.cropId ?? undefined) as string | undefined,
    category: (r.category ?? 'other') as Expense['category'],
    title: r.title as string,
    titleTe: (r.title_te ?? r.titleTe ?? '') as string,
    amount: Number(r.amount ?? 0),
    date: r.date as string,
    notes: (r.notes ?? undefined) as string | undefined,
  };
}

function expenseToDb(e: Expense): Record<string, unknown> {
  return {
    id: e.id,
    farm_id: e.farmId,
    crop_id: e.cropId ?? null,
    category: e.category,
    title: e.title,
    title_te: e.titleTe,
    amount: e.amount,
    date: e.date,
    notes: e.notes ?? null,
  };
}

function mapSale(r: Record<string, unknown>): SaleRevenue {
  return {
    id: r.id as string,
    cropId: (r.crop_id ?? r.cropId) as string,
    cropName: (r.crop_name ?? r.cropName ?? '') as string,
    cropNameTe: (r.crop_name_te ?? r.cropNameTe ?? '') as string,
    quantityQuintals: Number(r.quantity_quintals ?? r.quantityQuintals ?? 0),
    pricePerQuintal: Number(r.price_per_quintal ?? r.pricePerQuintal ?? 0),
    totalAmount: Number(r.total_amount ?? r.totalAmount ?? 0),
    buyer: (r.buyer ?? '') as string,
    market: (r.market ?? '') as string,
    saleDate: (r.sale_date ?? r.saleDate ?? '') as string,
    notes: (r.notes ?? undefined) as string | undefined,
  };
}

function saleToDb(s: SaleRevenue): Record<string, unknown> {
  return {
    id: s.id,
    crop_id: s.cropId,
    crop_name: s.cropName,
    crop_name_te: s.cropNameTe,
    quantity_quintals: s.quantityQuintals,
    price_per_quintal: s.pricePerQuintal,
    total_amount: s.totalAmount,
    buyer: s.buyer,
    market: s.market,
    sale_date: s.saleDate,
    notes: s.notes ?? null,
  };
}

function mapAnnouncement(r: Record<string, unknown>): AgriculturalAnnouncement {
  return {
    id: r.id as string,
    title: r.title as string,
    titleTe: (r.title_te ?? r.titleTe ?? '') as string,
    content: r.content as string,
    contentTe: (r.content_te ?? r.contentTe ?? '') as string,
    date: r.date as string,
    author: r.author as string,
    severity: (r.severity ?? 'normal') as AgriculturalAnnouncement['severity'],
    active: Boolean(r.active ?? true),
  };
}

function announcementToDb(a: AgriculturalAnnouncement): Record<string, unknown> {
  return {
    id: a.id,
    title: a.title,
    title_te: a.titleTe,
    content: a.content,
    content_te: a.contentTe,
    date: a.date,
    author: a.author,
    severity: a.severity,
    active: a.active,
  };
}

function mapAuditLog(r: Record<string, unknown>): SystemAuditLog {
  return {
    id: r.id as string,
    timestamp: r.timestamp as string,
    user: r.user as string,
    action: r.action as string,
    status: (r.status ?? 'SUCCESS') as SystemAuditLog['status'],
    details: r.details as string,
  };
}

function auditLogToDb(l: SystemAuditLog): Record<string, unknown> {
  return {
    id: l.id,
    timestamp: l.timestamp,
    user: l.user,
    action: l.action,
    status: l.status,
    details: l.details,
  };
}

