# 專案交接（life-dial｜生活神算）

## 目標與使用情境
跨世代過年圍爐、尾牙與朋友聚會用的單機傳看／投影幕盲估轉盤遊戲。2～8 位玩家或隊伍輪流撥動實體機械棘輪轉盤盲估生活實物規格，掀牌揭曉紅線答案與誤差百分比，加冕「生活神算王」。

## 使用者已確認的偏好、專案例外及原因
- 首版標記為 `v001 · Beta`（2026-12-25 全程自主授權建立並發布）。
- 語言：完整繁體中文（`zh-TW`）與英文（`en`）遊玩介面＋18 語系系統殼與 `tools/directory-names.json`；其他語系遊玩內文暫回落至英文，待 Beta 轉正前再補齊。
- 題庫策略：內建 88 題不易隨物價通膨過時的物理／日常規格／飲食淨重／運動標準／世界工程常識；並在「？」內建「貼上自訂題目清單」（`題目 | 答案 | 單位 | 最小值 | 最大值`）。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js` / `game-data.js`：主程式、暖象牙精密儀器視覺、高解析 Canvas 棘輪轉盤、WebAudio 合成音效與 88 題雙語題庫。
- `locales.js`：18 語系系統殼。
- `sw.js` / `site.js` / `download.js` / `versions.js` / `version.js`：雙軌更新快取（瀏覽器自動／安裝手動）、GoatCounter 正式站統計、離線單檔下載、歷史版本按需載入。
- `offline.html`：由 `tools/offline.mjs` 產出的單檔離線版（含 MIT LICENSE、feedback 與 moreApps 白名單連結）。
- `localStorage` 鍵：`life-dial:setup:v1`（含 `schemaVersion: 1`）、`life-dial:custom:v1`、`language`。

## 本機預覽、測試、建置及發布指令
- `node tools/prepare-preview.mjs`
- `node --test tools/verify.mjs`
- `node tools/preview.mjs 4173`
- `node ../webapp-kit/tools/stability-lint.mjs life-dial`
- `node ../webapp-kit/tools/stability-smoke.mjs life-dial`

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/life-dial`（PUBLIC，`main` 分支，Pages 來源 `main` 根目錄，`https_enforced: true`）
- 正式網址：`https://peterkuo.github.io/life-dial/`
- 發布提交（`v001 · Beta` 原始碼與離線檔）：`6bc469410afc532280262a138e67faea2d06c6c5`
- Pages 部署狀態：`built`（對應提交 `6bc469410afc532280262a138e67faea2d06c6c5`）
- 公開目錄投遞佇列：已投遞（`directory_queue` `id: 12`, `status: pending`, `url: https://peterkuo.github.io/life-dial/`, `version: v001`）
- Local 清單登記：已執行 `catalog.mjs --add life-dial "生活神算"`（`--refresh` 因 4417 服務當下未啟動回報 `fetch failed`，可於服務啟動後重整）。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：13/13 PASS（含 18 語系殼、88 題雙語題庫、離線單檔、`sw.js` 一致性、`feedback` 與 `moreApps` 白名單、GoatCounter 範圍與隱私隔離）。
- `node tools/stability-lint.mjs life-dial --strict`：PASS（0 error, 0 warn）。
- `node tools/stability-smoke.mjs life-dial`：PASS（5/5 gates）。
- 深度端到端 CDP 自測（Edge headless）：PASS（`zh-TW`/`en`/`de`/`ar` RTL 桌機 `1280x800` 與手機 `390x844` 零水平溢位、3 題完整流程、隱藏他人交棒彈窗、SVG 尺規揭曉、自訂題庫匯入與重載留存、`file://` 實開 `offline.html`，0 console.error / 0 pageerror）。
- 正式站驗證（經官方 GitHub Pages Anycast IP `185.199.108.153` 驗證，註記本機 DNS 當下將 `peterkuo.github.io` 異常解析至 `202.39.62.156` 導致預設連線逾時）：`/`、`version.js`（`v001`）、`offline.html`（188,826 bytes）、`icons/app-512.png`（50,040 bytes）、`history/index.json`（`[]`）皆回傳 `200 OK`。
- 實機待測：iPhone Safari / Android Chrome 的棘輪轉盤觸控震動與 WebAudio 音效喚醒。

## 已知限制與下一步
- Beta 期僅提供 `zh-TW` / `en` 兩語遊玩題目與 UI（系統殼已備 18 語系），未來轉正可補齊多語題庫或 AI 翻譯。
- 目前 GitHub OAuth Token 未包含 `workflow` scope，故首版未推送 `.github/workflows/verify.yml`（本機已完整驗證 `verify.mjs`、`stability-lint`、`stability-smoke` 與端到端 CDP）。
- 建議未來改版時留意 `webApps` 目錄批次 `flush` 是否順利收錄 `life-dial`（佇列 #12）。
