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
- 儲存庫：`https://github.com/peterkuo/life-dial`（`main` 分支，Pages 來源 `main` 根目錄）
- 正式網址：`https://peterkuo.github.io/life-dial/`
- 狀態：待初始化與發布。

## 已測項目與結果、實機待測項目
- 待執行本機驗證與無頭煙霧測試。
- 實機待測：iPhone Safari / Android Chrome 的棘輪轉盤觸控震動與 WebAudio 音效喚醒。

## 已知限制與下一步
- Beta 期僅提供 `zh-TW` / `en` 兩語遊玩題目與 UI（系統殼已備 18 語系），未來轉正可補齊多語題庫或 AI 翻譯。
