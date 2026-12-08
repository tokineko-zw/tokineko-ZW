import React, { useState } from 'react';
import { KeyRound, Plus, Copy, Check, Trash2, RefreshCw } from 'lucide-react';
import type { UnlockCodeItem } from '../lib/cmsTypes';

interface UnlockCodesPanelProps {
  codes: UnlockCodeItem[];
  loading: boolean;
  onCreate: (payload: { note: string; maxUses: number; validDays: number; customCode?: string }) => Promise<string | null>;
  onDelete: (id: string) => Promise<void>;
  onRefresh: () => void;
}

export function UnlockCodesPanel({
  codes,
  loading,
  onCreate,
  onDelete,
  onRefresh,
}: UnlockCodesPanelProps) {
  const [note, setNote] = useState('');
  const [maxUses, setMaxUses] = useState(3);
  const [validDays, setValidDays] = useState(30);
  const [customCode, setCustomCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFormError('');
    const err = await onCreate({
      note: note.trim() || '私人預約顧客',
      maxUses,
      validDays,
      customCode: customCode.trim() || undefined,
    });
    setCreating(false);
    if (err) {
      setFormError(err);
    } else {
      setNote('');
      setCustomCode('');
    }
  };

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard may be restricted in iframe
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const getStatusLabel = (item: UnlockCodeItem): { text: string; tone: string } => {
    if (!item.enabled) return { text: '已停用', tone: 'text-[#8C847A] bg-[#EDE8DF]' };
    if (item.expiresAt && Date.now() > Date.parse(item.expiresAt)) {
      return { text: '已過期', tone: 'text-[#B25749] bg-[#FDECE9]' };
    }
    if (item.usedCount >= item.maxUses) {
      return { text: '次數已用完', tone: 'text-[#966A08] bg-[#FDF4D7]' };
    }
    return { text: '可使用', tone: 'text-[#1F6547] bg-[#E3F3EB]' };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-serif font-semibold text-[#1E1D1B]">大師詳批解鎖碼管理</h1>
          <p className="text-xs text-[#6A655D] mt-1">
            一客一碼模式：顧客透過 LINE / 微信付款後，在此一鍵產生專屬解鎖碼（伺服器端驗證），傳給對方即可解鎖詳批。
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="self-start sm:self-auto h-9 px-3.5 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] text-xs font-medium text-[#4A463F] hover:text-[#1E1D1B] inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>重新整理</span>
        </button>
      </div>

      {/* Create New Unlock Code Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-serif font-semibold text-[#1E1D1B]">
          <KeyRound className="w-4 h-4 text-[#B25749]" />
          <span>產生新的一客一碼</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <label className="space-y-1 text-xs">
            <span className="text-[#6A655D]">顧客備註（微信／LINE 暱稱）</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="例如：微信-林小姐"
              maxLength={80}
              className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm text-[#1E1D1B] focus:outline-none focus:border-[#B25749]"
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-[#6A655D]">可用次數（建議 3 次）</span>
            <input
              type="number"
              min={1}
              max={50}
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value) || 3)}
              className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm font-mono text-[#1E1D1B] focus:outline-none focus:border-[#B25749]"
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-[#6A655D]">有效天數（0 為永不過期）</span>
            <input
              type="number"
              min={0}
              max={365}
              value={validDays}
              onChange={(e) => setValidDays(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm font-mono text-[#1E1D1B] focus:outline-none focus:border-[#B25749]"
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-[#6A655D]">自訂碼（留空自動隨機產生）</span>
            <input
              type="text"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="留空自動產 TK-XXXX-XXXX"
              maxLength={24}
              className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm font-mono text-[#1E1D1B] focus:outline-none focus:border-[#B25749]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-[#B25749]">{formError}</div>
          <button
            type="submit"
            disabled={creating}
            className="h-10 px-5 rounded-xl bg-[#B25749] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#9C493C] disabled:opacity-60 inline-flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? '產生中…' : '一鍵產生解鎖碼'}</span>
          </button>
        </div>
      </form>

      {/* Active & Historical Unlock Codes Table */}
      <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EDE8DF] flex items-center justify-between text-xs text-[#6A655D]">
          <span className="font-medium text-[#1E1D1B]">已發放解鎖碼清單（共 {codes.length} 組）</span>
          <span>驗證與次數扣減皆於伺服器端完成</span>
        </div>

        {codes.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#8C847A]">
            尚未建立解鎖碼。點上方「一鍵產生解鎖碼」即可為預約顧客發放專屬碼。
          </div>
        ) : (
          <div className="divide-y divide-[#EDE8DF]">
            {codes.map((item) => {
              const st = getStatusLabel(item);
              const isCopied = copiedId === item.id;
              return (
                <div
                  key={item.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-mono text-sm font-semibold text-[#1E1D1B] tracking-wider">
                        {item.code}
                      </code>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${st.tone}`}>
                        {st.text}
                      </span>
                      <span className="text-xs text-[#4A463F] font-medium">{item.note}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[#8C847A] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      <span>
                        已用 {item.usedCount} / {item.maxUses} 次
                      </span>
                      <span>
                        到期：{item.expiresAt ? item.expiresAt.slice(0, 10) : '永不過期'}
                      </span>
                      {item.lastUsedAt && <span>最近使用：{item.lastUsedAt.slice(0, 16).replace('T', ' ')}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.code)}
                      className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] hover:bg-[#F6F3EC] text-xs text-[#1E1D1B] inline-flex items-center gap-1 transition-colors"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-[#2E7D5B]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? '已複製' : '複製'}</span>
                    </button>

                    {confirmDeleteId === item.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDelete(item.id);
                          setConfirmDeleteId(null);
                        }}
                        className="h-8 px-3 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium hover:bg-[#9B483B] transition-colors"
                      >
                        確認作廢
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="h-8 px-2.5 rounded-lg text-xs text-[#8C847A] hover:text-[#B25749] inline-flex items-center gap-1 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>作廢</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
