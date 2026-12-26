# 專案交接（life-dial｜生活神算）

## 目標與使用情境
跨世代過年圍爐、尾牙與朋友聚會用的單機傳看／投影幕盲估轉盤遊戲。2～8 位玩家或隊伍輪流撥動實體機械棘輪轉盤盲估生活實物規格，掀牌揭曉紅線答案與誤差百分比，加冕「生活神算王」。

## 使用者已確認的偏好、專案例外及原因
- 現況版號：`v002 · Beta`（2026-12-26 依 `docs/REVIEW.md` 完成關鍵 Bug 與 Top 3 修繕；首版 `v001 · Beta` 於 2026-12-25 自主授權建立並發布）。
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
- **v002 · Beta 修繕摘要（2026-12-26 依 `docs/REVIEW.md`）**：
  - 封死盲估模式 `#turnStrip` 偷看／直接覆寫漏洞：已鎖定玩家改顯鎖頭 SVG，點擊改彈 `#reestModal` 二次確認並重設回中位數，絕不載入前手數值。
  - 手機 `#screen-play` 單屏瘦身：移除重複 `.readout-frame`（以轉盤中央 `#dialCenterVal`＋`#readoutUnit` 為唯一讀數）、防止 `@media (max-width: 480px)` `.topbar` 折行、縮緊間距與轉盤至 `228px`，並將 `#btnShareApp` 收進「？」說明頁；390×844 實測 `.topbar` 高度 53px、`#btnLockGuess` 底部 675px（一屏內免捲動、零水平溢位）。
  - 轉盤物理止檔＋自適應圈數（大跨度題不再轉十圈）＋友善刻度提示；揭曉頁 `#revealResults` 補齊與 `#revealRuler` 一致的 `#1`/`#2` 色塊玩家編號；Session 級不重複出題記憶；自訂題庫重載自動回填 `#customInput`、`computeAutoStep` 確保整數題與任意小數答案皆可精確選中；R098 Top Layer Popover Toast ＋ R099 清除自訂題庫 Undo 復原。
  - 驗證結果：`node tools/offline.mjs` 重建離線檔、`node --test tools/verify.mjs` 13/13 PASS、`stability-lint.mjs life-dial` 0 error / 0 warn、`stability-smoke.mjs life-dial` 5/5 gates PASS、Edge CDP E2E 實測（390×844 單屏、盲估防偷看、揭曉編號、自訂題庫回填與 Undo）全數 PASS。
- 歷史首版（v001）實測紀錄：13/13 verify、stability-lint/smoke、多語 RTL 與正式站 Anycast 200 OK 皆通過。
- 實機待測：iPhone Safari / Android Chrome 的棘輪轉盤觸控震動與 WebAudio 音效喚醒。

## 已知限制與下一步
- Beta 期僅提供 `zh-TW` / `en` 兩語遊玩題目與 UI（系統殼已備 18 語系），未來轉正可補齊多語題庫或 AI 翻譯。
- 目前 GitHub OAuth Token 未包含 `workflow` scope，故首版未推送 `.github/workflows/verify.yml`（本機已完整驗證 `verify.mjs`、`stability-lint`、`stability-smoke` 與端到端 CDP）。
- 建議未來改版時留意 `webApps` 目錄批次 `flush` 是否順利收錄 `life-dial`（佇列 #12）。
