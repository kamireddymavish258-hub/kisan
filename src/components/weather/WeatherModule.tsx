import React, { useState } from 'react';
import {
  CloudSun,
  Droplets,
  Wind,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Volume2,
  Calendar,
  Compass,
  MapPin,
  Navigation,
  Thermometer,
  Eye
} from 'lucide-react';
import { Language, WeatherForecast } from '../../types';
import { translations } from '../../i18n/translations';
import { AP_DISTRICT_COORDS, requestGpsLocation, GpsLocation } from '../../services/weatherService';
import { speakText } from '../../services/speechService';

interface WeatherModuleProps {
  weather: WeatherForecast;
  selectedDistrict: string;
  onDistrictChange: (district: string) => void;
  onRefreshWeather: () => void;
  onGpsLocation?: (loc: GpsLocation) => void;
  isLoading: boolean;
  lang: Language;
}

export const WeatherModule: React.FC<WeatherModuleProps> = ({
  weather,
  selectedDistrict,
  onDistrictChange,
  onRefreshWeather,
  onGpsLocation,
  isLoading,
  lang
}) => {
  const t = translations[lang];
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [gpsInfo, setGpsInfo] = useState<GpsLocation | null>(null);
  const [gpsError, setGpsError] = useState<string>('');

  const handleGps = async () => {
    setGpsStatus('loading');
    setGpsError('');
    try {
      const loc = await requestGpsLocation();
      setGpsInfo(loc);
      setGpsStatus('success');
      if (onGpsLocation) onGpsLocation(loc);
    } catch (err: any) {
      setGpsStatus('error');
      setGpsError(err.message || 'Could not get location');
    }
  };

  const handleSpeak = (text: string) => speakText(text, lang);

  const severityStyle = (sev: string) => {
    if (sev === 'alert')   return 'bg-rose-50   border-rose-200   text-rose-950   border-l-4 border-l-rose-500';
    if (sev === 'warning') return 'bg-amber-50  border-amber-200  text-amber-950  border-l-4 border-l-amber-500';
    return                        'bg-emerald-50 border-emerald-200 text-emerald-950 border-l-4 border-l-emerald-500';
  };

  const weatherIcon = weather.weatherCode >= 95 ? '⛈️'
    : weather.weatherCode >= 80 ? '🌧️'
    : weather.weatherCode >= 61 ? '🌧️'
    : weather.weatherCode >= 51 ? '🌦️'
    : weather.weatherCode >= 45 ? '🌫️'
    : weather.weatherCode === 3 ? '☁️'
    : weather.weatherCode <= 2  ? (weather.currentTemp >= 36 ? '🔆' : '☀️')
    : '🌤️';

  const sortedDistricts = Object.keys(AP_DISTRICT_COORDS).sort();

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-14">

      {/* Top Header & Controls */}
      <div className="glass-panel p-6 sm:p-7 flex flex-col md:flex-row md:items-start justify-between gap-5 shadow-md">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-xl shadow-xs">🌦️</div>
            <h2 className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">{t.weatherTitle}</h2>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-500">{t.weatherSubtitle}</p>

          {/* GPS info strip */}
          {gpsStatus === 'success' && gpsInfo && (
            <div className="mt-2.5 flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs font-bold text-emerald-900">
              <Navigation className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
              <span>
                📍 GPS: {gpsInfo.lat.toFixed(5)}°N, {gpsInfo.lon.toFixed(5)}°E &nbsp;•&nbsp; ±{gpsInfo.accuracy}m accuracy
                &nbsp;→ Nearest: <strong>{gpsInfo.nearestDistrict}</strong>
              </span>
            </div>
          )}
          {gpsStatus === 'error' && (
            <div className="mt-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              ⚠️ GPS Error: {gpsError}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* GPS Location Button */}
          <button
            onClick={handleGps}
            disabled={gpsStatus === 'loading'}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-black border transition-all cursor-pointer shadow-sm ${
              gpsStatus === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-800/20'
                : 'bg-gradient-to-r from-sky-50 to-blue-50 text-sky-900 border-sky-300 hover:border-sky-500 hover:bg-sky-100'
            } disabled:opacity-60`}
            title="Use device GPS for exact-location weather"
          >
            {gpsStatus === 'loading'
              ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              : <Navigation className="w-3.5 h-3.5" />
            }
            <span>
              {gpsStatus === 'loading'
                ? (lang === 'te' ? 'GPS లొకేషన్ తీసుకుంటోంది...' : 'Getting GPS...')
                : gpsStatus === 'success'
                ? (lang === 'te' ? '✓ నా స్థలం' : '✓ My Location')
                : (lang === 'te' ? '📡 నా స్థలం వాడు' : '📡 Use My Location')
              }
            </span>
          </button>

          {/* District Dropdown - All 26 districts */}
          <div className="flex items-center gap-2 bg-emerald-50/90 px-3 py-2 rounded-2xl border border-emerald-200 shadow-xs">
            <Compass className="w-4 h-4 text-emerald-800 flex-shrink-0" />
            <label className="text-xs font-black text-emerald-950 whitespace-nowrap">{t.weatherDistrict}:</label>
            <select
              value={selectedDistrict}
              onChange={(e) => {
                setGpsStatus('idle');
                setGpsInfo(null);
                onDistrictChange(e.target.value);
              }}
              className="bg-white border border-emerald-300 text-emerald-950 font-black text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-600 shadow-xs max-w-[200px]"
            >
              {sortedDistricts.map((d) => (
                <option key={d} value={d}>
                  {d} — {AP_DISTRICT_COORDS[d].nameTe}
                </option>
              ))}
            </select>
          </div>

          {/* Refresh */}
          <button
            onClick={onRefreshWeather}
            disabled={isLoading}
            className="p-2.5 bg-gradient-to-r from-emerald-900 to-emerald-800 hover:from-emerald-800 hover:to-emerald-700 text-white rounded-2xl shadow-md shadow-emerald-950/20 transition-all flex items-center justify-center disabled:opacity-50 active:scale-95 cursor-pointer"
            title="Refresh Live Weather"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Weather Hero Card */}
      <div className="kisan-hero-card p-6 sm:p-9 relative overflow-hidden shadow-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">

          <div className="flex items-center gap-6">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/25 flex items-center justify-center text-5xl sm:text-6xl shadow-2xl animate-float flex-shrink-0">
              {weatherIcon}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="badge-kisan badge-live text-xs shadow-xs">
                  ● {weather.isLive ? 'LIVE OPEN-METEO' : 'CACHED'}
                </span>
                <span className="text-xs text-emerald-100 font-semibold bg-white/10 px-2.5 py-0.5 rounded-full border border-white/15 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {weather.district}
                </span>
              </div>

              <div className="text-4xl sm:text-6xl font-black tracking-tight text-white drop-shadow-md">
                {weather.currentTemp}°C
              </div>

              <div className="text-base sm:text-xl font-black text-amber-300 mt-1 drop-shadow-sm">
                {lang === 'te' ? weather.conditionTe : weather.condition}
              </div>

              <div className="text-xs text-emerald-100/90 mt-1.5 font-semibold">
                {t.weatherMaxMin}: <span className="font-black text-white">{weather.maxTemp}°C / {weather.minTemp}°C</span>
              </div>

              {/* Source / coords */}
              <div className="text-[10px] font-semibold text-emerald-200/70 mt-1 flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {weather.dataSource}
              </div>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-3 gap-3 w-full md:w-auto">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 text-center min-w-[90px] shadow-sm">
              <Droplets className="w-5 h-5 mx-auto text-sky-300 mb-1" />
              <div className="text-[11px] font-bold text-emerald-100 uppercase tracking-wide">{t.weatherRainProb}</div>
              <div className="text-lg font-black mt-0.5 text-white">{weather.rainProbability}%</div>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 text-center min-w-[90px] shadow-sm">
              <Droplets className="w-5 h-5 mx-auto text-teal-300 mb-1" />
              <div className="text-[11px] font-bold text-emerald-100 uppercase tracking-wide">{t.weatherHumidity}</div>
              <div className="text-lg font-black mt-0.5 text-white">{weather.humidity}%</div>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 text-center min-w-[90px] shadow-sm">
              <Wind className="w-5 h-5 mx-auto text-amber-300 mb-1" />
              <div className="text-[11px] font-bold text-emerald-100 uppercase tracking-wide">{t.weatherWind}</div>
              <div className="text-lg font-black mt-0.5 text-white">{weather.windSpeed} km/h</div>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 text-center min-w-[90px] shadow-sm">
              <Thermometer className="w-5 h-5 mx-auto text-rose-300 mb-1" />
              <div className="text-[11px] font-bold text-emerald-100 uppercase tracking-wide">Rainfall</div>
              <div className="text-lg font-black mt-0.5 text-white">{weather.rainfall} mm</div>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 text-center min-w-[90px] shadow-sm col-span-2">
              <CloudSun className="w-5 h-5 mx-auto text-amber-300 mb-1" />
              <div className="text-[11px] font-bold text-emerald-100 uppercase tracking-wide">Last Updated</div>
              <div className="text-sm font-black mt-0.5 text-white">{weather.lastUpdated}</div>
            </div>
          </div>
        </div>

        {/* Audio readout */}
        <div className="mt-7 pt-4 border-t border-white/15 flex items-center justify-between flex-wrap gap-3">
          <span className="text-xs text-emerald-100/90 flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            {t.weatherSource} • {gpsInfo ? `GPS Exact ${gpsInfo.lat.toFixed(4)}°N` : 'District centroid coords'}
          </span>

          <button
            onClick={() => {
              const msg = lang === 'te'
                ? `${weather.district} లో ప్రస్తుత ఉష్ణోగ్రత ${weather.currentTemp} డిగ్రీలు. వర్షం అవకాశం ${weather.rainProbability} శాతం. గాలి వేగం ${weather.windSpeed} కిలోమీటర్లు. గాలిలో తేమ ${weather.humidity} శాతం.`
                : `Weather in ${weather.district}: Temperature ${weather.currentTemp}°C, ${weather.rainProbability}% rain chance, humidity ${weather.humidity}%, wind ${weather.windSpeed}km/h.`;
              handleSpeak(msg);
            }}
            className="flex items-center gap-2 text-xs font-black px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-400 text-emerald-950 transition-all duration-200 shadow-md shadow-amber-400/20 active:scale-95"
          >
            <Volume2 className="w-4 h-4" />
            <span>{lang === 'te' ? 'వాయిస్ చదువు' : 'Listen Voice'}</span>
          </button>
        </div>
      </div>

      {/* Hourly Forecast Strip */}
      <div className="glass-panel p-6 sm:p-7 shadow-md">
        <h3 className="text-lg font-black text-emerald-950 mb-3.5 flex items-center gap-2">
          <span>⏱️</span> {t.weatherHourly}
          <span className="text-xs font-semibold text-slate-500 ml-1">(Starting from current hour)</span>
        </h3>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
          {weather.hourly.map((h, i) => (
            <div
              key={i}
              className={`flex flex-col items-center p-4 rounded-2xl border min-w-[95px] text-center transition-all shadow-2xs hover:shadow-sm ${
                i === 0
                  ? 'bg-emerald-900 border-emerald-700 text-white scale-[1.04]'
                  : 'bg-white border-emerald-100 hover:border-emerald-500 hover:bg-emerald-50/50'
              }`}
            >
              <span className={`text-xs font-bold ${i === 0 ? 'text-emerald-200' : 'text-slate-500'}`}>
                {i === 0 ? 'Now' : h.time}
              </span>
              <span className="text-3xl my-2">{h.icon}</span>
              <span className={`text-base font-black ${i === 0 ? 'text-white' : 'text-emerald-950'}`}>{h.temp}°C</span>
              <span className={`text-[11px] font-black mt-1 px-2 py-0.5 rounded-md border ${
                h.rainProb >= 60 ? 'text-rose-700 bg-rose-50 border-rose-200'
                  : h.rainProb >= 30 ? 'text-amber-700 bg-amber-50 border-amber-200'
                  : 'text-sky-700 bg-sky-50 border-sky-200'
              }`}>
                💧 {h.rainProb}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 7-Day + Agricultural Advisories Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* 7-Day Extended Forecast Table */}
        <div className="lg:col-span-2 glass-panel p-6 sm:p-7 shadow-md">
          <h3 className="text-lg font-black text-emerald-950 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-700" />
            {t.weather7Day}
          </h3>

          <div className="divide-y divide-emerald-100/80">
            {weather.daily.map((day, idx) => (
              <div key={idx} className={`py-3.5 flex items-center justify-between gap-4 px-2 rounded-xl transition-colors ${idx === 0 ? 'bg-emerald-50/80' : 'hover:bg-emerald-50/40'}`}>
                <div className="w-28 flex-shrink-0">
                  <div className="font-black text-emerald-950 text-sm">
                    {lang === 'te' ? day.dayNameTe : day.dayName}
                  </div>
                  <div className="text-xs text-slate-500 font-semibold">{day.date}</div>
                </div>

                <div className="flex items-center gap-2 flex-1 justify-center flex-wrap">
                  <span className={`text-xs font-black px-3 py-1 rounded-xl border ${
                    day.rainProb >= 60 ? 'bg-sky-100 text-sky-900 border-sky-300'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  }`}>
                    {lang === 'te' ? day.conditionTe : day.condition}
                  </span>
                  <span className={`text-xs font-extrabold px-2.5 py-1 rounded-xl border ${
                    day.rainProb >= 60 ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : day.rainProb >= 30 ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-sky-50 text-sky-700 border-sky-200'
                  }`}>
                    💧 {day.rainProb}%
                  </span>
                </div>

                <div className="text-right text-sm flex-shrink-0">
                  <span className="font-black text-emerald-950">{day.maxTemp}°C</span>
                  <span className="text-slate-500 font-semibold ml-1.5">/ {day.minTemp}°C</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Agricultural Advisories */}
        <div className="space-y-4">
          <div className="glass-panel p-5 shadow-md">
            <h3 className="text-base font-black text-emerald-950 mb-3.5 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <span>{t.weatherAgriAdvisory}</span>
              <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full border border-emerald-300 ml-auto">
                {weather.advisories.length} alerts
              </span>
            </h3>

            <div className="space-y-3">
              {weather.advisories.map((adv) => (
                <div
                  key={adv.id}
                  className={`p-3.5 rounded-2xl border text-xs leading-relaxed ${severityStyle(adv.severity)}`}
                >
                  <div className="font-black text-sm mb-1.5">
                    {lang === 'te' ? adv.titleTe : adv.title}
                  </div>
                  <p className="font-medium leading-normal">
                    {lang === 'te' ? adv.messageTe : adv.message}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel-dark p-5 text-xs leading-relaxed shadow-lg">
            <div className="font-black text-amber-300 text-sm mb-2 flex items-center gap-1.5">
              🌾 {lang === 'te' ? 'ఆంధ్రప్రదేశ్ రైతు సాగు గమనిక' : 'AP Agri-Meteorological Notice'}
            </div>
            <p className="text-emerald-100 font-medium leading-normal">
              {lang === 'te'
                ? 'వ్యవసాయ శాఖ మరియు వాతావరణ విభాగం అందించే అధికారిక సమాచారం ప్రకారం పంట కోతలు, పురుగు మందుల పిచికారీ మరియు నీటి తడులను ప్లాన్ చేసుకోండి. 📡 GPS ఆధారిత లొకేషన్ ఉపయోగించి మీ పొలానికి అత్యంత ఖచ్చితమైన వాతావరణ అంచనాలు పొందండి.'
                : 'Plan chemical spraying, harvesting and irrigation operations using real-time meteorological data. Use 📡 GPS location for hyper-local weather accurate to your exact farm coordinates.'}
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
