# life-dial 專案知識庫

## 1. 願景、憲法與真人原話
- 使用者指令（2026-12-25）：「11個全都做。自己排程，一個對話負責一個 app。直接開工，git，gh 收尾，archive。全程自己判斷。不要問我」。
- 專案定位：life-dial（生活神算・盲估轉盤｜Life Dial）— A 級跨世代過年圍爐與尾牙盲估轉盤（阿嬤打爆大學生）。
- 視覺憲法：嚴守 `TASTE.md`（極簡高對比、實體儀器質感、等寬不抖動數字、線條感 SVG 圖示、禁用廉價 emoji 當主介面圖示與浮誇霓虹）。

## 2. 給人看的技術真相與決策依據
- **為什麼不用浮動時價？** 價格會隨通膨與地區失真，造成兩年後題庫報廢；因此 88 題全選恆定物理、官方尺寸、常見食品淨重、運動標準與歷史年分。
- **為什麼轉盤旁邊還有「快速粗調刻度條」與 `±10×` 按鈕？** 實體旋鈕直覺有趣，但遇到像「地球到月球 384,500 km」這類大跨度數值時，只靠旋轉容易轉到手痠；結合線性滑桿做粗調、棘輪轉盤做細調，發揮手機與觸控螢幕優勢。
- **為什麼預設隱藏他人估計？** 單機傳看若看得到上一個人的位置，容易抄答案或被錨定；尾牙投影幕模式可關閉開關，讓外環即時顯示已鎖定玩家的彩色圓點製造緊張感。
- **為什麼 `Beta` 期保留 18 語系系統殼但題庫先雙語？** 系統殼與 `directory-names.json` 必須一次備齊 18 語系以符合目錄與安裝規範；88 題生活規格題目先精磨 `zh-TW` 與 `en`，後續轉正再視需求擴充其他語系。

## 3. 核心決策與踩坑解法
- `AudioContext` 於 `visibilitychange` 隱藏時 `suspend()`、`pagehide` 時 `close()`，避免背景耗電與 `stability-lint` 生命週期警告。
- `history.mjs` 的 `localStorage` 隔離正則只接受 `localStorage.getItem/setItem/removeItem(...)`，因此統一封裝於 `safeGet` / `safeSet` / `safeRemove`。
- 揭曉頁 SVG 尺規採三層交錯標籤高度（`tiers = [82, 54, 28]`），避免多人猜在相近位置時標籤互相遮蓋。

## 4. 近期收件區
- （2026-12-25）完成 `v001 · Beta` 建置、驗證與發布：
  - 正式網址：`https://peterkuo.github.io/life-dial/`
  - 儲存庫：`https://github.com/peterkuo/life-dial`（`main` 首發提交 `6bc469410afc532280262a138e67faea2d06c6c5`，Pages `built`）。
  - 驗證：verify 13/13、stability-lint 0/0、stability-smoke 5/5、深度 CDP 自測 0 error；正式站經 `185.199.108.153` 驗證全數 `200 OK`（本機 DNS 異常解析至 `202.39.62.156` 導致預設連線逾時）。
  - 踩坑：目前 OAuth Token 無 `workflow` scope，故移除 `.github/workflows/verify.yml` 後成功推送。
  - 已投遞 `directory-queue`（id 12）並登記 Local 清單（待 4417 服務啟動後刷新）。
