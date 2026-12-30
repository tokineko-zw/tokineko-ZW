import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, X } from 'lucide-react';

type Status = {
  source: 'none' | 'environment' | 'admin';
  model: string;
  id: string;
  label: string;
  keyHint?: string;
  planMode?: 'coding-plan' | 'standard' | 'custom';
  activeForSite: boolean;
  broken: boolean;
};
const errors: Record<string, string> = {
  INVALID_KEY: '請填寫 12 至 256 個半形可見字元，不可含空白；通義千問／百煉 Key 須以 sk- 或 sk-sp- 開頭。',
  INVALID_MODEL: '模型名稱限 1 至 120 個英數字或 . _ : / -。',
  LIMIT: '請稍等幾秒再測試。',
  ENDPOINT: '目前伺服器使用自訂端點，請由站長檢查服務位址。',
  STORAGE: '無法寫入密鑰，請檢查伺服器加密設定與資料夾權限。',
  CONNECTION: '連線失敗，請核對密鑰、服務地區、模型權限與餘額。',
};
export default function ModelKeyPanel({ token }: { token: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Status[]>([]);
  const [selected, setSelected] = useState<Status>();
  const modelField = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(false);
  const [remove, setRemove] = useState(false);
  const url = '/api/admin/model-providers';
  const auth = { Authorization: 'Bearer ' + token };
  function clear() {
    if (field.current) field.current.value = '';
    setError('');
    setMessage('');
  }
  async function run(action: 'status' | 'save' | 'test' | 'remove', item = selected) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const key = opened && !remove ? field.current?.value : undefined;
      const model = key && !(item?.activeForSite && action === 'save') ? modelField.current?.value || undefined : undefined;
      if (opened && action === 'test' && !key) throw Error(errors.INVALID_KEY);
      const response = await fetch(
        url,
        action === 'status'
          ? { headers: auth, cache: 'no-store' }
          : {
              method: 'POST',
              headers: { ...auth, 'Content-Type': 'application/json' },
              body: JSON.stringify({ action, provider: item?.id, key, model }),
            },
      );
      if (response.status === 401) throw Error('登入已逾時，請重新登入。');
      const json = await response.json();
      if (!response.ok) throw Error(errors[json.error] || '操作失敗，請稍後再試。');
      if (action === 'test') {
        setMessage(key ? '新密鑰測試成功，請點選儲存才會生效。' : '目前的文字模型連線正常。');
        return;
      }
      setItems(json.providers);
      if (action !== 'status') {
        clear();
        dialog.current?.close();
        setMessage(action === 'save' ? (item?.activeForSite ? '主用密鑰已生效。' : '已加密儲存備用設定，主用平台未變更。') : '已移除後台密鑰。');
      }
    } catch (e) {
      setError(
        e instanceof Error && Object.values(errors).includes(e.message)
          ? e.message
          : e instanceof Error && e.message.startsWith('登入')
            ? e.message
            : '無法連線，請稍後重試。',
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void run('status');
  }, [token]);
  function open(item: Status, removing: boolean) {
    clear();
    setSelected(item);
    setOpened(true);
    setRemove(removing);
  }
  useEffect(() => {
    if (opened) dialog.current?.showModal();
  }, [opened]);
  const feedback = (
    <div role="status" className={error ? 'text-[#943a30]' : 'text-[#226444]'}>
      {error || message}
    </div>
  );
  const btn =
    'inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-xl border border-[#ded6c6] disabled:opacity-50 cursor-pointer';
  const primary = btn + ' bg-[#392951] text-white';
  function card(item: Status) {
    const active = item.activeForSite;
    const locked = item.broken && !active;
    return (
      <article key={item.id} className={'min-w-0 space-y-4 rounded-2xl border p-5 ' +
        (active ? 'border-[#a497ba] bg-[#f5f1fa] sm:p-7' : 'border-[#ded6cb] bg-[#fffdf8]')}>
        <div className="flex flex-wrap justify-between gap-2 items-center">
          <h2 className="inline-flex gap-2 items-center text-lg font-semibold">
            <KeyRound size={18} />{active && '主用平台 · '}{item.label}
          </h2>
          <span className="rounded-full bg-[#eee9f4] px-3 py-1">
            {{ admin: '使用後台密鑰', environment: '使用環境變數', none: '尚未設定' }[item.source]}
            {item.keyHint && ' · ' + item.keyHint}
          </span>
        </div>
        {item.id === 'qwen' && (
          <p className="leading-6">
            {item.planMode && (
              <span className="mr-2 inline-block rounded-full bg-[#e8e2f0] px-3 py-1 text-sm text-[#514361]">
                {{ 'coding-plan': 'Coding Plan 專線', standard: '標準相容端點', custom: '自訂端點' }[item.planMode]}
              </span>
            )}
            支援阿里雲百煉 Coding Plan（sk-sp-…）與標準 DashScope（sk-…）。系統預設會依密鑰前綴自動切換專用端點。
          </p>
        )}
        {item.id === 'qwen' && item.planMode === 'custom' && (
          <p className="leading-6">偵測到伺服器自訂 DASHSCOPE_BASE_URL，如使用百煉 Coding Plan 請核對端點位址。</p>
        )}
        <p className="break-all">測試模型 · {item.model}</p>
        {active && <p className="leading-6">通義千問目前用於手相、戶型風水、六爻、原盤追問與後台內容生成。更換密鑰後立即生效。</p>}
        {item.broken && <p role="alert">密鑰檔案無法解密，請檢查主密鑰與檔案權限。</p>}
        <div className="flex flex-wrap gap-2">
          <button className={primary} disabled={busy || locked} onClick={() => open(item, false)}>
            {item.source === 'none' ? '新增密鑰' : '更換密鑰'}
          </button>
          <button className={btn} disabled={busy || item.source === 'none'} onClick={() => {
            setSelected(item);
            void run('test', item);
          }}>測試連線</button>
          {item.source === 'admin' && <button className={btn} disabled={busy} onClick={() => open(item, true)}>移除</button>}
        </div>
        {!opened && selected?.id === item.id && feedback}
      </article>
    );
  }
  return (
    <section className="max-w-5xl space-y-5 font-sans text-[#302939] text-sm">
      <h1 className="text-2xl font-semibold">AI 模型密鑰</h1>
      <p>測試會送出一次簡短文字請求，可能產生少量費用。圖片辨識權限需另行驗證。</p>
      {!items.length && (busy ? '讀取設定…' : <>{feedback}<button className={btn} onClick={() => void run('status')}>重新載入</button></>)}
      {items.filter(item => item.activeForSite).map(card)}
      <h2 className="text-lg font-semibold">備用平台</h2>
      <p>可預先加密儲存密鑰並即時測試連線，日後切換主引擎時即可使用。儲存備用設定不會切換本站服務。</p>
      <div className="grid gap-4 lg:grid-cols-2">{items.filter(item => !item.activeForSite).map(card)}</div>
      <dialog
        ref={dialog}
        onClose={() => { setOpened(false); if (modelField.current) modelField.current.value = ''; }}
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else clear();
        }}
        className="fixed inset-0 m-auto w-[92vw] max-w-md bg-[#fffdf8] text-[#302939] rounded-2xl p-6 backdrop:bg-[#130d22]/65"
        aria-labelledby="model-heading"
      >
        <form
          autoComplete="off"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void run(remove ? 'remove' : 'save');
          }}
        >
          <div className="flex items-center justify-between">
            <h2 id="model-heading" className="text-xl font-semibold">
              {selected?.label} · {remove ? '移除後台密鑰？' : '設定密鑰'}
            </h2>
            <button
              type="button"
              disabled={busy}
              aria-label="關閉"
              className="min-h-11 min-w-11 p-2"
              onClick={() => {
                clear();
                dialog.current?.close();
              }}
            >
              <X size={20} />
            </button>
          </div>
          {remove ? (
            <p>將恢復使用環境變數。若未設定環境變數，此平台將無法使用。</p>
          ) : (
            <>
              <label className="block">
                API Key
                <input
                  ref={field}
                  type="password"
                  autoComplete="new-password"
                  required
                  maxLength={selected?.activeForSite ? 243 : 256}
                  disabled={busy}
                  placeholder={selected?.id === 'qwen' ? 'sk-… / sk-sp-…' : 'API Key'}
                  spellCheck={false}
                  onChange={() => {
                    setError('');
                    setMessage('');
                  }}
                  className="mt-2 w-full rounded-xl border border-[#b9afc7] p-3 text-base bg-white text-black"
                />
              </label>
              <label className="block">
                模型名稱（選填{selected?.activeForSite && '，僅供本次測試'}）
                <input key={selected?.id} ref={modelField} maxLength={120} disabled={busy}
                  placeholder={selected?.model} spellCheck={false}
                  onChange={() => { setMessage(''); setError(''); }}
                  className="mt-2 w-full rounded-xl border border-[#b9afc7] p-3 text-base bg-white text-black" />
              </label>
              <p className="text-xs leading-5">
                密鑰經加密儲存，之後不會顯示原文。測試只檢查文字模型，可能產生少量費用。
              </p>
            </>
          )}
          {opened && feedback}
          <div className="flex gap-2 justify-end">
            {!remove && (
              <button
                type="button"
                className={btn}
                disabled={busy}
                onClick={() => {
                  if (field.current?.reportValidity()) void run('test');
                }}
              >
                測試連線
              </button>
            )}
            <button className={primary} disabled={busy}>
              {busy ? '處理中…' : remove ? '確認移除' : '儲存並啟用'}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
