import { placeLabel } from '../lib/locations';
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  HeartHandshake,
  Plus,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { BirthInput, RelationType } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import {
  authErrorMessage,
  pick,
  type ProfileRelationTag,
  type SavedProfileItem,
} from '../lib/memberClient';
import { birthDateLabel } from '../lib/birthDate';
import { BirthInputFields } from './BirthInputForm';

interface SavedProfilesVaultProps {
  lang: Lang;
  t: UIStrings;
  profiles: SavedProfileItem[];
  defaultNewInput: BirthInput;
  onSaveProfile: (payload: {
    label: string;
    relationTag: ProfileRelationTag;
    isSelf?: boolean;
    note?: string;
    input: BirthInput;
  }) => Promise<unknown>;
  onUpdateProfile: (
    id: string,
    payload: {
      label?: string;
      relationTag?: ProfileRelationTag;
      isSelf?: boolean;
      note?: string;
      input?: BirthInput;
    }
  ) => Promise<unknown>;
  onDeleteProfile: (id: string) => Promise<unknown>;
  onRunSingleProfile: (profile: SavedProfileItem) => void;
  onRunCompatPair: (a: SavedProfileItem, b: SavedProfileItem, relationType: RelationType) => void;
}

const PROFILE_TAG_LABELS: Record<ProfileRelationTag, { cn: string; tw: string; ja: string }> = {
  self: { cn: '我自己', tw: '我自己', ja: '自分' },
  partner: { cn: '伴侣 / 暧昧', tw: '伴侶／曖昧', ja: '恋人・パートナー' },
  family: { cn: '父母家人', tw: '父母家人', ja: '家族・親族' },
  friend: { cn: '闺蜜挚友', tw: '閨蜜摯友', ja: '親友・友人' },
  business: { cn: '事业合伙', tw: '事業合夥', ja: '仕事仲間' },
  other: { cn: '其他亲友', tw: '其他親友', ja: 'その他' },
};

const RELATION_OPTIONS: Array<{ id: RelationType; cn: string; tw: string; ja: string }> = [
  { id: 'romantic', cn: '恋人伴侣', tw: '戀人伴侶', ja: '恋人相性' },
  { id: 'friendship', cn: '挚友默契', tw: '摯友默契', ja: '親友相性' },
  { id: 'family', cn: '父母亲属', tw: '父母親屬', ja: '家族相性' },
  { id: 'marriage', cn: '婚姻长久', tw: '婚姻長久', ja: '結婚相性' },
  { id: 'situationship', cn: '暧昧推进', tw: '曖昧推進', ja: '曖昧・片想い' },
  { id: 'business', cn: '事业合伙', tw: '事業合夥', ja: 'ビジネス相性' },
];

export function SavedProfilesVault({
  lang,
  t,
  profiles,
  defaultNewInput,
  onSaveProfile,
  onUpdateProfile,
  onDeleteProfile,
  onRunSingleProfile,
  onRunCompatPair,
}: SavedProfilesVaultProps) {
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('');
  const [relationTag, setRelationTag] = useState<ProfileRelationTag>(
    profiles.some((p) => p.isSelf) ? 'partner' : 'self'
  );
  const [isSelf, setIsSelf] = useState(!profiles.some((p) => p.isSelf));
  const [draftInput, setDraftInput] = useState<BirthInput>(defaultNewInput);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const [pairAId, setPairAId] = useState<string>(profiles[0]?.id || '');
  const [pairBId, setPairBId] = useState<string>(profiles[1]?.id || '');
  const [pairRel, setPairRel] = useState<RelationType>('romantic');

  useEffect(() => {
    if (profiles.length > 0 && !profiles.some((p) => p.id === pairAId)) {
      setPairAId(profiles[0].id);
    }
    if (profiles.length > 1 && (!pairBId || !profiles.some((p) => p.id === pairBId) || pairBId === pairAId)) {
      const other = profiles.find((p) => p.id !== (pairAId || profiles[0]?.id));
      setPairBId(other?.id || profiles[1]?.id || '');
    }
  }, [profiles, pairAId, pairBId]);

  const handleOpenAdd = () => {
    const hasSelf = profiles.some((p) => p.isSelf);
    setRelationTag(hasSelf ? 'partner' : 'self');
    setIsSelf(!hasSelf);
    setLabel('');
    setDraftInput({ ...defaultNewInput, name: '' });
    setErrMsg('');
    setAdding(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrMsg('');
    try {
      const finalLabel =
        label.trim() ||
        draftInput.name.trim() ||
        pick(lang, PROFILE_TAG_LABELS[relationTag]);
      await onSaveProfile({
        label: finalLabel,
        relationTag: isSelf ? 'self' : relationTag,
        isSelf,
        input: { ...draftInput, name: draftInput.name.trim() || finalLabel },
      });
      setAdding(false);
      setLabel('');
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      setErrMsg(authErrorMessage(code, lang));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPair = () => {
    const pA = profiles.find((p) => p.id === pairAId);
    const pB = profiles.find((p) => p.id === pairBId);
    if (!pA || !pB || pA.id === pB.id) return;
    onRunCompatPair(pA, pB, pairRel);
  };

  return (
    <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-3.5">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C7A62]">
            <Bookmark className="w-3.5 h-3.5 text-[#B25749]" />
            <span>
              {pick(lang, {
                cn: '永久多人命盘档案库 · 最多保存 30 位（本人 / 伴侣 / 亲友 / 合伙）',
                tw: '永久多人命盤檔案庫 · 最多保存 30 位（本人／伴侶／親友／合夥）',
                ja: '永久・複数人の命盤ファイル庫 · 最大30名（自分・恋人・家族・友人）',
              })}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
            {pick(lang, {
              cn: '我的命盘档案库（一键复用与选两人合盘）',
              tw: '我的命盤檔案庫（一鍵複用與選兩人合盤）',
              ja: '保存済み命盤ファイル庫（ワンクリック排盤＆相性合盤）',
            })}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => (adding ? setAdding(false) : handleOpenAdd())}
          className="h-9 px-3.5 rounded-xl bg-[#3B1973] hover:bg-[#4B2391] text-[#FAF7F2] text-xs font-medium inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 transition-colors cursor-pointer"
        >
          {adding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>
            {adding
              ? pick(lang, { cn: '收起表单', tw: '收起表單', ja: '閉じる' })
              : pick(lang, { cn: '新增命盘档案', tw: '新增命盤檔案', ja: '命盤を追加保存' })}
          </span>
        </button>
      </div>

      {/* Inline Add Profile Drawer */}
      {adding && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl bg-[#F6F3EC] border border-[#DFD4BE] p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="block text-xs font-medium text-[#4A3E66]">
                {pick(lang, { cn: '档案昵称（如：我自己 / 伴侣小林 / 妈妈）', tw: '檔案暱稱（如：我自己／伴侶小林／媽媽）', ja: '登録ラベル（例：自分・パートナー・母）' })}
              </span>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                maxLength={32}
                placeholder={pick(lang, { cn: '留空将使用下方姓名', tw: '留空將使用下方姓名', ja: '空欄なら下の名前を使用' })}
                className="w-full h-10 px-3 rounded-lg bg-white border border-[#DFD4BE] text-xs sm:text-sm text-[#1A0F33] focus:outline-none focus:border-[#3B1973]"
              />
            </label>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#4A3E66]">
                {pick(lang, { cn: '关系分类', tw: '關係分類', ja: '関係タグ' })}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['self', 'partner', 'family', 'friend', 'business', 'other'] as ProfileRelationTag[]).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setRelationTag(tag);
                      if (tag === 'self') setIsSelf(true);
                    }}
                    className={`h-8 px-2.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                      relationTag === tag
                        ? 'bg-[#3B1973] text-[#FAF7F2]'
                        : 'bg-white border border-[#DFD4BE] text-[#4A3E66] hover:border-[#3B1973]'
                    }`}
                  >
                    {pick(lang, PROFILE_TAG_LABELS[tag])}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <BirthInputFields
            value={draftInput}
            onChange={setDraftInput}
            lang={lang}
            t={t}
            idPrefix="vault-add"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5DFD5]">
            <label className="inline-flex items-center gap-2 text-xs text-[#3B1973] font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isSelf}
                onChange={(e) => setIsSelf(e.target.checked)}
                className="w-4 h-4 accent-[#3B1973] rounded cursor-pointer"
              />
              <span>
                {pick(lang, {
                  cn: '设为「我的本命主档」（自动联动每日个人流日运势）',
                  tw: '設為「我的本命主檔」（自動聯動每日個人流日運勢）',
                  ja: '「自分の本命ファイル」に設定（毎日の個人運勢に自動連動）',
                })}
              </span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="btn-imperial-gold h-10 px-5 rounded-xl text-xs font-bold disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>
                {saving
                  ? pick(lang, { cn: '保存中…', tw: '儲存中…', ja: '保存中…' })
                  : pick(lang, { cn: '存入永久档案库', tw: '存入永久檔案庫', ja: 'ファイル庫へ保存' })}
              </span>
            </button>
          </div>
          {errMsg && <div className="text-xs text-[#B25749]">{errMsg}</div>}
        </form>
      )}

      {/* Quick 1-Click Pair Compatibility Bar (shown when >= 2 saved profiles exist) */}
      {profiles.length >= 2 && (
        <div className="rounded-xl bg-gradient-to-r from-[#FAF4EA] to-[#F6F1FB] border border-[#DFD0BA] p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-serif font-semibold text-[#3B1973]">
            <HeartHandshake className="w-4 h-4 text-[#B25749]" />
            <span>
              {pick(lang, {
                cn: '一键从档案库任选两人，免重填生辰立即合盘',
                tw: '一鍵從檔案庫任選兩人，免重填生辰立即合盤',
                ja: '保存済みの2名を選んで生辰の再入力なしで即・相性合盤',
              })}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <select
              value={pairAId}
              onChange={(e) => setPairAId(e.target.value)}
              className="sm:col-span-3 h-9 px-2.5 rounded-lg bg-white border border-[#DFD4BE] text-xs text-[#1A0F33]"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  A: {p.label} ({birthDateLabel(p.input, lang)})
                </option>
              ))}
            </select>

            <select
              value={pairBId}
              onChange={(e) => setPairBId(e.target.value)}
              className="sm:col-span-3 h-9 px-2.5 rounded-lg bg-white border border-[#DFD4BE] text-xs text-[#1A0F33]"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  B: {p.label} ({birthDateLabel(p.input, lang)})
                </option>
              ))}
            </select>

            <select
              value={pairRel}
              onChange={(e) => setPairRel(e.target.value as RelationType)}
              className="sm:col-span-3 h-9 px-2.5 rounded-lg bg-white border border-[#DFD4BE] text-xs text-[#1A0F33]"
            >
              {RELATION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {pick(lang, opt)}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!pairAId || !pairBId || pairAId === pairBId}
              onClick={handleQuickPair}
              className="sm:col-span-3 h-9 px-3 rounded-lg bg-[#B25749] hover:bg-[#9B483B] disabled:opacity-45 text-[#FCFBF8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{pick(lang, { cn: '一键合盘', tw: '一鍵合盤', ja: '即合盤' })}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Saved Profiles Grid */}
      {profiles.length === 0 ? (
        <div className="rounded-xl bg-[#F6F3EC]/70 border border-dashed border-[#D8D0C3] py-7 px-4 text-center space-y-2">
          <Users className="w-6 h-6 text-[#8C7A62] mx-auto opacity-75" />
          <p className="text-xs text-[#6A655D] max-w-lg mx-auto leading-relaxed">
            {pick(lang, {
              cn: '尚无永久保存的命盘档案。您可以把自己的生辰设为「本命主档」（每日自动推演个人流日运势），也可存入伴侣、父母或好友生辰，日后一键选人合盘。',
              tw: '尚無永久保存的命盤檔案。您可以把自己的生辰設為「本命主檔」（每日自動推演個人流日運勢），也可存入伴侶、父母或好友生辰，日後一鍵選合盤。',
              ja: 'まだ命盤ファイルが保存されていません。ご自身を「本命ファイル」に登録すると毎日の個人運勢が自動表示され、恋人や家族を追加すれば1クリックで相性合盤できます。',
            })}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {profiles.map((pf) => (
            <div
              key={pf.id}
              className={`rounded-xl p-3.5 flex flex-col justify-between gap-3 border transition-colors ${
                pf.isSelf
                  ? 'bg-[#F8F4FF] border-[#C4B5FD]'
                  : 'bg-[#F6F3EC]/80 border-[#E5DFD5] hover:border-[#C9B9A3]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    {pf.isSelf && (
                      <span className="px-2 py-0.5 rounded-md bg-[#3B1973] text-[#F5C96B] text-[10px] font-semibold inline-flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 fill-current" />
                        <span>{pick(lang, { cn: '本命主档', tw: '本命主檔', ja: '本命' })}</span>
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-md bg-white border border-[#E5DFD5] text-[10px] text-[#6A655D]">
                      {pick(lang, PROFILE_TAG_LABELS[pf.relationTag] || PROFILE_TAG_LABELS.other)}
                    </span>
                  </div>
                  <span className="text-[10.5px] font-mono text-[#8C847A]">
                    {pf.input.gender === 'female' ? '坤造' : '乾造'}
                  </span>
                </div>

                <div className="font-serif text-sm font-semibold text-[#1E1D1B] truncate">
                  {pf.label}
                </div>
                <div className="text-[11px] font-mono text-[#6A655D] truncate">
                  {birthDateLabel(pf.input, lang)}{' '}
                  {pf.input.unknownTime
                    ? pick(lang, { cn: '时辰未定', tw: '時辰未定', ja: '時刻未定' })
                    : `${String(pf.input.hour).padStart(2, '0')}:${String(pf.input.minute).padStart(2, '0')}`}
                  {pf.input.city ? ` · ${placeLabel(pf.input.city, lang)}` : ''}
                </div>
              </div>

              <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-[#E6DFD3]">
                <div className="flex items-center gap-1">
                  {!pf.isSelf && (
                    <button
                      type="button"
                      onClick={() => void onUpdateProfile(pf.id, { isSelf: true })}
                      className="h-7 px-2 rounded-md border border-[#DFD4BE] bg-white hover:border-[#3B1973] text-[10.5px] text-[#3B1973] font-medium cursor-pointer"
                    >
                      {pick(lang, { cn: '设为本命', tw: '設為本命', ja: '本命にする' })}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onDeleteProfile(pf.id)}
                    className="p-1.5 rounded-md text-[#9A9389] hover:text-[#B25749] hover:bg-white transition-colors cursor-pointer"
                    title={pick(lang, { cn: '删除档案', tw: '刪除檔案', ja: '削除' })}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onRunSingleProfile(pf)}
                  className="h-7 px-3 rounded-lg bg-[#1E1D1B] hover:bg-[#3B1973] text-[#FCFBF8] text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>{pick(lang, { cn: '排盘', tw: '排盤', ja: '命盤を開く' })}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
