export const BOOKING_SHEET_HEADERS = [
  '預約時間',
  '預約編號',
  '服務項目',
  '客戶稱呼',
  '聯繫管道',
  '聯繫帳號',
  '語系',
  '出生陽曆',
  '八字四柱',
  '紫微命宮',
  '諮詢問題',
  '推廣來源',
  '狀態',
  '是否測試',
] as const;

export const BOOKING_SHEET_HEADER_TSV = BOOKING_SHEET_HEADERS.join('\t');

export function buildSocialAutoPostWorkflowJson(params: {
  baseUrl: string;
  apiKey: string;
}): string {
  const cleanBase = params.baseUrl.replace(/\/$/, '');
  const key = params.apiKey || 'YOUR_TOKINEKO_API_KEY';

  const workflow = {
    name: '時猫觀象 · 每日多平台自動發文（X ＋ Threads ＋ Telegram 頻道）',
    nodes: [
      {
        parameters: {
          content:
            '## 🐾 時猫觀象 · 多平台自動發文設定（3 步驟）\n\n1. 在「呼叫時猫觀象生成今日推文」確認 `X-API-Key` 已填入後台產生的密鑰。\n2. 針對要自動發布的平台填入憑證：\n   - **X (Twitter)**：綁定 OAuth2 憑證（X Developer Portal）。\n   - **Threads**：把 `YOUR_THREADS_LONG_LIVED_TOKEN` 換成 Meta Threads 長效權杖。\n   - **Telegram 頻道**：綁定 Bot 憑證並把 `YOUR_CHANNEL_OR_CHAT_ID` 換成 `@頻道名稱` 或 Chat ID。\n3. 暫時不用的平台節點可點擊後按 `D` 鍵停用，不影響其他平台；右上角切換 **Active** 即每天 08:30 自動發文！',
          height: 290,
          width: 460,
        },
        id: 'note-social-guide',
        name: '使用說明',
        type: 'n8n-nodes-base.stickyNote',
        typeVersion: 1,
        position: [140, 20],
      },
      {
        parameters: {
          rule: {
            interval: [{ field: 'cronExpression', expression: '30 8 * * *' }],
          },
        },
        id: 'schedule-daily-post',
        name: '每日 08:30 觸發',
        type: 'n8n-nodes-base.scheduleTrigger',
        typeVersion: 1.2,
        position: [180, 420],
      },
      {
        parameters: {
          method: 'POST',
          url: `${cleanBase}/api/automation/generate-posts`,
          sendHeaders: true,
          headerParameters: {
            parameters: [
              { name: 'X-API-Key', value: key },
              { name: 'Content-Type', value: 'application/json' },
            ],
          },
          sendBody: true,
          specifyBody: 'json',
          jsonBody: JSON.stringify(
            {
              lang: 'zh-TW',
              theme: 'daily_ganzhi',
              tone: 'friend_casual',
              platforms: ['threads', 'x', 'xiaohongshu', 'instagram'],
              autoPush: true,
            },
            null,
            2
          ),
          options: {
            timeout: 45000,
          },
        },
        id: 'tokineko-generate-posts',
        name: '呼叫時猫觀象生成今日推文',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.2,
        position: [440, 420],
      },
      {
        parameters: {
          text: '={{ $json.publishMap.x.fullText }}',
          additionalFields: {},
        },
        id: 'publish-x-twitter',
        name: '自動發布到 X (Twitter)',
        type: 'n8n-nodes-base.twitter',
        typeVersion: 2,
        position: [760, 220],
        onError: 'continueRegularOutput',
      },
      {
        parameters: {
          method: 'POST',
          url: 'https://graph.threads.net/v1.0/me/threads',
          sendBody: true,
          contentType: 'form-urlencoded',
          bodyParameters: {
            parameters: [
              { name: 'media_type', value: 'TEXT' },
              { name: 'text', value: '={{ $json.publishMap.threads.fullText }}' },
              { name: 'access_token', value: 'YOUR_THREADS_LONG_LIVED_TOKEN' },
            ],
          },
          options: {},
        },
        id: 'threads-create-container',
        name: 'Threads 建立貼文容器',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.2,
        position: [760, 420],
        onError: 'continueRegularOutput',
      },
      {
        parameters: {
          method: 'POST',
          url: 'https://graph.threads.net/v1.0/me/threads_publish',
          sendBody: true,
          contentType: 'form-urlencoded',
          bodyParameters: {
            parameters: [
              { name: 'creation_id', value: '={{ $json.id }}' },
              { name: 'access_token', value: 'YOUR_THREADS_LONG_LIVED_TOKEN' },
            ],
          },
          options: {},
        },
        id: 'threads-publish-container',
        name: 'Threads 正式發布貼文',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.2,
        position: [1030, 420],
        onError: 'continueRegularOutput',
      },
      {
        parameters: {
          chatId: 'YOUR_CHANNEL_OR_CHAT_ID',
          text: '={{ $json.publishMap.telegram.fullText }}',
          additionalFields: {
            disable_web_page_preview: true,
          },
        },
        id: 'publish-telegram-channel',
        name: '自動廣播到 Telegram 頻道',
        type: 'n8n-nodes-base.telegram',
        typeVersion: 1.2,
        position: [760, 620],
        onError: 'continueRegularOutput',
      },
    ],
    connections: {
      '每日 08:30 觸發': {
        main: [[{ node: '呼叫時猫觀象生成今日推文', type: 'main', index: 0 }]],
      },
      '呼叫時猫觀象生成今日推文': {
        main: [
          [
            { node: '自動發布到 X (Twitter)', type: 'main', index: 0 },
            { node: 'Threads 建立貼文容器', type: 'main', index: 0 },
            { node: '自動廣播到 Telegram 頻道', type: 'main', index: 0 },
          ],
        ],
      },
      'Threads 建立貼文容器': {
        main: [[{ node: 'Threads 正式發布貼文', type: 'main', index: 0 }]],
      },
    },
    settings: {
      timezone: 'Asia/Taipei',
      executionOrder: 'v1',
    },
  };

  return JSON.stringify(workflow, null, 2);
}

export function buildBookingToSheetsWorkflowJson(): string {
  const workflow = {
    name: '時猫觀象 · 客戶預約自動寫入 Google Sheets',
    nodes: [
      {
        parameters: {
          content:
            '## 📋 時猫觀象 · 預約寫進 Google Sheets（3 步驟）\n\n1. 先開一個新的 Google 試算表，把後台提供的 14 欄表頭貼到 `A1`（自動分欄）。\n2. 點擊「寫入 Google Sheets 預約總表」節點 → 登入你的 Google 帳號授權 → 選擇剛建好的試算表與工作表名稱。\n3. 打開右上角 **Active**，並到 VPS `/opt/tokineko/.env` 設定：\n   `N8N_BOOKING_WEBHOOK_URL=https://n8n.shimaolab.com/webhook/tokineko-booking`\n   重啟 `tokineko` 後，回後台點「模擬『客戶帶盤預約單』推播」即可看到試算表立刻多出一列！',
          height: 270,
          width: 520,
        },
        id: 'note-sheets-guide',
        name: '設定步驟說明',
        type: 'n8n-nodes-base.stickyNote',
        typeVersion: 1,
        position: [140, 40],
      },
      {
        parameters: {
          httpMethod: 'POST',
          path: 'tokineko-booking',
          responseMode: 'onReceived',
          options: {},
        },
        id: 'webhook-booking-trigger',
        name: '接收時猫觀象預約 Webhook',
        type: 'n8n-nodes-base.webhook',
        typeVersion: 2,
        position: [180, 390],
        webhookId: 'tokineko-booking-sheets',
      },
      {
        parameters: {
          conditions: {
            options: {
              caseSensitive: true,
              leftValue: '',
              typeValidation: 'strict',
            },
            conditions: [
              {
                id: 'is-booking-event',
                leftValue: '={{ $json.body.event || "" }}',
                rightValue: 'tokineko.booking.',
                operator: {
                  type: 'string',
                  operation: 'startsWith',
                },
              },
            ],
            combinator: 'and',
          },
          options: {},
        },
        id: 'filter-booking-events',
        name: '僅篩選預約事件',
        type: 'n8n-nodes-base.if',
        typeVersion: 2,
        position: [440, 390],
      },
      {
        parameters: {
          assignments: {
            assignments: [
              {
                id: 'col-time',
                name: '預約時間',
                value: '={{ $json.body.sheetRow?.["預約時間"] || $json.body.booking?.createdAt || $now.toISO() }}',
                type: 'string',
              },
              {
                id: 'col-ref',
                name: '預約編號',
                value: '={{ $json.body.sheetRow?.["預約編號"] || $json.body.booking?.referenceCode || "" }}',
                type: 'string',
              },
              {
                id: 'col-service',
                name: '服務項目',
                value: '={{ $json.body.sheetRow?.["服務項目"] || $json.body.booking?.serviceType || "" }}',
                type: 'string',
              },
              {
                id: 'col-name',
                name: '客戶稱呼',
                value: '={{ $json.body.sheetRow?.["客戶稱呼"] || $json.body.booking?.name || "" }}',
                type: 'string',
              },
              {
                id: 'col-channel',
                name: '聯繫管道',
                value: '={{ $json.body.sheetRow?.["聯繫管道"] || $json.body.booking?.contactChannel || "" }}',
                type: 'string',
              },
              {
                id: 'col-contact',
                name: '聯繫帳號',
                value: '={{ $json.body.sheetRow?.["聯繫帳號"] || $json.body.booking?.contactValue || "" }}',
                type: 'string',
              },
              {
                id: 'col-lang',
                name: '語系',
                value: '={{ $json.body.sheetRow?.["語系"] || $json.body.booking?.lang || "zh-TW" }}',
                type: 'string',
              },
              {
                id: 'col-solar',
                name: '出生陽曆',
                value: '={{ $json.body.sheetRow?.["出生陽曆"] || $json.body.booking?.chartSnapshot?.solarDate || "" }}',
                type: 'string',
              },
              {
                id: 'col-bazi',
                name: '八字四柱',
                value: '={{ $json.body.sheetRow?.["八字四柱"] || $json.body.booking?.chartSnapshot?.pillarsText || "" }}',
                type: 'string',
              },
              {
                id: 'col-ziwei',
                name: '紫微命宮',
                value: '={{ $json.body.sheetRow?.["紫微命宮"] || $json.body.booking?.chartSnapshot?.ziweiMing || "" }}',
                type: 'string',
              },
              {
                id: 'col-question',
                name: '諮詢問題',
                value: '={{ $json.body.sheetRow?.["諮詢問題"] || $json.body.booking?.question || "" }}',
                type: 'string',
              },
              {
                id: 'col-refcode',
                name: '推廣來源',
                value: '={{ $json.body.sheetRow?.["推廣來源"] || $json.body.referredByCode || "" }}',
                type: 'string',
              },
              {
                id: 'col-status',
                name: '狀態',
                value: '={{ $json.body.sheetRow?.["狀態"] || "待聯繫" }}',
                type: 'string',
              },
              {
                id: 'col-istest',
                name: '是否測試',
                value: '={{ $json.body.sheetRow?.["是否測試"] || ($json.body.isTest ? "測試單" : "正式單") }}',
                type: 'string',
              },
            ],
          },
          options: {},
        },
        id: 'normalize-sheet-row',
        name: '整理 14 欄預約資料',
        type: 'n8n-nodes-base.set',
        typeVersion: 3.4,
        position: [700, 370],
      },
      {
        parameters: {
          operation: 'append',
          documentId: {
            __rl: true,
            value: 'YOUR_GOOGLE_SHEET_ID',
            mode: 'id',
          },
          sheetName: {
            __rl: true,
            value: '工作表1',
            mode: 'name',
          },
          columns: {
            mappingMode: 'autoMapInputData',
            value: {},
          },
          options: {},
        },
        id: 'append-google-sheets',
        name: '寫入 Google Sheets 預約總表',
        type: 'n8n-nodes-base.googleSheets',
        typeVersion: 4.5,
        position: [960, 370],
      },
    ],
    connections: {
      '接收時猫觀象預約 Webhook': {
        main: [[{ node: '僅篩選預約事件', type: 'main', index: 0 }]],
      },
      '僅篩選預約事件': {
        main: [[{ node: '整理 14 欄預約資料', type: 'main', index: 0 }], []],
      },
      '整理 14 欄預約資料': {
        main: [[{ node: '寫入 Google Sheets 預約總表', type: 'main', index: 0 }]],
      },
    },
    settings: {
      timezone: 'Asia/Taipei',
      executionOrder: 'v1',
    },
  };

  return JSON.stringify(workflow, null, 2);
}

export function buildDailyBackupWorkflowJson(params: {
  baseUrl: string;
  apiKey: string;
}): string {
  const cleanBase = params.baseUrl.replace(/\/$/, '');
  const key = params.apiKey || 'YOUR_TOKINEKO_API_KEY';

  const workflow = {
    name: '時猫觀象 · 每日凌晨 03:00 自動備份（Google Drive ＋ Telegram 通知）',
    nodes: [
      {
        parameters: {
          content:
            '## 🛡️ 時猫觀象 · 每日資料自動備份（3 步驟）\n\n1. 在「抓取時猫觀象備份快照」確認 `X-API-Key` 已填入後台密鑰（此接口已自動去除密碼與金鑰雜湊，安全存雲端）。\n2. 在「上傳到 Google Drive」登入你的 Google 帳號並指定備份資料夾（例如 `tokineko-backups`）。\n3. 可選：綁定「Telegram 備份完成通知」節點（不用可按 `D` 停用），右上角切 **Active** 即每天 03:00 自動留存備份！',
          height: 270,
          width: 500,
        },
        id: 'note-backup-guide',
        name: '備份設定說明',
        type: 'n8n-nodes-base.stickyNote',
        typeVersion: 1,
        position: [140, 20],
      },
      {
        parameters: {
          rule: {
            interval: [{ field: 'cronExpression', expression: '0 3 * * *' }],
          },
        },
        id: 'schedule-daily-backup',
        name: '每日 03:00 觸發',
        type: 'n8n-nodes-base.scheduleTrigger',
        typeVersion: 1.2,
        position: [160, 380],
      },
      {
        parameters: {
          method: 'GET',
          url: `${cleanBase}/api/automation/backup`,
          sendHeaders: true,
          headerParameters: {
            parameters: [{ name: 'X-API-Key', value: key }],
          },
          options: {
            timeout: 30000,
          },
        },
        id: 'fetch-backup-snapshot',
        name: '抓取時猫觀象備份快照',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.2,
        position: [400, 380],
      },
      {
        parameters: {
          operation: 'toJson',
          mode: 'once',
          binaryPropertyName: 'data',
          options: {
            fileName: '={{ $json.filename || ("tokineko-backup-" + $now.toFormat("yyyy-MM-dd") + ".json") }}',
            format: true,
          },
        },
        id: 'convert-backup-file',
        name: '轉存為 JSON 備份檔',
        type: 'n8n-nodes-base.convertToFile',
        typeVersion: 1.1,
        position: [650, 320],
      },
      {
        parameters: {
          name: '={{ $json.filename || ("tokineko-backup-" + $now.toFormat("yyyy-MM-dd") + ".json") }}',
          driveId: {
            __rl: true,
            mode: 'list',
            value: 'My Drive',
          },
          folderId: {
            __rl: true,
            mode: 'id',
            value: 'YOUR_GOOGLE_DRIVE_FOLDER_ID',
          },
          options: {},
        },
        id: 'upload-google-drive',
        name: '上傳到 Google Drive',
        type: 'n8n-nodes-base.googleDrive',
        typeVersion: 3,
        position: [900, 320],
        onError: 'continueRegularOutput',
      },
      {
        parameters: {
          chatId: 'YOUR_TELEGRAM_CHAT_ID',
          text: '={{ "🛡️ 時猫觀象每日備份完成 (" + $json.dateStamp + ")\\n• 文章：" + $json.stats.articles + " 篇\\n• 預約：" + $json.stats.bookings + " 筆\\n• 會員：" + $json.stats.members + " 位（命盤檔案庫：" + $json.stats.savedProfiles + " 筆）\\n• 解鎖碼：" + $json.stats.unlockCodes + " 組" }}',
          additionalFields: {
            disable_web_page_preview: true,
          },
        },
        id: 'notify-backup-telegram',
        name: 'Telegram 備份完成通知',
        type: 'n8n-nodes-base.telegram',
        typeVersion: 1.2,
        position: [650, 520],
        onError: 'continueRegularOutput',
      },
    ],
    connections: {
      '每日 03:00 觸發': {
        main: [[{ node: '抓取時猫觀象備份快照', type: 'main', index: 0 }]],
      },
      '抓取時猫觀象備份快照': {
        main: [
          [
            { node: '轉存為 JSON 備份檔', type: 'main', index: 0 },
            { node: 'Telegram 備份完成通知', type: 'main', index: 0 },
          ],
        ],
      },
      '轉存為 JSON 備份檔': {
        main: [[{ node: '上傳到 Google Drive', type: 'main', index: 0 }]],
      },
    },
    settings: {
      timezone: 'Asia/Taipei',
      executionOrder: 'v1',
    },
  };

  return JSON.stringify(workflow, null, 2);
}

