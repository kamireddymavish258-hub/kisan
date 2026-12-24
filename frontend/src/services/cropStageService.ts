import { Crop, CropStage } from '../types';

export interface AutoStageResult {
  stage: CropStage;
  stageProgress: number;
  daysElapsed: number;
  totalDays: number;
}

/**
 * Computes the expected crop lifecycle stage and progress (%) from sowingDate
 * to expectedHarvestDate. Never regresses a crop already marked 'sold'.
 */
export function computeAutoCropStage(
  crop: Pick<Crop, 'sowingDate' | 'expectedHarvestDate' | 'stage' | 'stageProgress' | 'status'>,
  referenceDate: Date = new Date()
): AutoStageResult {
  if (crop.status === 'completed' || crop.stage === 'sold') {
    return { stage: 'sold', stageProgress: 100, daysElapsed: 0, totalDays: 0 };
  }

  const sowMs = new Date(crop.sowingDate).getTime();
  const harvestMs = new Date(crop.expectedHarvestDate).getTime();
  const nowMs = referenceDate.getTime();

  if (isNaN(sowMs) || isNaN(harvestMs) || harvestMs <= sowMs) {
    return {
      stage: crop.stage,
      stageProgress: crop.stageProgress,
      daysElapsed: 0,
      totalDays: 0,
    };
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const totalDays = Math.max(1, Math.round((harvestMs - sowMs) / msPerDay));
  const daysElapsed = Math.max(0, Math.round((nowMs - sowMs) / msPerDay));

  if (nowMs < sowMs) {
    return { stage: 'land_prep', stageProgress: 10, daysElapsed: 0, totalDays };
  }

  const rawPct = Math.round(((nowMs - sowMs) / (harvestMs - sowMs)) * 100);
  const stageProgress = Math.min(98, Math.max(15, rawPct));

  let stage: CropStage = 'sowing';
  if (stageProgress >= 85) {
    stage = 'harvesting';
  } else if (stageProgress >= 60) {
    stage = 'flowering';
  } else if (stageProgress >= 30) {
    stage = 'growing';
  }

  return { stage, stageProgress, daysElapsed, totalDays };
}
