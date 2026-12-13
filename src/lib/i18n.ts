export type Lang = 'zh-TW' | 'zh-CN' | 'ja-JP';

export interface UIStrings {
  brandName: string;
  brandSub: string;
  nav: {
    single: string;
    compatibility: string;
    master: string;
    articles: string;
    admin: string;
    about: string;
  };
  singleHero: {
    title: string;
    enSub: string;
    subtitle: string;
    resultTitle: string;
    resultSubtitle: string;
    backHome: string;
    samplePreview: string;
  };
  compatHero: {
    title: string;
    enSub: string;
    subtitle: string;
  };
  masterHero: {
    title: string;
    subtitle: string;
  };
  form: {
    editToggle: string;
    collapseToggle: string;
    name: string;
    namePlaceholder: string;
    gender: string;
    female: string;
    male: string;
    calendar: string;
    solar: string;
    lunar: string;
    date: string;
    time: string;
    region: string;
    city: string;
    cityPlaceholder: string;
    trueSolarLabel: string;
    submitSingle: string;
    submitCompat: string;
    personA: string;
    personB: string;
    relationType: string;
    relations: {
      romantic: string;
      friendship: string;
      family: string;
      situationship: string;
      marriage: string;
      business: string;
    };
  };
  bazi: {
    sectionTitle: string;
    pillars: [string, string, string, string];
    balanceTitle: string;
    elements: {
      wood: string;
      fire: string;
      earth: string;
      metal: string;
      water: string;
    };
    elementPoetic: {
      wood: string;
      fire: string;
      earth: string;
      metal: string;
      water: string;
    };
    dayMaster: string;
    tenGods: string;
    hiddenStems: string;
    lifeStage: string;
    xunKong: string;
    shenSha: string;
    interactions: string;
    dayunTitle: string;
    ageUnit: string;
    noneDetected: string;
  };
  ziwei: {
    sectionTitle: string;
    subtitle: string;
    layers: {
      natal: string;
      decadal: string;
      yearly: string;
    };
    sanFangHint: string;
    soulMaster: string;
    bodyMaster: string;
    fiveElClass: string;
    bodyPalace: string;
    activePalace: string;
    majorStars: string;
    minorStars: string;
    adjStars: string;
    emptyPalace: string;
    siHuaLabels: [string, string, string, string];
  };
  junior: {
    title: string;
    badge: string;
    ctaMaster: string;
    ctaCompat: string;
  };
  compat: {
    axisLabels: [string, string, string, string];
    scoreLabel: string;
    complementTitle: string;
    freeTitle: string;
    freeEn: string;
    fullTitle: string;
    fullEn: string;
    unlockBtn: string;
    unlockSub: string;
    unlockedTag: string;
    relockDemo: string;
  };
  master: {
    timelineTitle: string;
    chapters: {
      fortune: string;
      career: string;
      love: string;
      advice: string;
    };
    savePdf: string;
    askMaster: string;
    lockedNotice: string;
    unlockNow: string;
    demoUnlockedHint: string;
  };
  concierge: {
    badgeLabel: string;
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    welcome: string;
    quickPrompts: string[];
  };
  about: {
    title: string;
    enSub: string;
    lead: string;
    pillars: { title: string; desc: string }[];
    hubTitle: string;
    hubDesc: string;
    links: { title: string; subtitle: string; action: 'single' | 'compatibility' | 'master' | 'social' }[];
  };
  pricing: {
    eyebrow: string;
    title: string;
    subtitle: string;
    tiers: {
      id: 'free' | 'compat' | 'master';
      name: string;
      tag?: string;
      price: string;
      unit: string;
      desc: string;
      features: string[];
      cta: string;
      featured?: boolean;
    }[];
  };
  contactQr: {
    eyebrow: string;
    title: string;
    subtitle: string;
    tabs: {
      line: string;
      wechat: string;
    };
    lineInfo: {
      handle: string;
      headline: string;
      desc: string;
      scanHint: string;
      copyLabel: string;
    };
    wechatInfo: {
      handle: string;
      headline: string;
      desc: string;
      scanHint: string;
      copyLabel: string;
    };
    copied: string;
    hoursNote: string;
  };
}

export const I18N: Record<Lang, UIStrings> = {
  'zh-TW': {
    brandName: '時猫觀象',
    brandSub: 'TOKINEKO · 子平八字 × 紫微斗數合參',
    nav: {
      single: '免費排盤',
      compatibility: '雙人合盤',
      master: '大師詳批',
      articles: '觀象專欄',
      admin: '後台管理',
      about: '關於我們',
    },
    singleHero: {
      title: '寫下生辰時刻，展開屬於你的星圖',
      enSub: '02 · 靜心起盤',
      subtitle: '填妥出生日期、時刻與出生地點後，點擊下方起盤，即刻依真太陽時展開你的八字四柱、紫微十二宮與命盤初讀。',
      resultTitle: '個人命盤 · 八字與紫微合參',
      resultSubtitle: '已完成真太陽時校準；點擊紫微十二宮任一宮位，即可檢視三方四正連動。',
      backHome: '返回首頁',
      samplePreview: '暫無生辰？先覽一卷示例命盤',
    },
    compatHero: {
      title: '雙人命盤契合度',
      enSub: 'COMPATIBILITY',
      subtitle: '觀二人星圖，見相處之溫度與節奏',
    },
    masterHero: {
      title: '大師詳批長卷報告',
      subtitle: '八字 × 紫微斗數合參 · 真太陽時校準',
    },
    form: {
      editToggle: '修改生辰重新起盤',
      collapseToggle: '收起生辰表單',
      name: '稱呼',
      namePlaceholder: '請輸入稱呼或暱稱（選填）',
      gender: '性別',
      female: '女',
      male: '男',
      calendar: '曆法',
      solar: '國曆 / 公曆',
      lunar: '農曆',
      date: '出生日期',
      time: '出生時間',
      region: '出生國家 / 地區',
      city: '詳細省市縣 / 區（真太陽時）',
      cityPlaceholder: '例：台北市大安區 / 台中市 / 大阪',
      trueSolarLabel: '真太陽時校準',
      submitSingle: '展開個人命盤',
      submitCompat: '開始雙人合盤測算',
      personA: '甲方生辰（A）',
      personB: '乙方生辰（B）',
      relationType: '關係類型',
      relations: {
        romantic: '戀人伴侶',
        friendship: '摯友默契',
        family: '父母親屬',
        situationship: '曖昧推進',
        marriage: '婚姻長久',
        business: '事業合夥',
      },
    },
    bazi: {
      sectionTitle: '八字四柱命盤',
      pillars: ['年柱', '月柱', '日柱', '時柱'],
      balanceTitle: '五行能量平衡',
      elements: { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
      elementPoetic: { wood: '竹青', fire: '絳紅', earth: '赭石', metal: '月金', water: '黛藍' },
      dayMaster: '日主',
      tenGods: '天干十神',
      hiddenStems: '地支藏干',
      lifeStage: '十二長生',
      xunKong: '旬空',
      shenSha: '核心神煞',
      interactions: '干支刑沖合害',
      dayunTitle: '十年大運節奏',
      ageUnit: '歲',
      noneDetected: '原局平和，無劇烈刑沖',
    },
    ziwei: {
      sectionTitle: '紫微斗數十二宮方盤',
      subtitle: '點擊任意宮位，即時繪製三方四正連動關係',
      layers: { natal: '本命盤', decadal: '大限盤', yearly: '流年盤' },
      sanFangHint: '三方四正',
      soulMaster: '命主',
      bodyMaster: '身主',
      fiveElClass: '五行局',
      bodyPalace: '身宮',
      activePalace: '當前檢視宮位',
      majorStars: '主星',
      minorStars: '輔煞星曜',
      adjStars: '桃花雜曜',
      emptyPalace: '本宮無主星（借對宮主星參看）',
      siHuaLabels: ['祿', '權', '科', '忌'],
    },
    junior: {
      title: '命盤初讀 · 免費導覽',
      badge: '八字 × 紫微合參',
      ctaMaster: '順著三年流年再往深看',
      ctaCompat: '也看看與某個人的相處溫度',
    },
    compat: {
      axisLabels: ['年', '月', '日', '時'],
      scoreLabel: '契合度',
      complementTitle: '五行互補條',
      freeTitle: '免費速覽',
      freeEn: 'FIRST GLANCE',
      fullTitle: '完整合盤解析',
      fullEn: 'FULL READING',
      unlockBtn: '展開完整合盤',
      unlockSub: '深度解析 · 預覽展開',
      unlockedTag: '已展開完整合盤解析',
      relockDemo: '收合完整解析',
    },
    master: {
      timelineTitle: '三年流年時間軸',
      chapters: {
        fortune: '壹 · 流年運勢',
        career: '貳 · 事業財富',
        love: '參 · 感情人際',
        advice: '肆 · 趨吉避凶建議',
      },
      savePdf: '保存報告 (PDF)',
      askMaster: '追問顧問 (ASK AI)',
      lockedNotice: '以下為完整大師詳批長卷的排版預覽，可點擊切換檢視',
      unlockNow: '展開 3000 字大師詳批',
      demoUnlockedHint: '完整詳批展開中',
    },
    concierge: {
      badgeLabel: 'AI 客服',
      title: '時猫觀象 · 專屬顧問',
      subtitle: '排盤答疑 · 時辰定盤 · 詳批諮詢',
      placeholder: '寫下想問的命盤或預約問題…',
      send: '發送',
      welcome: '您好，我是時猫觀象的專屬顧問。無論想了解個人排盤、不確定出生時辰怎麼處理，或是猶豫該看雙人合盤還是三年詳批，都可以慢慢問我。',
      quickPrompts: [
        '免費初讀和大師詳批差在哪裡？',
        '不確定出生時辰怎麼辦？',
        '幫我看這張命盤的感情關鍵點',
      ],
    },
    about: {
      title: '關於時猫觀象',
      enSub: 'ABOUT TOKINEKO',
      lead: '將子平八字的五行趨勢與紫微斗數的宮位細節合二為一，以宋式極簡美學呈現當代人看得懂的命理指南。',
      pillars: [
        {
          title: '確定性天文排盤',
          desc: '嚴格按節氣交節與真太陽時經度差計算，涵蓋台灣、港澳、中國大陸、日本、韓國與全球主要城市。',
        },
        {
          title: '八字 × 紫微合參對讀',
          desc: '八字觀格局喜用與十年大運，紫微看十二宮位、三方四正與流年四化，彼此印證更見清朗。',
        },
        {
          title: '三語與多社群無縫連接',
          desc: '一套網站服務繁體中文、簡體中文與日本語受眾，天然適配 Threads、Instagram、X 與專屬傳送門。',
        },
      ],
      hubTitle: '社群聚合入口預覽（專屬無廣告傳送門）',
      hubDesc: '公域貼文引流至聚合頁後，訪客一鍵進入對應測算頁，測完後再透過頁尾社群入口自在往來。',
      links: [
        { title: '免費測雙人合盤 · 觀二人相處溫度', subtitle: '情侶 · 曖昧 · 夫妻 · 事業合夥契合度', action: 'compatibility' },
        { title: '免費個人命盤排盤 · 八字 × 紫微合參', subtitle: '含精準真太陽時與三方四正互動方盤', action: 'single' },
        { title: '2026–2028 三年流年大師詳批', subtitle: '事業財富 · 感情關鍵節點 · 可存 PDF', action: 'master' },
      ],
    },
    pricing: {
      eyebrow: '03 · 問途隨緣',
      title: '初讀已見輪廓，若願深探再慢慢挑選',
      subtitle: '個人排盤與命盤初讀始終免費開放；若此刻正行至路口，想借一盞更明晰的燈，再依心意選擇合盤或完整詳批，皆為單次買斷、無自動續費。',
      tiers: [
        {
          id: 'free',
          name: '個人命盤與初讀',
          price: 'NT$ 0',
          unit: '/ 隨時免費看',
          desc: '不必急著做決定，先花幾分鐘靜靜看清自己的底色與當下氣候',
          features: [
            '八字四柱 × 紫微十二宮精密排盤（含真太陽時校準）',
            '五行能量平衡、核心神煞與三方四正互動檢視',
            '免費命盤初讀：溫和點出天性特質與今歲提醒',
          ],
          cta: '先寫下生辰起盤',
        },
        {
          id: 'compat',
          name: '完整合盤六卷全書',
          tag: '雙人六邊形對比',
          price: 'NT$ 390',
          unit: '/ 次（單次買斷）',
          desc: '給伴侶、曖昧或合作夥伴，不評斷對錯，直觀對照兩人強弱互補與三年節奏',
          features: [
            '雙人六維戰力重疊六邊形對比圖 ＋ 五行喜用互補對照',
            '四柱合沖刑害 × 紫微四宮雙盤對照 ＋ 衝突修復指南',
            '未來三年雙人流年並走分數曲線 ＋ 可匯出完整 PDF',
          ],
          cta: '前往測雙人合盤',
          featured: true,
        },
        {
          id: 'master',
          name: '大師八卷精批全書',
          tag: '含六維戰力圖',
          price: 'NT$ 890',
          unit: '/ 份（單次買斷）',
          desc: '將八字喜用與紫微四化細細合參，整理成一份可長存翻閱的深度精批長卷',
          features: [
            '個人六維命格戰鬥力六邊形圖 ＋ 本命格局與喜用總綱',
            '未來三十年大運節點 ＋ 今年十二流月紅黑榜精斷',
            '三年流年四化指引 ＋ 專屬開運錦囊，支援匯出完整 PDF',
          ],
          cta: '起盤解鎖八卷精批',
        },
      ],
    },
    contactQr: {
      eyebrow: '隨緣問盤 · PRIVATE CONSULTATION',
      title: '想再細細聊聊，也可以在這裡找到我們',
      subtitle: '若出生時辰拿不準想請人幫忙反推定盤，或只是想問問哪種解盤適合當下的自己，切換下方滑塊即可找到專屬顧問。',
      tabs: {
        line: 'LINE 官方帳號',
        wechat: '微信 WeChat',
      },
      lineInfo: {
        handle: '@tokineko_ai',
        headline: '台灣 · 香港 · 日本及海外朋友常用',
        desc: '掃碼加入時猫觀象 LINE，平時會分享溫和的干支日籤與節氣提醒，有定盤或詳批疑問也能慢慢聊。',
        scanHint: '打開 LINE 掃描二維碼，或複製 ID 搜尋加入',
        copyLabel: '複製 ID',
      },
      wechatInfo: {
        handle: 'tokineko_bazi',
        headline: '中國大陸及慣用微信的朋友',
        desc: '長按識別或微信掃碼添加「時猫觀象」顧問，傳送生辰即可協助核對真太陽時，或隨緣預約深度解盤。',
        scanHint: '微信掃一掃或長按識別二維碼',
        copyLabel: '複製微信號',
      },
      copied: '已複製',
      hoursNote: '線上顧問 24 小時都在 · 人工反推定盤與複核時間 10:00–23:00 (UTC+8)',
    },
  },
  'zh-CN': {
    brandName: '時猫观象',
    brandSub: 'TOKINEKO · 子平八字 × 紫微斗数合参',
    nav: {
      single: '免费排盘',
      compatibility: '双人合盘',
      master: '大师详批',
      articles: '观象专栏',
      admin: '后台管理',
      about: '关于我们',
    },
    singleHero: {
      title: '写下生辰时刻，展开属于你的星图',
      enSub: '02 · 静心起盘',
      subtitle: '填妥出生日期、时刻与出生地点后，点击下方起盘，即刻依真太阳时展开你的八字四柱、紫微十二宫与命盘初读。',
      resultTitle: '个人命盘 · 八字与紫微合参',
      resultSubtitle: '已完成真太阳时校准；点击紫微十二宫任一宫位，即可检视三方四正联动。',
      backHome: '返回首页',
      samplePreview: '暂无生辰？先览一卷示例命盘',
    },
    compatHero: {
      title: '双人命盘契合度',
      enSub: 'COMPATIBILITY',
      subtitle: '观二人星图，见相处之温度与节奏',
    },
    masterHero: {
      title: '大师详批长卷报告',
      subtitle: '八字 × 紫微斗数合参 · 真太阳时校准',
    },
    form: {
      editToggle: '修改生辰重新起盘',
      collapseToggle: '收起生辰表单',
      name: '称呼',
      namePlaceholder: '请输入称呼或昵称（选填）',
      gender: '性别',
      female: '女',
      male: '男',
      calendar: '历法',
      solar: '公历 / 阳历',
      lunar: '农历 / 阴历',
      date: '出生日期',
      time: '出生时间',
      region: '出生国家 / 地区',
      city: '详细省市县 / 区（真太阳时）',
      cityPlaceholder: '例：四川省绵阳市 / 杭州市 / 台北',
      trueSolarLabel: '真太阳时校准',
      submitSingle: '展开个人命盘',
      submitCompat: '开始双人合盘测算',
      personA: '甲方生辰（A）',
      personB: '乙方生辰（B）',
      relationType: '关系类型',
      relations: {
        romantic: '恋人伴侣',
        friendship: '挚友默契',
        family: '父母亲属',
        situationship: '暧昧推进',
        marriage: '婚姻长久',
        business: '事业合伙',
      },
    },
    bazi: {
      sectionTitle: '八字四柱命盘',
      pillars: ['年柱', '月柱', '日柱', '时柱'],
      balanceTitle: '五行能量平衡',
      elements: { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
      elementPoetic: { wood: '竹青', fire: '绛红', earth: '赭石', metal: '月金', water: '黛蓝' },
      dayMaster: '日主',
      tenGods: '天干十神',
      hiddenStems: '地支藏干',
      lifeStage: '十二长生',
      xunKong: '旬空',
      shenSha: '核心神煞',
      interactions: '干支刑冲合害',
      dayunTitle: '十年大运节奏',
      ageUnit: '岁',
      noneDetected: '原局平和，无剧烈刑冲',
    },
    ziwei: {
      sectionTitle: '紫微斗数十二宫方盘',
      subtitle: '点击任意宫位，即时绘制三方四正联动关系',
      layers: { natal: '本命盘', decadal: '大限盘', yearly: '流年盘' },
      sanFangHint: '三方四正',
      soulMaster: '命主',
      bodyMaster: '身主',
      fiveElClass: '五行局',
      bodyPalace: '身宫',
      activePalace: '当前检视宫位',
      majorStars: '主星',
      minorStars: '辅煞星曜',
      adjStars: '桃花杂曜',
      emptyPalace: '本宫无主星（借对宫主星参看）',
      siHuaLabels: ['禄', '权', '科', '忌'],
    },
    junior: {
      title: '命盘初读 · 免费导览',
      badge: '八字 × 紫微合参',
      ctaMaster: '顺着三年流年再往深看',
      ctaCompat: '也看看与某个人的相处温度',
    },
    compat: {
      axisLabels: ['年', '月', '日', '时'],
      scoreLabel: '契合度',
      complementTitle: '五行互补条',
      freeTitle: '免费速览',
      freeEn: 'FIRST GLANCE',
      fullTitle: '完整合盘解析',
      fullEn: 'FULL READING',
      unlockBtn: '展开完整合盘',
      unlockSub: '深度解析 · 预览展开',
      unlockedTag: '已展开完整合盘解析',
      relockDemo: '收合完整解析',
    },
    master: {
      timelineTitle: '三年流年时间轴',
      chapters: {
        fortune: '壹 · 流年运势',
        career: '贰 · 事业财富',
        love: '叁 · 感情人际',
        advice: '肆 · 趋吉避凶建议',
      },
      savePdf: '保存报告 (PDF)',
      askMaster: '追问顾问 (ASK AI)',
      lockedNotice: '以下为完整大师详批长卷的排版预览，可点击切换检视',
      unlockNow: '展开 3000 字大师详批',
      demoUnlockedHint: '完整详批展开中',
    },
    concierge: {
      badgeLabel: 'AI 客服',
      title: '時猫观象 · 专属顾问',
      subtitle: '排盘答疑 · 时辰定盘 · 详批咨询',
      placeholder: '写下想问的命盘或预约问题…',
      send: '发送',
      welcome: '您好，我是時猫观象的专属顾问。无论想了解个人排盘、不确定出生时辰怎么处理，或是犹豫该看双人合盘还是三年详批，都可以慢慢问我。',
      quickPrompts: [
        '免费初读和大师详批差在哪里？',
        '不确定出生时辰怎么办？',
        '帮我看这张命盘的感情关键点',
      ],
    },
    about: {
      title: '关于時猫观象',
      enSub: 'ABOUT TOKINEKO',
      lead: '将子平八字的五行趋势与紫微斗数的宫位细节合二为一，以宋式极简美学呈现当代人看得懂的命理指南。',
      pillars: [
        {
          title: '确定性天文排盘',
          desc: '严格按节气交节与真太阳时经度差计算，涵盖中国大陆、台湾、港澳、日本、韩国与全球主要城市。',
        },
        {
          title: '八字 × 紫微合参对读',
          desc: '八字观格局喜用与十年大运，紫微看十二宫位、三方四正与流年四化，彼此印证更见清朗。',
        },
        {
          title: '三语与多社媒无缝连接',
          desc: '一套网站服务繁体中文、简体中文与日语受众，天然适配 Threads、Instagram、X 与专属传送门。',
        },
      ],
      hubTitle: '社媒聚合入口预览（专属无广告传送门）',
      hubDesc: '公域贴文引流至聚合页后，访客一键进入对应测算页，测完后再通过页尾社媒入口自在往来。',
      links: [
        { title: '免费测双人合盘 · 观二人相处温度', subtitle: '情侣 · 暧昧 · 夫妻 · 事业合伙契合度', action: 'compatibility' },
        { title: '免费个人命盘排盘 · 八字 × 紫微合参', subtitle: '含精准真太阳时与三方四正互动方盘', action: 'single' },
        { title: '2026–2028 三年流年大师详批', subtitle: '事业财富 · 感情关键节点 · 可存 PDF', action: 'master' },
      ],
    },
    pricing: {
      eyebrow: '03 · 问途随缘',
      title: '初读已见轮廓，若愿深探再慢慢挑选',
      subtitle: '个人排盘与命盘初读始终免费开放；若此刻正行至路口，想借一盏更明晰的灯，再依心意选择合盘或完整详批，皆为单次买断、无自动续费。',
      tiers: [
        {
          id: 'free',
          name: '个人命盘与初读',
          price: '¥ 0',
          unit: '/ 随时免费看',
          desc: '不必急着做决定，先花几分钟静静看清自己的底色与当下气候',
          features: [
            '八字四柱 × 紫微十二宫精密排盘（含真太阳时校准）',
            '五行能量平衡、核心神煞与三方四正互动检视',
            '免费命盘初读：温和点出天性特质与今岁提醒',
          ],
          cta: '先写下生辰起盘',
        },
        {
          id: 'compat',
          name: '完整合盘六卷全书',
          tag: '双人六边形对比',
          price: '¥ 89',
          unit: '/ 次（单次买断）',
          desc: '给伴侣、暧昧或合作伙伴，不评断对错，直观对照两人强弱互补与三年节奏',
          features: [
            '双人六维战力重叠六边形对比图 ＋ 五行喜用互补对照',
            '四柱合冲刑害 × 紫微四宫双盘对照 ＋ 冲突修复指南',
            '未来三年双人流年并走分数曲线 ＋ 支持导出完整 PDF',
          ],
          cta: '前往测双人合盘',
          featured: true,
        },
        {
          id: 'master',
          name: '大师八卷精批全书',
          tag: '含六维战力图',
          price: '¥ 199',
          unit: '/ 份（单次买断）',
          desc: '将八字喜用与紫微四化细细合参，整理成一份可留存翻阅的深度精批长卷',
          features: [
            '个人六维命格战斗力六边形图 ＋ 本命格局与喜用总纲',
            '未来三十年大运节点 ＋ 今年十二流月红黑榜精断',
            '三年流年四化指引 ＋ 专属开运锦囊，支持导出完整 PDF',
          ],
          cta: '起盘解锁八卷精批',
        },
      ],
    },
    contactQr: {
      eyebrow: '随缘问盘 · PRIVATE CONSULTATION',
      title: '想再细细聊聊，也可以在这里找到我们',
      subtitle: '若出生时辰拿不准想请人帮忙反推定盘，或只是想问问哪种解盘适合当下的自己，切换下方滑块即可找到专属顾问。',
      tabs: {
        line: 'LINE 官方账号',
        wechat: '微信 WeChat',
      },
      lineInfo: {
        handle: '@tokineko_ai',
        headline: '台湾 · 香港 · 日本及海外朋友常用',
        desc: '扫码加入時猫观象 LINE，平时会分享温和的干支日签与节气提醒，有定盘或详批疑问也能慢慢聊。',
        scanHint: '打开 LINE 扫描二维码，或复制 ID 搜索加入',
        copyLabel: '复制 ID',
      },
      wechatInfo: {
        handle: 'tokineko_bazi',
        headline: '中国大陆及惯用微信的朋友',
        desc: '长按识别或微信扫码添加「時猫观象」顾问，发送生辰即可协助核对真太阳时，或随缘预约深度解盘。',
        scanHint: '微信扫一扫或长按识别二维码',
        copyLabel: '复制微信号',
      },
      copied: '已复制',
      hoursNote: '线上顾问 24 小时都在 · 人工反推定盘与复核时间 10:00–23:00 (UTC+8)',
    },
  },
  'ja-JP': {
    brandName: '時猫観象',
    brandSub: 'TOKINEKO · 四柱推命 × 紫微斗数',
    nav: {
      single: '無料命盤',
      compatibility: '相性診断',
      master: '本格鑑定',
      articles: 'コラム',
      admin: '管理',
      about: '概要',
    },
    singleHero: {
      title: '生辰を記して、あなただけの星図を開く',
      enSub: '02 · 静かに起盤する',
      subtitle: '生年月日・出生時刻・出生地をご入力のうえ、下のボタンを押すと真太陽時で補正された四柱推命と紫微斗数の個人命盤が展開されます。',
      resultTitle: '個人命盤 · 四柱推命 × 紫微斗数',
      resultSubtitle: '真太陽時補正済み。紫微十二宮をタップすると三方四正の連動が浮かび上がります。',
      backHome: 'トップへ戻る',
      samplePreview: 'まずはサンプル命盤の雰囲気を見る',
    },
    compatHero: {
      title: '二人の命盤相性診断',
      enSub: 'COMPATIBILITY',
      subtitle: '二人の星図を重ね、響き合う温度とリズムを読む',
    },
    masterHero: {
      title: '本格詳密鑑定書',
      subtitle: '四柱推命 × 紫微斗数合参 · 真太陽時補正済',
    },
    form: {
      editToggle: '生年月日を変更',
      collapseToggle: '入力フォームを閉じる',
      name: 'お名前',
      namePlaceholder: 'お呼び名・ニックネームを入力（任意）',
      gender: '性別',
      female: '女性',
      male: '男性',
      calendar: '暦法',
      solar: '西暦',
      lunar: '旧暦',
      date: '生年月日',
      time: '出生時刻',
      region: '出生地エリア',
      city: '都道府県・市区町村（真太陽時）',
      cityPlaceholder: '例：東京都渋谷区 / 大阪市 / 台北市',
      trueSolarLabel: '真太陽時補正',
      submitSingle: '命盤を作成する',
      submitCompat: '相性を診断する',
      personA: 'ご本人（A）',
      personB: 'お相手（B）',
      relationType: '関係性',
      relations: {
        romantic: '恋人・パートナー',
        friendship: '親友・友だち相性',
        family: '親子・家族親族',
        situationship: '片想い・曖昧な関係',
        marriage: '結婚・長期相性',
        business: 'ビジネス共同経営',
      },
    },
    bazi: {
      sectionTitle: '四柱推命 命式',
      pillars: ['年柱', '月柱', '日柱', '時柱'],
      balanceTitle: '五行バランス',
      elements: { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
      elementPoetic: { wood: '竹青', fire: '絳紅', earth: '赭石', metal: '月金', water: '黛藍' },
      dayMaster: '日干',
      tenGods: '通変星',
      hiddenStems: '蔵干',
      lifeStage: '十二運星',
      xunKong: '空亡',
      shenSha: '特殊星(神殺)',
      interactions: '干合・支合・冲・刑',
      dayunTitle: '大運の流れ（10年運）',
      ageUnit: '歳',
      noneDetected: '命式は穏やかで激しい冲刑はありません',
    },
    ziwei: {
      sectionTitle: '紫微斗数 十二宮命盤',
      subtitle: '各宮をタップすると三方四正の連動ラインが表示されます',
      layers: { natal: '本命盤', decadal: '大限盤', yearly: '流年盤' },
      sanFangHint: '三方四正',
      soulMaster: '命主',
      bodyMaster: '身主',
      fiveElClass: '五行局',
      bodyPalace: '身宮',
      activePalace: '選択中の宮',
      majorStars: '主星',
      minorStars: '吉凶補星',
      adjStars: '桃花・雑曜',
      emptyPalace: '主星なし（対宮の主星を借用）',
      siHuaLabels: ['禄', '権', '科', '忌'],
    },
    junior: {
      title: '命盤初読 · 無料ガイド',
      badge: '四柱 × 紫微合参',
      ctaMaster: '3年間の運勢・本格鑑定を見る',
      ctaCompat: 'お相手との相性を診断する',
    },
    compat: {
      axisLabels: ['年', '月', '日', '時'],
      scoreLabel: '相性度',
      complementTitle: '五行補完バランス',
      freeTitle: '無料ダイジェスト',
      freeEn: 'FIRST GLANCE',
      fullTitle: '完全相性レポート',
      fullEn: 'FULL READING',
      unlockBtn: '詳細を開く',
      unlockSub: '詳密解析 · プレビュー展開',
      unlockedTag: '完全相性レポート表示中',
      relockDemo: '閉じる',
    },
    master: {
      timelineTitle: '3年間の流年タイムライン',
      chapters: {
        fortune: '壱 · 流年運勢',
        career: '弐 · 仕事・財運',
        love: '参 · 恋愛・対人',
        advice: '肆 · 開運アクション',
      },
      savePdf: '鑑定書を保存 (PDF)',
      askMaster: 'コンシェルジュに質問 (ASK AI)',
      lockedNotice: '本格鑑定書のレイアウト見本をご覧いただけます',
      unlockNow: '本格鑑定書を展開する',
      demoUnlockedHint: '本格鑑定表示中',
    },
    concierge: {
      badgeLabel: 'AI 案内',
      title: '時猫観象 · 専属コンシェルジュ',
      subtitle: '命盤ガイド · 定盤相談 · 鑑定のご案内',
      placeholder: '命盤や鑑定メニューについて質問する…',
      send: '送信',
      welcome: 'こんにちは、時猫観象の専属案内係です。個人命盤の読み方や出生時刻が分からないときの対処、相性診断や本格鑑定の違いまで、どうぞ気軽にお尋ねください。',
      quickPrompts: [
        '無料初読と本格鑑定の違いは？',
        '出生時刻が分からない場合は？',
        '今の命盤の恋愛運のポイントは？',
      ],
    },
    about: {
      title: '時猫観象について',
      enSub: 'ABOUT TOKINEKO',
      lead: '四柱推命の五行バランスと紫微斗数の十二宮を掛け合わせ、静謐な東洋ミニマリズムで現代に寄り添う鑑定体験をお届けします。',
      pillars: [
        {
          title: '真太陽時による精密算出',
          desc: '日本・台湾・香港・中国・韓国の主要都市の経度と均時差を反映し、時柱と命宮のズレを防ぎます。',
        },
        {
          title: '四柱推命 × 紫微斗数合参',
          desc: '人生の大きな潮流を四柱推命で、恋愛・仕事・人間関係の機微を紫微斗数の三方四正で立体的に読み解きます。',
        },
        {
          title: 'SNS・公式リンク集連動設計',
          desc: 'Threads・Instagram・X からの導線に最適化されたモバイルファースト設計で、3言語に対応します。',
        },
      ],
      hubTitle: 'SNS 導線ハブ（広告なし公式リンク集）',
      hubDesc: 'SNSプロフィールから直接相性診断や無料命盤へ案内し、鑑定後も心地よく繋がれる導線です。',
      links: [
        { title: '無料・二人の相性診断（四柱推命 × 紫微）', subtitle: '恋愛・片想い・結婚・ビジネス相性スコア', action: 'compatibility' },
        { title: '無料・個人命盤作成（四柱推命 × 紫微）', subtitle: '真太陽時補正＆三方四正インタラクティブ盤面', action: 'single' },
        { title: '2026–2028 3年間流年 本格鑑定書', subtitle: '仕事・財運・恋愛の転機を網羅（PDF保存対応）', action: 'master' },
      ],
    },
    pricing: {
      eyebrow: '03 · ご縁のままに',
      title: '初読で輪郭を掴み、深めたい時だけ静かに選ぶ',
      subtitle: '個人命盤と無料初読はいつでも無料。もう少し深く見つめたい節目が訪れたときだけ、買い切りでお選びいただけます。',
      tiers: [
        {
          id: 'free',
          name: '個人命盤と無料初読',
          price: '¥ 0',
          unit: '/ いつでも無料',
          desc: 'まずは急がず、ご自身の気質と今年の空気を静かに確かめたい方へ',
          features: [
            '真太陽時補正済みの四柱推命 × 紫微斗数十二宮命盤',
            '五行バランス・特殊星・三方四正のインタラクティブ表示',
            '気質と今年のヒントを穏やかにまとめた無料初読',
          ],
          cta: '生辰を記して起盤する',
        },
        {
          id: 'compat',
          name: '完全合盤・六巻全書',
          tag: '双人六軸対比図',
          price: '¥ 1,980',
          unit: '/ 回（買い切り）',
          desc: '恋人・片想い・結婚・ビジネスまで、二人の強み比較と三年間の歩調を精密に読み解きます',
          features: [
            '双人六軸・戦闘力重ね合わせ六角形レーダー＆五行補完対照',
            '四柱合冲刑害 × 紫微四宮双盤対照 ＋ 衝突修復プロトコル',
            '今後3年間の双人流年スコア対比曲線（PDF保存対応）',
          ],
          cta: '相性診断へ進む',
          featured: true,
        },
        {
          id: 'master',
          name: '本格八巻・詳密鑑定書',
          tag: '六軸戦力図付き',
          price: '¥ 4,280',
          unit: '/ 通（買い切り）',
          desc: '四柱推命と紫微四化を重ね合わせた、手元に残せる八巻構成の長文鑑定書',
          features: [
            '六軸命格戦闘力レーダーチャート ＋ 原局格局・喜用神総綱',
            '今後30年間の大運ロードマップ ＋ 今年12ヶ月の月運吉凶表',
            '3年間流年四化タイムライン ＋ 開運アクション（PDF保存対応）',
          ],
          cta: '起盤して八巻鑑定を見る',
        },
      ],
    },
    contactQr: {
      eyebrow: 'PRIVATE CONSULTATION',
      title: 'LINE・WeChat で専属コンシェルジュに相談',
      subtitle: '出生時刻が曖昧な方の定盤相談や、個別鑑定のご予約も承っております。下のスイッチからご希望の連絡先をお選びください',
      tabs: {
        line: 'LINE 公式',
        wechat: 'WeChat (微信)',
      },
      lineInfo: {
        handle: '@tokineko_ai',
        headline: '日本・台湾・香港の方におすすめ',
        desc: '時猫観象の公式 LINE を友だち追加すると、毎日の干支運勢メッセージを受け取れるほか、個別鑑定のご相談もスムーズに行えます。',
        scanHint: 'LINEでQRコードを読み取るか、左のボタンでIDをコピー',
        copyLabel: 'IDをコピー',
      },
      wechatInfo: {
        handle: 'tokineko_bazi',
        headline: '中国語圏・WeChat をご利用の方へ',
        desc: 'WeChat でQRコードを読み取っていただくと、真太陽時の確認や無料命盤のご案内、本格鑑定のご予約が可能です。',
        scanHint: 'WeChatのスキャン機能で読み取るか、IDをコピーして検索',
        copyLabel: 'IDをコピー',
      },
      copied: 'コピー済',
      hoursNote: 'AI案内は24時間対応 · 個別確認対応時間 11:00–24:00 (JST)',
    },
  },
};
