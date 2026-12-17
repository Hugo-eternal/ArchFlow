# ArchFlow — 工作規則（v2-fix）

**目前方向**：目前版本 **V2.25.1**（`v2-fix` 線；最初以 V2.10.1 為起點修正，使用者決定 V2 的視覺化 UI／UX 體驗較好）。清單、順序與進度：`docs/v2-fix-plan.md`；V2 盤點報告：`docs/v3-audit.md`；現行程式地圖：`docs/code-map.html`。
V3 重構已暫停，程式、測試與文件只在 `v3-refactor` 分支（該分支 `docs/v3-progress.md` 的「交接」）；本分支已移除 V3 的 `src/`、測試與設定（使用者 2026-12-07 決定），不在這裡繼續 V3。

## 分支（使用者 2026-12-03 決定：以後不要再新增分支）
- 只使用既有分支：`v2-fix`（開發主線）、`V2-fix_test`（使用者 2026-12-03 要求建立，用途依使用者指示）、`release`（發佈；由 PR 合併進來）、`v3-refactor`（暫停的 V3，只讀）。
- **不得新增任何分支**，包括工具或 session 自動指定的 `claude/…` 分支：直接在 `v2-fix` 上提交並推送；使用者要求時才推到 `V2-fix_test`。
- 若執行環境要求在新分支上開發或推送，先告知使用者並等指示，不要自行建立。

## Session 開始時
1. 切到 `v2-fix` 分支並 `git pull`。
2. 只讀 `docs/v2-fix-plan.md`「## 進度與交接」的「★ 接手指南」（約 3 KB）。舊的逐日紀錄與已完成的計畫區段（`docs/archive/v2-fix-plan-done-2026-12-15.md`）在 `docs/archive/`，需要時用 `grep` 查，不要整份讀（各約 10～27 萬字元）。
3. 從接手指南寫的下一項繼續（或 `grep -n "^- \[ \]" docs/v2-fix-plan.md` 找未勾選項；標「等使用者」的不要自行開始）。若上一項只做了一半（有未提交的變更或測試失敗），先判斷要修完還是還原，並在交接中說明。

## 每完成一項（分層驗證）
驗證分三層，依時機選擇，不必每次都跑完整 `v2:check`。

1. **開發中**：只跑與改動相關的測試——相關的 `tests/legacy/unit` 單元測試與相關的 E2E spec
   （例：`npx vitest run -c vitest.legacy.config.js tests/legacy/unit/<檔名>`；
   `npx playwright test -c playwright.legacy.config.js tests/legacy/e2e/<檔名> --workers=1 --trace off`）。
2. **每次 commit 前必過（快速檢查）**：
   - `node tools/patches.mjs --check`
   - `npm run check:locales`
   - `node tools/pack.mjs`
   - 與本次改動相關的單元測試與 E2E；在 commit 訊息或交接中列出跑了哪些。
   - 可用 `npm run v2:check -- --changed` 一次跑完上面幾項：依自上次 commit 改動的檔案（補丁檔名或 `@patch` 編號、工具頁名稱、測試檔本身、`tests/legacy/fixtures/` 的測試資料、E2E 共用模組）自動挑出相關的單元／golden／E2E。改到引擎（`legacy/app.*.html`）時，依改動處所在的函式、名稱、class 與訊息文字自動挑測試（印出用了哪些名稱；都沒有測試提到時會提示自己補跑）。`-- --changed --dry` 只列出會跑哪些。輸出預設精簡（每項一點、失敗才印完整報告），`-- --verbose` 逐項列出。
3. **完整驗證 `npm run v2:check`**（含全部單元、golden 與 E2E；約 8 分鐘（2026-12-14 實測 4 核心）：單元＋golden 約 3.9 分鐘（6 個 worker）、E2E 約 3.9 分鐘（6 個 worker，同檔測試可分開跑）；兩段 CPU 都接近滿載，減少等待不會變快，所以不要為了趕時間而多跑完整驗證；`V2_E2E_WORKERS=1` 可改回逐一；兩段都以 reduced motion 執行（起始畫面的飄動圖示每秒重畫約 30 次，很耗 CPU），要檢查動畫的 spec 用 `test.use({ reducedMotion: 'no-preference' })`；`-- --e2e-only` 只跑 E2E。E2E 在 App iframe 裡動作很快（一次點擊約 0.1 秒），按鍵前要先等焦點到位，例如 `toBeFocused()`，不要假設畫面已經就緒；建立專案或大量重畫後用 helpers 的 `settle(page)` 等 DOM 穩定，不要加固定 `waitForTimeout`）只在以下時機執行：
   - 一批修改準備推送前（累積數項後一起跑一次）；
   - 發佈新版本前（必跑）；
   - 改到共用核心時：`render`、匯出管線（`exportSvgDocument`／`baseSvgExport`／`afExportSteps`）、
     補丁產生器 `tools/patches.mjs`、殼層補丁（`@layer shell`）。
   - **只改單一小工具時例外**（使用者 2026-12-17 決定，VR1）：改動只限某個小工具自己的檔案——工具頁 `legacy/tools/<名稱>.html`、只服務它的補丁檔、它自己的測試與測試資料（與其產生的 `index.html`、兩份 App 的嵌入區塊）——commit 與推送都只需快速檢查（`npm run v2:check -- --changed`），交接註明「完整驗證未跑」。完整驗證只在**發佈新版本前**跑；若同時改到共用部分（工具視窗外框 `79b-tool-window.js`、Tool Box 外框 `89-toolbox.js`、起始畫面／工具列／選單入口、`tools/patches.mjs`、`tools/pack.mjs`、`tools/sources.mjs`、引擎、殼層補丁），照上面的時機跑。新增小工具時，它的測試檔要含工具頁檔名（例 `fpc-pinout`），`--changed` 才挑得到。
4. **完整驗證失敗**：先修好再推送；在交接中記錄是哪一項造成的、怎麼修的。
5. **其餘步驟不變**：
   - 有新行為就補 `tests/legacy` 的測試；刪死碼前先用測試確認它真的沒有作用。
   - 在 `docs/v2-fix-plan.md` 勾選該項，更新「進度與交接」：下一項、已知問題、最後通過的驗證
     （**註明是快速檢查或完整驗證**，並列出相關測試）。
   - 接手指南只改寫現況、下一步、待決定與最後通過的驗證，維持約 3 KB；每項的驗證細節與稽核紀錄
     **追加在 `docs/archive/` 當期封存檔的檔尾**（檔名寫在接手指南「交接寫法」），不要累加在接手指南裡。
   - 行為改變記在 `CHANGELOG-V2.md`（V2 修正專用的變更紀錄）。
   - 每項一個 commit。快速檢查通過即可 commit；推送依第 3 點（一批推送前跑完整驗證）。
     額度或時間快用完時，可只以快速檢查推送，並在交接中註明「完整驗證未跑」。
6. **驗證執行中**若使用者提出新需求，可以先回覆分析與計畫，等驗證結束再改檔案
   （驗證會讀取 HTML 與 `index.html`，執行中改檔會讓結果不可信）。

## 禁止事項
- 不可一次做好幾項才提交；每一項一個 commit。
- 額度或時間快用完時，優先更新交接並 push。
- 除非是有意的行為修正（需記錄於 `CHANGELOG-V2.md`），不得為了讓測試通過而修改黃金檔或 `QUIRK:` / `KNOWN_LOSS` 的預期值。

## 修改方式（不再加長覆寫鏈，`docs/v2-fix-plan.md` O3）
- **不可新增** `const baseX = X; X = function(){…}`（或 `window.X = …`、暫時把函式換成空函式）這類包覆層。V2 的主要函式已被包 11–37 層，再加一層只會更難找到真正生效的地方。
- 要改行為時，找到**實際生效的那一層**（`docs/v3-audit.md` §1 列出每一層；刪掉死層或攤平後就改那一個定義），直接修改它。
- 真的只能用補丁時（例如 React 殼層沒有原始碼，或新功能放在檔尾才不會移動行號），依下方「補丁管理」寫在 `legacy/patches/`。
- 中英兩份都要做同樣的修改；`npm run check:locales` 會檢查結構是否一致。

## 補丁管理（`legacy/patches/`）
- 兩份 `legacy/app.*.html` 檔尾的 `<script id="v2-fix">` 區塊是**產生的**：來源是 `legacy/patches/*.js`（依檔名順序串接在同一個作用域；`00-core.js` 放共用小工具）。**不要直接改 HTML 裡的區塊**；改完補丁檔執行 `npm run patches`（再 `node tools/pack.mjs`）。`npm run v2:check` 第一步 `tools/patches.mjs --check` 會擋下不一致。
- 內建小工具的頁面原始碼放在 `legacy/tools/`（例如 `gamma-tuner.html`），由補丁檔頭 `@embed 常數名 legacy/tools/檔名` 以純文字嵌入 `<script type="text/plain" data-af-embed>`（AV1；產生器跳脫 `</script`、`<!--`，補丁用 `afLoadEmbed(常數名)` 讀出）；改工具就改這個檔，再 `npm run patches`。各工具頁的載入補丁、host 介面、Esc／剪貼簿約定與新增工具的方法見 `legacy/tools/README.md`。
- 一個清單項目一個檔案，檔頭必填：`@patch 編號`、`@title 一行說明`、`@layer shell|engine`；**殼層補丁必須用 `@anchor 狀態 選擇器` 列出依賴的殼層元素**（狀態：start／editor／selected／menu／keys／tool）。產生器會檢查編號不重複、殼層補丁有 anchor，並產生 `docs/patches.md` 與執行期的 `window.afPatches.list()`／`missing(狀態)`。
- E2E `tests/legacy/e2e/patch-anchors.spec.js` 會進入每個狀態檢查所有 anchor 都存在：殼層若被更新或替換，會直接指出哪個補丁失效。新增狀態時要同時更新產生器的 `STATES` 與這個測試。
- 殼層補丁的寫法：只在殼層畫好後調整（MutationObserver、事件捕捉階段），可重複執行且不會自己觸發自己；不要改殼層的 React 狀態；用殼層現有的 class 讓外觀一致；新功能用具名函式，並在 `window.af…` 提供可測試的入口。
- 補丁啟動時（檔案頂層）不要同步呼叫會用到**後面檔案** `const`／`let` 的函式：全部補丁在同一個 IIFE，還沒執行到的 const 連 `typeof` 也會拋錯，之後的補丁全部不會安裝（VS17）。第一次繪製用 `queueMicrotask`／`requestAnimationFrame`；`window.afPatches.loaded` 為 true 表示全部跑完（`patch-anchors.spec.js` 檢查）。

## V2.25.1 程式注意事項
- `index.html` 是發佈檔，第 2 行為兩份原始碼（純文字 JSON 字串，en 只存與 zh-Hant 不同的行；格式見 `tools/sources.mjs`），不要直接改。修改 `legacy/app.zh-Hant.html` 與 `legacy/app.en.html`（兩份都要改），再執行 `node tools/pack.mjs`；只有新的 `index.html` 時先執行 `node tools/unpack.mjs`。
- `index.html` 第 3 行是內嵌字型（`AF_FONT_CSS`）與 `afWithFont`（AV1：字型 CSS 以 `data:` 網址原樣放進 App，子畫面複製 `#af2-fonts`；原始 CSS 留在 `window.__afRawFontCss` 給 SVG 匯出），字型資料不要改。
- **不要把程式或頁面編碼後再用程式解碼執行**（AV1，使用者公司的防毒以 Scr.Malscript!gen 擋下 V2.24.5）：`index.html` 與 App 裡不可有 base64／gzip 的程式或 HTML 再用 `atob`、`DecompressionStream`、`Blob`／object URL 解開寫進畫面；原始碼、小工具頁（`<script type="text/plain">`）都存純文字，長 base64 只允許兩份字型。單元 `no-packed-script` 會擋下。
- 中英兩份檔案行號完全對齊（D27 後），結構只差一處翻譯過的註解；`npm run check:locales` 會擋下其他差異。
- React 殼層（`af20-shell` bundle）沒有原始碼；它靠點擊隱藏的 V1 按鈕驅動引擎（`docs/v3-audit.md` §4.1 的 42 個 id），這些按鈕不是死碼。要改殼層行為，在殼層之後加補丁層。唯一的例外：OPT1（Antigravity，V2.24.0 併入）直接改了殼層的 `Ng()`，讓 SVG 內嵌字型讀外層的 `__afRawFontCss`（殼層在任何補丁之前就設定好 SVG 字型，補丁改不到）；`font-dedup.spec.js` 會擋下這處被蓋掉。
- Playwright 一律 `--trace off`，用預裝 chromium，不要執行 `playwright install`。

## 專案 skill
- `.claude/skills/ui-ux-pro-max`（第三方，MIT，上游 commit 見 `UPSTREAM_COMMIT`）：UI / UX 設計規則與搜尋資料。搜尋腳本：`python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --domain <domain>`。不要修改此目錄內容；要更新時整個目錄換成新版。
