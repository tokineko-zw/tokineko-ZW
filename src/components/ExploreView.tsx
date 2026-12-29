import React, { useState } from 'react';
import {
  Hand,
  Coins,
  CalendarDays,
  HeartHandshake,
  Compass,
  LayoutGrid,
  BookOpen,
  ScrollText,
  ArrowUpRight,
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

type Destination = 'single' | 'ziwei' | 'palm' | 'compatibility' | 'daily' | 'liuyao' | 'articles' | 'wiki';
const elements = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
const chars: string[] = [...STEMS, ...BRANCHES];
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s/g, '');
export default function ExploreView({
  lang,
  queryRef,
  onNavigate,
  onTopic,
}: {
  lang: Lang;
  queryRef: React.MutableRefObject<string>;
  onNavigate: (id: Destination) => void;
  onTopic: (slug: string) => void;
}) {
  const t = (cn: string, tw: string, ja: string) => (lang === 'zh-CN' ? cn : lang === 'zh-TW' ? tw : ja);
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
  const cards = [
    [
      'palm',
      Hand,
      t('手相初诊', '手相初診', '手相鑑定'),
      t('拍照看三大主线', '拍照看三大主線', '手のひらの写真で三大線を読む'),
      '看掌纹 手相 掌紋 AI',
    ],
    [
      'liuyao',
      Coins,
      t('六爻起卦', '六爻起卦', '六爻占い'),
      t('三枚铜钱，问一件心事', '三枚銅錢，問一件心事', '三枚の銭で一つの問いを占う'),
      '金钱卦 金錢卦 占卜 摇卦 搖卦',
    ],
    [
      'daily',
      CalendarDays,
      t('每日抽签', '每日抽籤', '今日のおみくじ'),
      t('查看今日干支与签文', '查看今日干支與籤文', '今日の干支とおみくじ'),
      '黄历 黃曆 每日抽签 每日抽籤',
    ],
    [
      'compatibility',
      HeartHandshake,
      t('双人合盘', '雙人合盤', '二人の相性'),
      t('了解彼此的相处方式', '了解彼此的相處方式', '二人の関係を読み解く'),
      '合婚 合盘 合盤',
    ],
    [
      'single',
      Compass,
      t('八字排盘', '八字排盤', '四柱推命'),
      t('看四柱、五行与大运', '看四柱、五行與大運', '命式・五行・大運を見る'),
      '八字 排盘 排盤 流年',
    ],
    [
      'ziwei',
      LayoutGrid,
      t('紫微斗数', '紫微斗數', '紫微斗数'),
      t('从十二宫认识命盘', '從十二宮認識命盤', '十二宮と星を調べる'),
      '紫薇 星曜 紫微斗数 紫微斗數',
    ],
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
  const visible = cards.filter(([, , name, desc, keys]) => match(name, desc, keys));
  const quick = lookups.map(([, name, keys]) => match(name, keys + ' 查询 查詢 速查'));
  const feng = match('AI 户型风水 AI 戶型風水 風水 間取り 家居 住宅 住宅布局 fengshuilayout 八卦 九宫 九宮');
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
  const empty = !visible.length && !quick.some(Boolean) && !feng && !articles && !topics.length && !wiki;
  return (
    <section className="explore">
      <header>
        <h1>{t('探索', '探索', '探す')}</h1>
        <div className="ex-search">
          <Search size={19} />
          <input
            type="search"
            aria-label={t('搜索工具和百科', '搜尋工具和百科', 'ツールと用語を検索')}
            placeholder={t('搜索工具、术语或百科', '搜尋工具、術語或百科', 'ツール・用語を検索')}
            value={query}
            onChange={(e) => search(e.target.value)}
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
      {!!visible.length && (
        <>
          <h2>
            <Compass />
            {t('常用工具', '常用工具', 'よく使うツール')}
          </h2>
          <div className="ex-cards">
            {visible.map(([id, Icon, title, desc]) => (
              <button key={id} data-tool={id} onClick={() => onNavigate(id)}>
                <span>
                  <Icon />
                  <ChevronRight size={16} />
                </span>
                <strong>{title}</strong>
                <small>{desc}</small>
              </button>
            ))}
          </div>
        </>
      )}
      {quick.some(Boolean) && (
        <>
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
        </>
      )}
      {feng && (
        <>
          <h2>
            <House />
            {t('家居与风水', '家居與風水', '住まいと風水')}
          </h2>
          <a
            className="ex-row ex-external"
            href="https://fengshuilayout.com/zh/floor-plan"
            target="_blank"
            rel="noopener noreferrer"
          >
            <House />
            <span>
              <strong>{t('AI 户型风水', 'AI 戶型風水', 'AI 間取り風水')}</strong>
              <small>
                {t(
                  '在第三方网站描绘户型或使用 AI 识图',
                  '在第三方網站描繪戶型或使用 AI 識圖',
                  '外部サイトで間取りを描く・AI 画像認識',
                )}
              </small>
              <small>FengShuiLayout · {t('简体中文', '簡體中文', '中国語')}</small>
            </span>
            <ArrowUpRight />
          </a>
        </>
      )}
      {(wiki || topics.length > 0 || articles || category !== 'all') && (
        <>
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
        </>
      )}
    </section>
  );
}
