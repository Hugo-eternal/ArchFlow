# ArchFlow 測試（V2）

鎖定 V2 的行為：`legacy/app.*.html`（引擎＋殼層＋補丁）與打包後的 `index.html`。V3 重構的測試只在 `v3-refactor` 分支。

## 指令

| 指令 | 內容 |
|---|---|
| `npm run v2:check` | 完整驗證：補丁區塊、中英結構、打包、單元＋golden、E2E（見 CLAUDE.md「每完成一項」） |
| `npm run test:legacy` | Vitest：`tests/legacy/unit`、`tests/legacy/golden` |
| `npm run test:legacy:e2e` | Playwright：`tests/legacy/e2e`，對 `index.html` |

Playwright 一律 `--trace off`。不要執行 `playwright install`；`@playwright/test` 版本已對齊環境內建的瀏覽器。

## 目錄

| 目錄 | 內容 |
|---|---|
| `tests/legacy/unit/` | 引擎與補丁的行為（含 `QUIRK:` 與 `KNOWN_LOSS`） |
| `tests/legacy/golden/` | 黃金測試：每種設計一個固定專案，比對摘要、面板與 SVG 匯出 |
| `tests/legacy/e2e/` | 經殼層的真實操作 |
| `tests/golden/` | 黃金資料：`<type>/project.json`、`<type>/__snapshots__/`，以及 `golden.js` 小工具 |
| `tests/helpers/` | `load-app.js`：在 Chromium 載入 `legacy/app.<locale>.html` 並呼叫引擎函式 |

## 模組標註

每個測試檔第一行寫 `// module: <模組> — 說明`（可列多個，逗號分隔），例如 `core`、`io`、`export`、`designs:power`。

## 為什麼單元測試也要開瀏覽器

V2 引擎在 jsdom 裡載入不會結束（依賴版面量測與計時器補丁），所以 `tests/helpers/load-app.js` 在 Vitest 中啟動 Chromium：

```js
const app = await openApp();                 // 或 openApp({ locale: 'en' })
await app.createProject('function');         // 與啟動畫面相同的建立方式
const ps = await app.eval((a, b) => findPath(a, b, []), {x: 0, y: 0}, {x: 100, y: 50});
await app.close();
```

載入方式比照正式版：注入 `index.html` 內嵌的思源黑體（版面不受系統字型影響），並從空白 `file://` 頁面以 `setContent` 載入（同 iframe srcdoc；`about:blank` 會讓流程圖編輯器讀不到 localStorage）。

## 黃金測試規則

- `project.json` 第一次執行時由測試中的 `bootstrap` 從內建範例產生並提交；之後一律經 `#file` 載入這份固定檔，不再重新產生。要重建就刻意刪掉它。
- 快照用 Vitest `toMatchFileSnapshot`。SVG 以「結構」比對（元素、文字、座標取 0.5 px），原始 `.svg` 另存供人工檢視。
- **只有刻意的行為修正才可以更新快照**：`npx vitest run -c vitest.legacy.config.js tests/legacy/golden -u`，並把修正寫入 `CHANGELOG-V2.md`。不得為了讓測試通過而改黃金檔。

## QUIRK 與 KNOWN_LOSS

測試名稱以 `QUIRK:` 開頭、或 `io.roundtrip.test.js` 中的 `KNOWN_LOSS`，代表鎖定的 V2.10.1 既有行為。修正時同步改這些測試並寫入 `CHANGELOG-V2.md`。

## iframe 內的下載與剪貼簿

- 殼層的「儲存」「匯出」可用 Playwright `download` 事件攔截；但檔名會被 Chromium 報成 `download`（blob 來源為 `null`），因此 E2E 另外掛勾 `HTMLAnchorElement.prototype.click` 取得程式要求的檔名。
- 時序／流程圖編輯器（巢狀 srcdoc iframe）的下載抓不到 `download` 事件：在該 iframe 內暫時掛勾 `URL.createObjectURL` 與 `HTMLAnchorElement.prototype.click`（見 `tests/legacy/golden/flowchart.test.js` 的 `runExport`）。
- 剪貼簿（時序表、Mermaid）以替換該 iframe 的 `navigator.clipboard` 取得內容。
