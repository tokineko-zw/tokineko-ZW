import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, QrCode, Send, X } from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { SiteSettings } from '../lib/cmsTypes';
import type { Lang, UIStrings } from '../lib/i18n';
import { CatSealSquare, GoldCatIcon } from './BrandMarks';

interface Message {
  id: string;
  role: 'assistant' | 'user';
  text: string;
}

interface CatConciergeProps {
  open: boolean;
  onToggle: (next: boolean) => void;
  initialPrompt?: string;
  onClearInitialPrompt: () => void;
  chart: FullChartResult;
  settings?: SiteSettings | null;
  lang: Lang;
  t: UIStrings;
}

function isSafeImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  );
}

function getQuickPrompts(lang: Lang): string[] {
  if (lang === 'ja-JP') {
    return [
      '1対1の個別鑑定の予約方法は？',
      '出生時刻が分からない時は？',
      '華蓋・七殺などの星の意味は？',
    ];
  }
  if (lang === 'zh-CN') {
    return [
      '怎么预约一对一私人看盘？',
      '华盖、太极贵人、七杀是什么意思？',
      '不确定出生时辰怎么办？',
    ];
  }
  return [
    '怎麼預約一對一私人看盤？',
    '華蓋、太極貴人、七殺是什麼意思？',
    '不確定出生時辰怎麼辦？',
  ];
}

function buildHandoffReply(
  query: string,
  chart: FullChartResult,
  lang: Lang,
  lineHandle: string,
  wechatHandle: string
): string {
  const q = query.toLowerCase();
  const dm = chart.bazi.dayMaster;

  if (lang === 'ja-JP') {
    if (q.includes('華蓋') || q.includes('太極') || q.includes('七殺') || q.includes('星')) {
      return `「華蓋」は美意識と静かな独りの時間を大切にする星、「太極貴人」は物事の本質を見つめる探究心、「七殺」は迷いを断ち切る推進力を表す伝統的な象徴です。詳しい読み解きは、下の LINE（${lineHandle}）または WeChat（${wechatHandle}）よりお気軽にご相談ください。`;
    }
    if (q.includes('時') || q.includes('分から')) {
      return `出生時刻が曖昧な場合は、まずお昼の12時で無料排盤をお試しください。過去の節目から時刻を絞る定盤のご相談は、下の LINE（${lineHandle}）または WeChat（${wechatHandle}）にて個別に承っております。`;
    }
    return `ご連絡ありがとうございます。現在は少人数制で一件ずつ丁寧にお返事しております。お急ぎでない範囲で生年月日・ご相談テーマを下の LINE（${lineHandle}）または WeChat（${wechatHandle}）へお送りください。`;
  }

  const isCN = lang === 'zh-CN';
  if (q.includes('华盖') || q.includes('華蓋') || q.includes('太极') || q.includes('太極') || q.includes('七杀') || q.includes('七殺')) {
    return isCN
      ? `盘里常见却容易被字面误解的符号其实都很温和：「华盖」代表审美敏锐与独处充电的天赋；「太极贵人」代表喜欢追问事物本质的悟性；「七杀」则是果断扛事的内在推进力。可以在「观象专栏」看完整科普，或直接加微信（${wechatHandle}）/ LINE（${lineHandle}）发盘给我聊一聊。`
      : `盤裡常見卻容易被字面誤解的符號其實都很溫和：「華蓋」代表審美敏銳與獨處充電的天賦；「太極貴人」代表喜歡追問事物本質的悟性；「七殺」則是果斷扛事的內在推進力。可以在「觀象專欄」看完整科普，或直接加 LINE（${lineHandle}）/ 微信（${wechatHandle}）發盤給我聊一聊。`;
  }
  if (q.includes('时辰') || q.includes('時辰') || q.includes('不知道') || q.includes('不确定') || q.includes('不確定')) {
    return isCN
      ? `拿不准出生时辰的话，先按中午 12 点免费排盘看年月日三柱即可。如需结合过往重要年份协助反推定盘，直接复制下方微信号（${wechatHandle}）或 LINE（${lineHandle}）私信我，看到就会回复。`
      : `拿不準出生時辰的話，先按中午 12 點免費排盤看年月日三柱即可。如需結合過往重要年份協助反推定盤，直接複製下方 LINE（${lineHandle}）或微信號（${wechatHandle}）私訊我，看到就會回覆。`;
  }
  if (q.includes('预约') || q.includes('預約') || q.includes('私人') || q.includes('怎么约') || q.includes('怎麼約') || q.includes('价格') || q.includes('價格') || q.includes('详批') || q.includes('詳批')) {
    return isCN
      ? `目前采取佛系私人接单制，不走模板群发，每一份都会静下心亲自细看。想预约一对一详批或合盘，直接点下方复制微信（${wechatHandle}）或 LINE（${lineHandle}），备注「看盘」即可，空闲时会第一时间回复你。`
      : `目前採取佛系私人接單制，不走模板群發，每一份都會靜下心親自細看。想預約一對一詳批或合盤，直接點下方複製 LINE（${lineHandle}）或微信（${wechatHandle}），備註「看盤」即可，空閒時會第一時間回覆你。`;
  }
  return isCN
    ? `收到你的留言啦（当前命盘日主为「${dm}」）。站内窗口仅作小助手转达，若想针对你的实际情况细聊，建议直接复制下方微信（${wechatHandle}）或 LINE（${lineHandle}）加我好友，发出生年月日时与想问的方向，看到便会亲自回复。`
    : `收到你的留言囉（目前命盤日主為「${dm}」）。站內視窗僅作小助手轉達，若想針對你的實際情況細聊，建議直接複製下方 LINE（${lineHandle}）或微信（${wechatHandle}）加我好友，傳送出生年月日時與想問的方向，看到便會親自回覆。`;
}

export function CatConcierge({
  open,
  onToggle,
  initialPrompt,
  onClearInitialPrompt,
  chart,
  settings,
  lang,
  t,
}: CatConciergeProps) {
  const lineHandle = settings?.lineHandle || t.contactQr.lineInfo.handle;
  const wechatHandle = settings?.wechatHandle || t.contactQr.wechatInfo.handle;
  const welcomeText =
    lang === 'zh-TW' && settings?.conciergeWelcome?.trim()
      ? settings.conciergeWelcome.trim()
      : lang === 'zh-CN'
        ? `你好，欢迎来到时猫观象。站内排盘均可免费使用；目前偏向一对一私人接单，若想细看命盘、反推时辰，或想了解「华盖、太极贵人、七杀」等星曜，欢迎直接加微信（${wechatHandle}）或 LINE（${lineHandle}）留言。`
        : lang === 'ja-JP'
          ? `こんにちは。時猫観象の受付窓口です。無料排盤のほか、1対1の個別鑑定や出生時刻のご相談は、下の LINE（${lineHandle}）または WeChat（${wechatHandle}）よりお気軽にご連絡ください。`
          : t.concierge.welcome;

  const [messages, setMessages] = useState<Message[]>([
    { id: 'welcome', role: 'assistant', text: welcomeText },
  ]);
  const [draft, setDraft] = useState('');
  const [contactTab, setContactTab] = useState<'line' | 'wechat'>(lang === 'zh-CN' ? 'wechat' : 'line');
  const [showQr, setShowQr] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([{ id: `welcome-${lang}`, role: 'assistant', text: welcomeText }]);
    setContactTab(lang === 'zh-CN' ? 'wechat' : 'line');
  }, [lang, welcomeText]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, showQr]);

  const sendText = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const reply = buildHandoffReply(clean, chart, lang, lineHandle, wechatHandle);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: clean },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply },
    ]);
    setDraft('');
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggle(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onToggle]);

  useEffect(() => {
    if (open && initialPrompt) {
      sendText(initialPrompt);
      onClearInitialPrompt();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  const activeHandle = contactTab === 'line' ? lineHandle : wechatHandle;
  const activeQrUrl =
    contactTab === 'line'
      ? settings?.lineQrUrl || '/assets/qr-line-song.png'
      : settings?.wechatQrUrl || '/assets/qr-wechat-song.png';
  const hasValidQr = isSafeImageUrl(activeQrUrl) && !imgFailed[activeQrUrl || ''];

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
    setCopiedId(value);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const quickPrompts = getQuickPrompts(lang);
  const badgeLabel = lang === 'ja-JP' ? '受付' : lang === 'zh-CN' ? '约盘' : '約盤';
  const drawerTitle =
    lang === 'ja-JP' ? '時猫 · 個別相談受付' : lang === 'zh-CN' ? '时猫小助手 · 私聊转达' : '時猫小助手 · 私聊轉達';
  const drawerSubtitle =
    lang === 'ja-JP' ? 'LINE / WeChat へご案内します' : lang === 'zh-CN' ? '私人接单 · 微信 / LINE 一键对接' : '私人接單 · LINE / 微信一鍵對接';

  return (
    <div className="no-print">
      {/* Floating Song Cinnabar Red Cat Concierge Button */}
      {!open && (
        <button
          type="button"
          onClick={() => onToggle(true)}
          aria-label={drawerTitle}
          className="fixed right-4 bottom-20 md:bottom-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-[#C46353] via-[#B25749] to-[#944135] text-[#FCFBF8] border border-[#FCFBF8]/80 shadow-[0_10px_26px_-6px_rgba(178,87,73,0.48)] hover:from-[#BD5A4A] hover:to-[#883A2F] hover:scale-105 active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5"
        >
          <GoldCatIcon className="w-6 h-6 text-[#FCFBF8]" />
          <span className="text-[9px] font-medium leading-none tracking-tight text-[#FCFBF8]">
            {badgeLabel}
          </span>
        </button>
      )}

      {/* Slide-up / Floating Song Cinnabar Private-Order Handoff Drawer */}
      {open && (
        <div className="fixed inset-x-3 bottom-20 md:inset-x-auto md:right-6 md:bottom-6 md:w-[380px] z-50 bg-[#FCFBF8] border border-[#D8CFC3] rounded-2xl shadow-xl flex flex-col overflow-hidden max-h-[78vh]">
          {/* Drawer Header */}
          <div className="px-4 py-3.5 bg-[#F6F3EC] border-b border-[#E5DFD5] flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#C46353] to-[#984437] flex items-center justify-center shrink-0 shadow-xs">
                <GoldCatIcon className="w-5 h-5 text-[#FCFBF8]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-serif font-semibold text-[#1E1D1B] truncate">
                  {drawerTitle}
                </div>
                <div className="text-[11px] text-[#6A655D] truncate">{drawerSubtitle}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#6A655D] hover:bg-[#EDE8DF] hover:text-[#1E1D1B] transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs sm:text-[13px]">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#B25749] text-[#FCFBF8]'
                      : 'bg-[#F6F3EC] text-[#1E1D1B] border border-[#E5DFD5]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          {/* Direct LINE / WeChat Private-Order Handoff Card */}
          <div className="mx-3.5 mb-2.5 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex p-0.5 rounded-lg bg-[#EAE4D9] text-[11px]">
                <button
                  type="button"
                  onClick={() => setContactTab('line')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    contactTab === 'line'
                      ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-xs'
                      : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  LINE
                </button>
                <button
                  type="button"
                  onClick={() => setContactTab('wechat')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    contactTab === 'wechat'
                      ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-xs'
                      : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  {lang === 'zh-CN' ? '微信' : lang === 'ja-JP' ? 'WeChat' : '微信'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowQr((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] text-[#B25749] hover:underline"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>
                  {showQr
                    ? lang === 'ja-JP'
                      ? 'QRを閉じる'
                      : lang === 'zh-CN'
                        ? '收起二维码'
                        : '收起二維碼'
                    : lang === 'ja-JP'
                      ? 'QR表示'
                      : lang === 'zh-CN'
                        ? '展开扫码'
                        : '展開掃碼'}
                </span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 bg-[#FCFBF8] border border-[#E5DFD5] rounded-lg px-2.5 py-2">
              <div className="min-w-0">
                <div className="text-[10px] text-[#8C847A]">
                  {contactTab === 'line'
                    ? 'LINE ID'
                    : lang === 'ja-JP'
                      ? 'WeChat ID'
                      : lang === 'zh-CN'
                        ? '微信号'
                        : '微信號'}
                </div>
                <div className="text-xs font-mono font-medium text-[#1E1D1B] truncate">
                  {activeHandle}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(activeHandle)}
                className="shrink-0 h-8 px-2.5 rounded-md bg-[#B25749] text-[#FCFBF8] hover:bg-[#9B483B] text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
              >
                {copiedId === activeHandle ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>{t.contactQr.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>{lang === 'ja-JP' ? 'コピー' : lang === 'zh-CN' ? '复制添加' : '複製添加'}</span>
                  </>
                )}
              </button>
            </div>

            {showQr && (
              <div className="flex flex-col items-center pt-1 pb-0.5 space-y-1.5">
                {hasValidQr && activeQrUrl ? (
                  <div className="w-36 h-36 rounded-xl overflow-hidden shadow-xs">
                    <img
                      src={activeQrUrl}
                      alt={`${contactTab === 'line' ? 'LINE' : 'WeChat'} QR`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed((prev) => ({ ...prev, [activeQrUrl]: true }))}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-32 h-32 rounded-lg bg-[#FCFBF8] border border-dashed border-[#CFC7BA] flex flex-col items-center justify-center p-2 text-center gap-1.5">
                    <CatSealSquare className="w-6 h-6" />
                    <span className="text-[10px] text-[#6A655D] leading-snug">
                      {lang === 'ja-JP'
                        ? 'IDをコピーしてご追加ください'
                        : lang === 'zh-CN'
                          ? '请复制上方微信号添加，或在后台上传二维码'
                          : '請複製上方帳號添加，或於後台上傳真實二維碼'}
                    </span>
                  </div>
                )}
                {settings?.hoursNote && (
                  <div className="text-[10px] text-[#8C847A] text-center leading-snug">
                    {settings.hoursNote}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Prompt Suggestions */}
          <div className="px-3.5 pb-2 flex gap-1.5 overflow-x-auto">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => sendText(qp)}
                className="shrink-0 px-2.5 py-1.5 rounded-lg border border-[#DFD9CE] bg-[#FCFBF8] text-[11px] text-[#4A463F] hover:border-[#B25749] hover:text-[#B25749] transition-colors whitespace-nowrap"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input Row */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendText(draft);
            }}
            className="p-3 border-t border-[#EDE8DF] flex items-center gap-2 bg-[#FCFBF8]"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                lang === 'ja-JP'
                  ? 'ご質問を入力してください…'
                  : lang === 'zh-CN'
                    ? '想问问怎么约盘，或某个星曜的含义…'
                    : '想問問怎麼約盤，或某個星曜的含義…'
              }
              className="flex-1 h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs sm:text-sm text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#B25749]"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="h-10 px-3.5 rounded-lg bg-[#B25749] text-[#FCFBF8] hover:bg-[#9B483B] disabled:opacity-50 transition-colors flex items-center justify-center shrink-0"
              aria-label={t.concierge.send}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
