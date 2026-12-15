# ArchFlow

離線的硬體架構設計工作台：**一個 HTML 檔**，用瀏覽器打開就能畫架構圖、電源樹、專案時程、上電時序、流程圖與魚骨圖，並內建顯示器工程常用的小工具。不需要安裝、不連網、資料只留在本機。

目前版本 **V2.24.2**（變更見 [`CHANGELOG-V2.md`](CHANGELOG-V2.md)）。

![起始畫面](docs/v2-screens/start.png)

## 使用方式

1. 下載 [`index.html`](index.html)，用 Chrome 或 Edge 開啟（Firefox 113+、Safari 16.4+ 也可以）。
2. 起始畫面選第一張設計的類型與「範本／空白設計」，按「建立專案」。之後可在同一個專案再加入其他設計。
3. 「儲存」把整個專案存成 JSON 檔；「開啟」載入 JSON 繼續編輯。
4. 「匯出」產生 SVG／PNG 等檔案，放進規格書或簡報。

- **自動暫存**：編輯中的專案會自動存在瀏覽器裡（IndexedDB，保留最近 5 個時間點）。App 意外關閉後，下次開啟可以選擇恢復。自動暫存不會寫入任何檔案。
- **原地存檔**：用 Chrome／Edge 桌面版、以 http(s) 網址開啟時，第一次「儲存」會讓你選位置；之後同一個專案再「儲存」會直接覆寫那個檔案。直接雙擊 `index.html`（`file://`）時，每次「儲存」都下載一份新檔。
- **語言**：右上角切換繁體中文／English，切換時專案保留。
- **畫面寬度**：桌機用，建議 1024 px 以上；760–1023 px 時屬性面板改成可收合的抽屜。
- **快速鍵**：按 `?` 開啟目前設計的快速鍵清單；`Ctrl+K` 開啟指令面板。

## 設計類型

| 設計 | 內容 | 主要匯出 |
|---|---|---|
| 架構圖設計 | 方塊、接腳與線路（電源／訊號／匯流排），同一張圖切換功能檢視與電源檢視；元件庫、區域框、整理預覽、自動配線、圖面檢查 | SVG、PNG、可編輯 PowerPoint（.pptx） |
| 專案時程設計 | 任務與前後關係，時間軸／甘特／事件三種檢視；關鍵日期、里程碑、逾期提示 | SVG、PNG、CSV |
| 上電時序設計 | 電源軌與控制訊號的上電、斷電順序；時序圖與時序表互相同步 | SVG、PNG、複製時序表 |
| 流程圖設計 | 步驟、判斷、負責單位分欄（例如上電流程、測試流程） | SVG、PNG、Mermaid |
| 魚骨圖設計 | 問題的可能原因依分類整理，標出確認的根因（8D 報告） | SVG、PNG、CSV |

<table>
<tr><td><img src="docs/v2-screens/workspace.png" alt="架構圖：功能檢視"></td><td><img src="docs/v2-screens/power.png" alt="架構圖：電源檢視"></td></tr>
<tr><td><img src="docs/v2-screens/schedule.png" alt="專案時程：甘特"></td><td><img src="docs/v2-screens/sequence.png" alt="上電時序"></td></tr>
<tr><td><img src="docs/v2-screens/flowchart.png" alt="流程圖"></td><td><img src="docs/v2-screens/fishbone.png" alt="魚骨圖"></td></tr>
</table>

## 小工具

起始畫面下方與編輯畫面的「小工具」，不必建立專案就能用：

- **RSI BOM Converter**：BOM Excel 轉成 RSI 格式，含規則管理、BOM 檢查與版本比對。
- **EDID Generator**：由面板時序產生 EDID。
- **Hex/Bin Editor & Compare**：檢視、編輯、比對 .bin／.hex。
- **Pattern Generator**：產生面板測試圖樣。
- **Gamma Tuner**：VLC 調整、曲線比較、灰階追蹤。
- **Tool Box**：PCB 線寬、電阻分壓、延遲／緩啟動、單位換算；可改成浮動視窗，結果可一鍵填入選取方塊的備註。

## 專案結構

| 路徑 | 用途 |
|---|---|
| `index.html` | **發佈檔**。第 2 行是兩份 App 原始碼（gzip＋base64），第 3 行是內嵌字型，由工具產生，不要手改 |
| `legacy/app.zh-Hant.html`、`legacy/app.en.html` | 可讀的 App 原始碼（繁中／English，行號對齊；兩份都要改） |
| `legacy/patches/*.js` | 修正與新功能的補丁，產生到兩份 App 檔尾的 `<script id="v2-fix">`；清單見 [`docs/patches.md`](docs/patches.md) |
| `legacy/tools/*.html` | 小工具與魚骨圖編輯器的頁面，由補丁嵌入；說明見 [`legacy/tools/README.md`](legacy/tools/README.md) |
| `tools/` | 打包（`pack.mjs`／`unpack.mjs`）、補丁產生器（`patches.mjs`）、語系結構檢查、程式地圖（`code-map.mjs`）、截圖（`screens.spec.js`） |
| `tests/legacy/` | 單元、黃金檔（golden）與 E2E 測試 |
| `vendor/` | V2.10.1 內嵌的原版編輯器與工具，只作參考與測試比對 |
| `docs/` | 文件，見下方索引 |

## 開發

需要 Node.js 與 `npm install` 安裝的開發套件（Vitest、Playwright）。修改流程：

1. 改 `legacy/patches/` 的補丁（或兩份 `legacy/app.*.html`），再產生補丁區塊：

```bash
npm run patches
```

2. 重新打包 `index.html`：

```bash
node tools/pack.mjs
```

3. 提交前的快速檢查（只跑與改動相關的測試）：

```bash
npm run v2:check -- --changed
```

4. 推送一批修改或發佈前的完整驗證（全部單元、黃金檔與 E2E，約 7 分鐘）：

```bash
npm run v2:check
```

只拿到新的 `index.html` 時，先執行 `node tools/unpack.mjs` 更新 `legacy/`。

完整的工作規則（分支、每項一個 commit、補丁寫法、驗證時機）在 [`CLAUDE.md`](CLAUDE.md)。

## 分支

| 分支 | 用途 |
|---|---|
| `release` | 發佈版本，由 `v2-fix` 的發版 PR 合併進來 |
| `v2-fix` | 開發主線 |
| `V2-fix_test` | 依使用者指示使用 |
| `v3-refactor` | 暫停的 V3 重構（只讀） |

## 文件索引

| 文件 | 內容 |
|---|---|
| [`CHANGELOG-V2.md`](CHANGELOG-V2.md) | 每個版本的行為修正與新功能（開頭有版本一覽） |
| [`PRODUCT.md`](PRODUCT.md) | 產品定位、使用者、限制與原則 |
| [`DESIGN.md`](DESIGN.md) | 視覺設計系統：顏色、字級、元件 |
| [`docs/v2-fix-plan.md`](docs/v2-fix-plan.md) | 修正方針、決定紀錄、「進度與交接」（接手先讀「★ 接手指南」）與仍未完成的區段 |
| [`docs/archive/`](docs/archive/) | 已完成的計畫區段（`v2-fix-plan-done-2026-12-15.md`）、逐日交接與稽核紀錄 |
| [`docs/patches.md`](docs/patches.md) | 全部補丁的編號、說明與依賴的殼層元素（產生的） |
| [`docs/v3-audit.md`](docs/v3-audit.md) | V2 程式盤點：覆寫鏈、殼層與引擎的介面 |
| [`docs/code-map.html`](docs/code-map.html) | 程式架構地圖：各功能在哪裡、要改 X 去哪裡（資料在 `docs/code-map.data.json`，改完執行 `node tools/code-map.mjs`） |
| [`docs/parts-library.md`](docs/parts-library.md)、[`docs/lcd-module.md`](docs/lcd-module.md) | 元件庫與 LCD 模組元件說明 |
| [`docs/ax7-pptx-evaluation.md`](docs/ax7-pptx-evaluation.md) | 可編輯 PowerPoint 匯出的評估 |
| [`docs/arch-design-directions.md`](docs/arch-design-directions.md) | 架構圖優化方向（AX1–AX7 的來源） |
| [`docs/demo/`](docs/demo/) | 專案時程功能的提案 demo（關鍵日期、事件總表、甘特＋魚骨） |
| [`docs/v2-screens/`](docs/v2-screens/) | 畫面截圖（`npx playwright test -c tools/screens.config.js --trace off` 重拍） |
| [`THIRD_PARTY.md`](THIRD_PARTY.md) | 第三方授權（圖示、字型、原版編輯器） |
