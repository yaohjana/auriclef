# v1.1 QA 審查（2026-12-24）
**候選版本，尚未通過發布驗收；不得合併／部署前省略安全及實機測試。**

## 實際執行及結果
| 項目 | 結果 | 證據/限制 |
|---|---|---|
| JavaScript 與 Service Worker 語法 | PASS | Node VM parse |
| 急性症狀與聲道確認條件 | PASS | VM predicate tests，非完整瀏覽器 |
| 自適應反應序列 | PASS | 重複確認、上限、不確定、互相矛盾與最低級 |
| 配對平均與版本／未知條件提醒 | PASS | VM unit |
| CSV 文字欄位公式防護 | PASS | VM unit |
| 模擬音訊 lifecycle | PASS | 假 AudioContext：resume、左右 gain、禁止重疊、中斷、過期 callback、resume rejection |
| 完整瀏覽器測試 | BLOCKED | 本機 Chromium wrapper 指向不存在的 /usr/lib/chromium/chromium；Playwright 啟動失敗 |
| 真實 Web Audio / OfflineAudioContext 訊號分析 | NOT RUN | 需要瀏覽器；模擬結果不能代替訊號驗證 |
| 320、375、390、430、768、1024、1440px 及截圖 | NOT RUN | 瀏覽器不可啟動；已提供測試腳本的首頁及結果頁溢出檢查 |
| 原資料遷移、全部模式、匯出 JSON/CSV/PNG/PDF 還原及不儲存模式 | NOT RUN | 需瀏覽器驗證；沿用原鍵及歷史等級 |
| PWA 離線、更新、iOS/Android 安裝 | NOT RUN | sw.js 已靜態檢查及改寫，未作離線實測 |
| 網路封包、WCAG 2.2 AA、實際耳機聲道／SPL | NOT RUN | 需獨立實測；不宣稱安全或臨床驗證 |

## 再現測試
`npm install`，`npx playwright install chromium`，`npm test`，`npm run test:browser`；亦可指定 CHROMIUM_PATH。使用靜音瀏覽器和合成資料，絕非聽力篩檢。瀏覽器腳本包含急性症狀、聲道、音訊停止、部分紀錄、CSV、viewport、離線測試；尚未成功執行，可能仍須調整。

## 仍需處理後才建議發布
- 逐項完成全部模式、真實音訊路由與中斷測試，確認所有輸出限制、計時及動畫。
- 執行 iOS/Android 實機、鍵盤/螢幕閱讀器、全站響應式及視覺確認。
- 舊版備份完整 round-trip（目前僅還原基本紀錄）；額外的症狀/用藥日誌及獨立正式 dB HL 圖尚未實作。
- 完整累積音訊安全評估、專業風險審查。-27 dBFS 是工程限制，非聲壓安全門檻。
- 驗證實際聲道與訊號，確認無聲回應不被誤判。本文不是臨床或法規驗證。
