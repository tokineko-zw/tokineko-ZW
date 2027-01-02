declare module 'lunar-javascript' {
  export interface LiuYue {
    getIndex(): number;
    getMonthInChinese(): string;
    getGanZhi(): string;
  }

  export interface LiuNian {
    getYear(): number;
    getAge(): number;
    getGanZhi(): string;
    getLiuYue(): LiuYue[];
  }

  export interface DaYun {
    getStartYear(): number;
    getEndYear(): number;
    getStartAge(): number;
    getEndAge(): number;
    getGanZhi(): string;
    getLiuNian(n?: number): LiuNian[];
  }

  export interface Yun {
    getStartYear(): number;
    getStartMonth(): number;
    getStartDay(): number;
    getDaYun(n?: number): DaYun[];
  }

  export interface JieQi {
    getName(): string;
    getSolar(): SolarInstance;
  }

  export interface EightChar {
    setSect(sect: number): void;
    getYear(): string;
    getMonth(): string;
    getDay(): string;
    getTime(): string;
    getYearGan(): string;
    getMonthGan(): string;
    getDayGan(): string;
    getTimeGan(): string;
    getYearZhi(): string;
    getMonthZhi(): string;
    getDayZhi(): string;
    getTimeZhi(): string;
    getYearShiShenGan(): string;
    getMonthShiShenGan(): string;
    getTimeShiShenGan(): string;
    getYearHideGan(): string[];
    getMonthHideGan(): string[];
    getDayHideGan(): string[];
    getTimeHideGan(): string[];
    getYearShiShenZhi(): string[];
    getMonthShiShenZhi(): string[];
    getDayShiShenZhi(): string[];
    getTimeShiShenZhi(): string[];
    getYearNaYin(): string;
    getMonthNaYin(): string;
    getDayNaYin(): string;
    getTimeNaYin(): string;
    getYearDiShi(): string;
    getMonthDiShi(): string;
    getDayDiShi(): string;
    getTimeDiShi(): string;
    getYearXunKong(): string;
    getMonthXunKong(): string;
    getDayXunKong(): string;
    getTimeXunKong(): string;
    getTaiYuan(): string;
    getTaiYuanNaYin(): string;
    getMingGong(): string;
    getMingGongNaYin(): string;
    getShenGong(): string;
    getShenGongNaYin(): string;
    getYun(gender: number, sect?: number): Yun;
  }

  export interface LunarInstance {
    toString(): string;
    getSolar(): SolarInstance;
    getEightChar(): EightChar;
    getYearInGanZhiExact(): string;
    getYearInGanZhi(): string;
    getMonthInGanZhi(): string;
    getDayInGanZhi(): string;
    getDayNaYin(): string;
    getMonthInChinese(): string;
    getDayInChinese(): string;
    getDayYi(): string[];
    getZhiXing(): string;
    getDayChongDesc(): string;
    getDaySha(): string;
    getMonth(): number;
    getDay(): number;
    getDayJi(): string[];
    getJieQi(): string;
    getJieQiTable(): Record<string, SolarInstance>;
    getMonthInGanZhiExact(): string;
    getPrevJie(wholeDay?: boolean): JieQi;
    getNextJie(wholeDay?: boolean): JieQi;
  }

  export interface SolarInstance {
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getHour(): number;
    getMinute(): number;
    toYmd(): string;
    toYmdHms(): string;
    getLunar(): LunarInstance;
  }

  export const Solar: {
    fromYmd(year: number, month: number, day: number): SolarInstance;
    fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): SolarInstance;
  };

  export const Lunar: {
    fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): LunarInstance;
  };
}

declare module 'lunar-javascript' {
  export const LunarYear: {
    fromYear(year: number): { getLeapMonth(): number };
  };
  export const LunarMonth: {
    fromYm(year: number, month: number): { getDayCount(): number } | null;
  };
}
