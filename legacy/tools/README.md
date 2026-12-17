# legacy/tools：小工具頁面

這裡每個 `.html` 都是一個完整、可單獨開啟的頁面，放進工具視窗的 iframe（`srcdoc`）執行。要改工具就直接改這裡的檔案，再執行：

```bash
npm run patches
```

```bash
node tools/pack.mjs
```

補丁產生器會依補丁檔頭的 `@embed 常數名 legacy/tools/檔名`，把頁面以純文字存進 App 裡不會執行的 `<script type="text/plain" data-af-embed="常數名">` 區塊（OPT3 起延後讀取；AV1 起不再 gzip＋base64，公司防毒會把解碼後執行當成惡意程式），頁面裡的 `</script>`、`<!--` 由產生器自動跳脫（`embedEscape`），不必自己處理。頁面在第一次開啟時才讀出：補丁用 `afLoadEmbed(常數名)`（Promise）取得內容，已讀過的可用 `window.afEmbeds.get(常數名)` 同步取得；`window.afEmbeds.names()` 列出全部。

## 頁面一覽

| 檔案 | 工具 | 載入的補丁 | 視窗 | host 物件（`window.parent.…`） | 測試掛鉤 | 主要測試 |
|---|---|---|---|---|---|---|
| `edid.html` | EDID Generator | `55a-tool-pages.js` | 殼層 | `afEdidHost` | `window.__edid` | `edid-hex-import.spec.js`、`tool-windows.spec.js` |
| `hex.html` | Hex/Bin Editor & Compare | `55a-tool-pages.js`（未匯出提醒：`55b-hex-tool.js`） | 殼層 | `afHexHost` | `window.__hex` | `hex-tool.spec.js`、`tools.spec.js` |
| `pattern.html` | Pattern Generator | `55a-tool-pages.js` | 殼層 | `afPgHost` | `window.__pg` | `tool-windows.spec.js` |
| `gamma-tuner.html` | Gamma Tuner | `80-gamma-tuner.js` | `toolWindow()` | `afGammaHost` | — | `gamma-tool.spec.js`、`gamma-vlc-order.spec.js` |
| `fpc-pinout.html` | FPC Pinout Planner（FP1，原 PinBridge） | `80b-fpc-pinout.js` | `toolWindow()` | `afFpcHost` | `window.afFpcPinout` | `fpc-pinout.spec.js` |
| `pcb-trace-width.html`、`resistor-divider.html`、`unit-converter.html`、`delay-softstart.html`、`lcd-bandwidth.html`（TB12）、`tddi-touch.html`（TB13；兩者的原版在 `vendor/toolbox/`） | Tool Box 的小應用 | `89-toolbox.js` | `toolWindow()` | `afToolboxHost` | — | `toolbox*.spec.js` |
| `rsi-bom.html` | RSI BOM Converter（RB 系列重做，RB3 起由 App 使用；頁面前面會插入 App 的字型 `#af2-fonts`） | `55a-tool-pages.js` | 殼層 | `afRsiHost` | `window.__rsi` | `rsi-bom-page.spec.js`（單獨開啟）、`rsi-bom.spec.js`（在 App 裡；兩者都對舊版的標準答案）、`rsi-bom-manage.spec.js`（RBA 規則管理）、`rsi-bom-checks.spec.js`（RBB BOM 檢查）、`rsi-bom-format.spec.js`（RBD 輸出格式）、`rsi-bom-compare.spec.js`（RBC 版本比對） |
| `fishbone.html` | 魚骨圖**編輯器**（不是小工具） | `56d-fishbone-frame.js` | 編輯區 | `afFishHost` | — | `fishbone*.spec.js` |

- **RSI BOM Converter**：`rsi-bom.html` 是重做的頁面（RB3 起取代殼層裡的 React bundle；`vendor/rsi-bom/` 只留作參考）。測試用 BOM 與舊版的標準答案在 `tests/legacy/fixtures/rsi-bom/`（`make.py` 產生）；改轉換或輸出後兩個 spec 都要過，標準答案只在有意改變行為時更新（`RSI_GOLDEN_UPDATE=1` 只對 `rsi-bom.spec.js` 有效，並記在 `CHANGELOG-V2.md`）。
- `vendor/toolbox/` 保留 Tool Box 移植來源的原版（LCD 介面頻寬計算、TDDI 觸控設計評估），只作參考與黃金資料來源（`tests/legacy/fixtures/<名稱>/make.mjs` 產生 `golden.json`），不要改。
- Tool Box 的小應用可定義 `window.afToolSummary()` 回傳一行結果，Tool Box 的「填入方塊」會用它（TB12 起）。
- `vendor/tools/` 保留 V2.10.1 的 EDID、Hex、Pattern 原版，`vendor/rsi-bom/` 保留 RSI BOM Converter 原版，只作參考，不要改。
- Pattern Generator 的程式是原廠壓縮過的 bundle；它的 HTML 與 CSS 可以照常修改。
- **FPC Pinout Planner**（`fpc-pinout.html`，FP1）：唯一的原始碼（不再另外維護單獨的 PinBridge 檔）。
  - 文字：程式裡的中文字串都包成 `tL('…')` 或 ``tL`…${x}…` ``，中文原文就是鍵；英文模式依標籤切段（文字、屬性值各一段，去掉前後空白），逐段查檔頭的 `L_EN` 字典；樣板的鍵是各段以 `{0}`、`{1}`… 接起來。靜態 HTML 由 `lTranslateDom()` 翻譯文字節點與 title／aria-label／placeholder／data-tip／alt。新增或修改中文字串時，要在 `L_EN` 補上對應的段（`fpc-pinout.spec.js` 檢查英文畫面沒有中文、`afFpcPinout.missing()` 為空）。
  - 語言：`LANG` 在載入時決定；`afSetLang` 先寫自動暫存再重新載入頁面，載入後自動接回專案。
  - 專案檔 `.fpcpin.json`（`format: 'fpc-pinout-planner'`）；自動暫存在頁面自己的 IndexedDB（`fpc-pinout-planner`），首頁提供「繼續上次的專案」。
  - 測試用的 pad 座標表 `tests/legacy/fixtures/fpc-pinout/pads.xlsx` 是虛構的（`make-pads.py` 產生），不要放真實的廠商資料。

## 頁面約定

- **host 物件**：頁面用 `window.parent.af…Host` 和 App 溝通，取不到時（單獨開啟頁面）要能照常運作。
  - `lang`：`'zh'` 或 `'en'`，決定頁面一開始的語言。
  - `close()`：關閉工具視窗。
  - `toast(text)`：殼層的提示（只有殼層視窗的工具有）；沒有時用頁面自己的提示。
- **語言切換**：Tool Box 的小應用與 FPC Pinout Planner 可以定義 `window.afSetLang(lang)`，App 切換語言或打開視窗時會呼叫。
- **Esc**：頁面自己的對話框或選單開著時，Esc 只關它，並 `preventDefault()`；否則 App 會把 Esc 當成關閉工具（`20-tool-esc.js`、`toolWindow()`）。
- **剪貼簿**：所有工具 iframe 都有 `allow="clipboard-read *; clipboard-write *"`。從 file:// 開的 srcdoc 頁面需要 `*`，只寫 `clipboard-read; clipboard-write` 會被瀏覽器擋下（EX1、HX13、TL1）。複製仍建議保留後備方法（隱藏 textarea＋`execCommand('copy')`）。
- **不連網**：ArchFlow 是單一離線 HTML，頁面不能載入外部資源（字型、CDN、圖片網址）。
- **狀態**：視窗關閉後 iframe 會留著，再打開時保留原本的輸入。

## 修改方式

- 改頁面就直接改這裡的檔案。**不要**再用 `frameSrcFix` 修補工具頁：它只給沒有原始碼的流程圖與上電時序編輯器使用。
- 有新行為就在對應的 E2E 補測試，並確認舊版會失敗（暫時換回 `git show HEAD:legacy/tools/檔名`）。`npm run v2:check -- --changed` 會依檔名（例如 `hex`）挑出提到它的測試。
- 中英文都在同一個頁面裡（`T('中文', 'English')` 之類），兩份 `legacy/app.*.html` 共用同一份頁面。

## 新增一個工具

- **小計算**：優先放進 Tool Box。頁面放在這裡，在 `89-toolbox.js` 加一行 `@embed`，再在 `TOOLBOX_APPS` 加一筆。
- **獨立的大工具**：仿照 `80-gamma-tuner.js`，用 `79b-tool-window.js` 的 `toolWindow({ id, cls, build })` 建視窗。它已處理遮罩、點背景與 Esc 關閉、焦點回原處、底下畫面 inert，以及 iframe 的剪貼簿權限。
  - 還要加起始畫面卡片與上方列按鈕（見 80 的 `gammaTiles`）。
  - 在 `43-editor-tools.js` 的工具選單加入口。
- **殼層原有的工具**（EDID、Hex、Pattern）：頁面在 `55a-tool-pages.js` 的 `TOOL_PAGES`，以 iframe 的 title 對應；殼層的 `G4` 也透過 `window.afToolPages.page(title)` 取頁面（TL4）。
