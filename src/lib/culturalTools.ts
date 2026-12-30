import { Solar } from 'lunar-javascript';
import type { Lang } from './i18n';

export const culturalText = (lang: Lang) => (sc: string, tc: string, ja: string) =>
  lang === 'ja-JP' ? ja : lang === 'zh-TW' ? tc : sc;
const fail = (error: string) => ({ ok: false as const, error });

// Common written forms, grouped by stroke count. Variants may differ by dictionary.
const strokes = new Map<string, number>();
[
  '', // 0
  '一乙', // 1
  '丁七乃九二人八刁力十又', // 2
  '万三上义久习于凡千卫土士夕大女子小山川广弓才飞马', // 3
  '中丰丹为之尹书予云井仁仇今介允元凤勾化升卞友双天太孔少尤巴开心戈支文方日月木毋毛水火牛王计贝韦风艺邓长艾', // 4
  '世丘丙东乐付代令仪兰冉冬冯加包北卢古可史叶司圣宁左巧帅平弘本正民永汉玄玉甘生田申白皮石禾立龙', // 5
  '乔亦仰仲任伊伍伏伟伦兆先光全关兴军冰刘刚匡华印危合吉同名后向吕多如孙宇守安帆庄戎成扬旭朱毕汐汝江池汤牟百礼竹米红纪羊羽行西许齐达邢那阮阳阴祁', // 6
  '严丽佐佑何余克冷初利劳君含启吳吴均坚妙妤宋宏岑巫希应廷张彤志扶李材杜束杨步汪沈沐沙沛灵灿狄甫男秀纯肖良言谷貝車轩辛辰里闵延芬芮花芳芷苏进远邰邱邵邹陆陈妍', // 7
  '亞佩佳依典凯卓周和咏国坤奇妮姗孟季学宓宗官宜宝尚居屈岡岩岳幸忠怡房承拓旺昀昊昌明易昕朋杭杰東松林枫欣欧武治泽牧狐畅直知空竺罗诗诚金雨青苗若英茂范茅郑', // 8
  '亮侯俊俞信勇南厙咲咸品奕姚姜姿威宣宥封建彥彦思恒恬政施星映春昭昱柏柔查柯柳栋树段泉洁洋洪玲珂珊珍皇盈研禹秋科紀紅美羿胡胥致虹計语贺赵軍钟钧韋音風飛香骆娜茹荀荣郗郜郝郟祖祝逄郎', // 9
  '倩倪倫凌原哲唐夏奚姬娟孫宮宰家宸容展峰峻師席庭徐恩悅悦振晁時晏晓晖書朗柴根桂桐桑桜殷泰浦浩海涂涛润烏班益真秦笑純索绣翁耿聂能航艳荊袁貢軒钱顾馬高祥莉莘莫莲莹通都陸陶', // 10
  '偉健商國培堵婁婉宿寅寇尉屠崎崔巢常康庾張強彗彩彬悠戚扈啟敏敖晗晨曹曼望梁梅梓梦涵淇淑淳清渊爽畢盛符終维習莊許連铭阎陰陳雪章魚麻龚菲萌萍萧逸鄂隆黄韩鲁郭', // 11
  '傅傑凱勝勞博喆喬單喻婷媛富嵇强彭惠斌景晴晶智曾森淼游湯焦焱然琪琳皓程童紫結翔舒華覃詠谢費賀超越锋閔陽雅雯雲項須馮黃萱葛董蒋', // 12
  '勤廉微愛慎新楊楓楠源溪溫滔煒煜瑄瑋瑛瑜瑞萬群義聖虞裕裘解詩詹誠賈路農達鄒鄔鈴锦雍雷靖靳颖鹏福蒙蒯蒲蓉蓝', // 13
  '嘉壽夢嫣寧廖彰榮歌滿漢潇熊熙瑤瑶甄睿碧端管維綺翟聞臧蒼裴褚語谭豪趙遠銘静韶鳳鳴齊蓬蔚蔡', // 14
  '儀劉厲嫻廣德慕慧慶暴樂樊歐毅滕潔潘潤瑩瑾璇範蔣衛誼談諸賢輝鄧鄭銳霄霆鞏養魯黎墨葉', // 15
  '冀學曉樹橋澤燕盧穆穎翰興蕭融衡諾賴遲錢錦閻霍霖靜駱鮑龍蕾薄薛', // 16
  '優儲戴濤濮燦繆聯聰聲謙謝鍾霞鞠韓駿鴻', // 17
  '瞿禮簡聶藍豐鎮雙顏魏龐藤', // 18
  '懷羅藝譚邊關韻鵬麗麴', // 19
  '嚴寶曦竇籍耀藺蘇鐘饒馨黨', // 20
  '櫻蘭酆鐵顧', // 21
  '權歡酈龔', // 22
  '欒', // 23
  '鑫豔', // 24
  '', // 25
  '', // 26
  '', // 27
  '', // 28
  '鬱', // 29
].forEach((group, count) => { for (const char of group) strokes.set(char, count); });
export const NAME_STROKE_TABLE_SIZE = strokes.size;

type NameInput = { surname: string; givenName: string; strokesOverride?: number[] };
export function analyzeName(input: NameInput, lang: Lang) {
  const t = culturalText(lang);
  const family = [...input.surname.replace(/\s/g, '')];
  const given = [...input.givenName.replace(/\s/g, '')];
  const chars = [...family, ...given];
  if (!family.length || family.length > 2 || !given.length || given.length > 3 ||
    chars.some(c => !/^[\p{Script=Han}々ぁ-んァ-ヶー]$/u.test(c)))
    return fail(t('姓填 1～2 字，名填 1～3 字。', '姓填 1～2 字，名填 1～3 字。', '姓は1～2文字、名は1～3文字で入力してください。'));
  const override = input.strokesOverride;
  if (override !== undefined && (!Array.isArray(override) || override.length !== chars.length ||
    chars.some((_, i) => !Number.isSafeInteger(override[i]) || override[i] < 1 || override[i] > 100)))
    return fail(t('请按姓、名顺序逐字填写 1～100 的整数。', '請按姓、名順序逐字填寫 1～100 的整數。', '姓と名の順に一文字ずつ1～100の整数を指定してください。'));
  const unknown = override ? [] : chars.filter(c => !strokes.has(c));
  const counts = chars.map((c, i) => override?.[i] ?? strokes.get(c) ?? 8);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const n = family.length;
  const sky = sum(counts.slice(0, n)) + Number(n === 1);
  const earth = sum(counts.slice(n)) + Number(given.length === 1);
  const person = counts[n - 1] + counts[n];
  const labels = t('天格 人格 地格 外格 总格', '天格 人格 地格 外格 總格', '天格 人格 地格 外格 総格').split(' ');
  const grids = [sky, person, earth, sky + earth - person, sum(counts)].map((value, i) => ({
    label: labels[i], value, element: '水木木火火土土金金水'[value % 10],
  }));
  const note = unknown.length ? unknown.join('、') + t('：暂按参考估读，可在备注或后续核对笔画（每字暂计 8 画）。', '：暫按參考估讀，可在備註或後續核對筆畫（每字暫計 8 畫）。', '：表にないため仮に各8画としています。字典で画数をお確かめください。')
    : override ? t('按自填笔画计算。', '按自填筆畫計算。', '指定の画数を使用しました。')
      : t('按常用字形参考笔画计算，字典版本可能有差异。', '按常用字形參考筆畫計算，字典版本可能有差異。', '一般的な字形を参考にしています。字典により画数が異なります。');
  const reading = (Math.max(...counts) - Math.min(...counts) >= 5
    ? t('字形疏密有变化，书写时可给繁笔字多留一点空间。', '字形疏密有變化，書寫時可給繁筆字多留一點空間。', '画数に差があります。複雑な字には少し余白を取りましょう。')
    : t('笔画数相近，并排写时容易显得整齐。', '筆畫數相近，並排寫時容易顯得整齊。', '画数が近く、並べるとまとまりが出やすい字形です。'))
    + t('试着连读全名，再像日常打招呼那样念一次，听听转音是否自然、是否好记。', '試著連讀全名，再像日常打招呼那樣念一次，聽聽轉音是否自然、是否好記。', 'フルネームを続けて読み、普段の呼び方でも音のつながりや覚えやすさを確かめてみてください。');
  return { ok: true as const, strokes: counts, grids, talents: grids.slice(0, 3).map(g => g.element), note, reading };
}

const keywords = {
  move: ['入宅', '移徙'], sign: ['立券', '交易', '订盟'], open: ['开市', '开业'],
  wedding: ['嫁娶', '纳采'], travel: ['出行', '乘船'], study: ['入学', '习艺'],
};
export type DateOccasion = keyof typeof keywords;
const terms: Record<string, [string, string]> = {
  入宅: ['入宅', '新居入り'], 移徙: ['移徙', '引っ越し'], 立券: ['立券', '契約書作成'], 交易: ['交易', '取引'],
  订盟: ['訂盟', '約束を交わす'], 开市: ['開市', '開店'], 开业: ['開業', '開業'], 嫁娶: ['嫁娶', '結婚'],
  纳采: ['納采', '結納'], 出行: ['出行', '外出'], 乘船: ['乘船', '乗船'], 入学: ['入學', '入学'], 习艺: ['習藝', '習い事'],
  祭祀: ['祭祀', '祭事'], 祈福: ['祈福', '祈願'], 安床: ['安床', '寝床の設置'], 会亲友: ['會親友', '親友との集まり'],
  修造: ['修造', '改修'], 动土: ['動土', '着工'], 栽种: ['栽種', '植え付け'], 诸事不宜: ['諸事不宜', '諸事を控える'],
};
export type PersonalDateProfile = {
  label?: string;
  dayBranch: string;
  yearBranch?: string;
  favorableElements?: ('wood'|'fire'|'earth'|'metal'|'water')[];
};

const branches = '子丑寅卯辰巳午未申酉戌亥';
const stemElements = ['wood','fire','earth','metal','water'] as const;

export function selectAuspiciousDates({ startDate, days = 14, occasion, profile }: {
  startDate: string; days?: number; occasion: DateOccasion; profile?: PersonalDateProfile
}, lang: Lang) {
  const t = culturalText(lang);
  const start = Date.parse(startDate + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !Number.isFinite(start) ||
    new Date(start).toISOString().slice(0, 10) !== startDate || startDate.startsWith('0000'))
    return fail(t('请填写有效日期。', '請填寫有效日期。', '実在する日付を入力してください。'));
  if (!Number.isInteger(days) || days < 1 || days > 30 || !Object.hasOwn(keywords, occasion))
    return fail(t('请选择事项及 1～30 天的整数。', '請選擇事項及 1～30 天的整數。', '目的と1～30日の整数を指定してください。'));
  const rank = { recommended: 0, neutral: 1, avoid: 2 };
  const match = (items: string[]) => items.find(x => keywords[occasion].includes(x));
  const translate = (x: string) => t(x, ...terms[x]);
  const summary = (items: string[]) => [...new Set([match(items), ...items])]
    .filter((x): x is string => !!x && Object.hasOwn(terms, x)).slice(0, 3).map(translate);
  try {
    const dates = Array.from({ length: days }, (_, i) => {
      const d = new Date(start + i * 86400000);
      if (d.getUTCFullYear() > 9999) throw new RangeError();
      const solar = Solar.fromYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
      const lunar = solar.getLunar() as ReturnType<typeof solar.getLunar> & { getYear(): number; getZhiXing(): string };
      const yi = lunar.getDayYi(), ji = lunar.getDayJi();
      const positive = match(yi);
      const negative = match(ji) ?? [...ji, ...yi].find(x => x === '诸事不宜');
      let level: keyof typeof rank = negative ? 'avoid' : positive ? 'recommended' : 'neutral';
      const reason = negative ? t('忌列有', '忌列有', '控えたい項目に') + '「' + translate(negative) + '」'
        : positive ? t('宜列有', '宜列有', '向く項目に') + '「' + translate(positive) + '」'
          : t('宜忌未特别提及此事', '宜忌未特別提及此事', 'この目的に関する記載なし');
      const zhi = lunar.getZhiXing();
      const ganZhi = lunar.getDayInGanZhi();
      const opposite = branches[(branches.indexOf(ganZhi[1]) + 6) % 12];
      const element = stemElements[Math.floor('甲乙丙丁戊己庚辛壬癸'.indexOf(ganZhi[0]) / 2)];
      let personalNote: string | undefined;
      let bonus = false;
      if (profile?.dayBranch === opposite) {
        level = 'avoid';
        personalNote = t('与你命盘日支相冲（日破），大事宜另选','與你命盤日支相沖（日破），大事宜另選','日支と冲になる日（日破）です。大切な予定には別の日もご検討ください');
      } else if (profile?.yearBranch === opposite) {
        if (level === 'recommended') level = 'neutral';
        personalNote = t('与年支相冲，宜留余地','與年支相沖，宜留餘地','年支と冲になるため、予定に余裕を持たせましょう');
      } else if (profile?.favorableElements?.includes(element)) {
        bonus = true;
        personalNote = t('天干契合命盘喜用五行','天干契合命盤喜用五行','日干の五行が命盤の喜用と合います');
      }
      return {
        date: d.toISOString().slice(0, 10), lunarDate: lunar.getYear() + '年' + lunar.getMonthInChinese().replace('闰', t('闰', '閏', '閏')) + '月' + lunar.getDayInChinese(),
        ganZhi, zhiXing: zhi.replace('满', t('满', '滿', '満')).replace('执', t('执', '執', '執')).replace('开', t('开', '開', '開')).replace('闭', t('闭', '閉', '閉')),
        yi: summary(yi), ji: summary(ji), level, bonus, ...(personalNote ? { personalNote } : {}), reason: personalNote ? reason + ' · ' + personalNote : reason
      };
    }).sort((a, b) => rank[a.level] - rank[b.level] || Number(b.bonus) - Number(a.bonus)).map(({ bonus, ...day }) => day);
    return { ok: true as const, dates, note: t('传统历法仅供参考，宜忌只摘录部分常见事项。请优先考虑实际安排。', '傳統曆法僅供參考，宜忌只摘錄部分常見事項。請優先考慮實際安排。', '伝統暦から主な項目を抜粋しています。実際の予定を優先してください。') };
  } catch {
    return fail(t('该日期范围无法换算。', '該日期範圍無法換算。', 'この期間は暦を変換できません。'));
  }
}

// Keep the matched word beside its question so the reader can check the association.
const images: [string, string, string, string][] = [
  ['水', '水面平静吗，还是有波动？', '水面平靜嗎，還是有波動？', '水面は静かでしたか、波立っていましたか。'],
  ['海', '辽阔让你放松，还是觉得没有方向？', '遼闊讓你放鬆，還是覺得沒有方向？', '広さに安心しましたか、心細くなりましたか。'],
  ['火', '你想靠近取暖，还是退开一点？', '你想靠近取暖，還是退開一點？', '暖まりたい火でしたか、離れたい火でしたか。'],
  ['飞翔 飛翔 飞起来 飛起來 飞行 飛行 在飞 在飛 飛ぶ 飛ん 空を飛', '升高时，什么变轻了？', '升高時，什麼變輕了？', '高く飛ぶと何が軽くなりましたか。'],
  ['坠落 墜落 掉下 跌落 落ちる 落ちた 落下', '失去支撑的瞬间，你想抓住什么？', '失去支撐的瞬間，你想抓住什麼？', '足場を失った時、何につかまりたかったですか。'],
  ['迷路 迷子 道に迷 找不到路', '你更想找到目的地，还是找到同行的人？', '你更想找到目的地，還是找到同行的人？', '行き先と道連れ、どちらを探していましたか。'],
  ['考试 考試 試験 テスト', '在意的是准备不够，还是别人打分？', '在意的是準備不夠，還是別人打分？', '気になるのは準備ですか、評価ですか。'],
  ['赶车 趕車 赶火车 趕火車 误车 誤車 乗り遅 電車に間に合', '最近哪段行程让你总在看时间？', '最近哪段行程讓你總在看時間？', '最近、時計を何度も見た予定はありますか。'],
  ['蛇 ヘビ へび', '你是好奇地观察，还是想保持距离？', '你是好奇地觀察，還是想保持距離？', '近くで見たい気持ちと離れたい気持ちのどちらが強かったですか。'],
  ['猫 貓 ネコ ねこ', '你在等它靠近，还是给它留空间？', '你在等牠靠近，還是給牠留空間？', '猫が寄ってくるのを待ちましたか、そっとしておきましたか。'],
  ['狗 犬 イヌ いぬ', '它的陪伴让你想到谁？', '牠的陪伴讓你想到誰？', 'そばにいる犬から誰を思い出しましたか。'],
  ['镜子 鏡子 鏡', '镜中的样子和日常有什么不同？', '鏡中的樣子和日常有什麼不同？', '鏡の中の姿は普段とどう違いましたか。'],
  ['钥匙 鑰匙 鍵 カギ', '你想打开哪扇门，或守住什么？', '你想打開哪扇門，或守住什麼？', 'どの扉を開けたい、あるいは守りたいですか。'],
  ['旧友 舊友 老朋友 老同学 老同學 昔の友 幼なじみ', '你怀念的是那个人，还是那时的生活节奏？', '你懷念的是那個人，還是那時的生活節奏？', '懐かしいのは友人ですか、当時の暮らしですか。'],
  ['搬家 引っ越 引越', '打包时，什么最舍不得留下？', '打包時，什麼最捨不得留下？', '荷造りで一番手放しにくかった物は何ですか。'],
  ['雨', '雨声像是催促，还是让你慢下来？', '雨聲像是催促，還是讓你慢下來？', '雨音に急かされましたか、ひと息つけましたか。'],
  ['山', '你在看山顶，还是在找歇脚处？', '你在看山頂，還是在找歇腳處？', '見ていたのは頂上ですか、休める場所ですか。'],
  ['桥 橋', '桥的两端分别有什么让你留意？', '橋的兩端分別有什麼讓你留意？', '橋の両側にはそれぞれ何がありましたか。'],
  ['牙齿 牙齒 掉牙 牙掉 歯', '梦里说话的感觉有变化吗？', '夢裡說話的感覺有變化嗎？', '夢の中で話す感覚は変わりましたか。'],
  ['钟表 鐘錶 時鐘 时钟 手表 手錶 時計', '你盼着某个时刻，还是担心来不及？', '你盼著某個時刻，還是擔心來不及？', 'その時刻が楽しみでしたか、間に合うか心配でしたか。'],
  ['房子 房屋 家里 家裡 回家 住宅 自宅 家に 家で 家', '这所房子里，哪一处最让你自在？', '這所房子裡，哪一處最讓你自在？', 'その家のどこが一番落ち着きましたか。'],
  ['大门 大門 门 門 ドア 扉', '站在门前，你想进去还是想等一等？', '站在門前，你想進去還是想等一等？', '扉の前で、中に入りたかったですか、少し待ちたかったですか。'],
  ['楼梯 樓梯 台阶 臺階 階段', '走楼梯时，你想在哪一级停一停？', '走樓梯時，你想在哪一級停一停？', '階段のどの辺りでひと息つきたかったですか。'],
  ['电梯 電梯 升降机 升降機 エレベーター', '你能自己选择想去的楼层吗？', '你能自己選擇想去的樓層嗎？', '行きたい階を自分で選べましたか。'],
  ['学校 學校 校园 校園 教室', '回到学校，最想再见到谁？', '回到學校，最想再見到誰？', '学校でもう一度会いたいのは誰ですか。'],
  ['办公室 辦公室 工位 オフィス 職場 事務所', '办公室里有什么事让你放不下？', '辦公室裡有什麼事讓你放不下？', '職場で気にかかっていたことは何ですか。'],
  ['钱包 錢包 財布 お金 钱 錢', '想到这笔钱，你最想先照顾什么需要？', '想到這筆錢，你最想先照顧什麼需要？', 'そのお金でまず何をまかないたいですか。'],
  ['礼物 禮物 礼品 禮品 プレゼント 贈り物', '你更在意礼物本身，还是送礼时说的话？', '你更在意禮物本身，還是送禮時說的話？', '心に残ったのは贈り物ですか、渡す時の言葉ですか。'],
  ['花朵 鲜花 鮮花 花束 花', '花的颜色让你想起哪段时光？', '花的顏色讓你想起哪段時光？', '花の色からいつ頃のことを思い出しますか。'],
  ['大树 大樹 树 樹 木々 木', '站在树旁，你的目光落在哪里？', '站在樹旁，你的目光落在哪裡？', '木のそばでどこに目が向きましたか。'],
  ['小鸟 小鳥 鸟 鳥 ことり', '你想跟着鸟走，还是留在原地看它？', '你想跟著鳥走，還是留在原地看牠？', '鳥を追いかけたいですか、その場で見守りたいですか。'],
  ['小鱼 小魚 鱼 魚 さかな', '鱼游动的节奏和你今天的步调像吗？', '魚游動的節奏和你今天的步調像嗎？', '魚の泳ぐ速さは今日の自分のペースに似ていますか。'],
  ['下雪 雪景 雪 ゆきが降', '雪落下来时，周围的声音有什么变化？', '雪落下來時，周圍的聲音有什麼變化？', '雪が降ると周りの音はどう変わりましたか。'],
  ['雷电 雷電 闪电 閃電 打雷 雷 稲妻', '雷声过去后，你最先注意到什么？', '雷聲過去後，你最先注意到什麼？', '雷がやんで最初に何に気づきましたか。'],
  ['夜晚 黑夜 晚上 夜里 夜裡 夜', '夜里有什么让你觉得安心？', '夜裡有什麼讓你覺得安心？', '夜にほっとできたのはどんな時でしたか。'],
  ['太阳 太陽 阳光 陽光 日差し お日さま', '阳光照到哪里时，你想多停留一会儿？', '陽光照到哪裡時，你想多停留一會兒？', '日の当たるどの場所でもう少し過ごしたかったですか。'],
  ['月亮 月光 明月 满月 滿月 満月 月が 月を 月', '看月亮时，你想和谁分享这一刻？', '看月亮時，你想和誰分享這一刻？', '月を眺めながら、誰とこの時間を分かち合いたいと思いましたか。'],
  ['迷雾 迷霧 浓雾 濃霧 雾 霧', '看不清远处时，什么能帮你辨认方向？', '看不清遠處時，什麼能幫你辨認方向？', '霧の中で何を頼りに方向を確かめましたか。'],
  ['迟到 遲到 来不及 來不及 遅刻 間に合わ', '赶时间时，你最想向谁解释？', '趕時間時，你最想向誰解釋？', '急いでいる時、誰に事情を伝えたかったですか。'],
  ['奔跑 跑步 追赶 追趕 被追 逃跑 跑 走る 走っ 追いかけ 追われ 逃げ', '跑起来时，你想靠近什么，或离开什么？', '跑起來時，你想靠近什麼，或離開什麼？', '走りながら何に近づきたい、あるいは何から離れたいと感じましたか。'],
  ['哭泣 流泪 流淚 哭 泣く 泣い 涙', '流泪时，你希望身边的人怎样陪你？', '流淚時，你希望身邊的人怎樣陪你？', '涙が出た時、周りの人にどう寄り添ってほしかったですか。'],
  ['笑声 笑聲 大笑 笑い声 笑', '听到笑声时，你也想一起笑吗？', '聽到笑聲時，你也想一起笑嗎？', '笑い声を聞いて一緒に笑いたくなりましたか。'],
  ['亲人 親人 家人 家族 父母 爸爸 妈妈 媽媽 祖父 祖母 両親 母親 父親 お母さん お父さん', '见到亲人时，你最想说的第一句话是什么？', '見到親人時，你最想說的第一句話是什麼？', '家族に会った時、最初に何と声をかけたかったですか。'],
  ['陌生人 陌生男子 陌生女子 知らない人 見知らぬ人', '和陌生人保持多远的距离让你舒服？', '和陌生人保持多遠的距離讓你舒服？', '知らない人とはどのくらいの距離が心地よかったですか。'],
];

export function analyzeDream(text: string, lang: Lang) {
  const t = culturalText(lang);
  const trimmed = text.trim();
  const length = [...trimmed].length;
  if (length < 2 || length > 300)
    return fail(t('请用 2～300 字描述梦境。', '請用 2～300 字描述夢境。', '夢の内容を2～300文字で入力してください。'));
  const matches = images.flatMap(([words, ...question]) => {
    // Avoid treating family members and moving house as separate mentions of a home.
    const word = words.split(' ').find(w => w === '家'
      ? /(?<!搬|大|作|专|專)家(?!人|族)/u.test(trimmed)
      : trimmed.includes(w));
    return word ? [word + ' · ' + t(...question)] : [];
  });
  const reflection = matches.length
    ? t('这些画面也许呼应了最近的心情或压力。哪一幕的感受最熟悉？', '這些畫面也許呼應了最近的心情或壓力。哪一幕的感受最熟悉？', '最近の気分や緊張と重なる場面があるかもしれません。どの感覚に覚えがありますか。')
    : t('从场景、情绪、现实对照三步回想。没有明显联系也没关系。', '從場景、情緒、現實對照三步回想。沒有明顯聯繫也沒關係。', '場面、気持ち、現実とのつながりの順に振り返りましょう。結びつかなくても大丈夫です。');
  const actions = [
    t('挑一个场景，用一个词形容当时的感受。', '挑一個場景，用一個詞形容當時的感受。', '一つの場面を選び、その時の気持ちを一言で表してみましょう。'),
    t('回看这周的日程，找找有没有类似感受的时刻。', '回看這週的日程，找找有沒有類似感受的時刻。', '今週の予定を見返して、似た気持ちになった時があったか確かめてみましょう。'),
  ];
  return { ok: true as const, matches, reflection, actions };
}
