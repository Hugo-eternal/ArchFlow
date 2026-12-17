# AV 系列：公司防毒誤判（2026-12-17）

使用者：「我的 archflow 被公司 scr.malscript!gen 擋下 請修改」。

## 判斷
Scr.Malscript!gen 是依手法判斷的通用偵測（不是比對已知病毒）。V2.24.5 的 `index.html` 有三處「base64 資料 → 程式解碼 → 寫進畫面執行」，與惡意網頁藏程式（HTML smuggling／packed script）的手法相同，掃描器看不到 App 內容，只看到解碼器：
1. 第 2 行 App 原始碼：gzip＋base64（AU9），`atob` → `Uint8Array` → `Blob` → `DecompressionStream('gzip')` → `iframe.srcdoc`。
2. 第 3 行字型：`atob` → `Uint8Array` → `new Blob` → `URL.createObjectURL`（OPT1，V2.24.0）。
3. App 內 10 個小工具頁：gzip＋base64 存在 `<script type="application/octet-stream">`，`atob` → `DecompressionStream`（OPT3，V2.24.0）。
無法得知公司先前哪一版沒被擋（AU9 的 1 在 V2.24.0 前就有），所以三處都改。

## 做法（AV1）
- `tools/sources.mjs`：`{"zh-Hant":{"html":…},"en":{"base":"zh-Hant","lines":N,"diff":[[i,line],…]}}`，`sourcesLine()` 把 `</script`、`<!--` 寫成 `\u003c`；`decodeSources` 仍讀 V2.14.0 base64 與 AU9 gzip 格式（unpack 舊檔）。
- `index.html` 第 7 行 `afSource`：直接取字串、en 依 diff 換行，無解碼。第 3 行 `afWithFont`：`#af2-fonts` 放原樣的字型 CSS（`data:` 網址，`font-display:swap`），`__afRawFontCss` 照舊給 SVG 匯出（殼層 `Ng()` 不變）。
- `tools/patches.mjs`：小工具頁存 `<script type="text/plain" data-af-embed>`，`embedEscape` 在 `</script`、`<!--`（含前面的反斜線）的 `<` 後多加一個反斜線，`afLoadEmbed` 去掉一個（可逆；10 頁讀回與原檔逐字相同，單元 `embeds.lazy`）。產生器拒絕含 CR／NUL 的頁面（HTML 解析會改掉）。
- 檢查（`no-packed-script`）：外層程式沒有 `atob`／`DecompressionStream`／`createObjectURL`／`new Blob`／`fromCharCode`／`eval`／`document.write`／`unescape`；原始碼是純文字；整個 `index.html` 只有兩段長 base64（兩份 woff2 字型）。
- 字型考慮過的替代：外層建立 `FontFace` 再 `document.fonts.add` 到子畫面（Chromium 可跨文件，實測 116 ms 載入），但殼層建立流程圖／上電時序子畫面時只複製 `#af2-fonts` 的 CSS 文字，要改殼層或用不可靠的時機補，沒採用。

## 代價
- `index.html` 7,518,711 → 10,185,451 bytes（約 10.2 MB）。
- 流程圖、上電時序、魚骨圖、小工具子畫面各自帶 5.7 MB 字型 CSS（OPT1 之前的做法）；E2E 的測試副本本來就改成檔案字型，不受影響。

## 仍可能被注意的地方（未改）
App 本身是純文字後會被掃描：殼層 bundle 有 `new Function`（存取引擎的 `let` 變數）與覆寫 `window.Blob`（SVG 匯出加字型）；RSI BOM／Hex／EDID 工具有檔案下載（`Blob`＋`createObjectURL`＋`a.click()`）。都是正常功能，若仍被擋需要知道防毒產品與新的偵測名稱。

## 驗證
- 快速檢查：patches --check、check:locales、pack；單元 `no-packed-script`、`smoke`、`embeds.lazy`；E2E `font-dedup`、`svg-fonts`。
- 完整驗證第一次：unit 2 失敗 — `en-quotes`（掃描 `legacy/app.*.html` 時原本只排除 `<script id="v2-fix">`；小工具頁以前是 gzip 看不到，現在是純文字，RSI BOM 頁的英文彎引號被算進來；改為同時排除 `<!-- v2-fix-embeds -->` 區塊，檢查範圍與以前相同）；`seq.repairs`「a file the app saved opens without repairs」1 秒內沒看到通知（單獨重跑 22 次 21 過、6 個同時跑 12 次全過；HEAD 8 次全過；判為偶發，與本項無關的時序）。
- 完整驗證第二次：unit＋golden 187 檔 669 個全過；E2E 478/478。

## 使用者確認
- 2026-12-17：使用者在公司電腦開 AV1 的 `index.html`（`33cde1a`）：「不再被擋」。
- 2026-12-17：使用者「發佈 V2.24.6」。版號 V2.24.5 → V2.24.6（兩份 App、package.json、package-lock.json），`index.html` 重建；完整驗證沿用 `33cde1a`（之後只有文件變更）。
