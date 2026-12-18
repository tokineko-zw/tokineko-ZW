import type { RarePatternItem } from './rarePatterns';

export interface JaStackConfig {
  jaBase: string;
  maskedBase: string;
  hook: string;
  reading4: string;
  reading3: string;
  reading2: string;
  source: string;
}

export const JA_STACK_CONFIGS: Record<string, JaStackConfig> = {
  huagai: {
    jaBase: '華蓋',
    maskedBase: '〇〇格',
    hook: '卓越した美意識と独立した精神世界を宿す孤高の才能',
    reading4:
      '四柱すべてに華蓋が並ぶ、一万人に数人とも言われる「四重華蓋」の孤本奇格です。古書に「華蓋重畳すれば清雅にして俗を絶す」と記される通り、本質を見抜く深い洞察力と独自の美学宇宙を生まれながらに備えています。芸術・哲学・デザイン・研究・文化表現などの専門領域を極めるほど唯一無二の境地を築けます。日常では気の合う仲間との温かな語らいも大切にすると、気高さが柔らかな余裕へと昇華します。',
    reading3:
      '三柱に華蓋が重なる「三重華蓋」の希少格局です。閃きの密度、直感の鋭さ、そして一人静かに集中して作品を磨き上げる精神的な定力が際立っています。周囲に迎合するよりも、高い審美眼や専門的権威を活かせる独自の路線でこそ真価が花開きます。',
    reading2:
      '原局の二柱に華蓋が重なる「二重華蓋」の異格です。洗練された美意識と思考の深さを持ちながら、社会と柔らかく調和する柔軟性も兼ね備えています。クリエイティブ制作、美学ブランド、心理・相談領域、専門職などで独自の品格が光ります。',
    source: '『三命通会・論華蓋』',
  },
  tianyi: {
    jaBase: '天乙貴人',
    maskedBase: '〇〇貴人',
    hook: '複数の柱に吉星が宿り、人生の岐路で不思議と助けを得る強運',
    reading4:
      '四柱すべてに最高吉星・天乙貴人が宿る極めて稀な「四重天乙」の護持奇格です。若年期から晩年に至るまで、重要な決断の場面で良き導き手や心強い支援に恵まれやすい星回り。誠実さと寛容さを保つほど、この幸運の磁場はいっそう大きく広がります。',
    reading3:
      '三柱に天乙貴人が重なる「三重天乙」の稀世吉格です。初対面でも自然と信頼を集める温かな気配を帯び、目上運・引き立て運・異分野の人脈が非常に豊か。困難を小さく収め、危機を転機に変える底力が最大の強みです。',
    reading2:
      '二柱に天乙貴人が並ぶ「二重天乙」の格局です。人生の少なくとも二つの大きな節目で確かな貴人運が働き、誠意と礼節を重んじるほど、高いステージへ進むたびに手を差し伸べてくれる協力者に出会えます。',
    source: '『三命通会・論天乙貴人』',
  },
  taohua: {
    jaBase: '桃花（咸池）',
    maskedBase: '〇〇桃花格',
    hook: '生まれ持った華やぎと人々を惹きつける強いカリスマ性',
    reading4:
      '四柱すべてに桃花・咸池が重なる「四重桃花」の絶世風華格です。感情表現の豊かさ、視覚的な存在感、人々を惹きつける魅力は天性の才能。この強い磁場をブランド発信、舞台・表現活動、ファンの支持を集めるクリエイティブ領域に活かすと圧倒的な勢いを生みます。',
    reading3:
      '三柱に桃花が重なる「三重桃花」の格局です。人気運と美意識の感度が極めて高く、どの場でも自然と視線を集める華やかさを持ちます。恋愛も仕事も「量より質」を軸に選ぶことで、華やかな人気が長く信頼される評価へと定着します。',
    reading2:
      '二柱に桃花が並ぶ「二重桃花」の格局です。親しみやすさと洗練されたセンスを併せ持ち、良縁を引き寄せるだけでなく、広報・デザイン・ブランド企画・個人発信などの仕事運にも大きな追い風となります。',
    source: '『三命通会・論咸池』',
  },
  yima: {
    jaBase: '駅馬',
    maskedBase: '〇〇駅馬格',
    hook: '移動と越境から財と好機をつかむダイナミックな行動力',
    reading4:
      '四柱すべてに駅馬が重なる極めて稀な「四重駅馬」の御風奇格です。視野が広く変化を恐れない開拓者気質で、地域や国境、業界の枠を越える大きな舞台こそ本来の居場所。新しい環境や遠方へ踏み出すほど、大きな飛躍と成果をつかめます。',
    reading3:
      '三柱に駅馬が重なる「三重駅馬」の格局です。変化への適応力と新市場を切り拓く推進力が抜群。遠方での活躍、海外とのご縁、越境ビジネスや機動力の高いプロジェクトの中に最も豊かな財禄と貴人が潜んでいます。',
    reading2:
      '二柱に駅馬が並ぶ「二重駅馬」の格局です。軽やかなフットワークと領域を越える直感を備え、同じ場所に留まり続けると逆に気力が滞りやすい性質。定期的に環境を新しくしたり異分野と協働することで運気が一気に加速します。',
    source: '『三命通会・論駅馬』',
  },
  taiji: {
    jaBase: '太極貴人',
    maskedBase: '〇〇太極',
    hook: '複雑な本質を見抜く深い直感力とぶれない精神の軸',
    reading4:
      '四柱すべてに太極貴人が並ぶ希少な「四重太極」の悟道奇格です。物事の根本原理、人の心の機微、時代の大きなうねりを本能的に読み解く力を宿しています。周囲が揺れる局面ほど冷静に全体像を見通し、最終的な最適解へ辿り着きます。',
    reading3:
      '三柱に太極貴人が重なる「三重太極」の格局です。論理的思考と深い直感を自在に行き来でき、戦略立案、金融・市場サイクル分析、心理・哲学、東洋思想、長期研究など腰を据えて本質を追う分野で頭角を現します。',
    reading2:
      '二柱に太極貴人が並ぶ「二重太極」の格局です。物事を最後までやり遂げる粘り強さと自己回復力を備え、遠回りに見える経験さえも高い次元の知恵と財産へと昇華させる力があります。',
    source: '『三命通会・論太極貴人』',
  },
  jiangxing: {
    jaBase: '将星',
    maskedBase: '〇〇将星格',
    hook: 'ピンチでこそ真価を発揮する統率力と揺るぎない決断力',
    reading4:
      '四柱すべてに将星が揃う希少な「四重将星」の帥印之格です。大局を見渡す統率力と責任感を芯に秘めており、大きな舞台や難度の高いプロジェクトほど周囲を惹きつける堂々たる威厳が際立ちます。',
    reading3:
      '三柱に将星が重なる「三重将星」の格局です。中枢で舵を取る静かな貫禄を備え、チームが迷ったときの最終判断役として頼られやすい星回り。独立して旗を掲げる立場や組織の統括ポジションに適性があります。',
    reading2:
      '二柱に将星が並ぶ「二重将星」の格局です。確かな実務力と調整力を兼ね備え、前線での推進役も後方の守りもこなせるバランス型リーダー。昇進や意思決定層へのステップアップが順調に進みやすい吉格です。',
    source: '『古歌・論将星』',
  },
  wenchang: {
    jaBase: '文昌貴人',
    maskedBase: '〇〇文昌格',
    hook: '知性と文章表現が冴えわたる高度な学習・発信の才能',
    reading4:
      '四柱すべてに文昌貴人が並ぶ極めて希少な「四重文昌」の文曲奇格です。理解力・言語化力・構成力が群を抜いており、思想や著作、企画書、教育を通じて多くの人に知的な影響を与える天命を帯びています。',
    reading3:
      '三柱に文昌貴人が重なる「三重文昌」の格局です。文章センス、論理整理力、試験・資格運がいずれも優秀。複雑な情報をわかりやすく構造化する力に長け、高い専門性の壁を自然と築けます。',
    reading2:
      '二柱に文昌貴人が並ぶ「二重文昌」の格局です。頭脳が明晰で表現も上品。学術研究、執筆・編集、プロダクト企画、専門コンサルティングなど知恵を言葉に変える分野で強みを発揮します。',
    source: '『三命通会・論食神文昌』',
  },
  lushen: {
    jaBase: '禄神',
    maskedBase: '〇〇禄神格',
    hook: '自らの実力で豊かな衣食と盤石な資産基盤を築く福禄',
    reading4:
      '四柱すべてに禄神が重なる希少な「満盤帰禄」の厚福格です。確かな専門技術と長期的な積み上げによって揺るぎない財の土台を築く星回り。核となる本業を一貫して磨き続けることで豊かな実りを得られます。',
    reading3:
      '三柱に禄神が重なる「三重禄神」の格局です。自力で富を生み出す力とリスク耐性が非常に強く、暮らしの質と衣食の恵みに恵まれます。得た実りを循環させ周囲と分かち合うほど、さらなる繁栄を呼び込みます。',
    reading2:
      '二柱に禄神が並ぶ「二重禄神」の格局です。本業の安定基盤に加えて、副収入や資産の複利成長も狙いやすい吉相。本質的なスキルを磨くほど確かな経済的安心感が育ちます。',
    source: '『淵海子平・論禄』',
  },
  fuxing: {
    jaBase: '福星貴人',
    maskedBase: '〇〇福星格',
    hook: '穏やかな心と健やかな余力に恵まれる息の長い幸運',
    reading4:
      '四柱すべてに福星貴人が宿る希少な「四重福星」の安康奇格です。温厚で落ち着いた福気の結界に守られ、過度な消耗を避けながら、自然体の集中の中で確かな成果と穏やかな幸福を手にしていけます。',
    reading3:
      '三柱に福星貴人が重なる「三重福星」の格局です。日々の暮らしを支える福分が厚く、生活のリズムや心から好きなことを大切にするほど、良縁や好機が無理なく自然と集まってきます。',
    reading2:
      '二柱に福星貴人が並ぶ「二重福星」の格局です。おおらかな心のゆとりと衣食の安定に恵まれ、年齢を重ねるごとに味わいと安心感が増していく息の長い福運を備えています。',
    source: '『三命通会・論福星貴人』',
  },
};

export const JA_BENCHMARK_NAMES: Record<string, string> = {
  bm_hudie: '蝴蝶双飛格（完全対称の孤本奇格）',
  bm_huagai4: '四重華蓋（万に一つの孤本奇格）',
  bm_taohua4: '四重桃花（遍野絶華の極格）',
  bm_lianzhu: '天干連珠 ／ 地支連茹',
  bm_siku: '四庫倶全 ／ 四正・四生斉聚',
  bm_dehe: '天地徳合（鴛鴦双合）',
  bm_zhuanwang: '専旺五格（曲直・炎上・稼穡・従革・潤下）',
  bm_sanqi: '天上 ／ 地下 ／ 人中三奇',
  bm_wuqi: '五気朝元（五行連環相生）',
  bm_feitian: '飛天禄馬 ／ 六陰朝陽 ／ 六乙鼠貴',
  bm_zwsanqi: '紫微・三奇嘉会格（禄・権・科会命）',
  bm_junchen: '極向離明格 ／ 君臣慶会格',
  bm_tianyi3: '三重以上の天乙貴人',
  bm_sanhui: '地支三会方局 ／ 三合全成',
  bm_erde: '天月二徳並見',
  bm_chuny: '四柱純陽 ／ 四柱純陰',
};

export const JA_SHOWCASE_SSR: Omit<RarePatternItem, 'oneInN'>[] = [
  {
    id: 'hudie_shuangfei',
    spiritId: 'hudie_shuangfei',
    tier: 'legendary',
    categoryLabel: '孤本奇格',
    name: '蝴蝶双飛格',
    maskedName: '蝴蝶〇〇孤本',
    occurrencePct: 0.03,
    triggerTag: '年・日同柱 · 月・時同柱',
    shortHook: '四柱が二組の対をなして響き合う、一万人に三人の鏡像奇格',
    masterReading:
      '四柱の干支が厳密に対称の双柱をなす、『三命通会』所収の極めて稀な孤本「蝴蝶双飛格」（出現率0.03%未満）。二つの軸が共鳴して大きく羽ばたく象意を持ち、複業・越境キャリアや息の合ったパートナーシップで倍増する勢いを発揮します。',
    classicalBasis: '『三命通会・論蝴蝶双飛』',
  },
  {
    id: 'tiandi_dehe',
    spiritId: 'tiandi_dehe',
    tier: 'legendary',
    categoryLabel: '鴛鴦貴格',
    name: '天地徳合（鴛鴦双合）',
    maskedName: '天地〇〇貴格',
    occurrencePct: 0.12,
    triggerTag: '天干五合 × 地支六合',
    shortHook: '隣り合う柱で天干五合と地支六合が同時成立する和合の貴格',
    masterReading:
      '隣り合う二柱が天干五合と地支六合を同時に結ぶ古格「天地徳合・鴛鴦双合」。表裏のない誠実さと高い共鳴磁場を備え、良縁・信頼できる協働相手・有力な引き立てを自然と惹き寄せます。',
    classicalBasis: '『三命通会・論天地徳合』',
  },
  {
    id: 'wuqi_chaoyuan',
    spiritId: 'wuqi_chaoyuan',
    tier: 'legendary',
    categoryLabel: '周流古格',
    name: '五気朝元（連環相生）',
    maskedName: '五気〇〇古格',
    occurrencePct: 0.22,
    triggerTag: '木→火→土→金→水 連環順生',
    shortHook: '四柱の五行が滞りなく順生し続ける、極上のエネルギー循環格',
    masterReading:
      '四柱の五行が玉の環のように途切れず相生し合う「五気朝元」。心の巡りが澄み渡り、人生の転機でも過去の経験がそのまま次のステージの追い風へと滑らかに転化していきます。',
    classicalBasis: '『滴天髄・論順局流通』',
  },
  {
    id: 'ziwei_sanqi',
    spiritId: 'ziwei_sanqi',
    tier: 'legendary',
    categoryLabel: '紫微奇格',
    name: '紫微・三奇嘉会格',
    maskedName: '三奇〇〇紫微格',
    occurrencePct: 0.35,
    triggerTag: '化禄 × 化権 × 化科 会照命宮',
    shortHook: '化禄・化権・化科の三吉化が命宮の三方四正に集う最上級の富貴格',
    masterReading:
      '紫微斗数の命宮・三方四正に化禄（財・機会）、化権（実権・推進力）、化科（名声・知性）の三奇がすべて集結する『紫微斗数全書』屈指の大格。理想の実現力と社会的評価が三位一体で花開きます。',
    classicalBasis: '『紫微斗数全書・三奇嘉会格』',
  },
];

function toJaPillarTags(text: string): string {
  return text
    .replace(/时柱/g, '時柱')
    .replace(/时/g, '時')
    .replace(/禄/g, '禄')
    .replace(/祿/g, '禄')
    .replace(/权/g, '権')
    .replace(/權/g, '権')
    .replace(/左辅|左輔/g, '左輔')
    .replace(/天钺|天鉞/g, '天鉞')
    .replace(/华盖/g, '華蓋')
    .replace(/贵人/g, '貴人')
    .replace(/驿马/g, '駅馬')
    .replace(/将星/g, '将星')
    .replace(/太极/g, '太極')
    .replace(/天德/g, '天徳')
    .replace(/月德/g, '月徳');
}

export interface JaPatternContext {
  fullGzs: string[];
  gans: string[];
  zhis: string[];
  dmEl: string;
  samePartyPct: number;
  otherPartyPct: number;
  presentElsCount: number;
  majorNames: string[];
  topStarJaName?: string;
}

/**
 * Translates any emitted RarePatternItem into natural, idiomatic Japanese (`ja-JP`).
 */
export function localizePatternItemToJa(
  item: RarePatternItem,
  ctx: JaPatternContext
): RarePatternItem {
  const { id } = item;

  // 1. Stacked ShenSha (stack_<key>_<count>)
  if (id.startsWith('stack_')) {
    const parts = id.split('_');
    const count = Number(parts[parts.length - 1]) || 2;
    const key = parts.slice(1, -1).join('_');
    const cfg = JA_STACK_CONFIGS[key];
    if (cfg) {
      const mult = count === 4 ? '四重' : count === 3 ? '三重' : '二重';
      const reading = count === 4 ? cfg.reading4 : count === 3 ? cfg.reading3 : cfg.reading2;
      return {
        ...item,
        categoryLabel: '神煞重畳格',
        name: `${mult}${cfg.jaBase}`,
        maskedName: `${mult}${cfg.maskedBase}`,
        triggerTag: toJaPillarTags(item.triggerTag),
        shortHook: cfg.hook,
        masterReading: reading,
        classicalBasis: cfg.source,
      };
    }
  }

  // 2. Classical & Ziwei Patterns
  switch (id) {
    case 'hudie_shuangfei': {
      const pairJa = item.triggerTag
        .replace(/年日同/g, '年・日同柱')
        .replace(/月时同|月時同/g, '月・時同柱')
        .replace(/年月同/g, '年・月同柱')
        .replace(/日时同|日時同/g, '日・時同柱')
        .replace(/年时同|年時同/g, '年・時同柱')
        .replace(/月日同/g, '月・日同柱');
      return {
        ...item,
        categoryLabel: '孤本奇格',
        name: '蝴蝶双飛格',
        maskedName: '蝴蝶〇〇孤本',
        triggerTag: pairJa,
        shortHook: '四柱が二組の対をなして響き合う、一万人に三人の鏡像奇格',
        masterReading: `四柱の干支が厳密に対称の対をなす（${pairJa}）、『三命通会』所収の極めて稀な孤本「蝴蝶双飛格」（出現率0.03%未満）です。古訣に「双蝶並び飛びて気勢相呼ぶ」と讃えられる通り、二つの軸が共鳴し合う特異な星図。複業・越境キャリア、息の合う伴侶や相棒との共創、美学とビジネスの両輪展開で倍増する勢いを発揮します。順運では翼を広げて一気に飛翔し、停滞期は心の揺れを抱え込みすぎないことが開運の鍵です。`,
        classicalBasis: '『三命通会・論蝴蝶双飛』',
      };
    }

    case 'lianzhu_lianru': {
      const both = item.name.includes('兼');
      const isGan = item.name.includes('天干');
      const jaLabel = both
        ? '天干連珠・地支連茹'
        : isGan
          ? `天干連珠（${ctx.gans.join('')}）`
          : `地支連茹（${ctx.zhis.join('')}）`;
      return {
        ...item,
        categoryLabel: '連珠古格',
        name: jaLabel,
        maskedName: '連珠〇〇古格',
        shortHook: '四柱の気脈が北斗の連珠のように一気貫通する非凡な長運格',
        masterReading: `原局の四柱が極めて希少な「${jaLabel}」を描き、年柱から時柱まで気の流れが途切れず連なっています。古法では連珠・連茹を「気貫長虹（虹のように気を貫く）」の瑞兆とし、人生の道筋が一本につながって長期の積み上げが雪だるま式に花開きやすい大格とみなします。`,
        classicalBasis: '『淵海子平・論連珠連茹』',
      };
    }

    case 'tiandi_dehe': {
      const isDouble = item.name.includes('双重') || item.name.includes('雙重');
      const jaPairs = toJaPillarTags(item.triggerTag);
      return {
        ...item,
        categoryLabel: '鴛鴦貴格',
        name: isDouble ? '二重天地徳合（双鴛鴦）' : '天地徳合（鴛鴦双合）',
        maskedName: '天地〇〇貴格',
        triggerTag: jaPairs,
        shortHook: '隣り合う柱で天干五合と地支六合が同時成立する和合の貴格',
        masterReading: `原局の${jaPairs}が天干五合と地支六合を同時に結ぶ、古来「天地徳合」「鴛鴦双合」と讃えられる千人に一人の稀格です。表と裏の調和、人脈と環境の見事な噛み合わせを象徴し、重要な提携や深いパートナーシップで不思議なほど息が合いやすく、複雑な局面でも対立を調和へ導く力を持ちます。`,
        classicalBasis: '『三命通会・論天地徳合』',
      };
    }

    case 'sanqi_tian':
      return {
        ...item,
        categoryLabel: '三奇古格',
        name: '天上三奇（甲・戊・庚）',
        maskedName: '天上〇〇奇格',
        shortHook: 'スケールの大きな器と時代を先読む先見性を宿す至高の奇格',
        masterReading:
          '四柱の天干に「甲・戊・庚」が順に並ぶ、『三命通会』屈指の奇格「天上三奇」です。凡庸に収まらない広い視野と、時代の半歩先を読む独創的な気概を生まれながらに備えています。自らが心から信じる領域を貫くほど、業界の常識を塗り替える存在へと成長します。',
        classicalBasis: '『三命通会・論三奇貴人』',
      };

    case 'sanqi_di':
      return {
        ...item,
        categoryLabel: '三奇古格',
        name: '地下三奇（乙・丙・丁）',
        maskedName: '地下〇〇奇格',
        shortHook: '洗練された才気と人を惹きつける創造力に満ちた貴格',
        masterReading:
          '四柱の天干に「乙・丙・丁」が順に並ぶ「地下三奇」の貴格です。木火通明の澄んだ輝きが途切れず巡り、豊かな文才・美意識・表現の求心力を授かります。文化・芸術・ブランド制作・思想発信など高い創造性が活きる舞台で大きく輝きます。',
        classicalBasis: '『三命通会・論三奇貴人』',
      };

    case 'sanqi_ren':
      return {
        ...item,
        categoryLabel: '三奇古格',
        name: '人中三奇（壬・癸・辛）',
        maskedName: '人中〇〇奇格',
        shortHook: '深い知性と柔よく剛を制する戦略眼を備えた智謀の奇格',
        masterReading:
          '四柱の天干に「壬・癸・辛」が順に並ぶ「人中三奇」の貴格です。金と水が澄み渡るように響き合い、人の心の機微と状況の変化を鋭く見抜く知性を宿しています。周到に策を練ってから動く冷静さで、複雑な人間関係や駆け引きを鮮やかに制します。',
        classicalBasis: '『三命通会・論三奇貴人』',
      };

    case 'tianyuan_yiqi':
      return {
        ...item,
        categoryLabel: '清純専格',
        name: `天元一気（四${ctx.gans[0]}）`,
        maskedName: '天元〇〇格',
        shortHook: '四柱すべての天干が同一の気で貫かれる極めて純粋な奇格',
        masterReading:
          '四柱の天干がすべて同じ五行の一気で貫かれる、千人に一人とも言われる「天元一気」の極粹格です。迷いのない純粋な意志と圧倒的な集中力を備え、一度定めた目標に対する突破力は群を抜きます。得意な一点を徹底的に極めるほど大成します。',
        classicalBasis: '『淵海子平・論天元一気』',
      };

    case 'diyuan_yiqi':
      return {
        ...item,
        categoryLabel: '清純専格',
        name: `地元一気（四${ctx.zhis[0]}）`,
        maskedName: '地元〇〇格',
        shortHook: '四柱すべての地支が一字に集約される千に一つの孤本奇格',
        masterReading:
          '四柱の地支がすべて同じ十二支で揃う「地元一気（鳳凰支）」は、出現率0.1%未満の極めて稀な孤本奇格です。揺るぎない独自の土台と異彩を放つ気配を宿し、既成概念にとらわれない道を選ぶほど、追い風の大運に乗って一気に飛躍します。',
        classicalBasis: '『三命通会・論地支一気』',
      };

    case 'siku_juquan':
      return {
        ...item,
        categoryLabel: '帝王秘格',
        name: '四庫倶全（辰・戌・丑・未）',
        maskedName: '四庫〇〇秘格',
        shortHook: '四つの財庫がすべて揃い、大きな資源と富を抱える希少大格',
        masterReading:
          '四柱の地支に辰・戌・丑・未の四墓庫がすべて揃う、極めて稀な「四庫倶全」の厚土蔵宝格です。多様な資源や人材を束ねる器の大きさと豊かな財の収容力を備えています。庫は巡り合わせの「冲」で扉が開くと言われ、大運・年運の転機を掴むことで一気にスケールが拡大します。',
        classicalBasis: '『三命通会・論墓庫』',
      };

    case 'sizheng_quan':
      return {
        ...item,
        categoryLabel: '専旺秘格',
        name: '四正斉聚（子・午・卯・酉）',
        maskedName: '四正〇〇秘格',
        shortHook: '四方位の純粋な旺気と際立つ華やかな存在感が集う奇格',
        masterReading:
          '四柱に子・午・卯・酉の四正がすべて集う「満盤桃花・四正格」は万に一つの稀格です。輪郭のはっきりした真っすぐな魅力と人々を惹きつける華やぎを持ち、表現・メディア・ブランド・リーダーシップなど表舞台に立つほど強い光を放ちます。',
        classicalBasis: '『淵海子平・論四正』',
      };

    case 'sisheng_quan':
      return {
        ...item,
        categoryLabel: '開拓秘格',
        name: '四生斉聚（寅・申・巳・亥）',
        maskedName: '四生〇〇秘格',
        shortHook: '四つの長生・駅馬がすべて揃う卓越した開拓力と機動力',
        masterReading:
          '四柱に寅・申・巳・亥の四長生がすべて揃う古格「四孟駅馬全」です。生涯を通じて新しい芽を育てる開拓エネルギーと越境チャンスに恵まれ、発想の回転も抜群。変化の速い新興領域や国際的な舞台でこそ真価を発揮します。',
        classicalBasis: '『三命通会・論四生』',
      };

    case 'liangshen_chengxiang':
      return {
        ...item,
        categoryLabel: '清純成象',
        name: '両神成象格',
        maskedName: '両神〇〇奇格',
        triggerTag: `全盤の五行が ${ctx.presentElsCount} 気に凝縮`,
        shortHook: '五行が二気に研ぎ澄まされた、純度と突破力の高い専精命格',
        masterReading:
          '命式全体の五行がわずか二種類の気へと高度に凝縮される古格「両神成象」です。平均的な器用さよりも、研ぎ澄まされた純度と一点突破の強みで勝負する星回り。自身の五行特性に合う分野を選ぶことで、周囲と一線を画す成果を築けます。',
        classicalBasis: '『滴天髄・両神成象』',
      };

    case 'tianyue_erde':
      return {
        ...item,
        categoryLabel: '双徳護佑',
        name: '天月二徳並見',
        maskedName: '天月〇〇護佑格',
        triggerTag: '天徳貴人 · 月徳貴人',
        shortHook: '天徳と月徳の二大仁星が揃い、災いを福へ転じる最上級の守り',
        masterReading:
          '原局に天徳貴人と月徳貴人の二大吉星が同時に宿り、古書に「天月二徳身を扶くれば百煞退き避く」と讃えられる厚福格です。清らかで誠実な人徳が自然と周囲を安心させ、波乱や摩擦が起きても静かに好転させて深い信頼を築きます。',
        classicalBasis: '『三命通会・論天月二徳』',
      };

    case 'chun_yang':
      return {
        ...item,
        categoryLabel: '陰陽極格',
        name: '四柱純陽格',
        maskedName: '四柱〇〇極格',
        triggerTag: '八字全陽',
        shortHook: '公明正大でスピード感あふれる純陽の突破力',
        masterReading:
          '四柱の干支がすべて陽の気で構成される「四柱純陽」の格局です。裏表のない爽やかな気質と即断即決の推進力、逆境をはね返すタフな行動力が持ち味。柔らかな傾聴や一歩引く間合いを意識すると、リーダーとしての器がいっそう広がります。',
        classicalBasis: '『滴天髄・論純陽純陰』',
      };

    case 'chun_yin':
      return {
        ...item,
        categoryLabel: '陰陽極格',
        name: '四柱純陰格',
        maskedName: '四柱〇〇極格',
        triggerTag: '八字全陰',
        shortHook: '静かな深みと細やかな洞察で局面を制する純陰の知略',
        masterReading:
          '四柱の干支がすべて陰の気で構成される「四柱純陰」の格局です。緻密な思考力と粘り強い持続力を備え、柔よく剛を制する調整や舞台裏での戦略設計に長けています。意識的に外の光を取り入れ、外向的な仲間と組むことで秘めた底力が大きく花開きます。',
        classicalBasis: '『滴天髄・論純陽純陰』',
      };

    case 'double_kuigang': {
      const isTriple = item.name.includes('三重');
      return {
        ...item,
        categoryLabel: '権威奇格',
        name: `${isTriple ? '三重' : '二重'}魁罡重畳`,
        maskedName: '重〇魁〇〇格',
        shortHook: '鋭い決断力と圧倒的なタフさで難局を切り拓く威権の奇格',
        masterReading:
          '原局の二柱以上に魁罡が重なる極めて希少な威権奇格です。冴えわたる知性、迷いのない決断力、高いプレッシャーをものともしない強い信念を備えています。厳しい局面や高い専門権威が求められる舞台ほど、頼もしい大将の風格が際立ちます。',
        classicalBasis: '『淵海子平・論魁罡』',
      };
    }

    case 'kuigang_day':
      return {
        ...item,
        categoryLabel: '日柱奇格',
        name: `魁罡坐日（${ctx.fullGzs[2]}）`,
        maskedName: '魁〇〇日格',
        triggerTag: `日柱 ${ctx.fullGzs[2]}`,
        shortHook: '明晰な頭脳と凛とした威厳を宿す日柱・魁罡の星',
        masterReading: `日柱に魁罡星「${ctx.fullGzs[2]}」を宿す格局です。古訣に「魁罡の四日は最も先んず」とある通り、明晰な判断力、公明な賞罰感覚、自立心の強さが特徴。専門的な権威を築く道や意思決定を担うポジションで強い輝きを放ちます。`,
        classicalBasis: '『淵海子平・論魁罡』',
      };

    case 'tianshe_day':
      return {
        ...item,
        categoryLabel: '稀世吉日',
        name: '天赦吉日生人',
        maskedName: '天〇〇日格',
        triggerTag: `日柱 ${ctx.fullGzs[2]}`,
        shortHook: '一年にわずか数日しか巡らない、厄を払い好機を呼ぶ特上の吉日',
        masterReading:
          '一年に数日しか訪れない「天赦日」に生まれた希少な福星です。おおらかな度量と災難を和らげる不思議な護りがあり、一見行き詰まったように思える局面でも思わぬ抜け道や新たな転機が開けやすい星回りです。',
        classicalBasis: '『協紀弁方書・天赦』',
      };

    case 'gonglu_pattern':
      return {
        ...item,
        categoryLabel: '暗拱貴格',
        name: '日時拱禄格',
        maskedName: '日時〇〇貴格',
        shortHook: '表に出さず禄神を密かに抱き込む、奥深い福禄と底力の貴格',
        masterReading:
          '日柱と時柱の間に日主の禄神を虚拱（暗に抱き込む）する、『三命通会』の名貴格です。派手に誇示せずとも着実に資産と人脈を蓄える実力派で、中年から晩年にかけて長期の積み上げが盤石な優位へと結実します。',
        classicalBasis: '『三命通会・論拱禄格』',
      };

    case 'rilu_guishi':
      return {
        ...item,
        categoryLabel: '帰禄貴格',
        name: '日禄帰時格',
        maskedName: '日禄〇〇格',
        triggerTag: `時柱 ${ctx.fullGzs[3] || ''}`,
        shortHook: '年齢を重ねるほど基盤が盤石になる、大器晩成の帰禄貴格',
        masterReading:
          '日主の本禄が晩年と結実を司る時柱に収まる、古称「青雲得路」の貴格です。若年期よりも中盤以降に底力が発揮されやすく、専門性と資産を丁寧に積み上げるほど揺るぎない城を築けます。',
        classicalBasis: '『淵海子平・論日禄帰時格』',
      };

    case 'zhuanwang_wuge': {
      const zwMap: Record<string, { name: string; hook: string; reading: string }> = {
        wood: {
          name: '曲直仁寿格（専旺木）',
          hook: '東方の伸びやかな生命力と仁徳を宿す五大専旺の筆頭奇格',
          reading:
            '命式全体が清らかな木気に満ち、強い金に傷つけられない「曲直仁寿格」です。豊かな仁愛の心、尽きない創造力、長寿の福分を備え、大樹が森を成すように教育・文化・クリエイティブ・長期育成型の事業で揺るぎない旗印を築きます。',
        },
        fire: {
          name: '炎上光明格（専旺火）',
          hook: '南方の太陽のように世を照らす、華やかな名声と求心力の奇格',
          reading:
            '全盤の火勢が澄み渡り強い水に阻まれない、古書激賞の「炎上格」です。情熱と礼節、眩いほどの表現力を兼ね備え、自然と舞台の中心に立つカリスマ性があります。発信・美学・テクノロジー・リーダー領域で大きく輝きます。',
        },
        earth: {
          name: '稼穡厚載格（専旺土）',
          hook: '万物を育み富と信頼を厚く蓄える、大地の帝王奇格',
          reading:
            '四柱の土気が重厚かつ純粋に整う稀世の「稼穡格」です。古来「稼穡重々として寛厚に富を聚む」と讃えられ、揺るぎない信用力・資産の器・大組織をまとめる安定感が際立ちます。実業・資産形成・プラットフォーム統括で大器を成します。',
        },
        metal: {
          name: '従革鋒芒格（専旺金）',
          hook: '研ぎ澄まされた決断力と秩序美で頂点を極める権威奇格',
          reading:
            '全盤の金気が凛と引き締まり烈火に乱されない「従革格」です。義理堅く判断が極めてシャープで、高い精度と規律を重んじます。金融・法務・先端技術・経営戦略など高い専門障壁のある領域で敬意を集める掌舵者となります。',
        },
        water: {
          name: '潤下玄智格（専旺水）',
          hook: '上善如水の深い知略と自在な適応力で富を巡らせる奇格',
          reading:
            '全盤の水気が澄んで合流し重土に塞がれない高貴な「潤下格」です。古書に「潤下格成れば智は群倫に冠たり」と称され、時代の潮流を読む抜群の知性と柔軟性で、越境ビジネス・貿易・戦略助言・企画発信の舞台を自在に泳ぎ切ります。',
        },
      };
      const spec = zwMap[ctx.dmEl] || zwMap.wood;
      return {
        ...item,
        categoryLabel: '専旺古格',
        name: spec.name,
        maskedName: '専旺〇〇古格',
        triggerTag: `月令 ${ctx.zhis[1]} · 同党 ${ctx.samePartyPct}%`,
        shortHook: spec.hook,
        masterReading: spec.reading,
        classicalBasis: '『滴天髄・論専旺五格』',
      };
    }

    case 'wuqi_chaoyuan': {
      const isGan = item.triggerTag.includes('天干');
      const seqPart = item.triggerTag.split('·')[1]?.trim() || '';
      const kindJa = isGan ? '天干連環相生' : '地支連環相生';
      return {
        ...item,
        categoryLabel: '周流古格',
        name: '五気朝元（連環相生）',
        maskedName: '五気〇〇古格',
        triggerTag: `${kindJa} · ${seqPart}`,
        shortHook: '四柱の五行が滞りなく順生し続ける、極上のエネルギー循環格',
        masterReading: `原局の四柱が極めて稀な「${kindJa}（${seqPart}）」を描き、五行の気が玉の環のように途切れず順生する古格「五気朝元・流通有情」です。心の巡りが澄み渡り、環境や人生フェーズが変わっても、これまでの蓄積を無理なく次の飛躍エネルギーへと変換できる深い福分を備えています。`,
        classicalBasis: '『滴天髄・論順局流通』',
      };
    }

    case 'feitian_luma': {
      const dayGz = ctx.fullGzs[2];
      if (item.name.includes('六阴') || item.name.includes('六陰')) {
        return {
          ...item,
          categoryLabel: '暗借奇格',
          name: '六陰朝陽格（辛日・戊子）',
          maskedName: '六陰〇〇奇格',
          triggerTag: `日柱 ${dayGz} · 時柱 戊子`,
          shortHook: '辛金と戊子が密かに官星の輝きを招く、大器晩成の清貴格',
          masterReading:
            '辛金の日主が戊子の刻に生まれ、原局に明火の乱れがない『三命通会』の名外格「六陰朝陽格」です。控えめで洗練された佇まいの奥に大きな志を秘め、地道な研鑽の末に周囲を驚かせる飛躍を遂げる星回りです。',
          classicalBasis: '『三命通会・論六陰朝陽格』',
        };
      }
      if (item.name.includes('六乙')) {
        return {
          ...item,
          categoryLabel: '暗借奇格',
          name: '六乙鼠貴格（乙日・丙子）',
          maskedName: '六乙〇〇奇格',
          triggerTag: `日柱 ${dayGz} · 時柱 丙子`,
          shortHook: '乙木と丙子が暗に天乙貴人を呼び込む、機知と清貴の奇格',
          masterReading:
            '乙木の日主が丙子の刻を得て午の冲や官殺の混濁がない、『淵海子平』屈指の名格「六乙鼠貴格」です。機転の利く発想と柔らかな魅力を備え、見えないところで貴人が道を整えてくれる恵まれた縁を引き寄せます。',
          classicalBasis: '『淵海子平・論六乙鼠貴格』',
        };
      }
      return {
        ...item,
        categoryLabel: '暗冲奇格',
        name: '飛天禄馬格',
        maskedName: '飛天〇〇奇格',
        triggerTag: `日柱 ${dayGz} · 暗冲官禄`,
        shortHook: '何もない場所から好機と官禄を引き寄せる伝説の外格',
        masterReading: `日柱「${dayGz}」と地支の旺気が対宮の官禄を暗冲して呼び込む、『三命通会』の伝説的奇格「飛天禄馬格」です。既成の枠を軽やかに越え、誰も気づかない未開拓のブルーオーシャンから価値を生み出して頭角を現す天性の才があります。`,
        classicalBasis: '『三命通会・論飛天禄馬格』',
      };
    }

    case 'extreme_strong':
      return {
        ...item,
        categoryLabel: '旺衰異格',
        name: '一気極旺（準専旺格）',
        maskedName: '一気〇〇格',
        triggerTag: `同党 ${ctx.samePartyPct}% · 異党 ${ctx.otherPartyPct}%`,
        shortHook: '一点に凝縮された強い信念と独自の道を貫く突破力',
        masterReading:
          '原局の同党比率が極めて高く、専旺格に迫る勢いを宿しています。揺るぎない内発的モチベーションと自主性が最大の武器であり、型にはめられるより自らの看板を掲げてエネルギーを伸びやかに発揮する道で大きく飛躍します。',
        classicalBasis: '『滴天髄・論従旺従弱』',
      };

    case 'extreme_weak':
      return {
        ...item,
        categoryLabel: '旺衰異格',
        name: '柔順極弱（準従勢格）',
        maskedName: '従勢〇〇格',
        triggerTag: `同党 ${ctx.samePartyPct}% · 異党 ${ctx.otherPartyPct}%`,
        shortHook: '時代の追い風と大きな力を味方につける卓越した順応の才',
        masterReading:
          '原局の異党の勢いが大きく、従勢・仮従格に近いしなやかな星図です。環境の気流や時代のトレンドを敏感に読み取る才に優れ、一人で抱え込むより大きなプラットフォームや力強い協働者の勢いに乗ることで一気にステージを駆け上がれます。',
        classicalBasis: '『滴天髄・論従旺従弱』',
      };

    case 'ziwei_sanqi': {
      const detailJa = toJaPillarTags(item.triggerTag);
      return {
        ...item,
        categoryLabel: '紫微奇格',
        name: '紫微・三奇嘉会格',
        maskedName: '三奇〇〇紫微格',
        triggerTag: detailJa,
        shortHook: '化禄・化権・化科の三吉化が命宮の三方四正に集う最上級の富貴格',
        masterReading: `紫微斗数の本命・三方四正に「${detailJa}」の三奇が同時に集う、『紫微斗数全書』屈指の富貴格局「三奇嘉会格」です。禄は財と機会、権は実力と主導権、科は知性と名声を司り、三つが響き合うことで理想を確かな実績と評価へ結実させる強い星象の追い風を得られます。`,
        classicalBasis: '『紫微斗数全書・三奇嘉会格』',
      };
    }

    case 'junchen_qinghui': {
      if (item.name.includes('离明') || item.name.includes('離明')) {
        return {
          ...item,
          categoryLabel: '紫微極格',
          name: '極向離明格（紫微居午）',
          maskedName: '極向〇〇帝格',
          triggerTag: '紫微が午宮に座し煞星なし',
          shortHook: '帝王星・紫微が正南の廟旺に澄んで輝く至高の帝格',
          masterReading:
            '北斗の帝王星・紫微が正南「午」宮の最良の座に収まり、命宮に煞星の乱れがない『紫微斗数全書』至高の帝格「極向離明格」です。公明正大な輝きと広い度量、自然と人を集める公信力を備え、開かれた大きな舞台に立つほど統率力が映えます。',
          classicalBasis: '『紫微斗数全書・極向離明格』',
        };
      }
      const mJa = toJaPillarTags(item.triggerTag);
      return {
        ...item,
        categoryLabel: '紫微極格',
        name: '君臣慶会格（紫微会吉）',
        maskedName: '君臣〇〇帝格',
        triggerTag: mJa,
        shortHook: '帝星を左輔・右弼・昌曲・魁鉞ら百官の吉星が支える王道リーダー格',
        masterReading: `帝星・紫微が命宮に座し、三方四正に「${mJa.replace(/^紫微\s*×\s*/, '')}」ら文武の吉星が集う稀世の大格「君臣慶会格」です。古書に「紫微は輔弼を得て百官朝拱すれば大業を成す」とある通り、優秀な人材と信頼できる味方を惹きつけ、チームを率いて大業を築く天賦の求心力を宿します。`,
        classicalBasis: '『紫微斗数全書・君臣慶会格』',
      };
    }

    case 'ziwei_zifu':
      return {
        ...item,
        categoryLabel: '紫微双帝',
        name: '紫府同宮坐命',
        maskedName: '紫〇同宮命格',
        triggerTag: '紫微命宮 · 紫微 × 天府',
        shortHook: '北斗の帝星と南斗の財庫星が命宮で並び立つ重厚な貴格',
        masterReading:
          '紫微斗数の命宮に北斗の帝星「紫微」と南斗の財庫「天府」が同宮する大格「紫府同宮」です。品格ある佇まいに統率力と堅実な資産管理力を兼ね備え、中核となる資源や長期的な基盤を託される器を持ちます。',
        classicalBasis: '『紫微斗数全書・紫府同宮格』',
      };

    case 'ziwei_emperor':
      return {
        ...item,
        categoryLabel: '紫微帝座',
        name: '紫微帝星坐命',
        maskedName: '紫〇帝星命格',
        triggerTag: `紫微命宮 · ${ctx.majorNames.join(' · ')}`,
        shortHook: '北斗主星が命宮に宿り、高い美意識と主導的な器を備える星図',
        masterReading:
          '北斗の主星・紫微が命宮に座す気高い配置です。自律心と大局観、妥協しない美意識を備え、自ら責任を引き受けて前に立つ立場ほど星の本領が輝きます。良き補佐役や専門パートナーと組むことで器がいっそう大きく開きます。',
        classicalBasis: '『紫微斗数全書・君臣慶会』',
      };

    case 'luma_jiaochi':
      return {
        ...item,
        categoryLabel: '吉星交会',
        name: '禄馬交馳格',
        maskedName: '禄〇交馳格',
        triggerTag: '禄神 × 駅馬',
        shortHook: '堅実な財禄と躍動的な移動運が噛み合い、動いて財を成す吉格',
        masterReading:
          '原局に禄神と駅馬がともに備わる古格「禄馬交馳・発福遠方」です。確かな実力の土台と軽やかな行動力を両立し、地域や分野を越えた交流・展開を通じて財とチャンスを大きく広げていけます。',
        classicalBasis: '『三命通会・論禄馬交馳』',
      };

    case 'shiling_day':
      return {
        ...item,
        categoryLabel: '霊秀日柱',
        name: `十霊日生（${ctx.fullGzs[2]}）`,
        maskedName: '十〇霊秀日',
        triggerTag: `日柱 ${ctx.fullGzs[2]}`,
        shortHook: '鋭い直感と芸術・心理・東洋思想に通じる澄んだ霊性',
        masterReading: `日柱が十霊日「${ctx.fullGzs[2]}」にあたる繊細な感性の持ち主です。第六感と本質を掴む理解力に優れ、文学・デザイン・心理学・東洋占術などの領域で直感的に勘所を捉える天分があります。`,
        classicalBasis: '『三命通会・論十霊』',
      };

    case 'liuxiu_day':
      return {
        ...item,
        categoryLabel: '霊秀日柱',
        name: `六秀日生（${ctx.fullGzs[2]}）`,
        maskedName: '六〇清秀日',
        triggerTag: `日柱 ${ctx.fullGzs[2]}`,
        shortHook: '聡明さと上品な才気で自然と好感を集める六大吉日',
        masterReading: `日柱が六秀日「${ctx.fullGzs[2]}」にあたり、古訣に「六秀日に生まれる者は聡敏俊秀」と讃えられます。言葉遣いや身のこなしに品があり、多才な魅力と細やかな気配りで周囲からの信頼と称賛を自然と集めます。`,
        classicalBasis: '『三命通会・論六秀』',
      };

    case 'five_elements_complete':
      return {
        ...item,
        categoryLabel: '五行周流',
        name: '五行倶全周流格',
        maskedName: '五行〇〇全格',
        triggerTag: '木 · 火 · 土 · 金 · 水 全備',
        shortHook: '木火土金水の五気が欠けなく揃う、しなやかな適応力と回復力',
        masterReading:
          '四柱の干支に木・火・土・金・水の五気がすべて備わり、気の流れに大きな断絶がありません。環境変化への適応力と心の緩衝力が高く、人生のどの季節にあっても自らバランスを取り戻して歩み続けられる穏やかな強さがあります。',
        classicalBasis: '『滴天髄・論五行流通』',
      };

    case 'balanced_signature':
      return {
        ...item,
        categoryLabel: '平和清格',
        name: ctx.topStarJaName ? `${ctx.topStarJaName}清透入命` : '中和清平格',
        maskedName: '清平〇〇吉格',
        triggerTag: ctx.topStarJaName ? toJaPillarTags(item.triggerTag) : '四柱中和',
        shortHook: '極端な偏りを避けて中庸を守る、長期戦に強い希少な安定感',
        masterReading:
          '命式全体に激しい偏りや破壊的な冲克が少なく、古法が最も尊ぶ「中和為貴（中庸を貴しとす）」の清平な星図です。派手な乱高下に頼らず、十年単位の長い時間軸で着実に信頼と成果を積み上げ、最終的に多くを凌駕する底力を備えています。',
        classicalBasis: '『滴天髄・論中和』',
      };

    default:
      break;
  }

  // 3. SanHui / SanHe dynamic IDs
  if (id.startsWith('sanhui_')) {
    const grp = id.replace('sanhui_', '');
    const map: Record<string, string> = {
      寅卯辰: '東方木局',
      巳午未: '南方火局',
      申酉戌: '西方金局',
      亥子丑: '北方水局',
    };
    const dirLabel = map[grp] || '方局';
    return {
      ...item,
      categoryLabel: '方局成象',
      name: `地支三会（${grp}・${dirLabel}）`,
      maskedName: '地支三会〇〇局',
      shortHook: '一つの季節の旺気が結集して大きな流れを作る希少な方局',
      masterReading: `原局に「${grp}」の三会${dirLabel}がすべて揃う、地支合局の中でも最も勢いの大きな方局結盟です。強みの方向性が極めて明確であり、この五行の大きな潮流に沿って仕事や人脈を築くほど、少ない労力で大きな成果を得られます。`,
      classicalBasis: '『滴天髄・地支三会』',
    };
  }

  if (id.startsWith('sanhe_')) {
    const grp = id.replace('sanhe_', '');
    const map: Record<string, string> = {
      申子辰: '水局',
      寅午戌: '火局',
      亥卯未: '木局',
      巳酉丑: '金局',
    };
    const elLabel = map[grp] || '合局';
    return {
      ...item,
      categoryLabel: '三合成局',
      name: `地支三合全成（${grp}合${elLabel}）`,
      maskedName: '地支三合〇〇局',
      shortHook: '長生・帝旺・墓庫の三点が共鳴して力を束ねる聚気の格局',
      masterReading: `原局の四柱内に「${grp}」の三合${elLabel}が完全成立しており、歳運の助けを待たずとも完結したエネルギー循環を備えています。結束力とリソース統合力に優れ、散らばった強みを確かな成果へ束ねる力が際立ちます。`,
      classicalBasis: '『子平真詮・論三合』',
    };
  }

  return item;
}
