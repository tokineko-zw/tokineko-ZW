import type { Lang } from './i18n';

export interface RegionOption {
  id: string;
  tz: number;
  defaultLon: number;
  labels: Record<Lang, string>;
  cities: { name: string; aliases: string[]; lon: number }[];
}

export const REGIONS: RegionOption[] = [
  {
    id: 'tw',
    tz: 8,
    defaultLon: 121.56,
    labels: { 'zh-TW': '台灣 (UTC+8)', 'zh-CN': '台湾 (UTC+8)', 'ja-JP': '台湾 (UTC+8)' },
    cities: [
      { name: '台北市', aliases: ['台北', '臺北', '大安', '信義', '松山', '中山', '內湖', '士林', 'taipei'], lon: 121.5654 },
      { name: '新北市', aliases: ['新北', '板橋', '中和', '永和', '新莊', '三重', '淡水'], lon: 121.4628 },
      { name: '桃園市', aliases: ['桃園', '桃园', '中壢'], lon: 121.301 },
      { name: '新竹市 / 新竹縣', aliases: ['新竹', '竹北'], lon: 120.9675 },
      { name: '台中市', aliases: ['台中', '臺中', '西屯', '北屯', '南屯', '豐原'], lon: 120.6736 },
      { name: '彰化縣', aliases: ['彰化', '員林'], lon: 120.5161 },
      { name: '嘉義市 / 嘉義縣', aliases: ['嘉義', '嘉义'], lon: 120.4491 },
      { name: '台南市', aliases: ['台南', '臺南', '安平', '永康'], lon: 120.227 },
      { name: '高雄市', aliases: ['高雄', '左營', '苓雅', '鳳山'], lon: 120.3014 },
      { name: '屏東縣', aliases: ['屏東', '屏东'], lon: 120.4879 },
      { name: '宜蘭縣', aliases: ['宜蘭', '宜兰', '羅東'], lon: 121.753 },
      { name: '花蓮縣', aliases: ['花蓮', '花莲'], lon: 121.6015 },
      { name: '台東縣', aliases: ['台東', '臺東'], lon: 121.1438 },
      { name: '基隆市', aliases: ['基隆'], lon: 121.7392 },
    ],
  },
  {
    id: 'hkmo',
    tz: 8,
    defaultLon: 114.17,
    labels: { 'zh-TW': '香港 / 澳門 (UTC+8)', 'zh-CN': '香港 / 澳门 (UTC+8)', 'ja-JP': '香港・マカオ (UTC+8)' },
    cities: [
      { name: '香港島（中環 / 銅鑼灣）', aliases: ['香港', '中環', '銅鑼灣', '灣仔', 'hongkong'], lon: 114.1577 },
      { name: '九龍（尖沙咀 / 旺角）', aliases: ['九龍', '九龙', '尖沙咀', '旺角', '觀塘'], lon: 114.1722 },
      { name: '新界（沙田 / 屯門 / 元朗）', aliases: ['新界', '沙田', '屯門', '元朗', '荃灣', '將軍澳'], lon: 114.1912 },
      { name: '澳門', aliases: ['澳門', '澳门', '氹仔', 'macau'], lon: 113.5439 },
    ],
  },
  {
    id: 'cn',
    tz: 8,
    defaultLon: 116.4,
    labels: { 'zh-TW': '中國大陸 (UTC+8)', 'zh-CN': '中国大陆 (UTC+8)', 'ja-JP': '中国本土 (UTC+8)' },
    cities: [
      { name: '北京市', aliases: ['北京', '朝陽', '海淀', 'beijing'], lon: 116.4074 },
      { name: '上海市', aliases: ['上海', '浦東', '徐匯', '靜安', 'shanghai'], lon: 121.4737 },
      { name: '廣州市（廣東）', aliases: ['廣州', '广州', '天河', '番禺'], lon: 113.2644 },
      { name: '深圳市（廣東）', aliases: ['深圳', '南山', '福田', '寶安'], lon: 114.0579 },
      { name: '佛山 / 東莞（廣東）', aliases: ['佛山', '順德', '顺德', '東莞', '东莞'], lon: 113.1214 },
      { name: '杭州市（浙江）', aliases: ['杭州', '餘杭', '西湖'], lon: 120.1551 },
      { name: '寧波 / 溫州（浙江）', aliases: ['寧波', '宁波', '溫州', '温州'], lon: 121.544 },
      { name: '南京市（江蘇）', aliases: ['南京', '蘇州', '苏州', '無錫', '无锡'], lon: 118.7969 },
      { name: '成都市（四川）', aliases: ['成都', '四川', '綿陽', '绵阳', '涪城'], lon: 104.0668 },
      { name: '重慶市', aliases: ['重慶', '重庆', '渝中'], lon: 106.5516 },
      { name: '武漢市（湖北）', aliases: ['武漢', '武汉'], lon: 114.3054 },
      { name: '長沙市（湖南）', aliases: ['長沙', '长沙'], lon: 112.9388 },
      { name: '西安市（陝西）', aliases: ['西安', '陝西', '陕西'], lon: 108.9398 },
      { name: '廈門 / 福州（福建）', aliases: ['廈門', '厦门', '福州', '泉州'], lon: 118.0894 },
      { name: '鄭州 / 濟南（華北）', aliases: ['鄭州', '郑州', '濟南', '济南', '青島', '青岛'], lon: 113.6254 },
      { name: '天津市', aliases: ['天津'], lon: 117.201 },
      { name: '瀋陽 / 哈爾濱（東北）', aliases: ['瀋陽', '沈阳', '大連', '大连', '哈爾濱', '哈尔滨'], lon: 123.4315 },
      { name: '昆明市（雲南）', aliases: ['昆明', '大理', '雲南', '云南'], lon: 102.8329 },
      { name: '烏魯木齊（新疆）', aliases: ['烏魯木齊', '乌鲁木齐', '新疆'], lon: 87.6168 },
      { name: '拉薩（西藏）', aliases: ['拉薩', '拉萨', '西藏'], lon: 91.1172 },
    ],
  },
  {
    id: 'jp',
    tz: 9,
    defaultLon: 139.69,
    labels: { 'zh-TW': '日本 (UTC+9)', 'zh-CN': '日本 (UTC+9)', 'ja-JP': '日本 (UTC+9)' },
    cities: [
      { name: '東京都（渋谷 / 新宿 / 港區）', aliases: ['東京', '东京', '渋谷', '新宿', '港区', 'tokyo'], lon: 139.6917 },
      { name: '神奈川縣（橫濱 / 川崎）', aliases: ['神奈川', '橫濱', '横浜', '横滨', '川崎'], lon: 139.638 },
      { name: '大阪府（大阪市 / 堺市）', aliases: ['大阪', '梅田', '難波', 'osaka'], lon: 135.5023 },
      { name: '京都府（京都市）', aliases: ['京都', 'kyoto'], lon: 135.7681 },
      { name: '兵庫縣（神戶市）', aliases: ['兵庫', '神戶', '神戸', '神户'], lon: 135.1955 },
      { name: '愛知縣（名古屋市）', aliases: ['愛知', '名古屋', 'nagoya'], lon: 136.9066 },
      { name: '福岡縣（福岡市 / 博多）', aliases: ['福岡', '福冈', '博多', 'fukuoka'], lon: 130.4017 },
      { name: '北海道（札幌市）', aliases: ['北海道', '札幌', 'sapporo'], lon: 141.3545 },
      { name: '宮城縣（仙台市）', aliases: ['宮城', '仙台'], lon: 140.8694 },
      { name: '廣島縣（廣島市）', aliases: ['廣島', '広島', '广岛'], lon: 132.4553 },
      { name: '靜岡縣（靜岡 / 濱松）', aliases: ['靜岡', '静岡', '静冈', '濱松', '浜松'], lon: 138.3831 },
      { name: '沖繩縣（那霸市）', aliases: ['沖繩', '沖縄', '冲绳', '那霸'], lon: 127.6792 },
    ],
  },
  {
    id: 'kr',
    tz: 9,
    defaultLon: 126.98,
    labels: { 'zh-TW': '韓國 (UTC+9)', 'zh-CN': '韩国 (UTC+9)', 'ja-JP': '韓国 (UTC+9)' },
    cities: [
      { name: '首爾特別市（서울 / 江南）', aliases: ['首爾', '首尔', '서울', '江南', 'seoul'], lon: 126.978 },
      { name: '釜山廣域市（부산 / 海雲台）', aliases: ['釜山', '부산', '海雲台', 'busan'], lon: 129.0756 },
      { name: '仁川廣域市（인천）', aliases: ['仁川', '인천', 'incheon'], lon: 126.7052 },
      { name: '大邱廣域市（대구）', aliases: ['大邱', '대구', 'daegu'], lon: 128.6014 },
      { name: '大田 / 光州（대전 / 광주）', aliases: ['大田', '光州', '대전', '광주'], lon: 127.3845 },
      { name: '濟州特別自治道（제주）', aliases: ['濟州', '济州', '제주', 'jeju'], lon: 126.5312 },
    ],
  },
  {
    id: 'sgmy',
    tz: 8,
    defaultLon: 103.82,
    labels: { 'zh-TW': '新加坡 / 馬來西亞 (UTC+8)', 'zh-CN': '新加坡 / 马来西亚 (UTC+8)', 'ja-JP': 'シンガポール・マレーシア (UTC+8)' },
    cities: [
      { name: '新加坡', aliases: ['新加坡', 'singapore'], lon: 103.8198 },
      { name: '吉隆坡 / 雪蘭莪', aliases: ['吉隆坡', '雪蘭莪', 'kl', 'kuala lumpur'], lon: 101.6869 },
      { name: '檳城 / 新山', aliases: ['檳城', '槟城', '新山', 'penang'], lon: 100.3327 },
    ],
  },
  {
    id: 'usw',
    tz: -8,
    defaultLon: -122.33,
    labels: { 'zh-TW': '北美西部 (UTC-8)', 'zh-CN': '北美西部 (UTC-8)', 'ja-JP': '北米西部 (UTC-8)' },
    cities: [
      { name: '西雅圖 (Seattle)', aliases: ['西雅圖', '西雅图', 'seattle'], lon: -122.3321 },
      { name: '洛杉磯 (Los Angeles)', aliases: ['洛杉磯', '洛杉矶', 'la'], lon: -118.2437 },
      { name: '舊金山 (San Francisco)', aliases: ['舊金山', '旧金山', '三藩市', 'sf'], lon: -122.4194 },
      { name: '溫哥華 (Vancouver)', aliases: ['溫哥華', '温哥华', 'vancouver'], lon: -123.1207 },
    ],
  },
  {
    id: 'use',
    tz: -5,
    defaultLon: -74.01,
    labels: { 'zh-TW': '北美東部 (UTC-5)', 'zh-CN': '北美东部 (UTC-5)', 'ja-JP': '北米東部 (UTC-5)' },
    cities: [
      { name: '紐約 (New York)', aliases: ['紐約', '纽约', 'ny'], lon: -74.006 },
      { name: '多倫多 (Toronto)', aliases: ['多倫多', '多伦多', 'toronto'], lon: -79.3832 },
      { name: '波士頓 (Boston)', aliases: ['波士頓', '波士顿', 'boston'], lon: -71.0589 },
    ],
  },
];

export interface ResolvedLocation {
  regionId: string;
  cityLabel: string;
  lon: number;
  tz: number;
}

export function resolveCityLocally(regionId: string, cityInput: string): ResolvedLocation {
  const region = REGIONS.find((r) => r.id === regionId) || REGIONS[0];
  const clean = cityInput.trim().toLowerCase().replace(/[市省縣县區区府県]/g, '');

  if (clean) {
    // Search within selected region first
    for (const c of region.cities) {
      if (
        c.name.toLowerCase().includes(clean) ||
        c.aliases.some((a) => clean.includes(a.toLowerCase()) || a.toLowerCase().includes(clean))
      ) {
        return { regionId: region.id, cityLabel: c.name, lon: c.lon, tz: region.tz };
      }
    }
    // Search across all regions if user typed a city from another region
    for (const r of REGIONS) {
      for (const c of r.cities) {
        if (c.aliases.some((a) => clean.includes(a.toLowerCase()))) {
          return { regionId: r.id, cityLabel: c.name, lon: c.lon, tz: r.tz };
        }
      }
    }
  }

  return {
    regionId: region.id,
    cityLabel: cityInput.trim() || region.cities[0].name,
    lon: region.defaultLon,
    tz: region.tz,
  };
}

export interface TrueSolarResult {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  offsetMinutes: number;
  formatted: string;
  lon: number;
  tz: number;
  cityLabel: string;
}

export function calcTrueSolarTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  loc: ResolvedLocation
): TrueSolarResult {
  const dt = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const startOfYear = new Date(Date.UTC(year, 0, 1));
  const dayOfYear = Math.floor((dt.getTime() - startOfYear.getTime()) / 86400000) + 1;
  const B = (2 * Math.PI * (dayOfYear - 81)) / 365;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const lonOffset = (loc.lon - loc.tz * 15) * 4;
  const totalOffsetMin = Math.round(lonOffset + eot);
  const adj = new Date(dt.getTime() + totalOffsetMin * 60000);

  const y = adj.getUTCFullYear();
  const m = adj.getUTCMonth() + 1;
  const d = adj.getUTCDate();
  const h = adj.getUTCHours();
  const min = adj.getUTCMinutes();

  return {
    year: y,
    month: m,
    day: d,
    hour: h,
    minute: min,
    offsetMinutes: totalOffsetMin,
    formatted: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} ${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
    lon: loc.lon,
    tz: loc.tz,
    cityLabel: loc.cityLabel,
  };
}
