# v2-fix 補丁清單（自動產生）

由 `node tools/patches.mjs` 依 `legacy/patches/*.js` 的檔頭產生，請勿手動修改。規則見 `CLAUDE.md`「補丁管理」。

- **引擎**補丁：新增或修改引擎行為，放在檔尾是為了不移動其他行號。
- **殼層**補丁：React 殼層沒有原始碼，只能在它畫好之後調整；每個都列出依賴的殼層元素（anchor），E2E `tests/legacy/e2e/patch-anchors.spec.js` 會在各狀態檢查它們都還在，殼層更新後哪個補丁失效會直接報出來。

| 編號 | 類型 | 內容 | 檔案 | 依賴的殼層元素（狀態: 選擇器） |
|---|---|---|---|---|
| CORE | 引擎 | 共用小工具：語系文字 T／tr、目前是否為功能／電源設計、是否正在輸入文字；殼層內嵌編輯器的原始碼修正清單（FRAME_SRC_FIXES） | `legacy/patches/00-core.js` | — |
| M6 | 引擎 | 設計檢視：功能檢視與電源檢視就地切換（面板＋Shift＋V）；「同時顯示電源與功能」開關（VB1） | `legacy/patches/10-view-switch.js` | — |
| B16 | 殼層 | Esc 關閉內建小工具視窗（焦點在小工具內也可以） | `legacy/patches/20-tool-esc.js` | tool: `.af2-tool-scrim:not([hidden]) [role=dialog]` |
| N2 | 引擎 | 複製、剪下、貼上（Ctrl／Cmd＋C／X／V）：方塊、元件、文字框、區域框；Ctrl／Cmd＋D 原地複製一份（FB7，不動剪貼簿）；同名方塊加序號（FB7） | `legacy/patches/30-clipboard.js` | — |
| DS3 | 殼層 | 「適合畫面」從工具列移到右下縮放控制（− 87% ＋ ⛶）；F 鍵不變 | `legacy/patches/31-zoom-fit.js` | editor: `.zoomtools` |
| AQ38 | 引擎 | 範本或檔案開啟時若因可讀縮放（75%）有內容在畫面外，畫布上方提示「還有內容在畫面外」＋「適合畫面」 | `legacy/patches/31b-offscreen-hint.js` | — |
| S2 | 殼層 | 浮動快捷列不遮住方塊、線路名稱與選取的項目：殼層定位後若有遮擋，改放到附近最空的位置 | `legacy/patches/32-selbar-placement.js` | selected: `.af2-selbar`<br>selected: `.zoomtools` |
| S3 | 殼層 | 右鍵選單加入剪下、複製、貼上（方塊、文字框、多選的方塊、空白畫布） | `legacy/patches/33-context-menu.js` | menu: `[role=menu].af2-ctx`<br>menu: `[role=menu].af2-ctx .af2-menu-item .af2-menu-label` |
| S4 | 殼層 | 快速鍵清單補上複製／剪下／貼上、多選、方向鍵移動與 Shift＋V | `legacy/patches/34-shortcut-sheet.js` | keys: `[role=dialog].af2-keys .af2-keys-grid section dl`<br>keys: `[role=dialog].af2-keys .af2-keys-row kbd.af2-kbd` |
| SQ26 | 殼層 | 專案時程：快速鍵清單只列時程有效的鍵並補上時程的鍵；右鍵選單不列「格線與對齊」；G、P、Ctrl＋A／C／X／V／D 在時程會說明而不是沒反應 | `legacy/patches/34b-schedule-keys.js` | keys: `[role=dialog].af2-keys .af2-keys-grid section dl`<br>menu: `[role=menu].af2-ctx` |
| S5 | 殼層 | 起始畫面「架構圖設計」的預覽：同一張圖上電源與訊號並行，功能檢視強調訊號線、電源檢視強調電源線與電壓電流，兩者交替 | `legacy/patches/35-start-preview.js` | start: `.af2-board .af2-board-stage`<br>start: `.af2-board figcaption` |
| AD1b | 殼層 | 選取線路時，浮動快捷列加一個「線路類型」按鈕（訊號 → 電源 → 匯流排） | `legacy/patches/36-selbar-wire-kind.js` | selected: `.af2-selbar` |
| AD3b | 殼層 | 狀態列左側的設計類型改為「架構圖 · 功能檢視／電源檢視」（殼層原本寫「功能方塊／電源架構」） | `legacy/patches/37-status-kind.js` | editor: `.af2-status .af2-status-kind` |
| R17i | 殼層 | 作者姓名從狀態列移到「使用說明」底部的「關於」（狀態列不再顯示） | `legacy/patches/38-credit-help.js` | editor: `.af2-status .af2-status-who` |
| CQ5 | 引擎 | 狀態列訊息只說明上一個動作：下一次在畫面上操作（點按、按鍵）時清除，之後的動作再寫自己的訊息 | `legacy/patches/38b-notice-clear.js` | — |
| DS4 | 殼層 | 架構圖的狀態列不再重複方塊、接腳、線路數量（左側「專案內容」已列出） | `legacy/patches/39-status-quiet.js` | editor: `.af2-status .af2-status-stats` |
| EX1 | 殼層 | 上電時序與流程圖編輯器可以使用剪貼簿：「複製圖片」「複製時序表」「Mermaid」不再被瀏覽器擋下 | `legacy/patches/39c-frame-clipboard.js` | editor: `.layout`<br>sequence: `#af2-seq-frame`<br>flow: `#af2-flow-frame` |
| FC1 | 殼層 | 流程圖開啟時用可讀的縮放（至少 80%，從最上方開始）；「適合畫面」按鈕仍縮到整張可見 | `legacy/patches/39d-flow-zoom.js` | flow: `#af2-flow-frame` |
| FC2 | 殼層 | 流程圖「整理版面」與 LCD 範例：層距收緊、主幹的方塊等寬（180） | `legacy/patches/39e-flow-tidy.js` | flow: `#af2-flow-frame` |
| FC3 | 殼層 | 流程圖文字換行時，數值與單位（含 ≥、≤ 等符號）留在同一行，例如「≥ 10 ms」「3.3 V」 | `legacy/patches/39f-flow-units.js` | flow: `#af2-flow-frame` |
| FC4 | 殼層 | 流程圖匯出的 PNG／SVG 上方加標題（流程圖名稱）與「流程圖 · 日期」 | `legacy/patches/39g-flow-export-title.js` | flow: `#af2-flow-frame` |
| AQ19 | 殼層 | 復原或重做之後，關閉殼層通知裡帶「復原」按鈕的通知（例如「已刪除 1 個方塊［復原］」） | `legacy/patches/39h-toast-undo.js` | editor: `.af2-toasts` |
| N3 | 引擎 | 自動暫存到瀏覽器（IndexedDB 大容量＋多時間點快照）與下次開啟時恢復 | `legacy/patches/40-autosave.js` | — |
| OPT2 | 引擎 | 原地儲存本機 JSON（File System Access API）：Ctrl+S / 儲存直接寫回原檔案，避免重複下載副本；不支援環境自動降級為下載 | `legacy/patches/40b-file-save.js` | — |
| UX1 | 殼層 | 起始畫面上方列放不下時，先藏標語、再把小工具改成只顯示圖示；「開啟 JSON 專案」「返回編輯」永遠完整可見 | `legacy/patches/41-start-top-fit.js` | start: `.af2-start-top .af2-tool-entry` |
| UX2 | 殼層 | 有專案開著時按「建立專案」：對話框選「加入目前專案」（新增一張設計）、先儲存再取代、或直接取代；設計名稱旁多一個「＋ 新增設計」 | `legacy/patches/42-project-choice.js` | editor: `.af2-crumbs .af2-design-trigger` |
| AC1 | 殼層 | 起始畫面顯示時，被蓋住的編輯器上方列、工具列與狀態列設為 inert：Tab 與螢幕閱讀器不再走進 25 個看不見的按鈕 | `legacy/patches/42-start-inert.js` | start: `#af2-layer .af2-start`<br>start: `#af2-appbar`<br>start: `#af2-cmdbar` |
| UX3 | 殼層 | 編輯畫面也能開小工具：上方列「小工具」選單（Tool Box 的小應用與其他工具），Ctrl+K 搜「PCB」「分壓」「EDID」等也找得到 | `legacy/patches/43-editor-tools.js` | editor: `.af2-appbar .af2-actions`<br>start: `.af2-start-top .af2-tool-entry` |
| UX4 | 引擎 | 架構圖怎麼連線一看就懂：滑過或選取方塊時接點加上外圈；有兩個以上方塊但還沒有線路時，畫布上方提示「從接點拖曳到另一個接點」（可關閉，連出第一條線後不再出現）；接點提示文字寫明連線方式 | `legacy/patches/44-wire-hint.js` | — |
| UX6 | 殼層 | 流程圖插入或附在步驟上的圖片會跟著專案 JSON（與自動暫存）一起儲存，重新開啟時還在；編輯器裡「只在這次開啟期間保留」的說明改為「隨專案儲存」 | `legacy/patches/45-flow-images.js` | flow: `#af2-flow-frame` |
| UX8 | 引擎 | 架構圖匯出對話框：「預覽輸出」與匯出結果移到底部按鈕列，不必捲動就看得到；匯出後顯示「已匯出…」 | `legacy/patches/46-export-foot.js` | — |
| UX9 | 殼層 | 匯出介面一致：架構圖匯出改為「左邊選項、右邊即時預覽」（與專案時程、上電時序相同）；各設計的匯出用同樣的名稱（匯出格式、輸出版面、1×／2×、JSON 專案（所有設計））；流程圖選單的 JSON 註明只含這張流程圖 | `legacy/patches/47-export-unify.js` | editor: `.layout` |
| AC3 | 殼層 | 四種設計的匯出對話框一致：標題「匯出與預覽」、右下「取消」＋「下載 PNG／SVG／JSON」；架構圖預設 2×，會修改設計的按鈕移到「版面與字體」（匯出裡改為連結）；時程匯出按鈕移到頁尾；本檔只改上電時序對話框的標題 | `legacy/patches/47b-export-consistent.js` | sequence: `#af2-seq-frame` |
| UX11 | 殼層 | 上電時序新增的電源軌與訊號自動編號（新電源軌、新電源軌 2、新電源軌 3…），相依選單不再出現兩個一樣的名稱 | `legacy/patches/48-seq-rail-names.js` | sequence: `#af2-seq-frame` |
| UX12 | 殼層 | 上電時序：時序表預設較高（約編輯區的 42%），分隔線有可拖曳的把手；在圖上點選一列時，時序表自動捲到那一列並短暫標示 | `legacy/patches/49-seq-table.js` | sequence: `#af2-seq-frame` |
| AC2 | 殼層 | 上電時序表的提示文字（「新的一列會接在選取列之後…」）改用 muted 色，白底對比 2.6:1 → 約 5:1（AC2 另兩處直接改在引擎 CSS：主要工具列按鈕懸停白字、時程左欄日期 11 px） | `legacy/patches/49b-seq-hint-contrast.js` | sequence: `#af2-seq-frame` |
| VS7d | 殼層 | 流程圖與上電時序編輯器的字級與對比：統計數字 20 → 24 px、提示與縮放百分比 12.5 → 12 px、時序表標題旁「上電／斷電」改用 muted 色（2.6:1 → 約 5:1） | `legacy/patches/49c-frame-type-scale.js` | editor: `.layout`<br>sequence: `#af2-seq-frame`<br>flow: `#af2-flow-frame` |
| VS11 | 殼層 | 上電時序表在窄視窗時名稱、類型、觸發條件與數值欄不再被壓到截字（最小 136／156（PQ17）／232／68 px；表格本來就會橫向捲動） | `legacy/patches/49d-seq-table-cols.js` | sequence: `#af2-seq-frame` |
| VS23 | 殼層 | 上電時序匯出對話框：尺寸選項說明 11.5 → 12 px、預覽下方說明改用 muted-ink（4.25:1 → 約 5:1） | `legacy/patches/49e-seq-export-type.js` | sequence: `#af2-seq-frame` |
| VS26 | 殼層 | 上電時序工具列選單：「範本」按 Esc 會關閉；從選單項目按 Esc 時焦點回到開啟它的按鈕 | `legacy/patches/49f-seq-menu-esc.js` | sequence: `#af2-seq-frame` |
| VS31 | 殼層 | 流程圖與上電時序的空白畫面：標題 18 px（流程圖 17 px 不在字級表；上電時序 15 px 標題比下面 16 px 的說明還小），說明 13 px | `legacy/patches/49g-empty-state-type.js` | editor: `.layout`<br>sequence: `#af2-seq-frame`<br>flow: `#af2-flow-frame` |
| CT5 | 殼層 | 上電時序圖面的小字對比：軌名下方電壓／上升時間、壓縮區段「≈ N ms」、「運作中」#7A8694（3.57:1）→ muted-ink #5F6C77；「可能回落」不再 80% 透明 | `legacy/patches/49h-seq-svg-contrast.js` | sequence: `#af2-seq-frame` |
| CT6 | 殼層 | 上電時序表的「在圖上隱藏這一列」「隱藏這個標籤」眼睛圖示平時 50–55% 透明（白底約 2:1）→ 80%（約 3.4:1，非文字元件 3:1）；鍵盤焦點在該列時也顯示完整 | `legacy/patches/49i-seq-eye-contrast.js` | sequence: `#af2-seq-frame` |
| PQ1 | 殼層 | 上電時序：在時序表欄位打字後直接按 Ctrl+S，存檔包含正在輸入的值，焦點留在原欄位 | `legacy/patches/49j-seq-save-commit.js` | sequence: `#af2-seq-frame` |
| PQ3 | 殼層 | 上電時序：匯入的列先經與開檔相同的清理；編輯器若仍發生錯誤，自動以最後的內容重新載入，不再整頁空白 | `legacy/patches/49k-seq-import-clean.js` | sequence: `#af2-seq-frame` |
| PQ5 | 殼層 | 上電時序：刪除列的「已刪除…［復原］」通知在復原／重做或之後再修改時關閉，按下時只復原那次刪除 | `legacy/patches/49l-seq-toast-undo.js` | editor: `.af2-toasts` |
| PQ6 | 殼層 | 上電時序：自動縮放不再有 0.5 px/ms 下限，長時序的圖面、適合寬度與匯出都放得進寬度 | `legacy/patches/49m-seq-fit-width.js` | sequence: `#af2-seq-frame` |
| PQ7 | 殼層 | 上電時序：名稱等文字的控制字元（Word 表格的手動換行 U+000B）在輸入時換成空白或移除，匯出的 SVG／PNG 不再失敗 | `legacy/patches/49n-seq-control-chars.js` | sequence: `#af2-seq-frame` |
| PQ8 | 殼層 | 上電時序：觸發來源選單顯示實際使用的來源（來源列改成非電源軌時改回「達標後」、複製可回落列時回落指向副本、找不到時顯示「（找不到的列）」） | `legacy/patches/49o-seq-trigger-source.js` | sequence: `#af2-seq-frame` |
| PQ10 | 殼層 | 上電時序：數字欄接受全形數字；不是數字時保留原值並說明（aria-invalid）；「1e3」存成 1000 後格子也顯示 1000 | `legacy/patches/49p-seq-number-input.js` | sequence: `#af2-seq-frame` |
| PQ12 | 殼層 | 上電時序：焦點在按鈕、分段鈕、選單或對話框時，Enter／方向鍵／Delete 交給該元素，不再改到選取的列 | `legacy/patches/49q-seq-widget-keys.js` | sequence: `#af2-seq-frame` |
| PQ15 | 殼層 | 上電時序：列色票的選色框可用 Esc 或點外面關閉並把焦點還給色票；選項以顏色名稱命名；色票有 aria-expanded／aria-haspopup | `legacy/patches/49r-seq-swatch.js` | sequence: `#af2-seq-frame` |
| PQ16 | 殼層 | 上電時序：刪除列、上移到頂／下移到底、圖上改名結束後，焦點留在合理的位置，不再掉到頁面 | `legacy/patches/49s-seq-focus-keep.js` | sequence: `#af2-seq-frame` |
| PQ17 | 殼層 | 上電時序表的文字欄（名稱、備註、步驟標籤）滑鼠停留時顯示完整內容（title）；類型欄最小寬改為放得下最長選項（49d） | `legacy/patches/49t-seq-cell-title.js` | sequence: `#af2-seq-frame` |
| PQ4 | 殼層 | 上電時序：刪除一列時，依賴它的列（觸發來源與回落條件）改接到它的上一個條件並把它的延遲與上升時間併入，時間不變 | `legacy/patches/49u-seq-delete-relink.js` | sequence: `#af2-seq-frame` |
| PQ9 | 殼層 | 上電時序：時間顯示到 0.001 ms（微秒）；雙擊標籤只改名稱時不再改到延遲；方向鍵不捨掉微秒；複製時序表的負電壓用「−」 | `legacy/patches/49v-seq-time-precision.js` | sequence: `#af2-seq-frame` |
| PQ11 | 引擎 | 上電時序：開檔時對時序資料的每一處修補都計入「已自動修補 N 處」；不合法或重複的列 id 改產生新 id（不再丟列）；顏色 #abc 展開；名稱預設依語系 | `legacy/patches/49w-seq-repairs.js` | — |
| PQ14 | 殼層 | 上電時序：快速鍵清單只列時序有效的鍵並補上 F2、Esc；A／T／B／P／G／F 與 Ctrl＋A／C／X／V／D 在時序會說明而不是沒反應（Ctrl＋D 不再打開瀏覽器書籤） | `legacy/patches/49x-seq-keys.js` | keys: `[role=dialog].af2-keys .af2-keys-grid section dl` |
| PQ2 | 殼層 | 上電時序：編輯器套用與存檔相同的上限（名稱 100、標籤 40、備註 500 字，電壓 ±10000，時間 0–10⁷ ms，最多 200 列），超過時調整並說明；滿 200 列時新增與複製標示停用；匯入回報略過與修正的列（49k） | `legacy/patches/49y-seq-limits.js` | sequence: `#af2-seq-frame` |
| PQ18 | 殼層 | 上電時序：觸發來源選單把會造成循環依賴的列停用並標「（會造成循環）」 | `legacy/patches/49z-seq-no-loop.js` | sequence: `#af2-seq-frame` |
| PQ19 | 殼層 | 上電時序：狀態列的完成時間與項數只算圖上顯示的列（與匯出圖一致），隱藏列使總時間更長時另註含隱藏列的時間 | `legacy/patches/49za-seq-status-shown.js` | sequence: `#af2-seq-frame` |
| PQ20 | 殼層 | 上電時序：「維持 H／L」的列按 ← → 不再改到看不見的延遲 | `legacy/patches/49zb-seq-hold-arrows.js` | sequence: `#af2-seq-frame` |
| PQ21 | 殼層 | 上電時序：最後一個事件後的補白不再被畫成壓縮區、不再標「≈ 30 ms」 | `legacy/patches/49zc-seq-tail.js` | sequence: `#af2-seq-frame` |
| PQ22 | 殼層 | 上電時序：下載的 SVG 與架構圖一樣經過 afSvgFonts（內嵌字型，匯出視窗的設定）與 <title>；字型清單補上 PingFang TC | `legacy/patches/49zd-seq-svg-fonts.js` | sequence: `#af2-seq-frame` |
| PQ25 | 殼層 | 上電時序：匯出檔名與架構圖一致（「專案 - 設計（上電時序）.svg」）；下載後匯出視窗保持開啟 | `legacy/patches/49ze-seq-export-name.js` | sequence: `#af2-seq-frame` |
| PQ27 | 殼層 | 上電時序圖的刻度數字、步驟標籤、「≈ N ms」、「運作中」由 10.5 px、「可能回落」由 10 px 改為字級表的 11 px（AU7） | `legacy/patches/49zf-seq-type-scale.js` | sequence: `#af2-seq-frame` |
| PQ28 | 殼層 | 上電時序匯出圖的副標「上電時序 · N 項 · 日期」改用 muted-ink #5F6C77（原 #7A8694 對白底 3.71:1） | `legacy/patches/49zg-seq-export-subtitle.js` | sequence: `#af2-seq-frame` |
| PQ29 | 殼層 | 上電時序用詞：英文單複數（1 row）、底部「Add control signal」、觸發欄標題與選單一致為「觸發來源」、匯入的說明不再提「示範版」 | `legacy/patches/49zi-seq-wording.js` | sequence: `#af2-seq-frame` |
| PQ32 | 殼層 | 上電時序的鍵盤與報讀：圖表之間的分隔線可聚焦並用 ↑↓ 調高度（aria-valuenow）；圖表外框有 role 與名稱；「新增訊號／顯示／範本」選單可用方向鍵進出 | `legacy/patches/49zj-seq-keyboard-a11y.js` | sequence: `#af2-seq-frame` |
| PQ33 | 殼層 | 上電時序：空白設計的狀態列顯示「尚無項目」而不是「0 ms · 0 項」；起始畫面的預覽依選的範本顯示列名稱與電壓 | `legacy/patches/49zk-seq-empty-preview.js` | start: `.af2-board-stage` |
| N8 | 引擎 | 未選取時右側面板的「圖面檢查」；AC4 起也檢查電氣規則：負載超過額定電流、電源接腳沒有連線、電壓不符 | `legacy/patches/50-diagram-check.js` | — |
| UX13 | 殼層 | 起始畫面精簡：上方列的小工具固定只顯示圖示（名稱在提示與 aria-label；UX20），右下「小工具」卡片列名稱；卡片依右側面板寬度排成 6／3／2 欄，1024 px 不再被截斷；上電時序等有「入門」範本的類型預設選入門範本 | `legacy/patches/50-start-simplify.js` | start: `.af2-start-top`<br>start: `.af2-tools-home .af2-tool-tile` |
| UX14 | 引擎 | 「整理預覽」的「確認套用」「保留原圖」固定在視窗底部，不必捲動就看得到 | `legacy/patches/51-arrange-apply.js` | — |
| UX17 | 殼層 | 專案時程：工具列多一個「依日期比例」（任務位置依開始日期，21 天的間隔是 7 天的三倍寬；隨專案儲存、可復原）；空白時程的主要按鈕叫「新增任務」；「新增分支」停用時提示要先選取任務 | `legacy/patches/52-schedule-toolbar.js` | editor: `.af2-cmdbar` |
| UX18 | 殼層 | 流程圖「選取步驟後直接打字命名」也能用中文輸入法：選取一個步驟時有一個看不見的輸入框接住輸入法的文字（組字時顯示在步驟上），選好字後開啟命名並帶入 | `legacy/patches/53-flow-ime.js` | flow: `#af2-flow-frame` |
| UX19 | 殼層 | 流程圖「匯出」改為「匯出與預覽」對話框（與其他設計相同：左邊選項、右邊即時預覽）：PNG 可選 1×／2×／3× 與白色或透明背景，SVG 可選背景，Mermaid 與 JSON 先看到內容；JSON 註明只含這張流程圖 | `legacy/patches/54-flow-export.js` | flow: `#af2-flow-frame` |
| CR4 | 殼層 | 流程圖編輯器與殼層一致：工具列主要動作（整理版面、插入圖片、分欄）在左，復原／重做改為圖示放在後面；選取框、＋把手、拖曳連線與改名框由亮藍改為藍曬圖墨色 #1E4A73 | `legacy/patches/54b-flow-polish.js` | flow: `#af2-flow-frame` |
| FQ2 | 殼層 | 流程圖：在改名框或右側欄位打字後直接按 Ctrl+S，先提交正在輸入的文字再存檔（不再跳出瀏覽器的另存網頁） | `legacy/patches/54c-flow-save-commit.js` | flow: `#af2-flow-frame` |
| FQ4 | 殼層 | 流程圖：新步驟、連線與分欄的 id 不再和圖上已有的 id 相同（原本可能撞到，改名或刪除時兩個一起動） | `legacy/patches/54d-flow-unique-ids.js` | flow: `#af2-flow-frame` |
| FQ5 | 殼層 | 流程圖：文字裡的控制字元（Word 貼上的手動換行 U+000B）在輸入與開檔時換成空白或移除，匯出的 SVG／PNG 不再失敗 | `legacy/patches/54e-flow-control-chars.js` | flow: `#af2-flow-frame` |
| FQ6 | 殼層 | 流程圖：用方向鍵或拖欄寬讓步驟換到別欄時，步驟的負責單位跟著畫面更新（原本仍記在原欄，整理版面後被搬回去） | `legacy/patches/54f-flow-lane-follow.js` | flow: `#af2-flow-frame` |
| FQ7 | 引擎 | 流程圖開檔：缺少連線清單不再清空整張流程圖；重複或過長的 id 改產生新 id；座標夾在範圍內；每一處修補或略過都計入「已自動修補 N 處」 | `legacy/patches/54g-flow-repairs.js` | — |
| FQ8 | 殼層 | 流程圖：焦點在按鈕、色票、分段鈕或對話框時，Tab／Enter／空白鍵／方向鍵／Delete／打字交給該元素，不再新增、改名、移動或刪除選取的步驟 | `legacy/patches/54h-flow-widget-keys.js` | flow: `#af2-flow-frame` |
| FQ3 | 殼層 | 流程圖：編輯器套用與存檔相同的上限（500 個圖形、1000 條連線、12 欄、欄寬 800、文字 300 字），超過時擋下並提示，不再存檔時無聲截掉 | `legacy/patches/54i-flow-limits.js` | flow: `#af2-flow-frame` |
| FQ9 | 殼層 | 流程圖：右側面板加「步驟清單」，只用鍵盤也能選取既有的步驟（選取後可直接改名、移動、刪除）；畫布不再標成 application | `legacy/patches/54j-flow-step-list.js` | flow: `#af2-flow-frame` |
| FQ10 | 殼層 | 流程圖：步驟某一側已有標了 Y／N 等標示的出線時，那一側不再顯示「＋」把手（原本把手蓋住標示，點標示卻新增了一步） | `legacy/patches/54k-flow-handles.js` | flow: `#af2-flow-frame` |
| FQ11 | 殼層 | 流程圖：視窗寬度 1100 px 以下時，右側面板的按鈕（分欄、附加圖片、複製、刪除、反轉方向、重新繞線…）保留文字，不再變成沒有名稱的圖示 | `legacy/patches/54l-flow-narrow-panel.js` | flow: `#af2-flow-frame` |
| FQ12 | 殼層 | 流程圖：編輯器與匯出改用 App 內嵌的 Source Han Sans TC（換行與寬度不再依電腦而異）；SVG 下載內嵌字型並加 <title>，PNG 也帶字型；匯出的圖是 role=img | `legacy/patches/54m-flow-fonts.js` | flow: `#af2-flow-frame` |
| FQ13 | 殼層 | 流程圖：快速鍵清單只列流程圖有效的鍵（方向鍵 10 px、Shift 1 px、Enter／F2、Esc、Delete、Ctrl＋C／V／D／A、步驟清單）；Ctrl＋X 與 A／T／B／P／G／F 在流程圖會說明而不是沒反應 | `legacy/patches/54n-flow-keys.js` | keys: `[role=dialog].af2-keys .af2-keys-grid section dl` |
| FQ14 | 殼層 | 流程圖：很長、沒有空白的字（訊號名稱）在步驟內逐字換行（優先在 _ 後），不再超出圖形；文字變多步驟長高時，把正下方同一欄的步驟往下推，不再互相蓋住 | `legacy/patches/54o-flow-wrap.js` | flow: `#af2-flow-frame` |
| FQ16 | 殼層 | 流程圖：連線標籤避開步驟與其他連線（沿著連線找空位），判斷的長標籤不再蓋住菱形；匯出範圍包含標籤，不再被裁掉 | `legacy/patches/54p-flow-labels.js` | flow: `#af2-flow-frame` |
| FQ17 | 殼層 | 流程圖：Mermaid 匯出的文字中 < > # 改用 Mermaid 的字元碼，「a <f> & g」「N <no>」「#35;」不再遺失或變形 | `legacy/patches/54q-flow-mermaid-escape.js` | flow: `#af2-flow-frame` |
| FQ18 | 殼層 | 流程圖：「整理版面」時註解與圖片跟著最近的步驟移動（保持相對位置），不再被重新排好的步驟蓋住 | `legacy/patches/54r-flow-tidy-notes.js` | flow: `#af2-flow-frame` |
| FQ19 | 殼層 | 流程圖：編輯器繪圖出錯時不再永久空白——提示並用最後一次的內容重新載入（10 秒內第二次就只提示，不重複重載） | `legacy/patches/54s-flow-crash-reload.js` | flow: `#af2-flow-frame` |
| FQ20 | 殼層 | 流程圖：只改文字（打字、改名、改顏色）時不再重算全部連線路徑，步驟多時打字不再卡頓 | `legacy/patches/54t-flow-route-cache.js` | flow: `#af2-flow-frame` |
| FQ22 | 殼層 | 流程圖：插入圖片後存檔，不再跳出錯誤的提醒「流程圖裡的圖片只在本次開啟期間保留，沒有存進專案檔」（UX6 起圖片已存進專案檔） | `legacy/patches/54u-flow-image-toast.js` | flow: `#af2-flow-frame` |
| FQ23 | 殼層 | 流程圖：切換到別的設計再切回來（或編輯器重建）後，該流程圖的復原紀錄仍在；切換語系會重新載入程式，仍清空（快速鍵清單註明） | `legacy/patches/54v-flow-undo-keep.js` | flow: `#af2-flow-frame` |
| FQ25 | 殼層 | 流程圖：連線端點落在圖形邊上（輸入／輸出的斜邊、文件的波浪底邊、等待圖形的圓弧旁） | `legacy/patches/54w-flow-endpoints.js` | flow: `#af2-flow-frame` |
| FQ26 | 殼層 | 流程圖：改圖形種類時依文字重算高度（連接點只放 1–2 個字），開啟設計或檔案時補足放不下文字的高度 | `legacy/patches/54x-flow-shape-height.js` | flow: `#af2-flow-frame` |
| FQ27 | 殼層 | 流程圖 Mermaid 匯出：圖形與欄的 id 依順序產生（不再撞名），加上圖名與圖形顏色 | `legacy/patches/54y-flow-mermaid-ids.js` | flow: `#af2-flow-frame` |
| FQ29 | 殼層 | 流程圖：系統剪貼簿是別處複製的文字時，Ctrl＋V 不再貼出先前在流程圖裡複製的圖形 | `legacy/patches/54z-flow-paste-text.js` | flow: `#af2-flow-frame` |
| FQ30 | 殼層 | 流程圖：沒有改到內容的動作不再佔一步復原；點目前的圖形種類不會重設大小；連續按方向鍵移動合併成一步 | `legacy/patches/54za-flow-noop-undo.js` | flow: `#af2-flow-frame` |
| FQ31 | 殼層 | 流程圖：開啟或新建流程圖後，專案資料立即與編輯器顯示的版面一致（範本存的是畫面上的版面、空白圖第一次存檔就有線條預設） | `legacy/patches/54zb-flow-model-sync.js` | flow: `#af2-flow-frame` |
| FQ32 | 殼層 | 流程圖匯出檔名與其他設計一致：「專案 - 設計.png／.svg／.mmd／.flow.json」 | `legacy/patches/54zc-flow-file-name.js` | flow: `#af2-flow-frame` |
| FQ37 | 殼層 | 流程圖：步驟顏色的名稱（提示與螢幕閱讀器）改為中英翻譯，與連線顏色一致 | `legacy/patches/54zd-flow-colour-names.js` | flow: `#af2-flow-frame` |
| FQ38 | 殼層 | 流程圖工具列的 Tab 順序與畫面順序一致：整理版面、插入圖片、分欄、復原、重做、流程檢查 | `legacy/patches/54ze-flow-tab-order.js` | flow: `#af2-flow-frame` |
| FQ39 | 殼層 | 流程圖：「流程檢查」按鈕報告展開狀態（aria-expanded），在問題清單按 Esc 焦點回到按鈕；縮放百分比按鈕說出目前縮放與動作；縮放按鈕有清楚的焦點框 | `legacy/patches/54zf-flow-check-zoom-a11y.js` | flow: `#af2-flow-frame` |
| FQ40 | 殼層 | 流程圖連線面板：窄畫面時「標準」不再斷成兩行；「線型」選項群組有名稱 | `legacy/patches/54zg-flow-line-panel.js` | flow: `#af2-flow-frame` |
| FQ41 | 殼層 | 流程圖用詞一致：右側統計「步驟（含判斷）」、英文 Connections、範本說明「16 個步驟」、英文訊息改用直引號（思源黑體下彎引號是全形） | `legacy/patches/54zh-flow-wording.js` | flow: `#af2-flow-frame` |
| TL1 | 殼層 | 內建工具頁由 legacy/tools/ 的原始檔提供（EDID Generator、Hex/Bin Editor & Compare、Pattern Generator），直接修改頁面即可；工具 iframe 給剪貼簿權限 | `legacy/patches/55a-tool-pages.js` | tool: `.af2-tool-scrim:not([hidden]) [role=dialog]` |
| HX0 | 殼層 | Hex/Bin Editor & Compare：工具內有未匯出的修改時，從工具外關閉（點背景、App 的 Esc）或重新整理 ArchFlow 前先詢問（HX3） | `legacy/patches/55b-hex-tool.js` | tool: `.af2-tool-scrim:not([hidden]) [role=dialog]` |
| GT1 | 引擎 | 專案時程記住目前的檢視（時間軸／甘特）：存在設計層（與畫面位置同層），存檔、開檔、自動暫存、複製設計都保留；切換不進復原紀錄 | `legacy/patches/56-schedule-view.js` | — |
| GT6 | 引擎 | 甘特設定存在設計層（刻度，之後的收折）：存檔、開檔、複製設計、自動暫存都保留，不進復原紀錄；預設值不寫入檔案 | `legacy/patches/56b-schedule-gantt-settings.js` | — |
| IS1 | 引擎 | 新設計類型「魚骨圖」：資料驗證（afFishDiagram）、空白與 8D 範例、起始畫面卡片與新增設計選項；編輯器（iframe）經 window.afFishHost 讀寫目前的魚骨圖 | `legacy/patches/56c-fishbone-core.js` | — |
| IS1b | 殼層 | 魚骨圖在殼層的位置：編輯時以 iframe 蓋住編輯區（比照流程圖），起始畫面卡片圖示、預覽與範本說明，狀態列顯示魚骨圖與原因數 | `legacy/patches/56d-fishbone-frame.js` | start: `.af2-types`<br>start: `.af2-board .af2-board-stage`<br>editor: `.layout` |
| IS4 | 殼層 | 魚骨圖的圖示與說明：應用列設計名稱、設計選單、狀態列用魚骨圖示（選單另註「魚骨圖」）；快速鍵清單多一節「魚骨圖」；在魚骨圖編輯器按 ? 也會開快速鍵清單 | `legacy/patches/56e-fishbone-polish.js` | editor: `.af2-crumbs .af2-design-trigger .af2-kind-dot`<br>keys: `[role=dialog].af2-keys .af2-keys-grid section dl` |
| GT2 | 殼層 | 專案時程甘特檢視（顯示）：工具列「時間軸｜甘特」切換；甘特依主線／分支分組、週（預設）／日縮放、今天線、里程碑、依賴箭頭、衝突與逾期標示、未設日期的任務一列；點選與時間軸、屬性面板同步 | `legacy/patches/57-schedule-gantt.js` | editor: `.af2-cmdbar`<br>editor: `#view`<br>schedule: `.af2-cmdbar [data-cmd="auto"]` |
| GT7 | 殼層 | 甘特收折空白期：工具列「收折空白期」開關與門檻（預設 4 週，可調 1–52）；連續沒有任務進行的期間收成斷軸「⋯ N 週」，點一下展開或收起；今天所在的期間不收；拖曳不會落在收折區；匯出與畫面一致並註明 | `legacy/patches/57b-schedule-gantt-fold.js` | editor: `.af2-cmdbar` |
| GT8 | 殼層 | 甘特分支收折：分支的分組標題列 ▾／▸ 收起整條分支，只剩一列摘要色條（最早開始到最晚結束、任務數與天數）；連到收起分支的箭頭接在摘要列；選取收起分支內的任務時自動展開；存在甘特設定，匯出一致 | `legacy/patches/57c-schedule-gantt-lanes.js` | editor: `#view` |
| CR3 | 殼層 | 甘特長計畫：「適合畫面」（F、刻度旁的 ⛶、命令面板）自動挑放得下全部任務的刻度；畫面外的色條在可見範圍邊緣顯示「→ 日期」「← 日期」（點一下捲過去）；進甘特時收起左欄、回時間軸再打開；沒有任務時顯示空白狀態卡；格線鋪滿；底層時間軸設 inert | `legacy/patches/57d-schedule-gantt-long.js` | editor: `#fit`<br>editor: `.af2-cmdbar [data-cmd="explorer"]`<br>editor: `#view` |
| GT3 | 殼層 | 甘特檢視可直接編輯：拖曳色條移動日期、拖左右邊緣改開始／結束、拖 ◆ 改截止日、在未設日期的列點一下設定日期（5 天）；←／→ 移動一天、Shift＋←／→ 改結束日、↑／↓ 選上下一個任務；每次一個復原步驟、Esc 取消拖曳；不推後後續任務 | `legacy/patches/58-schedule-gantt-edit.js` | editor: `#view` |
| GT4 | 殼層 | 建立專案時程時選擇起始檢視：起始畫面「範本／空白設計」旁加「起始檢視：時間軸｜甘特」（選甘特時預覽改成甘特圖），新增設計對話框加「起始檢視」；建立後就以該檢視開啟，之後隨時切換 | `legacy/patches/59-schedule-start-view.js` | start: `.af2-start-form .af2-step > .af2-seg`<br>start: `.af2-board .af2-board-stage` |
| GT5 | 引擎 | 甘特檢視時匯出甘特圖：匯出與預覽（PNG／SVG）、複製圖片都輸出甘特圖（標題、任務名稱欄、月份與週、色條、依賴箭頭、里程碑），刻度依目前的日／週／月／季；色條左緣與列標是分支色，圖下有狀態與分支圖例（CR2）；時間軸檢視照舊 | `legacy/patches/59b-schedule-gantt-export.js` | — |
| SD1 | 殼層 | 專案時程的任務屬性整理：順序改為名稱→進度（狀態、類型）→時間→任務說明→前後關係，位置與對齊、刪除在底；狀態／類型／工期的標籤改到上方；第一區不再重複「任務」標題；換選另一個任務時面板回到頂端 | `legacy/patches/59c-schedule-inspector.js` | selected: `#inspector`<br>task: `#inspector > .af2-arranged-mark`<br>task: `#inspector > .af2-tsec.is-task`<br>task: `#inspector > .af2-tsec.is-time`<br>task: `#inspector > .af2-tsec.is-progress` |
| SD2 | 殼層 | 專案時程的里程碑只有一種：時間區的「◆ 標為里程碑（取結束日）」勾選（SD7，取代 SD2 的類型分段），隱藏舊的「未設定／截止日期／日期區間」；舊檔的截止日期任務是單日里程碑，只有一個「里程碑日期」 | `legacy/patches/59d-schedule-milestone.js` | selected: `#inspector`<br>task: `#inspector > .af2-tsec.is-task`<br>task: `#inspector > .af2-tsec.is-time` |
| SD3 | 殼層 | 工作流成為任務屬性：任務名稱下方「工作流 ● 名稱」可改名（存在該分支第一個任務），分支可選色並套用到後續任務；名稱用在甘特分組、匯出圖例與時間軸起點 | `legacy/patches/59e-schedule-stream.js` | selected: `#inspector`<br>task: `#inspector > .af2-tsec.is-task` |
| KD1 | 引擎 | 時程的關鍵日期（客戶 Gate、送件、出貨、展覽…）：與任務分開存在設計（keyDates／keyDateCats，存檔、開檔、復原都保留）；甘特最上方一列「關鍵日期」，匯出帶類別圖例（KD9 起時間軸不畫） | `legacy/patches/59f-schedule-key-dates.js` | — |
| KD2 | 殼層 | 關鍵日期的編輯：工具列「新增關鍵日期」、快速鍵 K、在甘特日期列雙擊新增；點選標記開啟專屬屬性（名稱、日期 ±1 天、類別、狀態、範圍、刪除）；在時間軸與甘特拖曳 ◆ 改日期（即時提示、Esc 取消、一次一個復原步驟）；Del 刪除、Esc 取消選取 | `legacy/patches/59g-schedule-key-date-edit.js` | editor: `.af2-cmdbar [data-cmd="text"]`<br>editor: `#af2-insp .af2-insp-head`<br>editor: `.af2-toasts` |
| KD3 | 殼層 | 關鍵日期與任務的關係：任務在某個關鍵日期當天仍在進行（越過 Gate）時列入「需注意」、該關鍵日期標籤加紅框、屬性列出受影響的任務（只提醒、不阻擋）；總覽加「關鍵日期」一節（倒數、依類別顯示／隱藏）；左欄清單加「關鍵日期」組 | `legacy/patches/59h-schedule-key-date-links.js` | editor: `#inspector`<br>schedule: `#nodeList .schedule-navitem`<br>schedule: `#inspector .af16-overview` |
| KD4 | 殼層 | 事件總表（KD11 起）：左側每列一個案子（或類別），上方是時間；「時間刻度｜月份格｜清單」三種畫法，一次看 3／6／12 個月、範圍外在列尾提示；日期粗體、名稱最多 5 個字、太近的錯開三層再合併「+N」；匯出圖片照目前範圍與畫法、CSV；沒有事件時可「載入車用範例」（KD12） | `legacy/patches/59i-schedule-events.js` | editor: `#view`<br>schedule: `.af2-cmdbar [data-cmd="add"]`<br>schedule: `.af2-cmdbar [data-cmd="auto"]`<br>schedule: `.af2-cmdbar [data-cmd="branch"]` |
| KD5 | 殼層 | 關鍵日期延期紀錄：狀態「已延期」保留原日期，原日期畫空心 ◆、箭頭指到新日期（時間軸、甘特、事件與匯出都有，圖例註明）；屬性顯示原日期與延後天數、可改回原日期；總覽加「未來 14 天」（關鍵日期與里程碑） | `legacy/patches/59j-schedule-key-date-moved.js` | editor: `#inspector`<br>schedule: `#inspector .af16-overview` |
| KD6 | 殼層 | 關鍵日期類別：預設改為客戶、生產、出貨、正式驗證；「關鍵日期類別」視窗可新增類別（名稱＋顏色，8 色或自訂）、改名、改色、刪除沒有使用的類別；從關鍵日期屬性、總覽與事件檢視開啟 | `legacy/patches/59k-schedule-key-date-cats.js` | editor: `#inspector` |
| KD8 | 殼層 | 事件檢視自成一套：左欄改列事件（依案子或類別分組）、右欄改為事件總覽（數量、未來 14 天、案子、類別、操作說明），不顯示任務與範圍；圖上雙擊列新增、拖曳 ◆ 改日期或上下拖換列、方向鍵微調；月份格雙擊新增；清單逐列編輯 | `legacy/patches/59l-schedule-events-edit.js` | editor: `#inspector`<br>editor: `#nodeList` |
| SD10 | 殼層 | 時程日期欄位：只接受今年前後 10 年；用鍵盤輸入時按 Enter 或離開欄位才存一次（Esc 還原），從月曆點選立即生效；超出範圍標紅並說明、不存；關鍵日期的「剩 N 天」跟著輸入更新 | `legacy/patches/59m-schedule-date-inputs.js` | editor: `#inspector` |
| KD10 | 殼層 | 事件的「案子」：每個關鍵日期可屬於一個案子（未指定為「未分案」）；「案子」視窗可新增（名稱＋客戶或說明）、改名、排序、刪除沒有事件的案子；屬性面板可選案子 | `legacy/patches/59n-schedule-key-date-projects.js` | editor: `#inspector` |
| SQ21 | 引擎 | 時程鍵盤：時間軸每個任務、每條連線只留一個 Tab 停點；Tab 進畫布時不再捲動畫布容器（改用平移讓焦點可見） | `legacy/patches/59o-schedule-tab-order.js` | — |
| N9a | 引擎 | 多選方塊：Shift／Ctrl 點選、Shift 拖曳框選、Ctrl＋A 全選（FB7）、一起刪除、複製與加區域框（FB7） | `legacy/patches/60-multi-select.js` | — |
| N9b | 引擎 | 多選方塊一起拖曳與方向鍵移動（AU4：單一選取的方塊也可用方向鍵移動）；Alt＋拖曳複製方塊（FB7）；拖曳被中斷時還原（CR10） | `legacy/patches/61-multi-move.js` | — |
| N10 | 引擎 | 多選方塊的對齊與平均分配 | `legacy/patches/62-align.js` | — |
| S1 | 殼層 | 多選時，屬性面板標題顯示「多選／已選取 N 個方塊」而不是「未選取」 | `legacy/patches/63-multi-head.js` | editor: `.af2-insp-head .af2-insp-title` |
| AU4 | 引擎 | 不用滑鼠也能操作圖面：左側清單列出線路、清單重建後焦點留在同一項、選取與移動用螢幕報讀唸出 | `legacy/patches/64-keyboard-canvas.js` | — |
| SQ3 | 引擎 | 屬性面板重建後焦點回到原欄位（改完欄位按 Tab／Enter 不再掉到頁面，之後的按鍵不會插入或刪除任務）；文字欄按 Esc 還原並把焦點交回畫布（SQ24） | `legacy/patches/64b-inspector-focus.js` | — |
| FB7u | 引擎 | 方塊標註數值欄接受單位：3.3V、500mA、1.2W、90%、-5 V（原本是數字欄，打單位會被清空）；逗號是千分位（CR8）；不收 M（CR11）；收希臘字母 μ（CR12） | `legacy/patches/66-metric-units.js` | — |
| FB7h | 引擎 | 接點與方塊縮放把手的點擊範圍在螢幕上至少 16 px（縮小畫面時不再難點） | `legacy/patches/67-hit-areas.js` | — |
| FB5o | 引擎 | 接腳排序：屬性面板拖曳接腳列，或 Alt＋↑↓ 移動選取的接腳（同一邊內換位置；鎖定的接腳不動；一次復原） | `legacy/patches/68-pin-order.js` | — |
| AR1 | 引擎 | 選取線路後，兩端的改接把手看得到、按得到：拖端點到另一個接腳或分支點，改接這條線的這一端（原本被接腳蓋住，拖曳反而新增一條線） | `legacy/patches/68b-wire-reconnect.js` | — |
| AD1c | 引擎 | 畫布左上角的線路圖例：只列出圖上用到的類型（電源、訊號、匯流排、時脈） | `legacy/patches/70-wire-legend.js` | — |
| AD2 | 引擎 | 兩種檢視確實不同：功能檢視強調訊號線並隱藏數值，電源檢視強調電源線並顯示數值；另一種線淡化保留，匯出跟著目前檢視；「同時顯示電源與功能」開啟時都不淡化、數值都顯示（VB1） | `legacy/patches/71-view-emphasis.js` | — |
| AD4 | 引擎 | 新增方塊後直接進入名稱輸入（面板的「名稱 / 型號」欄位選取文字，可直接打字；元件庫的符號、連接器、LCD 模組同樣進入名稱／標示／電壓欄（LQ10）；名稱尚未修改時按 Delete 刪除此方塊、可旋轉的元件按 R 旋轉（AR2），Esc 回畫布）；用 A 快捷鍵連續新增時不搶焦點（含 LB2） | `legacy/patches/72-new-block-name.js` | — |
| AD7 | 殼層 | 電源檢視選取方塊時，屬性面板的「電源設定」排在最上方 | `legacy/patches/73-power-first.js` | selected: `#inspector > .af2-arranged-mark`<br>selected: `#inspector > details` |
| AD8 | 引擎 | 匯出圖片可加入線路圖例（匯出視窗的「加入線路圖例」，記住上次的選擇） | `legacy/patches/74-export-legend.js` | — |
| E1 | 引擎 | 方塊文字方向「橫／直」：直書時名稱與副標題轉 90°，可畫出細長的 Source IC／TDDI | `legacy/patches/75-vertical-text.js` | — |
| E7 | 殼層 | 元件庫面板不超出視窗：清單區可捲動，搜尋列固定在上方 | `legacy/patches/76-parts-scroll.js` | editor: `[data-cmd="parts"]` |
| LQ11 | 殼層 | 英文元件庫底部說明的彎引號（part’s）改成直引號，與其他英文字串一致 | `legacy/patches/76b-parts-quote.js` | editor: `[data-cmd="parts"]` |
| W1 | 引擎 | 統一設定線路類型顏色（電源、訊號、匯流排）：圖面設定的「線路顏色」，套用到沿用預設色的線 | `legacy/patches/77-wire-kind-colors.js` | — |
| W2 | 引擎 | 多條線符號：線路面板「線數」≥2 時在線中央畫斜線與數字（LVDS、Sync 這類），與線路類型無關，匯出圖片也有 | `legacy/patches/78-wire-multi.js` | — |
| AX1 | 引擎 | 同一接腳出去的線共用主幹時，在分岔處畫實心圓（畫面與匯出圖片都有）；交叉處不畫 | `legacy/patches/78b-net-split-dots.js` | — |
| AX2 | 引擎 | 同一網路（共用接腳或接點）裡同名的線只標一次名稱，放在共用主幹上 | `legacy/patches/78b2-net-label-once.js` | — |
| AX3 | 引擎 | 自動放置的線路名稱避開方塊與其他線路名稱（在自己的線上找空位）；圖面檢查列出仍被遮住的名稱 | `legacy/patches/78c-label-avoid.js` | — |
| AX5 | 引擎 | 滑過線路或接腳、或選取線路時，強調整個網路（同一接腳或接點相連的線、分岔點與名稱），其他線淡化；只是顯示 | `legacy/patches/78d-net-highlight.js` | — |
| AX4 | 引擎 | 選項「交叉處畫跳線」（線路顏色區，預設關）：兩條線交叉時橫線畫小半圓跳過，畫面與匯出都有，隨設計存檔 | `legacy/patches/78e-line-hops.js` | — |
| AX6 | 引擎 | 同一對方塊之間有 3 條以上同類平行線時，圖面檢查提示「可合併成一條」，按「合併」變成一條線並設定線數（一個復原步驟） | `legacy/patches/78f-parallel-merge.js` | — |
| AU5 | 引擎 | SVG 匯出內嵌字型（匯出視窗「SVG 內嵌字型」，預設開啟並記住）：只放圖上用到的字重，其他電腦字寬相同；AU14：下載的 SVG 有 <title>（專案 - 設計） | `legacy/patches/79-svg-fonts.js` | — |
| TL5 | 殼層 | 補丁加的工具視窗（Gamma Tuner、Tool Box）共用一個視窗小工具：遮罩、點背景與 Esc 關閉、焦點回原處、底下畫面 inert、iframe 剪貼簿權限 | `legacy/patches/79b-tool-window.js` | tool: `.af2-tool-scrim:not([hidden]) [role=dialog]` |
| AX7a | 引擎 | 匯出可編輯的 PowerPoint（.pptx）：打包（zip、內容類型、簡報、母片、版面、佈景主題、投影片）與匯出對話框的格式選項 | `legacy/patches/79c-pptx-export.js` | — |
| T1 | 殼層 | 小工具 Gamma Tuner：VLC 調整、Gamma 曲線比較、灰階追蹤（CIE 1931、NTSC） | `legacy/patches/80-gamma-tuner.js` | start: `.af2-tools-home .af2-tool-tile`<br>start: `.af2-start-top .af2-tool-entry` |
| FP1 | 殼層 | 小工具 FPC Pinout Planner：多廠 IC 共用 FPC 腳位規劃（原 PinBridge），專案檔 .fpcpin.json、自動暫存、中英介面 | `legacy/patches/80b-fpc-pinout.js` | start: `.af2-tools-home .af2-tool-tile.is-gamma`<br>start: `.af2-start-top .af2-tool-entry.is-gamma` |
| U2 | 殼層 | 首次提示卡在第一次操作畫布後收成左下角「操作提示」小按鈕，不再蓋住圖面；按小按鈕展開，× 仍為永久關閉 | `legacy/patches/81-tips-compact.js` | tips: `.af2-tips`<br>tips: `.af2-tips-head` |
| CQ4 | 殼層 | 首次提示卡不蓋住方塊：放在畫布左下、右上或右下（縮放控制上方）中沒有遮到圖的位置；三處都會遮到時直接收成「操作提示」小按鈕 | `legacy/patches/81b-tips-place.js` | tips: `.af2-tips` |
| U9 | 殼層 | 殼層文字尺寸對齊字級表（11／12／13／15 px）：版本、快速鍵、屬性面板標題 | `legacy/patches/82-type-scale.js` | editor: `.af2-ver`<br>editor: `.af2-insp-kind`<br>editor: `.af2-insp-hint`<br>selected: `.af2-insp-name`<br>selected: `.af2-sb-btn.has-label` |
| VS7a | 殼層 | 起始畫面文字尺寸對齊字級表（12／14／15／24 px）：標題、品牌字、步驟、設計類型、範本、小工具 | `legacy/patches/82b-start-type-scale.js` | start: `.af2-start-form h1`<br>start: `.af2-start-top .af2-wordmark`<br>start: `.af2-step h2`<br>start: `.af2-type-text strong`<br>start: `.af2-choice-text strong`<br>start: `.af2-tools-home h2`<br>start: `.af2-tool-tile-text strong` |
| VS12 | 殼層 | 選單、指令面板、快速鍵表、元件庫的文字尺寸對齊字級表（11.5／13.5／16／12.5 px → 12／13／15／13 px） | `legacy/patches/82c-overlay-type-scale.js` | menu: `.af2-menu-head`<br>keys: `.af2-sheet-head h2`<br>editor: `.af2-appbar .af2-search`<br>editor: `[data-cmd=parts]` |
| VS13 | 殼層 | 元件庫方塊說明與底部提示改用 muted-ink（#6B7C8F 4.1–4.3:1 → #5F6C77 約 4.8:1） | `legacy/patches/82d-overlay-contrast.js` | editor: `[data-cmd=parts]` |
| U6 | 殼層 | 浮動選取列的方塊配色點看得出差別：以外框色為主的粗環、對深色列有清楚外圈、點擊範圍 24 px（AU12：以置中的 ::after 計，不受外框粗細影響） | `legacy/patches/83-selbar-swatches.js` | selected: `.af2-sb-swatches`<br>selected: `.af2-sb-sw` |
| CQ1 | 殼層 | 線路的浮動選取列拿掉讀錯欄位的「線型」與「箭頭」按鈕（粗細、樣式、箭頭只在右側面板設定） | `legacy/patches/83b-selbar-wire-trim.js` | selected: `.af2-selbar` |
| CQ2 | 殼層 | 線路的浮動選取列：9 個顏色點收成一顆「線路顏色」按鈕，點開才顯示色盤 | `legacy/patches/83c-selbar-wire-colour.js` | selected: `.af2-selbar`<br>selected: `.af2-sb-swatches` |
| AU8 | 殼層 | 窄視窗：支援 1024 px 以上；更窄時狀態列提示「建議至少 1024 px」，720 px 以下應用列縮減，儲存／開啟／匯出不被擠出畫面 | `legacy/patches/84-narrow-window.js` | editor: `.af2-appbar .af2-actions`<br>editor: `.af2-appbar .af2-crumbs`<br>editor: `.af2-status` |
| VS10 | 殼層 | 應用列太擠時先縮搜尋框、再縮專案名稱與設計名稱；英文版按鈕文字較長，存檔狀態文字 1440 px、按鈕文字 1340 px 起收起（中文都是 1100 px） | `legacy/patches/84b-appbar-crumbs.js` | editor: `.af2-appbar .af2-crumbs`<br>editor: `.af2-appbar .af2-search`<br>editor: `.af2-appbar .af2-save-state` |
| PQ26 | 殼層 | 上方列靠右的按鈕（說明與快速鍵等）提示改為靠右對齊，不再被視窗右緣切掉、不再讓 App 比視窗寬 | `legacy/patches/84d-appbar-tip-edge.js` | editor: `.af2-appbar` |
| SF1 | 引擎 | 投影片框：畫布上顯示實際簡報頁面的範圍（16:9、4:3、A4、自訂），實際大小（1 px＝1 pt）或隨內容貼合；匯出可直接選「投影片框」 | `legacy/patches/85-slide-frame.js` | — |
| SF9 | 引擎 | 緊湊排列：方塊的上下左右順序與連線不變，把方塊之間的空白縮到線名與接腳名稱需要的最小值（一個復原步驟） | `legacy/patches/86-compact-arrange.js` | — |
| VS24 | 殼層 | 關閉匯出對話框後焦點回到「匯出」按鈕（流程圖、上電時序、魚骨圖的對話框在各自的編輯器框架內；專案時程在引擎 L706 修正） | `legacy/patches/86-export-focus-return.js` | editor: `.af2-appbar .af2-actions` |
| VS25 | 殼層 | 用鍵盤開啟「切換設計」選單時，焦點進入第一個項目（方向鍵、Esc 才有作用） | `legacy/patches/86b-menu-focus.js` | editor: `.af2-crumbs .af2-design-trigger[aria-haspopup=menu]` |
| VS27 | 殼層 | 流程圖、上電時序、魚骨圖編輯器框架內的對話框：Tab／Shift+Tab 在對話框內循環，不再跑到背後的殼層按鈕 | `legacy/patches/86c-frame-modal-tab.js` | editor: `.af2-appbar` |
| VS28 | 殼層 | 殼層的說明、指令面板與小工具視窗：Tab／Shift+Tab 留在視窗內，不再走到背後的應用列（Esc 因此仍能關閉它們） | `legacy/patches/86d-shell-modal-tab.js` | editor: `.af2-appbar .af2-actions` |
| VS36 | 引擎 | 啟動時狀態列「目前設計：…」用設計的現名（上電時序範本在英文介面會改成英文名） | `legacy/patches/86e-design-notice-name.js` | — |
| BD3 | 引擎 | 方塊依內容重排接腳：接腳以固定間距置中排列，方塊高度＝文字所需與接腳列數的較大值（一個復原步驟） | `legacy/patches/87-block-pins.js` | — |
| FB2 | 引擎 | 實際大小的投影片框外有方塊時，按「匯出檔案」先提醒：只匯出框內／改匯出整張圖／取消（原本靜默裁掉）；整張圖用同尺寸頁面或原始大小（CR14） | `legacy/patches/88-slide-export-guard.js` | — |
| TB1 | 殼層 | Tool Box（工具箱）：收納小應用（PCB 線寬計算、電阻分壓／回授計算、單位換算、RC 延遲／軟啟動計算、LCD 介面頻寬計算、TDDI 觸控設計評估）；起始畫面「小工具」多一張卡片、上方列多一個按鈕；開著時底下畫面 inert（CR13） | `legacy/patches/89-toolbox.js` | start: `.af2-tools-home .af2-tool-tile`<br>start: `.af2-start-top .af2-tool-entry` |
| LM1 | 引擎 | LCD 模組（常用方塊）：面板外框、有效區與對角尺寸、可編輯名稱與副標題、尺寸、直式／橫式、R 旋轉、等比例縮放；存檔 afLcd | `legacy/patches/90-lcd-module.js` | — |
| LM2 | 引擎 | LCD 模組驅動 IC 1–3 顆（位置、名稱 TDDI／DDI／Source IC）＋每顆 IC 的 FPC 與連接器（預設腳位 VDD／AVDD／AVEE／VGH／VGL／LVDS，只顯示已接線，連接器錯開不重疊） | `legacy/patches/91-lcd-drivers.js` | — |
| LM3 | 引擎 | LCD 模組：合併一條 FPC（電源共用、LVDS 依 IC 編號）、LVDS 2 Port（Odd／Even）、Cascade SYNC 連線 | `legacy/patches/92-lcd-fpc-lvds.js` | — |
| LM4 | 引擎 | LCD 模組背光：無／直下式（LED Driver 在模組內，BLU 連接器 VIN／EN／PWM）／側入式（外部 Driver，LED+／LED−）；疊層錯位、燈板評估、BLU 腳位可新增改名設類型 | `legacy/patches/93-lcd-backlight.js` | — |
| LM9b | 引擎 | LCD 模組的連接器可沿玻璃邊拖曳（預設對齊 IC，可還原對齊）；背光模塊可拖到任一非 IC 邊（LM12b） | `legacy/patches/94-lcd-drag.js` | — |
| LM9d | 引擎 | LCD 模組連接器名稱可編輯（CN1、CN2、CN3・BLU 的 CN# 部分，例如改成 TDDI1_CN 對應 IC） | `legacy/patches/95-lcd-cn-names.js` | — |
| LM5 | 引擎 | LCD 模組背光：模塊上的摘要（型式・區數、LED Driver、串並與顆數、電壓電流功耗）與展開說明卡（串並圖例＋文字，不逐顆畫） | `legacy/patches/96-lcd-summary.js` | — |
| LM6 | 引擎 | LCD 模組 GOA：在與 IC 邊垂直的玻璃邊畫淡紫色斜線帶並標「GOA」，可選無／單側／雙側（示意，不能接線） | `legacy/patches/97-lcd-goa.js` | — |
| LM10 | 殼層 | 選取 LCD 模組時，屬性面板標題的類型顯示「LCD 模組」而不是「電路符號」 | `legacy/patches/98-lcd-head.js` | selected: `.af2-insp-head .af2-insp-kind` |
| LM12c | 引擎 | LCD 模組屬性面板：常用在上、各類別「進階」收起；欄位一律標籤在左；評估移到背光最上方 | `legacy/patches/99-lcd-panel.js` | — |
| OPT7 | 殼層 | 底部動態組合鍵提示列（Contextual Modifier HUD）：游標懸停接腳、線路、方塊、文字或畫布時即時提示可用修飾鍵操作，消除隱藏操作門檻 | `legacy/patches/99c-modifier-hud.js` | editor: `.af2-status` |
| LB3 | 引擎 | 方塊文字即時預覽：在右側面板打「名稱 / 型號」、「副標題」、「元件代號」、接腳名稱，或符號的標示／電壓、連接器名稱時，畫布上的方塊跟著更新，不必先按 Enter；離開欄位或 Enter 才記一次復原，Esc 還原（LCD 模組的文字欄位在 90-lcd-module.js 的 lcdField） | `legacy/patches/99d-live-block-text.js` | — |
