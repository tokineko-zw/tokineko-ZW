# 會員註冊與命盤保存

部署對象是執行 server.ts 的 Node 服務。純靜態預覽沒有會員資料庫或寄信能力。

## 部署前設定

在主機的秘密管理或 Docker Compose 載入的 .env 設定下列項目。不要把實際金鑰寫進前端、Git 或日誌。

| 變數 | 用途 |
| --- | --- |
| APP_URL | 正式站使用 https://shimaolab.com，測試站使用自己的來源網址 |
| SESSION_SECRET | 每個環境獨立產生的隨機長密鑰，重啟時保持一致 |
| GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET | Google OAuth 網頁應用程式憑證 |
| RESEND_API_KEY、MEMBER_EMAIL_FROM | Resend 寄信金鑰與已驗證網域的寄件地址 |

倉庫預設 Caddy 會將 www 轉到根網域。請以使用者實際停留的來源設定 APP_URL，僅填協定、主機與必要的埠號。若使用自訂網域，以下網址也要同步調整。

在 Google OAuth 用戶端登記完整回呼網址 `https://shimaolab.com/api/auth/google/callback`。測試站需另行登記相應網址。請統一入口網域，讓回呼與開始登入使用同一主機。參閱 [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) 和 [Resend 寄信 API](https://resend.com/docs/api-reference/emails/send-email)。

重建前後端後檢查 `GET /api/auth/providers`。google 表示已提供用戶端憑證和有效來源網址，emailRegistration 表示已設定寄信金鑰與寄件地址。仍須以測試帳號確認真實授權和投遞。未設定郵件服務時新信箱註冊會關閉，現有密碼登入保留。未設定 Google 時隱藏入口。既有信箱帳號先以原方式登入，再於會員中心綁定相同已驗證信箱的 Google 帳號。

## 資料與驗收

- 驗證碼六位、十分鐘有效、每分鐘限重寄一次，五次錯誤後失效。重寄會取代舊碼。
- 先排盤，勾選保存，註冊後檢查會員中心。一般紀錄按會員去重，最多 30 筆，七天到期。合盤需取得對方同意。保存的是出生輸入及摘要，重新開啟時計算排盤，並非固定版報告或付費權限。
- 從「存入檔案庫」進入並確認，可另存長期個人命盤資料。刪除七天紀錄與刪除檔案庫資料是兩項獨立操作。
- 以不同帳號核對資料隔離，再測試取消授權、重寄、重複排盤和刪除。正式資料存放在 data/members-store.json，請限制存取、持久化並管理備份。
- 目前採單一 Node 程序。待驗證資料及 OAuth 暫存命盤僅存記憶體，重啟需重新操作。擴展至多執行個體前應改用共用的限流、一次性驗證儲存與交易式會員資料庫。
- npm test 使用隔離目錄和模擬外部服務。測試用的 tests/member-providers.mjs 僅供測試程序載入。

## 私密預覽站

預覽使用獨立的 Worker 與 D1，入口在 preview/worker.mjs，資料表定義在 preview/drizzle/。正式 Node 服務不會載入這個測試入口。預覽部署時將前端產物放在 dist/client，移除舊的 fetch 模擬程式，將 Worker 複製到 dist/server/index.js。保留原專案 ID，設定 d1 為 DB，移除 static，將 SQL 遷移放在預覽專案根目錄的 drizzle/。

- 僅限擁有者。無寄信設定時只接受固定的 .invalid 測試信箱，以瀏覽器 Cookie 隔離帳號，畫面顯示測試碼。請使用虛構資料。登出後在原瀏覽器重新驗證可找回測試紀錄，清除 Cookie 後無法找回。帳號及紀錄最長 7 天後無法再存取，後續驗證請求會清理過期帳號。
- 設定 RESEND_API_KEY 和 MEMBER_EMAIL_FROM 後會停用畫面測試碼。私密站以真實信箱驗證碼註冊或登入，不收密碼。正式 Node 站仍使用驗證碼註冊、密碼登入。
- Google 登入需另外設定 APP_URL 為私密站來源（不加尾斜線），GOOGLE_CLIENT_ID 和 GOOGLE_CLIENT_SECRET。先在 Google 登記 APP_URL 加上 /api/auth/google/callback 的完整網址。不可共用正式站資料或將金鑰放進前端。
- 外部服務的真實寄送、授權、回呼仍需在設定後驗收。預覽沒有金流、邀請獎勵或預約服務。

### LINE 私密預覽

- 已有 D1 資料庫只需套用新增的 `preview/drizzle/0001_line.sql`，勿重建資料表。新資料庫依檔名順序執行兩份遷移。
- 將 `APP_URL` 設為私密預覽站的 HTTPS 來源，在 LINE Login 登記同一來源的 `/api/auth/line/callback`。設定 `LINE_CHANNEL_ID=2013382123`，將此登入頻道的 `LINE_CHANNEL_SECRET` 存入預覽服務密鑰。勿使用 Messaging API 密鑰。可選擇用 `LINE_OFFER_FRIEND=true` 提供加入好友選項。
- 在 `/api/auth/providers` 確認 line 已啟用。既有會員先登入會員中心，再選「綁定 LINE 帳號」。用開發頻道允許的帳號完成授權，登出後以 LINE 再登入，核對命盤與備註。首次直接使用未綁定的 LINE 登入會建立獨立測試帳號。
- 私密預覽不提供 CMS。正式 Node 服務第一次啟用管理員時，在伺服器安全設定 `ADMIN_PASSWORD` 並重新啟動。已設定的管理員可繼續登入。
