import { calculateBaziChart } from '@openfate/bazi-engine';
import type { FullChartResult } from './astroEngine';

const positions = ['year', 'month', 'day', 'hour'] as const;

// This module is loaded only on demand. It never writes to the source chart or member history.
export function compareOpenFate(chart: FullChartResult) {
  const { input, trueSolar: local, bazi } = chart;
  if (input.unknownTime || local.status !== 'valid' || local.locationMatch !== 'city') return null;
  const [year, month, day] = input.date.split('-').map(Number);
  const result = calculateBaziChart({
    year, month, day, hour: input.hour, minute: input.minute, second: 0,
    calendarType: input.calendar, isLeapMonth: input.calendar === 'lunar' && !!input.isLeapMonth,
    gender: input.gender, longitude: local.lon,
    // Use the original wall clock. The resolved UTC offset includes DST and any fold choice.
    timezone: local.utcOffsetMinutes / 60, dstOffset: 0, enableTrueSolarTime: true,
    dayBoundaryMode: input.lateZiRule === 'forward' ? 'ZI_HOUR_23' : 'MIDNIGHT_00',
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
  return {
    pillars, solarTime: result.solarTimeInfo?.trueSolarDateTime,
    firstCycle: cycles[0]?.ganZhi,
    start: timingValid ? { ...startOffset, birthUtc: timing.birthUtc, jieUtc: timing.jieUtc,
      jieName: timing.jieName, intervalSeconds: timing.intervalSeconds } : null,
  };
}

export type OpenFateComparison = NonNullable<ReturnType<typeof compareOpenFate>>;
