# FFXIV 無人島工坊求解器（繁體中文版）

幫你算出 FINAL FANTASY XIV 無人島「開拓工坊」每週收益最高的生產計畫。

**網站：** https://cxzzsf0896753245657-hue.github.io/ffxiv-island-workshop-tw/

## 功能

- **一鍵排班**：自動算出本週收益最高的排法；「兩週一起排」同時排好本週與下週
- **需求趨勢自動更新**：開啟網頁與每週二 16:00（台北時間）重置後，自動套用本週的內建趨勢
- **單日求解**：自訂工坊氣勢、需求與停用產品，列出最佳佇列組合
- **貓耳小員的請求**：上傳或貼上遊戲截圖即可自動辨識三樣請求產品（在瀏覽器內以 Tesseract.js 辨識，圖片不會上傳），並優先排入
- 產品、材料名稱與遊戲用語依繁中服遊戲資料
- 深淺色主題、手機版面

## 與原版的差異

本專案改自 [ffxiv-cyou/ffxiv-island-sanctuary-craftwork](https://github.com/ffxiv-cyou/ffxiv-island-sanctuary-craftwork)（原站 https://island.ffxiv.cyou ），主要修改：

- 求解加速：精確剪枝（結果與原版完全一致，見 `mji-craftwork/tests/prune_equivalence.rs`）、無配置模擬、多個 Web Worker 平行計算
- 整週求解改用當天實際工坊氣勢；修正快取在加成不同時重用錯誤結果的問題；修正扣除成本時的數值下溢
- 每週自動套用需求趨勢、兩週一起排
- 介面重新設計、繁中服官方名稱

## 本機開發

需要 [Rust](https://rustup.rs)（含 `wasm32-unknown-unknown` 目標）、[wasm-pack](https://rustwasm.github.io/wasm-pack/) 與 Node.js 20。

```bash
cd web
npm ci
npm run dev          # 開發伺服器
npm run build-only   # 輸出到 web/dist
```

求解器測試：

```bash
cd mji-craftwork
cargo test --release --test prune_equivalence
```

## 部署

推送到 `main` 分支後，GitHub Actions 會自動執行測試、建置並部署到 GitHub Pages（`.github/workflows/deploy.yml`）。

## 授權與聲明

- 求解器核心（`mji-craftwork`）依 Apache License 2.0 授權，見 `mji-craftwork/LICENSE_APACHE`。
- FINAL FANTASY XIV © SQUARE ENIX CO., LTD. All Rights Reserved. 本專案為玩家自製工具，與 SQUARE ENIX 無關；遊戲圖片與資料版權屬於 SQUARE ENIX。

## 無人島資訊

- **動物時鐘**：艾歐澤亞時間、無人島天氣預報，以及稀有動物下一次出現的倒數
- **採集地圖**：每樣採集素材的主要範圍與需要的開拓工具，也能顯示動物位置
- **開拓攻略**：開拓等級經驗值、建築與地標材料、遠征探索素材（取自繁中服遊戲資料）

採集範圍與稀有動物出現條件參考 [wrd.ffsusu.com](https://wrd.ffsusu.com/) 整理的資料。
