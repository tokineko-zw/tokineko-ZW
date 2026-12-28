import { policyUrl } from './PolicyLinks';
import { LineServiceNote } from './LineServiceNote';
import { resolveLineContact } from '../lib/lineOfficial';
import React, { useEffect, useState } from 'react';
import { X, Check, Copy, CalendarCheck2, Sparkles, ArrowRight } from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import type {
  BookingContactChannel,
  BookingServiceType,
  SiteSettings,
} from '../lib/cmsTypes';
import { getStoredRef } from '../lib/memberClient';
import { useQrCodeSrc } from '../lib/qrGenerator';

interface BookingConsultModalProps {
  open: boolean;
  preview?: boolean;
  onClose: () => void;
  chart?: FullChartResult | null;
  defaultService?: BookingServiceType;
  initialQuestion?: string;
  lang: Lang;
  settings?: SiteSettings | null;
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

export function BookingConsultModal({
  open,
  preview,
  onClose,
  chart,
  defaultService = 'master_report',
  initialQuestion,
  lang,
  settings,
}: BookingConsultModalProps) {
  const defaultChannel: BookingContactChannel = lang === 'zh-CN' ? 'wechat' : 'line';

  const [serviceType, setServiceType] = useState<BookingServiceType>(defaultService);
  const [contactChannel, setContactChannel] = useState<BookingContactChannel>(defaultChannel);
  const [contactValue, setContactValue] = useState('');
  const [name, setName] = useState('');
  const [question, setQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setServiceType(defaultService);
      setContactChannel(lang === 'zh-CN' ? 'wechat' : 'line');
      setName(chart?.input.name?.trim() || '');
      setQuestion(initialQuestion?.trim() || '');
      setErrorMsg('');
      setSubmittedRef(null);
    }
  }, [open, defaultService, initialQuestion, lang, chart?.input.name]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const lineContact = resolveLineContact(settings);
  const preferLineQr = contactChannel === 'line' || (contactChannel === 'email' && lang !== 'zh-CN');
  const rawQrConfig = preferLineQr
    ? lineContact.lineQrUrl
    : settings?.wechatQrUrl || '/assets/qr-wechat-song.png';
  const fallbackQr = preferLineQr ? undefined : '/assets/qr-wechat-song.png';
  const { imgSrc: activeQrUrl, directLinkUrl } = useQrCodeSrc(open && submittedRef ? rawQrConfig : undefined, fallbackQr, '#1A0F33');
  const activeHandle = (
    preferLineQr ? lineContact.lineHandle : settings?.wechatHandle || ''
  ).trim();

  if (!open) return null;

  const masterPrice =
    lang === 'ja-JP'
      ? settings?.priceMasterJp?.trim() || '¥4,280'
      : lang === 'zh-CN'
        ? settings?.priceMasterCn?.trim() || '¥199'
        : settings?.priceMasterTw?.trim() || 'NT$ 890';

  const compatPrice =
    lang === 'ja-JP'
      ? settings?.priceCompatJp?.trim() || '¥1,980'
      : lang === 'zh-CN'
        ? settings?.priceCompatCn?.trim() || '¥89'
        : settings?.priceCompatTw?.trim() || 'NT$ 390';

  const curYear = new Date().getFullYear();
  const curYearRange = `${curYear}–${curYear + 2}`;

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: 'TOKINEKO · 命盤付き個別予約',
          title: '一対一・個別鑑定のご予約',
          subtitle: '現在の命盤データを自動で添付します。生年月日を再入力する必要はありません。',
          attachedLabel: '本命盤を自動添付済み',
          noChartHint: '現在表示中の命盤がないため、ご予約後に生辰を確認いたします。',
          serviceLabel: 'ご希望の鑑定メニュー',
          services: [
            { id: 'master_report' as const, title: `${curYearRange} 三年大師詳批`, sub: `流年四化・仕事財運（${masterPrice}）` },
            { id: 'rectify_hour' as const, title: '出生時刻の反推定盤', sub: '時刻が曖昧な方の過去照合定盤' },
            { id: 'annual_consult' as const, title: '一対一 仕事・恋愛相談', sub: '転職・起業・ご縁の節目相談' },
            { id: 'compat_deep' as const, title: '双人合盤 深度鑑定', sub: `相性・五行補完・距離感（${compatPrice}）` },
          ],
          channelLabel: 'ご希望の連絡方法',
          channels: [
            { id: 'line' as const, label: 'LINE' },
            { id: 'wechat' as const, label: 'WeChat' },
            { id: 'email' as const, label: 'Email' },
          ],
          contactPlaceholder:
            contactChannel === 'email'
              ? 'example@domain.com'
              : contactChannel === 'wechat'
                ? 'WeChat ID を入力'
                : 'LINE ID または表示名を入力',
          nameLabel: 'お呼び名（ニックネーム可）',
          namePlaceholder: '例：林さん',
          questionLabel: 'いま一番気になっていること（任意）',
          questionPlaceholder: '例：今年の転職タイミング、またはご縁の巡りについて相談したいです…',
          quickPrompts: [
            '今年の転職・昇進の好機はいつ頃ですか？',
            '恋愛・結婚のご縁が動きやすい時期を知りたい',
            '出生時刻がはっきりせず、反推定盤をお願いしたい',
          ],
          submitBtn: '命盤を添えて予約を送信',
          submittingBtn: '送信中…',
          privacyNote: '個別相談の予約です。連絡先と相談内容は通知サービス経由で担当者に届く場合があります。',
          doneTitle: 'ご予約を受け付けました',
          doneDesc: 'あなたの命盤データとご相談内容を記録しました。下の予約番号を添えて直接ご追加いただくと、より早くご案内できます。',
          refLabel: '予約番号',
          copy: 'コピー',
          copied: 'コピー済み',
          addDirectly: '今すぐスキャンして予約番号を送る',
          closeBtn: '閉じる',
          errRequired: '連絡先（LINE / WeChat / Email）をご入力ください。',
          errNetwork: '送信に失敗しました。しばらくしてから再度お試しください。',
        }
      : lang === 'zh-TW'
        ? {
            kicker: 'TOKINEKO · 一鍵帶盤預約單',
            title: '預約一對一詳批與諮詢',
            subtitle: '系統將自動附帶您目前的真太陽時八字與紫微命盤，無須重複報生辰。',
            attachedLabel: '已自動附帶本命盤資料',
            noChartHint: '目前尚未產生單人命盤，提交後可於私訊補充您的出生時辰。',
            serviceLabel: '選擇諮詢項目',
            services: [
              { id: 'master_report' as const, title: '三年大師詳批報告', sub: `${curYearRange} 流年與專屬解鎖碼（${masterPrice}）` },
              { id: 'rectify_hour' as const, title: '不確定時辰 · 反推定盤', sub: '透過過往經歷核對真實出生時辰' },
              { id: 'annual_consult' as const, title: '1 對 1 事業感情諮詢', sub: '轉職、創業、感情節點深度對談' },
              { id: 'compat_deep' as const, title: '雙人合盤深度解析', sub: `伴侶 / 曖昧 / 合夥互補（${compatPrice}）` },
            ],
            channelLabel: '希望我們如何聯繫您',
            channels: [
              { id: 'line' as const, label: 'LINE' },
              { id: 'wechat' as const, label: '微信' },
              { id: 'email' as const, label: 'Email' },
            ],
            contactPlaceholder:
              contactChannel === 'email'
                ? '請輸入常用電子信箱'
                : contactChannel === 'wechat'
                  ? '請輸入微信號（方便搜尋添加）'
                  : '請輸入 LINE ID 或暱稱',
            nameLabel: '您的稱呼',
            namePlaceholder: '請輸入稱呼或暱稱',
            questionLabel: '最想了解的 1 個問題（選填）',
            questionPlaceholder: '例：今年適不適合換工作？或想確認感情正緣與流年節奏…',
            quickPrompts: [
              '今年換工作或升遷的窗口在哪裡？',
              '想看近兩年感情緣分與相處節奏',
              '不確定準確出生時辰，想先反推定盤',
            ],
            submitBtn: '帶盤提交預約',
            submittingBtn: '正在提交…',
            privacyNote: '這是獨立的人工預約，聯絡資料及問題可能經通知服務轉交顧問。',
            doneTitle: '預約單已送達案頭',
            doneDesc: '您的命盤快照與問題已同步建檔。您也可以立即掃碼添加老師並發送「預約編號」，將為您優先安排回覆。',
            refLabel: '預約編號',
            copy: '複製',
            copied: '已複製',
            addDirectly: '掃碼優先對接（發送預約編號即可）',
            closeBtn: '返回命盤',
            errRequired: '請填寫您的聯絡帳號（LINE / 微信 / Email）。',
            errNetwork: '送出失敗，請稍後再試或直接掃碼聯繫。',
          }
        : {
            kicker: 'TOKINEKO · 一键带盘预约单',
            title: '预约一对一详批与咨询',
            subtitle: '系统将自动附带您当前的真太阳时八字与紫微命盘，无需重复报生辰。',
            attachedLabel: '已自动附带本命盘资料',
            noChartHint: '当前尚未生成单人命盘，提交后可在私聊中补充出生日期。',
            serviceLabel: '选择咨询项目',
            services: [
              { id: 'master_report' as const, title: '三年大师详批报告', sub: `${curYearRange} 流年与专属解锁码（${masterPrice}）` },
              { id: 'rectify_hour' as const, title: '不确定时辰 · 反推定盘', sub: '结合过往经历核对真实出生时辰' },
              { id: 'annual_consult' as const, title: '1 对 1 事业感情咨询', sub: '换工作、副业、感情节点深度对谈' },
              { id: 'compat_deep' as const, title: '双人合盘深度解析', sub: `伴侣 / 暧昧 / 合伙互补（${compatPrice}）` },
            ],
            channelLabel: '希望我们如何联系您',
            channels: [
              { id: 'wechat' as const, label: '微信' },
              { id: 'line' as const, label: 'LINE' },
              { id: 'email' as const, label: 'Email' },
            ],
            contactPlaceholder:
              contactChannel === 'email'
                ? '请输入常用邮箱地址'
                : contactChannel === 'line'
                  ? '请输入 LINE ID 或昵称'
                  : '请输入微信号（方便搜索添加）',
            nameLabel: '您的称呼',
            namePlaceholder: '请输入称呼或昵称',
            questionLabel: '最想了解的 1 个问题（选填）',
            questionPlaceholder: '例：今年适不适合换工作？或想确认感情正缘与流年节奏…',
            quickPrompts: [
              '今年换工作或升职的窗口在哪里？',
              '想看近两年感情缘分与相处节奏',
              '不确定准确出生时辰，想先反推定盘',
            ],
            submitBtn: '带盘提交预约',
            submittingBtn: '正在提交…',
            privacyNote: '这是独立的人工预约，联系资料及问题可能经通知服务转交顾问。',
            doneTitle: '预约单已送达案头',
            doneDesc: '您的命盘快照与问题已同步建档。也可以现在扫码添加并发送「预约编号」，为您优先安排回复。',
            refLabel: '预约编号',
            copy: '复制',
            copied: '已复制',
            addDirectly: '扫码优先对接（发送预约编号即可）',
            closeBtn: '返回命盘',
            errRequired: '请填写您的联系账号（微信 / LINE / Email）。',
            errNetwork: '提交失败，请稍后再试或直接扫码联系。',
          };

  const lifePalace = chart ? chart.ziwei.palaces[chart.ziwei.lifePalaceIndex] : null;
  const pillarsSummary = chart ? chart.bazi.pillars.slice(0, chart.input.unknownTime ? 3 : 4).map((p) => `${p.gan}${p.zhi}`).join(' ') : '';
  const lifeStarsText =
    lifePalace?.majorStars.map((s) => s.name).join('·') || (lang === 'zh-CN' ? '命无正曜' : '命無正曜');

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedContact = contactValue.trim();
    if (cleanedContact.length < 2) {
      setErrorMsg(ui.errRequired);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || chart?.input.name?.trim() || '访客',
          contactChannel,
          contactValue: cleanedContact,
          serviceType,
          question: question.trim(),
          lang,
          birthInput: chart?.input || null,
          ref: getStoredRef(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; referenceCode?: string; error?: string };
      if (!res.ok || !data.ok || !data.referenceCode) {
        setErrorMsg(data.error || ui.errNetwork);
        return;
      }
      setSubmittedRef(data.referenceCode);
    } catch {
      setErrorMsg(ui.errNetwork);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E1D1B]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="relative w-full max-w-lg bg-[#FCFBF8] border border-[#DDD5C7] rounded-2xl shadow-[0_24px_60px_-24px_rgba(30,29,27,0.38)] overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-[#EDE8DF] bg-[#F6F3EC]/70 shrink-0">
          <div className="space-y-1">
            <div className="text-[11px] font-mono tracking-[0.18em] text-[#B25749]">
              {ui.kicker}
            </div>
            <h2
              id="booking-modal-title"
              className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]"
            >
              {submittedRef && !preview ? ui.doneTitle : ui.title}
            </h2>
            {!submittedRef && !preview && (
              <p className="text-xs text-[#6A655D] leading-relaxed">{ui.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg hover:bg-[#EDE8DF] text-[#6A655D] hover:text-[#1E1D1B] flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {preview && <p className="rounded-xl bg-[#F6F3EC] p-3 text-sm text-[#493660]">
            {lang === 'ja-JP' ? 'テスト専用です。架空の情報を使用してください。担当者には通知されません。'
              : lang === 'zh-CN' ? '仅供测试，请填写虚构资料。不会通知顾问或安排正式预约。'
                : '僅供測試，請填寫虛構資料。不會通知顧問或安排正式預約。'}
          </p>}
          {submittedRef && preview ? (
            <p role="status" className="font-mono text-center text-[#493660]">
              {lang === 'ja-JP' ? 'テスト受付済み' : lang === 'zh-CN' ? '测试单已保存' : '測試單已儲存'} · {submittedRef}
            </p>
          ) : submittedRef ? (
            <div className="space-y-5">
              <div className="rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E7D5B]">
                    <CalendarCheck2 className="w-4 h-4" />
                    <span>{ui.refLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('ref', submittedRef)}
                    className="text-xs text-[#B25749] hover:underline inline-flex items-center gap-1"
                  >
                    {copiedKey === 'ref' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'ref' ? ui.copied : ui.copy}</span>
                  </button>
                </div>
                <div className="font-mono text-xl font-semibold tracking-wider text-[#1E1D1B]">
                  {submittedRef}
                </div>
                <p className="text-xs text-[#5C564E] leading-relaxed">{ui.doneDesc}</p>
              </div>

              {/* Optional direct scan card for faster response */}
              <div className="rounded-xl border border-[#E5DFD5] bg-[#FCFBF8] p-4 flex flex-col sm:flex-row items-center gap-4">
                {activeQrUrl && (activeQrUrl.startsWith('data:image/') || isSafeImageUrl(activeQrUrl)) && (
                  <div className="keep-light-media w-28 h-28 rounded-xl p-1 overflow-hidden border border-[#DEC085]/55 shrink-0 bg-white">
                    <img
                      src={activeQrUrl}
                      alt={preferLineQr ? 'LINE QR' : 'WeChat QR'}
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </div>
                )}
                <div className="space-y-2 text-center sm:text-left min-w-0">
                  <div className="text-xs font-medium text-[#1E1D1B]">{ui.addDirectly}</div>
                  {directLinkUrl && (
                    <a href={directLinkUrl} target="_blank" rel="noopener noreferrer" className="block text-sm text-[#3B1973] underline">
                      {lang === 'ja-JP' ? '友だち追加' : '直接加好友'}
                    </a>
                  )}
                  <div className="text-xs text-[#6A655D]">
                    {preferLineQr ? 'LINE' : 'WeChat'}
                    {activeHandle && (
                      <>
                        {' · '}
                        <span className="font-mono text-[#1E1D1B]">{activeHandle}</span>
                      </>
                    )}
                  </div>
                  {activeHandle && (
                    <button
                      type="button"
                      onClick={() => handleCopy('handle', activeHandle)}
                      className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] text-[11px] text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1.5"
                    >
                      {copiedKey === 'handle' ? <Check className="w-3 h-3 text-[#2E7D5B]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'handle' ? ui.copied : `${ui.copy} ${preferLineQr ? 'LINE' : 'ID'}`}</span>
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-sm font-medium hover:bg-[#32302C] transition-colors"
              >
                {ui.closeBtn}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {preferLineQr && <LineServiceNote lang={lang} />}
              {/* Auto-Attached Chart Strip */}
              {chart ? (
                <div className="rounded-xl bg-[#F6F3EC] border border-[#DDD5C7] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#2E7D5B]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{ui.attachedLabel}</span>
                    </span>
                    <span className="font-mono text-[#7C756A]">{chart.trueSolar.cityLabel}</span>
                  </div>
                  <div className="text-xs font-mono text-[#1E1D1B] tracking-wide">
                    {pillarsSummary} · {chart.bazi.dayMaster} ({chart.bazi.strength.levelLabel})
                  </div>
                  <div className="text-[11px] text-[#6A655D]">
                    {chart.ziwei.fiveElementsClass} · {lifeStarsText} · {chart.solarDateText}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-[#F6F3EC]/70 border border-[#E5DFD5] px-3.5 py-2.5 text-xs text-[#6A655D]">
                  {ui.noChartHint}
                </div>
              )}

              {/* Service Selector */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#3F3C36]">{ui.serviceLabel}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ui.services.map((item) => {
                    const active = serviceType === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setServiceType(item.id)}
                        className={`text-left p-3 rounded-xl border transition-colors space-y-0.5 ${
                          active
                            ? 'bg-[#FDECE9]/45 border-[#B25749] text-[#1E1D1B]'
                            : 'bg-[#FCFBF8] border-[#DFD9CE] text-[#4A463F] hover:border-[#B8AEA0]'
                        }`}
                      >
                        <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#6A655D] leading-snug">{item.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contact Channel + Value */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#3F3C36]">{ui.channelLabel} *</span>
                  <div className="inline-flex gap-0.5 rounded-lg bg-[#ECE7DE] p-0.5 border border-[#DDD6CA]">
                    {ui.channels.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setContactChannel(ch.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                          contactChannel === ch.id
                            ? 'bg-[#6B645B] text-[#FCFBF8] shadow-2xs'
                            : 'text-[#6E685F] hover:text-[#3A3631] hover:bg-[#FCFBF8]/55'
                        }`}
                      >
                        {ch.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={ui.namePlaceholder}
                    aria-label={ui.nameLabel}
                    maxLength={40}
                    className="sm:col-span-2 h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                  />
                  <input
                    type={contactChannel === 'email' ? 'email' : 'text'}
                    required
                    value={contactValue}
                    onChange={(e) => {
                      setContactValue(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder={ui.contactPlaceholder}
                    maxLength={120}
                    className="sm:col-span-3 h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#B25749]"
                  />
                </div>
              </div>

              {/* Client Question */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#3F3C36]" htmlFor="booking-question">
                  {ui.questionLabel}
                </label>
                <textarea
                  id="booking-question"
                  rows={3}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={ui.questionPlaceholder}
                  maxLength={800}
                  className="w-full p-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] leading-relaxed focus:outline-none focus:border-[#1E1D1B]"
                />
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#7A6A55]">
                  {ui.quickPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setQuestion(prompt)}
                      className="hover:text-[#B25749] underline underline-offset-4 text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              {errorMsg && <p className="text-xs text-[#B25749]">{errorMsg}</p>}

              <div className="space-y-2 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 px-5 rounded-xl bg-[#B25749] text-[#FCFBF8] text-sm font-medium hover:bg-[#9B483B] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>{submitting ? ui.submittingBtn : ui.submitBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-[11px] text-[#8C847A] text-center">{ui.privacyNote} <a href={policyUrl(lang,'privacy')} target="_blank" rel="noopener noreferrer" className="underline">Privacy ↗</a></p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
