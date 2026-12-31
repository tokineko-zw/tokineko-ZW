import { policyCopy } from './policyTranslations';
import type { SiteSettings } from '../src/lib/cmsTypes';
import type { Lang } from '../src/lib/i18n';
import { LINE_FRIEND_URL, LINE_OFFICIAL_ID } from '../src/lib/lineOfficial';
export const policyPaths = ['/terms', '/privacy', '/refund'] as const;
type Path = typeof policyPaths[number];

export function supportEmail(value = process.env.PUBLIC_SUPPORT_EMAIL || '') {
  const email = value.trim();
  return email.length <= 254 && /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email)
    && !/\.(invalid|localhost|test|example)$|@(?:example\.(com|net|org)|resend\.dev)$/i.test(email) ? email : '';
}

// Only publish an operator-reviewed, dedicated automatic delivery URL. Never infer eligibility from a CMS link.
export function digitalCheckout(cmsUrl?: string, approved = process.env.PALM_DIGITAL_CHECKOUT_URL || '') {
  if (!supportEmail() || !cmsUrl || cmsUrl !== approved.trim()) return '';
  try {
    const url = new URL(cmsUrl);
    const host = url.hostname.replace(/\.+$/, '');
    if (url.protocol !== 'https:' || url.username || url.password ||
        /(^|\.)(creem\.io|line\.me|lin\.ee|wechat\.com|weixin\.qq\.com|wa\.me|t\.me)$/i.test(host)) return '';
    return url.href;
  } catch { return ''; }
}

type Policy = { title: string; en: string; paragraphs: [string,string,string,string][] };
const pages: Record<Path, Policy> = {
  '/terms': {title:'服務條款', en:'Terms of Service', paragraphs:[
    ['使用範圍','Who may use this service',
      '時猫觀象 TOKINEKO 提供八字、紫微斗數、雙人合盤、八卷精批與 AI 手相解讀。本條款亦適用於六爻起卦與追問、原盤追問、戶型風水與文化參考工具。購買者須年滿 18 歲，並符合所在地的法定成年年齡。內容供文化研究、娛樂及自我反思，不能預測或保證具體結果，也不能替代醫療、法律或投資建議。',
      'TOKINEKO offers BaZi and Zi Wei charts, compatibility and individual reports, and AI palm readings. These terms also cover Liu Yao hexagram casting and follow-up questions, questions about the original chart, floor plan feng shui and cultural reference tools. Buyers must be at least 18 and of legal age locally. Readings are for cultural exploration, entertainment and reflection. They cannot predict or guarantee outcomes or replace medical, legal or financial advice.'],
    ['雙人合盤與個人精批','Chart reports',
      '個人基礎排盤與雙人合盤速覽免費。雙人合盤完整報告（{pair}）與個人八卷精批（{master}）分別按次購買，不自動續費。請先核對出生資料，再向客服確認商品、幣別、金額、次數及交付時間。取得對應解鎖碼後，在結果頁輸入即可查看數位報告。兩種報告分別解鎖，不含人工諮詢。',
      'Basic charts and compatibility previews are free. Full compatibility ({pair}) and the eight-part individual reading ({master}) are separate one-time digital purchases with no renewal. Check birth details and confirm the product, currency, amount, uses and delivery time with support before paying. Enter the matching code on the result page. Personal consultations are separate.'],
    ['手相報告','Purchase and delivery',
      '僅在頁面有購買入口時可下單。手相數位報告按次買斷，不自動續費。請先核對商品頁與結帳頁的金額、幣別及次數，如有差異請暫停付款。付款成功後由銷售平台自動提供解鎖碼。在手相頁輸入代碼並上傳清晰掌照後，軟體會自動產生報告，請自行列印或保存。人工預約另行安排，不包含在價格內，也不能以本次費用折抵。',
      'Orders are available only when a purchase link is shown. Each digital palm report is a one-time purchase with no renewal. Check the price, currency and uses before paying. Stop if the listing and checkout disagree. The sales platform automatically issues a code after payment. Redeem it on the palm page and upload a clear photo to generate the report. Save or print your copy. Separate appointments are neither included nor credited.'],
    ['使用規範','Acceptable use',
      '只可上傳自己的掌照及有權使用的資料。不得冒用他人身分、轉售或破解解鎖碼、繞過存取限制，或用解讀結果歧視他人。違規可能導致相關功能暫停。使用或購買前請閱讀隱私與退款政策。',
      'Upload only your own palm photo and data you have permission to use. Impersonation, code resale or tampering, bypassing access controls and discriminatory uses are prohibited and may lead to suspension. Read our privacy and refund policies before use or purchase.']
  ]},
  '/privacy': {title:'隱私政策', en:'Privacy Policy', paragraphs:[
    ['排盤與會員','Charts and accounts',
      '排盤在瀏覽器計算。本站使用本機儲存記住偏好及你勾選保留的生辰，並以 Cookie 維持登入。登入後，生辰、地點及排盤設定可存入伺服器的七天歷史。另存的命主檔案與歷史分開管理，請在會員中心刪除。登入時可能處理電郵、顯示名稱及 Google 帳號識別碼，啟用郵件驗證時由 Resend 發信。',
      'Charts are calculated in your browser. Local storage remembers preferences and optional birth details and cookies maintain sessions. Signed-in birth details, locations and chart settings may enter seven-day server history. Separately saved profiles can be deleted in your account. Sign-in may use email, display name and a Google identifier. When enabled, Resend handles verification email.'],
    ['語言偏好','Language preferences',
      '若網址未指定語言且未設定偏好，本站會依連線地區選擇語言。若網路節點未提供地區，伺服器可能將公開 IP 傳給 api.country.is 或 ipwho.is 查詢國家或地區。你可隨時手動切換語言。',
      'Without a language in the URL or a saved preference, we use your connection region to select a language. If the network edge supplies no region, the server may send your public IP to api.country.is or ipwho.is for a country or region lookup. You can change the language at any time.'],
    ['合盤邀請','Sharing birth details',
      '建立合盤邀請前請取得對方同意。任何持有有效邀請連結的人都能取得生辰資料。新連結有效期為七天，請勿公開張貼，可提前撤銷。',
      'Get consent before sharing birth details. Anyone with a valid compatibility invitation can access birth data. New links last seven days and can be revoked early. Do not post them publicly.'],
    ['手掌照片','Palm photos',
      '選取的照片在瀏覽器處理。按下分析後，本站伺服器將照片、性別、左右手及關注主題送至下述 AI 供應商 進行辨識。本站應用程式不將原圖寫入資料庫或檔案，請求結束後釋放處理用參照。報告成功產生時清除頁面預覽，若分析失敗可更換照片或關閉頁面。供應商的留存與刪除依其政策，本站無法保證其即時刪除。請裁去臉部及可識別背景。',
      'Your browser prepares the photo. When you start analysis, our server forwards the image, gender, hand side and selected focus to an AI provider listed below. Our application does not save the photo to disk or database. Request references are released after processing. The preview clears on success. After a failure, replace the photo or close the page to clear it. Provider retention and deletion follow its own policy. Immediate deletion there is not guaranteed. Crop out faces and identifying backgrounds.'],
    ['AI 輔助解讀（手相、戶型風水、六爻與原盤追問）','AI-assisted readings',
      '點選生成或送出追問時，本站伺服器會依功能將手掌照片、戶型圖或問題、對話紀錄與排盤摘要傳送至阿里雲百鍊（Qwen）或 Google Gemini（主用或備用）處理。本應用不將手相或戶型原圖寫入資料庫或磁碟。資料留存與刪除依各供應商政策辦理。請勿輸入或上傳敏感個人資料。',
      'For palm readings, floor plan feng shui, Liu Yao and original chart questions, clicking Generate or sending a follow-up sends the relevant palm photo, floor plan or question, conversation history and chart summary through our server to Alibaba Cloud Bailian (Qwen) or Google Gemini as the primary or backup processor. Our app does not write original palm photos or floor plans to a database or disk. Each provider applies its own retention and deletion policies. Please do not enter or upload sensitive personal information.'],
    ['訂單與聯絡','Orders and contact',
      '外部結帳頁標示的銷售平台或金流商依其政策處理付款、收據、退款和爭議。本站不直接收集完整卡號，另記錄解鎖碼、使用次數與時間。人工預約只在另行提交時送出聯絡方式、問題及附帶命盤，可能透過通知服務轉交顧問。',
      'The seller or processor named at checkout handles payment, receipts, refunds and disputes under its policies. We do not collect full card numbers. We record unlock codes, usage counts and times. Separate bookings send your contact details, question and attached chart to the adviser, potentially via notification services.'],
    ['查詢與刪除','Your choices',
      '可透過下方客服申請查閱、更正或刪除帳戶及預約資料。我們會核實身分，依法保留必要的交易與爭議紀錄。清除瀏覽器資料不會刪除伺服器紀錄或已下載的報告。',
      'Contact support below to access, correct or delete account and booking data. We verify identity and retain transaction and dispute records where legally required. Clearing browser data does not remove server records or downloaded reports.']
  ]},
  '/refund': {title:'退款政策', en:'Refund Policy', paragraphs:[
    ['適用範圍','Scope',
      '本政策適用於雙人合盤、個人精批及手相單次數位報告，不涵蓋另行預約的人工服務。解鎖碼交付前可申請取消。交付後原則上不接受單純改變心意的退款。當地強制性消費者保障、撤回權及銷售平台提供的較優保障仍然適用。',
      'This policy covers one-time compatibility, individual and palm reports. Separate appointments are excluded. Request cancellation before code delivery. After delivery, change-of-mind refunds are generally unavailable. Mandatory consumer rights, withdrawal rights and more favorable seller protections still apply.'],
    ['哪些情況會退款','When we refund',
      '經核實重複扣款，將全額退還重複部分。因系統故障未交付解鎖碼、代碼無法使用，或扣除次數卻未提供報告，經核實將全額退還該筆款項。若偏好重新交付，可選擇補發。照片不清且未扣次時可重新上傳。',
      'Verified duplicate charges are refunded in full for the duplicate amount. We fully refund affected purchases when a verified system failure prevents code delivery or redemption, or consumes a use without providing a report. You may choose redelivery instead. Retry an unclear photo if no use was deducted.'],
    ['如何申請','How to request a refund',
      '請向下方客服或收據上的銷售平台提供訂單編號、付款日期及問題說明，勿附完整卡號、密碼、解鎖碼或掌照。我們會在 2 個工作日內回覆，確認符合條件後 5 個工作日內向原付款管道提交退款。實際入帳時間依銀行而定。如已提出交易爭議，請告知案件編號以免重複處理。這不限制你向發卡行提出爭議的權利。',
      'Contact support below or the seller on your receipt with the order ID, payment date and issue. Omit full card numbers, passwords, codes and photos. We respond within two business days and initiate eligible refunds to the original payment method within five business days of approval. Bank timing varies. Share any existing dispute reference to avoid duplication. This does not restrict your right to dispute a charge.']
  ]}
};

const editions = {
  'zh-CN': {prefix:'', html:'zh-Hans', brand:'时猫观象', palm:'手相报告', support:'客服', titles:['服务条款','隐私政策','退款政策']},
  'zh-TW': {prefix:'/zh-TW', html:'zh-Hant', brand:'時猫觀象', palm:'手相報告', support:'客服', titles:['服務條款','隱私政策','退款政策']},
  'ja-JP': {prefix:'/ja', html:'ja', brand:'時猫観象', palm:'手相鑑定', support:'お問い合わせ', titles:['利用規約','プライバシーポリシー','返金規定']},
};

export function policyNav(showEmail = true, lang: Lang = 'zh-CN') {
  const edition = editions[lang];
  const email = showEmail ? supportEmail() : '';
  return policyPaths.map((p,i)=>`<a href="${edition.prefix}${p}">${edition.titles[i]} <span lang="en">${pages[p].en}</span></a>`).join(' ') +
    (email ? ` <a href="mailto:${email}">${email}</a>` : '');
}

export function renderPolicy(path: Path, lang: Lang = 'zh-TW', settings: Partial<SiteSettings> = {}) {
  const edition = editions[lang];
  const title = edition.titles[policyPaths.indexOf(path)];
  const [pair,master] = lang === 'zh-CN' ? [settings.priceCompatCn || '¥ 89', settings.priceMasterCn || '¥ 199']
    : lang === 'ja-JP' ? [settings.priceCompatJp || '¥ 1,980', settings.priceMasterJp || '¥ 4,280']
    : [settings.priceCompatTw || 'NT$ 390', settings.priceMasterTw || 'NT$ 890'];
  const display = (text:string) => text.replace(/\{(pair|master)\}/g, (_, key) => key === 'pair' ? pair : master)
    .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const wechat = settings.wechatHandle?.trim();
  const page = pages[path];
  const email = supportEmail();
  return `<!doctype html><html lang="${edition.html}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · ${page.en} | TOKINEKO</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at top,#322750,transparent 46rem),#110d22;color:#f4effa;font:17px/1.85 system-ui,sans-serif}
main{max-width:49rem;margin:auto;padding:2rem clamp(1.2rem,5vw,3rem) 5rem}nav,footer{display:flex;gap:1rem 1.4rem;flex-wrap:wrap;font-size:1rem}
a{color:#efcf96;text-underline-offset:.3em;overflow-wrap:anywhere}a:hover,a:focus{color:white}
h1,h2{font-family:"Songti TC","Noto Serif TC",serif;line-height:1.45;letter-spacing:.06em}h1{margin:2rem 0 1rem;font-size:2.15rem}h2{font-size:1.3rem;color:#f1d7aa}
section,footer{border-top:1px solid #ffffff30;padding:1rem 0}[lang=en]{color:#d2cbe3;letter-spacing:normal;font:1rem/1.65 system-ui,sans-serif}h1 span,h2 span{display:block}nav span,footer span{display:block}
@media print{body,h2,a,[lang=en]{background:white;color:black}section{break-inside:avoid}}
</style><main><nav><a href="${edition.prefix || '/'}">${edition.brand} · TOKINEKO</a><a href="${edition.prefix}/palm">${edition.palm}</a>
<a href="${path}">简体</a><a href="/zh-TW${path}">繁體</a><a href="/ja${path}">日本語</a></nav>
<h1>${title}<span lang="en">${page.en}</span></h1>
<p>${lang === 'zh-CN' ? '最后更新' : lang === 'ja-JP' ? '最終更新' : '最後更新'}：2026-12-31<br><span lang="en">Effective / Last updated: 2026-12-31</span></p>
${page.paragraphs.map(([tw,en,traditional,translation])=>{
  const [cn,cnBody,ja,jaBody] = policyCopy[en];
  const [h,body] = lang === 'zh-CN' ? [cn,cnBody] : lang === 'ja-JP' ? [ja,jaBody] : [tw,traditional];
  return `<section><h2>${h}<span lang="en">${en}</span></h2><p>${display(body)}</p><p lang="en">${display(translation)}</p></section>`}).join('')}
<section><h2>${edition.support} · Support</h2>${email ? `<a href="mailto:${email}">${email}</a>` : `<a href="${LINE_FRIEND_URL}">LINE ${LINE_OFFICIAL_ID}</a>${wechat ? ' · WeChat ' + display(wechat) : ''}`}</section>
<footer>${policyNav(false, lang)}</footer></main></html>`;
}
