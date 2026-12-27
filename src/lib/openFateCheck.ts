import { calculateBaziChart, generatePillarsFromSolar } from '@openfate/bazi-engine';
import type { FullChartResult } from './astroEngine';

const positions = ['year', 'month', 'day', 'hour'] as const;

// This module is loaded only on demand. It never writes to the source chart or member history.
export function compareOpenFate(chart: Pick<FullChartResult, 'input' | 'trueSolar'> & {
  bazi: { pillars: ReadonlyArray<{ gan: string; zhi: string }> };
}) {
  const { input, trueSolar: local, bazi } = chart;
  if (input.unknownTime || local.status !== 'valid' || local.locationMatch !== 'city') return null;
  const [year, month, day] = input.date.split('-').map(Number);
  const dayBoundaryMode = input.lateZiRule === 'forward' ? 'ZI_HOUR_23' : 'MIDNIGHT_00';
  const result = calculateBaziChart({
    year, month, day, hour: input.hour, minute: input.minute, second: 0,
    calendarType: input.calendar, isLeapMonth: input.calendar === 'lunar' && !!input.isLeapMonth,
    gender: input.gender, longitude: local.lon,
    // Use the original wall clock. The resolved UTC offset includes DST and any fold choice.
    timezone: local.utcOffsetMinutes / 60, dstOffset: 0, enableTrueSolarTime: true,
    dayBoundaryMode,
    daYunTimingVersion: 'DAYUN_SECOND_V2',
  });
  const pillars = positions.map((pos, i) => {
    const ours = bazi.pillars[i].gan + bazi.pillars[i].zhi;
    const theirs = result.pillars[pos]?.ganZhi;
    if (!theirs) throw new Error('Missing pillar');
    return { ours, theirs, same: ours === theirs };
  });
  const { timing, cycles, startOffset } = result.daYun;
  // A legacy fallback is not a valid second-based calculation.
  const timingValid = timing?.status === 'CALCULATED' && timing.version === 'DAYUN_SECOND_V2' &&
    timing.resolvedOffsetSeconds === Math.round(local.utcOffsetMinutes * 60);
  // Preserve the SDK's raw values. Replay only mismatched pairs under Tokineko's
  // two clock conventions to distinguish clock effects from unexplained differences.
  const termMismatch = pillars.slice(0, 2).some(p => !p.same);
  const localMismatch = pillars.slice(2).some(p => !p.same);
  let termExplained = false;
  let localExplained = false;
  if (termMismatch && timing?.status === 'UNAVAILABLE' && timing.reason === 'PILLAR_TERM_BOUNDARY_MISMATCH') {
    const civil = result.calendar.civilSolar;
    const at = new Date(Date.UTC(civil.year, civil.month - 1, civil.day,
      input.hour, input.minute - local.utcOffsetMinutes + 480));
    const replay = generatePillarsFromSolar(at.getUTCFullYear(), at.getUTCMonth()+1,
      at.getUTCDate(), at.getUTCHours(), at.getUTCMinutes(), at.getUTCSeconds(), dayBoundaryMode).pillars;
    termExplained = replay.year.ganZhi === pillars[0].ours && replay.month.ganZhi === pillars[1].ours;
  }
  if (localMismatch) {
    const replay = generatePillarsFromSolar(local.year, local.month, local.day,
      local.hour, local.minute, 0, dayBoundaryMode).pillars;
    localExplained = replay.day.ganZhi === pillars[2].ours && replay.hour?.ganZhi === pillars[3].ours;
  }
  return {
    termExplained, localExplained,
    unresolved: (termMismatch && !termExplained) || (localMismatch && !localExplained),
    pillars, solarTime: result.solarTimeInfo?.trueSolarDateTime,
    timingIssue: timing?.status === 'UNAVAILABLE' ? timing.reason : timingValid ? null : 'TIMING_UNVERIFIED',
    firstCycle: timingValid ? cycles[0]?.ganZhi : undefined,
    start: timingValid ? { ...startOffset, birthUtc: timing.birthUtc, jieUtc: timing.jieUtc,
      jieName: timing.jieName, intervalSeconds: timing.intervalSeconds } : null,
  };
}

export type OpenFateComparison = NonNullable<ReturnType<typeof compareOpenFate>>;
