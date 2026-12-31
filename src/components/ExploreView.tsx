import React, { useState } from 'react';
import {
  Hand,
  Coins,
  CalendarDays,
  ScanLine,
  Compass,
  BookOpen,
  ScrollText,
  ChevronRight,
  Search,
  X,
  Layers,
  Leaf,
  House,
  Orbit,
  LibraryBig,
  ChevronDown,
} from 'lucide-react';
import type { Lang } from '../lib/i18n';
import { STEMS, BRANCHES, STEM_ELEMENT, BRANCH_ELEMENT, HIDDEN_STEMS_MAP, getTenGod } from '../lib/baziProCalc';
import { searchWikiTopics, WIKI_TOPICS, type WikiCategory } from '../lib/seoWikiTopics';
import './explore.css';
import type { PersonalDateProfile } from '../lib/culturalTools';
import { QuestionRouterCard } from './QuestionRouterCard';
import { CulturalToolsPanel, type CulturalJump } from './CulturalToolsPanel';

type Destination = 'single' | 'ziwei' | 'compatibility' |
  'floor-plan' | 'palm' | 'daily' | 'liuyao' | 'articles' | 'wiki';
const elements = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
const chars: string[] = [...STEMS, ...BRANCHES];
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s/g, '');
export default function ExploreView({
  lang,
  personalProfile,
  queryRef,
  onPrefillLiuyao,
  onNavigate,
  onTopic,
}: {
  lang: Lang;
  personalProfile?: PersonalDateProfile;
  queryRef: React.MutableRefObject<string>;
  onPrefillLiuyao?: (q: string) => void;
  onNavigate: (id: Destination) => void;
  onTopic: (slug: string) => void;
}) {
  const t = (cn: string, tw: string, ja: string) => (lang === 'zh-CN' ? cn : lang === 'zh-TW' ? tw : ja);
  const [jump, setJump] = useState<CulturalJump>();
  const [query, setQuery] = useState(queryRef.current);
  const [category, setCategory] = useState<WikiCategory | 'all'>('all');
  const [limit, setLimit] = useState(4);
  const [tool, setTool] = useState(-1);
  const [char, setChar] = useState('甲');
  const [branch, setBranch] = useState('子');
  const [day, setDay] = useState('甲');
  const [other, setOther] = useState('辛');
  const q = normalize(query);
  function search(s: string) {
    queryRef.current = s;
    setQuery(s);
    setCategory('all');
    setLimit(4);
    const term = normalize(s);
    if (chars.includes(term)) {
      setChar(term);
      if (HIDDEN_STEMS_MAP[term]) setBranch(term);
    }
    const target = STEMS.find((g) => getTenGod(day, g, lang) === term);
    if (target) setOther(target);
    setTool(chars.includes(term) ? 0 : -1);
  }
  const groups = [
    {
      id: 'oracle', icon: Compass,
      title: t('占卜与抽签', '占卜與抽籤', '占いとおみくじ'),
      cards: [
        ['liuyao', Coins, t('六爻起卦', '六爻起卦', '六爻占い'),
          t('三枚铜钱，问一件心事', '三枚銅錢，問一件心事', '三枚の銭で一つの問いを占う'),
          '六爻抽签 六爻抽籤 金钱卦 金錢卦 占卜 摇卦 搖卦'],
        ['daily', CalendarDays, t('每日抽签', '每日抽籤', '今日のおみくじ'),
          t('查看今日干支与签文', '查看今日干支與籤文', '今日の干支とおみくじ'),
          '黄历 黃曆 每日抽签 每日抽籤'],
      ],
    },
    {
      id: 'image', icon: ScanLine,
      title: t('看图分析', '看圖分析', '画像で読み解く'),
      cards: [
        ['palm', Hand, t('手相初诊', '手相初診', '手相鑑定'),
          t('拍下手掌，读懂四大主线', '拍下手掌，讀懂四大主線', '手のひらの写真で四大主要線を読む'),
          '看掌纹 手相 掌紋 AI'],
        ['floor-plan', House, t('户型风水', '戶型風水', '間取り風水'),
          t('描出户型，查看九宫方位', '描出戶型，查看九宮方位', '間取りをなぞって九宮を確認'),
          '户型风水 戶型風水 風水 間取り 家居 住宅 住宅布局 八卦 九宫 九宮'],
      ],
    },
  ] as const;
  const lookups = [
    [Leaf, t('五行属性', '五行屬性', '五行'), '五行属性 五行屬性 阴阳 陰陽 天干地支 ' + chars.join(' ')],
    [
      Layers,
      t('十神查询', '十神查詢', '通変星'),
      '十神查询 十神查詢 日主 ' + STEMS.map((g) => getTenGod('甲', g, lang)).join(' '),
    ],
    [Orbit, t('地支藏干', '地支藏干', '蔵干'), '地支藏干 天干地支 ' + BRANCHES.join(' ')],
  ] as const;
  const categories: [WikiCategory, string][] = [
    ['shensha', t('神煞', '神煞', '神殺')],
    ['tengod', t('十神', '十神', '通変星')],
    ['ziwei', t('紫微斗数', '紫微斗數', '紫微斗数')],
    ['timing', t('节气与流年', '節氣與流年', '暦と運勢')],
  ];
  const match = (...words: string[]) => words.some((w) => normalize(w).includes(q));
  const visible = groups.map(group => ({
    ...group,
    cards: group.cards.filter(([, , name, desc, keys]) =>
      match(name, desc, keys) || q === normalize(group.title)),
  })).filter(group => group.cards.length);
  const quick = lookups.map(([, name, keys]) => match(name, keys + ' 查询 查詢 速查'));
  const articles = match('观象专栏 觀象專欄 文章 コラム');
  const wiki = !q || ['百科', '命理百科', '事典', '命理事典', '用语', '用語'].includes(q);
  const namedCategory = categories.find(([, name]) => name === q)?.[0];
  const topics = searchWikiTopics(wiki || namedCategory ? '' : query, namedCategory ?? category, lang);
  const select = (label: string, values: readonly string[], value: string, set: (s: string) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {values.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </label>
  );
  const charElement = elements[STEM_ELEMENT[char] ?? BRANCH_ELEMENT[char]];
  const polarity = chars.indexOf(char) % 2 ? t('阴', '陰', '陰') : t('阳', '陽', '陽');
  const showCultural = !q || /民俗|姓名|起名|择日|擇日|黄历|黃曆|梦境|夢境|解梦|解夢|夢|名付け|日選び|暦/.test(q);
  const empty = !showCultural && !visible.length && !quick.some(Boolean) && !articles && !topics.length && !wiki;
  return (
    <section className="explore">
      <header>
        <h1>{t('其他工具', '其他工具', 'その他のツール')}</h1>
        <div className="ex-search">
          <Search size={19} />
          <input
            type="search"
            aria-label={t('搜索工具和百科', '搜尋工具和百科', 'ツールと用語を検索')}
            placeholder={t('搜索工具、术语或百科', '搜尋工具、術語或百科', 'ツール・用語を検索')}
            value={query}
            onChange={(e) => { setJump(undefined); search(e.target.value); }}
          />
          {query && (
            <button aria-label={t('清空', '清空', 'クリア')} onClick={() => search('')}>
              <X size={18} />
            </button>
          )}
        </div>
      </header>
      {empty && (
        <p role="status">
          {t(
            '没有找到匹配内容，试试「手相」「五行」或「正官」。',
            '沒有找到符合的內容，試試「手相」「五行」或「正官」。',
            '一致する項目がありません。「手相」「五行」「正官」で検索してください。',
          )}
        </p>
      )}
      {!q && <QuestionRouterCard lang={lang} onChoose={({ target, prefillQuestion, prefillDream, prefillOccasion }) => {
        if (target === 'cultural-name' || target === 'cultural-date' || target === 'cultural-dream') {
          setJump(prev => ({ tab: target === 'cultural-name' ? 0 : target === 'cultural-date' ? 1 : 2,
            dream: prefillDream, occasion: prefillOccasion, seq: (prev?.seq ?? 0) + 1 }));
        } else if (target === 'liuyao' && prefillQuestion && onPrefillLiuyao) {
          onPrefillLiuyao(prefillQuestion);
        } else onNavigate(target);
      }} />}
      {!!visible.length && (
        <div className="ex-groups">
          {visible.map(({ id, title, icon: Icon, cards }) => (
            <section key={id} className="ex-group" data-section={id} aria-label={title}>
              <h2><Icon />{title}</h2>
              <div className="ex-cards">
                {cards.map(([key, Symbol, name, desc]) => (
                  <button key={key} data-tool={key} onClick={() => onNavigate(key)}>
                    <Symbol />
                    <span><strong>{name}</strong><small>{desc}</small></span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {quick.some(Boolean) && (
        <section className="ex-group" data-section="lookup">
          <h2>
            <Layers />
            {t('八字速查', '八字速查', '命式の早見表')}
          </h2>
          <div className="ex-quick">
            {lookups.map(
              ([Icon, title], i) =>
                quick[i] && (
                  <button key={i} aria-expanded={tool === i} onClick={() => setTool(tool === i ? -1 : i)}>
                    <Icon size={17} />
                    {title}
                  </button>
                ),
            )}
          </div>
          {tool >= 0 && (
            <div className="ex-panel">
              {tool === 0 ? (
                select(t('天干或地支', '天干或地支', '干支'), chars, char, setChar)
              ) : tool === 1 ? (
                <>
                  {select('日干', STEMS, day, setDay)}
                  {select(t('对照天干', '對照天干', '相手の干'), STEMS, other, setOther)}
                </>
              ) : (
                select('地支', BRANCHES, branch, setBranch)
              )}
              <output>
                {tool === 0
                  ? char + ' · ' + polarity + charElement
                  : tool === 1
                    ? day + ' × ' + other + ' · ' + getTenGod(day, other, lang)
                    : branch +
                      ' · ' +
                      HIDDEN_STEMS_MAP[branch].map((g) => g + elements[STEM_ELEMENT[g]]).join('、')}
              </output>
            </div>
          )}
        </section>
      )}
      {showCultural && <CulturalToolsPanel jump={jump} personalProfile={personalProfile} lang={lang} />}
      {(wiki || topics.length > 0 || articles || category !== 'all') && (
        <section className="ex-group" data-section="library">
          <h2>
            <BookOpen />
            {t('命理百科', '命理百科', '命理事典')}
          </h2>
          {wiki && (
            <div className="ex-filters">
              {([['all', t('全部', '全部', 'すべて')], ...categories] as const).map(([id, name]) => (
                <button
                  key={id}
                  aria-pressed={id === category}
                  onClick={() => {
                    setCategory(id);
                    setLimit(4);
                  }}
                >
                  {name} {WIKI_TOPICS.filter((w) => id === 'all' || w.category === id).length}
                </button>
              ))}
            </div>
          )}
          <div className="ex-list">
            {topics.slice(0, limit).map((w) => (
              <button className="ex-row" key={w.slug} onClick={() => onTopic(w.slug)}>
                <span>
                  <strong>{w.copy[lang].name}</strong>
                  <small>{w.copy[lang].subtitle}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
            {limit < topics.length && (
              <button className="ex-more" onClick={() => setLimit(limit + 8)}>
                {t('查看更多', '查看更多', 'もっと見る')} · {limit}/{topics.length} <ChevronDown size={16} />
              </button>
            )}
            {wiki && (
              <button className="ex-row" onClick={() => onNavigate('wiki')}>
                <LibraryBig />
                <span>{t('全部百科', '全部百科', '事典一覧')}</span>
                <ChevronRight />
              </button>
            )}
            {articles && (
              <button className="ex-row" onClick={() => onNavigate('articles')}>
                <ScrollText />
                <span>{t('观象专栏', '觀象專欄', '観象コラム')}</span>
                <ChevronRight />
              </button>
            )}
          </div>
        </section>
      )}
    </section>
  );
}
