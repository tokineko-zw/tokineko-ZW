import { equationOfTime, possibleOffsets } from './civilTime';
import type { Lang } from './i18n';

export interface CityOption {
  name: string;
  group?: string;
  aliases: string[];
  lon: number;
  tz?: number;
  zone?: string;
  legacyName?: string;
}

export interface RegionOption {
  id: string;
  tz: number;
  defaultLon: number;
  zone?: string;
  labels: Record<Lang, string>;
  cities: CityOption[];
}

// New city-center longitudes from GeoNames (CC BY 4.0), via all-the-cities 3.1.0.
// https://www.geonames.org/ | https://creativecommons.org/licenses/by/4.0/
// Legacy combined labels keep their original reference point when reopening a chart.
export const REGIONS: RegionOption[] = [
  {
    id: 'cn',
    zone: 'Asia/Shanghai',
    tz: 8,
    defaultLon: 116.41,
    labels: { 'zh-CN': '中国大陆', 'zh-TW': '中國大陸', 'ja-JP': '中国本土' },
    cities: [
      // 直辖市
      { name: '北京市', group: '直辖市', aliases: ['北京', '朝阳', '朝陽', '海淀', '东城', '西城', '通州', '丰台', 'beijing'], lon: 116.4074 },
      { name: '上海市', group: '直辖市', aliases: ['上海', '浦东', '浦東', '徐汇', '徐匯', '静安', '靜安', '黄浦', '闵行', 'shanghai'], lon: 121.4737 },
      { name: '天津市', group: '直辖市', aliases: ['天津', '滨海', 'tianjin'], lon: 117.201 },
      { name: '重庆市', group: '直辖市', aliases: ['重庆', '重慶', '渝中', '江北', '南岸', 'chongqing'], lon: 106.5516 },
      // 广东省
      { name: '广州市', group: '广东省', aliases: ['广州', '廣州', '天河', '番禺', '越秀', '海珠', 'guangzhou'], lon: 113.2644 },
      { name: '深圳市', group: '广东省', aliases: ['深圳', '南山', '福田', '宝安', '寶安', '罗湖', '龙岗', 'shenzhen'], lon: 114.0579 },
      { name: '佛山市', group: '广东省', aliases: ['佛山', '顺德', '順德', '南海'], lon: 113.1214 },
      { name: '东莞市', group: '广东省', aliases: ['东莞', '東莞'], lon: 113.7518 },
      { name: '珠海市', group: '广东省', aliases: ['珠海'], lon: 113.5767 },
      { name: '惠州市', group: '广东省', aliases: ['惠州'], lon: 114.4168 },
      { name: '中山市', group: '广东省', aliases: ['中山'], lon: 113.3928 },
      { name: '江门市', group: '广东省', aliases: ['江门', '江門'], lon: 113.0819 },
      { name: '肇庆市', group: '广东省', aliases: ['肇庆', '肇慶'], lon: 112.4651 },
      { name: '汕头市', group: '广东省', aliases: ['汕头', '汕頭', '潮汕'], lon: 116.6819 },
      { name: '潮州市', group: '广东省', aliases: ['潮州'], lon: 116.6226 },
      { name: '揭阳市', group: '广东省', aliases: ['揭阳', '揭陽'], lon: 116.3728 },
      { name: '湛江市', group: '广东省', aliases: ['湛江'], lon: 110.3594 },
      { name: '茂名市', group: '广东省', aliases: ['茂名'], lon: 110.9254 },
      { name: '梅州市', group: '广东省', aliases: ['梅州'], lon: 116.1222 },
      { name: '清远市', group: '广东省', aliases: ['清远', '清遠'], lon: 113.056 },
      { name: '韶关市', group: '广东省', aliases: ['韶关', '韶關'], lon: 113.5975 },
      // 浙江省
      { name: '杭州市', group: '浙江省', aliases: ['杭州', '余杭', '餘杭', '西湖', '萧山', 'hangzhou'], lon: 120.1551 },
      { name: '宁波市', group: '浙江省', aliases: ['宁波', '寧波', 'ningbo'], lon: 121.544 },
      { name: '温州市', group: '浙江省', aliases: ['温州', '溫州', 'wenzhou'], lon: 120.6994 },
      { name: '嘉兴市', group: '浙江省', aliases: ['嘉兴', '嘉興'], lon: 120.7555 },
      { name: '湖州市', group: '浙江省', aliases: ['湖州'], lon: 120.0868 },
      { name: '绍兴市', group: '浙江省', aliases: ['绍兴', '紹興'], lon: 120.5802 },
      { name: '金华市（义乌）', group: '浙江省', aliases: ['金华', '金華', '义乌', '義烏'], lon: 119.6474 },
      { name: '台州市', group: '浙江省', aliases: ['台州'], lon: 121.4208 },
      { name: '丽水市', group: '浙江省', aliases: ['丽水', '麗水'], lon: 119.9228 },
      { name: '衢州市', group: '浙江省', aliases: ['衢州'], lon: 118.8595 },
      { name: '舟山市', group: '浙江省', aliases: ['舟山'], lon: 122.2072 },
      // 江苏省
      { name: '南京市', group: '江苏省', aliases: ['南京', 'nanjing'], lon: 118.7969 },
      { name: '苏州市', group: '江苏省', aliases: ['苏州', '蘇州', '昆山', '太仓', 'suzhou'], lon: 120.5853 },
      { name: '无锡市', group: '江苏省', aliases: ['无锡', '無錫', '江阴', 'wuxi'], lon: 120.3119 },
      { name: '常州市', group: '江苏省', aliases: ['常州'], lon: 119.9741 },
      { name: '南通市', group: '江苏省', aliases: ['南通'], lon: 120.8943 },
      { name: '徐州市', group: '江苏省', aliases: ['徐州'], lon: 117.2841 },
      { name: '扬州市', group: '江苏省', aliases: ['扬州', '揚州'], lon: 119.4129 },
      { name: '镇江市', group: '江苏省', aliases: ['镇江', '鎮江'], lon: 119.4258 },
      { name: '泰州市', group: '江苏省', aliases: ['泰州'], lon: 119.9231 },
      { name: '盐城市', group: '江苏省', aliases: ['盐城', '鹽城'], lon: 120.1636 },
      { name: '淮安市', group: '江苏省', aliases: ['淮安'], lon: 119.0153 },
      { name: '连云港市', group: '江苏省', aliases: ['连云港', '連雲港'], lon: 119.2216 },
      { name: '宿迁市', group: '江苏省', aliases: ['宿迁', '宿遷'], lon: 118.2752 },
      // 福建省
      { name: '福州市', group: '福建省', aliases: ['福州', '福清', 'fuzhou'], lon: 119.2965 },
      { name: '厦门市', group: '福建省', aliases: ['厦门', '廈門', 'xiamen'], lon: 118.0894 },
      { name: '泉州市', group: '福建省', aliases: ['泉州', '晋江', '石狮'], lon: 118.6757 },
      { name: '漳州市', group: '福建省', aliases: ['漳州'], lon: 117.6471 },
      { name: '莆田市', group: '福建省', aliases: ['莆田'], lon: 119.0078 },
      { name: '龙岩市', group: '福建省', aliases: ['龙岩', '龍岩'], lon: 117.0175 },
      { name: '三明市', group: '福建省', aliases: ['三明'], lon: 117.6387, legacyName: '三明市 / 南平市' },
      { name: '南平市', group: '福建省', aliases: ['南平'], lon: 118.17361 },
      { name: '武夷山市', group: '福建省', aliases: ['武夷山'], lon: 118.03066 },
      { name: '宁德市', group: '福建省', aliases: ['宁德', '寧德'], lon: 119.5479 },
      // 四川省
      { name: '成都市', group: '四川省', aliases: ['成都', '四川', 'chengdu'], lon: 104.0668 },
      { name: '绵阳市', group: '四川省', aliases: ['绵阳', '綿陽', '涪城'], lon: 104.6791 },
      { name: '德阳市', group: '四川省', aliases: ['德阳', '德陽'], lon: 104.398 },
      { name: '乐山市', group: '四川省', aliases: ['乐山', '樂山'], lon: 103.7656 },
      { name: '宜宾市', group: '四川省', aliases: ['宜宾', '宜賓'], lon: 104.6434 },
      { name: '泸州市', group: '四川省', aliases: ['泸州', '瀘州'], lon: 105.4423 },
      { name: '南充市', group: '四川省', aliases: ['南充'], lon: 106.1107 },
      { name: '达州市', group: '四川省', aliases: ['达州', '達州'], lon: 107.468 },
      // 湖北省
      { name: '武汉市', group: '湖北省', aliases: ['武汉', '武漢', 'wuhan'], lon: 114.3054 },
      { name: '宜昌市', group: '湖北省', aliases: ['宜昌'], lon: 111.2865 },
      { name: '襄阳市', group: '湖北省', aliases: ['襄阳', '襄陽'], lon: 112.1224 },
      { name: '荆州市', group: '湖北省', aliases: ['荆州', '荊州'], lon: 112.2397 },
      { name: '黄冈市', group: '湖北省', aliases: ['黄冈'], lon: 114.8723, legacyName: '黄冈市 / 孝感市' },
      { name: '孝感市', group: '湖北省', aliases: ['孝感'], lon: 113.92221 },
      { name: '十堰市', group: '湖北省', aliases: ['十堰'], lon: 110.798, legacyName: '十堰市 / 恩施' },
      { name: '恩施市', group: '湖北省', aliases: ['恩施'], lon: 109.48333 },
      // 湖南省
      { name: '长沙市', group: '湖南省', aliases: ['长沙', '長沙', 'changsha'], lon: 112.9388 },
      { name: '株洲市', group: '湖南省', aliases: ['株洲'], lon: 113.1338 },
      { name: '湘潭市', group: '湖南省', aliases: ['湘潭'], lon: 112.944 },
      { name: '衡阳市', group: '湖南省', aliases: ['衡阳', '衡陽'], lon: 112.5719 },
      { name: '岳阳市', group: '湖南省', aliases: ['岳阳', '岳陽'], lon: 113.1289 },
      { name: '常德市', group: '湖南省', aliases: ['常德'], lon: 111.6985, legacyName: '常德市 / 张家界' },
      { name: '张家界市', group: '湖南省', aliases: ['张家界', '張家界'], lon: 110.47833 },
      { name: '郴州市', group: '湖南省', aliases: ['郴州'], lon: 113.0147 },
      // 山东省
      { name: '济南市', group: '山东省', aliases: ['济南', '濟南', 'jinan'], lon: 117.1201 },
      { name: '青岛市', group: '山东省', aliases: ['青岛', '青島', 'qingdao'], lon: 120.3826 },
      { name: '烟台市', group: '山东省', aliases: ['烟台', '煙台'], lon: 121.4479 },
      { name: '威海市', group: '山东省', aliases: ['威海'], lon: 122.1204 },
      { name: '潍坊市', group: '山东省', aliases: ['潍坊', '濰坊'], lon: 119.1618 },
      { name: '临沂市', group: '山东省', aliases: ['临沂', '臨沂'], lon: 118.3564 },
      { name: '淄博市', group: '山东省', aliases: ['淄博'], lon: 118.0549 },
      { name: '济宁市', group: '山东省', aliases: ['济宁', '濟寧', '曲阜'], lon: 116.5872 },
      // 河南省
      { name: '郑州市', group: '河南省', aliases: ['郑州', '鄭州', 'zhengzhou'], lon: 113.6254 },
      { name: '洛阳市', group: '河南省', aliases: ['洛阳', '洛陽'], lon: 112.454 },
      { name: '开封市', group: '河南省', aliases: ['开封', '開封'], lon: 114.3076 },
      { name: '南阳市', group: '河南省', aliases: ['南阳', '南陽'], lon: 112.5283 },
      { name: '新乡市', group: '河南省', aliases: ['新乡', '新鄉'], lon: 113.9268, legacyName: '新乡市 / 安阳市' },
      { name: '安阳市', group: '河南省', aliases: ['安阳', '安陽'], lon: 114.38278 },
      { name: '商丘市', group: '河南省', aliases: ['商丘'], lon: 115.6563, legacyName: '商丘市 / 周口市' },
      { name: '周口市', group: '河南省', aliases: ['周口'], lon: 114.63333 },
      // 安徽 / 江西
      { name: '合肥市', group: '安徽 / 江西', aliases: ['合肥', '安徽', 'hefei'], lon: 117.2272 },
      { name: '芜湖市', group: '安徽 / 江西', aliases: ['芜湖', '蕪湖'], lon: 118.4331 },
      { name: '蚌埠市', group: '安徽 / 江西', aliases: ['蚌埠'], lon: 117.3897, legacyName: '蚌埠市 / 阜阳市' },
      { name: '阜阳市', group: '安徽 / 江西', aliases: ['阜阳', '阜陽'], lon: 115.81667 },
      { name: '黄山市', group: '安徽 / 江西', aliases: ['黄山', '黃山'], lon: 118.3375 },
      { name: '南昌市', group: '安徽 / 江西', aliases: ['南昌', '江西', 'nanchang'], lon: 115.8582 },
      { name: '赣州市', group: '安徽 / 江西', aliases: ['赣州', '贛州'], lon: 114.9337 },
      { name: '九江市', group: '安徽 / 江西', aliases: ['九江'], lon: 115.9928 },
      { name: '景德镇市', group: '安徽 / 江西', aliases: ['景德镇'], lon: 117.1785, legacyName: '景德镇市 / 上饶市' },
      { name: '上饶市', group: '安徽 / 江西', aliases: ['上饶', '上饒'], lon: 117.94287 },
      // 华北（河北 / 山西 / 内蒙古）
      { name: '石家庄市', group: '华北地区', aliases: ['石家庄', '石家莊', '河北'], lon: 114.5149 },
      { name: '唐山市', group: '华北地区', aliases: ['唐山'], lon: 118.1802 },
      { name: '保定市', group: '华北地区', aliases: ['保定'], lon: 115.4646 },
      { name: '廊坊市', group: '华北地区', aliases: ['廊坊'], lon: 116.6838 },
      { name: '秦皇岛市', group: '华北地区', aliases: ['秦皇岛', '秦皇島'], lon: 119.5996 },
      { name: '邯郸市', group: '华北地区', aliases: ['邯郸', '邯鄲'], lon: 114.539 },
      { name: '太原市', group: '华北地区', aliases: ['太原', '山西'], lon: 112.5489 },
      { name: '大同市', group: '华北地区', aliases: ['大同'], lon: 113.3001 },
      { name: '呼和浩特市', group: '华北地区', aliases: ['呼和浩特', '内蒙古', '內蒙古'], lon: 111.7492 },
      { name: '包头市', group: '华北地区', aliases: ['包头', '包頭'], lon: 109.8404 },
      // 东北三省
      { name: '沈阳市', group: '东北三省', aliases: ['沈阳', '瀋陽', '辽宁', '遼寧', 'shenyang'], lon: 123.4315 },
      { name: '大连市', group: '东北三省', aliases: ['大连', '大連', 'dalian'], lon: 121.6147 },
      { name: '鞍山市', group: '东北三省', aliases: ['鞍山'], lon: 122.9946, legacyName: '鞍山市 / 抚顺市' },
      { name: '抚顺市', group: '东北三省', aliases: ['抚顺', '撫順'], lon: 123.94363 },
      { name: '长春市', group: '东北三省', aliases: ['长春', '長春', '吉林省'], lon: 125.3235 },
      { name: '吉林市', group: '东北三省', aliases: ['吉林市'], lon: 126.5496 },
      { name: '哈尔滨市', group: '东北三省', aliases: ['哈尔滨', '哈爾濱', '黑龙江', '黑龍江'], lon: 126.5349 },
      { name: '齐齐哈尔市', group: '东北三省', aliases: ['齐齐哈尔'], lon: 123.9182, legacyName: '齐齐哈尔 / 大庆' },
      { name: '大庆市', group: '东北三省', aliases: ['大庆', '大慶'], lon: 125 },
      // 华南（广西 / 海南）
      { name: '南宁市', group: '广西 / 海南', aliases: ['南宁', '南寧', '广西', '廣西'], lon: 108.3665 },
      { name: '桂林市', group: '广西 / 海南', aliases: ['桂林'], lon: 110.2902 },
      { name: '柳州市', group: '广西 / 海南', aliases: ['柳州'], lon: 109.4281 },
      { name: '北海市', group: '广西 / 海南', aliases: ['北海'], lon: 109.1193 },
      { name: '海口市', group: '广西 / 海南', aliases: ['海口', '海南'], lon: 110.1983 },
      { name: '三亚市', group: '广西 / 海南', aliases: ['三亚', '三亞'], lon: 109.5119 },
      // 西南（云南 / 贵州 / 西藏）
      { name: '昆明市', group: '西南地区', aliases: ['昆明', '云南', '雲南'], lon: 102.8329 },
      { name: '大理市', group: '西南地区', aliases: ['大理'], lon: 100.2256, legacyName: '大理 / 丽江' },
      { name: '丽江市', group: '西南地区', aliases: ['丽江', '麗江'], lon: 100.22072 },
      { name: '贵阳市', group: '西南地区', aliases: ['贵阳', '貴陽', '贵州', '貴州'], lon: 106.6302 },
      { name: '遵义市', group: '西南地区', aliases: ['遵义', '遵義'], lon: 106.9274 },
      { name: '拉萨市', group: '西南地区', aliases: ['拉萨', '拉薩', '西藏'], lon: 91.1172 },
      // 西北（陕西 / 甘肃 / 宁夏 / 青海 / 新疆）
      { name: '西安市', group: '西北地区', aliases: ['西安', '陕西', '陝西', '咸阳', 'xian'], lon: 108.9398 },
      { name: '宝鸡市', group: '西北地区', aliases: ['宝鸡'], lon: 107.1449, legacyName: '宝鸡市 / 汉中市' },
      { name: '汉中市', group: '西北地区', aliases: ['汉中', '漢中'], lon: 107.02214 },
      { name: '兰州市', group: '西北地区', aliases: ['兰州', '蘭州', '甘肃', '甘肅'], lon: 103.8343 },
      { name: '天水市', group: '西北地区', aliases: ['天水'], lon: 105.7249, legacyName: '天水市 / 敦煌' },
      { name: '敦煌市', group: '西北地区', aliases: ['敦煌'], lon: 94.6620 },
      { name: '酒泉市', group: '西北地区', aliases: ['酒泉', '肃州', '肅州'], lon: 98.4943 },
      { name: '银川市', group: '西北地区', aliases: ['银川', '銀川', '宁夏', '寧夏'], lon: 106.2309 },
      { name: '西宁市', group: '西北地区', aliases: ['西宁', '西寧', '青海'], lon: 101.7782 },
      { name: '乌鲁木齐市', group: '西北地区', aliases: ['乌鲁木齐', '烏魯木齊', '新疆', 'urumqi'], lon: 87.6168 },
      { name: '喀什市', group: '西北地区', aliases: ['喀什'], lon: 75.9897 },
    ],
  },
  {
    id: 'tw',
    zone: 'Asia/Taipei',
    tz: 8,
    defaultLon: 121.56,
    labels: { 'zh-CN': '台湾', 'zh-TW': '台灣', 'ja-JP': '台湾' },
    cities: [
      { name: '台北市', group: '北部', aliases: ['台北', '臺北', '大安', '信义', '信義', '松山', '中山', '内湖', '內湖', '士林', '北投', '万华', '萬華', 'taipei'], lon: 121.5654 },
      { name: '新北市（板桥 / 中和 / 新庄）', group: '北部', aliases: ['新北', '板桥', '板橋', '中和', '永和', '新庄', '新莊', '三重', '土城', '新店', '淡水', '林口'], lon: 121.4628 },
      { name: '基隆市', group: '北部', aliases: ['基隆'], lon: 121.7392 },
      { name: '桃园市（中坜 / 桃园区）', group: '北部', aliases: ['桃园', '桃園', '中坜', '中壢', '龟山', '龜山', '八德'], lon: 121.301 },
      { name: '新竹市', group: '北部', aliases: ['新竹', '新竹市'], lon: 120.9675 },
      { name: '新竹县（竹北）', group: '北部', aliases: ['新竹县', '新竹縣', '竹北'], lon: 121.0079 },
      { name: '宜兰县（宜兰 / 罗东）', group: '北部', aliases: ['宜兰', '宜蘭', '宜蘭縣', '罗东', '羅東'], lon: 121.753 },
      { name: '苗栗县', group: '中部', aliases: ['苗栗', '苗栗縣', '头份', '頭份'], lon: 120.8214 },
      { name: '台中市', group: '中部', aliases: ['台中', '臺中', '西屯', '北屯', '南屯', '丰原', '豐原', '大里'], lon: 120.6736 },
      { name: '彰化县（彰化 / 员林）', group: '中部', aliases: ['彰化', '彰化縣', '员林', '員林'], lon: 120.5161 },
      { name: '南投县', group: '中部', aliases: ['南投', '南投縣', '草屯', '埔里'], lon: 120.6869 },
      { name: '云林县（斗六 / 虎尾）', group: '中部', aliases: ['云林', '雲林', '雲林縣', '斗六', '虎尾'], lon: 120.543 },
      { name: '嘉义市', group: '南部', aliases: ['嘉义', '嘉義', '嘉義市'], lon: 120.4491 },
      { name: '嘉义县', group: '南部', aliases: ['嘉義縣', '嘉义县', '民雄'], lon: 120.4328 },
      { name: '台南市', group: '南部', aliases: ['台南', '臺南', '安平', '永康', '新营', '新營'], lon: 120.227 },
      { name: '高雄市', group: '南部', aliases: ['高雄', '左营', '左營', '苓雅', '凤山', '鳳山', '三民'], lon: 120.3014 },
      { name: '屏东县（屏东 / 恒春）', group: '南部', aliases: ['屏东', '屏東', '屏東縣', '恒春', '恆春'], lon: 120.4879 },
      { name: '花莲县', group: '东部 / 离岛', aliases: ['花莲', '花蓮', '花蓮縣'], lon: 121.6015 },
      { name: '台东县', group: '东部 / 离岛', aliases: ['台东', '台東', '臺東', '台東縣'], lon: 121.1438 },
      { name: '澎湖县', group: '东部 / 离岛', aliases: ['澎湖', '马公', '馬公'], lon: 119.5793 },
      { name: '金门县', group: '东部 / 离岛', aliases: ['金门', '金門'], lon: 118.3186 },
      { name: '连江县（马祖）', group: '东部 / 离岛', aliases: ['马祖', '馬祖', '连江', '連江'], lon: 119.9513 },
    ],
  },
  {
    id: 'hkmo',
    tz: 8,
    defaultLon: 114.17,
    labels: { 'zh-CN': '香港 / 澳门', 'zh-TW': '香港 / 澳門', 'ja-JP': '香港・マカオ' },
    cities: [
      { name: '香港岛（中环 / 铜锣湾 / 湾仔）', group: '香港', aliases: ['香港', '香港島', '中环', '中環', '铜锣湾', '銅鑼灣', '湾仔', '灣仔', '太古', '北角', 'hongkong'], lon: 114.1577, zone: 'Asia/Hong_Kong' },
      { name: '九龙（尖沙咀 / 旺角 / 观塘）', group: '香港', aliases: ['九龙', '九龍', '尖沙咀', '旺角', '观塘', '觀塘', '九龙塘', '红磡'], lon: 114.1722, zone: 'Asia/Hong_Kong' },
      { name: '新界东（沙田 / 大埔 / 将军澳）', group: '香港', aliases: ['沙田', '大埔', '将军澳', '將軍澳', '粉岭', '上水', '西贡'], lon: 114.1912, zone: 'Asia/Hong_Kong' },
      { name: '新界西（荃湾 / 屯门 / 元朗）', group: '香港', aliases: ['新界', '荃湾', '荃灣', '屯门', '屯門', '元朗', '天水围', '葵涌'], lon: 113.9776, zone: 'Asia/Hong_Kong' },
      { name: '大屿山（东涌 / 机场）', group: '香港', aliases: ['大屿山', '大嶼山', '东涌', '東涌', '离岛', '離島'], lon: 113.9438, zone: 'Asia/Hong_Kong' },
      { name: '澳门半岛', group: '澳门', aliases: ['澳门', '澳門', 'macau'], lon: 113.5439, zone: 'Asia/Macau' },
      { name: '澳门氹仔 / 路环', group: '澳门', aliases: ['氹仔', '路环', '路環', '路氹'], lon: 113.5594, zone: 'Asia/Macau' },
    ],
  },
  {
    id: 'jp',
    zone: 'Asia/Tokyo',
    tz: 9,
    defaultLon: 139.69,
    labels: { 'zh-CN': '日本', 'zh-TW': '日本', 'ja-JP': '日本' },
    cities: [
      // 关东
      { name: '東京都（渋谷 / 新宿 / 港区）', group: '関東', aliases: ['东京', '東京', '東京都', '涩谷', '渋谷', '新宿', '港区', '港區', '世田谷', '品川', 'tokyo'], lon: 139.6917 },
      { name: '神奈川県（横浜市）', group: '関東', aliases: ['神奈川', '横滨', '橫濱', '横浜', '相模原'], lon: 139.638, legacyName: '神奈川県（横浜 / 川崎）' },
      { name: '神奈川県（川崎市）', group: '関東', aliases: ['川崎'], lon: 139.71722 },
      { name: '埼玉県（さいたま市）', group: '関東', aliases: ['埼玉', '大宫', '大宮', 'さいたま'], lon: 139.6489, legacyName: '埼玉県（さいたま / 川越）' },
      { name: '埼玉県（川越市）', group: '関東', aliases: ['川越'], lon: 139.48528 },
      { name: '千葉県（千葉市）', group: '関東', aliases: ['千叶', '千葉'], lon: 140.1233, legacyName: '千葉県（千葉 / 船橋）' },
      { name: '千葉県（船橋市）', group: '関東', aliases: ['船桥', '船橋'], lon: 140.01148 },
      { name: '千葉県（柏市）', group: '関東', aliases: ['柏'], lon: 139.97732 },
      { name: '茨城県（水戸市）', group: '関東', aliases: ['茨城', '水户', '水戸'], lon: 140.4468, legacyName: '茨城県（水戸 / つくば）' },
      { name: '茨城県（つくば市）', group: '関東', aliases: ['筑波', 'つくば'], lon: 140.1 },
      { name: '栃木県（宇都宮）', group: '関東', aliases: ['栃木', '宇都宫', '宇都宮'], lon: 139.8836 },
      { name: '群馬県（前橋市）', group: '関東', aliases: ['群马', '群馬', '前橋'], lon: 139.0608, legacyName: '群馬県（前橋 / 高崎）' },
      { name: '群馬県（高崎市）', group: '関東', aliases: ['高崎'], lon: 139.01667 },
      // 关西
      { name: '大阪府（大阪市）', group: '関西', aliases: ['大阪', '梅田', '难波', '難波', 'osaka'], lon: 135.5023, legacyName: '大阪府（大阪市 / 堺市）' },
      { name: '大阪府（堺市）', group: '関西', aliases: ['堺'], lon: 135.46667 },
      { name: '京都府（京都市）', group: '関西', aliases: ['京都', 'kyoto'], lon: 135.7681 },
      { name: '兵庫県（神戸市）', group: '関西', aliases: ['兵库', '兵庫', '神户', '神戶', '神戸'], lon: 135.1955, legacyName: '兵庫県（神戸 / 姫路）' },
      { name: '兵庫県（姫路市）', group: '関西', aliases: ['姫路'], lon: 134.7 },
      { name: '奈良県（奈良市）', group: '関西', aliases: ['奈良'], lon: 135.8048 },
      { name: '滋賀県（大津市）', group: '関西', aliases: ['滋贺', '滋賀', '大津'], lon: 135.8686 },
      { name: '和歌山県（和歌山市）', group: '関西', aliases: ['和歌山'], lon: 135.1675 },
      // 中部
      { name: '愛知県（名古屋市）', group: '中部', aliases: ['爱知', '愛知', '名古屋', 'nagoya'], lon: 136.9066 },
      { name: '静岡県（静岡市）', group: '中部', aliases: ['静冈', '靜岡', '静岡'], lon: 138.3831, legacyName: '静岡県（静岡 / 浜松）' },
      { name: '静岡県（浜松市）', group: '中部', aliases: ['滨松', '濱松', '浜松'], lon: 137.73333 },
      { name: '新潟県（新潟市）', group: '中部', aliases: ['新潟'], lon: 139.0364 },
      { name: '石川県（金沢市）', group: '中部', aliases: ['石川', '金泽', '金沢'], lon: 136.6562 },
      { name: '富山県（富山市）', group: '中部', aliases: ['富山'], lon: 137.2137 },
      { name: '福井県（福井市）', group: '中部', aliases: ['福井'], lon: 136.2195 },
      { name: '長野県（長野市）', group: '中部', aliases: ['长野', '長野'], lon: 138.1812, legacyName: '長野県（長野 / 松本）' },
      { name: '長野県（松本市）', group: '中部', aliases: ['松本'], lon: 137.96667 },
      { name: '岐阜県（岐阜市）', group: '中部', aliases: ['岐阜'], lon: 136.7223 },
      { name: '三重県（津 / 四日市）', group: '中部', aliases: ['三重', '四日市'], lon: 136.5086 },
      // 北海道 / 东北
      { name: '北海道（札幌市）', group: '北海道・東北', aliases: ['北海道', '札幌', 'sapporo'], lon: 141.3545 },
      { name: '北海道（函館市）', group: '北海道・東北', aliases: ['函馆', '函館'], lon: 140.7288, legacyName: '北海道（旭川 / 函館）' },
      { name: '北海道（旭川市）', group: '北海道・東北', aliases: ['旭川'], lon: 142.36489 },
      { name: '宮城県（仙台市）', group: '北海道・東北', aliases: ['宫城', '宮城', '仙台'], lon: 140.8694 },
      { name: '青森県（青森市）', group: '北海道・東北', aliases: ['青森'], lon: 140.74 },
      { name: '岩手県（盛岡市）', group: '北海道・東北', aliases: ['岩手', '盛冈', '盛岡'], lon: 141.1527 },
      { name: '秋田県（秋田市）', group: '北海道・東北', aliases: ['秋田'], lon: 140.1024 },
      { name: '福島県（郡山市）', group: '北海道・東北', aliases: ['郡山'], lon: 140.3881, legacyName: '福島県（郡山 / 福島）' },
      { name: '福島県（福島市）', group: '北海道・東北', aliases: ['福岛', '福島'], lon: 140.46667 },
      // 中国 / 四国
      { name: '広島県（広島市）', group: '中国・四国', aliases: ['广岛', '廣島', '広島'], lon: 132.4553 },
      { name: '岡山県（岡山市）', group: '中国・四国', aliases: ['冈山', '岡山'], lon: 133.9195 },
      { name: '山口県（山口市）', group: '中国・四国', aliases: ['山口'], lon: 131.4714, legacyName: '山口県（山口 / 下関）' },
      { name: '山口県（下関市）', group: '中国・四国', aliases: ['下关', '下関'], lon: 130.95 },
      { name: '愛媛県（松山市）', group: '中国・四国', aliases: ['爱媛', '愛媛', '松山'], lon: 132.7657 },
      { name: '香川県（高松市）', group: '中国・四国', aliases: ['香川', '高松'], lon: 134.0466 },
      { name: '高知県（高知市）', group: '中国・四国', aliases: ['高知'], lon: 133.5311, legacyName: '高知県 / 徳島県' },
      { name: '徳島県（徳島市）', group: '中国・四国', aliases: ['德岛', '徳島'], lon: 134.56667 },
      // 九州 / 冲绳
      { name: '福岡県（福岡 / 博多）', group: '九州・沖縄', aliases: ['福冈', '福岡', '博多', '北九州', 'fukuoka'], lon: 130.4017 },
      { name: '熊本県（熊本市）', group: '九州・沖縄', aliases: ['熊本'], lon: 130.7079 },
      { name: '長崎県（長崎市）', group: '九州・沖縄', aliases: ['长崎', '長崎'], lon: 129.8737 },
      { name: '鹿児島県（鹿児島市）', group: '九州・沖縄', aliases: ['鹿儿岛', '鹿兒島', '鹿児島'], lon: 130.5571 },
      { name: '大分県（大分市）', group: '九州・沖縄', aliases: ['大分'], lon: 131.6126, legacyName: '大分県 / 宮崎県' },
      { name: '宮崎県（宮崎市）', group: '九州・沖縄', aliases: ['宫崎', '宮崎'], lon: 131.41667 },
      { name: '沖縄県（那覇市）', group: '九州・沖縄', aliases: ['冲绳', '沖繩', '沖縄', '那霸', '那覇'], lon: 127.6792 },
    ],
  },
  {
    id: 'kr',
    zone: 'Asia/Seoul',
    tz: 9,
    defaultLon: 126.98,
    labels: { 'zh-CN': '韩国', 'zh-TW': '韓國', 'ja-JP': '韓国' },
    cities: [
      { name: '首尔特别市（서울 / 江南）', group: '首都圈', aliases: ['首尔', '首爾', '서울', '江南', 'seoul'], lon: 126.978 },
      { name: '京畿道（水原 / 城南）', group: '首都圈', aliases: ['京畿', '水原', '城南', 'suwon'], lon: 127.0286 },
      { name: '仁川广域市（인천）', group: '首都圈', aliases: ['仁川', '인천', 'incheon'], lon: 126.7052 },
      { name: '釜山广域市（부산 / 海云台）', group: '地方广域市', aliases: ['釜山', '부산', '海云台', '海雲台', 'busan'], lon: 129.0756 },
      { name: '大邱广域市（대구）', group: '地方广域市', aliases: ['大邱', '대구', 'daegu'], lon: 128.6014 },
      { name: '大田广域市（대전）', group: '地方广域市', aliases: ['大田', '대전'], lon: 127.3845 },
      { name: '光州广域市（광주）', group: '地方广域市', aliases: ['光州', '광주'], lon: 126.8526 },
      { name: '蔚山广域市（울산）', group: '地方广域市', aliases: ['蔚山', '울산'], lon: 129.3114 },
      { name: '济州特别自治道（제주）', group: '济州', aliases: ['济州', '濟州', '제주', 'jeju'], lon: 126.5312 },
    ],
  },
  {
    id: 'sea',
    tz: 8,
    defaultLon: 103.82,
    labels: { 'zh-CN': '东南亚 (新马泰越)', 'zh-TW': '東南亞 (新馬泰越)', 'ja-JP': '東南アジア' },
    cities: [
      { name: '新加坡 (Singapore)', group: '新加坡', aliases: ['新加坡', 'singapore'], lon: 103.8198, tz: 8, zone: 'Asia/Singapore' },
      { name: '吉隆坡', group: '马来西亚', aliases: ['吉隆坡', 'kl', 'kuala lumpur'], lon: 101.6869, tz: 8, zone: 'Asia/Kuala_Lumpur', legacyName: '吉隆坡 / 雪兰莪' },
      { name: '莎阿南（雪兰莪）', group: '马来西亚', aliases: ['雪兰莪', '雪蘭莪', '莎阿南', 'shah alam'], lon: 101.53281, tz: 8, zone: 'Asia/Kuala_Lumpur' },
      { name: '槟城 (Penang)', group: '马来西亚', aliases: ['槟城', '檳城', 'penang'], lon: 100.3327, tz: 8, zone: 'Asia/Kuala_Lumpur' },
      { name: '新山 (Johor Bahru)', group: '马来西亚', aliases: ['新山', '柔佛', 'johor'], lon: 103.7414, tz: 8, zone: 'Asia/Kuala_Lumpur' },
      { name: '马六甲', group: '马来西亚', aliases: ['马六甲', '馬六甲'], lon: 102.2501, tz: 8, zone: 'Asia/Kuala_Lumpur', legacyName: '怡保 / 马六甲' },
      { name: '怡保', group: '马来西亚', aliases: ['怡保', 'ipoh'], lon: 101.0829, tz: 8, zone: 'Asia/Kuala_Lumpur' },
      { name: '沙巴（亚庇）', group: '马来西亚', aliases: ['沙巴', '亚庇'], lon: 116.0735, tz: 8, zone: 'Asia/Kuching', legacyName: '沙巴（亚庇）/ 砂拉越（古晋）' },
      { name: '砂拉越（古晋）', group: '马来西亚', aliases: ['古晋', '古晉', '砂拉越', 'kuching'], lon: 110.33333, tz: 8, zone: 'Asia/Kuching' },
      { name: '曼谷 (Bangkok · UTC+7)', group: '泰国', aliases: ['曼谷', '泰国', '泰國', 'bangkok'], lon: 100.5018, tz: 7, zone: 'Asia/Bangkok' },
      { name: '清迈 (Chiang Mai · UTC+7)', group: '泰国', aliases: ['清迈', '清邁', 'chiang mai'], lon: 98.9853, tz: 7, zone: 'Asia/Bangkok' },
      { name: '普吉岛 (Phuket · UTC+7)', group: '泰国', aliases: ['普吉', '布吉', 'phuket'], lon: 98.3923, tz: 7, zone: 'Asia/Bangkok' },
      { name: '胡志明市 (HCMC · UTC+7)', group: '越南', aliases: ['胡志明', '西贡', '越南', 'hcmc'], lon: 106.6297, tz: 7, zone: 'Asia/Ho_Chi_Minh' },
      { name: '河内 (Hanoi · UTC+7)', group: '越南', aliases: ['河内', '河內', 'hanoi'], lon: 105.8342, tz: 7, zone: 'Asia/Ho_Chi_Minh' },
      { name: '马尼拉 (Manila · UTC+8)', group: '菲律宾 / 印尼', aliases: ['马尼拉', '馬尼拉', '菲律宾', '菲律賓', 'manila'], lon: 120.9842, tz: 8, zone: 'Asia/Manila' },
      { name: '雅加达 (Jakarta · UTC+7)', group: '菲律宾 / 印尼', aliases: ['雅加达', '雅加達', '印尼', 'jakarta'], lon: 106.8456, tz: 7, zone: 'Asia/Jakarta' },
      { name: '巴厘岛 (Bali · UTC+8)', group: '菲律宾 / 印尼', aliases: ['巴厘', '峇里', 'bali'], lon: 115.1889, tz: 8, zone: 'Asia/Makassar' },
    ],
  },
  {
    id: 'usw',
    tz: -8,
    defaultLon: -122.33,
    labels: { 'zh-CN': '北美西部', 'zh-TW': '北美西部', 'ja-JP': '北米西部' },
    cities: [
      { name: '洛杉矶 (Los Angeles)', group: '美国西岸', aliases: ['洛杉矶', '洛杉磯', 'la'], lon: -118.2437, tz: -8, zone: 'America/Los_Angeles' },
      { name: '尔湾 (Irvine)', group: '美国西岸', aliases: ['尔湾', '爾灣', 'irvine'], lon: -117.82311, tz: -8, zone: 'America/Los_Angeles' },
      { name: '旧金山 (San Francisco)', group: '美国西岸', aliases: ['旧金山', '舊金山', '三藩市', 'sf'], lon: -122.4194, tz: -8, zone: 'America/Los_Angeles', legacyName: '旧金山 / 硅谷 (San Francisco)' },
      { name: '圣何塞 (San Jose)', group: '美国西岸', aliases: ['硅谷', '矽谷', 'san jose', '圣何塞', '聖荷西'], lon: -121.89496, tz: -8, zone: 'America/Los_Angeles' },
      { name: '圣地亚哥 (San Diego)', group: '美国西岸', aliases: ['圣地亚哥', '聖地牙哥', 'san diego'], lon: -117.1611, tz: -8, zone: 'America/Los_Angeles' },
      { name: '西雅图 (Seattle)', group: '美国西岸', aliases: ['西雅图', '西雅圖', 'seattle'], lon: -122.3321, tz: -8, zone: 'America/Los_Angeles' },
      { name: '波特兰 (Portland)', group: '美国西岸', aliases: ['波特兰', '波特蘭', 'portland'], lon: -122.6765, tz: -8, zone: 'America/Los_Angeles' },
      { name: '拉斯维加斯 (Las Vegas)', group: '美国西岸', aliases: ['拉斯维加斯', 'las vegas'], lon: -115.1398, tz: -8, zone: 'America/Los_Angeles' },
      { name: '丹佛 (Denver · UTC-7)', group: '美国山区', aliases: ['丹佛', 'denver'], lon: -104.9903, tz: -7, zone: 'America/Denver' },
      { name: '凤凰城 (Phoenix · UTC-7)', group: '美国山区', aliases: ['凤凰城', '鳳凰城', 'phoenix'], lon: -112.074, tz: -7, zone: 'America/Phoenix' },
      { name: '温哥华 (Vancouver)', group: '加拿大西部', aliases: ['温哥华', '溫哥華', '列治文', 'vancouver'], lon: -123.1207, tz: -8, zone: 'America/Vancouver' },
      { name: '卡尔加里 (Calgary · UTC-7)', group: '加拿大西部', aliases: ['卡尔加里', '卡爾加里', 'calgary'], lon: -114.0719, tz: -7, zone: 'America/Edmonton' },
      { name: '檀香山 (Honolulu · UTC-10)', group: '夏威夷', aliases: ['檀香山', '夏威夷', 'honolulu'], lon: -157.8583, tz: -10, zone: 'Pacific/Honolulu' },
    ],
  },
  {
    id: 'use',
    tz: -5,
    defaultLon: -74.01,
    labels: { 'zh-CN': '北美中东部', 'zh-TW': '北美中東部', 'ja-JP': '北米中東部' },
    cities: [
      { name: '纽约 (New York)', group: '美国东岸', aliases: ['纽约', '紐約', 'nyc', 'manhattan', '法拉盛'], lon: -74.006, tz: -5, zone: 'America/New_York' },
      { name: '波士顿 (Boston)', group: '美国东岸', aliases: ['波士顿', '波士頓', 'boston'], lon: -71.0589, tz: -5, zone: 'America/New_York' },
      { name: '华盛顿 (Washington D.C.)', group: '美国东岸', aliases: ['华盛顿', '華盛頓', 'dc'], lon: -77.0369, tz: -5, zone: 'America/New_York' },
      { name: '费城 (Philadelphia)', group: '美国东岸', aliases: ['费城', '費城', 'philadelphia'], lon: -75.1652, tz: -5, zone: 'America/New_York' },
      { name: '亚特兰大 (Atlanta)', group: '美国东岸', aliases: ['亚特兰大', '亞特蘭大', 'atlanta'], lon: -84.388, tz: -5, zone: 'America/New_York' },
      { name: '迈阿密 (Miami)', group: '美国东岸', aliases: ['迈阿密', '邁阿密', 'miami'], lon: -80.1918, tz: -5, zone: 'America/New_York' },
      { name: '芝加哥 (Chicago · UTC-6)', group: '美国中部', aliases: ['芝加哥', 'chicago'], lon: -87.6298, tz: -6, zone: 'America/Chicago' },
      { name: '休斯顿 (Houston · UTC-6)', group: '美国中部', aliases: ['休斯顿', '休士頓', 'houston'], lon: -95.3698, tz: -6, zone: 'America/Chicago' },
      { name: '达拉斯 (Dallas)', group: '美国中部', aliases: ['达拉斯', 'dallas'], lon: -96.797, tz: -6, zone: 'America/Chicago', legacyName: '达拉斯 / 奥斯汀 (Dallas · UTC-6)' },
      { name: '奥斯汀 (Austin)', group: '美国中部', aliases: ['奧斯汀', '奥斯汀', 'austin'], lon: -97.74306, tz: -6, zone: 'America/Chicago' },
      { name: '多伦多 (Toronto)', group: '加拿大东部', aliases: ['多伦多', '多倫多', '万锦', '萬錦', 'toronto'], lon: -79.3832, tz: -5, zone: 'America/Toronto' },
      { name: '蒙特利尔 (Montreal)', group: '加拿大东部', aliases: ['蒙特利尔', '蒙特利爾', 'montreal'], lon: -73.5673, tz: -5, zone: 'America/Toronto' },
      { name: '渥太华 (Ottawa)', group: '加拿大东部', aliases: ['渥太华', '渥太華', 'ottawa'], lon: -75.6972, tz: -5, zone: 'America/Toronto' },
    ],
  },
  {
    id: 'euau',
    tz: 10,
    defaultLon: 151.21,
    labels: { 'zh-CN': '澳新 / 欧洲 / 中东', 'zh-TW': '澳紐 / 歐洲 / 中東', 'ja-JP': '豪州・欧州・中東' },
    cities: [
      { name: '悉尼 (Sydney · UTC+10)', group: '澳大利亚', aliases: ['悉尼', '雪梨', 'sydney'], lon: 151.2093, tz: 10, zone: 'Australia/Sydney' },
      { name: '墨尔本 (Melbourne · UTC+10)', group: '澳大利亚', aliases: ['墨尔本', '墨爾本', 'melbourne'], lon: 144.9631, tz: 10, zone: 'Australia/Melbourne' },
      { name: '布里斯班 (Brisbane · UTC+10)', group: '澳大利亚', aliases: ['布里斯班', '布里斯本', 'brisbane'], lon: 153.026, tz: 10, zone: 'Australia/Brisbane' },
      { name: '珀斯 (Perth · UTC+8)', group: '澳大利亚', aliases: ['珀斯', '伯斯', 'perth'], lon: 115.8605, tz: 8, zone: 'Australia/Perth' },
      { name: '阿德莱德 (Adelaide · UTC+9.5)', group: '澳大利亚', aliases: ['阿德莱德', 'adelaide'], lon: 138.6007, tz: 9.5, zone: 'Australia/Adelaide' },
      { name: '奥克兰 (Auckland · UTC+12)', group: '新西兰', aliases: ['奥克兰', '奧克蘭', 'auckland'], lon: 174.7633, tz: 12, zone: 'Pacific/Auckland' },
      { name: '惠灵顿 (Wellington)', group: '新西兰', aliases: ['惠灵顿', 'wellington'], lon: 174.7762, tz: 12, zone: 'Pacific/Auckland', legacyName: '惠灵顿 / 基督城 (UTC+12)' },
      { name: '基督城 (Christchurch)', group: '新西兰', aliases: ['基督城', 'christchurch'], lon: 172.63333, tz: 12, zone: 'Pacific/Auckland' },
      { name: '伦敦 (London · UTC+0)', group: '英国 / 爱尔兰', aliases: ['伦敦', '倫敦', 'london'], lon: -0.1276, tz: 0, zone: 'Europe/London' },
      { name: '曼彻斯特 (Manchester)', group: '英国 / 爱尔兰', aliases: ['曼彻斯特', 'manchester'], lon: -2.2426, tz: 0, zone: 'Europe/London', legacyName: '曼彻斯特 / 爱丁堡 (UTC+0)' },
      { name: '爱丁堡 (Edinburgh)', group: '英国 / 爱尔兰', aliases: ['爱丁堡', '愛丁堡', 'edinburgh'], lon: -3.19648, tz: 0, zone: 'Europe/London' },
      { name: '都柏林 (Dublin · UTC+0)', group: '英国 / 爱尔兰', aliases: ['都柏林', 'dublin'], lon: -6.2603, tz: 0, zone: 'Europe/Dublin' },
      { name: '巴黎 (Paris · UTC+1)', group: '欧洲大陆', aliases: ['巴黎', 'paris'], lon: 2.3522, tz: 1, zone: 'Europe/Paris' },
      { name: '柏林 (Berlin · UTC+1)', group: '欧洲大陆', aliases: ['柏林', 'berlin'], lon: 13.405, tz: 1, zone: 'Europe/Berlin' },
      { name: '法兰克福 (Frankfurt)', group: '欧洲大陆', aliases: ['法兰克福', 'frankfurt'], lon: 8.6821, tz: 1, zone: 'Europe/Berlin', legacyName: '法兰克福 / 慕尼黑 (UTC+1)' },
      { name: '慕尼黑 (Munich)', group: '欧洲大陆', aliases: ['慕尼黑', 'munich'], lon: 11.57549, tz: 1, zone: 'Europe/Berlin' },
      { name: '阿姆斯特丹 (Amsterdam · UTC+1)', group: '欧洲大陆', aliases: ['阿姆斯特丹', 'amsterdam'], lon: 4.9041, tz: 1, zone: 'Europe/Amsterdam' },
      { name: '苏黎世 (Zurich)', group: '欧洲大陆', aliases: ['苏黎世', '蘇黎世', 'zurich'], lon: 8.5417, tz: 1, zone: 'Europe/Zurich', legacyName: '苏黎世 / 日内瓦 (UTC+1)' },
      { name: '日内瓦 (Geneva)', group: '欧洲大陆', aliases: ['日内瓦', '日內瓦', 'geneva'], lon: 6.14569, tz: 1, zone: 'Europe/Zurich' },
      { name: '米兰 (Milan)', group: '欧洲大陆', aliases: ['米兰', '米蘭', 'milan'], lon: 9.19, tz: 1, zone: 'Europe/Rome', legacyName: '米兰 / 罗马 (UTC+1)' },
      { name: '罗马 (Rome)', group: '欧洲大陆', aliases: ['罗马', '羅馬', 'rome'], lon: 12.51133, tz: 1, zone: 'Europe/Rome' },
      { name: '马德里 (Madrid)', group: '欧洲大陆', aliases: ['马德里', 'madrid'], lon: -3.7038, tz: 1, zone: 'Europe/Madrid', legacyName: '马德里 / 巴塞罗那 (UTC+1)' },
      { name: '巴塞罗那 (Barcelona)', group: '欧洲大陆', aliases: ['巴塞罗那', '巴塞隆納', 'barcelona'], lon: 2.15899, tz: 1, zone: 'Europe/Madrid' },
      { name: '迪拜 (Dubai)', group: '中东', aliases: ['迪拜', '杜拜', 'dubai'], lon: 55.2708, tz: 4, zone: 'Asia/Dubai', legacyName: '迪拜 / 阿布扎比 (UTC+4)' },
      { name: '阿布扎比 (Abu Dhabi)', group: '中东', aliases: ['阿布扎比', 'abu dhabi'], lon: 54.39696, tz: 4, zone: 'Asia/Dubai' },
    ],
  },
];

// Translate only the known place labels. Leave stored keys and user input unchanged.
const placeChars: Record<string, string> = {
  辖: '轄', 庆: '慶', 广: '廣', 东: '東', 门: '門', 头: '頭', 阳: '陽', 远: '遠', 关: '關',
  宁: '寧', 温: '溫', 兴: '興', 绍: '紹', 华: '華', 义: '義', 乌: '烏', 丽: '麗', 苏: '蘇',
  无: '無', 锡: '錫', 扬: '揚', 镇: '鎮', 盐: '鹽', 连: '連', 云: '雲', 迁: '遷', 厦: '廈',
  龙: '龍', 绵: '綿', 乐: '樂', 宾: '賓', 泸: '瀘', 达: '達', 汉: '漢', 荆: '荊', 黄: '黃',
  冈: '岡', 长: '長', 张: '張', 济: '濟', 岛: '島', 烟: '煙', 潍: '濰', 临: '臨', 郑: '鄭',
  开: '開', 乡: '鄉', 芜: '蕪', 赣: '贛', 饶: '饒', 庄: '莊', 区: '區', 郸: '鄲', 沈: '瀋',
  抚: '撫', 顺: '順', 尔: '爾', 滨: '濱', 齐: '齊', 亚: '亞', 贵: '貴', 萨: '薩', 宝: '寶',
  鸡: '雞', 兰: '蘭', 银: '銀', 鲁: '魯', 桥: '橋', 园: '園', 坜: '壢', 县: '縣', 罗: '羅',
  员: '員', 恒: '恆', 莲: '蓮', 离: '離', 马: '馬', 环: '環', 铜: '銅', 锣: '鑼', 湾: '灣',
  观: '觀', 将: '將', 军: '軍', 屿: '嶼', 机: '機', 场: '場', 别: '別', 来: '來', 槟: '檳',
  晋: '晉', 国: '國', 迈: '邁', 内: '內', 矶: '磯', 旧: '舊', 圣: '聖', 图: '圖', 维: '維',
  凤: '鳳', 纽: '紐', 约: '約', 顿: '頓', 费: '費', 奥: '奧', 伦: '倫', 莱: '萊', 灵: '靈',
  爱: '愛', 彻: '徹', 欧: '歐', 陆: '陸',
};

export function placeLabel(name: string, lang: Lang): string {
  // The real offset for the selected date is shown separately, including DST.
  const label = name.replace(/ · UTC[+-][\d.]+| \(UTC[+-][\d./]+\)/g, '');
  return lang === 'zh-TW' ? Array.from(label, (c) => placeChars[c] ?? c).join('') : label;
}

export interface ResolvedLocation {
  regionId: string;
  cityLabel: string;
  lon: number;
  tz: number;
  zone?: string;
  match: 'city' | 'legacy' | 'fallback';
}

const normalize = (value: string) => value.trim().normalize('NFKC').toLowerCase().replace(/\s+/g, '');

export function resolveCityLocally(regionId: string, cityInput: string): ResolvedLocation {
  const region = REGIONS.find((r) => r.id === regionId) || REGIONS[0];
  const key = normalize(cityInput);
  const resolve = (city: CityOption, match: ResolvedLocation['match']): ResolvedLocation => ({
    regionId: region.id, cityLabel: city.name, lon: city.lon, tz: city.tz ?? region.tz,
    zone: city.zone ?? region.zone, match,
  });
  const exact = region.cities.find((city) => city.name === cityInput.trim());
  if (exact) return resolve(exact, 'city');
  const old = region.cities.find((city) => city.legacyName === cityInput.trim());
  if (old) return resolve(old, 'legacy');

  // Prefer complete city names to province aliases. Short aliases such as "la"
  // must not match arbitrary words. Never silently switch the selected region.
  if (key) {
    const name = region.cities.find((c) => normalize(c.name).replace(/市$/, '') === key.replace(/市$/, ''));
    if (name) return resolve(name, 'city');
    const alias = region.cities.find((c) =>
      c.aliases.some((a) => normalize(a) === key || normalize(a) + '市' === key) ||
      normalize(c.name).split(/[()·]/).some((part) => part === key)
    );
    if (alias) return resolve(alias, 'city');
    const suffix = region.cities.find((c) => key.endsWith(normalize(c.name)));
    if (suffix) return resolve(suffix, 'city');
  }
  return resolve(region.cities[0], 'fallback');
}

export interface TrueSolarResult {
  unroundedMinutes?: number;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  offsetMinutes: number;
  utcOffsetMinutes: number;
  offsets: number[];
  status: 'valid' | 'gap' | 'ambiguous' | 'unavailable';
  inChinaDst: boolean;
  locationMatch: ResolvedLocation['match'];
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
  applyChinaDst = true,
  occurrence?: 'earlier' | 'later'
): TrueSolarResult {
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  const china = loc.regionId === 'cn';
  const inChinaDst = isChinaHistoricalDst(year, month, day, hour, loc.regionId);
  const standard = loc.tz * 60;
  let offsets = [standard];
  let status: TrueSolarResult['status'] = 'valid';
  if (loc.zone && !(china && !applyChinaDst)) {
    try {
      offsets = possibleOffsets(loc.zone, wall);
      if (!offsets.length) status = 'gap';
      if (offsets.length > 1 && !occurrence) status = 'ambiguous';
    } catch {
      status = 'unavailable';
    }
  }
  // A provisional value lets older records open for correction. New forms and
  // member writes require a valid local time and an explicit choice for folds.
  const utcOffsetMinutes = offsets[occurrence === 'later' ? offsets.length - 1 : 0] ?? standard;
  const dstDeducted = inChinaDst && utcOffsetMinutes === standard + 60;
  const eot = equationOfTime(wall - utcOffsetMinutes * 60000);
  const correction = loc.lon * 4 - utcOffsetMinutes + eot;
  const solarOffsetMin = Math.round(correction);
  const adj = new Date(wall + solarOffsetMin * 60000);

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
    unroundedMinutes: hour * 60 + minute + correction,
    offsetMinutes: solarOffsetMin,
    utcOffsetMinutes, offsets, status, inChinaDst, locationMatch: loc.match,
    dstDeducted,
    formatted: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} ${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
    lon: loc.lon,
    tz: utcOffsetMinutes / 60,
    cityLabel: loc.cityLabel,
  };
}
