import type { Lang } from './i18n';

export interface CityOption {
  name: string;
  group?: string;
  aliases: string[];
  lon: number;
  tz?: number;
}

export interface RegionOption {
  id: string;
  tz: number;
  defaultLon: number;
  labels: Record<Lang, string>;
  cities: CityOption[];
}

export const REGIONS: RegionOption[] = [
  {
    id: 'cn',
    tz: 8,
    defaultLon: 116.41,
    labels: { 'zh-CN': '中国大陆 (UTC+8)', 'zh-TW': '中國大陸 (UTC+8)', 'ja-JP': '中国本土 (UTC+8)' },
    cities: [
      // 直辖市
      { name: '北京市', group: '直辖市', aliases: ['北京', '朝阳', '朝陽', '海淀', '东城', '西城', 'beijing'], lon: 116.4074 },
      { name: '上海市', group: '直辖市', aliases: ['上海', '浦东', '浦東', '徐汇', '徐匯', '静安', '靜安', 'shanghai'], lon: 121.4737 },
      { name: '天津市', group: '直辖市', aliases: ['天津', 'tianjin'], lon: 117.201 },
      { name: '重庆市', group: '直辖市', aliases: ['重庆', '重慶', '渝中', 'chongqing'], lon: 106.5516 },
      // 广东省
      { name: '广州市', group: '广东省', aliases: ['广州', '廣州', '天河', '番禺', '越秀', 'guangzhou'], lon: 113.2644 },
      { name: '深圳市', group: '广东省', aliases: ['深圳', '南山', '福田', '宝安', '寶安', '罗湖', 'shenzhen'], lon: 114.0579 },
      { name: '佛山市', group: '广东省', aliases: ['佛山', '顺德', '順德', '南海'], lon: 113.1214 },
      { name: '东莞市', group: '广东省', aliases: ['东莞', '東莞'], lon: 113.7518 },
      { name: '珠海市', group: '广东省', aliases: ['珠海'], lon: 113.5767 },
      { name: '惠州市', group: '广东省', aliases: ['惠州'], lon: 114.4168 },
      { name: '中山市', group: '广东省', aliases: ['中山'], lon: 113.3928 },
      { name: '汕头市', group: '广东省', aliases: ['汕头', '汕頭', '潮汕', '潮州'], lon: 116.6819 },
      { name: '湛江市', group: '广东省', aliases: ['湛江'], lon: 110.3594 },
      // 浙江省
      { name: '杭州市', group: '浙江省', aliases: ['杭州', '余杭', '餘杭', '西湖', 'hangzhou'], lon: 120.1551 },
      { name: '宁波市', group: '浙江省', aliases: ['宁波', '寧波', 'ningbo'], lon: 121.544 },
      { name: '温州市', group: '浙江省', aliases: ['温州', '溫州', 'wenzhou'], lon: 120.6994 },
      { name: '嘉兴市', group: '浙江省', aliases: ['嘉兴', '嘉興'], lon: 120.7555 },
      { name: '绍兴市', group: '浙江省', aliases: ['绍兴', '紹興'], lon: 120.5802 },
      { name: '金华市（义乌）', group: '浙江省', aliases: ['金华', '金華', '义乌', '義烏'], lon: 119.6474 },
      { name: '台州市', group: '浙江省', aliases: ['台州'], lon: 121.4208 },
      // 江苏省
      { name: '南京市', group: '江苏省', aliases: ['南京', 'nanjing'], lon: 118.7969 },
      { name: '苏州市', group: '江苏省', aliases: ['苏州', '蘇州', '昆山', 'suzhou'], lon: 120.5853 },
      { name: '无锡市', group: '江苏省', aliases: ['无锡', '無錫', 'wuxi'], lon: 120.3119 },
      { name: '常州市', group: '江苏省', aliases: ['常州'], lon: 119.9741 },
      { name: '南通市', group: '江苏省', aliases: ['南通'], lon: 120.8943 },
      { name: '徐州市', group: '江苏省', aliases: ['徐州'], lon: 117.2841 },
      { name: '扬州市', group: '江苏省', aliases: ['扬州', '揚州'], lon: 119.4129 },
      // 福建省
      { name: '福州市', group: '福建省', aliases: ['福州', 'fuzhou'], lon: 119.2965 },
      { name: '厦门市', group: '福建省', aliases: ['厦门', '廈門', 'xiamen'], lon: 118.0894 },
      { name: '泉州市', group: '福建省', aliases: ['泉州', '晋江'], lon: 118.6757 },
      { name: '漳州市', group: '福建省', aliases: ['漳州'], lon: 117.6471 },
      // 四川省
      { name: '成都市', group: '四川省', aliases: ['成都', '四川', 'chengdu'], lon: 104.0668 },
      { name: '绵阳市', group: '四川省', aliases: ['绵阳', '綿陽', '涪城'], lon: 104.6791 },
      { name: '乐山市', group: '四川省', aliases: ['乐山', '樂山'], lon: 103.7656 },
      { name: '宜宾市', group: '四川省', aliases: ['宜宾', '宜賓'], lon: 104.6434 },
      { name: '南充市', group: '四川省', aliases: ['南充'], lon: 106.1107 },
      // 湖北省
      { name: '武汉市', group: '湖北省', aliases: ['武汉', '武漢', 'wuhan'], lon: 114.3054 },
      { name: '宜昌市', group: '湖北省', aliases: ['宜昌'], lon: 111.2865 },
      { name: '襄阳市', group: '湖北省', aliases: ['襄阳', '襄陽'], lon: 112.1224 },
      // 湖南省
      { name: '长沙市', group: '湖南省', aliases: ['长沙', '長沙', 'changsha'], lon: 112.9388 },
      { name: '株洲 / 湘潭', group: '湖南省', aliases: ['株洲', '湘潭'], lon: 113.1338 },
      { name: '衡阳市', group: '湖南省', aliases: ['衡阳', '衡陽'], lon: 112.5719 },
      // 山东省
      { name: '济南市', group: '山东省', aliases: ['济南', '濟南', 'jinan'], lon: 117.1201 },
      { name: '青岛市', group: '山东省', aliases: ['青岛', '青島', 'qingdao'], lon: 120.3826 },
      { name: '烟台市', group: '山东省', aliases: ['烟台', '煙台'], lon: 121.4479 },
      { name: '临沂市', group: '山东省', aliases: ['临沂', '臨沂'], lon: 118.3564 },
      { name: '潍坊市', group: '山东省', aliases: ['潍坊', '濰坊'], lon: 119.1618 },
      // 河南省
      { name: '郑州市', group: '河南省', aliases: ['郑州', '鄭州', 'zhengzhou'], lon: 113.6254 },
      { name: '洛阳市', group: '河南省', aliases: ['洛阳', '洛陽'], lon: 112.454 },
      { name: '南阳市', group: '河南省', aliases: ['南阳', '南陽'], lon: 112.5283 },
      // 安徽 / 江西
      { name: '合肥市', group: '安徽 / 江西', aliases: ['合肥', '安徽', 'hefei'], lon: 117.2272 },
      { name: '芜湖市', group: '安徽 / 江西', aliases: ['芜湖', '蕪湖'], lon: 118.4331 },
      { name: '南昌市', group: '安徽 / 江西', aliases: ['南昌', '江西', 'nanchang'], lon: 115.8582 },
      { name: '赣州市', group: '安徽 / 江西', aliases: ['赣州', '贛州'], lon: 114.9337 },
      // 华北（河北 / 山西 / 内蒙古）
      { name: '石家庄市', group: '华北地区', aliases: ['石家庄', '石家莊', '河北'], lon: 114.5149 },
      { name: '唐山 / 保定', group: '华北地区', aliases: ['唐山', '保定', '廊坊'], lon: 118.1802 },
      { name: '太原市', group: '华北地区', aliases: ['太原', '山西'], lon: 112.5489 },
      { name: '呼和浩特市', group: '华北地区', aliases: ['呼和浩特', '内蒙古', '內蒙古', '包头'], lon: 111.7492 },
      // 东北三省
      { name: '沈阳市', group: '东北三省', aliases: ['沈阳', '瀋陽', '辽宁', '遼寧', 'shenyang'], lon: 123.4315 },
      { name: '大连市', group: '东北三省', aliases: ['大连', '大連', 'dalian'], lon: 121.6147 },
      { name: '长春市', group: '东北三省', aliases: ['长春', '長春', '吉林'], lon: 125.3235 },
      { name: '哈尔滨市', group: '东北三省', aliases: ['哈尔滨', '哈爾濱', '黑龙江', '黑龍江'], lon: 126.5349 },
      // 华南（广西 / 海南）
      { name: '南宁市', group: '广西 / 海南', aliases: ['南宁', '南寧', '广西', '廣西'], lon: 108.3665 },
      { name: '桂林 / 柳州', group: '广西 / 海南', aliases: ['桂林', '柳州'], lon: 110.2902 },
      { name: '海口市', group: '广西 / 海南', aliases: ['海口', '海南'], lon: 110.1983 },
      { name: '三亚市', group: '广西 / 海南', aliases: ['三亚', '三亞'], lon: 109.5119 },
      // 西南（云南 / 贵州 / 西藏）
      { name: '昆明市', group: '西南地区', aliases: ['昆明', '云南', '雲南', '大理', '丽江'], lon: 102.8329 },
      { name: '贵阳市', group: '西南地区', aliases: ['贵阳', '貴陽', '贵州', '貴州'], lon: 106.6302 },
      { name: '拉萨市', group: '西南地区', aliases: ['拉萨', '拉薩', '西藏'], lon: 91.1172 },
      // 西北（陕西 / 甘肃 / 宁夏 / 青海 / 新疆）
      { name: '西安市', group: '西北地区', aliases: ['西安', '陕西', '陝西', '咸阳', 'xian'], lon: 108.9398 },
      { name: '兰州市', group: '西北地区', aliases: ['兰州', '蘭州', '甘肃', '甘肅'], lon: 103.8343 },
      { name: '银川市', group: '西北地区', aliases: ['银川', '銀川', '宁夏', '寧夏'], lon: 106.2309 },
      { name: '西宁市', group: '西北地区', aliases: ['西宁', '西寧', '青海'], lon: 101.7782 },
      { name: '乌鲁木齐市', group: '西北地区', aliases: ['乌鲁木齐', '烏魯木齊', '新疆', 'urumqi'], lon: 87.6168 },
    ],
  },
  {
    id: 'tw',
    tz: 8,
    defaultLon: 121.56,
    labels: { 'zh-CN': '台湾 (UTC+8)', 'zh-TW': '台灣 (UTC+8)', 'ja-JP': '台湾 (UTC+8)' },
    cities: [
      { name: '台北市', group: '北部', aliases: ['台北', '臺北', '大安', '信义', '信義', '松山', '中山', '内湖', '內湖', '士林', 'taipei'], lon: 121.5654 },
      { name: '新北市', group: '北部', aliases: ['新北', '板桥', '板橋', '中和', '永和', '新庄', '新莊', '三重', '淡水'], lon: 121.4628 },
      { name: '基隆市', group: '北部', aliases: ['基隆'], lon: 121.7392 },
      { name: '桃园市', group: '北部', aliases: ['桃园', '桃園', '中坜', '中壢'], lon: 121.301 },
      { name: '新竹市 / 新竹县', group: '北部', aliases: ['新竹', '竹北', '新竹市 / 新竹縣'], lon: 120.9675 },
      { name: '宜兰县', group: '北部', aliases: ['宜兰', '宜蘭', '宜蘭縣', '罗东', '羅東'], lon: 121.753 },
      { name: '苗栗县', group: '中部', aliases: ['苗栗', '苗栗縣'], lon: 120.8214 },
      { name: '台中市', group: '中部', aliases: ['台中', '臺中', '西屯', '北屯', '南屯', '丰原', '豐原'], lon: 120.6736 },
      { name: '彰化县', group: '中部', aliases: ['彰化', '彰化縣', '员林', '員林'], lon: 120.5161 },
      { name: '南投县', group: '中部', aliases: ['南投', '南投縣'], lon: 120.6869 },
      { name: '云林县', group: '中部', aliases: ['云林', '雲林', '雲林縣', '斗六'], lon: 120.543 },
      { name: '嘉义市 / 嘉义县', group: '南部', aliases: ['嘉义', '嘉義', '嘉義市 / 嘉義縣'], lon: 120.4491 },
      { name: '台南市', group: '南部', aliases: ['台南', '臺南', '安平', '永康'], lon: 120.227 },
      { name: '高雄市', group: '南部', aliases: ['高雄', '左营', '左營', '苓雅', '凤山', '鳳山'], lon: 120.3014 },
      { name: '屏东县', group: '南部', aliases: ['屏东', '屏東', '屏東縣'], lon: 120.4879 },
      { name: '花莲县', group: '东部 / 离岛', aliases: ['花莲', '花蓮', '花蓮縣'], lon: 121.6015 },
      { name: '台东县', group: '东部 / 离岛', aliases: ['台东', '台東', '臺東', '台東縣'], lon: 121.1438 },
      { name: '澎湖 / 金门 / 马祖', group: '东部 / 离岛', aliases: ['澎湖', '金门', '金門', '马祖', '馬祖'], lon: 119.5793 },
    ],
  },
  {
    id: 'hkmo',
    tz: 8,
    defaultLon: 114.17,
    labels: { 'zh-CN': '香港 / 澳门 (UTC+8)', 'zh-TW': '香港 / 澳門 (UTC+8)', 'ja-JP': '香港・マカオ (UTC+8)' },
    cities: [
      { name: '香港岛（中环 / 铜锣湾）', group: '香港', aliases: ['香港', '香港島', '中环', '中環', '铜锣湾', '銅鑼灣', '湾仔', '灣仔', 'hongkong'], lon: 114.1577 },
      { name: '九龙（尖沙咀 / 旺角）', group: '香港', aliases: ['九龙', '九龍', '尖沙咀', '旺角', '观塘', '觀塘'], lon: 114.1722 },
      { name: '新界（沙田 / 屯门 / 元朗）', group: '香港', aliases: ['新界', '沙田', '屯门', '屯門', '元朗', '荃湾', '荃灣', '将军澳', '將軍澳'], lon: 114.1912 },
      { name: '澳门（半岛 / 氹仔）', group: '澳门', aliases: ['澳门', '澳門', '氹仔', 'macau'], lon: 113.5439 },
    ],
  },
  {
    id: 'jp',
    tz: 9,
    defaultLon: 139.69,
    labels: { 'zh-CN': '日本 (UTC+9)', 'zh-TW': '日本 (UTC+9)', 'ja-JP': '日本 (UTC+9)' },
    cities: [
      { name: '东京都（涩谷 / 新宿 / 港区）', group: '关东', aliases: ['东京', '東京', '東京都', '涩谷', '渋谷', '新宿', '港区', '港區', 'tokyo'], lon: 139.6917 },
      { name: '神奈川县（横滨 / 川崎）', group: '关东', aliases: ['神奈川', '横滨', '橫濱', '横浜', '川崎'], lon: 139.638 },
      { name: '千叶县 / 埼玉县', group: '关东', aliases: ['千叶', '千葉', '埼玉'], lon: 140.1233 },
      { name: '大阪府（大阪市 / 堺市）', group: '关西', aliases: ['大阪', '梅田', '难波', '難波', 'osaka'], lon: 135.5023 },
      { name: '京都府（京都市）', group: '关西', aliases: ['京都', 'kyoto'], lon: 135.7681 },
      { name: '兵库县（神户市）', group: '关西', aliases: ['兵库', '兵庫', '神户', '神戶', '神戸'], lon: 135.1955 },
      { name: '爱知县（名古屋市）', group: '中部', aliases: ['爱知', '愛知', '名古屋', 'nagoya'], lon: 136.9066 },
      { name: '静冈县（静冈 / 滨松）', group: '中部', aliases: ['静冈', '靜岡', '静岡', '滨松', '濱松', '浜松'], lon: 138.3831 },
      { name: '福冈县（福冈市 / 博多）', group: '九州 / 冲绳', aliases: ['福冈', '福岡', '博多', 'fukuoka'], lon: 130.4017 },
      { name: '冲绳县（那霸市）', group: '九州 / 冲绳', aliases: ['冲绳', '沖繩', '沖縄', '那霸'], lon: 127.6792 },
      { name: '北海道（札幌市）', group: '北海道 / 东北 / 中国', aliases: ['北海道', '札幌', 'sapporo'], lon: 141.3545 },
      { name: '宫城县（仙台市）', group: '北海道 / 东北 / 中国', aliases: ['宫城', '宮城', '仙台'], lon: 140.8694 },
      { name: '广岛县（广岛市）', group: '北海道 / 东北 / 中国', aliases: ['广岛', '廣島', '広島'], lon: 132.4553 },
    ],
  },
  {
    id: 'kr',
    tz: 9,
    defaultLon: 126.98,
    labels: { 'zh-CN': '韩国 (UTC+9)', 'zh-TW': '韓國 (UTC+9)', 'ja-JP': '韓国 (UTC+9)' },
    cities: [
      { name: '首尔特别市（서울 / 江南）', group: '首都圈', aliases: ['首尔', '首爾', '서울', '江南', 'seoul'], lon: 126.978 },
      { name: '仁川广域市（인천）', group: '首都圈', aliases: ['仁川', '인천', 'incheon'], lon: 126.7052 },
      { name: '釜山广域市（부산 / 海云台）', group: '地方广域市', aliases: ['釜山', '부산', '海云台', '海雲台', 'busan'], lon: 129.0756 },
      { name: '大邱广域市（대구）', group: '地方广域市', aliases: ['大邱', '대구', 'daegu'], lon: 128.6014 },
      { name: '大田 / 光州（대전 / 광주）', group: '地方广域市', aliases: ['大田', '光州', '대전', '광주'], lon: 127.3845 },
      { name: '济州特别自治道（제주）', group: '济州', aliases: ['济州', '濟州', '제주', 'jeju'], lon: 126.5312 },
    ],
  },
  {
    id: 'sgmy',
    tz: 8,
    defaultLon: 103.82,
    labels: { 'zh-CN': '新加坡 / 马来西亚 (UTC+8)', 'zh-TW': '新加坡 / 馬來西亞 (UTC+8)', 'ja-JP': 'シンガポール・マレーシア (UTC+8)' },
    cities: [
      { name: '新加坡', group: '新加坡', aliases: ['新加坡', 'singapore'], lon: 103.8198 },
      { name: '吉隆坡 / 雪兰莪', group: '马来西亚', aliases: ['吉隆坡', '雪兰莪', '雪蘭莪', 'kl', 'kuala lumpur'], lon: 101.6869 },
      { name: '槟城 / 怡保', group: '马来西亚', aliases: ['槟城', '檳城', '怡保', 'penang'], lon: 100.3327 },
      { name: '新山 / 马六甲', group: '马来西亚', aliases: ['新山', '马六甲', '馬六甲', 'johor'], lon: 103.7414 },
    ],
  },
  {
    id: 'usw',
    tz: -8,
    defaultLon: -122.33,
    labels: { 'zh-CN': '北美西部 (UTC-8)', 'zh-TW': '北美西部 (UTC-8)', 'ja-JP': '北米西部 (UTC-8)' },
    cities: [
      { name: '洛杉矶 (Los Angeles)', group: '美国西岸', aliases: ['洛杉矶', '洛杉磯', 'la'], lon: -118.2437 },
      { name: '旧金山 / 硅谷 (San Francisco)', group: '美国西岸', aliases: ['旧金山', '舊金山', '三藩市', '硅谷', 'sf'], lon: -122.4194 },
      { name: '西雅图 (Seattle)', group: '美国西岸', aliases: ['西雅图', '西雅圖', 'seattle'], lon: -122.3321 },
      { name: '温哥华 (Vancouver)', group: '加拿大西岸', aliases: ['温哥华', '溫哥華', 'vancouver'], lon: -123.1207 },
    ],
  },
  {
    id: 'use',
    tz: -5,
    defaultLon: -74.01,
    labels: { 'zh-CN': '北美东部 (UTC-5)', 'zh-TW': '北美東部 (UTC-5)', 'ja-JP': '北米東部 (UTC-5)' },
    cities: [
      { name: '纽约 (New York)', group: '美国东岸', aliases: ['纽约', '紐約', 'ny'], lon: -74.006 },
      { name: '波士顿 (Boston)', group: '美国东岸', aliases: ['波士顿', '波士頓', 'boston'], lon: -71.0589 },
      { name: '芝加哥 (Chicago · UTC-6)', group: '美国中东部', aliases: ['芝加哥', 'chicago'], lon: -87.6298, tz: -6 },
      { name: '多伦多 (Toronto)', group: '加拿大东岸', aliases: ['多伦多', '多倫多', 'toronto'], lon: -79.3832 },
    ],
  },
  {
    id: 'euau',
    tz: 10,
    defaultLon: 151.21,
    labels: { 'zh-CN': '澳新 / 欧洲 (海外)', 'zh-TW': '澳紐 / 歐洲 (海外)', 'ja-JP': '豪州・欧州' },
    cities: [
      { name: '悉尼 (Sydney)', group: '澳大利亚', aliases: ['悉尼', '雪梨', 'sydney'], lon: 151.2093, tz: 10 },
      { name: '墨尔本 (Melbourne)', group: '澳大利亚', aliases: ['墨尔本', '墨爾本', 'melbourne'], lon: 144.9631, tz: 10 },
      { name: '奥克兰 (Auckland)', group: '新西兰', aliases: ['奥克兰', '奧克蘭', 'auckland'], lon: 174.7633, tz: 12 },
      { name: '伦敦 (London · UTC+0)', group: '欧洲', aliases: ['伦敦', '倫敦', 'london'], lon: -0.1276, tz: 0 },
      { name: '巴黎 (Paris · UTC+1)', group: '欧洲', aliases: ['巴黎', 'paris'], lon: 2.3522, tz: 1 },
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
  const clean = cityInput.trim().toLowerCase().replace(/[市省縣县區区府県（）()\s/]/g, '');

  if (clean) {
    // Exact name match first
    const exact = region.cities.find((c) => c.name === cityInput.trim());
    if (exact) {
      return { regionId: region.id, cityLabel: exact.name, lon: exact.lon, tz: exact.tz ?? region.tz };
    }
    // Search within selected region
    for (const c of region.cities) {
      const cleanName = c.name.toLowerCase().replace(/[市省縣县區区府県（）()\s/]/g, '');
      if (
        cleanName.includes(clean) ||
        clean.includes(cleanName) ||
        c.aliases.some((a) => clean.includes(a.toLowerCase()) || a.toLowerCase().includes(clean))
      ) {
        return { regionId: region.id, cityLabel: c.name, lon: c.lon, tz: c.tz ?? region.tz };
      }
    }
    // Search across all regions if user came from a different preset/region
    for (const r of REGIONS) {
      for (const c of r.cities) {
        if (c.aliases.some((a) => clean.includes(a.toLowerCase()))) {
          return { regionId: r.id, cityLabel: c.name, lon: c.lon, tz: c.tz ?? r.tz };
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
  dstDeducted: boolean;
  formatted: string;
  lon: number;
  tz: number;
  cityLabel: string;
}

/**
 * Official Mainland China Daylight Saving Time (夏令时) windows (1986–1991).
 * Dates are inclusive in local wall-clock time (start 02:00 → end 02:00).
 */
const CHINA_DST_WINDOWS: Record<number, { startM: number; startD: number; endM: number; endD: number }> = {
  1986: { startM: 5, startD: 4, endM: 9, endD: 14 },
  1987: { startM: 4, startD: 12, endM: 9, endD: 13 },
  1988: { startM: 4, startD: 10, endM: 9, endD: 11 },
  1989: { startM: 4, startD: 16, endM: 9, endD: 17 },
  1990: { startM: 4, startD: 15, endM: 9, endD: 16 },
  1991: { startM: 4, startD: 14, endM: 9, endD: 15 },
};

export function isChinaHistoricalDst(
  year: number,
  month: number,
  day: number,
  hour: number,
  regionId: string
): boolean {
  if (regionId !== 'cn') return false;
  const win = CHINA_DST_WINDOWS[year];
  if (!win) return false;
  const cur = month * 10000 + day * 100 + hour;
  const start = win.startM * 10000 + win.startD * 100 + 2;
  const end = win.endM * 10000 + win.endD * 100 + 2;
  return cur >= start && cur < end;
}

export function calcTrueSolarTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  loc: ResolvedLocation,
  applyChinaDst = true
): TrueSolarResult {
  const dstDeducted = applyChinaDst && isChinaHistoricalDst(year, month, day, hour, loc.regionId);
  const dstOffsetMin = dstDeducted ? -60 : 0;

  const dt = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const startOfYear = new Date(Date.UTC(year, 0, 1));
  const dayOfYear = Math.floor((dt.getTime() - startOfYear.getTime()) / 86400000) + 1;
  const B = (2 * Math.PI * (dayOfYear - 81)) / 365;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const lonOffset = (loc.lon - loc.tz * 15) * 4;
  const solarOffsetMin = Math.round(lonOffset + eot);
  const adj = new Date(dt.getTime() + (solarOffsetMin + dstOffsetMin) * 60000);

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
    offsetMinutes: solarOffsetMin,
    dstDeducted,
    formatted: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} ${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
    lon: loc.lon,
    tz: loc.tz,
    cityLabel: loc.cityLabel,
  };
}
