# life-dial（生活神算・盲估轉盤）專案規範

- 使用繁體中文（台灣）溝通與記錄交接；公開介面預設英文、支援完整繁體中文（`zh-TW`）與英文（`en`）遊玩文字，並保留 18 語系系統殼與 `tools/directory-names.json`。
- 獨立 Git 儲存庫（`main` 分支，GitHub Pages 來源為 `main` 根目錄），不可於 `C:\projects\webApp` 根目錄初始化 Git。
- 視覺美學嚴守 `../webapp-kit/docs/TASTE.md`：暖象牙儀器紙面、炭黑高對比刻度、朱紅游標指針紅線、等寬不抖動數字、統一線條感內嵌 SVG，禁用廉價 emoji 當主介面圖示與浮誇霓虹。
- **Beta 標記**：首版為 `v001 · Beta`（依 `publishing.md` 沿用三位數版號，頁首低調顯示 `v001 · Beta by TaiOne`）。
- 100% 純靜態零外部執行期 CDN；音效皆為純 WebAudio API 合成（`visibilitychange` 暫停、`pagehide` 關閉釋放）；統計僅限正式站 `https://peterkuo.github.io/life-dial/` 的 GoatCounter 端點。
- 「？」說明頁底部保留低調意見回饋連結（`https://peterkuo.github.io/webApps/feedback/?app=life-dial&...`）與 `moreApps` 連結，且列入 `tools/history.mjs` 與 `tools/verify.mjs` 的精確白名單。

## 常用指令

```powershell
# 準備預覽版號並重建 offline.html
node tools/prepare-preview.mjs

# 執行完整靜態與離線單檔驗證
node --test tools/verify.mjs

# 啟動本機預覽
node tools/preview.mjs 4173

# 檢查圖示生成（需修改圖示時）
node tools/icons.mjs

# 共用庫靜態與無頭煙霧檢查（於 ../webapp-kit 執行）
node tools/stability-lint.mjs life-dial
node tools/stability-smoke.mjs life-dial
```
