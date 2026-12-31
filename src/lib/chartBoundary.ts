import type {Lang} from './i18n';

// Use UTC milliseconds for the instant. The hour boundary is local apparent solar time.
export function chartBoundary(solarMinutes:number, instant:number, jieTimes:number[], unknown:boolean) {
  if(unknown) return {hour:false,jie:false};
  const phase=((solarMinutes%120)+120)%120;
  return {
    hour:Math.abs(phase-60)<=5,
    jie:jieTimes.some(time=>Math.abs(time-instant)<=30*60_000),
  };
}

export function boundaryMessage(flags:ReturnType<typeof chartBoundary>,lang:Lang){
  const pick=(cn:string,tw:string,ja:string)=>lang==='ja-JP'?ja:lang==='zh-TW'?tw:cn;
  const hour=flags.hour && pick('真太阳时距时辰交界不超过 5 分钟，请核对出生分钟并对照相邻时辰。','真太陽時距時辰交界不超過 5 分鐘，請核對出生分鐘並對照相鄰時辰。','真太陽時が時辰の境目から5分以内です。出生時刻を確認し、前後の時辰を比べてください。');
  const jie=flags.jie && pick('出生时刻距交节不超过 30 分钟，节前后月柱可能不同。交节按 UTC+8 核对，立春还涉及年柱。','出生時刻距交節不超過 30 分鐘，節前後月柱可能不同。交節按 UTC+8 核對，立春還涉及年柱。','節入りの前後30分以内です。UTC+8の節入りを境に月柱が、立春では年柱も変わります。');
  return [hour,jie].filter(Boolean).join(' ');
}
