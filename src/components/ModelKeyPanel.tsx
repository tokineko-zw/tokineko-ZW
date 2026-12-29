import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, X } from 'lucide-react';

type Status = { source: 'none' | 'environment' | 'admin'; model: string; visionModel: string; broken: boolean };
const errors: Record<string, string> = {
  INVALID_KEY: '請填寫完整的通義千問 API Key，以 sk- 開頭。',
  LIMIT: '請稍等幾秒再測試。',
  ENDPOINT: '目前伺服器使用自訂端點，請由站長檢查服務位址。',
  STORAGE: '無法寫入密鑰，請檢查伺服器加密設定與資料夾權限。',
  CONNECTION: '連線失敗，請核對密鑰、服務地區、模型權限與餘額。',
};
export default function ModelKeyPanel({ token }: { token: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(false);
  const [remove, setRemove] = useState(false);
  const url = '/api/admin/model-key';
  const auth = { Authorization: 'Bearer ' + token };
  function clear() {
    if (field.current) field.current.value = '';
    setError('');
    setMessage('');
  }
  async function run(action: 'status' | 'save' | 'test' | 'remove') {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const key = field.current?.value.trim() || '';
      if (opened && action === 'test' && !key) throw Error(errors.INVALID_KEY);
      const response = await fetch(
        url,
        action === 'status'
          ? { headers: auth, cache: 'no-store' }
          : {
              method: 'POST',
              headers: { ...auth, 'Content-Type': 'application/json' },
              body: JSON.stringify({ action, key: action === 'remove' ? undefined : key }),
            },
      );
      if (response.status === 401) throw Error('登入已逾時，請重新登入。');
      const json = await response.json();
      if (!response.ok) throw Error(errors[json.error] || '操作失敗，請稍後再試。');
      if (action === 'test') {
        setMessage(key ? '新密鑰測試成功，請點選儲存才會生效。' : '目前的文字模型連線正常。');
        return;
      }
      setState(json);
      if (action !== 'status') {
        clear();
        dialog.current?.close();
        setMessage(action === 'save' ? '已儲存並立即生效。' : '已移除後台密鑰。');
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
  function open(removing: boolean) {
    clear();
    setOpened(true);
    setRemove(removing);
    dialog.current?.showModal();
  }
  const feedback = (
    <div role="status" className={error ? 'text-[#943a30]' : 'text-[#226444]'}>
      {error || message}
    </div>
  );
  const btn =
    'inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-xl border border-[#ded6c6] disabled:opacity-50 cursor-pointer';
  const primary = btn + ' bg-[#392951] text-white';
  return (
    <section className="max-w-2xl space-y-5 text-[#302939] text-sm">
      <h1 className="font-serif text-2xl font-semibold">AI 模型密鑰</h1>
      <div className="space-y-5 rounded-2xl border border-[#ded6cb] bg-[#fffdf8] p-5 sm:p-7">
        <div className="flex flex-wrap justify-between gap-2 items-center">
          <strong className="inline-flex gap-2 items-center text-lg">
            <KeyRound size={19} />
            通義千問 · DashScope
          </strong>
          <span className="rounded-full bg-[#eee9f4] px-3 py-1">
            {state
              ? { admin: '使用後台密鑰', environment: '使用環境變數', none: '尚未設定' }[state.source]
              : '讀取設定'}
          </span>
        </div>
        {state?.broken && <p role="alert">已儲存的密鑰無法解密。請檢查主密鑰或重新設定。</p>}
        {state && (
          <>
            <p className="leading-7">
              六爻與文字服務 · {state.model}
              <br />
              戶型風水 · {state.visionModel}
            </p>
            <p className="leading-6">
              手相、戶型風水、六爻與後台內容生成共用此密鑰。更換後立即生效，原有環境變數會保留。
            </p>
            <div className="flex flex-wrap gap-2">
              <button className={primary} disabled={busy} onClick={() => open(false)}>
                {state.source === 'none' ? '新增密鑰' : '更換密鑰'}
              </button>
              {state.source !== 'none' && (
                <button className={btn} disabled={busy} onClick={() => void run('test')}>
                  {busy ? '測試中…' : '測試連線'}
                </button>
              )}
              {(state.source === 'admin' || state.broken) && (
                <button className={btn} disabled={busy} onClick={() => open(true)}>
                  移除後台密鑰
                </button>
              )}
            </div>
          </>
        )}
        {!state && !busy && (
          <button className={btn} onClick={() => void run('status')}>
            重新載入
          </button>
        )}
        <p className="text-xs leading-5">測試會送出一次簡短文字請求，可能產生少量費用。圖片辨識權限需另行驗證。</p>
        {!opened && feedback}
      </div>
      <dialog
        ref={dialog}
        onClose={() => setOpened(false)}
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
            <h2 id="model-heading" className="text-xl font-serif font-semibold">
              {remove ? '移除後台密鑰？' : '設定通義千問密鑰'}
            </h2>
            <button
              type="button"
              disabled={busy}
              aria-label="關閉"
              className="p-2"
              onClick={() => {
                clear();
                dialog.current?.close();
              }}
            >
              <X size={20} />
            </button>
          </div>
          {remove ? (
            <p>將恢復使用環境變數。若伺服器未設定備用密鑰，AI 服務會暫停。</p>
          ) : (
            <>
              <label className="block">
                API Key
                <input
                  ref={field}
                  type="password"
                  autoComplete="new-password"
                  required
                  maxLength={243}
                  disabled={busy}
                  placeholder="sk-…"
                  spellCheck={false}
                  onChange={() => {
                    setError('');
                    setMessage('');
                  }}
                  className="mt-2 w-full rounded-xl border border-[#b9afc7] p-3 text-base bg-white text-black"
                />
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
