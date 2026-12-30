import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, KeyRound, X } from 'lucide-react';

type Status = {
  source: 'none' | 'environment' | 'admin';
  model: string;
  models?: string[];
  planRegion?: 'cn' | 'intl';
  id: string;
  label: string;
  keyHint?: string;
  planMode?: 'coding-plan' | 'token-plan' | 'standard' | 'custom';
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
const customLabel = '自訂模型…（手動輸入）';
function connectionMessage({ reason, status }: { reason?: string; status?: number }) {
  const http = typeof status === 'number' && Number.isInteger(status) ? `（HTTP ${status}）` : '';
  const prefix = '連線失敗' + http + '：';
  switch (reason) {
    case 'auth': return prefix + '密鑰無效或已撤銷，請核對 API Key。';
    case 'forbidden': return prefix + '帳號權限不足、地區受限或未開通該 API。';
    case 'not_found': return prefix + '模型不存在或帳號無權存取，請改選其他模型。';
    case 'rate_limit': return prefix + '請求過於頻繁或額度／餘額不足。';
    case 'bad_request': return prefix + '請求參數或模型與該端點不相容。';
    case 'timeout': return '連線逾時（15 秒）：伺服器無法及時連上目標端點。';
    case 'network': return '網路錯誤：伺服器無法連線至目標端點。';
    default: return errors.CONNECTION.replace('連線失敗', '連線失敗' + http);
  }
}

export default function ModelKeyPanel({ token }: { token: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Status[]>([]);
  const [selected, setSelected] = useState<Status>();
  const [choice, setChoice] = useState('');
  const models = selected ? Array.from(new Set([...(selected.models ?? []), selected.model])) : [];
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
  async function run(action: 'status' | 'save' | 'test' | 'remove' | 'activate', item = selected) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const key = opened && !remove && action !== 'activate' ? field.current?.value : undefined;
      const model = key && !(item?.id === 'qwen' && action === 'save') ? choice || modelField.current?.value : undefined;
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
      if (!response.ok) {
        setError(json.error === 'CONNECTION' ? connectionMessage(json) : errors[json.error] || '操作失敗，請稍後再試。');
        return;
      }
      if (action === 'test') {
        setMessage(key ? '新密鑰測試成功，請點選儲存才會生效。' : '目前的文字模型連線正常。');
        return;
      }
      setItems(json.providers);
      if (action !== 'status') {
        clear();
        dialog.current?.close();
        setMessage(action === 'activate' ? '已切換主用引擎。' : action === 'save' ? (item?.activeForSite ? '主用密鑰已生效。' : '已加密儲存備用設定，主用平台未變更。') : '已移除後台密鑰。');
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
    setChoice(item.model);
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
    const locked = item.broken && item.id !== 'qwen';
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
                {{ 'coding-plan': 'Coding Plan 專線', 'token-plan': 'Token Plan 專線', standard: '標準相容端點', custom: '自訂端點' }[item.planMode]}
                {item.planRegion && (item.planRegion === 'cn' ? ' · 國內站' : ' · 國際站')}
              </span>
            )}
            支援阿里雲百煉 Coding Plan（sk-sp-…）與標準 DashScope（sk-…）。系統依密鑰前綴選擇端點，Coding Plan 預設使用國內站。可透過 DASHSCOPE_BASE_URL 切換至國際站或 Token Plan。
          </p>
        )}
        {item.id === 'qwen' && item.planMode === 'custom' && (
          <p className="leading-6">偵測到伺服器自訂 DASHSCOPE_BASE_URL，如使用百煉 Coding Plan 請核對端點位址。</p>
        )}
        <p className="break-all">測試模型 · {item.model}</p>
        {active && <p className="leading-6">{item.id === 'qwen'
          ? '主用引擎失效（逾時、401/403/429、5xx 或網路錯誤）時，若已設定 Google Gemini 備用密鑰，系統會自動切換至 Gemini。'
          : '本站目前直接使用 Google Gemini，失效時不會自動切回通義千問。'}</p>}
        {item.broken && <p role="alert">密鑰檔案無法解密，請檢查主密鑰與檔案權限。</p>}
        <div className="flex flex-wrap gap-2">
          {!active && item.source !== 'none' && (item.id === 'qwen' || item.id === 'gemini') && (
            <button className={btn} disabled={busy} onClick={() => {
              setSelected(item);
              void run('activate', item);
            }}>設為主用引擎</button>
          )}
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
      <p>可預先加密儲存密鑰並即時測試連線。Google Gemini 支援直接設為主用引擎，亦會在通義千問失效時自動作為備用。</p>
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
                  maxLength={selected?.id === 'qwen' ? 243 : 256}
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
                模型名稱{selected?.id === 'qwen' && '（僅供本次測試，不會變更 QWEN_MODEL）'}
                <span className="relative mt-2 block rounded-xl border border-[#b9afc7] bg-white text-base text-black focus-within:ring-2 focus-within:ring-[#514361]">
                  <span aria-hidden="true" className="flex min-h-11 items-center justify-between gap-2 px-3">
                    <span className="truncate">{choice || customLabel}</span>
                    <ChevronDown size={18} className="shrink-0" />
                  </span>
                  <select className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
                    disabled={busy} value={choice}
                    onChange={e => { setChoice(e.target.value); setMessage(''); setError(''); }}>
                    {models.map(model => <option key={model} value={model}>{model}</option>)}
                    <option value="">{customLabel}</option>
                  </select>
                </span>
              </label>
              {!choice && (
                <label className="block">
                  自訂模型名稱
                  <input ref={modelField} maxLength={120} disabled={busy} required={selected?.id !== 'qwen'}
                    placeholder={selected?.model} spellCheck={false}
                    onChange={() => { setMessage(''); setError(''); }}
                    className="mt-2 min-h-11 w-full rounded-xl border border-[#b9afc7] p-3 text-base bg-white text-black" />
                </label>
              )}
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
