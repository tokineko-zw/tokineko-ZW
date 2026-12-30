import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Solar } from 'lunar-javascript';
import {
  analyzeName, NAME_STROKE_TABLE_SIZE, analyzeDream, selectAuspiciousDates,
} from '../src/lib/culturalTools';

const languages = ['zh-CN', 'zh-TW', 'ja-JP'] as const;
function checkCopy(value: unknown) {
  if (typeof value === 'string') {
    assert.ok(value.trim());
    assert.doesNotMatch(value, /iztro|OpenFate|厄运|厄運|凶兆|不吉|大祸|大禍|恐怖|発病|预示|預示/i);
    assert.doesNotMatch(value, /双引擎|雙引擎|エンジン|lunar-javascript|必定|必然|大凶|灾祸|災禍|診断|诊断|診斷|患有|疾病|付费|付費|課金|絶対/i);
  } else if (value && typeof value === 'object') Object.values(value).forEach(checkCopy);
}

test('single surname, virtual strokes, elements and coverage', () => {
  assert.ok(NAME_STROKE_TABLE_SIZE >= 500);
  for (const [surname, givenName, expected] of [
    ['钱', '梓涵', [10, 11, 11]], ['錢', '曉靜', [16, 16, 16]],
    ['司马', '浩然', [5, 3, 10, 12]],
  ] as const) {
    const name = analyzeName({ surname, givenName }, 'zh-CN');
    assert.ok(name.ok);
    assert.deepEqual(name.strokes, expected);
    assert.doesNotMatch(name.note, /估读/);
  }
  const r = analyzeName({ surname: ' 王 ', givenName: '明' }, 'zh-CN');
  assert.ok(r.ok);
  assert.deepEqual(r.strokes, [4, 8]);
  assert.deepEqual(r.grids.map(g => g.value), [5, 12, 9, 2, 12]);
  assert.deepEqual(r.talents, ['土', '木', '水']);
});

test('compound surname, explicit counts, fallback and invalid names', () => {
  const plain = analyzeName({ surname: '欧 阳', givenName: '小 明' }, 'zh-CN');
  assert.ok(plain.ok);
  assert.deepEqual(plain.strokes, [8, 6, 3, 8]);
  const r = analyzeName({ surname: '歐陽', givenName: '小明', strokesOverride: [8, 6, 3, 8] }, 'zh-CN');
  assert.ok(r.ok);
  assert.deepEqual(r.grids.map(g => g.value), [14, 9, 11, 16, 25]);
  const unknown = analyzeName({ surname: '王', givenName: '龘' }, 'zh-CN');
  assert.ok(unknown.ok);
  assert.match(unknown.note, /龘.*暂按参考估读/);
  for (const [surname, givenName] of [[' ', '明'], ['王', ''], ['欧阳王', '明'], ['王', '一二三四'], ['王', '1']])
    assert.equal(analyzeName({ surname, givenName }, 'zh-CN').ok, false);
  for (const strokesOverride of [[1], [0, 2], [1, 1.2], [NaN, 2]])
    assert.equal(analyzeName({ surname: '王', givenName: '明', strokesOverride }, 'zh-CN').ok, false);
});

const startDate = '2024-02-10';
test('lunar new year and occasion-specific ranking', () => {
  const lunar = Solar.fromYmd(2024, 2, 10).getLunar();
  for (const occasion of ['move', 'wedding'] as const) {
    const r = selectAuspiciousDates({ startDate, occasion, days: 1 }, 'zh-CN');
    assert.ok(r.ok);
    const [d] = r.dates;
    assert.equal(d.date, startDate);
    assert.equal(d.ganZhi, lunar.getDayInGanZhi());
    assert.equal(d.lunarDate, '2024年正月初一');
    assert.equal(d.zhiXing, '满');
    assert.equal(d.level, occasion === 'move' ? 'avoid' : 'recommended');
    assert.ok(d.yi.includes('嫁娶') && d.ji.includes('入宅'));
  }
});

test('date validation and inclusive limits', () => {
  for (const date of ['2024-02-31', '2023-02-29', '2024-2-01', '2024-13-01', 'bad'])
    assert.equal(selectAuspiciousDates({ startDate: date, occasion: 'sign' }, 'zh-CN').ok, false);
  for (const days of [0, -1, 31, 1.5, NaN])
    assert.equal(selectAuspiciousDates({ startDate, days, occasion: 'sign' }, 'zh-CN').ok, false);
  const r = selectAuspiciousDates({ startDate, days: 30, occasion: 'travel' }, 'zh-CN');
  assert.ok(r.ok);
  assert.equal(new Set(r.dates.map(d => d.date)).size, 30);
  assert.ok(r.dates.some(d => d.date === '2024-02-29'));
  const year = selectAuspiciousDates({ startDate: '2024-12-31', days: 2, occasion: 'open' }, 'ja-JP');
  assert.ok(year.ok);
  assert.deepEqual(year.dates.map(d => d.date).sort(), ['2024-12-31', '2025-01-01']);
});

const motifs = {
  'zh-CN': '水 海 火 飞翔 坠落 迷路 考试 赶车 蛇 猫 狗 镜子 钥匙 旧友 搬家 雨 山 桥 牙齿 钟表 房子 门 楼梯 电梯 学校 办公室 钱包 礼物 花 树 鸟 鱼 雪 雷电 夜晚 太阳 月亮 迷雾 迟到 奔跑 哭泣 笑声 家人 陌生人',
  'zh-TW': '水 海 火 飛翔 墜落 迷路 考試 趕車 蛇 貓 狗 鏡子 鑰匙 舊友 搬家 雨 山 橋 牙齒 鐘錶 房子 門 樓梯 電梯 學校 辦公室 錢包 禮物 花 樹 鳥 魚 雪 雷電 夜晚 太陽 月亮 迷霧 遲到 追趕 哭泣 笑聲 親人 陌生人',
  'ja-JP': '水 海 火 飛ぶ 落ちる 迷子 試験 乗り遅れ ヘビ 猫 犬 鏡 鍵 幼なじみ 引越 雨 山 橋 歯 時計 自宅 ドア 階段 エレベーター 学校 職場 財布 プレゼント 花 木 鳥 魚 雪 稲妻 夜 太陽 満月 霧 遅刻 走る 泣く 笑い声 家族 知らない人',
};
for (const lang of languages) {
  test(lang + ' every dream motif has its own localized question', () => {
    const words = motifs[lang].split(' ');
    const questions = new Set<string>();
    for (const word of words) {
      const result = analyzeDream(word + '。', lang);
      assert.ok(result.ok);
      checkCopy(result);
      const match = result.matches.find(m => word.includes(m.split(' · ')[0]));
      assert.ok(match, word);
      const question = match.split(' · ')[1];
      assert.match(question, lang === 'ja-JP' ? /か。$/ : /？$/);
      questions.add(question);
    }
    assert.ok(questions.size >= 40);
    assert.equal(questions.size, words.length);
    const all = analyzeDream(motifs[lang], lang);
    assert.ok(all.ok);
    assert.equal(all.matches.length, words.length);
  });
  test(lang + ' localized names, dreams and six date lists', () => {
    const name = analyzeName({ surname: '林', givenName: '子安' }, lang);
    assert.ok(name.ok);
    checkCopy(name);
    const dream = analyzeDream({ 'zh-CN': '猫在桥上找钥匙', 'zh-TW': '貓在橋上找鑰匙', 'ja-JP': '猫が橋で鍵を探す' }[lang], lang);
    assert.ok(dream.ok);
    assert.equal(dream.matches.length, 3);
    checkCopy(dream);
    const fallback = analyzeDream('紫色', lang);
    assert.ok(fallback.ok);
    assert.equal(fallback.matches.length, 0);
    assert.match(fallback.reflection, /场景|場景|場面/);
    assert.equal(fallback.actions.length, 2);
    checkCopy(fallback);
    for (const occasion of ['move', 'sign', 'open', 'wedding', 'travel', 'study'] as const) {
      const r = selectAuspiciousDates({ startDate, occasion }, lang);
      assert.ok(r.ok);
      assert.equal(r.dates.length, 14);
      const order = r.dates.map(d => ['recommended', 'neutral', 'avoid'].indexOf(d.level));
      assert.ok(order.every((x, i) => x >= 0 && (!i || order[i - 1] <= x)));
      checkCopy(r);
    }
  });
}

test('family and home remain distinct motifs', () => {
  for (const [text, count] of [['家人', 1], ['家族', 1], ['搬家', 1], ['家人回家', 2]] as const) {
    const dream = analyzeDream(text, 'zh-CN');
    assert.ok(dream.ok);
    assert.equal(dream.matches.length, count);
  }
});

test('dream length uses trimmed Unicode characters and covers all motifs', () => {
  for (const text of ['', ' 梦 ', '月'.repeat(301)]) assert.equal(analyzeDream(text, 'zh-CN').ok, false);
  assert.ok(analyzeDream('月'.repeat(300), 'zh-CN').ok);
  const r = analyzeDream('水海火飞翔坠落迷路考试赶车蛇猫狗镜子钥匙旧友搬家雨山桥牙齿钟表', 'zh-CN');
  assert.ok(r.ok);
  assert.ok(r.matches.length >= 20);
});

for (const lang of languages) test(lang + ' personal dates preserve general ranks except for branch clashes', () => {
  const input = { startDate:'2026-01-01', days:30, occasion:'travel' as const };
  const base = selectAuspiciousDates(input, lang);
  if (!base.ok) return assert.fail();
  const first = base.dates.find(d => d.level === 'recommended')!;
  const cycle = '子丑寅卯辰巳午未申酉戌亥';
  const yearBranch = cycle[(cycle.indexOf(first.ganZhi[1])+6)%12];
  const dayBranch = cycle[(cycle.indexOf(yearBranch)+1)%12];
  const result = selectAuspiciousDates({ ...input, profile:{ dayBranch, yearBranch, favorableElements:['wood'] } }, lang);
  if (!result.ok) return assert.fail();
  assert.equal(result.dates.find(d => d.date === first.date)?.level, 'neutral');
  const seen = new Set<string>();
  for (const d of result.dates) {
    const opposite = cycle[(cycle.indexOf(d.ganZhi[1])+6)%12];
    const bonus = opposite !== yearBranch && opposite !== dayBranch && /[甲乙]/.test(d.ganZhi[0]);
    if (bonus) assert.ok(!seen.has(d.level));
    else seen.add(d.level);
    if (opposite === dayBranch) assert.equal(d.level, 'avoid');
    if (bonus || opposite === dayBranch || opposite === yearBranch) assert.ok(d.personalNote && d.reason.includes(d.personalNote));
    else assert.deepEqual(d, base.dates.find(b => b.date === d.date));
  }
});
