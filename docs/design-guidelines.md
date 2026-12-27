# 時貓觀象介面設計指南

[專案知識庫](README.md) · [驗收清單](design-review.md) · 整理於 2026-12-27

適用於繁中、簡中與日文網站。以下用「平台原則」「網站基準」「時貓選擇」區分來源和適用範圍。頁面範例是設計目標，現有頁面仍需逐頁驗收。

## 遇到設計取捨時

| 依據 | 如何判斷 | 用在時貓 |
| --- | --- | --- |
| Apple HIG 的目的、自主與責任 | 使用者能否理解下一步、預見後果、改變決定 | 合盤邀請在產生連結前說明會分享的資料、期限與撤銷方式 |
| Apple HIG 的熟悉感、彈性與簡潔 | 放大文字或減少動態後，是否仍能完成任務 | 保留標準表單和返回操作，術語解釋可展開，出生時辰不明可繼續看已知部分 |
| Material 3 的顏色與文字角色 | 同一用途是否重用同一組前景、底色與文字層級 | 命盤卡、文章與對話框共用色彩角色，五行色只表達五行 |
| Material 3 的自適應布局 | 可用空間改變時，操作位置和已填內容是否仍可預期 | 寬屏對照甲乙兩欄，窄屏分步輸入，切換保留資料與進度 |
| WCAG 2.2 網站基準 | 是否可辨識、可操作且能從錯誤恢復 | 鍵盤可到達每個互動項，焦點可見，錯誤訊息指出要修正的欄位 |

遇到衝突時，先保護資料與使用者選擇，再確保可讀性、可操作性和資訊準確，最後調整裝飾。原生平台的 pt、dp 與網頁的 CSS px 各有用途，不直接換算。

## 色彩和字體

時貓選擇以紫色星空作背景、月白作長文閱讀面、淡金標示主要操作。宋式氣質靠留白、細線和有節制的標題建立。主文和數字優先清晰。價格或諮詢卡融入紫色底，二維碼單獨保留淺色留白。

優先使用 [全域樣式](../src/index.css) 中的角色。下表按 WCAG 相對亮度公式計算不透明純色配對，結果取兩位小數。透明卡片、漸層、星空或圖片需對合成後的最不利區域重新測量。

| 用途 | 前景 | 背景 | 對比度 |
| --- | --- | --- | --- |
| 星空主文 | `--color-starlight` #FAF7F2 | `--color-cosmos-mid` #160A33 | 17.46∶1 |
| 深色卡輔助文字 | `--on-surface-variant` #DDD4F6 | `--surface-container-high` #1E0F42 | 12.33∶1 |
| 月白主文 | `--color-ink` #2D263D | `--color-paper` #F8F7FC | 13.53∶1 |
| 月白註解 | `--color-ink-subtle` #5C566C | `--color-paper` #F8F7FC | 6.56∶1 |
| 金色主按鈕 | `--color-ink` #2D263D | `--color-gold-cta` #D9BE8D | 8.03∶1 |

**避免的配法**　月白底配淡金字、淡金底配星白字都只有 1.68∶1。月白底上的細線 #DED9E4 只有 1.30∶1，可作裝飾。若它是辨識輸入框的唯一線索，需加深邊界。

- 五行以木青、火赤、土黃、金白、水黑為意象。白底的金改用深銀灰輪廓，深底的水改用可辨識的藍灰。共用 [ElementMark](../src/components/ElementMark.tsx)，保留文字或形狀區別。火紅不能同時成為判斷錯誤的唯一線索。
- 標題、內文、輔助說明、操作標籤各有固定用途。現有 serif 與 display 變數沿用 sans，新增宋體前先檢查日文字形、缺字、載入速度與換行。
- 手機表單文字以 16 CSS px 為起點，長文以 15–16 CSS px、行高 1.7–1.85 為起點。以相對單位支援放大，避免鎖死容器高度或裁切。
- 分數、時間與百分比可用等寬數字。分數旁附上依據和限制，不用紅綠燈替關係下結論。

## 導航與操作

| 場景 | 時貓選擇 | 避免 |
| --- | --- | --- |
| 電腦 | 頂部導航，當前頁以字重、底線與 aria-current 表達 | 底部漂浮主導航遮住報告 |
| 手機 | 常用工具置底並預留安全區。當選項放不下時，把低頻項收入可辨識的「更多」 | 縮小文字或把點擊區互相重疊 |
| 命盤表格 | 固定欄名，必要時只讓表格局部橫向捲動，保留可讀的文字摘要 | 整頁跟著左右移動 |
| 搜尋與分類 | 顯示選中狀態、篇數、清除條件；從詳情返回保留查詢與位置 | 空白頁讓人猜是否還在載入 |
| 對話框 | 開啟時移入焦點，背景不可操作，關閉後回到觸發處；重大操作給予清晰取消選項 | 只能點背景關閉，或以懸停顯示關鍵內容 |

網站內部目標為主要觸控區至少 44 × 44 CSS px，常用或相鄰操作優先 48 × 48。圖示可以較小，靠內距擴大可點區。這是時貓選擇。WCAG 2.2 AA 的 2.5.8 基準為 24 × 24 CSS px，另有間距及行內連結等例外。

元件依適用情況設計預設、懸停、鍵盤焦點、按下、選中、停用、處理中、成功和失敗狀態。焦點與選中需能同時辨識。處理中避免重複提交，保留已填資料，透過可讀的狀態訊息交代下一步。

## 動態與可及性

- 對一般文字採至少 4.5∶1，大型文字依 WCAG 定義採至少 3∶1。辨認元件、狀態與必要圖形所需的視覺線索，對相鄰顏色採至少 3∶1。不要把裝飾線當作唯一提示。
- 減少動態時關閉星空漂移、捲動視差和分數跳動，直接顯示結果。降低透明度時使用實色底。即使瀏覽器不支援該偏好，預設畫面也要清楚。
- 語言切換後更新頁面語言、表單標籤和輔助說明。讀屏順序與操作順序一致。裝飾圖示不重複朗讀，純圖示按鈕有可理解的名稱。

## 官方來源與適用範圍

- [Apple 人機介面指南](https://developer.apple.com/cn/design/human-interface-guidelines/) · [設計原則](https://developer.apple.com/design/human-interface-guidelines/design-principles) · [可及性](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [文字](https://developer.apple.com/design/human-interface-guidelines/typography) · [動態](https://developer.apple.com/design/human-interface-guidelines/motion)
- [Material Design 3](https://m3.material.io/) · [Google 官方 M3 主題與元件說明](https://developer.android.com/develop/ui/compose/designsystems/material3) · [自適應導航](https://developer.android.com/develop/adaptive-apps/guides/build-adaptive-navigation) · [Android 觸控區](https://support.google.com/accessibility/android/answer/7101858)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [文字對比](https://www.w3.org/TR/WCAG22/#contrast-minimum) · [非文字對比](https://www.w3.org/TR/WCAG22/#non-text-contrast) · [目標尺寸](https://www.w3.org/TR/WCAG22/#target-size-minimum) · [焦點不被遮擋](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum)

本頁為專案整理。Apple 與 Google 原生設計模式提供設計方向，網頁驗收另以 WCAG 和實機測試為準。更新 CSS 色值、版面或官方規範時，重新核對相關段落與數值。
