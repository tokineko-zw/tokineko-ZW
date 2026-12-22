import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, QrCode, Send, X } from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { SiteSettings } from '../lib/cmsTypes';
import type { Lang, UIStrings } from '../lib/i18n';
import { CatSealSquare, GoldCatIcon } from './BrandMarks';
import { useQrCodeSrc } from '../lib/qrGenerator';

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

  const lineLabel = lineHandle ? `LINE（${lineHandle}）` : 'LINE';
  const wechatLabelCn = wechatHandle ? `微信（${wechatHandle}）` : '微信';
  const wechatLabelJp = wechatHandle ? `WeChat（${wechatHandle}）` : 'WeChat';

  if (lang === 'ja-JP') {
    if (q.includes('華蓋') || q.includes('太極') || q.includes('七殺') || q.includes('星')) {
      return `「華蓋」は美意識と静かな独りの時間を大切にする星、「太極貴人」は物事の本質を見つめる探究心、「七殺」は迷いを断ち切る推進力を表す伝統的な象徴です。詳しい読み解きは、下の ${lineLabel} または ${wechatLabelJp} よりお気軽にご相談ください。`;
    }
    if (q.includes('時') || q.includes('分から')) {
      return `出生時刻が曖昧な場合は、まずお昼の12時で無料排盤をお試しください。過去の節目から時刻を絞る定盤のご相談は、下の ${lineLabel} または ${wechatLabelJp} にて個別に承っております。`;
    }
    return `ご連絡ありがとうございます。現在は少人数制で一件ずつ丁寧にお返事しております。お急ぎでない範囲で生年月日・ご相談テーマを下の ${lineLabel} または ${wechatLabelJp} へお送りください。`;
  }

  const isCN = lang === 'zh-CN';
  if (q.includes('华盖') || q.includes('華蓋') || q.includes('太极') || q.includes('太極') || q.includes('七杀') || q.includes('七殺')) {
    return isCN
      ? `盘里常见却容易被字面误解的符号其实都很温和：「华盖」代表审美敏锐与独处充电的天赋；「太极贵人」代表喜欢追问事物本质的悟性；「七杀」则是果断扛事的内在推进力。可以在「观象专栏」看完整科普，或直接加${wechatLabelCn} / ${lineLabel}发盘给我聊一聊。`
      : `盤裡常見卻容易被字面誤解的符號其實都很溫和：「華蓋」代表審美敏銳與獨處充電的天賦；「太極貴人」代表喜歡追問事物本質的悟性；「七殺」則是果斷扛事的內在推進力。可以在「觀象專欄」看完整科普，或直接加 ${lineLabel} / ${wechatLabelCn}發盤給我聊一聊。`;
  }
  if (q.includes('时辰') || q.includes('時辰') || q.includes('不知道') || q.includes('不确定') || q.includes('不確定')) {
    return isCN
      ? `拿不准出生时辰的话，先按中午 12 点免费排盘看年月日三柱即可。如需结合过往重要年份协助反推定盘，直接扫码添加下方${wechatLabelCn}或 ${lineLabel} 私信我，看到就会回复。`
      : `拿不準出生時辰的話，先按中午 12 點免費排盤看年月日三柱即可。如需結合過往重要年份協助反推定盤，直接掃碼添加下方 ${lineLabel} 或${wechatLabelCn}私訊我，看到就會回覆。`;
  }
  if (q.includes('预约') || q.includes('預約') || q.includes('私人') || q.includes('怎么约') || q.includes('怎麼約') || q.includes('价格') || q.includes('價格') || q.includes('详批') || q.includes('詳批')) {
    return isCN
      ? `目前采取佛系私人接单制，不走模板群发，每一份都会静下心亲自细看。想预约一对一详批或合盘，直接添加下方${wechatLabelCn}或 ${lineLabel}，备注「看盘」即可，空闲时会第一时间回复你。`
      : `目前採取佛系私人接單制，不走模板群發，每一份都會靜下心親自細看。想預約一對一詳批或合盤，直接添加下方 ${lineLabel} 或${wechatLabelCn}，備註「看盤」即可，空閒時會第一時間回覆你。`;
  }
  return isCN
    ? `收到你的留言啦（当前命盘日主为「${dm}」）。站内窗口仅作小助手转达，若想针对你的实际情况细聊，建议直接添加下方${wechatLabelCn}或 ${lineLabel} 加我好友，发出生年月日时与想问的方向，看到便会亲自回复。`
    : `收到你的留言囉（目前命盤日主為「${dm}」）。站內視窗僅作小助手轉達，若想針對你的實際情況細聊，建議直接添加下方 ${lineLabel} 或${wechatLabelCn}加我好友，傳送出生年月日時與想問的方向，看到便會親自回覆。`;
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
  const lineHandle = (settings?.lineHandle || t.contactQr.lineInfo.handle || '').trim();
  const wechatHandle = (settings?.wechatHandle || t.contactQr.wechatInfo.handle || '').trim();
  const lineLabel = lineHandle ? `LINE（${lineHandle}）` : 'LINE';
  const wechatLabelCn = wechatHandle ? `微信（${wechatHandle}）` : '微信';
  const wechatLabelJp = wechatHandle ? `WeChat（${wechatHandle}）` : 'WeChat';
  const welcomeText =
    lang === 'zh-TW' && settings?.conciergeWelcome?.trim()
      ? settings.conciergeWelcome.trim()
      : lang === 'zh-CN'
        ? `你好，欢迎来到时猫观象。站内排盘均可免费使用；目前偏向一对一私人接单，若想细看命盘、反推时辰，或想了解「华盖、太极贵人、七杀」等星曜，欢迎直接加${wechatLabelCn}或 ${lineLabel} 留言。`
        : lang === 'ja-JP'
          ? `こんにちは。時猫観象の受付窓口です。無料排盤のほか、1対1の個別鑑定や出生時刻のご相談は、下の ${lineLabel} または ${wechatLabelJp} よりお気軽にご連絡ください。`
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
  const rawQrConfig =
    contactTab === 'line'
      ? settings?.lineQrUrl || '/assets/qr-line-song.png'
      : settings?.wechatQrUrl || '/assets/qr-wechat-song.png';
  const fallbackQr =
    contactTab === 'line' ? '/assets/qr-line-song.png' : '/assets/qr-wechat-song.png';
  const { imgSrc: activeQrUrl, directLinkUrl } = useQrCodeSrc(rawQrConfig, fallbackQr, '#1A0F33');
  const hasValidQr =
    Boolean(activeQrUrl) &&
    (activeQrUrl!.startsWith('data:image/') || isSafeImageUrl(activeQrUrl || undefined)) &&
    !imgFailed[activeQrUrl || ''];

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
  const badgeLabel = lang === 'ja-JP' ? '鑑定予約' : lang === 'zh-CN' ? '预约咨询' : '預約諮詢';
  const drawerTitle =
    lang === 'ja-JP' ? '時猫 · 個別鑑定予約' : lang === 'zh-CN' ? '时猫 · 预约命理咨询' : '時猫 · 預約命理諮詢';
  const drawerSubtitle =
    lang === 'ja-JP' ? 'LINE / WeChat へご案内します' : lang === 'zh-CN' ? '私人接单 · 微信 / LINE 一键对接' : '私人接單 · LINE / 微信一鍵對接';

  return (
    <div className="no-print">
      {/* Floating Ziwei Royal Deep Purple Cat Concierge Button with Flowing Gold Rim */}
      {!open && (
        <button
          type="button"
          onClick={() => onToggle(true)}
          aria-label={drawerTitle}
          className="fixed right-2 sm:right-4 bottom-20 lg:bottom-6 z-40 h-11 sm:h-12 px-3 sm:px-4 rounded-full bg-gradient-to-b from-[#3B1973] to-[#240E4B] hover:from-[#4B2391] hover:to-[#301362] text-[#FAF7F2] border border-[#E5C17B]/75 shadow-[0_14px_34px_-8px_rgba(8,3,20,0.82),0_0_20px_-4px_rgba(240,185,75,0.38)] hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#F0B94B] border-2 border-[#160A33] shadow-xs"
          />
          <GoldCatIcon className="w-5 h-5 text-[#F5C96B] shrink-0" />
          <span className="sr-only sm:not-sr-only text-xs font-semibold leading-none tracking-wide text-[#FAF7F2]">
            {badgeLabel}
          </span>
        </button>
      )}

      {/* Slide-up / Floating Private-Order Handoff Drawer */}
      {open && (
        <div className="fixed inset-x-3 bottom-20 md:inset-x-auto md:right-6 lg:bottom-6 md:w-[380px] z-50 bg-[#FAF6EE] border-[1.5px] border-[#D9B468] rounded-2xl shadow-[0_24px_60px_-18px_rgba(8,3,20,0.86)] flex flex-col overflow-hidden max-h-[78vh]">
          {/* Drawer Header — Ziwei Royal Deep Purple Bar */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-[#240E4B] via-[#341668] to-[#240E4B] text-[#FAF7F2] border-b border-[#E5C17B]/35 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#F0B94B] flex items-center justify-center shrink-0 shadow-xs">
                <GoldCatIcon className="w-5 h-5 text-[#140828]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-serif font-semibold text-[#FAF7F2] truncate">
                  {drawerTitle}
                </div>
                <div className="text-[11px] text-[#DDD4F6] truncate">{drawerSubtitle}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#DDD4F6] hover:bg-[#3B1973] hover:text-[#F5C96B] transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs sm:text-[13px] bg-[#FAF6EE]">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#3B1973] text-[#FAF7F2]'
                      : 'bg-white text-[#1A0F33] border border-[#DFD4BE]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          {/* Direct LINE / WeChat Private-Order Handoff Card */}
          <div className="mx-3.5 mb-2.5 rounded-xl bg-[#F1ECE1] border border-[#DFD4BE] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex p-0.5 rounded-lg bg-white border border-[#DFD4BE] text-[11px]">
                <button
                  type="button"
                  onClick={() => setContactTab('line')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    contactTab === 'line'
                      ? 'bg-[#3B1973] text-[#FAF7F2] shadow-xs'
                      : 'text-[#4A3E66] hover:text-[#1A0F33]'
                  }`}
                >
                  LINE
                </button>
                <button
                  type="button"
                  onClick={() => setContactTab('wechat')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    contactTab === 'wechat'
                      ? 'bg-[#3B1973] text-[#FAF7F2] shadow-xs'
                      : 'text-[#4A3E66] hover:text-[#1A0F33]'
                  }`}
                >
                  {lang === 'zh-CN' ? '微信' : lang === 'ja-JP' ? 'WeChat' : '微信'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowQr((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3B1973] hover:text-[#D9483B] hover:underline cursor-pointer"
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

            {activeHandle && (
              <div className="flex items-center justify-between gap-2 bg-white border border-[#DFD4BE] rounded-lg px-2.5 py-2">
                <div className="min-w-0">
                  <div className="text-[10px] text-[#635682]">
                    {contactTab === 'line'
                      ? 'LINE ID'
                      : lang === 'ja-JP'
                        ? 'WeChat ID'
                        : lang === 'zh-CN'
                          ? '微信号'
                          : '微信號'}
                  </div>
                  <div className="text-xs font-mono font-medium text-[#1A0F33] truncate">
                    {activeHandle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(activeHandle)}
                  className="btn-imperial-gold shrink-0 h-8 px-2.5 rounded-md text-[11px] inline-flex items-center gap-1 transition-all cursor-pointer"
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
            )}

            {(showQr || !activeHandle) && (
              <div className="flex flex-col items-center pt-1 pb-0.5 space-y-1.5">
                {hasValidQr && activeQrUrl ? (
                  <>
                    <div className="keep-light-media w-36 h-36 rounded-xl p-1.5 bg-white overflow-hidden border border-[#D9B468] shadow-xs">
                      <img
                        src={activeQrUrl}
                        alt={`${contactTab === 'line' ? 'LINE' : 'WeChat'} QR`}
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed((prev) => ({ ...prev, [activeQrUrl]: true }))}
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </div>
                    {directLinkUrl && (
                      <a
                        href={directLinkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-medium text-[#3B1973] hover:text-[#D9483B] hover:underline"
                      >
                        {lang === 'ja-JP'
                          ? '直接リンクを開く →'
                          : lang === 'zh-CN'
                            ? '点击直接打开加好友 →'
                            : '點擊直接開啟加好友 →'}
                      </a>
                    )}
                  </>
                ) : (
                  <div className="w-32 h-32 rounded-lg bg-white border border-dashed border-[#D9B468] flex flex-col items-center justify-center p-2 text-center gap-1.5">
                    <CatSealSquare className="w-6 h-6" />
                    <span className="text-[10px] text-[#4A3E66] leading-snug">
                      {lang === 'ja-JP'
                        ? 'IDをコピーしてご追加ください'
                        : lang === 'zh-CN'
                          ? '请复制上方微信号添加，或在后台上传二维码'
                          : '請複製上方帳號添加，或於後台上傳真實二維碼'}
                    </span>
                  </div>
                )}
                {settings?.hoursNote && (
                  <div className="text-[10px] text-[#635682] text-center leading-snug">
                    {settings.hoursNote}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Prompt Suggestions */}
          <div className="px-3.5 pb-2 flex gap-1.5 overflow-x-auto bg-[#FAF6EE]">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => sendText(qp)}
                className="shrink-0 px-2.5 py-1.5 rounded-lg border border-[#DFD4BE] bg-white text-[11px] text-[#4A3E66] hover:border-[#3B1973] hover:text-[#3B1973] transition-colors whitespace-nowrap cursor-pointer"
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
            className="p-3 border-t border-[#E3D8C2] flex items-center gap-2 bg-[#F1ECE1]"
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
              className="flex-1 h-10 px-3 rounded-lg bg-white border border-[#DFD4BE] text-xs sm:text-sm text-[#1A0F33] placeholder:text-[#635682] focus:outline-none focus:border-[#3B1973]"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="h-10 px-3.5 rounded-lg bg-[#3B1973] text-[#FAF7F2] hover:bg-[#4B2391] disabled:opacity-45 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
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
