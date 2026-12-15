# v2-fix 計畫：已完成的區段（2026-11-26～2026-12-15）

2026-12-15 從 `docs/v2-fix-plan.md` 原文搬來（使用者：「更新與整理 主要release分支上的文件」）：這些區段的項目都已勾選、刪除或由使用者決定不做。內容與順序都沒有改；要查某項（例如 `U9`、`AQ12`、`RB3`）時用 `grep -n` 搜尋，不必整份讀。仍有未完成或等使用者決定的區段（整體設計審查 DR、投影片框 SF2／SF8、驗證加速 VS7）留在 `docs/v2-fix-plan.md`。

### 架構圖完整稽核（AQ 系列；使用者 2026-12-13：「在 v2-fix 上開始稽核架構圖 可以開啟子代理」；**全部等使用者挑選與排序，未經同意不要開始修**）
做法（只讀，未改程式）：四個子代理平行——UI／UX（`/impeccable` audit＋critique、ui-ux-pro-max，中英 × 三範本 × 功能／電源 × 1366／1920／1024 截圖 195 張）、探索測試（存開檔、隨機復原 12 組 × 40–50 步、刪除、匯出對畫面、特殊字元、大圖、語系切換）、引擎邏輯審查、補丁（50–99）審查；另跑 `AF_COVERAGE` 完整驗證找沒有測試的路徑。主 session 親自重現了 AQ1、AQ4、AQ5、AQ16 與 AQ7 的程式位置。各項的重現腳本、截圖與「測過沒有問題」的清單見 `docs/archive/aq-audit-2026-12-13.md`（腳本原在 scratchpad，不提交；檔內有重建步驟）。行號為 `legacy/app.zh-Hant.html`（en 相同）。
建議順序：P0（AQ1–AQ3）→ 不需決定的 P1（AQ4–AQ10）→ 其餘依使用者選擇。標「（決定）」的要先問。

**P0 資料遺失／存錯：存得下卻開不了（整個專案、所有設計被拒，自動暫存也救不回）**
- [x] AQ1 格線關閉時拖曳線段存入斜線的手動路徑：自動路線有折返（`180→210→200→230`，`simplify` L271 不合併同線折返；兩方塊相對且間距 < 60 px 就有）時，L302 把手 → L294 `moveSegment` 產生斜線；L319 `finish` 只看 `fullPath().valid`，而 L1202 遇到無效手動路徑會依 B7 改用自動路線並回報有效，所以壞路徑被接受、進復原、狀態列顯示「線段已調整」；開檔 L357 要求正交 → `throw Error('manual')`。修：L319 檢查每段正交（不合格還原並提示）、`simplify` 合併折返、L357 壞的 `manual` 改 `null` 並 `afRepairs++`（照 B18，已存壞的檔也能開）。補測試：非格線線段拖曳（目前覆蓋率 0） 完成：`moveSegment`（L294）：相鄰線段和被移動的線段同方向（路線折返）時保留原點、補一個直角，不再產生斜線；`finish`（L319）放開時檢查手動路徑每段正交，不合格就還原並提示「此調整無法保持水平／垂直」；載入（L357）壞的手動路徑改回自動路線（`manual=null`）並計入 `afRepairs`（`afCountRepairs` L355 加一項），不再拒絕整個檔案。測試：`segment-drag.test.js`（3 項）
- [x] AQ2 尺寸與座標：編輯端沒有上限、載入端有。方塊 w／h > 3000（一側約 70 個接腳會自動長到 3190）→ L356 丟掉該值 → `ggAssert`（L1508–1509）拒絕整檔；座標 |x|／|y| ≥ 1,000,000（L355 `finite`）拒絕整檔。修：兩端上限一致（L4395 已有 `Math.min(20000…)` 先例；建議載入上限放寬到 20000，欄位夾到 ±999,990），載入檢查失敗改成修補＋提示而不是拒絕整檔（**上限值請確認**） 完成：載入（L356）：方塊座標超出 ±999,990 夾回範圍、寬高上限 3000 → 20000（超過夾到 20000，不再丟掉），都計入 `afRepairs`（`afCountRepairs` 加 x／y）；格線開啟的檔案沒通過格線檢查時（`gridStep` L1517）先 `ggNormalize` 對齊格線，仍不過就以格線關閉開啟並計入修補，不再拒絕整檔；屬性面板 X／Y／寬／高（L1543）夾到同樣的上限（取格距倍數）。測試：`load-limits.test.js`（4 項）
- [x] AQ3（決定）數量上限：方塊 > 100、線 > 400、接點 > 500 時 L355／L357 拒絕開檔，但新增（`#add` L1906）、貼上／Ctrl+D（`30-clipboard.js` `placeSet`）、元件庫插入都沒有上限；文字框 > 300 時 `cleanTexts`（L492）`slice(0,300)` 默默丟掉、不計修補。要決定：上限值（與 AQ12 效能一起看），以及到上限時在建立端擋下並提示 完成：使用者 2026-12-13 同意用建議值。建立上限沿用原本的開檔上限：方塊 100、線 400、接點 500、文字框 300，共用 `afLimitReached`（L355，時程不適用）在建立前檢查並提示「已達上限…」：新增方塊（L1878，元件庫單項也走這裡）、新增／複製文字框（L494、L2234）、拉線（L319、元件庫 `wire` L4134）、分岔接點（L4189）、元件庫模組（L4589）、貼上／Ctrl+D（`30-clipboard.js` `pasteSet`）、Alt 拖曳複製（`61-multi-move.js`）。開檔上限放寬為五倍（方塊 500、線 2000、接點 2500、文字框 1500），讓舊版存下的大檔仍可開；超出 1500 的文字框計入 `afRepairs`。測試：`load-limits.test.js` AQ3（2 項）；`io.validate.test.js` 三項改為新行為（含 AQ2 漏掉的「重疊方塊」：AQ2 的快速檢查沒有挑到 io.validate，這次才發現，同在本 commit 修正）

**P1 功能結果錯誤**
- [x] AQ4 名稱含控制字元（Word 的 Shift+Enter 貼上是 U+000B）時 SVG／PNG／.pptx 全部匯出失敗，狀態列顯示 JS 錯誤原文（「Cannot read properties of null (reading 'split')」、「svg.getScreenCTM is not a function」）；存檔保留該字元，重開仍不能匯出。修：`commit` L288、`afRenamePin` L291、`cleanText`／`cleanLabel` L355 清掉 `[\u0000-\u0008\u000B\u000C\u000E-\u001F]`，`baseSvgExport` L387 序列化前再清一次（舊檔）；失敗時顯示自己的訊息（B9） 完成：`commit()`（L288）先用一個正規式檢查模型 JSON 有沒有控制字元，有才呼叫新的 `afStripControl` 走訪模型清掉（Tab、換行、歸位保留）並重畫；載入（L355 `cleanText`／`cleanLabel`、L492 `cleanTexts`）也清掉，舊檔開啟後就能匯出。匯出錯誤時顯示 JS 原文的問題，控制字元清掉後就不再發生，沒有另外改。測試：`control-chars.test.js`（3 項：commit 後 SVG 是合法 XML、.pptx、開檔清除）
- [x] AQ5 切換介面語言把方塊永久變寬（入門方塊圖「感測器」130 → 160；車用範本 11 處 +10～70 px，電源檢視格線開時多一個「LED+ 被遮住」）；不是復原步驟，用開檔方式不會發生。原因：L963–975 在頁面解析期間就恢復 `ArchFlowSession`，內嵌字型還沒載完，`ensureBlockWidth`（L487，只增不減）用備用字型量寬，`ggNormalize` 再取整到格線。修：`document.fonts.ready` 之後才 `activateDesign`，或字型未就緒時不加寬 完成：原因與稽核推論不同：不是字型還沒載完。頁面載入後 `render()` 傳給 `ensureBlockWidth`（L487）的是繪製用的方塊副本（只有畫出來的寬度變大）；切換語言時 L963–975 在頁面解析中恢復 session，基底 render 傳的是模型本身的方塊，所以被永久加寬（之後 `ggNormalize` 再取整到格線）。修正：`document.readyState==='loading'` 時不改寬度。測試：E2E `locale-block-size.spec.js`（入門方塊圖 中 → EN → 中，方塊位置、尺寸、接腳位置不變；未修正時失敗）
- [x] AQ6 「同時顯示電源與功能」（`model.afViewBoth`，`10-view-switch.js:18`）有存檔，但沒有驗證步驟讀回，開檔或自動暫存恢復後消失。修：在 10 加 `afValidatePost` 步驟（照 78e `afLineHops`）＋ io.roundtrip 案例 完成：`10-view-switch.js` 加 `viewBothSaveStep`（`afValidatePost`，照 78e `lineHopsSaveStep`），開檔與自動暫存恢復時讀回 `afViewBoth`。測試：`view-emphasis.test.js` AQ6（存檔 → 開檔後仍為同時顯示）
- [x] AQ7 .pptx XML 損壞：`79c-pptx-export.js` L158、L187、L192 `esc(name).slice(0,120)`／`esc(descr).slice(0,250)` 先跳脫再截，`&amp;` 被截成 `&am`（方塊名稱上限 200 字，碰得到）。修：先截再跳脫＋ pptx-export 測試長名稱含 `&` 完成：`79c-pptx-export.js` 三處（形狀、圖片、群組的 `name`／`descr`）改成先截再跳脫：`esc(String(name).slice(0, 120))`。測試：`pptx-export.test.js` AQ7（名稱 110～119 個 A 加上 `&<B>"C`，全部 XML 合法；未修正時 110 就失敗）
- [x] AQ8 選單開著時按方向鍵會移動選取的方塊（小工具選單、設計切換選單：↓ 讓方塊移一格並多一個復原步驟）：`61-multi-move.js:35` 只排除輸入欄位，沒排除 `[role=menu]`／浮層 完成：`00-core.js` 加 `widgetKeys(ev)`：按鍵落在選單、清單、分頁列、單選群組、樹、格狀、滑桿或對話框內，或畫面上有開著的選單／清單時，歸該元件處理；`61-multi-move.js` 方向鍵移動方塊時先檢查它。測試：`arrow-keys-menu.test.js`（選單中 ↓ 移動選單焦點、方塊不動、沒有復原步驟；關閉選單後 ↓ 仍移動方塊一步）
- [x] AQ9 LCD 模組「共用一個」連接器且改過腳位順序時，IC 數量 2 → 1 後原本接 VDD 的線跑到 VGH：`91-lcd-drivers.js:206`、`92-lcd-fpc-lvds.js:20` 依索引而非名稱對應。修：改走 `lcdSwitch` 依名稱搬移 完成：`92-lcd-fpc-lvds.js` 加 `lcdSetIcs(n, ics)`（`window.afLcd.setIcs`）：IC 數量改變使共用連接器出現或消失時（FPC 合併且 2 顆以上才共用），用和 `lcdSetFpc` 相同的名稱對應走 `lcdSwitch`（LVDS 編號跟著換）；其他情況名稱不變對應；`91-lcd-drivers.js` 數量按鈕改呼叫它。測試：`lcd.drivers.test.js` AQ9（共用連接器、腳位重排、接 VDD → 1 顆 → 2 顆，線都在 VDD；未修正時變成 VGH）
- [x] AQ10 整理預覽「逐條改善」在車用範本套用後，3 條 3V3 線經過 MCU.PWM 接腳並沿 MCU 邊走 80 單位，VBAT 名稱出現 3 次、PWM 多一條斜引線，圖面檢查仍「沒有需要處理的項目」（「整理線路」與其他範本為 0）。修：`uiVerify`／`uiCandidate`（L1689–1690）把「經過其他網路的接腳」「沿方塊邊超過一格」列為不可套用或高成本；圖面檢查加「線經過別的接腳」；套用後同名名稱交給 AX2 去重。golden `layout` 可能更新 完成：新增 `uiPinHits`（接在 L1687）：計算線段經過其他網路的接腳、或沿方塊邊走超過一格的次數；`v4Refine`（逐條改善，L1793）只接受不比原圖多的替代路徑（只在逐條改善把關，不放進 metrics：放進去會改到 golden `layout` 的候選數據，而且會連帶否決格線關閉時的「整理線路」，見 AQ39）。重複名稱：`78b2-net-label-once.js` 改成整理放的名稱也去重（保留一個整理放的名稱、位置不動；手動放的照舊不動）。圖面檢查加「線經過別的接腳」**沒有做**（逐條改善已不會產生；原圖本身的情況見 AQ39）。測試：`arrange-refine.test.js`（車用範本逐條改善套用後沒有線經過別的接腳，VBAT、3V3 各只標一次；未修正時 3 處）
- [x] AQ11（決定）.pptx 與投影片框外的方塊：框外有方塊時會問「只匯出框內／改匯出整張圖」，但 .pptx 一律照框大小輸出，框外方塊落在投影片外，兩個選項結果相同（`88-slide-export-guard.js`、`79c` `pptxPlacement`）。要決定 .pptx 選「整張圖」時怎麼做（建議：照非框模式縮放到 16:9） **使用者 2026-12-13 決定：A**（.pptx 選「整張圖」時照非框模式縮放到 16:9） 完成：`79c` `pptxPlacement`：只有匯出頁面是「投影片框」選項時才以框為投影片；選「改匯出整張圖」（88 換成其他頁面）時照沒有框的方式縮放到 16:9。測試：`pptx-export.test.js` AQ11（框外有方塊 → 提問 → 整張圖：投影片 16:9、所有形狀都在投影片內；未修正時投影片仍是框的大小）
- [x] AQ12（決定）大圖效能：100 方塊／300 線、格線開時每次編輯頁面卡 35–73 秒（render 70 s、方向鍵一格 73 s、復原 38 s），格線關 6–42 秒；100／150 約 2–4 秒；50／75 在 1 秒內。剖析：`ggFind` 17.3 s、`cuts` 8.6 s、`ggRoute` 2.7 s（`ggCompute` L1506 每次幾何改變重算整張圖，修正輪約 O(E²)）；`78c` 線名避讓每個候選重量文字框，480 方塊時一次 2.5 s。做法候選：修正輪時間預算、只重繞受影響的線、閒置時分段重算先畫舊路線、78c 快取文字框尺寸。要決定支援的規模與可接受延遲（與 AQ3 一起） **使用者 2026-12-13 決定：大圖只支援到 50 方塊／150 線**（此規模每次編輯 1 秒內），AQ3 的建立上限同步調整 完成：結果不變的加速（golden 與繞線測試全過）：① `commit()` 的格線檢查（`ggChecks`）改用 `ggComputeMemo`，幾何沒變就沿用畫面剛算好的路線（原本每次編輯整張圖算兩次）；② `ggFind` 先把方塊內部的步標記在陣列裡，不再每一步檢查全部方塊（`clear`／`cuts`）；③ 距離與來源改用重複使用的型別陣列（世代標記）。50 方塊／150 線實測（4 核心）：格線開、連線多在相鄰方塊（一般圖）每次編輯 2.7 → 0.8 秒；格線關 0.4–0.9 秒；格線開、隨機遠距連線（極端）15 → 約 5 秒（初次繞線 1.2 秒＋修正輪約 4 秒；再快要改繞線結果，未做）。AQ3 建立上限同步改為方塊 50、線 150、接點 150（文字框 300 不變），開檔仍接受 500／2000。測試：`load-limits.test.js` 改 50；golden、`router.grid`、`conn.grid` 確認路線不變

**P2 體驗、匯出細節**
- [x] AQ13 新拉的線在補上線條格式之前就進了復原紀錄：電源檢視拉線 → 復原 → 重做後多出箭頭，存檔變 `arrow:true`，換 session 開又消失。原因：L319 建立的線沒有 `afLineFormat`，L320 先 `commit()`；`lineFormatDefaultsStep`（L1378）用 `uxSeen`（L1345，依 id）判斷已補過。修：建立時就帶 `uxDefault(kind)`，補格式改看有無 `afLineFormat`（新線維持現在畫面上的無箭頭） 完成：引擎加 `afLineFormatNew(e)`（L1353，`window.afLineFormatNew`）：拖曳拉線（L319）與符號接線（L4135）在 push、commit 之前就帶上 `uxDefault(kind)` 的格式；繪製步驟沿用同一函式，`uxSeen` 保留（切換設計與開檔的舊線維持原樣）。測試 `wire-format-undo.test.js`（無修正時失敗）。
- [x] AQ14（決定）兩個已相連的接腳可再拉一條完全重疊的線，沒有提示、圖面檢查不列（AX6 要 3 條以上），匯出也有兩條。選項：拒絕並選取既有的線／允許但在圖面檢查列「重複的線」 **使用者 2026-12-13 決定：A**（拒絕並選取既有的線） 完成：L319 拉線完成時，若已有同一對端點（不分方向，接腳或接點）的線，就不新增、選取那條線並提示「這兩個接腳已經有線相連，沒有新增；已選取那條線。」，不產生復原步驟。測試：`duplicate-wire.test.js`（兩個方向各拉一次）
- [x] AQ15 線路名稱壓在別條線上（車用範本剛建立就有，兩語系各寬度：PWM✕3V3、3V3_AON 貼著 VBAT 與分岔點；PMIC 的 AVDD／AVEE／VGH／VGL 各夾在兩線之間碰到上一條）。`78c-label-avoid.js` 只避方塊與其他名稱。修：把非本網路的線段算進重疊成本、名稱靠近自己的線；圖面檢查加「名稱靠在其他線上」。golden power／layout 名稱位置可能變 完成：`78c-label-avoid.js`：每段線視為細長框（線寬一半＋1），其他網路（不共用接腳或接點、名稱也不同）的線算進名稱放置成本（×2）與「要不要移」的判斷；比對用文字的字形範圍（框高去掉上 30%、下 18%，CJK 字型的行高留白不算）。圖面檢查新增「線路名稱靠在其他線上」（`afLabelAvoid.onWires`）。車用範本 PWM、3V3、VGL 不再壓在別的線上（5 → 0；AVEE、VGH 在相距 20 的平行線之間，離上一條約 1.7，不算碰到）。golden `layout/scrambled` 一個 3V3 名稱位置更新（y 411.5 → 320，避開別的線；有意的變更）。測試 `label-wire-avoid.test.js`（中英；無修正時失敗）。
- [x] AQ16 右鍵選單超出視窗：1366×768 在畫布下半部按右鍵，選單底部到 843，「複製」「刪除」看不到（單選、多選、中英）。`33-context-menu.js` L23–31 插入項目後沒有重新定位。修：插入後量位置往上移或限高＋ E2E 完成：`33-context-menu.js` 加入項目後 `fitMenuInView`：用 offsetTop／offsetHeight（殼層開啟動畫會縮放）把選單往上移到視窗內，最高 100vh−16 並可捲動；單選與多選都適用。E2E `context-menu.spec.js` AQ16（無修正時失敗）。
- [x] AQ17 選取線路後在它的轉角把手上按右鍵，出現畫布選單而不是線路選單（L2102 `rc48-corner-handle` 蓋在線上）。修：把手上的右鍵轉給該線 完成：轉角把手（L2103 起）加 contextmenu：把右鍵轉成該線 `path.wire` 上的 contextmenu 事件，殼層就開線路選單；把手的 pointerdown 只在左鍵時開始拖曳（右鍵不再開始控制點拖曳）。E2E `context-menu.spec.js` AQ17（無修正時失敗）。
- [x] AQ18（決定）多選後按右鍵，選單混入只作用於一個方塊的項目（編輯名稱、新增接腳、依連線排列接腳）；執行後畫面仍多選、但按 Delete 只刪 1 個。選項：A 多選時隱藏單一方塊項目、標題改「N 個方塊」；B 保留但註明並先清除多選（S3 的既有設計） **使用者 2026-12-13 決定：A**（多選時隱藏單一方塊項目，標題「N 個方塊」） 完成：`33-context-menu.js`：多選時隱藏殼層全部的單一方塊項目（編輯名稱、新增接腳、依連線排列接腳、單一刪除），選單標題與 aria-label 改為「N 個方塊」；殼層開啟時會聚焦第一個（已隱藏的）項目，所以焦點落在隱藏項目時移到第一個可見項目（否則 Esc 落到畫布、清掉選取）。測試：E2E `context-menu.spec.js` 多選段加檢查
- [x] AQ19 按 Ctrl+Z 後殼層的「已刪除 1 個方塊［復原］」提示還在，再點會復原更前一步（例如一次移動）。殼層提示，用補丁在 undo／redo 後關閉，或只在堆疊頂端仍是那次刪除時可用 完成：引擎 undo／redo（L330–331）結尾送 `af:history` 事件；殼層補丁 `39h-toast-undo.js` 收到後用殼層自己的關閉鈕關掉帶「復原／Undo」按鈕的通知（其他通知不動）。E2E `toast-undo.spec.js`（無補丁時失敗）。
- [x] AQ20（決定）新增第二個方塊時兩塊只隔 80 單位：接腳名稱擠成「OUT VIN」、連到 IN 的線沿 VIN 的高度走到前一格才轉上，看起來接到 VIN；新增後畫面把第一個方塊推出左緣。建議：新方塊間距 ≥ 兩側接腳名稱寬＋兩格（約 160）、`ggFind` 把非端點接腳的外伸一格設高成本、新方塊在畫面內時不平移（間距是預設值，要問） **使用者 2026-12-13 決定：A**（間距約 160；新方塊在畫面內時不平移） 完成：新增方塊（`#add`）：接在參考方塊右邊的間距 80 → 160；找空位的步距橫向 40 → 160、縱向 40 → 80；新方塊不在畫面內時只平移到剛好看得到（20 px 邊距），不再置中（置中會把參考方塊推出畫面），方塊比畫面寬時才置中。測試：`add-spacing.test.js`（間距 ≥ 160、上緣對齊、新方塊可見、前一個方塊仍露出 ≥ 100 px；未修正時間距 80）
- [x] AQ21 整理預覽左窗「原圖」沒有經過 AX1–AX3（線名重複、疊字「VBAT 3V3_AON」、斜引線），指標「交叉 5、標註衝突 3」偏高，畫布的圖面檢查是 0。修：原圖用畫布目前的 SVG 或同一套標籤處理（core.arrange、frames F7 預期可能要調整） 完成：整理預覽讀畫布名稱的 `uiLiveLabels`（L1685）改為依畫布實際顯示：畫布沒畫或隱藏的名稱（每個網路一個名稱 AX2、與接腳同名 AF15）標 `hidden`，位置取畫出的文字中心（畫布在直線段旁以開頭或結尾對齊），只有畫布畫引線的才保留引線；`uiLabelConflicts`、`uiArrangeLabels`、`uiDraw`、`v4Draw` 跳過 hidden。車用範本原圖：VBAT／3V3 各 3 次 → 1 次、無疊字、無斜引線，標註衝突 2→0（無對照時 3）。golden layout `power`（5V0 兩個名稱 x）與 `scrambled`（3V3 x 48→60）更新為畫出的中心（有意的變更）。F7 不需調整。E2E `arrange-apply.spec.js` AQ21（無修正時失敗）。
- [x] AQ22（決定）預設匯出「PPT 2560×1440（放滿）」最小字 11.1 pt 並出現「字太小」警告，同一張圖用投影片框 1:1 是 13.0 pt；圖只佔頁寬約 79%。疑似 `pageExportDocument`（L438）以含外圍空白的 viewBox 計算再加 3% 頁邊。改「放滿」的計算會改變預設匯出（golden） **使用者 2026-12-13 決定：A**（「放滿」依實際內容外框計算；golden 可更新） 完成：`pageExportDocument`（L438）：頁面（非原始大小、非投影片框）依實際畫出的內容外框（新 `afContentBox`：在畫面外量各元素的 getBBox，排除背景，加 16 單位給線端與箭頭）縮放，不再連同 48 單位白邊；原始大小與投影片框不變。車用範本 2560 × 1440：最小字 11.1 → 12.4 pt、方塊名稱 17.0 → 19.1 pt，「字太小」提示消失（投影片框 13.0 pt）。golden 沒有用到頁面匯出，未變。測試：`export-fill.test.js`（比舊算法放大 > 5%、內容都在頁面內）
- [x] AQ23 .pptx 線路圖例超出投影片上緣約 5.6 pt（`79c` L400 假設四邊留 48 px，`74-export-legend` 讓上方多 32） 完成：`79c` 版面：匯出圖有線路圖例時上方只裁 8（其他三邊仍 48），圖例不再落在投影片上緣外。車用範本 −5.6 pt → 30.9 pt。測試 `pptx-export.test.js` AQ23（無修正時失敗）。
- [x] AQ24 直書方塊（`75-vertical-text`）在 .pptx 變成橫排：`pptxBlock` 沒處理旋轉，`bodyPr` 沒有 `vert` 完成：`79c`：`textRun` 記錄文字是否轉 90°（`vert`）；方塊內是直書文字時 `bodyPr vert="vert"`，每欄一段、由右到左。測試 `pptx-export.test.js` AQ24（無修正時失敗）。另發現：格線開時部分方塊（車用範本車機主機、MCU 等）改直書會因寬高互換不合格線而被引擎還原，狀態列卻顯示「文字改為直書。」——列為 AQ40（未修）。

**P3 小問題與可維護性**
- [x] AQ25 匯出對話框存 JSON 的檔名固定 `archflow-project.json`（L396），「儲存 JSON」（L472）用專案名稱；改成同一套規則 完成：引擎加 `afJsonFileName()`（L472，專案名稱，非字母數字中文的字元換成 -）；「儲存 JSON」與匯出對話框的 JSON（L396，原本固定 `archflow-project.json`）都用它。測試 `json-filename.test.js`（無修正時失敗）。
- [x] AQ26 格線模式拖曳方塊中按 Ctrl+Z：`ggDragging`（L1535–1540）握著舊物件，放開後位移消失；拖曳中按 Delete 會刪掉方塊。修：keydown（L334）與 `undo`／`redo` 在 `drag`／`ggDragging`／`groupDrag` 時直接返回 完成：引擎 L330 前加一道按鍵閘：左鍵在畫布上按住時（任何拖曳：方塊、線段、轉角、接腳、投影片框、LCD），Delete／Backspace／Ctrl+Z／Y／X／V／D 不動作（視窗捕捉階段攔下，殼層與補丁的按鍵處理都不會收到）。測試 `drag-keys.test.js`。
- [x] AQ27 名稱截斷把表情符號切半（L288 `slice(0,200)`、L291 `slice(0,40)`、`cleanLabel`）→ 存檔 `"\ud83d"`、.pptx 顯示 �；改依字元截斷 完成：引擎加 `afCut(s,n)`（不在半個字元處截斷）與共用的 `AF_BAD_CHARS`（控制字元＋落單的半個字元）；commit、開檔清理、接腳／線路／方塊／設計／專案名稱的截斷與 .pptx 名稱都改用它。測試 `control-chars.test.js` AQ27。
- [x] AQ28 連續新增接腳時間距越來越大（10 個 h=200、50 個 1170、70 個 3190、99 個 6530；平均每個 20 → 66 px），是 AQ2 很快超過 3000 的原因 完成：`afArrangeIO`（L1262–1263）：接腳最小間距由邊長的 1.8% 改為 `min(1.8%, 20 單位)`；有接腳找不到位置時（一邊約 50 個以上）整邊的未鎖定接腳平均分布（原本留在舊位置，格線關時疊在一起 0.3）。連續新增輸入：格線開 70 個 3,430 → 1,440、99 個 6,650 → 2,000；格線關 99 個最小間距 0.4 → 20；兩者每個接腳 20（`functionPinsLayer` 的 (n+1)×20）。測試 `pin-pitch.test.js`（無修正時失敗）。
- [x] AQ29 `70-wire-legend.js:10` 的「沒變就不重建」`if(…)return;` 跟註解黏在同一行，被當成註解，每次重畫都重建圖例 完成：`70-wire-legend.js`：把「沒變就不重建」拆回獨立一行；簽章加上線寬（圖例色塊的高度依線寬），避免寬度改了圖例不更新。測試 `wire-legend-reuse.test.js`（無修正時失敗：每次重畫都換新元素）。
- [x] AQ30（疑似）`76-parts-scroll.js:10` 監看整份文件所有 style 變更，拖曳、平移時一直觸發（只讀程式，未量測） 完成：量測確認（車用範本拖曳＋平移約 4.6 秒：觀察器 350 次，元件庫開著時 1,236 次、每次強制版面計算）。`76-parts-scroll.js` 改為只看新增／移除元素判斷面板是否出現（一次查詢、不計算版面；畫布的樣式變化不再觸發），並只監看面板自己的 style；位置改用 `offsetTop`（開啟動畫不影響）。測試 `parts.scroll.test.js` AQ30（20 次重畫量測 21 → 0；無修正時失敗）。
- [x] AQ31 游標還在方塊上時按 Esc，I2C 線名被 `dedupeLabels`（L3052–3066）當成與接腳同名而藏起，移開也不回來；選取時出現「I2(VDD」疊字（匯出不受影響）。修：只因 hover／選取顯示的接腳名稱不算，或 pointerleave 時重算 完成：`dedupeLabels` 不再把設定為隱藏、只在游標停在方塊上時顯示的接腳名稱（`data-af-hide=1`）算進去。E2E `label-hover-dedupe.spec.js`（無修正時失敗）。「I2(VDD」疊字只在游標停留時出現，屬暫時顯示，未另改。
- [x] AQ32（決定）英文用詞不一致：工具列 Tidy preview、對話框 Organize preview／Organize routes；狀態列「power view」小寫 **使用者 2026-12-13 決定：A**（統一 Organize；狀態列 Power view 大寫開頭） 完成：殼層 bundle 中 4 處 `"Tidy preview"`（工具列、指令面板、快速鍵清單、右鍵選單；兩份語系檔相同）改為 `"Organize preview"`；`37-status-kind.js` 狀態列改為「Architecture · Function view／Power view／Power + function」；英文設計類型標籤「Architecture (Power view)／(Function view)」。流程圖編輯器的「Tidy layout」是另一個功能，未改。測試：E2E `en-copy.spec.js` AQ32
- [x] AQ33 英文 1366 寬「未儲存的變更」只剩 24 px 橘點，只有瀏覽器 title；改用 data-tip 完成：`84b-appbar-crumbs.js` `saveStateTip`：存檔狀態按鈕的 title 移到 App 自己的提示（`data-tip`，靠右對齊）與 aria-label；未儲存時說明如何儲存，否則顯示狀態文字。新增 anchor `editor .af2-appbar .af2-save-state`。E2E `en-copy.spec.js` AQ33（無修正時失敗）。
- [x] AQ34 768 高的視窗開整理預覽，指標卡被底部動作列蓋住（捲動高度 865／可見 653） 完成：整理預覽兩張預覽圖的高度由固定 355px 改為 `clamp(220px, 100vh − 504px, 355px)`（引擎 CSS，兩份）：768 高時 264px，指標卡（599–662）在動作列（670）上方；900 高以上不變。E2E `arrange-apply.spec.js` AQ34（無修正時失敗）。
- [x] AQ35 從元件庫加入 LCD 模組後畫面整個移到新元件、原圖不在畫面上；快捷列按鈕叫「標示」，一般方塊叫「名稱」 完成：`90-lcd-module.js` `lcdReveal` 改為與 AQ20 相同的最小平移（畫面內沒有空位時才移，只移到看得見）；殼層快捷列電路符號／LCD 的按鈕「編輯標示／標示」改為「編輯名稱／名稱」（英文 Edit name／Name），與一般方塊及 LCD 面板一致。測試 `lcd-reveal.test.js`（無修正時失敗：移動 336 vs 置中 336；修正後 92）、E2E `lcd-head.spec.js` AQ35。
- [x] AQ36 新增接腳並改名為 VIN 後，狀態列仍是「已新增 IN1」 完成：`afRenamePin`（L291，面板欄位與畫布就地編輯共用）改名成功後通知「接腳已改名為 VIN。」／'Pin renamed to VIN.'。測試 `pin-rename-notice.test.js`（中英；無修正時失敗）。
- [x] AQ37 投影片框開再關後，縮放 79% → 76%、圖移位 完成：`85-slide-frame.js` `setSlide`：開啟框時記下開啟前與 fit 後的畫面；關閉時若畫面仍是 fit 後的樣子（使用者沒移動），恢復開啟前的縮放與位置。測試 `slide-camera.test.js`（無修正時失敗）。
- [x] AQ40（2026-12-13 修 AQ24 時發現；等使用者）格線開時把方塊文字改為直書，方塊寬高互換若不合格線（車用範本的車機主機、車用電池、解串器、MCU、PMIC），引擎還原整個變更，但狀態列仍顯示「文字改為直書。」，看起來像成功。`75-vertical-text.js` `setTextDir` 在 `commit()` 後沒有確認。建議：被還原時改說明原因（例如「方塊轉向後會與其他方塊或線路重疊，未改為直書」），或只改文字方向、不互換寬高 完成：（使用者 2026-12-13：B）`75-vertical-text` `setTextDir` 只改文字方向、不再互換寬高，格線不會因此拒絕；名稱太長時縮小標題（最小 12）與副標（最小 8），改回橫書時恢復原字級；仍放不下時提示「名稱比方塊長，請把方塊拉高」；方向沒有改變時提示「文字方向沒有改變。」。直書時數值列固定在方塊底部。E1 測試 `block.vertical.test.js` 改為預期方塊尺寸不變，新增 AQ40 測試（車用範本每個方塊都能改直書、提示正確、文字在方塊內；無修正時 3 項失敗）。
- [x] AQ38（決定）1024 寬開車用範本時右側方塊在畫面外而沒有提示（AD6 開啟縮放下限的取捨） **使用者 2026-12-13 決定：B**（維持可讀縮放，提示還有內容在畫面外） 完成：完成（2026-12-13，決定 B）：開啟時保留可讀縮放；有內容在畫面外時，畫布左上（線路圖例下方）顯示「還有內容在畫面外」＋「適合畫面」＋✕；平移、縮放、適合畫面或關閉即消失。補丁 `31b-offscreen-hint.js`，引擎 `fitReadable` 呼叫。測試 `offscreen-hint.test.js`。
- [x] AQ39（決定；2026-12-13 修 AQ10 時發現）格線關閉時，整理預覽的「整理線路」候選會讓線貼著方塊邊走並經過別的接腳：`tests/golden/layout/scrambled.project.json` 關閉格線 → 整理預覽，候選有 4 處（x=320 的線沿兩個方塊右緣、經過 UART 接腳；y=400 沿方塊上緣）。目前仍可套用（`frames` F7 依此套用）。可用 AQ10 的 `uiPinHits` 擋下或加成本，但會改變格線關閉時能否套用與 golden `layout` 的候選數據；要不要改、改成擋下還是降低排名，等使用者決定。圖面檢查加「線經過別的接腳」也一起決定 **使用者 2026-12-13 決定：B（不擋，降低排名）＋圖面檢查加「線經過別的接腳」** 完成：B：整理預覽（L1817）算出各候選的 `uiPinHits`（貼邊或經過別的網路接腳），比原圖多的候選照樣可套用，但預設選取依（處數, 分數）排在後面，按鈕加「貼邊／經過接腳 N」標記（`.v4-note`）；可否套用與 golden 不變。圖面檢查：`50-diagram-check.js` 加「線經過別的接腳」（`wiresOverPins`：畫面路線的線段經過其他網路的接腳；`window.afDiagramCheck.overPins`）。三個範本 × 格線開／關 × 兩種檢視都是 0 項。測試：`diagram-check-overpin.test.js`（偵測；亂排圖格線關閉的「整理線路」仍可套用並有標記）

**沒有測試的路徑**（覆蓋率；修到相關項目時順便補）：非格線線段拖曳（`moveSegment`、`insertDogleg`，見 AQ1）、`junctionInspector`、`afAddFunctionPort`、線路電壓電流面板（L1430–L1435）、LCD 連接器分頁 `lcdCnTab`、`lcdRemapPins` 原地改名、背光數值欄與腳位 textarea 按鍵、88 的「整張圖」選項、86 緊湊排列的手動路徑、62 靠右對齊與水平置中。

### 流程圖設計完整稽核（FQ 系列；使用者 2026-12-14：「接續稽核 在 v2-fix 上開始稽核流程圖設計。 可以開啟子代理」；**全部等使用者挑選與排序，未經同意不要開始修**）
**使用者 2026-12-14 決定：「先做第一批」**——FQ1、FQ2、FQ4、FQ5、FQ6、FQ7、FQ8（每項一個 commit；第二、三批仍等使用者）。
**使用者 2026-12-14 決定：「完成剩下的 按照你的建議」**——第二批 FQ3 A、FQ9 A、FQ10、FQ11、FQ12 A、FQ13 A、FQ14–FQ17、FQ18 A、FQ19、FQ20 A、FQ21、FQ22 A、FQ23 A、FQ24 → 第三批 FQ25–FQ42（FQ28 B 列為已知限制）。
做法（只讀，未改程式；v2-fix 84fa8ff）：四個子代理平行——UI／UX（完整 App，1024–1920 × 中英 × 範本／空白）、探索測試（存開檔來回、29 種壞檔、19 種操作的復原／重做、多設計、語系切換、50–500 步、40 組隨機資料、自動暫存、EX2 `.flow.json`）、引擎邏輯（把已套補丁的編輯器原始碼抽出格式化後讀，14 組案例 × 原樣／整理後量端點、穿越、標籤重疊、超框、viewBox；用 mermaid 11 實際 parse／render；AF_COVERAGE：492 個函式執行過 229 個）、補丁（30 個 `af2-flow-frame` frameSrcFix 在中、英、重新整理、切換設計後都是 applied）。主 session 親自重現 FQ1、FQ2、FQ3、FQ4、FQ6、FQ7（edges 缺少→整張清空）、FQ8、FQ22。證據與重現腳本見 `docs/archive/fq-audit-2026-12-14.md`。
位置：流程圖編輯器的 minified 原始碼是殼層 bundle 內的字串（app HTML **L5532**，`$f=`；可搜 `function Q2(){`、`className:"fl-edit"`），CSS 在 L5533–5733；宿主（資料清理 `Pf`／`uu`、`window.afFlowHost`）在 L5734；中英行號相同。修改方式多半是 `frameSrcFix`（00-core）。標「（決定）」的要先問。

**P1 資料改錯、無聲遺失、功能結果錯**
- [x] FQ1 選了一個步驟時，UX18 的輸入法代理欄位會把焦點從殼層搶回流程圖：點專案名稱按 End、Backspace → 選取的步驟被刪（16→15），專案名稱不變；打 XYZ → 步驟被改名；「重新命名設計」對話框、Ctrl+K 指令面板、設計選單（↓ 不動）都一樣；匯出 → Esc 焦點回到代理欄位（VS24 失效），在「匯出」上按 Space 打不開。根因：`53-flow-ime.js` `sync()` 在框架 `focusout` 時只看框架的 `activeElement===body` 就 `p.focus()`。建議：只在框架真的有焦點（`d.hasFocus()`／`frameElement===parent.document.activeElement`）時才取焦，移除 focusout 觸發；86 把 `#afImeProxy` 視同 body；E2E：選步驟後點專案名稱按 Backspace，步驟數不變。 完成：53-flow-ime.js：代理欄位只在流程圖框架本身有焦點時（父文件 activeElement 是框架，或最近一次按壓在框架內、之後焦點沒移到框架外）才取焦；86 把 #afImeProxy 視同 body。E2E flow-focus-steal.spec.js（2 項）。
- [x] FQ2 在改名框、右側「文字」欄、寬高或 select 裡按 Ctrl+S 不存檔、不提交，也沒有 preventDefault（實機跳「另存網頁」）；架構圖欄位的 Ctrl+S 會存（同 PQ1）。位置：編輯器 keydown 遇到 INPUT／TEXTAREA／SELECT 先 return（53 只放行代理欄位）。建議：比照 49j，Ctrl／⌘+S 在任何欄位都 preventDefault、先提交（`Ar(!0)`／blur）、下一個 task 再 `Bt.save()`，焦點回原欄位。 完成：新補丁 54c-flow-save-commit.js（3 個 frameSrcFix）：欄位裡的 Ctrl／⌘+S 交給編輯器的存檔，存檔先讓欄位失焦、下一個 task 再存並把焦點還回；改名框的 Ctrl+S 先提交（同 Enter）再存。E2E flow-save-commit.spec.js（2 項）。
- [x] FQ3（決定）編輯器允許的範圍比宿主 `Pf` 寬，存檔時無聲截掉：步驟 1024→500、連線 1024→499（501 步再 Ctrl+D 新的消失）、欄 14→12、欄寬 990→800（重開後步驟的 lane 與畫面不符）、文字 360→300 字；標籤輸入「是」宿主改成「Y」而編輯器仍顯示「是」。A：編輯器套用同樣上限（改名框 maxLength 300、滿 12 欄停用「新增一欄」、欄寬上限 800、到 500 步停止新增並提示、標籤正規化同步）；B：放寬 `Pf`。建議 A（原則：`Pf` 不比編輯器嚴）。 完成：使用者選 A。新補丁 54i-flow-limits.js：kt 擋下超過 500 個圖形、1000 條連線、12 欄的編輯並提示；文件套用 Pf 的截斷（文字 300、標籤 60 並去頭尾空白、是／yes→Y、否／no→N、欄名 40、欄寬 140–800、標題 80）；改名框與「文字」框 maxLength；拖欄寬上限 800。E2E flow-limits.spec.js（2 項）。
- [x] FQ4 新 id 由 `Date.now()%1e5` 加計數器產生（編輯器 `Bf`／`jr`、宿主 `h4`），不檢查既有 id：隔天在同一個 100 秒週期開檔新增 3 步，原本的 n2、n3 被改名、出現 2 組重複 id；貼上也會撞；重複 id 的步驟一起改名、一起刪、一起移動，同 id 的兩條線只畫一條。建議：`jr` 跳過 `d.current` 已有的 id；`Pf`／`Ug` 把重複 id 改成新 id（連線依第一個對應）並計入 `afRepairs`。 完成：新補丁 54d-flow-unique-ids.js：編輯器的 jr 產生 id 時跳過圖上已有的步驟、連線、分欄 id（開檔時已重複的 id 由 FQ7 處理）。E2E flow-unique-ids.spec.js（固定時鐘，圖上放計數器接下來的 80 個 id，Tab 新增 3 步；修正前 3 個重複）。
- [x] FQ5 文字、標籤、欄名、標題含控制字元（U+0000–U+001F 除 \t\n\r、U+FFFE；從 Word 貼上常見 U+000B）時，SVG 是不合法的 XML 卻顯示「已匯出 SVG。」，PNG 預覽「0 × 0 px」、下載無聲失敗；開檔也原樣保留（同 PQ7）。建議：比照 49n／`afStripControl`，在 `Pf`、`Ug`、改名提交 `Ar`、「文字」欄移除；開檔的移除計入 `afRepairs`；匯出 `go()` 加 onerror 提示。 完成：新補丁 54e-flow-control-chars.js：編輯器的 Xa（所有文件都經過：編輯、復原、載入）清掉控制字元（U+000B／U+000C 換空白，其餘與 U+FFFE／U+FFFF 移除），SVG 序列化再過濾一次；54 的 PNG 載入失敗時提示「匯出失敗，請改用 SVG。」；引擎 L556、L557 開檔時 afStripControl（兩份）。單元 control-chars.test.js FQ5（2 項）。
- [x] FQ6 用方向鍵（或拖欄寬）把步驟移到別欄時 `node.lane` 不更新：畫面在第 2 欄、資料仍是 l1，Mermaid 放在 `subgraph Ll1`，按「整理版面」被搬回第 1 欄。位置：只有拖曳結束會 `Ve(ir,Tt.lanes)`。建議：在 `kt` 前統一用 `Ve` 依位置重算 lane。 完成：新補丁 54f-flow-lane-follow.js：編輯器 kt（所有編輯）在有分欄時讓每個步驟的 lane 等於中心點所在的欄（與拖曳結束的 Ve 同一規則，已一致的圖不變）。E2E flow-lane-follow.spec.js（拿掉補丁時失敗）。
- [x] FQ7 開檔清理（L556 `afFlowDiagram`、L557 EX2、宿主 `Pf`）：**edges 缺少或為 null 時 `Pf` 丟例外，整張流程圖被換成空白**（節點都合法）；`x:1e15` 原樣保留（匯出預覽 2000000000000416 × … px，`1e308` 時 console 錯誤、預覽 Infinity）；重複的步驟／連線／欄 id 保留並寫回；id 超過 80 字時節點被截短、連到它的線全部消失；截斷與丟棄一律只提示「已開啟 1 張設計。」（同 PQ11）。建議：寫 `afFlowOpen`（比照 49w `afSeqOpen`）：edges 不是陣列當 `[]`、座標夾在 ±999990、重複 id 改名、edges 的 from／to 同樣截 80 字，修補數計入 `afRepairs`。 完成：新補丁 54g-flow-repairs.js（引擎層 afFlowClean／afFlowOpen）：以 Pf 的規則先清理並計數——缺少或不是清單的 nodes／edges 當空清單（不再整張清空）、id 截 80 字連同連線、重複或缺少的 id 改新 id（連線依第一個）、座標夾在 ±999990、寬高／顏色／線寬／方向／長度照 Pf；超過 500 步、1000 條線、12 欄、未知類型、斷線、自連線略過；全部計入 afRepairs。不在圖上的分欄引用安靜地清掉（從別張圖貼上的步驟會帶著，屬正常存檔）。引擎 L556、L557 呼叫 afFlowOpen（兩份）。單元 flow.repairs.test.js（4 項）。

**P2 明顯 UX／無障礙問題**
- [x] FQ8 選了步驟時，焦點在工具列、調色盤、縮放按鈕上按 Tab 會新增一步（17→18）、Enter 開步驟改名框而不是按下按鈕、方向鍵移動步驟、Delete 刪步驟；只用鍵盤時要先 Esc 才走得出畫布（同 PQ12）。建議：比照 49q，`frameSrcFix` 讓編輯器 keydown 在目標是 button、`[role=radio]`、menuitem 或在對話框內時把 Enter／方向鍵／Delete／Tab 交給該元素。 完成：新補丁 54h-flow-widget-keys.js：編輯器 keydown 的目標是按鈕、連結、radio、tab、選單項目、選項或在選單／清單／radio 群組／對話框內時，非 Ctrl 的按鍵（Escape、F2 除外）交給該元素；radio 群組的方向鍵移動選擇與焦點。E2E flow-widget-keys.spec.js（2 項）。
- [x] FQ9（決定）只用鍵盤無法選取既有的步驟或連線（畫布沒有可聚焦的東西；刪除後 Ctrl+Z 選取就消失），報讀器只讀到攤平的文字「Y N Y N 上電開始…」（`svg role="application"` 不可聚焦，節點沒有 role／名稱）。A：右側面板加「步驟清單」（按鈕，點了選取並捲到該步）當鍵盤入口，`role=application` 改 `group`＋說明；B：畫布可聚焦，方向鍵在步驟間移動並以 live region 唸出「步驟 名稱，形狀，下一步…」（與現有方向鍵移動衝突，要另設按鍵）；C：維持。建議 A。 完成：使用者選 A。新補丁 54j-flow-step-list.js：沒有選取時的右側面板加「步驟清單」（圖片以外的步驟，按鈕；選取、uc 捲到該步、把鍵盤交給畫布），畫布 role=group 並說明用步驟清單選取；清單最高 260 px 可捲動。golden flowchart export.svg 根元素 role／aria-label 隨之改變（有意，FQ12 再改匯出）。E2E flow-step-list.spec.js。
- [x] FQ10 懸停出現的「＋」把手（點擊區 29×29）蓋住判斷的 Y／N 標示與出線起點：點 Y 想選連線，結果新增一步（16→17），判斷變成三個出口、Y／N 改走兩側。建議：該側已有出線時不畫那一側的「＋」，或把手移到標示外並縮小點擊區。 完成：新補丁 54k-flow-handles.js：某一側已有帶標示（Y／N 等）的出線時（依路徑起點判斷在哪一側），那一側不畫「＋」把手；無標示的出線維持。E2E flow-handles.spec.js。
- [x] FQ11 視窗寬度 ≤ 1100 px 時 `.fl-btn span{display:none}` 讓右側面板 7 顆按鈕（依負責單位分欄、附加圖片、複製一份、刪除、反轉方向、重新繞線、刪除連線）變成沒有名稱也沒有提示的圖示（L5655 media query）。建議：只隱藏 `.fl-bar .fl-btn span`（面板 250 px 放得下文字），或補 `aria-label`／`title`。 完成：新補丁 54l-flow-narrow-panel.js：1100 px 以下只隱藏 .fl-top／.fl-bar 的按鈕文字，右側面板按鈕保留。截圖 1024×768 確認面板放得下。E2E flow-narrow-panel.spec.js。
- [x] FQ12（決定）流程圖編輯器沒有用內嵌的 Source Han Sans TC（`document.fonts` 一直 unloaded；字型清單 `"Noto Sans TC",…`），文字寬度與換行依電腦而不同（同一段 239.9 px 對 229.7 px）；SVG 匯出沒有 `@font-face`、沒有 `<title>`，根元素還是 `role="application" aria-label="流程圖畫布"`（同 PQ22）。A：字型清單最前面加 Source Han Sans TC，SVG 經 `afSvgDownload`，PNG 繪製前內嵌字型，匯出時 role 改 img 並以圖名作 `<title>`（會改現有排版高度）；B：只改 SVG 匯出，畫面維持系統字型。建議 A。 完成：使用者選 A。新補丁 54m-flow-fonts.js：編輯器字型清單 de 與頁面 body 改為 Source Han Sans TC、Noto Sans TC、PingFang TC、Microsoft JhengHei…；框架載入 400–700 字重後重畫（__flow.redraw）；匯出根元素改 role=img；54 的 SVG 下載經 afSvgDownload（內嵌字型＋<title>）、PNG 由帶字型的 SVG 繪製。golden flowchart 更新（字型清單、根元素、下載檔的 <title> 與 @font-face、Y 標示寬 23→22）；golden 測試把測試字型的 file: 路徑換成固定字樣。單元 flow.fonts.test.js（2 項）。
- [x] FQ13（決定）在流程圖打開殼層「鍵盤快速鍵」，列的大多是架構圖的鍵（Ctrl+X、Alt 拖曳、A/T/B/P/G/F、右鍵）與時序、魚骨圖、時程段落；「Shift ↑ 一次移動 10 px」與流程圖實際（方向鍵 10 px、Shift 1 px）相反；Ctrl+X、F 在流程圖沒作用也沒提示。建議：流程圖開啟時只顯示「一般」（去掉不適用的列）與「流程圖」兩段，補方向鍵 10／1 px、F2、Esc、Delete、Tab／Shift+Tab。不支援的鍵：A 照 PQ14 在狀態列說明；B 維持靜默。建議 A。 完成：使用者選 A。新補丁 54n-flow-keys.js：流程圖開啟時快速鍵清單只顯示「一般」（去掉 SCHED_HIDE_ROWS 的方塊列）與「流程圖」，流程圖段落補 Enter／F2、方向鍵 10 px／Shift 1 px、Delete、Esc、Ctrl＋C／D／A、步驟清單；Ctrl＋X（無選取文字）與 A／T／B／P／G／F（沒有選取步驟時）在 App 與編輯器內都在狀態列說明。E2E flow-keys.spec.js。
- [x] FQ14 文字換行 `ec` 不斷第一個字詞：`PANEL_VDD_ENABLE_TIMEOUT_CHECK` 在 160 寬的方塊一行 247 px，匯出被 viewBox 裁掉；50 字的訊號名文字框寬 387 px；文字長高（60→120）後蓋住正下方的步驟 20 px，流程檢查沒報。建議：單一字詞超過寬度時逐字切（`_` 後優先）；長高時把正下方同欄步驟往下推，或流程檢查加「步驟重疊」。 完成：新補丁 54o-flow-wrap.js：ec 的第一個字詞放不下時也逐字切（_ 在可放部分的後半時在 _ 後切）；kt 中步驟長高（位置不變）且離下方同欄步驟不足 30 px 時，下方同欄（左右有重疊）的步驟全部往下移長高的量。E2E flow-wrap.spec.js。
- [x] FQ15 FC3「數值與單位同一行」在半形括號前失效：英文範本本身就顯示「Turn on panel VDD (3.3 | V)」「Wait 2 frames (~35 | ms)」；「-40 °C」負號、「100 nF」「115200 bps」也會斷。位置：`39f-flow-units.js`（`[^\s…]+` 先把「(3.3」吃成一個詞）。建議：開括號（`(（[「~`）自成一詞並黏住下一個詞，符號加 `-−`，單位補 nF／µF／uF／pF／dB／bps／kbps／Mbps／小時；測試補英文範本。 完成：改 39f-flow-units.js（FC3 實際生效的那一層）：記號前可有開括號 ( [ （ 「，比較符號加 - 與 −，單位加 nF／µF／uF／pF／dB／kbps／Mbps／bps／小時。單元 flow.units.test.js（2 項；修正前第 1 項失敗）。
- [x] FQ16 連線標籤不避開圖形、其他標籤與其他線：長的回頭線標籤壓在判斷菱形與 Y 標示上；範本 N 改成「N：ID 錯誤」後被回頭線穿過、長標籤蓋住菱形尖端；中英範本原樣也有 e28 的 N 被 e30 穿過；匯出的 viewBox 只算路由點 ±30／±12，長標籤被裁掉 37 px。建議：Q2 外框納入每個標籤矩形；判斷標籤距離改 `max(30, 寬/2+8)`；一般標籤與圖形或其他標籤重疊時沿路徑前後找空位。 完成：新補丁 54p-flow-labels.js：標籤沿連線試數個位置（判斷：max(30, 寬/2+8)、再 +20、+40，不超過一半；其他：50／38／62／26／74／15／85 %），取第一個不碰任何步驟與其他連線的位置；匯出外框納入每個標籤框（取整）。golden flowchart 更新（範例 e28 的 N 右移 40 px，避開回頭線）。單元 flow.labels.test.js（2 項）。
- [x] FQ17 Mermaid 匯出只把 `"` 換成 `#quot;`：「a <f> & g」變「a  & g」、「N <no>」變「N 」、`<b>bold</b>` 只剩 bold、「#35;」變「#」（mermaid 11 實際 render）。建議：依序 `#`→`#35;`、`<`→`#lt;`、`>`→`#gt;`、`"`→`#quot;`（已驗證 `#lt;f#gt;` 顯示為 `<f>`）。 完成：新補丁 54q-flow-mermaid-escape.js：Mermaid 文字依序 # → #35;、< → #lt;、> → #gt;、" → #quot;，換行仍 <br/>。golden flowchart export.mmd 更新（「重試次數 #lt; 3？」）。單元 flow.mermaid.test.js。
- [x] FQ18（決定）「整理版面」不移動註解與圖片（D2 只排其他類型），步驟會被排到註解上面（重疊）。A：註解與圖片跟著最近的步驟保持相對位移；B：註解不動，步驟避開。建議 A。 完成：使用者選 A。新補丁 54r-flow-tidy-notes.js：D2（整理版面與範本）排完後，每個註解與圖片依原本中心最近的步驟保持相對位移。單元 flow.tidy-notes.test.js。
- [x] FQ19 編輯器 render 出錯時永久空白（注入錯誤模擬；Ctrl+Z、切換設計、新增流程圖都還是空白、沒有提示；model 保留最後正確內容），沒有錯誤邊界（同 PQ3；40 組隨機資料未自然觸發，屬預防）。建議：比照 49k，`createRoot` 加 `onUncaughtError`：提示並用 `afFlowHost.getDoc()` 重新載入（10 秒內第二次不再重載）。 完成：新補丁 54s-flow-crash-reload.js：編輯器 createRoot 加 onUncaughtError：提示並 location.reload()（框架從宿主讀最後一次的內容）；10 秒內第二次只提示請重新整理頁面。E2E flow-crash-reload.spec.js。
- [x] FQ20（決定）步驟多時編輯延遲：「文字」欄每打一字 100 步 52 ms、200 步 139 ms、500 步 794 ms；方向鍵 500 步 1223 ms。原因：文件每變一次就重算全部連線路徑（`br` useMemo 逐條 `Tg`），只改文字也重算。A：路徑依兩端步驟的位置與尺寸快取，只改文字不重算；B：上限降到 200 並在接近時提示。建議 A，做不到時先 B。 完成：使用者選 A。新補丁 54t-flow-route-cache.js：br 以步驟 id／類型／位置／尺寸與連線 id／兩端／兩側組成鍵，鍵不變時沿用上次的路徑 Map。單元 flow.route-cache.test.js。
- [x] FQ21 大圖 PNG：預覽尺寸寫倍率前的大小（120 步 2× 顯示 456 × 22224，實際 228 × 11112）；500 步（高約 51000 px）降到 1× 仍超過瀏覽器畫布上限，`toBlob` 給 null → page error `createObjectURL`，沒有下載、沒有提示，對話框也關了。位置：`54-flow-export.js` `while (s > 1 && …16000)`、`c.toBlob(b => { dlg.close(); f.saveFile(…)`。建議：依瀏覽器上限（邊長 ≤ 32767、面積 ≤ 2.68 億 px）先算實際倍率並顯示在預覽；1× 仍超過時提示改用 SVG 並停用 PNG；`b` 為 null 時提示。 完成：改 54-flow-export.js（UX19 對話框本身）：pngScale 算出實際倍率與尺寸（超過 16000 px 一邊時降倍率；瀏覽器上限一邊 65535 px、面積 2.68 億 px），預覽顯示實際尺寸並註明降為幾倍；1× 仍超過時說明請改用 SVG 並停用 PNG 下載；toBlob 給 null 時提示，不再呼叫 saveFile。E2E flow-export.spec.js 新增一項。
- [x] FQ22（決定）插入圖片後按「儲存」或 Ctrl+S，殼層彈出「提醒：流程圖裡的圖片只在本次開啟期間保留，沒有存進專案檔。」，但檔案裡有圖（UX6 之後就不對了；L5734 殼層 effect 監聽 `#saveProject`，toast id `flow-img`）。A：45 加 MutationObserver 移除這則 toast（殼層沒有原始碼，依 CLAUDE.md 加在殼層之後）；B：直接改 L5734 bundle 字串刪掉這個 effect。建議 A。 完成：使用者選 A。新補丁 54u-flow-image-toast.js：MutationObserver 看到殼層的 flow-img 提醒（中英）就先隱藏並按它自己的「關閉」（不移除 React 的節點）。E2E flow-images.spec.js 加一項檢查（拿掉補丁時失敗）。
- [x] FQ23（決定）流程圖的復原紀錄在切換設計或切換語系後清空（`afFlowApi.load` 設 `past:[]`；架構圖依設計保留）。A：依設計 id 保留 past／future；B：接受並記在說明（同 PQ34 A）。建議 A（至少切換設計）。 完成：完成（A；54v）：每個流程圖設計的 past／future 依設計 id 存在 App 視窗（Xa 每次取文件時記下），切回該設計且文件與紀錄結尾相同時還原；切換語系會重新載入整個 App，仍清空（同 PQ34 A），快速鍵清單流程圖段加 Ctrl＋Z 列註明。E2E flow-undo-keep、flow-keys。
- [x] FQ24 輸入法組字中點了另一個步驟，送出的字改到新選的步驟（組字框還畫在原步驟上）。建議：`compositionstart` 記住步驟 id，`commit()` 改那一個；或選取改變時結束組字並清空。 完成：完成（53）：組字中按到別的步驟、連線或畫布時，組字中的文字在選取改變前交給原本的步驟（同文字欄位點別處會送出組字），組字結束；之後的組字給新選的步驟。E2E flow-ime 加一項。

**P3 細節、一致性、維護**
- [x] FQ25 連線端點沒落在圖形邊上：文件圖形下方出線離波浪底邊 9 px、輸入／輸出圖形左右側離斜邊 8.5 px、等待圖形頂邊對齊時離圓弧 7 px；`zg` 的 `t.type==="delay"&&a!=="t"&&a!=="b"` 在只會是 t／b 的分支裡，永遠不成立。建議：io 左右端點內移 e/2、document 底端點 y=h−0.12h、修正 zg 條件。 完成：完成（54w）：Uo 端點落在畫出的邊上（輸入／輸出左右內移 k/2、文件底部 y=h−0.12h），zg 對齊範圍留在直邊（等待圖形右側扣 h/2、文件側邊避開波浪），死條件移除。單元 flow.endpoints（新，舊碼 3 項皆失敗）。
- [x] FQ26 改圖形種類不重算高度：3 行的「處理」改成「判斷」有 1 行超出菱形、改成「連接點」8 行全在 40×40 外；開檔也不補高（13 行文字留在 60 高）。建議：改形狀時 `h: Jo(...)`；開檔時 h 小於 `Jo` 的補高。 完成：完成（54x）：右側面板改圖形種類時依文字算高度（Jo，置中於原位置）；改成連接點且文字超過 2 字時換成下一個空字母並提示（Ctrl＋Z 復原）；載入設計與開檔時依行數補高（只增不減、不套用圖形預設高度）。E2E flow-shape-height（新；舊碼失敗：13 行 60 高）。
- [x] FQ27 Mermaid id 用 `replace(/[^\w]/g,"")` 清理會撞名（a-1 與 a1 都變 `na1` 產生自環、中文 id 全變 `n`、欄 L2 與 L-2 撞；只發生在外部 JSON）；匯出不含圖名與方塊顏色。建議：用索引產生 id（n0…），加 `title` 與 `style`。 完成：完成（54y）：Mermaid 圖形 id 依順序 n0…、欄 L0…（不再撞名）；圖名寫在 front matter（title: "…"）；每個圖形加 style（自己的或圖形種類的填色與線色）。golden export.mmd 更新（有意）；單元 flow.mermaid 加一項（FQ17 斷言改為 n0／n1）；mermaid 11 實際繪製確認圖名與顏色。
- [x] FQ28（決定）路由器不避開方塊（FC2 已記錄）：隨機 30 步整理後仍有線穿過方塊。A：候選路徑都被扣分時加繞外側的候選；B：列為已知限制。建議 B。 完成：完成（B，使用者 2026-12-14「按照你的建議」）：列為已知限制，不改程式；記在接手指南已知限制與 CHANGELOG。
- [x] FQ29 系統剪貼簿是文字時按 Ctrl+V，貼出的是先前內部複製的圖形（多 3 個舊圖形）。位置：`Zo.current&&(u.preventDefault(),Ko())`。建議：`clipboardData` 有 text/plain 且不是剛才內部複製的內容時不貼 Zo。 完成：完成（54z）：Ctrl＋C 同時把圖形文字放上系統剪貼簿並加這次複製的標記（自訂型別）；Ctrl＋V 只在剪貼簿有這個標記（或瀏覽器拒絕寫入、剪貼簿沒有可貼內容）時貼上圖形，否則提示；選取步驟時貼上文字仍改寫步驟（UX18）。E2E flow-paste-text（新；舊碼失敗）。
- [x] FQ30 不改資料的動作也產生復原步驟：點已選的同一顏色佔一步；點已選的同一圖形把寬度 180→160、x 40→50（FC2 或手動尺寸被重設）；連續方向鍵每按一次一步。建議：`It`／`kt` 新舊相同時不推入 past；`O.type===l` 時直接 return；500 ms 內連續方向鍵合併成一步。 完成：完成（54za）：kt 收到與目前相同的文件時不推入復原、不重畫；點目前的圖形種類不做事（不重設大小）；同一選取 500 ms 內的連續方向鍵合併成一步（中間有其他動作或復原過就重新算）。E2E flow-noop-undo（新；舊碼多 2 步）。
- [x] FQ31 新建範本或空白圖後，編輯器與 `model.flowchart` 不一致直到第一次編輯：範本立即存檔存成 FC2 之前的版面（n3 w160 y260 對畫面 w180 y200）；空白圖第一次存檔沒有 `lineDefault`、第二次才有；`model.title` 是 ""、畫面顯示「未命名流程圖」。建議：新建範本在宿主端直接套用整理後版面、`Qi()` 補 `lineDefault`，或 `afFlowHost.ready` 時回寫一次正規化後的文件（不標記未儲存）。 完成：完成（54zb）：每次載入編輯器（新設計、切換設計、框架第一次載入）後，把編輯器的文件經 afFlowHost.change 寫回專案，原本未變更就維持未變更；未命名圖保留空標題（隨語系顯示）。單元 flow.model-sync（新）；golden flowchart 的「保留每個存檔值」改為：與編輯器顯示的一致，只有 FC2 重排的 x／y／w 不同（有意）。
- [x] FQ32 匯出檔名只有設計名稱「LCD 面板上電流程.png」，其他設計是「專案 - 設計」（同 PQ25）。位置：`$o=()=>(Bt&&Bt.title()||…)`。建議：改用 `parent.afDownloadBase`。 完成：完成（54zc）：$o 改用 parent.afDownloadBase（專案 - 設計，替換檔案系統不接受的字元），沒有引擎時維持原規則；PNG／SVG／Mermaid 以外的 .flow.json 也一樣。E2E flow-export 加斷言（舊碼得到「LCD 面板上電流程」）。
- [x] FQ33 維護：流程圖補丁（39d–39g、45、47、53、54、54b）的 anchor 都是 `editor .layout`（架構圖就有，永遠通過），STATES 沒有 flow；英文的流程圖 frameSrcFix 沒有 E2E 檢查（同 PQ35）。建議：STATES 加 `flow #af2-flow-frame`，`patch-anchors` 加一項：中文與切英文後 `af2-flow-frame` 的 fix 全部 applied。 完成：完成：產生器 STATES 加 flow；流程圖補丁（39d–39g、45、53、54 系列）的 anchor 改為 flow #af2-flow-frame，39c、49c、49g 加一個；patch-anchors 加一項：中文與切英文後 missing('flow') 為空、af2-flow-frame 的 78 個 fix 全部 applied。
- [x] FQ34 維護（讀程式）：互相依賴的 frameSrcFix 沒綁在一起——FC2 (1)／(2) 括號成對（只套到 (2) 會語法錯誤、編輯器空白）、FC1 `af2Full`、FC4 `af2Ti`、UX18 第 1、2 個。建議：`frameSrcFix` 支援群組，全部找得到才一起套用。 完成：完成：frameSrcFix 第 5 個參數 group；同組在第一個成員處依序套用，全部找得到唯一一處才套用，否則都不套用（找到但同組缺的標 group）。FC1（af2Full）、FC2 範例 (1)(2)、FC4（af2Ti）、UX18 前兩個設為群組；afFrameClipboard.fixes() 帶 group、新增 trial() 供測試。單元 frame-fix-groups（新）。
- [x] FQ35 維護：死碼與重複（同 PQ36）：53 啟動時的 `flowFrameHook(...)`、54 啟動時的 `flowExportInstall` 空轉；47 的 `UX9 flowchart JSON entry` 只改舊匯出選單（UX19 後到不了，編輯器的 `Cc`／`Ig`／`Pg` 也到不了）；`afFlowUnits.re` 是 39f 正規式的複本、`afFlowImages.count` 沒人用；39c、53、86c 各掛一個 body subtree MutationObserver。建議：刪死碼（先用測試確認）、合併觀察器。 完成：完成：刪除 53 啟動時的 flowFrameHook、54 啟動時的 flowExportInstall（框架此時都不存在）、47 的 UX9 flowchart JSON entry（UX19 後選單打不開）、39f 的 afFlowUnits、45 的 afFlowImages.count；39c、53、86c 的 body 觀察器合併為 00-core 的 onBodyChange（依檔案順序呼叫，錯誤仍拋到頁面）。
- [x] FQ36 匯出對話框細節：「包含圖片」沒有被記住，取消勾選會改到編輯器這次開啟期間的狀態；遮罩只蓋流程圖 iframe，殼層頂列與狀態列沒變暗仍可點（其他設計的匯出蓋住整個 App；DR5 相關）。建議：記住「包含圖片」且不改編輯器狀態；開啟時殼層 `.af2-appbar`、`.af2-status` 加 `inert` 與遮罩。 完成：完成（54）：「包含圖片」是匯出自己的選項並記住（localStorage），開啟時暫時套用、關閉時還原編輯器原本的顯示；開啟時殼層（框架以外的兄弟元素一路到 body）加 inert 與變暗，關閉（open 屬性移除時，早於 86 的焦點還原）即解除。E2E flow-export-modal（新；舊碼失敗）。
- [x] FQ37 步驟顏色的 title／aria-label 是英文小寫 slate、teal、blue…（中英介面都是），連線顏色已翻譯。建議：用連線顏色同一張中英名稱表。 完成：完成（54zd）：模組層加步驟顏色名稱表 Af2C（灰藍、青綠、藍、琥珀、紅、紫／Slate…Violet），單一步驟與多選兩組色票的 title 與 aria-label 都用它。E2E flow-colour-names（新）。
- [x] FQ38 Tab 順序與畫面順序不一致：CR4 用 CSS `order` 把復原／重做移到後面，DOM 仍在最前，Tab 從「整理版面」開始，復原／重做只能 Shift+Tab 到。建議：安裝時用 DOM 搬移並以 MutationObserver 維持。 完成：完成（54ze）：改編輯器原始碼，工具列依顯示順序建立（分隔線、復原、重做移到分欄之後、流程檢查之前），兩個 fix 為一組（FQ34）；CR4（54b）移除 flex order 規則。E2E flow-tab-order（新；舊碼失敗）。
- [x] FQ39 流程檢查與縮放的無障礙細節：「n 個問題」用 `aria-pressed` 但開的是 dialog（應 `aria-expanded`＋`aria-haspopup`）；在問題項目按 Esc 焦點掉到 body；「80%」按鈕名稱看不出動作（title 是「回到 100%」）；縮放四顆按鈕用瀏覽器預設 1 px 焦點外框。建議逐項修（百分比 aria-label「縮放 80%，按一下回到 100%」）。 完成：完成（54zf）：工具列按鈕元件 er 支援 expanded，「流程檢查」改報 aria-expanded＋aria-haspopup=dialog（不再 aria-pressed）；在問題清單按 Esc 關閉後焦點回到該按鈕；縮放百分比 aria-label「縮放 N%，按一下回到 100%」；縮放按鈕 2 px 墨色 focus-visible。E2E flow-check-a11y（新）。
- [x] FQ40 1024 寬時連線面板「粗細」的「標準」斷成兩行；「線型」radiogroup 沒有名稱。建議：`.fl-seg button{white-space:nowrap}`、補 aria-label。 完成：完成（54zg）：.fl-seg button{white-space:nowrap}；「線型」radiogroup 補 aria-label。E2E flow-line-panel（新，1024 寬）。
- [x] FQ41 用詞：右側「16 步驟／2 判斷」（步驟已含判斷，易讀成 18）、狀態列「16 個圖形」、JSON「16 個步驟」、左側「16 步」；英文 Links 與 connections 混用；英文存檔通知「Editable project exported JSON Project.」文法不通。建議：統一「步驟（含判斷）」或「圖形」、英文用 connections、改寫英文通知。 完成：完成（54zh＋54＋引擎 en L472）：右側統計「步驟（含判斷）／Steps incl. decisions」、英文 Links→Connections、範本說明「16 個步驟」、JSON 匯出大小「個圖形／shapes」（與狀態列一致）；流程圖英文訊息的彎引號改直引號（6 處，45 已改圖片那句），提示改為 four + handles；英文存檔通知改為「Exported the editable JSON project.」。E2E flow-wording（新）、flow-export 斷言改「個圖形」。
- [x] FQ42 測試缺口：AF_COVERAGE 顯示到得了但沒測到的有分欄（`vc`、`xc`、`Ve`、D2 分欄分支、Mermaid subgraph）、「整理版面」按鈕、拖曳連線與改接、複製貼上、雙擊新增、重做、面板文字 onBlur 重算高度（FQ6、FQ18、FQ4、FQ25、FQ29 就出在這些地方）。建議：修各項時一併補 E2E。 完成：完成：各項修正時已補的測試涵蓋分欄（flow-lane-follow：vc／Ve／Mermaid subgraph／分欄整理）、整理版面（flow.tidy-notes、flow-lane-follow）、複製貼上（flow-paste-text）；新增 E2E flow-gaps：雙擊空白新增步驟、從＋把手拖曳連線、Ctrl＋Z／Ctrl＋Y 重做、右側文字欄失焦後重算高度。改接連線端點仍只有讀程式確認（拖曳目標小，留待之後）。
- [x] 發佈 V2.23.0（2026-12-14，使用者「發版本v2.23.0」：AQ、SQ、PQ、FQ 稽核修正）
- [x] 併入 `v2-antigravity-optimize`（OPT1–OPT7，Antigravity 2026-12-14～15；使用者 2026-12-15「把 Antigravity 分支併進 v2-fix 再一起發成 V2.24.0」）：merge 7fcb9db，衝突只有 `CHANGELOG-V2.md` 與 `index.html`（第 3 行用分支的 `afWithFont`、第 7 行保留 `afBytes`）
- [x] OPT7 狀態列提示：空白畫布「空白鍵+拖曳：平移」改為「拖曳空白處：平移」（直接拖曳就會平移）
- [x] OPT1 唯一一處直接改殼層 bundle（`Ng()` 的 SVG 字型讀 `__afRawFontCss`）：補丁改不到（殼層在補丁前就設定），加 `font-dedup.spec.js` 檢查並記在 `CLAUDE.md`
- [x] 發佈 V2.24.0（2026-12-15，使用者「把 Antigravity 分支併進 v2-fix 再一起發成 V2.24.0」：OPT1–OPT7、甘特圖標記、開啟加速）

### 上電時序設計完整稽核（PQ 系列；使用者 2026-12-14：「接續稽核 在 v2-fix 上開始稽核上電時序設計。 可以開啟子代理」；**全部等使用者挑選與排序，未經同意不要開始修**）
**使用者 2026-12-14 決定：「全部按照建議做」**——順序：第一批 PQ1、PQ3、PQ5、PQ6、PQ7、PQ8、PQ10、PQ12、PQ13、PQ15、PQ16、PQ17 → 第二批決定項 PQ2 A（列數上限維持 200，與 PQ11 同根因一起做）、PQ4 B、PQ9 A、PQ11 A、PQ14 A → 第三批其餘 P3（PQ18 A、PQ19 B、PQ24 B、PQ25 A；清單沒標建議的取變動最小的選項：PQ30 A 維持、PQ31 B 維持並在快速鍵清單註明、PQ34 A 接受並記在說明）。
做法（只讀，未改程式）：四個子代理平行——UI／UX（完整 App，1024–1920 × 中英）、探索測試（存開檔、20 種壞檔、18 種操作的復原／重做、多設計、語系切換、50／100／200 列、匯出、自動暫存）、引擎邏輯（把編輯器原始碼抽出格式化後讀，15 組案例對手算值；AF_COVERAGE）、補丁（39c、47–50、86 系列與共用殼層補丁；20 個 frameSrcFix 在中英都是 applied）。子代理中途遇到額度上限（兩個），額度恢復後續跑完成。主 session 親自重現 PQ1、PQ2（匯入 6 列存成 3 列）、PQ3。證據與重現腳本見 `docs/archive/pq-audit-2026-12-14.md`。
位置：編輯器是殼層建立的 srcdoc iframe `#af2-seq-frame`，minified 原始碼在 app HTML L5296（中英行號相同）；殼層（資料清理 `jf`、`window.afSeqHost.change`）在 L5532；修改方式多半是 `frameSrcFix`（00-core）。標「（決定）」的要先問。

**P0 存錯／資料無聲遺失**
- [x] PQ1 在時序編輯器的欄位打字後直接按 Ctrl+S（或自動暫存觸發），存出的是舊值（名稱 TYPED-NAME → 檔案仍是「VBAT（KL30）」、延遲 77 → 1），提示卻寫已儲存；之後焦點掉到 app 的 body，Delete／方向鍵沒反應。根因：L472 `#saveProject` 無條件 `activeElement.blur()`（IS2 的 iframe 判斷只在 L552），框架內欄位的提交晚於 `projectData()`。建議：L472 比照 L552 不 blur iframe；`frameSrcFix` 讓編輯器的儲存（`vt`）先提交正在輸入的欄位、下一個 task 再存，焦點還回原處。流程圖與魚骨圖同一路徑一併檢查。 完成：完成（49j＋L472）：編輯器 Ctrl+S 先讓欄位失焦提交、等一個 task 讓 React effect 把文件交給宿主後才存檔，焦點回到原欄位；L472 儲存不再讓 iframe 失焦（同 IS2）。E2E seq-save-commit.spec.js。
- [x] PQ2（決定）編輯器畫面和存檔不是同一份：殼層 `jf` 只在存進 model 時清理（200 列、id 規則與不重複、名稱 100 字、步驟標籤 40、電壓 ±1e4、延遲 1e7、備註 500），編輯器不知道。匯入 6 列提示「已匯入 6 列」、存檔只有 3 列（中文或含空白的 id、重複 id 被丟，接在後面的列改從 t=0 開始）；匯入 250 列存 200；打入超過上限的值畫面照顯示、存檔被截；**已有 200 列再新增一列，存檔丟掉的是原本最後一列**。建議：編輯器套用同樣的上限（maxLength、夾值並提示）、滿上限時停用新增／複製並說明、匯入先經清理並回報略過的列（不合法 id 改產生新 id 而不是丟列）、`change()` 不再默默截斷。要決定的是列數上限：A 維持 200（建議；200 列一次編輯約 0.2 s、開匯出對話框約 0.9 s）；B 降到 100。 完成：完成（A，200 列；49y＋49k）：每次變更（Vt）套用上限：文字截斷（不切半個表情符號）、數字夾值並提示；會超過 200 列的變更不執行並提示（新增、複製、匯入皆同）；文字格、圖上改名欄、步驟標籤欄有 maxLength；滿 200 列時新增／複製按鈕 aria-disabled＋title；匯入改用 afSeqClean（49w），不合法 id 給新 id，提示「略過 N 列、修正 M 處」。E2E seq-limits.spec.js。

**P1 結果錯誤**
- [x] PQ3 匯入缺 `on`／`off` 欄位的列，編輯器整頁變空白（`Cannot read properties of undefined (reading 'hold')`），Ctrl+Z、新建時序設計、切換設計都救不回，要重新整理頁面（資料本身沒壞）。建議：匯入先經清理（同 PQ2）；編輯器加錯誤邊界，或偵測到空白時重建 iframe。 完成：完成（49k）：匯入的列先經宿主清理（afSeqDiagram＝jf），通知數字是保留的列數；編輯器 createRoot 加 onUncaughtError：顯示提示並以宿主最後的內容重新載入，10 秒內第二次錯誤不再重載（避免循環）。E2E seq-import-clean.spec.js。略過列數的提示留給 PQ2。
- [x] PQ4（決定）刪除一列時改接相依的列不完整：只改觸發來源 `after`，沒有帶上「開始上升／達標」的 `edge`，回落條件 `on.fall.after` 完全沒改接——X 原本 13 ms 開始，刪掉它的來源後變 1 ms；P 的回落從 18 掉到 11、選單卻顯示「自己拉高之後」。建議修好兩處；另外要決定刪除後時間：A 只改接來源（時間會往前移）；B 把被刪列的延遲（與上升時間）併入，時間不變（建議，提示改成「時間不變」）。 完成：完成（B；49u）：刪除列時，等它的條件（上電、斷電、回落）改接到它自己的來源與 edge，延遲加上它的延遲（等它達標的再加它的上升時間），時間不變；新來源會是自己或被刪列是維持 H／L 時改從 t = 0；通知改「…時間不變。」。E2E seq-delete-relink.spec.js。
- [x] PQ5 刪除列後的「已刪除…［復原］」通知會復原錯的步驟（AQ19 在時序重現）：刪除後按 Ctrl+Z 通知不會關，再按通知的「復原」會把前一個改名也復原；刪除後再改名，按通知復原的是改名。建議：編輯器的復原／重做送出 `af:history`（39h 會關通知），通知的復原記住當時的步驟，已不是最新就不執行。 完成：完成（49l）：編輯器的復原（at）、重做（Kt）與每個新步驟（R）關閉殼層帶「復原」的通知（39h afUndoToasts）；刪除通知在刪除畫好後（下一個 task）才顯示並記住它的歷史步驟，只有那一步仍是同一設計的最新一步時「復原」才動作。E2E seq-toast-undo.spec.js。
- [x] PQ6 時序圖比頁寬寬時，匯出圖被裁掉：自動縮放下限 0.5 px/ms（`Zs` `Math.max(.5,…)`），關掉「壓縮長間隔」做兩段 5000 ms 延遲，Word 匯出外框 760、圖寬 5250，最後兩列不在圖內；60 個相隔 20 ms 的步驟不關壓縮也會發生，畫面「適合寬度」也縮不進去。建議：沒有手動縮放時（至少匯出時）不套用下限。 完成：完成（49m）：自動縮放（Zs）下限 0.5 → 1e-6 px/ms（只保持正值），畫面、適合寬度與匯出都放得進寬度；手動縮小在自動值低於 0.5 時停在自動值，避免縮小反而變寬。E2E seq-fit-width.spec.js。
- [x] PQ7 名稱含 U+000B（Word 表格的手動換行，貼上就會帶進來）時，SVG 匯出成不合法的 XML，PNG 與複製圖片失敗（「匯出失敗，請改用 SVG」，但 SVG 也是壞的）。建議：輸入與 `jf` 清掉控制字元（U+000B 換空白，同 AQ4），匯出序列化後再過濾一次；開檔有清掉時計入修補提示。 完成：完成（49n＋L556）：編輯器每次變更（Vt）清理新文件的字串：U+000B／U+000C 換空白、其他控制字元移除；匯出預覽與 SVG 下載的序列化結果再過濾一次；開檔 L556 時序設計先經 afStripControl（同 AQ4）。單元 control-chars.test.js 加兩項。開檔清掉時的修補提示計數併入 PQ11。

**P2 明顯 UX／無障礙問題**
- [x] PQ8 觸發來源選單顯示的不是實際使用的來源：把來源列改成控制訊號後，選單顯示「上電起點（t = 0）」但仍以原來源計算（6 ms）；複製一個回落條件是「自己拉高之後」的列，副本的回落仍指向原列（副本延遲改 10，選單寫「自己…」回落卻在 20 不是 25）。建議：類型改成非電源軌時把依賴它的 `edge` 改回達標；複製時把指向原列的回落換成新 id；找不到對應選項時顯示「（找不到的列）」。 完成：完成（49o）：每次變更把指向非電源軌的 edge start 改成 end（上電、斷電、回落；非電源軌兩者同時間）；複製可回落列時回落指向自己的改成副本；觸發與回落選單找不到來源時顯示停用的「（找不到的列）」。E2E seq-trigger-source.spec.js。
- [x] PQ9（決定）微秒級時間被四捨五入成 0，還會被寫回：數字固定捨到 0.01 ms，0.004 ms 在標籤、表格、複製時序表都顯示 0；雙擊標籤只改名稱按「套用」，延遲 0.004 被改成 0；方向鍵也會捨入。「複製時序表」的負電壓寫 ASCII「-7」，畫面是「−7」。建議：彈出框只在延遲真的改了才寫回、複製時序表用同一種負號。要決定顯示精度：A 維持 ms、最多 3 位小數（建議）；B 自動換 µs／ms／s。 完成：完成（A；49v）：顯示（et）與方向鍵改到 0.001 ms；彈出框只在延遲真的改了才寫回；複製時序表的電壓用 Lr（「−」）。E2E seq-time-precision.spec.js。
- [x] PQ10 不合法的輸入沒有任何提示：電壓欄打全形「５」「－7」、「3,3」、「3.3 mV」直接變回原值；「0x10」被當成 16；延遲欄打「2e」這類未完成的數字，原值被改成 0；「1e3」存成 1000 但格子仍顯示「1e3」。建議：先做全形轉半形（NFKC）、數字欄 `badInput` 時還原原值、錯誤時 `aria-invalid` 並說明。 完成：完成（49p）：數字欄先 NFKC（只限數字欄）；只接受一般十進位數字（含正負號、小數點、指數）；不合法或數字輸入框 badInput 時保留原值、aria-invalid（下次輸入清除）並以通知說明；數字輸入框把存入的值寫回（1e3 顯示 1000）。Enter 把事件傳給提交。E2E seq-number-input.spec.js。
- [x] PQ11（決定）開檔對時序資料的修補都不計入「已自動修補 N 處」：負時間、"abc"、1e300、指向不存在的列、不認得的類型、名稱不是字串（中文介面變成英文「Row」）、顏色 #abc（直接換預設色，與 SQ37 展開成 #aabbcc 不同）都靜默修掉；不合法 id 或超過 200 列的列整列丟掉（207 列開檔剩 199、接在被丟列後面的改從 t=0）。建議：每次修正都計入 afRepairs、顏色用 `afRepairColor`、預設名稱依語系。要決定丟列時：A 照常開啟並說明略過幾列（建議，比照 SQ37）；B 整檔拒絕。 完成：完成（A；49w＋L556）：afSeqClean 做與 jf 相同的清理並計數（jf 之後沒有可改的）：不合法或重複 id 改產生新 id、只有一列用該 id 時依賴它的條件跟著改；每個被取代、截斷或夾值的欄位算一處；超過 200 列的每列算一處；#abc 展開成 #aabbcc；名稱預設「未命名列」／Unnamed row。開檔（L556 afSeqOpen）把數字加進 afRepairs。單元 seq.repairs.test.js。
- [x] PQ12 編輯器的單鍵在焦點位於按鈕或分段鈕時被攔走：選取一列後 Tab 到「新增電源軌」按 Enter，變成改名選取列（列數不變）；列的「下移」、工具列「新增訊號」也一樣；焦點在「上電／斷電／合併」分段鈕按 → 改到選取列的延遲（1 → 2 ms），分段鈕不動。建議：`frameSrcFix` 讓焦點在按鈕、連結、`role=radio／tab／menuitem` 或對話框內時，Enter／Space／方向鍵／Delete 交給該元素（同 AQ8 `widgetKeys`）。 完成：完成（49q）：鍵盤處理加 af2W（目標是按鈕、連結、radio／tab／menuitem／option／separator／slider，或在選單、清單、分頁、radiogroup、對話框內）：Enter、方向鍵、Delete／Backspace 交給該元素；F2、Esc、Ctrl 快捷鍵不變；編輯器的 radiogroup 本來沒有方向鍵，現在方向鍵選上一個／下一個並移動焦點。E2E seq-widget-keys.spec.js。
- [x] PQ13 時序表的「捲到選取列」（UX12）不跟隨鍵盤：點過表格一次後用 ↑↓ 換列，第 7–11 列都不在可視範圍、`scrollTop` 一直是 0。根因：49 的 `inTable` 只在 pointerdown 更新。建議：鍵盤操作時重設，或一律用「最近」方式捲動。 完成：完成（49 UX12）：按鍵時 inTable 重設並記 byKey；鍵盤換列以最小捲動讓選取列可見（不置中、不閃爍）；滑鼠點圖仍置中並閃爍。E2E seq-table.spec.js 加一項。
- [x] PQ14（決定）快速鍵清單（?）在時序設計列出全部 9 段（方塊專用的 Ctrl C/X/V/D/A、Alt 拖曳、單鍵 A/T/B/P/G/F、多選與移動、其他設計的段落），時序段沒有 Esc、F2；A、B、G、P、F、Ctrl+A／C／V／D 在時序設計沒反應也沒說明，Ctrl+D 會打開瀏覽器加入書籤。A（建議）：比照 SQ26，清單只列時序有效的鍵並補上 Esc、F2，無效鍵寫狀態列說明並擋掉 Ctrl+D；B：給部分鍵時序的意義（A＝新增電源軌、Ctrl+D＝複製選取列、F＝適合寬度、Ctrl+C＝複製時序表），其餘照 A。 完成：完成（A；49x）：時序設計開快速鍵清單時只顯示「一般」（隱藏 SQ26 的方塊列）與「上電時序」，後者補 F2、Esc（其他補丁之後加的段落也會隱藏）；A／T／B／P／G／F 與 Ctrl＋A／C／X／V／D 在 App 或編輯器內都在狀態列說明（編輯器經 window.afSeqKeys.say），Ctrl＋D 不再交給瀏覽器；有選取文字時 Ctrl＋C／X 照常複製。E2E seq-keys.spec.js。
- [x] PQ15 列色票的選色框用 Esc 或點外面都關不掉（只在滑鼠移開或再按色票才關）；用鍵盤選色後焦點掉到 body；選項名稱只是色碼「#2B5C8A」，色票沒有 `aria-expanded`。建議：Esc 與外部點擊關閉並把焦點還給色票；選項用顏色名稱；加 `aria-expanded`／`aria-haspopup`。 完成：完成（49r）：M5 色票元件整段替換：Esc（捕捉，不連帶取消選取列）與外部 pointerdown 關閉，Esc／選色後焦點回色票；開啟時焦點到目前顏色；選項與色票用顏色名稱（藍、綠、琥珀、紫、紅、青、灰、墨黑）；色票 aria-haspopup／aria-expanded；滑鼠移開仍關閉，焦點在框內時還給色票。E2E seq-swatch.spec.js。
- [x] PQ16 刪除列、上移到頂、行內改名完成後焦點掉到 body（改名按 Esc 則跑到工具列容器）。建議：刪除後焦點到下一列（沒有就上一列）的同一欄按鈕；上移到頂後到同列「下移」；改名結束回到該列名稱欄。 完成：完成（49s）：在框架文件記錄焦點位置（列、欄、aria-label、是否圖上改名欄）；按鍵（Enter／Space／Esc／Delete／Backspace）或點擊後兩個 rAF，若焦點掉到 body 或非控制項容器：刪除列的按鈕→同位置（或上一列）同名按鈕；按鈕被停用（上移到頂、下移到底）→同格下一個（或上一個）可用按鈕；圖上改名用鍵盤結束→選取列的名稱欄。只是把焦點點走的情況不動。E2E seq-focus-keep.spec.js。
- [x] PQ17 時序表在常見寬度仍截字（VS11 沒涵蓋）：類型「控制訊號 ↑ 可回落」需 122 px，1366 寬只有 115（顯示「控制訊號 ↑ 可」），英文 1440 也是「Signal ↑ may c」；名稱「面板 AVDD／VGH／VGL」1366 寬截斷；備註固定 150 px、沒有 title。建議：類型欄最小寬改為最長選項（約 130 px）；名稱與備註加 title＝目前值。 完成：完成（49d＋49t）：類型欄 140→156 px 並固定為最小寬（select 比欄窄約 12 px，Chrome 選單箭頭約 20 px；td 的 min-width 在自動表格版面不一定生效，改用 th 寬＝最小寬）；文字欄（名稱、備註、步驟標籤）title＝目前值。E2E seq-table-fit.spec.js 加一項。觸發來源欄在 1024 寬仍可能截長名稱（表格本來就橫向捲動，VS11 範圍），未改。

**P3 細節、一致性、維護**
- [x] PQ18（決定）觸發來源選單允許選出循環依賴；只有一列標「循環」，循環中的其他列照常顯示時間，圖上畫出比觸發條件早的上升（5V0 在 2 ms、它的來源 12 V 在 255.5 ms），表格編號也跳號。A（建議）：選單把會造成循環的選項停用；B：可選，但循環中每一列都標「循環」、圖上不畫它們的時間。 完成：完成（A；49z）：觸發來源選單沿來源鏈（目前檢視的上電／斷電）會走回自己的列停用並標「（會造成循環）」；維持 H／L 的列中止鏈。檔案裡已有的循環照舊標「循環」。E2E seq-no-loop.spec.js。
- [x] PQ19（決定）隱藏最後一列後，狀態列「全部上電完成於 63 ms」含隱藏列，匯出圖的總時間「13 ms」只算顯示的列。A：匯出也計入隱藏列；B（建議）：狀態列只算顯示的列，另註含隱藏列的總時間。 完成：完成（B；49za）：狀態列的完成時間與項數只算顯示的列（與圖、匯出一致）；隱藏列使總時間更長時加「（含隱藏列 N ms）」。英文 row／rows 單複數。E2E seq-status-shown.spec.js。
- [x] PQ20 「維持 H／L」的列按 ←→ 會改到看不見的延遲（多一個復原步驟、畫面不變，之後改觸發來源時這段時間才冒出來）。建議：方向鍵跳過這種列。 完成：完成（49zb）：方向鍵 ←→ 跳過目前模式維持 H／L 的列（接在 PQ12 的條件上）。E2E seq-hold-arrows.spec.js。
- [x] PQ21 總時間超過約 312 ms 時，最後一個事件後的補白被畫成壓縮區並標「≈ 30 ms」。建議：尾端補白不壓縮、不加標籤。 完成：完成（49zc）：vd 的最後一段（尾端補白）不壓縮。E2E seq-tail.spec.js。
- [x] PQ22 時序圖 SVG 匯出不內嵌字型（架構圖經 AU5 `afSvgFonts` 會），字型清單沒有 PingFang TC。建議：經過 `afSvgFonts`，清單補上 PingFang TC（比照 SQ17）。 完成：完成（49zd）：SVG 下載經 window.parent.afSvgDownload（內嵌字型＝匯出視窗設定、AU14 的 <title>）；字型清單 zo 在 Microsoft JhengHei 前補 PingFang TC。有意更新 golden sequence export-preview.svg（只有 font-family 多 PingFang TC）。E2E seq-svg-fonts.spec.js。
- [x] PQ23 從範本建立的時序，第一次和第二次存檔不同（24 處 `edge: undefined → "end"`），因為建立時沒經過 `jf`。建議：建立時改 `Ld(jf(範本))`。 完成：完成（引擎 L526）：freshDesignState 遇到 sequence 先經 afSeqClean（49w），範本建立的時序與開檔後相同；殼層 Ld(l) 不用改。單元 seq.template-save.test.js；io.roundtrip、io.validate、golden 通過。
- [x] PQ24（決定）時序設計存檔帶著架構圖欄位：`afGrid`、空的 `nodes`／`edges`／`junctions`。A：維持；B（建議，優先度低）：時序只存 `sequence`，開檔再補空陣列（同 SQ39 的做法）。 完成：完成（B；引擎 L552）：projectData 對時序設計只存 {sequence}，afCleanJunctions 跳過時序；開檔經 afSeqDiagram 補回空的 nodes／edges／junctions。單元 seq.template-save.test.js 加一項；io.roundtrip、io.validate、golden 通過。
- [x] PQ25（決定）時序匯出檔名與架構圖不同：「入門 MCU 系統_上電時序_Word_A4 頁寬.svg」（沒有專案名、空白設計時名稱重複「上電時序_上電時序」、英文多出「Word _ A4」）；下載後對話框會關閉（架構圖保持開啟）。A（建議）：改「專案 - 設計（模式）.svg」，與 M7／B15 一致，下載後對話框行為與架構圖相同；B：維持，只修重複與「 / 」。 完成：完成（A；49ze＋引擎 L562）：引擎抽出 afDownloadBase(extra)（M7／B15 的命名，downloadBlob 共用），時序編輯器檔名改用它並以括號附上檢視（設計名稱等於檢視時省略）；下載後匯出視窗不關閉。E2E seq-export-name.spec.js。
- [x] PQ26 右上「說明與快速鍵（?）」的提示被視窗右緣切掉、蓋住編輯器的「適合寬度」；透明的 `::before` 提示讓 app 比視窗寬 33–43 px，點到「顯示 → 壓縮長間隔」時整個 App 左移 33 px（「新增電源軌」、表格第一欄被切掉）。建議：提示靠右對齊（同 AQ33 的存檔狀態鈕）或上方列 `overflow-x:clip`。 完成：完成（84d）：上方列離右緣 160 px 內的 data-tip 控制項加 v2f-tip-end，提示靠右對齊（同 AQ33），resize 與上方列變動時更新。E2E appbar-tip-edge.spec.js。
- [x] PQ27 時序圖 SVG 的刻度數字、步驟標籤、「≈」是 10.5 px，「可能回落」10 px，不在字級表。建議：改 11 px（AU7）。 完成：完成（49zf）：刻度數字、步驟／回落標籤、「≈」、「運作中」R(10.5)→R(11)，「可能回落」10→11（乘編輯器字級係數），標籤框、≈ 與可能回落的量寬同步改。有意更新 golden sequence（chart.svg.json、export-preview.svg／.json：字級 12.8→13.4 等、標籤框加寬後部分標籤位置移動）。
- [x] PQ28 匯出圖副標「上電時序 · N 項 · 日期」`fill="#7A8694"` 對白底 3.71:1（CT5 只改了畫面）。建議：改 #5F6C77。 完成：完成（49zg）：匯出圖副標 fill #7A8694 → #5F6C77。有意更新 golden sequence export-preview.svg／.json（只有副標顏色）。
- [x] PQ29 用詞：英文「1 hidden rows skipped」「1 rows」單複數；底部「Add signal」直接新增控制訊號、上方「Add signal ▾」是五種訊號的選單（中文底部是「新增控制訊號」，英文宜改「Add control signal」）；觸發欄的標題「在誰完成之後開始」與選單名稱、複製表頭「觸發來源」不一致；範本選單「由 Power Sequence 示範版儲存的檔案」，使用者不知道「示範版」是什麼。建議：逐一統一。 完成：完成（49zi）：英文單複數（複製時序表通知、匯出副標）；底部按鈕英文改 Add control signal；觸發欄標題改「觸發來源／Trigger」，原說明放 title；範本選單匯入說明與錯誤訊息不再提「示範版」。單元 seq.wording.test.js（中英）。
- [x] PQ30（決定）同一個斷電步驟在「斷電」檢視是 T1–T11、「合併」檢視是 T13–T23，匯出圖和複製的表格若來自不同檢視會對不起來。A：維持；B：合併時斷電用獨立前綴（D1…），各檢視一致。 完成：依使用者決定 A（維持）：斷電步驟在「斷電」與「合併」檢視編號不同是現行設計，不改程式。
- [x] PQ31（決定）Shift 的意義相反：鍵盤 ←→ 加 Shift 是 ±5 ms（粗調），拖曳圓點加 Shift 是 0.1 ms（細調）。A：統一 Shift＝細調；B：維持，在快速鍵清單註明。 完成：完成（B；49x）：Shift 的兩種意義維持，快速鍵清單「上電時序」段加一列「Shift＋拖曳：拖曳圓點時每步 0.1 ms（細調）；←→ 加 Shift 則是 ±5 ms（粗調）」。E2E seq-keys.spec.js 加斷言。
- [x] PQ32 鍵盤與報讀細節：圖與表之間的分隔線是 `role=separator` 但不能聚焦、沒有 `aria-valuenow`，鍵盤無法調高度；圖表外框 `.tl-wrap` 可 Tab 到但沒有 role 與名稱；「新增訊號／顯示／範本」選單項目是 `role=menuitem` 但 ↓ 進不去。建議：分隔線可聚焦並支援 ↑↓；外框 `role="group"` 加名稱；選單加方向鍵。 完成：完成（49zj）：分隔線 tabIndex 0、aria-valuenow／min／max、↑↓ 調 20 px（Shift 60，與拖曳同上下限）；.tl-wrap role=group「時序圖」；選單按鈕 aria-haspopup=menu，↓／↑ 開啟並聚焦第一／最後一項，選單內 ↑↓ Home End 移動、Esc 關閉回到按鈕，選了項目後焦點掉到 body 時回到按鈕。E2E seq-keyboard-a11y.spec.js。
- [x] PQ33 空白設計的狀態列顯示「全部上電完成於 0 ms · 0 項」；起始畫面右側的預覽固定畫 VIN／5V0／3V3／RESET，四個範本都一樣、也不是範本內容。建議：0 項時顯示「尚無項目」；預覽依選的範本畫。 完成：完成（49zk）：時序 0 列時狀態列改「尚無項目：用上方的「新增電源軌」或「範本」開始。」；起始畫面預覽從殼層腳本文字讀出範本清單（var bd 物件字面值單獨求值），依選的範本把四列名稱與電壓換成該範本前四個顯示的列，讀不到時維持原樣。E2E seq-empty-preview.spec.js。
- [x] PQ34（決定）切換語系後時序編輯器的復原紀錄消失（架構圖會保留）。A：接受並記在說明；B：把編輯器的復原紀錄存進設計狀態，重建時還原。 完成：完成（A；49x）：接受切換語系後時序復原紀錄清空，快速鍵清單「上電時序」段加 Ctrl＋Z 列說明。E2E seq-keys.spec.js 加斷言。
- [x] PQ35 維護：時序專用的殼層元素沒有 anchor 保護（作用在 `#af2-seq-frame` 的補丁 anchor 都是 `editor .layout`，架構圖就有，永遠通過；框架內的 `.tbl-wrap`、`.splitter` 查不到）；en 下的 frameSrcFix 狀態沒有 E2E 檢查。建議：比照 SQ40 加 `sequence` 狀態，`patch-anchors` 檢查框架存在且中英 fix 全部 applied。 完成：完成：產生器 STATES 加 sequence；35 個時序補丁的 anchor 由 editor .layout 改 sequence #af2-seq-frame（同時作用於流程圖框架的 39c、49c、49g 兩個都留）；patch-anchors.spec.js 新增一項：建立時序後 sequence anchor 全在、af2-seq-frame 的 frameSrcFix 全部 applied，切到英文重建後再查一次（> 60 個）。
- [x] PQ36 維護：Unicode 跳脫小工具 `U` 在 47、47b、48、49h 各寫一份（移到 00-core）；39c 與 49 啟動時處理已存在框架的程式是空轉（框架一定較晚建立）。 完成：完成：U 移到 00-core（與 frameSrcFix 放一起），刪除 47、47b、48、49h、45（UX6_U）與 PQ 補丁共 18 份複本；39c 啟動時處理已存在框架的迴圈、49 啟動時的 watchSeqFrame() 呼叫刪除並註明（框架一定較晚插入；PQ35 的語系切換測試確認 fix 仍全部 applied）。

### 時程設計完整稽核（SQ 系列；使用者 2026-12-13：「接續稽核 在 v2-fix 上開始稽核時程設計。 可以開啟子代理」；**全部等使用者挑選與排序，未經同意不要開始修**）
做法（只讀，未改程式）：四個子代理平行——UI／UX（完整 App，1024–1920 × 中英，約 120 張截圖）、探索測試（存開檔、約 840 步隨機復原、四時區、規模、特殊字元、匯出對畫面）、引擎邏輯（日期計算、衝突、開檔驗證、覆蓋率）、補丁（52、56–59n 與共用補丁）。主 session 親自重現 SQ1–SQ7、SQ13。證據與重現腳本：`docs/archive/sq-audit-2026-12-13.md`。標「（決定）」的要先問。
**使用者 2026-12-13 決定：「全部照建議 上限改成100任務就好 關鍵日期也是」**——全部照建議做，順序：第一批 SQ1、SQ2、SQ3、SQ4、SQ5、SQ6、SQ8、SQ10 → 第二批 SQ11–SQ16、SQ20–SQ23、SQ25、SQ26 → 第三批決定項（SQ7 A、SQ9 A、SQ17 改字型、SQ18 A、SQ19 A、SQ24 A、SQ37 修補提示、SQ8 已完成任務不提醒跨關鍵日期）→ 第四批 P3。上限：任務 100（維持）、**關鍵日期建立上限 100**（比照 AQ3：建立端擋下並提示，開檔仍接受到 500、超過時計入修補提示）。時程 .pptx 先不做。

**P0 資料遺失／打不開**
- [x] SQ1 關鍵日期新增沒有上限，開檔時 `59f` `kdClean().slice(0,500)` 默默只留 500 個（520 → 500、600 → 500，自動暫存還原也一樣）。建議：新增時擋在 500 並提示（比照 AQ3，同一常數）；開檔有截斷時計入修補提示。 完成：（使用者：關鍵日期上限 100）`59f` `KD_MAX=100`／`kdLimitReached`：`kdAdd`（K、雙擊、事件列、事件總表新增都走它）與車用範例 `evSample` 在建立前檢查並提示「已達上限：一張時程最多 100 個關鍵日期（目前 N）…」；開檔仍保留 500（`KD_OPEN_MAX`），超過的計入 `afRepairs`（「已自動修補 N 處」）。`window.afEvents.sample`。測試 `schedule.key-date-limit.test.js`。
- [x] SQ2 開「依日期比例」且總跨度約 7 年（相鄰日期差 1–6 天時每天 40 px）時任務 x 超過 100000，存檔後「載入失敗：任務資料不正確」，自動暫存也救不回。根因 L677 寬度沒有上限、L599 對時程也檢查 ±100000。建議：L677 依跨度限制每日像素；L599 對時程只檢查有限數字（x/y 開檔後本來就重算）。 完成：L677 `axisLayout` 依日期比例時每日像素再限制在 `80000/跨度天數`；L599 時程開檔不再因 |x|、|y| > 100000 拒絕，改夾到 ±100000（開檔後依日期重排）。測試 `schedule.date-scale-far.test.js`（無修正 3 項失敗）。

**P1 結果錯誤或誤導**
- [x] SQ3 屬性面板改完欄位（Enter／Tab／按狀態鈕）後面板重建、焦點掉到 body；之後 Tab 插入「新任務」並把後續任務順延 14 天，Backspace／Delete 刪掉任務，a／b 新增任務。根因：`inspector()` 重建不還原焦點；L3644–3646 把 `target===body` 當成在畫布上。建議：重建後還原焦點到同一或下一欄位，且畫布快捷鍵只在焦點於 `#view` 內時作用（兩者都做）。 完成：新補丁 `64b-inspector-focus.js`：記住屬性面板中有焦點的欄位（序號＋選取 id），面板重建或焦點掉到頁面時（MutationObserver／focusout 無 relatedTarget）在下一個畫格放回同一序號的欄位；Tab 時記下要去的欄位，重建讓焦點落回原欄位的複本時改到要去的那一欄；點面板外、Tab 出面板、Esc 則不再追蹤。L334 全域 Delete／Backspace 在 `#inspector` 內不刪除選取（面板按鈕有焦點時 Backspace 曾刪掉任務）。測試 `inspector-focus.test.js`（4 項）。
- [x] SQ4 「一鍵順延」把空的日期寫成 1970 年（清空結束日後順延：`開發 2026-12-28..1970-01-09`），後續接續任務沿用。根因 L3570 `shiftTree` `iso(day('')+delta)`。建議：只移動有值的欄位。 完成：L3570 `shiftTree`：範圍任務只移動有值的開始／結束日。測試 `schedule.shift-empty-date.test.js`（無修正失敗）。
- [x] SQ5 兩套衝突規則：里程碑早於前置結束日時 `issues()`（L3358）不標，但順延（L3571–3572）算衝突，總覽同時寫「✓ 沒有日期衝突」與「一鍵順延，解除 1 個日期衝突」，甘特沒有紅箭頭。建議：共用一個判定函式。 完成：L3358 `issues()` 與 L3571–3572 `resolveFrom`／`conflictsBelow` 用同一規則：截止日類型（里程碑）在前置任務結束日「之前」才衝突（同一天不算），範圍任務維持「開始日早於或等於」；訊息「截止日早於前置任務「X」的結束日」。測試 `schedule.milestone-conflict.test.js`（無修正 2 項失敗）。
- [x] SQ6 工作流以「第一個任務」代表：刪掉第一個任務後，限定該工作流的關鍵日期 scope 指向已刪 id（提醒全部消失、面板卻顯示「整張時程」），工作流名稱（`afStream`、分支色）也消失；收起的分支用 lane 編號記，刪分支後換成別條被收起（56b）。建議：刪除／插入時把 scope、名稱、顏色轉到新的第一個任務，整條消失時 scope 改回全部並提示；收折改存穩定的工作流識別。 完成：實際生效的刪除是 L764（`reliableOldRemove` 那層，接回後續路線）：刪除前呼叫新的 `afStreamHandOver(n)`——若 n 是工作流第一個任務，名稱 `afStream`、`branchColor` 交給同條工作流的下一個任務，限定該工作流的關鍵日期 scope 改指向它；沒有下一個任務時改為整張時程並提示「這條工作流已刪除，原本只套用在它的 N 個關鍵日期改為套用到整張時程。」。每次刪除前發出 `af:stream-head`，`57c` 依第一個任務記下收起的分支，刪除後換成新的 lane 編號。`59h` `kdHits`：scope 指向不存在的任務時當整張時程（舊檔）。測試 `schedule.stream-head.test.js`（3 項）。
- [x] SQ7（決定）在總覽關掉一個關鍵日期類別後，甘特匯出、事件圖片與 CSV 都少掉該類別、沒有註明（副標只寫任務數），而且隱藏狀態全頁共用（另一張時程設計、另一個專案也看不到；事件檢視的畫法／範圍、甘特收折同樣全域）。建議：CSV 一律匯出全部；圖片 A 照畫面匯出並在副標註明「已隱藏：…」（建議）／B 一律匯出全部；隱藏狀態依設計記錄。 完成：（使用者：A）`59f`：`KD_HIDDEN` 改為依設計 id 記錄（`KD_HIDDEN_BY`），`kdHiddenNote()` 產生「 · 已隱藏：客戶、量產」；`59b` 甘特圖片與 `59i` 事件圖片副標加上它；`59i` CSV（`evRows`）改用 `kdList()` 列出全部關鍵日期；事件檢視的畫法／分列／時間窗（`EV`）依設計保存（`evDesign`）。測試 `schedule.hidden-categories.test.js`。
- [x] SQ8 時間軸卡片把「跨過關鍵日期」（kind `gate`）標成「逾期」，已完成或未來的任務也一樣（L3378 只分 conflict／其他）。建議：gate 用自己的標籤「跨關鍵日期」。另問：已完成的任務還要不要提醒跨過關鍵日期。 完成：L3378 卡片標籤：衝突→「日期衝突」、逾期→「逾期」、只有跨過關鍵日期→「跨關鍵日期」；`59h` `kdHits` 跳過已完成的任務（使用者：已完成不提醒）。E2E `schedule-key-date-links.spec.js` 的預期任務數排除已完成任務（有意的行為改變）。測試 `schedule.gate-label.test.js`。
- [x] SQ9（決定）時間軸連線「編輯天數」改成 30 只改標籤，任務日期不變；標籤樣式與依日期算出的一樣，與圖上「+N 天是兩個任務開始日相隔的天數」矛盾（`intervalState` L617、`afScheduleEdges` L680）。A（建議）儲存時把後續任務開始日移到前一個開始日＋N（保留工期、一步復原）；B 保留手動天數，加「手動」標記，不一致時列入需注意。 完成：（使用者：A）L635 `openInlineTime` 的 `commitManual`：兩端日期都能算出端點時，把後一個任務移到與前一個相隔 N 天（範圍任務兩端一起移、工期不變；截止日移截止日），連線改回依日期計算（`timeMode='auto'`），一步復原並提示；缺日期或留空時維持原本的手動標籤。測試 `schedule.link-days.test.js`。
- [x] SQ10 甘特「適合畫面」（F）說「全部任務都在畫面內」，只比較寬度；35 個任務時 16 列在下方（`57d` `gtFitZoom` L40–50）。建議：列數超出時說明要往下捲動。 完成：`57d` `gtFitZoom`：畫完後比較左欄最後一列的底部與甘特可視高度，超出時訊息改為「…日期都在畫面寬度內；任務較多，請往下捲動看其餘的列。」（英文同步）。測試 `schedule.gantt-fit-rows.test.js`。

**P2 操作卡住或明顯不便**
- [x] SQ11 焦點在單選按鈕組（甘特刻度、時間軸｜甘特｜事件、事件畫法、關鍵日期狀態）時方向鍵移動任務或關鍵日期，每按一次多一個復原步驟、焦點掉到 body（58:140–142、59l:111–117 沒用 `widgetKeys`）。 完成：`58` 甘特方向鍵與 `59l` 事件方向鍵加上 `widgetKeys(e)`：焦點在單選按鈕組（刻度、檢視切換、事件畫法、關鍵日期狀態／類別）時不移動任務或關鍵日期。測試 `schedule.radio-arrows.test.js`（無修正 2 項失敗）。
- [x] SQ12 滑鼠選取任務（或多選）後按方向鍵：畫面不動，卻多一個看不見的復原步驟、標成未儲存，報讀「已移動到 X 355，Y 35」（`61-multi-move` 沒判斷 `blockDesign()`）；卡片 title 寫的「方向鍵微調」只在卡片本身有焦點時有效。 完成：`61-multi-move`：`nudgeIds` 只在方塊類設計（`blockDesign()`）作用；時程的時間軸中、以滑鼠選取任務後焦點在頁面時，方向鍵轉給該卡片自己的微調（L683，1 px／Shift 10 px，一步復原），多選時不動作；甘特與事件檢視不受影響。測試 `schedule.card-nudge.test.js`。
- [x] SQ13 效能：100 個任務＋100 個關鍵日期時每次編輯 2.7–3.8 s（`59h` `afKeyDateIssues`／`kdHits` 是 O(任務²×關鍵日期)）；甘特 110 個任務按一次 → 250–360 ms、320 個約 1 s，放開拖曳 780 ms（`58` `gteDone` 每步重畫被蓋住的時間軸，`gtDraw` 整張重建）。建議：每次 render 快取判定結果、拖曳中只改色條、甘特／事件檢視延後時間軸重畫。 完成：`59h`：`kdCrosses(k,n,ix)` 判斷單一任務與單一關鍵日期，`kdIdx(lane)` 每次提問只掃一次任務（id 集合與該工作流第一個任務），`afKeyDateIssues` 不再為每個關鍵日期掃全部任務（刪除未使用的 `kdHeadOf`）。100 任務＋100 關鍵日期每次編輯 2.7–3.8 s → 約 0.13 s。甘特 100 任務按一次方向鍵約 170 ms（render 80 ms 為主；任務上限 100，未再改）。測試 `schedule.key-date-perf.test.js`（無修正 1.39 s 失敗）。
- [x] SQ14 只填一端日期的任務：卡片與左欄看起來是單日，甘特畫「1 天」、拖不動，→ 的提示說「還沒有日期…點一下就能設定」但點了沒作用，也不列入需注意（57 `gtSpan`、58 `gteMoved`、L610）；這也是 SQ4 的觸發條件。建議：顯示「日期 → ？」、拖曳時補足另一端、提示改「缺結束日期」、列入需注意。 完成：L610 `taskVisibleDate` 顯示「日期 → ？」／「？ → 日期」；L3358 `issues()` 新增 kind `incomplete`（「只有開始日，缺結束日期」等，列入需注意，卡片標籤「缺日期」）；`57` 色條標「未設結束／未設開始」；`58` `gteMoved` 缺一端時以有的那天補足再移動或改端點。測試 `schedule.half-date.test.js`。
- [x] SQ15 長期計畫的甘特 PNG 匯出失敗（10 年、週刻度寬 33,296 px）；開檔帶 1900／2999 年日期時週刻度 SVG 寬 360 萬 px、切換 7–9 s；甘特拖曳、方向鍵與 `afKeyDates.update` 不受 ±10 年限制（可到 2048、2099）。建議：PNG 太寬時自動改用放得下的刻度並註明；開檔對超出範圍的日期提示；編輯路徑夾在 `afScheduleDates.range()` 內。 完成：`59b` `afGanttSvg`：目前刻度下寬度超過 30000 px 時依序改用較粗的刻度（週→月→季），副標註明「圖太寬，改用「月」刻度」；`58` `gteInRange`：甘特拖曳、方向鍵與 `afGanttEdit` 的新日期超出 SD10 範圍時不移動並提示「日期需在 …–… 之間。」；`59f` `kdUpdate` 改日期同樣檢查（開檔不檢查，檔案保留原值）。開檔時的遠日期提示未做（不改資料）。測試 `schedule.long-plan.test.js`。
- [x] SQ16 在事件檢視按 A 會新增一個看不到的任務，沒有提示（59i 只用 CSS 隱藏按鈕）。建議：事件檢視的 A 改成新增事件，或忽略並提示。 完成：`59g` 按鍵處理：事件檢視中按 A 改為新增關鍵日期（同 K），不再新增看不到的任務。測試 `schedule.events-add-key.test.js`。
- [x] SQ17（決定）甘特與事件匯出寫死 `Arial, Microsoft JhengHei`，畫面是 Source Han Sans TC；開「SVG 內嵌字型」時嵌入約 5.7 MB 用不到的字型（`59b` `GTX_FONT`、59i:208）。建議改用 `fontStack(diagramTheme())`，寬度估算同步；會改到甘特 golden。 完成：完成：時間軸、甘特與事件匯出都改用 fontStack(diagramTheme())（與畫面同字型），文字寬度估算同步；時程 export.svg 與 gantt.svg golden 只改 font-family（有意）。測試 schedule.export-font.test.js。
- [x] SQ18（決定）空白建立的時程沒有 `scheduleRules`，連線永遠不顯示「+N 天」（範本有；L617）。A（建議）新建與沒有規則的檔案預設「開始日」；B 維持，連線上加提示。 完成：完成：空白時程第一次繪製時補上 scheduleRules {endpoint:'start',count:'difference'}（L620）；開檔沒有規則或為「請選擇」時視為「開始日」（L599）；範例 L920 同步。測試 schedule.default-rules.test.js。
- [x] SQ19（決定）時間軸匯出沒有「進行中／逾期／日期衝突」標記與紅框，甘特匯出有（`afScheduleSvg` L746–752）。A（建議）時間軸匯出也畫；B 維持並在匯出對話框註明。 完成：完成：afScheduleSvg 依卡片畫狀態色條與狀態標籤、逾期／日期衝突／缺日期／跨關鍵日期標籤，並畫外框（衝突紅實線、逾期琥珀虛線）；標題寬度扣掉標籤。時程 export.svg golden 有意更新，golden schedule.test.js 固定今天 2026-01-21（與 gantt.test.js 相同）。測試 schedule.timeline-export-marks.test.js。
- [x] SQ20 編輯專案名稱時點畫布，焦點留在名稱欄，下一個快速鍵（例 F）把專案改名為「f」（架構圖也會；`start()` L293 `preventDefault`，TX3 L501 只 blur 文字框）。建議：pointerdown 在 `#view` 內且焦點在畫布外的輸入元素時 blur。 完成：L501（TX3 那段 pointerdown）擴大：在 `#view` 內按下時，若焦點在畫布外的可輸入元素（input、textarea、select、contenteditable；也包含外層文件）就 blur。架構圖同樣適用。E2E `canvas-press-blur.spec.js`（時程＋架構圖，無修正失敗）。
- [x] SQ21 鍵盤：Tab 進入時間軸畫布時瀏覽器捲動 `#view`（scrollLeft 到 1378，縮放列跑到 x −303，F 不歸零）；時間軸每個任務 2 站、每條連線 2 站（範本 46 站），甘特任務完全無法 Tab 到；甘特刻度／收合／適合畫面按 Enter 後、類別／案子視窗改過內容後關閉，焦點掉到 body。建議：focusin 時歸零 scroll 改用 camera；圓點與連線 label `tabindex=-1`；甘特名稱列 roving tabindex；重畫後還原焦點。 完成：新補丁 `59o-schedule-tab-order.js`：時間軸的軸上圓點與連線「+N 天」標籤 `tabindex=-1`（每個任務、每條連線各留一站）；`#view` 被瀏覽器捲動時歸零，焦點進入畫布元素時以 camera 平移讓它可見；對話框記住開啟按鈕（按下時記錄，id／data-*／aria-label），關閉後若焦點在頁面或仍在已關閉的對話框內，就交給現在位置上的同一按鈕。`57` `gtDraw`：重畫前記下焦點（刻度、收合、適合畫面、任務列），重畫後放回；任務列 roving tabindex（選取列或第一列為 0、Enter／Space 選取）、刻度單選一站（← → 切換）；滑鼠點色條或列後焦點交給該列（`gtFocusSel`，58 拖曳／點空白列結束時也是）。L3644 時程畫布快捷鍵不處理來自甘特／事件的按鍵。測試 `schedule.keyboard.test.js`（5 項）。
- [x] SQ22 甘特沒有右鍵選單（`57:226` 只 stopPropagation），時間軸有。建議：色條／名稱列用時間軸的任務選單，空白處用畫布選單。 完成：`57` `gtContextMenu`：甘特上右鍵（色條或任務列）先選取該任務，再把 contextmenu 事件轉給底下的任務卡片，殼層在游標處開時間軸的任務選單；其他地方轉給畫布（畫布選單）。E2E `schedule-gantt-context-menu.spec.js`。
- [x] SQ23 英文甘特刻度按鈕一律斷行（Da/y、We/ek），1024 寬一字一行並蓋到「Main line」列（57:209、57:294）。建議：`white-space:nowrap`＋縮寫 D／W／M／Q，完整名稱放提示。 完成：`57` 甘特刻度按鈕：英文顯示 D／W／M／Q，完整名稱放在 aria-label 與 data-tip（中文不變），按鈕 `white-space:nowrap`。測試 `schedule.gantt-scale-en.test.js`（1024／1440）。
- [x] SQ24（決定）新增任務後焦點跳到屬性面板名稱欄且全選，連按 A 會把新任務改名「a」；名稱欄按 Esc 沒有作用（架構圖同樣）。A（建議）Esc 還原名稱並把焦點交回畫布（兩種設計一起改）；B 維持並在操作提示說明。 完成：完成：64b 在屬性面板文字欄按 Esc 時還原取得焦點時的文字（欄位在 change 才提交，所以模型不變），焦點交回選取的時程卡片（可聚焦時），否則離開欄位回到頁面（畫布快捷鍵可用）；架構圖同樣適用。測試 inspector-escape.test.js。
- [x] SQ25 日期相對今天：新增的接續任務從前置結束日＋1 起算，常常一建立就「逾期」；範本起始週用 `Math.round`（L3456–3460），週五、週六建立的工程變更流程範本一開就逾期、週日入門範本「進行中」的任務明天才開始。建議：範本取本週（floor）；接續任務開始日不早於本週一（或新任務在改日期前不判逾期）。 完成：L3460 範本移動：在今天前一週與後一週兩個整週位移中，取與今天矛盾的狀態較少的一個；仍矛盾的狀態依日期修正（已過未完成→已完成、進行中但未開始→未開始、已完成但未結束→進行中／未開始）。L3536 `fillDefaults`：新接續任務的開始日不早於今天（前置任務已在過去結束時從今天起）。E2E 調整：`schedule-append.spec.js` 用 `page.clock.setFixedTime(2026-12-02)` 固定今天（期望值本來就以 2026-11-30 那週為準）；`schedule-key-date-links.spec.js` 把「電路設計」設為進行中再測（狀態會依星期而不同、已完成不提醒）。測試 `schedule.template-today.test.js`（12/13–12/19 每天三種範本無逾期或矛盾＋接續任務；無修正 6 項失敗）。注意：範本狀態現在會依星期幾不同，依賴範本狀態的測試要先設定狀態。
- [x] SQ26 時程裡無效的操作沒有回應：畫布右鍵「格線與對齊 G」、G、P、Ctrl+A／C／X／V／D 都沒反應也沒提示（Ctrl+D 沒 preventDefault，Chrome 會開加入書籤）；快速鍵清單（?）列出這些鍵，卻沒有 K、Tab 接續、甘特 ←→／Shift＋←→／↑↓、F、事件按鍵。建議：時程隱藏無效項目、攔下並提示，快速鍵清單加「專案時程」一節。 完成：新補丁 `34b-schedule-keys.js`（殼層）：時程中開啟快速鍵清單時隱藏一般／單鍵／畫布區的 Ctrl C／X／V／D／A、Alt 拖曳、P、G、Shift V、F2（方塊）與「多選與移動」一節，「專案時程」一節補上 K、B、甘特 ←→／↑↓、事件 ←→、事件檢視 A；時程的畫布右鍵選單隱藏「格線與對齊」；時程中 Ctrl＋C／X／V／D／A 與 G、P 改為提示（並攔下 Ctrl＋D 的瀏覽器書籤）。E2E `schedule-keys.spec.js`。

**P3 外觀與細節**
- [x] SQ27 用詞不一致：左欄標題在「任務」與「任務節點」間切換（L586）；分支／工作流／工作線混用，外觀「配色範圍」把每個任務列成「分支：任務名」；狀態列說「一鍵順延」但按鈕叫「順延後續任務以解除衝突」；事件檢視提示還寫「依類別」、搜尋框「搜尋任務或元件」、狀態列顯示任務數，「事件／關鍵日期」混用；時間軸空白文字「未來兩週沒有關鍵日期或里程碑」但只列里程碑；英文狀態列固定「Not a date scale」且用「/」（app.en L995）、「clear 1 date conflicts」單複數；未命名任務時間軸匯出「未命名任務」、甘特「（未命名）」；報讀把任務叫「方塊」（64:85–86）。 完成：完成：左欄標題「任務」；配色範圍改「選擇工作流或單條連線」與「從「X」起的工作流」；範本說明「三條工作流」；任務的順延按鈕改「一鍵順延後續任務，解除衝突」；英文衝突數單複數；英文狀態列去掉「Not a date scale」、分隔改「·」；事件檢視狀態列顯示關鍵日期數；時程左欄搜尋改「搜尋任務」；事件檢視提示「依案子或類別」；時間軸「未來 14 天」空白文字改「未來兩週沒有里程碑」；甘特與提示中的未命名任務改「未命名任務」；報讀選取任務說「已選取任務」。E2E schedule-explorer 改用新搜尋名稱。測試 schedule.wording.test.js。
- [x] SQ28 選取關鍵日期時殼層屬性標題仍寫「未選取」，還多出「屬性｜外觀」分頁（59g 的選取不經引擎 `selection`）。 完成：完成：59g kdHead：選取關鍵日期時在殼層標題旁加自己的標題（「關鍵日期｜名稱」）並隱藏殼層原標題、屬性｜外觀分頁與外觀區，切回屬性分頁；取消選取或選任務時移除，殼層標題恢復。59g 新增 @anchor editor #af2-insp .af2-insp-head。測試 schedule.key-date-head.test.js。
- [x] SQ29 外觀分頁收折狀態不同步：一開始顯示 ▸、`aria-expanded=false` 但內容展開，第一次點看起來沒反應（L2268）。 完成：完成：syncAppearanceMode（L2268）改依各收折按鈕的 aria-expanded 顯示或隱藏內容，不再每次重畫都強制展開；外觀設定與各群組預設展開（與原本看到的一樣），自訂風格維持收起。測試 schedule.appearance-folds.test.js。
- [x] SQ30 甘特拖曳靠右緣時日期提示超出可視範圍；捲動後月份標題左邊被切（「年 10 月」）。 完成：完成：58 gteTip 量提示寬高，靠右緣時改放在指標左側、靠上緣時放在指標下方，並限制在可視範圍內；57 gtStickyMonths：捲動時把左緣所在月份（或年份）的標籤留在左緣，直到下一個標籤把它推走（繪製後與 scroll 時執行）。測試 schedule.gantt-edges.test.js。
- [x] SQ31 時間軸卡片標題與狀態徽章間距 0（L97 `gap:0` 蓋過 L2747）。 完成：完成：L2747 加上與 L97 相同具體度的選擇器，有狀態標籤的卡片標題列 gap 6px 生效。測試 schedule.card-chip-gap.test.js。
- [x] SQ32 刪除關鍵日期沒有「復原」通知（刪任務有）。 完成：完成：59g kdDeleted：刪除關鍵日期（Delete 鍵、屬性面板刪除鈕、事件清單刪除）寫狀態列並在殼層通知列加一則同外觀的「已刪除 1 個關鍵日期｜復原」，復原按 #undo，6 秒或復原／重做（39h）後關閉。59g 新增 @anchor editor .af2-toasts。測試 schedule.key-date-undo-toast.test.js。
- [x] SQ33 對比不足：連線天數彈出視窗 3.76:1，提示 2.85:1 且 10 px（L70，字型也不是 App 字型）；事件圖已完成事件用 opacity 0.5 約 3.25:1；甘特表頭本週 4.47:1。 完成：完成：L70 連線天數彈窗改用 App 字型（var(--af-ui)），路徑文字、「天」與提示改 #4F6175、提示 12px；事件已完成 opacity 0.5 → 0.7（畫面 chip 與 SVG）；甘特表頭日期 #607386 → #4F6175。甘特 golden（gantt.svg／.json）只改日期顏色（有意）。測試 schedule.contrast.test.js。
- [x] SQ34 事件圖的今天虛線與月份格線畫在事件標籤上（畫面與匯出）。 完成：完成：59i 時間刻度：每個事件標籤後面加白色底（依 evMeasure 量寬），今天虛線移到列內容之前（「今天」文字仍在最上層）；月份格圖：月份直線先畫。畫面與匯出同一份 SVG。測試 schedule.events-lines-under.test.js。
- [x] SQ35 甘特細節：畫面外提示「→ 01/01」沒有年份（57:30）；0000–0099 年日期甘特與時間軸差 1900 年（57:28 `Date.UTC`，只有透過檔案）；英文截斷的任務名沒有 title；「操作提示」按鈕蓋住左欄最後一列；刻度按鈕各佔一個 Tab 停點。 完成：完成：57 gtDay 改用 ISO 解析（0000–0099 年不再被當成 1900 年代；不存在的日期視為未設，與時間軸相同）；新增 gtYMD，57d 畫面外提示在非今年時加年份；任務名稱列 span 加 title；甘特底部留 56 px（GT_TAIL，網格 padding-bottom 與 minH 扣除），最後一列可捲離「操作提示」按鈕；刻度按鈕已在 SQ21 合成一個 Tab 停點。E2E schedule-gantt-long 的提示格式允許年份。測試 schedule.gantt-details.test.js。
- [x] SQ36 名稱長度不一：屬性面板截 100 字、卡片改名截 80 字、存檔上限 200，都沒有提示。建議統一並設 maxlength。 完成：完成：屬性面板任務名稱欄 maxLength=100（L733）；卡片上改名上限 80 → 100，超過時提示「任務名稱最多 100 字，已截斷。」（L3580）；開檔仍接受到 200（舊檔）。測試 schedule.name-length.test.js。
- [x] SQ37（決定）開檔處理不一致：一個錯誤值（2026-02-30、字級 11、`#abc`、`manualDays -1`）就整份拒絕，錯誤的關鍵日期卻默默丟掉。建議：時程開檔走修補提示，能修就修並計數，只有結構錯誤才拒絕。 完成：完成：時程開檔改為修補：錯誤日期截成日期或清空（L599）、錯誤連線天數清空並改回依日期（L626）、未知配色改經典藍與字級夾到範圍（L729）、顏色 #abc 展開為 #aabbcc 其餘丟棄、外框數值夾到範圍（L790 afRepairColor）、日期錯誤的關鍵日期計入修補（59f）；全部計入「已自動修補 N 處」。只有結構錯誤（id、連線、匯合、閉環、超過 100 個任務）仍拒絕。測試 schedule.open-repairs.test.js。
- [x] SQ38 複製事件檢視的設計，副本以時間軸開啟（L549 只複製 gantt）。 完成：完成：L549 複製設計時，原設計在甘特或事件檢視就沿用該檢視。測試 schedule.duplicate-view.test.js。
- [x] SQ39 時程存檔第一次重開多出架構圖欄位（連線 `currentUnit`／`afShowElectrical`／`afLabelSize`，diagram `afGrid` 等；第二次存檔位元相同，無功能影響）。 完成：完成：開檔驗證對時程不再加入架構圖欄位：presentationStep（L1421 連線 currentUnit／afShowElectrical／afLabelSize）、lineFormatStep（L1381 afLinePresets）、gridStep（L1517 afGrid）；預設值不再寫出：customStyleActive 只在 true 時保留（L809）、scheduleSnapEnabled／Range 只在有設定時保留（L2316）。新建時程存檔→開啟→存檔逐字相同（audit p01 diff 0）。io.validate D5 的期待改為「不是自訂風格」（false 或省略）。測試 schedule.roundtrip-clean.test.js。
- [x] SQ40 維護：時程專用殼層元素沒有 anchor（`patch-anchors` 只在架構圖檢查，`.af2-tsec.*`、`[data-cmd=auto/branch]`、`.schedule-navitem` 等）；`52` 閒置時每 0.5 s 重寫相同 data 屬性；死碼 L593 `scheduleInfo`（覆蓋率確認從未執行）。 完成：完成：產生器 STATES 新增 schedule（時程、未選取）與 task（選取時程任務）；59c／59d／59e／59h／59i／59j／57 加上時程殼層元素的 @anchor；patch-anchors.spec.js 新增「every schedule patch finds its anchors」。52 schedSwap 值不變時不再寫 data 屬性（原本閒置時每 0.5 秒寫一次）。死碼 L593 scheduleInfo 刪除（只有定義、沒有呼叫；留空行維持行號）。測試 schedule.toolbar-idle.test.js。
- 另問（不是缺陷）：時程的匯出只有 PNG／SVG／JSON，要不要也提供 .pptx（AX7 只做了架構圖）？

**測過沒有問題**：存開檔（zh／en、範本／空白／加料／事件檢視／多設計，第二次存檔位元相同）；約 840 步隨機復原／重做＋3×250 步隨機操作無例外；四個時區（含 DST、閏年、跨年）結果一致；任務上限 100 新增與開檔一致；特殊字元在畫面與所有匯出正確；甘特畫面與匯出一致；語系切換、自動暫存、跨設計貼上被擋；英文介面沒有殘留中文；拖曳中 Ctrl+Z 被忽略。

### 繞線優化（RT 系列；使用者 2026-12-12：問「自動配線讓線離方塊剛好一格，這是對的嗎」，分析後決定先做 RT1＋RT2）
分析：格線模式的自動繞線 `ggRoute`／`ggFind`（引擎 L1516–L1528）把方塊外擴一格當障礙，**只在障礙邊緣、兩端點與外圍 ±5 格上找路**，所以線一定貼著「離方塊一格」走（一格是刻意的最小間距，不是錯）；但空間寬時也貼邊、平行線沒有第二、三條軌道可排（第二條繞到另一側、第三條繞到外圍），而且交叉不計成本（只罰同線重疊）。改變的是格線模式的自動路徑；手動、鎖定與「整理預覽」套用的路徑不變。
- [x] RT1 增加可走的軌道：障礙邊緣外再加兩格、三格的位置、相對兩方塊之間走道的中線、已畫好的線兩側各一格；平行線可依序排開。只改 `ggFind`（線段改依所在的線查，不再每一步掃全部線段）。完成：隨機測試圖（3×3～5×6 方塊、8–40 條線）疊線 220–8000 → 0–10 單位、線長 −4～−18%、轉折在大圖 −16～−23%（小圖持平）、時間相同；交叉變多（RT2）。golden `layout` 基準路徑更新。測試：`router.grid.test.js` RT1、`core.arrange.test.js`（固定 id）
- [x] RT2 交叉成本：`ggFind` 經過其他線時加成本（6 格），有不交叉的走法時優先選；同時把重疊的固定成本從 2 格提高到 20 格，避免為了躲交叉改成兩線疊在一起（疊線看起來像相連，比交叉更糟）。平行線間距在格線上本來就只有 0（重疊）或至少一格，不另加規則。完成：其他線的所在線也加為軌道（交叉一定落在一步的終點，依線查）；隨機測試圖交叉比 RT1 少 14–25%、疊線 0、線長 +0～3%；golden `layout` 交叉 3 → 1。測試：`router.grid.test.js` RT2
- [x] RT3 空間夠時離方塊遠一點（走在一格處多一點成本，空間寬時走兩格或走道中間）（使用者 2026-12-12：「請做 RT3」）。完成：`ggFind` 沿障礙邊（一格處）每單位 +0.5，最外圈方塊的外側不加；`ggCompute` 修正一輪加「兩條一起重繞」（每次最多 8 對）。貼一格的長度 −70%；golden power、layout 更新。測試：`router.grid.test.js` RT3、`frames.test.js` F7
- RT4（使用者 2026-12-12：「接著做 RT4」；分兩項）
  - [x] RT4a 繞完再修正一輪：還有交叉或疊線的線，對其他所有線重繞，成本較低才換（最多兩輪）；不在拖曳中時整張圖一次算完（`ggCompute`），依幾何記住結果，沒移動的重畫不重算；拖曳中與檢查新連線時照舊一條一條算。完成：`ggCompute` 修正兩輪（第三輪在測試圖幾乎沒有變化）、`fullPath`（L1529）整批與幾何記憶；隨機圖交叉再少 0–42%；一般的圖放開時 2–11 ms，30 條線約 0.3 s。測試：`router.grid.test.js` RT4、`core.arrange.test.js`（亂排位置換一組）
  - [x] RT4b 「整理預覽」在格線模式下與平常自動繞線用同一套（目前用 `uiRoutes`／`ssRouteOne`）。使用者決定：同源線共用主幹（自動繞線也改）、格線模式「整理線路」等於自動繞線。完成：`ggFind` 同源線段不罰交叉、重疊每單位 −¼；`ggCompute` 支援 fixed（不繞、當障礙）、同源線不算衝突且會重繞以併入主幹；`uiRoutes`（L1758）格線＋整張圖改用 `ggCompute`；套用（L1851）此時記錄全部整理的線；畫面整批把有整理紀錄的線當障礙。測試：`router.grid.test.js` RT4b、golden `layout` 更新
- [x] RT5（2026-12-12 AX3 時發現；V2.21.1 已有）格線關閉時，整理預覽的「整理線路」與「逐條改善」套用後被取消（「路徑與預覽不同，已取消」）：套用時只有改到的線記錄 `afRouteOnly`，而格線關閉時畫面的路線與預覽不同（L1821 套用後逐條比對）。重現：`tests/golden/layout/scrambled.project.json` 關閉格線 → 整理預覽 → 整理線路 → 套用。完成：L1821 套用時 `render()` 後再 `drawEdges()` 才比對（render 的基底層在後面的層補完方塊內容前就畫線，格線關閉時方塊高度還是存的 160 而不是量到的 168.188，紀錄的路線終點對不上而被捨棄）。測試：`core.arrange` RT5、`frames` F7 改回真的套用

### 引擎死碼清理（DC 系列；使用者 2026-12-12：「請深度探索架構圖設計優化方向, 程式死碼修復」）
依據：`AF_COVERAGE=<目錄> npm run v2:check`（2026-12-12，442 單元＋golden、371 E2E 全過）記錄兩份語系引擎每個函式是否執行過，`node tools/coverage-report.mjs` 列出 575 個從未執行的函式；再用 grep 與執行期檢查（例：印出 `#add.onclick` 實際的原始碼）確認它們確實到不了。只刪「被後面的定義整個取代」或「沒有任何呼叫」的；到得了但測試沒跑到的（非格線模式的線段拖曳、`junctionInspector`、`openInlineTime`、`addPort`、`insertModule`、`afScaleText` 等）保留。行為不變。
- [x] DC1 「新增方塊」（`#add`）處理鏈攤平：最後生效的是 L1906 的處理函式（非時程自己建立方塊、時程呼叫前一層）；時程設計實際只走到 L664 的 `graphAppend()`。L327（V1 的新增）、L600（時程新增任務）、L664、L1344–L1355（`afFreeAdd`）都是死層或只是轉呼叫，改成 L1906 直接呼叫 `graphAppend()`，刪除其餘。完成：刪 15 行。測試：`schedule-append.spec.js`、`add-block-place.spec.js`、`core.add.test.js`
- [x] DC2 RC2 繞線殘留：`uiRouteCost`／`uiRouteOne`／`function uiRoutes`（L1705–L1708）被 L1758 的 `uiRoutes=function` 取代，從未執行；把 L1758 的本體移回 L1708 當唯一定義。`uiOrderPorts`（L1703–L1704）只在 `permissions.ports` 為真時用，而兩個呼叫處（L1824、L1847）都傳 `ports:false`；刪函式與 `uiCandidate` 中的分支。保留 `uiPortFrozen`（`uiVerify` 使用）。完成：刪 6 行。測試：`core.arrange`、`frames`、`router.*`、golden、`arrange-apply.spec.js`
- [x] DC3 V1「目前工作區」殘留：`makeCurrentDiagram`（L341）、`currentNodeFields`（L350）沒有任何呼叫。完成：刪 2 行（`currentEdgeFields` 仍由 L314 使用，保留）。測試：`inspector.*`、`power.pins`
- [x] DC4 舊時程小工具：`scheduleLabel` 的第一個定義（L576，被 L624 取代）、`scheduleDateText`（L577）、`intervalEditor`（L630）沒有呼叫。完成：L624 的實際版本改成唯一的 `scheduleLabel` 宣告；刪 3 行。測試：`schedule.*`、`text.schedule`、`text.export-schedule`、E2E schedule-events-edit、schedule-inspector、schedule-dates
- [x] DC5 停用的外觀面板：`disabledReplacementAppearanceUI`（L2251，約 3 KB，沒有呼叫）與除錯用的 `window.__validateNativeAppearance`（L2313）。完成：連同只有它用的 `field`（L2250）一起刪，共 4 行，另移除 `native-appearance-restore-rc4263-js` 整個 `<script>`。測試：`text.schedule`、`text.style`、`schedule.ui`、E2E schedule-events-edit、schedule-inspector、patch-anchors
- [x] DC6 `afExtraFontFields`：L5793 的本體被 L5879 換成空函式，L436 的呼叫因此什麼都不做；三處一起刪。完成：刪 7 行與 L433 的呼叫。測試：`resize.text`、`inspector.*`、`text.style`、E2E inspector-top、text-box
- [x] DC7 沒有測試、補丁或工具使用的除錯介面：`window.ArchFlowConnectionAudit`（L1131）、`window.ArchFlowLayoutAudit`（L1301）、`window.ArchFlowRC`（L1676）、`window.ArchFlowShared`（L1780），與未使用的 `roQ`（L1579）、`ssQ`（L1748）。保留測試使用的 `ArchFlowGrid`、`ArchFlowRC4`。刪除前確認這些物件裡的函式沒有被引擎其他地方用到。完成：刪 4 行；`roQ`、`ssQ` 與只被 `ArchFlowRC` 讀的 `rcPortReport` 從宣告中移除。物件裡呼叫的 `ssClassify`、`roCurrentPaths`、`ssCommonPrefix` 引擎仍在用。測試：`core.arrange`、`frames`、`router.*`、`conn.grid`、golden、E2E arrange-apply、patch-anchors

### 架構圖發版前驗證（VA 系列；使用者 2026-12-12：「請驗證架構圖所有，並修正發現的問題，若無問題發版 V2.22.0」）
做法：除了完整驗證，另跑探索腳本（scratchpad，不提交）：兩種語系 × 三個範本 × 功能／電源檢視，檢查方塊重疊、線穿過方塊、圖面檢查、被遮住與看不到的線名、匯出四種格式、復原／重做、存檔重開（圖是否相同、第二次存檔是否穩定）、跳線、平行線合併、16:9 投影片框；再看截圖。
- [x] VA2 圖面檢查跟著畫線更新：面板只在右側面板內容換掉與載入後算一次，線名被 AX3 移開後仍列「被遮住」。改成每次畫線後（200 ms 安靜後）重算，內容沒變不重畫。補丁 `50-diagram-check.js`。測試：`net-label-dedupe.test.js` VA2（隨 VA1 提交，VA1 之前看不到）、`parallel-merge.test.js`
- [x] VA1 線名去重只看顯示中的接腳名稱：AF15 `dedupeLabels`（引擎 L3053）把「旁邊有同名接腳名稱」的線名藏起來，但接腳名稱隱藏時（車用範本）也算，畫布上少了 I2C、PWM、AVDD、AVEE、VGH、VGL、LED+ 7 個線名（V2.21.1 已有）。測試：`net-label-dedupe.test.js`
- [x] VA3 .pptx 不放圖上隱藏的元素（例如與接腳同名而藏起來的線名）。補丁 `79c-pptx-export.js`。測試：`pptx-export.test.js` VA3
- [x] VA4 整理線路後，整理引擎放在方塊上的線名（`afUnifiedLabel`）由 AX3 移到自己的線上，移動後拿掉不再適用的引線；手動標註仍不動。原因：VA1 之後車用範本整理（格線開：VBAT；關：AVEE）留下被方塊遮住的線名。格線關閉時 LED+ 所在兩方塊只隔 26 px，線上放不下，圖面檢查照實列出。補丁 `78c-label-avoid.js`。測試：`label-avoid.test.js` VA4
- [x] 發佈 V2.22.0（2026-12-12，使用者要求驗證後發版）

### 架構圖設計優化（AX 系列；使用者 2026-12-12：「請深度探索架構圖設計優化方向」，同日「按照你給的建議開始實作」）
細節、截圖證據與做法：`docs/arch-design-directions.md`。依建議順序 AX1 → AX3 → AX2 → AX5 → AX4；AX6 呈現方式、AX7、AX8 範圍**等使用者**。
- [x] AX1（最優先）同源線共用主幹的分岔處畫實心圓（畫面與匯出）：目前只有 `model.junctions` 有圓，RT4b 後同一接腳的線共用主幹，分岔看起來像交叉，或像接在旁邊的接腳上（入門電源樹的 5V0、車用範本的 VBAT）。完成：補丁 `78b-net-split-dots.js`（afDrawPost 步驟）：共用端點的線為一個網路，網路線段在自己的轉角切開後，三段以上相接處（非接腳、非使用者接點）畫線色實心圓；視圖淡化整個網路時圓點也淡化；不存檔、不進復原。golden `power` 多一個圓點。測試：`net-split.test.js`
- [x] AX2 同一組同名的線只在主幹上標一次名稱（VBAT、5V0 目前都標兩次）。完成：補丁 `78b2-net-label-once.js`（在 AX3 之前）：同網路、自動名稱文字相同的線只留第一條的名稱，移到所有這些線都畫到的最長直段（主幹）中間，其餘隱藏；手動或整理預覽放的名稱不動。AX1 的網路分組抽成 `netMembers`／`netPieces` 共用。測試：`net-label.test.js`；`label-avoid.test.js` 改用不同名稱
- [x] AX3 自動放置的線路名稱避開方塊與其他標籤（入門電源樹的第二個 5V0 被 LDO 方塊蓋住一半）；圖面檢查加「線路名稱被遮住」。完成：補丁 `78c-label-avoid.js`（afDrawPost 步驟）：沒有手動位置（`afLabelMark`）、也沒有整理位置（`afUnifiedLabel`）的名稱壓到方塊或其他名稱時，在自己線上各段的 ½、⅓、⅔ 兩側找重疊最少、最近的位置；圖面檢查（N8）加「線路名稱被方塊遮住」。golden `power` 匯出一個名稱移位、`layout` 原圖標註衝突 3→2（power）、1→0（scrambled），power 不再提供只修標註的「逐條改善」。測試：`label-avoid.test.js`；`core.arrange`、`frames` F7 調整
- [x] AX4 選項「交叉處畫跳線」（預設關；畫面與匯出）。完成：補丁 `78e-line-hops.js`；面板「線路顏色」區加核取方塊（`model.afLineHops`，隨設計存檔、一個復原步驟）；橫段在兩段內部（非轉角、端點）穿過直段時，只改可見的 `path.wire` 的 `d` 加半徑 5 的半圓；點選範圍、路線、模型不變。測試：`line-hops.test.js`
- [x] AX5 滑過或選取線路、接腳時強調整個網路，其他線淡化（只是顯示，不進復原、不影響匯出）。完成：補丁 `78d-net-highlight.js`：滑鼠在網路的線、名稱或接腳上，或選取其中一條線時，用一份產生的 `<style>`（依 `data-edge-id`）讓網路的線發光並恢復不透明，其他線、名稱、分岔點、線數符號淡化到 22%；畫面、復原與匯出都不變（匯出的線多了 `data-edge-id` 屬性，golden function／power 更新）。測試：`net-highlight.test.js`
- [x] AX6 同一對方塊之間有 3 條以上平行線時，在圖面檢查提示合併成一條並設定線數（車用範本 PMIC → LCD 4 條）。使用者 2026-12-12 決定採用 (a)：圖面檢查提示＋合併成一條（線數）。完成：補丁 `78f-parallel-merge.js`；圖面檢查（N8）分成問題與「建議」兩段，建議不算問題（仍顯示「✓ 沒有需要處理的項目」）。合併：保留第一條、線數為總和、名稱用「/」連接（放不下時不填，通知列出原名稱）、刪除其餘的線與只有它們用的接腳；一個復原步驟。測試：`parallel-merge.test.js`
- [x] AX7 匯出可編輯的 .pptx（評估 `docs/ax7-pptx-evaluation.md`）。使用者 2026-12-12 決定：照建議（固定折線、只匯出目前的設計、有投影片框照框的大小否則縮放到 16:9、元件庫符號與 LCD 模組嵌入圖片、字型照「版面與字體」、只做架構圖）；試開原型時「方塊不能整組拖曳」→ 每個方塊連同頂線、數值列、接腳記號與接腳名稱組成一個群組（線無法跟著，PowerPoint 限制）。依序：
  - [x] AX7a .pptx 打包與匯出對話框的「PowerPoint（可編輯）」格式。完成：補丁 `79c-pptx-export.js`（`window.afPptx.build()`）；引擎 L251 選項、L396 `exportDiagram` 的 pptx 分支、L397 對話框列的顯示與完成訊息。測試：`pptx-export.test.js`、`tests/helpers/zip-read.js`
  - [x] AX7b 方塊（整組）、線、線路名稱、接腳名稱、圓點、文字框；投影片框或 16:9。完成：`79c` 的 `pptxContent`（讀圖片匯出的 SVG，依螢幕座標轉成形狀；`pptxBlock` 把方塊本體、頂線、數值列、接腳名稱組成「Block 名稱」群組；線是自訂路徑，保留顏色、粗細、虛線、箭頭、另一視圖的淡化）；`pptxPlacement`：投影片框開著（非縮放模式）時投影片＝框、1 px＝1 pt，否則縮放到 16:9（或框的比例）且不放大。測試：`pptx-export.test.js` 3 項
  - [x] AX7c 區域框、線數符號、跳線、線路圖例、元件庫符號與 LCD 模組（圖片）。完成：`pptxFrame`（外框＋標籤，標題在標籤裡，一個群組）、圖例群組、線數符號（Line count）、跳線弧（三次貝茲）；`pptxSymbolPictures`：元件庫符號與 LCD 模組從匯出 SVG 切出（`pptxInlineStyles` 寫入計算後樣式，描邊在下的文字拆成兩份），PNG＋SVG（`asvg:svgBlip`），接腳名稱與圖片成群組。測試：`pptx-export.test.js` 1 項
  - [x] AX7d 字型、檔名、語系、非架構圖時停用。完成：`pptxFonts` 讀 `model.theme`（英文→latin、中文→ea，附 pitchFamily／charset 讓缺字型時換成相近的無襯線字）；每段文字依內容標 zh-TW 或 en-US；檔名改走引擎 L562 的「專案 - 設計」（加 pptx）；`syncPptxOption`：非功能／電源設計隱藏並停用選項，記住的 pptx 改回 PNG。測試：`pptx-export.test.js` 2 項
  - [x] AX7e 測試工具：python-pptx 讀檔與 LibreOffice 轉圖的比對腳本（`tools/`，不放進 v2:check）。完成：`node tools/pptx-check.mjs`（三個範本＋壓力案例；`--frame` 開投影片框、`--json 檔` 讀存檔、`--only`、`--locale en`、`--out`）→ `test-results/pptx-check/report.html`：App 的 PNG 與 LibreOffice 轉圖並排、python-pptx 讀到的形狀種類、群組、文字、超出投影片的形狀（有就結束碼 1）。工具找到兩處並修正：畫面外的複本吃到頁面 CSS（改放 shadow root）、虛線改用 SVG 的實際樣式（custDash）
- ~~AX8~~ 不做（使用者 2026-12-12：「AX8 不用做」）：~~大圖的小地圖導覽~~

### 程式審查修正（RV 系列；使用者 2026-12-11：`/code-review` 待發佈的變更（`release...v2-fix`），自動修正並留下紀錄；依編號逐項，每項一個 commit）
- [x] RV1 EDID Generator：固定的位元組超出新 EDID 長度時（在 CEA 區塊固定後匯入 128 bytes 的 .bin）解除固定；原本整張位元組圖沒有 Tab 停點、滑過也不更新檢視器。測試：`edid-layout.spec.js` RV1
- [x] RV2 RSI BOM Converter：下載時取代舊的輸出／轉換資訊工作表不分大小寫（原本已有 `Rsi_Bom` 會再加一張 `RSI_BOM`，Excel 視為同名而要求修復）；找 BOM 工作表時略過輸出工作表也不分大小寫。測試：`rsi-bom-format.spec.js` RV2
- [x] RV3 EDID Generator：Python 程式碼依解析後的位元組產生（原本讀文字分頁原文，`ff` 這種沒有 0x 的寫法會產生無效的 Python）；文字分頁說明改寫（不再說「用的是這裡的文字」）。標準答案不變。測試：`edid-layout.spec.js` RV3、`edid-page.spec.js`
- [x] RV4 RSI BOM Converter：下載不再刪除使用者名為 `Info` 的工作表（只刪舊版轉換產生的 Info：前 10 列有 Conversion Info／Conversion Time／RSI BOM Converter）。原版 bundle 也一律刪 Info，屬有意的行為修正。測試：`rsi-bom-format.spec.js` RV4
- [x] RV5 EDID Generator：生產週允許 53、54（EDID 1.3 為 1–54；ISO 年有第 53 週），訊息與欄位名稱跟著改。測試：`edid-layout.spec.js` RV5
- [x] RV6 EDID Generator：datasheet 貼上忽略沒有數字的字（`Min.` 不再填成「.」），`1,920` 這種千分位不拆開。測試：`edid-layout.spec.js` RV6、EG7
- [x] RV7 RSI BOM Converter：.xls 轉換時重複的工作表名稱編號不累加（`Sheet_2_3` → `Sheet_3`）。測試：`rsi-bom-page.spec.js` RV7
- [x] RV8 RSI BOM Converter：類型小視窗建立規則時，提示用實際的料號開頭；開頭與這個料號不符時不建立，欄位下顯示原因（`.tp-err`，`aria-invalid`）。測試：`rsi-bom-format.spec.js` RV8、`rsi-bom.spec.js` rules
- [x] RV9 RSI BOM Converter：「複製表格」的純文字版把儲存格內的 Tab／換行改成空格（HTML 版不變）。測試：`rsi-bom-format.spec.js` RV9、RBD Copy table

### EDID Generator 佈局改版（EG 系列；使用者 2026-12-11：照建議做 P1＋P2＋P3，自動產生；每項只跑快速檢查，全部做完再跑完整驗證）
頁面 `legacy/tools/edid.html`（TL1 起為原始檔，`55a-tool-pages.js` 載入）；`vendor/tools/` 的原版只作參考。產生的位元組與 .ini／Python 輸出在沒有用到新欄位時必須和改版前相同（EG0 的標準答案）。
- [x] EG0 鎖定現有輸出：範例與幾組時序的 EDID 位元組、.ini 匯出、Python（main.py／output.txt，去掉時間）、解析結果存成標準答案；新 spec 直接開頁面。完成：`tests/legacy/e2e/edid-page.spec.js`（4 組：example、VESA／2 埠／交換＋極性、4K 交錯、Pixel Clock 空白自動算），標準答案 `tests/legacy/fixtures/edid/golden.json`（`EDID_GOLDEN_UPDATE=1` 更新）；頁面只把 .ini 匯出抽成 `iniText()`，`window.__edid` 加 `iniText`、`generateCode`
- [x] EG1 時序改成一張 H／V 對照表（Active → Front porch → Sync → Back porch，與時序圖同序；Total、Blanking、頻率在表尾），左欄輸入、右欄結果固定不跟著捲。完成：一張卡片「時序」，列＝有效／前廊／同步／後廊，欄＝水平 H（px）／垂直 V（行），表尾總長／遮沒／頻率（`<output>`）；Tab 順序先 H 再 V，每格有 aria-label；時序圖也改成同一順序；寬度 > 1100px 時右欄 sticky（top 74px、超出自己捲）。測試：`edid-layout.spec.js` EG1 兩項
- [x] EG2 像素時脈與更新率連動：選擇「由更新率推算時脈」或「固定時脈推算更新率」，取代「計算 Pixel Clock」按鈕；顯示存入 EDID 後的實際更新率與輸入值的差異。完成：「連動」切換（固定更新率／固定 Pixel Clock），拿掉「計算 Pixel Clock」按鈕；輸入哪一個就固定哪一個，改時序時另一個跟著算（數值相同只是寫法不同時不改寫）；被算出的欄位淡底；匯入不改值（Pixel Clock 不等於更新率算出的值時改成固定 Pixel Clock）；提示列顯示寫入 EDID 的 10 kHz 時脈與實際更新率，與更新率欄差超過 0.1% 標橘色；表尾頻率也改用寫入 EDID 的時脈。測試：`edid-layout.spec.js` EG2 兩項
- [x] EG3 自動產生：輸入改了就重新產生（不跳通知）；EDID 來自匯入或手動修改時不自動覆蓋，改顯示「改用輸入產生」；移除「產生 EDID」按鈕。完成：拿掉「產生 EDID」按鈕：輸入變更 150 ms 後自動產生（不跳通知；Ctrl+Enter 立即產生）；自動產生時只標出已輸入過的欄位，填到一半的表單不會整片紅；輸入有誤時保留上一次的 EDID 並顯示「輸入有誤」；來自 .bin／.hex 或手動修改的 EDID 不會被覆蓋，顯示來源與「改用輸入產生」；Python 程式碼已產生時跟著更新，輸出格式／埠數／交換也直接更新程式碼。測試：`edid-layout.spec.js` EG3 兩項、`edid-hex-import.spec.js`
- [x] EG4 狀態列與就地檢查：結果區上方顯示檢查碼、大小、實際更新率與警告數；錯誤寫在欄位下方；超出範圍限制描述元（V 30–75 Hz、H 10–195 kHz、600 MHz）等列為警告。完成：結果欄頂端一行狀態 `#status`（右欄捲動時固定；未產生／依輸入產生·bytes·檢查碼／N 個提醒／輸入有誤 N 項＋「前往欄位」／EDID 來自檔案或手動修改＋「改用輸入產生」），取代 `#stale` 橫幅；欄位錯誤顯示在欄位下方（時序表的錯誤在表下），`aria-invalid`＋`aria-describedby`；範圍限制描述元（固定 V 30–75 Hz、H 10–195 kHz、600 MHz）不涵蓋時序時列為提醒（仍產生）；`#errBox` 只放與欄位無關的訊息與提醒；檢查碼標籤的 `.ok`／`.bad` 限定在區塊標題（之前 `.bad` 也讓錯誤欄位的字變小變粗）。測試：`edid-layout.spec.js` EG4 兩項、EG3 改用狀態列
- [x] EG5 廠商 PNP ID、產品代碼、序號：可設定（空白＝維持原本的位元組），寫入／讀取 .ini（有設定才寫），解析頁提示尚未設定廠商代碼。完成：基本資訊卡加「廠商 PNP ID」（3 個字母，寫入位元組 8–9）、「產品代碼」（0–65535 或 0x…，10–11 小端）、「序號」（32 位元，12–15 小端）；空白＝保留原本的位元組（UKN、0x0000、0x00900000）；.ini 只在有填時多寫 `vendor_id`／`product_code`／`serial_number`，匯入時讀回；解析分頁在 UKN 時提示可填廠商代碼，並多一列序號。標準答案只有解析分頁兩列不同（`EDID_GOLDEN_UPDATE=1` 更新，位元組／.ini／Python 不變）。測試：`edid-layout.spec.js` EG5、`edid-page.spec.js`
- [x] EG6 進階欄位改用正確控制項：交錯、立體顯示（原標「立體聲」是誤譯）、同步類型、極性改為下拉選單；週／年、尺寸 H×V 各一列，自動算出對角線吋數。完成：進階欄位的交錯、立體顯示、同步類型、V／H 同步極性改成下拉清單（選項寫出意義；欄位名稱「立體聲 Sound」是誤譯，改為「立體顯示 Stereo」，.ini 鍵仍是 `sound`）；生產週／年、影像寬×高各一列，影像尺寸下顯示對角線吋數與基本區塊存的公分；.ini 匯入空白＝預設（與以前相同），不在清單中的值顯示為「5（不在清單中）」並照樣報錯；錯誤標示與焦點也涵蓋 select。測試：`edid-layout.spec.js` EG6 兩項
- [x] EG7 常用時序預設與「從 datasheet 填入」（min／typ／max，套用 typ 並標出超出範圍的值）。完成：時序卡頂端「套用標準時序…」清單（1920×1080p60 CEA VIC 16、1280×720p60 VIC 4、1920×1200 CVT-RB、3840×2160p30 VIC 95、1280×800 CVT-RB、1024×768 DMT）：填入時序、時脈（改成固定 Pixel Clock）、同步類型與極性；改時序欄位後清單回到空白。「從 datasheet 填入…」對話框（原生 `<dialog>`）：10 列 Min／Typ／Max，開啟時 Typ 帶入目前值；可從 PDF 貼上一列或整張表（「-」略過，依序填入）；檢查非數字與 Typ 不在 Min～Max（擋下套用），Typ 時序算出的更新率不在更新率 Min～Max 時只提醒；套用 Typ（有 Typ 時脈則固定時脈，否則固定更新率）。App 內 Esc 先關對話框。測試：`edid-layout.spec.js` EG7 三項
- [x] EG8 匯出只留一處：結果區只留「複製」，下載都在「匯出」選單；Python 範本與程式碼移到結果區的「Python」分頁，自動更新。完成：下載只在標題列「匯出」（.ini、.bin、.hex、Intel HEX、C 陣列、main.py，新增 output.txt）；拿掉「產生 Python 程式碼」按鈕、結果區的下載 .bin／.hex／C 陣列與程式碼卡片的下載鈕；EDID 卡片多「Python」分頁（範本列＋main.py／output.txt＋說明），程式碼在 EDID、範本、輸出格式／埠數／交換、型號變更時自動更新（`syncCode`）；卡片底下只留一個複製鈕（Python 分頁時複製目前分頁）；換範本一律提示。測試：`edid-layout.spec.js` EG8 兩項
- [x] EG9 位元組檢視：點選位元組固定顯示位址、值（hex／dec／二進位）、區域與欄位意義。完成：位元組圖：滑過或方向鍵走到位元組時檢視器顯示位址（hex／十進位）、區塊、區域、DTD 欄位、值（hex／十進位／二進位）與合起來的意義（廠商代碼、產品、序號、週／年、版本、尺寸、像素時脈、有效／遮沒／前廊／同步、旗標、擴充數、檢查碼是否正確）；按一下或 Enter 固定（`aria-pressed`，再按或 Esc 或「取消固定」解除），重新產生後仍固定並顯示新值；整張圖只有一個 Tab 停點，方向鍵／Home／End 移動。測試：`edid-layout.spec.js` EG9 兩項
- [x] EG10 時序圖每段標出數值與總長。完成：時序圖每條下方列出四段（色塊＋名稱＋數值，前廊／同步太窄不能寫在條內），右側總長與頻率（H：px · kHz，V：行 · Hz，用寫入 EDID 的時脈）；條內只在段落 > 12% 時寫字；拿掉原本的獨立圖例；每條 `role=img` 並有完整 aria-label。測試：`edid-layout.spec.js` EG10
- [x] EG11 標題列與頁尾：拿掉「Web Demo」，頁尾只留作者與 EDID Decoder 連結，縮小。完成：拿掉標題列與 `<title>` 的「Web Demo」（含殼層隱藏它的程式與 `.tag` 樣式）；頁尾改成「GuoWei Chiu · 用 EDID Decoder 核對（另開分頁）」，字級 11.5px、下方留白 14px；順手修 `html,body{height:100%}` 讓 body 固定一個畫面高、捲過一個畫面後固定的標題列被捲走（改 `body{min-height:100vh}`）。測試：`edid-layout.spec.js` EG11
- [x] EG12 範圍限制描述元依時序自動放寬（使用者 2026-12-11：未來 120 Hz 面板）：在 V 30–75 Hz、H 10–195 kHz、600 MHz 內照舊，超出時只放寬超出的那一項。完成：`rangeLimits(t)`：時序在範圍內時位元組與桌面版相同；超出時只移動被超過的上／下限（Hz、kHz 取整，時脈以 10 MHz 進位；EDID 1.3 每項一個位元組，1–255），超過 255 仍是提醒；放寬時狀態列加「範圍限制已放寬」並列出改了哪幾項（藍色說明），解析與位元組檢視器（113–117）顯示實際值。EG4 的「超出範圍只提醒」測試改寫成 EG12 兩項（有意的行為改變），標準答案不變。測試：`edid-layout.spec.js` EG12 兩項、`edid-page.spec.js`
- [x] EG13 輸入順序（使用者 2026-12-11：基本資訊都有預設值，放最上面反而難馬上填完時序）：時序 → 更新率與像素時脈 → 基本資訊 → 進階欄位。完成：左欄改成「時序」（含標準時序與 datasheet）→「更新率與像素時脈」（原「EDID 一般資訊」，改名）→「基本資訊」（標題加「都有預設值，通常不用改」）→「進階欄位」；開頁游標仍在水平有效，Tab 走完時序、更新率、時脈才到名稱。「前往欄位」跳到 DOM 第一個錯誤欄位，現在時序在前（EG4 測試跟著改）。測試：`edid-layout.spec.js` EG13、EG4
- [x] EG14 窄視窗（≤ 640 px，手機）——**不做**（使用者 2026-12-11：ArchFlow 不會用在手機上）；先做好的 4d0b613 已在 EG14 撤回 commit 移除（樣式與測試還原）
- [x] EG15 英文版與欄位提示：「連動」兩個選項不換行、標籤大小寫一致（Frame rate／Pixel clock）、時序副標不換兩行；廠商／產品／序號的提示寫出預設值且不截斷。完成：英文「連動」改「Keep fixed」，兩個選項改「Frame rate／Pixel clock」（原本 1280 px 時換兩列）；標籤改句首大寫（Frame rate、Pixel clock、Model name、Output format、LVDS ports）；時序副標英文改「Active → front porch → sync → back porch」（一行）；廠商／產品／序號提示改寫預設值（空白＝UKN／0x0000／9437184，等寬欄位的提示用一般字型），顯示器名稱「Same as model」、型號「Optional」；四個選項群組用標籤命名（`aria-labelledby`）；英文錯誤訊息「… not be negative」改「must not be negative」。測試：`edid-layout.spec.js` EG15（同列、標籤文字、副標一行、中英提示都不截斷、群組名稱），EG2／EG4 改新文字
- [x] EG16 影像尺寸 ≥ 2560 mm 時，基本區塊的公分位元組（21、22）改成上限 255，不再繞回（4095 mm 原本寫成 153 cm）。完成：`sizeCm(mm)` = min(255, floor(mm/10)) 寫位元組 21、22（原本 `% 256`，4095 mm 變成 153 cm）；尺寸提示在 ≥ 2560 mm 時加「（上限 255 cm）」；DTD 的毫米值不變；< 2560 mm 位元組與之前相同（golden 不變）。測試：`edid-layout.spec.js` EG16（4095 × 2300 mm → 0xFF 0xE6，DTD 66–68 不變，2559 mm 仍 0xFF）；EG14 測試改直接展開進階欄位
- [x] EG17 匯入 .hex 文字檔接受大寫 `0X`（與「文字」分頁同一個解析）；Ctrl+Enter 在對話框開著時不在背後產生。完成：`importEdidFile` 的文字 .hex 拿掉 `0x` 時不分大小寫（原本 `0X1F` 會報「無效的十六進位值」）；Ctrl+Enter 在 `dialog[open]` 或重設確認框開著時不產生（原本會在背後產生並把焦點移到對話框外的欄位）。測試：`edid-layout.spec.js` EG17（大寫 0X 的 .hex 匯入後位元組相同；datasheet 對話框內 Ctrl+Enter 焦點不變、EDID 仍是匯入的；關掉後 Ctrl+Enter 依輸入產生）
- [x] EG18 尚無 EDID 時「複製 EDID 文字」停用；工具說明從「基本資訊」卡移到「EDID 資料」標題下。完成：`edidLen()` 同時設定「複製 EDID 文字」與「複製目前分頁」的停用狀態（啟動、匯入、修改、重設都會呼叫）；工具說明（產生 EDID 基本區塊…）從「基本資訊」卡移到結果欄「EDID 資料」標題下；英文「EDID Data」改「EDID data」。測試：`edid-layout.spec.js` EG18（啟動時兩個複製鈕停用、產生後可用、重設後再停用；說明在結果欄）
- [x] EG19 選「交錯」時說明 DTD 的垂直值以圖場（field）計、更新率是圖場率。完成：進階欄位「掃描方式」下加 `#ilHint`：選交錯（或匯入 interlaced = 1）時說明詳細時序的垂直值以一個圖場計（1080i 有效填 540）、更新率填圖場率；`updateLive` 依 `interlaced` 顯示／隱藏。位元組不變。測試：`edid-layout.spec.js` EG19（切換顯示／隱藏、中英文、匯入 4K 交錯案例時顯示）
- [x] EG20 ~~匯入的 EDID「帶入欄位」~~——**不做**（使用者 2026-12-11）
- [x] EG21（使用者 2026-12-12）顯示器名稱欄的提示「空白＝使用型號」不完整：型號也沒填時寫入的是「Display」。完成：提示改成顯示空白時實際寫入的名稱（「空白＝Display」、填了型號就是「空白＝型號」），切換語言時也更新。測試：`edid-layout.spec.js` EG21
- [x] EG22（使用者 2026-12-12）更新率多數是 60 Hz，先自動填入。完成：開啟頁面與「全部重設」後更新率為 60；因為預設保留更新率，時序填完時 Pixel Clock 自動算出。匯入 .ini 照檔案的值，匯入 .bin 不動表單。測試：`edid-layout.spec.js` EG22

### Hex/Bin 編輯比對升級（使用者 2026-12-11：照建議開始修改，從 HX0 開始；**不做 Motorola S-record**；依編號逐項，每項一個 commit）
目標：從通用 Hex 檢視器升級成「韌體與燒錄檔工作台」。工具頁原本以跳脫過的字串 `vg` 嵌在引擎（L6763–7486，兩份相同），HX0 起改由 `legacy/tools/hex.html` 提供；`vendor/tools/hex.html` 保留為 V2.10.1 原版參考，不修改。
- [x] HX0 工具頁搬到 `legacy/tools/hex.html`（補丁 `@embed`，工具 iframe 插入時換成這份），行為不變；引擎的 `vg` 先保留（避免兩份引擎行號移動），之後確認沒有作用再刪
- [x] HX1 修改後 SHA-256 跟著更新（目前只在開檔時算一次，改了位元組仍顯示原檔的值）
- [x] HX2 大檔不卡：左側欄每次移動游標都重算整檔 CRC-32／Sum8（32 MB 每按一次方向鍵約 115 ms）→ 整檔校驗只在內容改變時重算
- [x] HX3 有未匯出的修改時，按 Esc／× 關閉前提醒（App 內沒有 beforeunload 保護）
- [x] HX4 「全部還原」可以復原
- [x] HX5 Intel HEX：03 記錄匯出不再變成 05；02 與 04 記錄互相取代而不是相加；匯出可選每筆 16／32 bytes
- [x] HX6 捲動時斑馬紋不再閃（依列號而非 `nth-child`）；位址欄與欄標題 `#8193A6`（3.2:1）改為 muted-ink
- ~~HX7~~ 不做（使用者 2026-12-11：現有 CRC-32／Sum8／SHA-256 已夠用，多種 CRC 與寫回多半在韌體建置流程做；EDID 檢查碼由 HX15 處理）：~~校驗工作台：CRC-8 SAE-J1850、CRC-16/CCITT-FALSE、CRC-16/MODBUS、CRC-32、CRC-32/MPEG-2、CRC-32P4（AUTOSAR）、Sum8／Sum16、2 的補數、XOR；指定範圍、空隙 0xFF／0x00；結果「寫入位址」（LE／BE）~~
- [x] HX8 編輯：Ctrl+V 貼上（hex 文字或 ASCII）、填滿範圍（固定值／樣式／遞增）、只匯出選取範圍、複製成 C 陣列／Python bytes／Base64；復原以一次動作為單位
- ~~HX9~~ 不做（使用者 2026-12-11：HX8 之後「其他的我不要做了」）：~~資料檢視器：游標處 int8–int64（LE／BE）、float32／64、二進位；文字欄編碼 ASCII／UTF-8／Big5~~
- ~~HX10~~ 不做（使用者 2026-12-11：HX8 之後「其他的我不要做了」）：~~搜尋：萬用字元 `??`、反向搜尋、全部符合數量與標示；列出檔內字串（找版本字串）~~
- [x] HX11 比對自動對齊：插入／刪除位元組時找到重新對齊處，報告「0x100 插入 1 byte，之後相同（位移 +1）」；可切換依位址／自動對齊
- [x] HX12 比對畫面：全檔差異縮圖（捲軸旁）、ASCII 欄（使用者 2026-12-11 同意先做這兩項）
- ~~HX12b~~ 不做（使用者 2026-12-11：HX8 之後「其他的我不要做了」）：~~比對：忽略範圍（時間戳記、檢查碼欄位）、「空隙＝0xFF」視為相同（從 HX12 拆出）~~
- [x] HX13 比對：複製差異清單（Tab 分隔）；修正工具 iframe 無法使用剪貼簿（使用者 2026-12-11：只做複製清單，~~把 B 的差異套用到 A、匯出報告檔~~ 不做）
- ~~HX14~~ 不做（使用者 2026-12-11：HX8 之後「其他的我不要做了」）：~~Flash 記憶體地圖：自訂區域（Bootloader／App／Calibration／EEPROM），超出或重疊警告；合併多個燒錄檔、依範圍切割、補到指定大小~~
- ~~HX15~~ 不做（使用者 2026-12-11：HX8 之後「其他的我不要做了」）：~~結構範本：欄位以顏色標在 hex 上、側欄列出解碼值；內建 EDID／DisplayID（修正區塊檢查碼）；使用者 JSON 範本~~
- ~~HX16~~ 不做（使用者 2026-12-11：HX8 之後「其他的我不要做了」）：~~工具互通：EDID 送到 EDID Generator、Gamma／Pattern 資料在 Hex 工具開啟與送回~~
- ~~HX17~~ 不做（使用者 2026-12-11：HX8 之後「其他的我不要做了」）：~~記錄到設計：檔名、大小、CRC、SHA-256、版本字串寫進選取方塊（**等使用者**：存在方塊哪個欄位）~~

### 小工具整理（TL 系列；使用者 2026-12-11：「同步檢視所有小工具，使其未來更加好修改優化，vg 可以刪除」）
現況（2026-12-11 盤點）：七個小工具頁面的來源和修改方式都不一樣。
| 工具 | 頁面來源 | 載入方式 | 頁面修正方式 |
|---|---|---|---|
| RSI BOM Converter | 殼層內 React bundle（`fg`／`gg`，無原始碼） | 殼層 `G4.bom` | 不改（沒有原始碼） |
| EDID Generator | 引擎字串 `mg`（跳脫過，約 770 行） | 殼層 `G4.edid` | `frameSrcFix('edid-tool')`（ED1） |
| Hex/Bin Editor & Compare | `legacy/tools/hex.html`（HX0） | 殼層 `G4.hex`＝死字串 `vg`，補丁 55b 換掉 srcdoc | 直接改頁面 |
| Pattern Generator | 引擎字串 `xg`（約 2,900 行） | 殼層 `G4.pg` | `frameSrcFix('pattern-tool')`（VS15） |
| Gamma Tuner | `legacy/tools/gamma-tuner.html` | 補丁 80 自建視窗 | 直接改頁面 |
| Tool Box 四個小應用 | `legacy/tools/*.html` | 補丁 89 自建視窗 | 直接改頁面 |

目標：每個有原始碼的工具頁都是 `legacy/tools/` 裡的一般 HTML 檔，可以直接修改；由同一個補丁載入；引擎不留死字串；寫下共同的介面約定。
- [x] TL1 EDID Generator 頁面搬到 `legacy/tools/edid.html`（ED1 的修正直接寫進頁面，移除 `frameSrcFix('edid-tool')`）
- [x] TL2 Pattern Generator 頁面搬到 `legacy/tools/pattern.html`（VS15 直接寫進頁面，移除 `frameSrcFix('pattern-tool')`）
- [x] TL3 一個補丁載入全部內建工具頁（`55-tool-pages.js`：工具名稱→頁面表；三個工具的 iframe 都給剪貼簿權限 `*`），取代 55 的 frame 修正掛鉤與 55b 的頁面替換；Hex 的未匯出提醒留在 55b
- [x] TL4 刪除引擎裡的死字串 `mg`、`vg`、`xg`（約 4,400 行，兩份語系同步；殼層 `G4` 改向補丁要頁面）；`vendor/tools` 保留作 V2.10.1 原版參考
- [x] TL5 Gamma Tuner 與 Tool Box 共用一個工具視窗小工具（`79b-tool-window.js` 的 `toolWindow()`：遮罩、Esc、點背景關閉、焦點回原處、底下畫面 inert、iframe 剪貼簿權限）。查證：Tab 早已由 VS28 留在視窗內；實際差異是 Gamma 的剪貼簿權限沒有來源（複製失敗）、底下畫面沒有 inert
- [x] TL6 `legacy/tools/README.md`：工具頁約定（host 介面 lang／close／toast、語言切換、Esc、剪貼簿、怎麼新增工具與測試）

### RSI BOM Converter 重做（RB 系列；使用者 2026-12-11：照建議寫進計畫，先做 A；要支援 .xls；沒有範例檔；RSI 格式是採購習慣、不是客戶規定；規則各自調整、不要被限縮；不做 E）
現況：殼層裡的 React 19＋JSZip bundle（`vendor/rsi-bom/bundle.js` 368 KB，無原始碼）；規則只存在各自瀏覽器的 localStorage；轉換結果沒有測試。
重做成 `legacy/tools/rsi-bom.html`（一般頁面、不用 React；讀寫 .xlsx 用瀏覽器內建的 Compression／DecompressionStream，自己解析 .xls），由 `55a-tool-pages.js` 載入。先保證結果和舊版一致，再加新功能。每項一個 commit，只跑快速檢查，整批做完跑一次完整驗證。
- [x] RB0 鎖定現有行為：自製測試用 BOM（.xlsx 與 .xls；涵蓋八種料號開頭、沒有規則的開頭、沒有料號、沒有數量、標題列不在第一列、欄名變體、多個工作表、已有 RSI_BOM 可比對），用**舊版**轉換並存成標準答案（`RSI_BOM` 每一格、摘要、預設規則）；E2E 特性測試對目前版本通過。使用者之後有真實 BOM 時再補進來。完成：`tests/legacy/fixtures/rsi-bom/`（`make.py` 產生 4 個測試檔；`golden/` 7 份標準答案）、`tests/legacy/e2e/rsi-bom.spec.js`（8 項）、`tests/legacy/e2e/xlsx-read.js`（測試用 .xlsx 讀取器）。舊版其實已能讀 .xls（BIFF8／XML 2003／HTML），比對只看 `Sheet2`／`工作表2`；QUIRK：沒有快取值的公式在資料列讀成空白
- [x] RB1 新頁面：讀檔（.xlsx；.xls 含 BIFF8／CFB 解析，密碼保護與 Excel 95 以前的格式給明確訊息）、選工作表與標題列、自動對應料號／數量等欄位、各種錯誤訊息。完成：`legacy/tools/rsi-bom.html`（不用 React；同樣的 class 與舊版 CSS；zip 用瀏覽器內建 DecompressionStream）。舊版也讀 HTML 表格與 Excel 2003 XML 存成的 .xls，一併移植並加測試檔。轉換核心（預設規則、料號開頭比對、Specifications）也在這一步，因為結果表要用；畫面與舊版逐格相同（`rsi-bom-page.spec.js` 9 項，對 RB0 標準答案）。尚未接到 App（RB3 切換）
- [x] RB2 規則編輯器：規則面板（新增、刪除、搜尋、Specifications 欄位順序、分隔、vendor、以欄位當類型、跳過空欄、單位、MPN 顏色）、點類型改類型的小視窗、匯入／匯出規則 JSON（沿用現有格式）、恢復預設；舊的 localStorage 規則（`archflow-rsi-demo-v1`）自動沿用。完成：四種編輯情境（改類型小視窗、規則面板、匯入他人規則檔、舊版存的規則）用同一組步驟在舊版與新頁面各跑一次，畫面與匯出的規則完全相同（`rsi-bom-shared.js` 的 `RULE_SCENARIOS`）；面板重畫時輸入框保留焦點與游標
- [x] RB3 輸出與切換：保留原工作表並加入 `RSI_BOM`（版面與舊版相同）、與工作表比對、複製表格；RB0 的標準答案全部相符後切換到新頁面，刪除引擎裡的 bundle（`fg`／`gg`）。完成：下載的 Excel（工作表、`RSI_BOM` 每格的文字、粗體與顏色片段、框線、欄寬列高、合併儲存格、檔名）與 Sheet2 比對在 6 個測試檔都和舊版標準答案相同（zip 用 CompressionStream 自寫，openpyxl 可正常開啟）；`55a-tool-pages.js` 載入新頁面（加上 App 字型），引擎兩份刪除 `fg`／`gg` 與組頁面的函式（各 226 行）；標準答案未改。行為改變：App 裡的「複製表格」原本一律顯示瀏覽器不允許，現在可以複製（工具視窗給剪貼簿權限，另有選取＋`execCommand` 後備）
- [x] RBA 規則可管理（A）：每個人仍各自調整規則（不被限縮）。另可載入一份共用的「基準規則檔」，個人規則疊在上面，並顯示和基準的差異；規則檔有名稱、版本、修改日期與說明；每條規則可附範例料號與預期結果（規則測試），改規則時立即顯示哪些範例變了；輸出多一張「轉換資訊」工作表（來源檔名與校驗碼、規則名稱與版本、日期、未分類料號）。拆成四小項（各一個 commit）；規則檔仍是 `{app, version: 1, config}`，新資料放在 `config` 以外的頂層欄位，舊版與 V2.19.0 匯入時會忽略（舊版只讀 `config`），所以檔案可以互相交換
  - [x] RBA1 規則檔資訊：名稱、版本、說明、修改日期（改規則時自動更新）；匯出時寫進規則檔、匯入時一併帶入；有名稱時匯出檔名帶名稱與版本。完成：規則面板最上方一行顯示名稱、版本與修改日期，展開可編輯（說明最多 2,000 字）；存在 `archflow-rsi-info-v1`；規則檔多一個頂層 `meta`，舊版（`vendor/rsi-bom` 原版）仍可匯入同一個檔案（E2E 實測）；恢復預設時清空；`rsi-bom-manage.spec.js` 4 項
  - [x] RBA2 基準規則檔：載入共用的基準規則檔（存在各自瀏覽器）；再載入新版基準時，自己沒改過的規則跟著更新、改過的保留；面板標示每條規則和基準的差異（新增、已修改、基準有但你刪了），可逐條或全部改回基準；可移除基準；有基準時「恢復預設」改成恢復基準。完成：存在 `archflow-rsi-base-v1`；合併以上一份基準（沒有時用內建預設）為參考逐條比較（規則以料號開頭為鍵，其他設定逐項）；面板第二列顯示基準名稱、版本、日期與「與基準不同 N 處」，展開有說明與差異清單（新增／已改哪些欄位／已刪），規則列標「新增」「已改」；`rsi-bom-manage.spec.js` 加 4 項
  - [x] RBA3 規則測試：從結果列把料號加為範例（記下該列資料與目前的轉換結果）；改規則時面板上方立即顯示哪些範例的結果變了（預期 → 現在），可接受新結果或移除；範例隨規則檔匯出、匯入，基準檔的範例也會帶入。完成：範例存在 `archflow-rsi-info-v1` 的 `samples`（最多 200 個，記料號、整列資料、料號欄位、預期的類型／Specifications／vendor 與來源檔名），不必開著 BOM 也能檢查；面板搜尋列下方固定一行規則測試結果，「轉換規則」按鈕上顯示結果改變的數量；匯入沒有範例的舊規則檔時保留自己的範例（正好看出新規則改了什麼）；`rsi-bom-manage.spec.js` 加 2 項
  - [x] RBA4 「轉換資訊」工作表：下載的 Excel 在 `RSI_BOM` 後多一張，記錄來源檔名與 SHA-256、工作表與標題列、轉換時間、規則名稱／版本／修改日期、基準規則與差異數、規則測試結果、未分類（沒有符合規則）的料號清單。完成：上半是項目與內容兩欄（來源檔案、SHA-256（.xls 也是原檔）、工作表、標題列、料號欄位、轉換時間、專案名稱、轉換列數、規則、規則說明、基準規則與差異數、規則測試），下半是未分類料號表（料號、類型、Specifications、數量、來源列）；英文介面工作表名為 Conversion Info；再轉換一次下載的檔案時兩張都取代；`RSI_BOM` 不變（和舊版標準答案比對時排除這張）；`rsi-bom-manage.spec.js` 加 2 項
- [x] RBB BOM 檢查（B）：數量與零件位置數不符、同料號不同規格、單位寫法不一（可統一）、缺少必要欄位；逐列列出，點選跳到該列
- [x] RBD 輸出格式範本（D）：RSI 版面（起始欄、標題列、欄位與欄寬）寫成範本檔，可新增其他格式。完成：來源設定列多「輸出格式」選單與「管理格式」視窗；內建 RSI 格式不能改，其他格式由複製或匯入格式檔（`{app, kind: 'output-format', version: 1, format}`）建立，存在 `archflow-rsi-formats-v1`（最多 30 個）；可設名稱、工作表、起始欄、標題列、是否寫轉換資訊（與起始列）、數量寫成數字、沒有料號的列另成一段、加總列，欄位可選轉換結果或 BOM 的任一欄（原樣輸出）、標題、欄寬、粗體、順序；下載、複製表格與轉換資訊（多一列「輸出格式」）都依選擇的格式；工作表名稱不合法、與來源工作表同名或列重疊時列出原因且不下載；RSI 的輸出與標準答案相同；`rsi-bom-format.spec.js` 5 項、`rsi-bom.spec.js` 加 1 項（App 裡 Esc 先關視窗）
- [x] RBC BOM 版本比對（C）：兩版 BOM 的新增、移除、數量或規格變更，可複製成變更清單。完成：結果多「版本比對」分頁；開著的 BOM 是新版，另選一個檔案當舊版（.xlsx／.xls，工作表、標題列、料號欄位自動偵測且可改），兩版都用目前規則轉換後依料號比較（數量加總、零件位置展開比較；沒有料號的列以類型＋Specifications 配對）；列出新增、移除、數量、規格、位置變更，可對調新舊、點列跳到結果；「複製變更清單」（文字＋表格）；轉換資訊多一列「版本比對」（有比對時）；`rsi-bom-compare.spec.js` 4 項，測試資料 `checks-old.xls`
- ~~E 與架構圖連動~~ 不做（使用者 2026-12-11）

### 使用者回報（2026-12-11）
- [x] LS1 切換語言時會先跳出舊版（V1）起始畫面與半成品的編輯畫面，約 1 秒後才變成新介面（V2.18.3 起就有，非 TL 造成）：`index.html` 切換語言時沒有像第一次載入那樣先隱藏 App 的 iframe

### 審核待修（impeccable audit 2026-11-30；AU10 以外已完成）
- [x] AU1 P1 兩處說明文字對比不足：`.empty-canvas` 副標題 `#a2b0c1`（2.2:1，空白設計第一眼）、匯出視窗 `.export-note` `#8293a9` 11 px（2.7:1）→ 改 `#607386`
- [x] AU2 P1 屬性面板輸入框焦點看不清：`#inspector input:focus` 等 `outline:none`，只剩 `#EAF0F6` 3 px 陰影（約 1.1:1，WCAG 2.4.11）→ 框線 `#2B5C8A` 或 2 px 外框
- [x] AU3 P1 方塊多時很慢：124 個方塊 `render()` 1,007 ms；103 個方塊 `commit` 151 ms、復原 696 ms → 減少 render 層重掃（共用核心，需完整驗證）
- [x] AU4 P1 畫布只能用滑鼠：方塊 `tabIndex=-1`、無 role；線路無法用鍵盤選 → 左側清單加入線路、選取後方向鍵移動、Delete 刪除、live region 唸出
- [x] AU5 P2 SVG 匯出沒有內嵌字型（只寫字型名稱），沒有思源黑體的電腦字寬會變 → 內嵌用到的字（woff2）或「文字轉外框」選項；PNG 不受影響
- [x] AU6 P2 預留文字太淡：起始畫面「新專案」2.3:1、搜尋框「搜尋任務或元件」4.0:1
- [x] AU7 P2 接腳標籤 IN／I/O／PWR（`.af15-tag`）10 px，低於偵測器 11 px 下限（見「待使用者決定」）
- [x] AU8 P2 窄於約 768 px 時「儲存／開啟」被擠出畫面、屬性面板寬 0；沒有最小寬度提示
- [x] AU9 P2 `index.html` 13.8 MB、本機載入約 4.1 s → 字型只留用到的字、woff2、兩語系共用一份（仍是單一離線檔）
- ~~AU10~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：P2 顏色未集中：約 1,150 種不同色值、37 個 `--af` 變數、1,745 個 `!important` → 依 DESIGN.md 逐步換成變數
- [x] AU11 P2 三個對話框沒有名稱：`designManagerDialog`、`ggCheckDialog`、`scheduleSnapDialog`（補 `aria-labelledby`）
- [x] AU12 P2 點擊範圍小於 24 px：選取列配色點 18×18、「個別設定」52×17、「還原預設」60×23
- [x] AU13 P2 起始畫面小工具卡片蓋住示意圖下方說明（1440×900）
- [x] AU14 P3 `.gg-help` 11 px；Gamma Tuner 預留文字 2.1:1、空狀態卡片套卡片；匯出 SVG 沒有 `<title>`
- 不改（審核結論）：方塊上緣類別色條、左側清單選中的側邊色條雖被偵測器標為 AI 樣式，但有實際功能，保留。


依 7.1 的順序，區域框提前到 P1 之後；每項一個 commit。

- [x] O8 `npm run v2:check`（locale 檢查、pack、test:legacy、test:legacy:e2e）
- [x] O6 殼層依賴的 42 個隱藏元素 id 測試
- [x] O1 `tools/check-locales.mjs`（中英結構比對，容許 audit §3 的 7 處）
- [x] O3 「不再新增包覆層」規則寫進 `CLAUDE.md`
- [x] B2 + D9 版本號單一常數，顯示 `V2.11-dev`（第 10 節）
- [x] B1 存開檔遺失文字框 align／background、時程文字框與 theme
- [x] B3 8 MB 專屬錯誤訊息
- [x] O5 `batch(fn)` 取代暫換 `commit`（F3 需要）
- [x] F1 區域框移動被拒時顯示原因、不再誤報「已移動」
- [x] F4 畫完框清除提示
- [x] F3 新增區域框一個復原步驟
- [x] F2 區域框屬性面板、專案內容分組、快捷列樣式
- [x] F5 框線不切過方塊；選取後新增框直接框住選取
- [x] F6 區域框鍵盤操作
- [x] F7 整理預覽與區域框（使用者決定：依框內方塊重新貼合）
- [x] F8 匯出用資料計算框名稱標籤
- [x] F9a 選取／拖曳區域框時標示框內方塊
- [x] F9b 移動會被拒時標出會撞到的方塊
- [x] F9c 角落縮放不切過方塊
- [x] F9d 屬性面板列出框內方塊
- [x] D4–D8 刪除舊檔轉換（使用者決定刪除；記入變更紀錄）
- [x] D10–D12 刪除自動整理 RC 死入口（保留計算函式）
- [x] D13–D23 刪除被後層蓋掉的實作（一個函式一個 commit）
- [x] M0 功能／電源分支盤點（6.4 表）
- [x] M1 功能與電源的存檔、匯出 golden 快照
- [x] M2 `designMode()` 單一判斷（快照不變）
- [x] M3 拿掉 V1 工作區（D3）（快照不變）
- [x] B4 時程「含頭尾」規則（複查：不是缺陷，見 B4 列）
- [x] B5 零件數值單位
- [x] B6 時程分組標題
- [x] B7 失效手動路徑一律改回自動繞線
- [x] B8 繞線用存檔尺寸（複查：不照原方向修，見 B8 列）
- [x] B9 載入失敗訊息中英一致
- [x] B10 方塊標題長度上限
- [x] B11 新增方塊避開既有內容
- [x] M4 電源接腳模型遷移（`ioConfig` → 接腳陣列，D26）
- [x] L1 元件庫單一登錄表
- [x] L2 模塊（多方塊範本）進登錄表
- [x] L3 登錄表檢查測試
- [x] L4 `docs/parts-library.md` 新增零件說明
- [x] M5 + L5 零件庫／電壓標註兩種設計互通
- [x] M6 「切換檢視」功能方塊 ⇄ 電源架構
- [x] M7 合併收尾（說明、狀態列、匯出檔名、程式地圖）
- [x] O2 攤平覆寫鏈：projectData → exportSvgDocument → drawEdges → validateDiagram → render → inspector
- [x] O4 屬性面板延遲改寫（microtask／timer 的 `enhance()`）改成同步產生（B12）——以 O4a＋O4b 完成：面板在第一次繪製前就完整，O4c 複查不做
  - [x] O4a timer（0–500 ms）改成畫面繪製前的 `afInspectorSettle`（不再閃動）
  - [x] O4b microtask 各層（L2254、L2273、L2288、L3047、L3125、L3244、L3509）改登記到 `afInspectorSettle`（at −4…−1 = 原 microtask 深度 1…4）
  - [x] O4c 複查不做：把 `afRunSettle()` 改在 `inspector()` 結尾同步執行，112 種選取中有 28 種在第一個畫面後仍會變（有些步驟要等 `inspector()` 返回後的 MutationObserver、`select()` 的後續重繪先跑完），反而退步；維持 requestAnimationFrame（仍在繪製前）。只有在同一段程式裡 `select()` 後立刻讀面板的程式碼看得到差別，使用者看不到。
- [x] D1、D2、D24、D25、D27 其他死碼
- [x] P3（B12–B18）與第 3 節選做項目
- [x] N1 左側專案內容只列方塊、元件收成一行、分支接點只在有時顯示（使用者要求 2026-11-29）
- [x] N2 複製、剪下、貼上（Ctrl／Cmd＋C／X／V；方塊、元件、文字框、區域框；使用者要求 2026-11-29）
- [x] N2b 工具列復原旁的剪下、複製、貼上按鈕（使用者要求 2026-11-29）

### UI／UX 改善（使用者 2026-11-29 選定；殼層的浮動快捷列、右鍵選單與快捷鍵清單先不做）
- [x] N3 自動暫存與復原：修改後暫存到瀏覽器，起始畫面可恢復上次未儲存的專案
- [x] N4 複查不改：內容本來就置中，字小是畫布寬度不足（見 CHANGELOG-V2.md），改善方向待使用者決定
- [x] N5 匯出對話框：匯出按鈕固定在底部、可讀性說明精簡
- [x] N6 線路面板「顏色」標籤與色票對齊
- [x] N7 左側清單較緊湊（每項約 32 px、加類型標記；時程任務日期一行）
- [x] N8 未選取時右側顯示圖面摘要（紅線、未命名、重疊文字框，可點選定位）
- [x] N9 多選：Shift／Ctrl 點選、拖曳框選；一起移動、刪除、複製
  - [x] N9a 選取（Shift／Ctrl 點選、Shift 拖曳框選）、外框標示、面板、一起刪除與複製貼上
  - [x] N9b 一起拖曳移動、方向鍵微調
- [x] N10 對齊與平均分配（需 N9）

### 殼層補丁（使用者 2026-11-29：處理殼層問題，補丁要有專業的管理方式）
- [x] P0 補丁管理：`legacy/patches/*.js` 單一來源＋`tools/patches.mjs` 產生兩份 HTML 的區塊與 `docs/patches.md`；殼層補丁必列 `@anchor`，E2E `patch-anchors` 檢查
- [x] S1 多選時殼層標題顯示「已選取 N 個方塊」
- [x] S2 浮動快捷列不遮住其他方塊與線路名稱
- [x] S3 右鍵選單加入剪下、複製、貼上（方塊、文字框、多選、畫布）
- [x] S4 快速鍵清單補上複製貼上、多選、方向鍵

### 起始畫面與範本（使用者決定 2026-11-29：A、B 先做；不考慮先前存檔格式）
- [x] A 起始畫面合併為「架構圖設計」卡片，預覽動畫交替呈現功能／電源兩種檢視（S5）
- [x] B 範本重做：入門架構圖、01 車用電源架構（電池 → HV Buck／HV LDO→MCU；HV Buck → Buck-Boost（LED 驅動）、PMIC（AVDD／AVEE／VGH／VGL））、02 車用顯示控制系統；電源範本以電源檢視開啟；說明文字依所選範本、不重複
- [x] B2 依回饋修正：其他範本簡化（01 入門電源樹）、02 車用顯示器架構（電源與訊號並行、面板 VDD／LVDS 來源修正）、起始預覽改用簡單例子並呈現電源與訊號並行

### 架構圖設計走查改善（使用者 2026-11-29 同意全部逐項實作）
- [x] AD1 線路類型「電源／訊號／匯流排」成為正式屬性：連到電源或接地接腳自動為電源線；快捷列與面板可切換；依類型配色與粗細；畫布圖例
- [x] AD2 兩種檢視確實不同：功能檢視強調訊號線、隱藏數值；電源檢視強調電源線、顯示數值；另一種線淡化保留；匯出依目前檢視
- [x] AD3 用語統一：設計＝「架構圖」，檢視＝「功能檢視／電源檢視」（設計預設名、面板切換鈕、左側標題、狀態列、空白提示）
- [x] AD4 新方塊預設「方塊 1、方塊 2…」，新增後直接進入名稱輸入
- [x] AD5 元件庫新增「常用方塊」：Buck、LDO、Buck-Boost、PMIC、MCU、SoC、解串器、感測器（接腳類型預設正確）
- [x] AD6 開啟範本時以可讀縮放（≥ 75%）顯示主要內容
- [x] AD7 電源檢視時「電源設定」移到面板最上方並展開
- [x] AD8 匯出圖片可加線路圖例

### 使用者決定（2026-11-29）
- [x] AD9 「新增設計」的類型合併成一種「架構圖」（檢視在設計內切換）
- [x] AD10 編輯中套用範本時不自動切換到範本的檢視（維持目前檢視）
- [x] N4 不處理（使用者決定）

### 元件庫與方塊（使用者 2026-11-29 決定）
- [x] E1 方塊最小尺寸降到 2 格（任何拖曳角落都是自由尺寸，接腳仍保留所需空間）＋「文字方向：橫／直」
- [x] E2 元件庫移除「感測器」與「板對板」；常用方塊新增 TCON、Source IC／DDI、Gate IC、TDDI
- [x] E3 電池符號（被動元件；+／− 兩腳，常用值 3.7V、12V、24V、48V，連線為電源線）
- [x] E4 NMOS、PMOS 三腳符號（G 左、D 上、S 下，可旋轉）
- [x] E5 背對背 MOS（常用方塊）：使用者取消，不加入
- [x] E6 LCD 模組照使用者草圖重做：圓角實線面板外框＋中央直書面板名稱＋左側 2 顆直式 TDDI／DDI 串接
- [x] B19 功能檢視匯出出現巨大淺色矩形（AD2 造成，使用者回報）
- [x] X2 時程規劃的文字框屬性問題（使用者回報）
- [x] X3 所有設計的文字框設定一致，採用架構圖的面板（使用者要求）
- [x] W1 線路類型（電源、訊號、匯流排）顏色統一設定（使用者要求）
- [x] W2 新增「多條線」線路符號（LVDS、Sync 這類，使用者要求）
- [x] X1 文字框「對齊」「底色」在非時程設計沒有作用（使用者回報）
- [x] T2 Gamma Tuner 綁點 VLC 輸出（點數可調，預設 20；等間距或自訂灰階）
- [x] T1 Gamma Tuner 併入小工具（第五個內建工具：VLC 調整、曲線比較、灰階追蹤 CIE 1931／NTSC）
- [x] E7 常用方塊移除 TCON、TDDI、Source IC／DDI、Gate IC，被動元件移除電解電容（登錄表標 `hidden`，舊檔照常顯示）；元件庫面板加捲軸
- ~~R1~~ 刪除（使用者 2026-12-07：R1–R3 用不到，程式已移除）：方塊縮小時字跟著縮小，放大卻沒有跟著放大（使用者回報）
- [x] G1 調整格線後連接器（元件庫 FPC／板對板／線束、LCD 模組的 CN1）接點、編號與連線錯位（使用者回報）
- [x] 發佈 V2.11.0（2026-11-29，使用者同意發佈）

### 架構圖介面評審（2026-11-30，使用者要求依全部建議逐項修正；建議順序 U1→U3→U2→U4→U9，其餘依編號）
評審報告的現象、原因與建議見 commit 訊息與 CHANGELOG；每項一個 commit。
- [x] U1 「格線與對齊」打開舊版功能列，對齊功能分散三處（高；可直接改引擎）
- [x] U2 首次提示卡長時間蓋住畫布左下（高；只能在殼層之後補丁）
- [x] U3 接腳有兩套不同的編輯介面（高；可直接改引擎）
- [x] U4 浮動元件互相遮擋（縮放、選取列、右鍵選單）（中；引擎＋殼層補丁）
- [x] U5 新增方塊會疊在文字框上（中；可直接改引擎）
- [x] U6 選取列的方塊配色點難以分辨（中；只能在殼層之後補丁）
- [x] U7 方塊屬性面板太長、重複（中；可直接改引擎）
- [x] U8 匯出視窗選項被固定按鈕擋住（中；可直接改引擎）
- [x] U9 字級與灰色太多種，說明文字對比不足（中；可直接改引擎）
- [x] U10 狀態列訊息過期（中；可直接改（補丁檔））
- [x] U11 屬性面板頂端與線路名稱下方有空白（低；可直接改引擎）
- [x] U12 中鍵不能平移；平移提示對比低（低；可直接改引擎）
- [x] U13 線路顏色色票換行；區域框面板圖示不一致（低；引擎＋殼層補丁）
- [x] U14 窄螢幕「適合畫面」沒有扣掉屬性面板（低；可直接改引擎）

### 使用者回報（2026-11-30，修正後直接發 V2.13.1，只驗元件庫）
- [x] V1 元件庫的連接器不能旋轉（R、選取列「旋轉」與面板都沒有作用）

### 文字框輸入與屬性（使用者 2026-12-02 回報使用上有問題；實測架構圖與專案時程，排在 LCD 模組之前，依序 TX2→TX3→TX4→TX5→TX1→TX6→TX7）
上電時序與流程圖沒有文字框（流程圖只有「註解」圖形），不在範圍內。
- [x] TX2 專案時程雙擊文字框無法進入編輯（L610 攔下時程的所有雙擊）
- [x] TX3 編輯中點別的文字框或畫布空白處，輸入不會結束（游標留在原框，字打進未選取的框；L499 `preventDefault`）
- [x] TX4 空的文字框留在圖上（放置後直接 Esc／點開；結束編輯時刪除空框）
- [x] TX5 結尾按 Enter 存成兩個換行並逐次累積（存入時去掉結尾換行）
- [x] TX1 專案時程匯出沒有文字框，圖片範圍也不含文字框（`afScheduleSvg` L754、`graphBounds` L689；匯出管線，需完整驗證）
- [x] TX6 文字框建立後狀態列仍顯示「點擊畫布空白處輸入文字」
- [x] TX7 選取文字框後方向鍵移動（同方塊；Shift 加大步距）

### LCD 模組（使用者 2026-11-30 定案，規格 `docs/lcd-module.md`，參考圖 `docs/lcd-module-spec.png`；完成後發 V2.14.0；**實作順序：LM8a–g → LM5 → LM6 → 發佈**）
已完成：
- [x] LM1 元件本體：登錄表「常用方塊」項目；面板外框、有效區與對角尺寸、可編輯名稱與副標題、尺寸、直式／橫式、R 旋轉；存檔 `afLcd`
- [x] LM1b LCD 模組等比例縮放：右下角把手、面板「比例（%）」50–300%，存檔 `afLcd.scale`（使用者要求 2026-12-02）
- [x] LM2 驅動 IC 1–3 顆（位置、名稱）＋每顆 IC 的 FPC 與連接器（預設腳位 VDD／AVDD／AVEE／VGH／VGL／LVDS 匯流排，無 GND；只顯示已接線；連接器錯開不重疊）
- [x] LM2b FPC 與連接器以腳位列置中對準 IC，放不下時平均分攤偏移（使用者回報 2026-12-02）
- [x] LM3 合併 FPC、LVDS 2 Port（LVDS Odd／Even）、Cascade SYNC
- [x] LM4 背光：直下式（LED Driver 模組內、顆數文字、BLU 連接器 VIN／EN／PWM）與側入式（外部 Driver、LED+／LED− 匯流排）；疊層錯位呈現；燈板評估計算；BLU 連接器腳位可新增、改名、設類型
- [x] LM7a 屬性面板分類：面板／驅動 IC／FPC 與連接器／背光（可收折）
- [x] LM7b FPC 顏色與走線數可調（IC 與背光 FPC）— LM9 取消 FPC 後移除
- [x] LM7c IC 連接器腳位可設類型（電源／接地／訊號／匯流排），與 BLU 腳位相同
#### 下一批（依序）：LM8 背光與清單修正（使用者 2026-12-02 備註；LM8 先做再做 LM5，因為 LM8c／d 會改變評估與摘要的內容）
- [x] LM8a 背光可為兩片（少見；預設一片）：每片各自的 BLU 外框標示、背光 FPC 與連接器（CN·BLU1／BLU2）、各自的評估
- [x] LM8b BLU 連接器輸出方向可切換左／右（目前固定在 IC 邊的相鄰邊，例如 IC 在左時固定在下方）
- [x] LM8c 直下式預設「一串一顆」（串 = 1），並數即燈區／LED 數；側入式維持多顆串聯
- [x] LM8d LED Driver 記錄通道數（每顆 Driver 的 channel 數），面板欄位、評估（總通道數是否足夠並聯路數只提示、不阻擋）與摘要
- [x] LM8e 腳位類型清單精簡（使用者選方案一）：腳位多時清單太長 → 例如只列出與名稱預設不同的腳位、可收折，或在名稱後加類型標記（如 `PWM:訊號`），IC 與 BLU 連接器共用
- [x] LM8f 取消「只顯示已接線的腳位」（面板勾選、`afLcd.only`、「+N」列；舊檔的 only 忽略）
- [x] LM8g BLU 標示名稱可編輯（目前依型式自動顯示「BLU・直下式／側入式」；改過後保留，可還原為自動）
- [x] LM9 取消 FPC（方案 A）：連接器離玻璃邊留空、背光為一個模塊；移除 FPC 顏色與走線數（使用者 2026-12-02 確認外觀方向）
- [x] LM9b 連接器與背光模塊可拖曳改變位置（沿玻璃邊移動；預設對齊 IC，可「還原對齊」；存檔記錄位置；接線跟著走、不重疊）
- [x] LM9d 連接器名稱可編輯（CN1、CN2、CN3・BLU 的「CN#」部分，例如改成 TDDI1_CN 以對應 IC；預設依序編號）
- [x] LM9c 測試與完整驗證收尾（拖曳、存檔重開、旋轉後位置、匯出）
#### 之後
- [x] LM5 展開說明卡（串並圖例＋文字，不逐顆／逐區畫）與連接器旁摘要；匯出一致；中英文
- [x] LM6 GOA（使用者選 A，2026-12-02）：在與 IC 邊垂直的兩側玻璃邊畫淡紫色斜線帶並標「GOA」，可選雙側／單側；只是示意，不畫訊號束、不能接線
- [x] LM10 選取 LCD 模組時面板標題類型顯示「LCD 模組」
- [x] LM11 文件：`docs/lcd-module.md`（無 FPC、背光模塊、兩片背光、通道數、拖曳、連接器名稱、GOA）與 `docs/parts-library.md` 擴充點
#### LCD 模組優化（使用者 2026-12-02，impeccable 評估後）
- [x] LM12a 背光模塊顯示項目可勾選（LED DRV 標籤、型式、LED Driver、串並、電氣；直下式／側入式各有預設）
- [x] LM12b 兩片背光左右並排（BLU 外框分左右兩半）；背光模塊可拖到玻璃的任一非 IC 邊（自由移動，不只沿邊）
- [x] LM12c 屬性面板改版：只展開「面板」、各類別「進階」收起、欄位一律標籤在左、評估移到背光最上方、去掉重複文字、改用設計系統顏色
- [x] LM12d 移除燈條標註（燈條數、燈條位置、摘要與說明卡的燈條；使用者驗證回報）
- [x] 發佈 V2.14.0（2026-12-02，使用者驗收後同意；完整驗證通過）
#### LCD 模組連接器隨比例放大（使用者 2026-12-02 回報；待使用者確認兩點後開始）
實測 V2.15.0：比例 100%→200% 時面板名稱 14.5→28.5 px，但 CN 名稱 10 px、腳位名 10 px、編號 9 px、腳距 20 px 都不變（`91-lcd-drivers.js` `driversGeom`／`driversDraw` L134–139、`93-lcd-backlight.js` L126–142 寫死；規格 `docs/lcd-module.md` §1「腳距不隨比例縮放」）。IC 名稱上限 11 px。
使用者決定（2026-12-02）：「不顯示」＝收起**整個**連接器，IC（TDDI／DDI）連接器與背光（BLU）連接器都要有這個選項。比例 < 100% 是否維持原大小：尚未回覆，預設維持。
- [x] LM13a 連接器隨比例放大：腳距＝依比例放大後取格線倍數（200% → 40 px），連接器寬度、引線、CN 名稱、腳位名稱與編號字級乘比例；< 100% 維持原大小；IC 名稱放寬上限；背光 CN・BLU 同規則；接線跟著接點
- [x] LM13b 可選擇不顯示連接器：「FPC 與連接器」加「顯示連接器」開關（預設開）；關閉時不畫連接器本體、編號、腳名、CN 名稱，接點移到 IC 邊，模組外框縮回；接線保留；存檔記錄，舊檔視為顯示；背光連接器各自一個開關
- [x] LM13c 文件（`docs/lcd-module.md` §1、§3）與測試（100%／200%、格線 20：腳位在格線上、字級隨比例；關閉後接線保留、存開檔、匯出一致）；完整驗證
- [x] LM13d 收起的連接器沒有對外接點（使用者 2026-12-02 追加）：IC 連接器與背光模塊收起時不產生接點，線一起刪除（提示、可復原），腳位清單保留
- [x] CN1 元件庫連接器（FPC／線束）可調整大小（使用者 2026-12-02 追加）：面板「大小」100–300%

### 投影片框與方塊設計（使用者 2026-12-03：「優化整體設計，而非單一範例」；先評估與計畫，尚未實作）
**使用者決定**：接腳名稱預設在方塊外（可不顯示）；投影片框不隨內容移動，匯出只取框內範圍；編輯時的視角以投影片框為主，而不是整張畫布。

**評估（2026-12-03 實測，16:9 實際大小，先「緊湊化」再「縮小方塊間距」）**
| 範例 | 接腳名稱 方塊內 → 方塊外 | 方塊總寬 | 圖面 | 投影片縮放 | 最小字 |
|---|---|---|---|---|---|
| 入門 | | 700 → 520（−26%） | 700×446 → 530×426 | 100% → 100% | 13 pt |
| 01 電源樹 | | 980 → 760（−22%） | 970×516 → 810×516 | 89% → 88% | 9.8 → 9.7 pt（「電壓」） |
| 02 車用 | | 2030 → 1620（−20%） | 1370×756 → 1240×766 | 64% → 63% | 7.0 → 6.9 pt（「電壓」） |
「不顯示」與「方塊外」結果幾乎相同。結論：
1. 接腳名稱移到方塊外，方塊窄 20–26%，但名稱改佔方塊之間的空間，而且目前卡住的是**高度**，所以縮放幾乎不變。BD1 仍要做（方塊外觀與一致性），但不能只靠它。
2. 最小字一直是數值帶的「電壓／電流」標籤（11 px）→ BD2 數值精簡效益最大（所有電源圖的最小字 11 → 13 px）。
3. 高度：方塊上下留白固定、接腳平均拉開（LCD 面板 520 px）、數值帶一列 → BD3 方塊高度規則。
4. 投影片框目前每次以內容中心重新置中，移動方塊時框跟著跑；匯出把整張圖縮進頁面（SF4），框外的內容也會出現 → SF10、SF11。

**現況程式（計畫依據）**：`model.afPinLabels` 'inside'｜'outside'（全圖，新圖與範本預設 'inside'：L3144、L3145、L3367）；每個接點 `afLabelPos` inside／outside／hidden 與 `showLabel`（L10473 `effPos`、`applyPinModes`）。投影片框 `85-slide-frame.js`（`slideRect` 以匯出 viewBox 置中）；匯出 `pageExportDocument` L441（SF4 的 `afSlide.pageScale`）；匯出圖例 `74-export-legend.js` 依 viewBox 角落擺放；適合畫面 `fit()` L336（SF1 已包含框）。

**計畫（依序；每項一個 commit；標 ★ 的改到共用核心，推送前跑完整驗證；黃金檔變動先經使用者同意）**
- [x] SF10 投影片框固定位置：第一次開啟時放在內容中央並存 `afSlide.x／y`（圖面座標，取整格）；之後不隨內容移動；拖曳框的標籤移動框（一個復原步驟，吸附格線）；面板「框置中到內容」；舊檔（V2.15 存的框沒有位置）開啟時置中一次。
- [x] SF11 ★ 匯出只取框內：選「投影片框」頁面時，匯出範圍＝框（1 px＝1 pt，不再縮放）；框外的方塊、線、文字不出現；框標籤與匯出視窗顯示「框外有 N 個方塊／M 條線被裁切」；圖例與標題放在框內（圖例改以框的角落定位）。風險：匯出管線與圖例位置 → 黃金檔與 export 測試會變（有意的改變）。
- [x] SF12 視角以投影片框為主：框開啟時「適合畫面」（F）適合框而非整張圖；框外畫布加淡色遮罩（仍可編輯，提示「不會匯出」）；開檔、切換設計、開啟框時視角對準框；框關閉時維持現行行為。
- [x] BD1 接腳名稱預設方塊外：新圖與範本預設 'outside'；「圖面設定 → 接點名稱」改為三選（方塊內／方塊外／不顯示），「不顯示」時選取方塊或滑過接點才顯示名稱、匯出不畫；舊檔維持存檔中的設定。黃金檔（範本）會變。
- [x] BD2 ★ 數值精簡：數值帶改為「3.3 V · 2.5 A · 90 %」一行，不顯示「電壓／電流／效率」字樣（滑過或屬性面板才有完整標籤），數值字級＝接腳字級（13 px，等寬數字）；可在「版面與字體」切回完整標籤。最小字 11 → 13 px。
- [x] BD3 ★ 方塊高度規則：接腳由上而下以固定間距（20 px，格線 > 10 時兩格）排列，方塊高度＝max(名稱＋副標題＋數值所需, 接腳列數 × 間距)＋上下各一格；不再平均拉開（LCD 面板類方塊高度約 −30～40%）。舊檔的接點位置保留，屬性面板「依內容重排接腳」套用。
- [x] BD4 方塊細節：縮放三角只在選取時顯示；數值帶與方塊底色區隔加深；名稱 20／副標題 13 灰／接腳 13／數值 13 的字級表寫進 DESIGN.md。
- 每項完成後用 SF3 的量測重跑上表，記錄縮放與最小字的變化；全部完成後再評估是否需要 SF2（多頁）與 L1（依投影片比例自動編排）。
- **預估**（BD1–BD3 後，估計值）：01 電源樹約 95–100%、最小字 12–13 pt；02 車用約 75–80%、最小字約 10 pt（10 個方塊、5 欄仍需拆頁才能 ≥ 12 pt）。

### 範例（使用者 2026-12-03：優化所有範例，車用是重點；驗證後發新版）
- [x] EX1 三個架構圖範例重新排版（中英文 1:1 放進 16:9 投影片框，最小字 13 pt）；連帶 BD5 新排版方塊標題區緊湊、單側多腳最小高度依接點名稱位置、SF13 框以圖面本身判斷放得下、U14 計入文字框
- [x] 發佈 V2.16.0（2026-12-03，使用者要求驗證後發版）

### Gamma Tuner VLC 順序（使用者 2026-12-03 確認：只有 VLC 反轉、亮度不用；輸出跟著輸入；偵測後自動切換；說明不要加長）
- [x] GT1 VLC 輸入順序 0→255／255→0（亮度固定 0→255），雙欄各自灰階編號
- [x] GT2 偵測反著貼：自動切換為 255→0 並在狀態列說明（使用者改為自動切換）
- [x] GT3 輸出順序跟著 VLC 輸入順序；單欄提示寫對第一格
- [x] GT4 測試（E2E gamma-vlc-order）
- [x] GT5 VLC 顯示 6 位小數、量測表 10 列、刪除說明（使用者 2026-12-03）

### 程式審查修正（使用者 2026-12-03：修正 code review 的 7 項發現；依編號逐項）
- [x] CR1 `slideFix` 改用 `batch()`：復原紀錄滿 80 步時仍是一個步驟、正確回報
- [x] CR2 Gamma Tuner VLC 順序雙向自動偵測（只在 VLC 內容改變時；手動選擇不被覆蓋）
- [x] CR3 `slideFix` 沒有任何文字時（最小字為 null）不出錯、不放大文字
- [x] CR4 投影片框第一次放置的位置寫進目前的復原紀錄頂端（自動儲存與復原都看得到）
- [x] CR5 投影片框重算快取：圖面內容沒變就不重新匯出（100 方塊約 224 ms／次）
- [x] CR6 緊湊排列時文字框依文字本身的位置移動（置中文字不再跑到方塊另一側）
- [x] CR7 `pinsRelayout` 刪除無作用的比較

### 程式審查修正（使用者 2026-12-07：修正 code review 第 1–3 項，之後第 4–7 項；依編號逐項）
- [x] CR8 數值欄的逗號是千分位，不當小數點（`1,500mA` 之前存成 1.5 mA）；其他逗號拒絕並提示
- [x] CR9 貼上／複製的方塊名稱：名稱本身結尾的數字不當序號換掉（`USB 3` 之前變 `USB 2`）
- [x] CR10 拖曳方塊被系統中斷（pointercancel／失去指標捕捉）時還原：Alt＋拖曳的複本不留在原位、不再跟著滑鼠
- [x] CR11 數值欄不收 M（百萬）：`2MA` 之前存成 2,000,000 A；拒絕並提示毫用小寫 m
- [x] CR12 數值欄接受希臘字母 μ（U+03BC）當微（之前只收 µ U+00B5）
- [x] CR13 Tool Box 開著時，底下的畫面不能用 Tab 進入（之前 aria-modal 但焦點可跑出對話框）
- [x] CR14 FB2「改匯出整張圖」用和投影片同尺寸的頁面，沒有時用原始圖面大小，按鈕寫出尺寸（之前固定選第一個選項）

### 使用者回報（2026-12-07：瀏覽器放大後，從起始畫面「開啟 JSON 專案」開檔，字被縮得很小）
- [ ] ~~ZM1 開啟 JSON 專案比照範本以可讀縮放開啟（至少 75%）~~（使用者 2026-12-07：不更新黃金檔，退回；開檔仍是整張圖塞進畫布）

### 獨立時間點：關鍵日期與事件時程（使用者 2026-12-10：「時程表有時候不是連續，而是獨立時間點組成」；提案 `docs/demo/schedule-key-dates.html`，可直接用瀏覽器開）
現況：沒有前置任務的任務各成一條工作流（排版 L685 每個根另開一列），N 個獨立日期＝N 列。使用者決定：預設類別「客戶、法規、出貨、內部審查、展覽」（可自訂）；任務越過 Gate **只提醒**（不阻擋拖曳）；延期**保留原日期**（空心 ◆＋箭頭）；**重複事件先不做**。資料放設計的 `keyDates`／`keyDateCats`，不進 `nodes`，舊檔與排版、黃金檔不受影響。順序：KD1→KD3（第一階段），KD4（第二階段），KD5（第三階段）。
- [x] KD1 關鍵日期資料與圖層：`keyDates`（id、title、date、cat、status、was、scope）與 `keyDateCats` 存檔／開檔／複製設計保留；時間軸與甘特畫貫穿的虛線（銅色標記，標籤在頂端錯開、不佔列）；甘特最上方一列「關鍵日期」；匯出帶標記與類別圖例。**實作**：新補丁 `59f-schedule-key-dates.js`（@patch KD1）：資料在 `model.keyDates`／`keyDateCats`（隨設計存檔、復原、複製；開檔由 `afValidatePost` 嚴格清理，日期用 `scheduleDay`）；時間軸位置依任務開始日與軸上點內插、兩端外推；標籤最多兩列錯開；`#edges` 重畫時由觀察器補回。甘特（57）：關鍵日期併入刻度範圍與收折、最上方一列與貫穿虛線；匯出（59b）圖例列出用到的類別。時程匯出（引擎 L754，兩份）明確加入群組與類別圖例並擴大圖框。`window.afKeyDates`（list／cats／add／update／remove／svg／bounds）給 KD2 與測試；畫面上新增與編輯是 KD2
- [x] KD2 關鍵日期的編輯：工具列「新增關鍵日期」、快速鍵 K、在時間刻度雙擊新增；拖曳 ◆ 改日期（吸附整天、即時提示、一次一個復原步驟）；專屬屬性面板（名稱、日期 ±1 天、類別色塊、狀態、範圍：整張時程／一條工作流）；圖例點類別切換顯示。**實作**：新補丁 `59g-schedule-key-date-edit.js`（@patch KD2，殼層，anchor `editor .af2-cmdbar [data-cmd="text"]`）。選取是自己的狀態（KDE.sel，不是引擎的 selection）；屬性面板在 `#inspector` 頂端、其他內容隱藏；拖曳在時間軸用 KD1 的內插反算日期、在甘特用 `GT.geo.inv`；甘特日期列的雙擊由兩次按下判斷（點擊別處會結束選取並重畫甘特，瀏覽器在元素換掉時不送 dblclick）。59f 加 `KD_HIDDEN`／`kdShown()`（類別隱藏，KD3 的總覽切換用）與畫面上較寬的點擊線（匯出不含）
- [x] KD3 關鍵日期與任務的關係：任務越過「整張時程」範圍的 Gate 時 Gate 標籤紅框、任務列入「需注意」（重用 issues()，只提醒）；總覽「里程碑」清單一併列出關鍵日期（剩 N 天）；左欄清單加「關鍵日期」組。**實作**：新補丁 `59h-schedule-key-date-links.js`（@patch KD3，殼層）。「越過」的定義：未完成、範圍為整張時程或任務所在工作流的關鍵日期，任務開始日 < 該日 < 結束日；引擎 `issues()`（L3393，兩份）加入 `window.afKeyDateIssues`，任務面板以 ◆ 開頭（L3426，兩份；原本非衝突一律 ⏰）；59f 的時間軸與甘特標籤加紅框；59g 的屬性列出受影響任務（點一下選取該任務）；總覽「關鍵日期」一節（倒數、幾個任務越過、類別顯示切換 `KD_HIDDEN`）；左欄清單末端「關鍵日期」組（可搜尋、點選）
- [x] KD4 事件時程檢視：依類別分泳道、標籤上下錯開、靠太近合併「+N」（滑過展開）、已過完成淡化／已過未完成標紅／14 天內加粗、圖｜清單切換、CSV 匯出；起始畫面範本「事件時程」（出貨與送件日程）——改為事件檢視空白時的「載入範例事件」（範本清單由殼層產生、以順序對應，見 CHANGELOG）
- [x] KD5 延期紀錄：狀態「已延期」保留原日期（`was`），原日期空心 ◆、箭頭指到新日期，匯出可見；總覽「未來 14 天」清單
- [x] KD6 關鍵日期類別（使用者 2026-12-10）：預設改為客戶、生產、出貨、正式驗證；「關鍵日期類別」視窗可新增（名稱＋顏色）、改名、改色、刪除未使用的類別
- [x] KD7 甘特圖關鍵日期太近時的排法（使用者 2026-12-10，做法 C；後改三層、名稱最多 5 個字）：三層錯開，三層都放不下才合併成「+N」；匯出相同
- [x] KD8 事件檢視自成一套（使用者 2026-12-10）：左欄依類別列事件、右欄事件總覽、圖上雙擊新增與拖曳、方向鍵、清單逐列編輯
- [x] SD10 時程日期欄位（使用者 2026-12-10）：限今年前後 10 年；鍵盤輸入按 Enter 或離開才存一次，Esc 還原；超出範圍標紅不存
- [x] KD9 事件與時間軸脫鉤（使用者 2026-12-10）：時間軸不畫關鍵日期；甘特範圍只依任務，範圍外在列尾提示
- [x] SD11 PNG 匯出太大時自動降解析度
- [x] KD10 事件加上「案子」（清單與管理）
- [x] KD11 事件檢視照 demo 重做（docs/demo/schedule-events-portfolio.html）：時間刻度／月份格、依案子／類別、3／6／12 個月
- [x] KD12 車用範例事件

### 時程設計評審（使用者 2026-12-10：`/impeccable critique` 專案時程設計的屬性面板與編輯區 26/40；報告 `.impeccable/critique/2026-12-10T02-06-48Z__legacy-app-zh-hant-html.md`；先做屬性面板整理，範圍三個 P1；負責組、階段先不加新欄位）
- [x] SD1（P1，/impeccable layout＋typeset）屬性面板整理：分段開關統一為輕型樣式（「時間」不再用實心主色），標籤一律在上方；順序改為名稱→狀態→時間（類型、`[開始] → [結束] = N 天` 一行）→說明→前後關係，「位置與對齊」「刪除任務」折疊在底；換選任務時面板回到頂端；字級 11.5／12.5／22 px 改回字級表（11/12/13/14/15/18/24）；工期「天」字對齊；面板標頭與第一區標題不重複。**實作**：分組由殼層（無原始碼，bundle 的 `fy`）產生，新補丁 `59c-schedule-inspector.js`（@patch SD1，殼層）在殼層排好後移動區塊：名稱（隱藏重複的「任務」區標題）→進度→時間→新的「任務說明」區→前後關係→位置與對齊→刪除；工期文字包成 `.v2f-tlab` 放到上方；換選另一個任務時捲動容器回到頂端；`window.afScheduleInspector.order()`。外觀直接改實際生效的 CSS：殼層 L5154–5157 時間分段改成和狀態／類型相同的淺底白選（不再實心主色）、L5159／L5167 12.5→13 px；引擎 L2799 22→24、L2803 11.5→12、L2809／L2816 12.5→13 px（兩份）
- [x] SD2（P1，/impeccable clarify＋harden）里程碑與截止日期合併：「類型」改為「一般任務｜◆ 里程碑（單日）」，里程碑日期收成一個欄位；「未設定」改為任務的空狀態提示，不再是時間類型；舊檔的 deadline／afMilestone 組合要對應且不遺失資料（開檔、存檔、總覽、甘特、匯出一致）。**實作（決定）**：範本的「需求凍結、DVT 審查、量產發行」是「日期區間＋◆」，若一律改成單日會丟掉開始日，所以保留這個組合並給它名稱：有日期區間的一般任務可勾「結束日為里程碑 ◆」。「◆ 里程碑（單日）」就是 deadline 時間類型（同時設 afMilestone），日期欄改名「里程碑日期」（L741）。引擎 L3419 `isMs`／`msSetKind`：切到里程碑時日期取原截止日／結束日／開始日，切回一般任務時保留原本的區間（沒有區間時以里程碑日期作單日區間）；舊檔沒有旗標的截止日期任務也算里程碑（卡片 ◆、總覽清單、L3404–3442）；開檔不轉換資料，行號不變（兩份）。新補丁 `59d-schedule-milestone.js`（@patch SD2，殼層）：類型移到時間區最前面，隱藏舊的「未設定／截止日期／日期區間」分段（沒有日期時仍是「＋ 設定日期區間」按鈕），里程碑日期與勾選框放在日期旁
- [x] SD3（P1，/impeccable shape）工作流成為屬性：屬性分頁加「工作流：● 名稱」，可改名、選色並套用到該分支後續任務；名稱存檔（新欄位，舊檔沒有時沿用 CR2 的「分支 N · 第一個任務」），用在甘特分組、匯出圖例與時間軸；選任務時直接看到所屬工作流。**實作**：引擎（兩份，行號不變）L3419 `laneTasks`／`streamOf`／`STREAM_COLS`；L3425 任務面板的「工作流」列：色點＋名稱輸入（空白時提示自動名稱「主線」或「分支 N · 第一個任務」），分支另有六色（青綠、藍、紫、琥珀、紅、灰），用既有的 `setBranchColor` 套用到這條分支與後續任務；主線不給選色（套用會蓋掉所有分支）；名稱存在該分支第一個任務的 `afStream`（最多 40 字），L3387 存檔／開檔保留；L3413 時間軸在有名稱的工作流起點畫名稱（放在 `#edges`，匯出圖也有；L3398 重畫時清除），沒有命名時不畫，黃金檔不變。甘特 `gtRows`（57）優先用名稱，匯出圖例跟著改。新補丁 `59e-schedule-stream.js`（@patch SD3，殼層）把這一列移到任務名稱下方並加樣式
- [x] SD4（P2，/impeccable distill，使用者 2026-12-10「處理 P2 項目」）一個動作一個入口：屬性面板不再有「接續任務／新增分支」（工具列與選取快捷列各有一個）；總覽的「新增起點」改名「＋ 新增獨立工作流」並放進總覽卡；前置任務的空選項「獨立起點」改為「無（獨立工作流的起點）」。空白畫布的「＋ 新增起點」（第一個任務）不變。引擎 L741、L3448（總覽收進按鈕）、CSS L2798、L5166（空的按鈕列不佔位）（兩份，行號不變）
- [x] SD5（P2，/impeccable layout）左欄任務清單：每列加狀態圓點與分支色，依工作流分組（與甘特一致）。**實作**：引擎 L775（時程清單實際生效的一層，兩份）：超過一條工作流時依工作流分組（順序與甘特相同），組標題有工作流色塊與名稱（`window.afStreamOf`，L3419 SD3 的 `streamOf`）；每個任務標題前有狀態圓點（`data-status`，未標示為空心）；截止日期（里程碑）改顯示「◆ 日期」。L883 搜尋：組標題跟著組內有沒有符合的任務顯示。CSS L127。分支色只放在組標題，不在列上加側邊色條（選中列已有左框）
- [x] SD6（P2，/impeccable polish）編輯區細節：開啟時畫布標題被工具列切掉；「不用找選單也能操作」提示卡遮住圖面；甘特「季」刻度右側大片空白；今天線改中性色（紅色留給衝突）。**實作**：標題被切：`closeStart` 在 render 後立即 `fitReadable`，那時文字框還沒畫進 DOM，`freeTextBounds`（引擎 L506，兩份）只量 DOM 而漏掉標題；改為列出 model 的每個文字框，DOM 有就用實際大小，沒有就估算。提示卡：`81b-tips-place.js` 把甘特圖列為障礙，甘特時三個角落都會遮到，收成「操作提示」小按鈕。季刻度：`57` 的 `minW` 鋪滿最多到最後一個任務（或今天）後一個刻度週期（日 14、週 28、月 92、季 184 天），其餘留白。今天線：`GT_COL.today` #33414F（線、標籤、CSS）
- 未排入：負責組與階段欄位（使用者 2026-12-10 先不加）；P2 已排成 SD4–SD6
- **重評（使用者 2026-12-10「重跑時程評審」）**：27/40（上次 26）；報告 `.impeccable/critique/2026-12-10T05-00-01Z__legacy-app-zh-hant-html.md`。使用者選先做里程碑只留一個旗標，範圍三個 P1，預設檢視維持時間軸。
- [x] SD7（P1，/impeccable clarify）里程碑只留一個旗標：拿掉 SD2 的「類型：一般任務｜◆ 里程碑（單日）」分段，只留「◆ 標為里程碑（取結束日）」；單日就是開始日＝結束日；卡片、左欄、甘特（不再標天數）、總覽、匯出一律顯示「◆ 結束日」；舊檔的截止日期任務（deadline）顯示為單日里程碑，開檔不轉換資料，編輯時才寫成區間。**實作**：引擎 L3424（兩份）以一個勾選「◆ 標為里程碑（取結束日）」取代類型分段；取消勾選走 `msSetKind(n,'task')`，L3419 修正為一律清掉旗標（原本只對截止日期類型清，區間里程碑取消不掉）；L775 左欄凡里程碑都顯示「◆ 結束日」；`57` 甘特里程碑色條標結束日、不標天數、標籤一律在色條外；`59d` 說明更新。卡片的顯示留給 SD9
- [x] SD8（P1，/impeccable harden）日期驗證在送出前：結束日早於開始日時保留原工期移動另一端（或拒絕並在欄位旁一則訊息），同一錯誤只出現一次，不連帶觸發逾期警告。**實作（決定：保留工期移動另一端）**：引擎 L3419 `keepSpan`（`window.afKeepSpan`），面板日期欄（L741）與卡片上的日期編輯（L3635，原本會把任務收成一天）共用；狀態列說明一次「結束日早於開始日：開始日一併移到 X，工期維持 N 天。」；L741 拿掉多出的「結束日期早於開始日期。」說明列；L3393 顛倒的區間不再同時算逾期（兩份，行號不變）
- [x] SD9（P1，/impeccable layout）時間軸畫布精簡：卡片改為標題＋狀態＋「10/12–10/23 · 12 天」一行（高度約減半），連線標籤改為語意清楚的「間隔 N 天」或不顯示，開啟時以可讀縮放看到全部任務；時間軸匯出與黃金檔會改變（有意，記入 CHANGELOG）。**實作（使用者 2026-12-10 選「保守」）**：卡片寬度與開啟縮放不變（要一頁看到更多卡得變窄或縮小，使用者未選）。引擎（兩份，行號不變）L626 卡片日期一行「2026/10/26 → 11/13 · 19 天」（同年省略年份），里程碑「◆ 結束日」、`<time data-key>`；L720 卡片高度 134→119；L81 CSS；L3409 有日期列時標題列不再重複 ◆；L3627 卡片日期編輯依 `data-key`；L688 連線標籤「+14 天」，懸停說明「前一個任務的開始日 → 這個任務的開始日：相隔 14 天（不是工期）」（依連線設定的端點，手動天數另有說明）；L3455 範本說明改為「連線上的「+N 天」是兩個任務開始日相隔的天數」
- 重評未排入（範圍外）：P2 刪除後回到未選取、不自動縮放；進甘特自動適合畫面、色條懸停提示、畫面外標記改輕量；P3 單欄位兩層標籤、位置與對齊移外觀、外觀分頁範圍說明；甘特分支收合鈕 22 px、左欄選中列日期對比 4.22:1、外觀分頁標籤對比 4.35:1

### 新功能評審（使用者 2026-12-09：`/impeccable critique` 首頁、甘特、流程圖、魚骨圖 27/40；報告 `.impeccable/critique/2026-12-09T16-52-04Z__legacy-app-zh-hant-html.md`；先做匯出正確性，範圍 P0＋兩個 P1，甘特顏色「狀態色＋分支色邊」）
- [x] CR1（P0，/impeccable harden）魚骨圖匯出正確性：依實際字寬（或匯出後量測）算邊界，不再出現 x < 0 的文字並在匯出時檢查超界；原因標籤折兩行、不截斷數字與單位；已排除原因改 #607386＋刪除線；匯出標題用問題敘述（設計名放副標）。**實作**：主因是匯出的 SVG 沒有字級（編輯器靠 CSS `.canvas text{font-size:13px}`），匯出時變成預設 16px；根元素改帶 `font-size="13"` 並刪掉那條 CSS（編輯器與匯出同字級）。字寬改用 canvas `measureText`（多留 5%）；原因、子原因依所在高度的可用寬度折行（最多 3 行，平衡各行長度，數字與單位不拆開，結尾標點不放行首），各行順著魚骨斜線對齊；骨長依折行後的高度反覆求出；魚頭問題同樣量寬折行；匯出時量一次實際範圍，超出就位移或加寬（`legacy/tools/fishbone.html`）
- [x] CR2（P1，/impeccable polish）甘特顏色與匯出：色條維持狀態色，列標與色條左緣加分支色，分組名稱改用工作線名稱（沒有名稱時沿用「分支 N」）；甘特匯出加狀態與分支圖例；甘特匯出對話框說明改為依目前刻度（含月、季）。**實作**：模型沒有工作線名稱欄位，名稱取該分支第一個任務（「分支 1 · 法規認證送測」，沒有標題時「分支 1」），不改存檔格式；顏色取分支任務的 `branchColor`（時間軸設定的分支色），沒有時用預設分支綠 #497B78；用在分組標題色塊、左欄列標左邊線、色條左緣與收起摘要列（`57`、`57c`）。`gtChart` 回傳圖中用到的狀態與標記（`used`），匯出圖下的圖例只列出現的項目（`59b` `gtxLegend`）；收起分支的名稱太長時只截名稱，保留「（已收起）」。對話框說明在引擎 L706（兩份）
- [x] CR3（P1，/impeccable layout）甘特長計畫：甘特保留「適合畫面」（F，自動挑刻度讓全部任務放得下）；畫面外色條在列尾顯示「→ 日期」；甘特時預設收起左欄；空白甘特加空白狀態卡；格線鋪滿；底層時間軸設 inert（不可聚焦、不被輔助技術讀到）。**實作**：新補丁 `57d-schedule-gantt-long.js`（@patch CR3，殼層）。「適合畫面」：F、甘特左上刻度旁的 ⛶ 按鈕（DS3 把原本的 ⛶ 移到右下縮放控制，甘特時那組是隱藏的）、以及隱藏的 V1 `#fit`（命令面板、右鍵選單）在甘特時都改成挑最細且放得下的刻度。畫面外的色條：右側顯示「→ 開始日」、左側「← 結束日」，捲動時重算，點一下捲過去。左欄：進甘特時若開著就收起，回時間軸時只在是本補丁收起的情況下再打開（甘特中手動打開就不再動它）。格線鋪滿：`gtChart` 的 `minW`，只補整天、不超出寬度（不產生橫向捲動）。`#view` 其他子元素設 `inert`，離開甘特只拿掉自己設的
- [x] CR4（P1，/impeccable polish）編輯器一致性：魚骨圖與流程圖工具列格式比照殼層（主要動作在左），移除魚骨圖工具列重複的「匯出」（頂列已有）；兩套匯出對話框共用同一版型與字級（12.5／16 px 改回字級表）；流程圖選取色改藍曬圖墨。**實作**：魚骨圖（`legacy/tools/fishbone.html`）工具列：拿掉設計名稱（頂列已有）與「匯出」，順序為「＋ 新增原因」｜復原、重做（圖示，aria-label）…右側「分類範本」；匯出對話框改用流程圖 UX19 的版型（格式卡片附說明、解析度與背景為分段按鈕、預覽標題列、註記在底列），說明改為「標題是問題敘述…」（CR1 後的實際內容）；`afFishApi.state()` 多 `name`。流程圖（bundle 無原始碼）：新補丁 `54b-flow-polish.js`（@patch CR4）只加 CSS 到編輯器頁：用 flex `order` 把復原／重做（依 title，中英）移到主要動作之後並只顯示圖示（文字留給螢幕閱讀器），#2563EB 系的選取框、＋把手、拖曳連線、改名框以屬性選擇器改為 #1E4A73。兩套對話框字級：標題 15、legend 12、註記 12、按鈕 13（`54-flow-export.js` 同步）
- 未排入（使用者 2026-12-09 選範圍外）：P2 首頁字級／顏色／分組，P3 命名統一（新增起點／新增任務／接續任務、一鍵順延、日期格式）；另 DESIGN.md 字級表與 CLAUDE.md／摘要不一致，待確認

### 專案時程甘特檢視與魚骨圖（使用者 2026-12-09：先看 demo 再決定；demo `docs/demo/schedule-gantt-fishbone.html`，可直接用瀏覽器開）
使用者決定：甘特拖曳**不自動推後**後續任務（衝突只標紅並列在「需注意」）；甘特**預設週**縮放；魚骨圖先採**自動排版**；魚骨圖**要能匯出**。**最重要**：建立專案時程時可以選擇用「甘特」或「時間軸」起始，之後隨時自由切換顯示。
評估：甘特檢視不改存檔格式（任務已有 `timeType`／`startDate`／`endDate`／`deadline`，狀態存在 `afStatus`、里程碑 `afMilestone`，L3378 起），風險中低；魚骨圖是新設計類型，主要工作在接線（開檔白名單 L559、`designTypeName` L527、新增設計選單 L538、殼層起始卡片與圖示），風險中。順序：GT1→GT5，再 IS1→IS4。
- [x] GT1 檢視欄位：專案時程記住目前的檢視（`timeline`／`gantt`）；**實作時改放在設計層**（`designs[].view`，與 camera 同層，不放進圖面的 `scheduleView`）：放在 model 裡的話，復原會把檢視一起還原，違反「切換不進復原紀錄」。沒有欄位＝`timeline`，舊檔外觀不變；`storeWorkspace` L547、複製設計 L552、`projectData` L555、開檔 L559；自動暫存的變更簽章加入檢視（`40-autosave.js`）；`window.afScheduleView()`（`56-schedule-view.js`）
- [x] GT2 甘特檢視（顯示）：與時間軸共用同一份任務與連線；列依主線／分支分組；週（預設）／日縮放；今天線；里程碑 ◆；依賴箭頭；開始日早於前置任務結束日時連線標紅並列入「需注意」；未設日期的任務單獨一列；工具列加「時間軸｜甘特」切換（殼層補丁，anchor `editor`）；選取在兩種檢視間保持
- [x] GT3 甘特編輯：拖曳色條移動日期、拖左右邊緣改開始／結束、拖 ◆ 改截止日、在未設日期的列點一下設定開始日（預設 5 天）；每次拖曳用 `batch` 成一個復原步驟；不推後後續任務；屬性面板與時間軸即時同步；E2E
- [x] GT4 起始選擇：新增專案時程時（起始畫面範本卡、新增設計對話框）可選「時間軸」或「甘特」作為起始檢視，寫入 `scheduleView`；入門時程範本兩種都能開；E2E 涵蓋兩種起始＋切換＋存檔重開
- [x] GT5 甘特匯出：匯出依目前檢視輸出（PNG／SVG，對話框比照 AC3 一致）；golden 新增甘特 SVG 快照（不動既有 schedule 黃金檔）
- [x] GT6 甘特刻度「日｜週｜月｜季」（使用者 2026-12-09 選 A）：月約 3 px／天、季約 1 px／天，月／季的表頭是年＋月（或季），不畫週末；甘特設定（刻度、之後的收折）存在設計層 `designs[].gantt`（與 `view` 同層，預設值不寫入，不進復原紀錄），開檔驗證、複製設計、自動暫存都保留
- [x] GT7 收折空白期（使用者 2026-12-09 選 B）：開關預設關閉；連續沒有任何任務進行的期間達門檻（預設 4 週，使用者可調）收成斷軸「⋯ N 週」，點一下展開該段；今天所在的期間不收；拖曳不能落在收折區；依賴箭頭穿過斷軸；匯出與畫面一致並註明有收折
- [x] GT8 分支收折（使用者 2026-12-09 選 E）：分組標題列 ▸／▾ 收起整條分支，只剩一列摘要色條（最早開始到最晚結束、任務數）；連到收起分支的箭頭接在摘要列；選取收起分支內的任務時自動展開；存在甘特設定
- [x] IS1 魚骨圖設計類型接線：類型 `fishbone` 加入開檔白名單、類型名稱、新增設計選單；起始畫面卡片與圖示（殼層補丁，anchor `start`／`menu`）；存檔、開檔、自動儲存 roundtrip；編輯器頁面放 `legacy/tools/`，以 `@embed` 嵌入（比照 Tool Box）
- [x] IS2 魚骨圖編輯器：魚頭（問題）、分類（車用顯示器 6 類／6M 範本可切換、可改名）、原因、子原因／證據、判定（待查證／已排除／確認根因）；自動排版；復原／重做；Enter 新增同類原因、Del 刪除；右側整理「確認根因（8D D4）」
- [x] IS3 魚骨圖匯出：PNG／SVG（對話框比照 AC3）＋ 8D 表格（分類、原因、子原因／證據、判定；使用者 2026-12-09 決定 CSV 下載與複製表格（貼到 Word／Excel）兩種都做）；golden 快照
- [x] IS4 魚骨圖範例與說明：範例「低溫冷啟動時畫面閃爍」與空白範本；中英文案；快捷鍵清單
- [x] IS5 起始畫面：魚骨圖卡片排最後、預覽依序畫出（使用者 2026-12-09）
- [ ] ~~ST1 起始畫面「第一張設計」在 15 吋（1366×768、1536×864）100% 一次看完~~（使用者 2026-12-09 看過截圖：A 兩欄卡片、B 一排圖塊，決定維持現狀）

### 全 App 評審第三輪（使用者 2026-12-09：`/impeccable critique` 全 App 29/40；先做電氣規則檢查，車用範本數值錯了要修正）
- [x] AC4 圖面檢查加入電氣規則：負載超過額定電流、電源接腳沒有連線、電壓不符（負載估算只沿電源線、OUT／VOUT 接腳算輸出）
- [x] AC5 修正「車用顯示器架構」範本：Buck-Boost（24 V LED 驅動）改由 VBAT 供電（原本從 3V3 取電，HV Buck 131%）；HV LDO 額定 150 mA；範本通過自己的圖面檢查

### 全 App 評審第二輪（使用者 2026-12-09：`/impeccable critique` 全 App 28/40；先做可及性與實際缺陷，前 3 項；起始畫面上方工具圖示維持現狀）
- [x] AC1 起始畫面顯示時，被蓋住的編輯器上方列與工具列設為 inert（Tab 不再走進 25 個看不見的按鈕）
- [x] AC2 對比與字級：主要工具列按鈕懸停時保持白字；專案時程左欄日期 11 px＋hint-ink；上電時序表提示改用 muted
- [x] AC3 四種設計的匯出對話框一致（使用者選：統一頁尾與用詞；架構圖匯出裡改設計的按鈕移到「版面與字體」；併入 V2.16.10）

### 全工具評審修正（使用者 2026-12-08：`/impeccable critique` 全工具 25/40；先處理遺失資料與迷路，21 項全做，schedule 黃金檔允許更新）
- [x] UX1 起始畫面上方列不裁切（S1）
- [x] UX2 編輯中「新建」不再誤取代專案（S2）
- [x] UX3 編輯畫面可開 Tool Box（T1）
- [x] UX4 A1 連線提示
- [x] UX5 SC1 時程可讀
- [x] UX6 F1 流程圖圖片存檔
- [x] UX7 E2 匯出調整按鈕會改設計的說明
- [x] UX8 E3 匯出預覽與結果
- [x] UX9 E1 匯出介面一致
- [x] UX10 T2 PCB 計算依據、T3 錯誤位置
- [x] UX11 P2 新電源軌自動編號
- [x] UX12 P1 時序表格跟隨選取
- [x] UX13 S3 起始畫面精簡、P3 入門範本
- [x] UX14 A2 整理預覽套用鈕
- [x] UX15 A3 新方塊放在右邊、接點對齊
- [x] UX16 SC2 接續任務不衝突（後續任務順延）
- [x] UX17 SC3 時程依日期比例、空白時程按鈕名稱、新增分支停用說明
- [x] UX18 F2 流程圖中文輸入法直接命名
- [x] UX19 F3 流程圖匯出與預覽對話框
- [x] UX20 起始畫面上方列放回小工具圖示（使用者 2026-12-09 選 A：只顯示圖示、保留右下卡片；併入 V2.16.10）

### 流程圖設計優化（使用者 2026-12-08：`/impeccable` 優化流程圖並提供專業建議；照建議的一組全部做）
- [x] FC1 開啟時可讀的縮放（至少 80%，從上方開始）；「適合畫面」仍縮到整張
- [x] FC2 整理版面與 LCD 範例：層距收緊、主幹等寬（回頭線改走左側：路由器不避開方塊，未做）
- [x] FC3 數值與單位不拆行
- [x] FC4 匯出加標題與日期

### 流程圖與上電時序匯出稽核（使用者 2026-12-08：`/impeccable audit`，使用者無法正確匯出）
- [x] EX1 上電時序／流程圖編輯器 iframe 的剪貼簿被權限政策擋下（複製圖片、複製時序表、Mermaid）：補丁改 `allow` 為 `*` 並重新載入
- [x] EX2 流程圖「匯出 → JSON」（`.flow.json`，選單寫「可再開啟編輯」）無法用「開啟 JSON 專案」開啟，顯示「請使用本工具匯出的 JSON」

### 工具箱 PCB 線寬（使用者 2026-12-08：溫升越大 IPC 線寬越小是否正確？改呈現：溫升越低越安全）
- [x] TB1 「允許溫升」改名「溫升上限」，加說明（上限越低越涼越安全、IPC 最小線寬越寬）與依目前輸入算出的對照（上限減半時的最小線寬）；圖下方註記改「溫升上限」。計算不變（IPC-2221）
- [x] TB4 改用 IPC-2152（車用；使用者：環境溫度升高時線寬要變寬）：環境溫度＋線路最高溫度，溫升＝相減；基準曲線擬合，內外層同一條；擬合範圍外提示；註記基準條件與未套用的修正係數
- [x] TB5 IPC 圖表查詢（使用者提供 UltraCAD〈Using the IPC Temperature Charts〉）：電流－截面積溫升曲線＋線寬－截面積銅厚線，畫出 IPC 最小查法與規則線寬反查的溫升、線路溫度
- [x] TB6 只看環境溫度（使用者 2026-12-08：照建議改，上限 125 °C，圖表收合保留）：建議線寬維持規範溫度（25 °C）時相對 IPC-2152 最小值的倍數；規範溫度與上限放進階設定；降額表；溫升與圖表收進技術細節
- [x] TB7 圖表切換 IPC-2152（計算用）／IPC-2221 外層／內層（對照，依公式重畫圖 6-4 的 Figure A／C；建議線寬仍依 IPC-2152）
- [x] TB8 單位換算與線路電阻（使用者 2026-12-08：做 1–5，預設收合；過孔電流先不做）
- [x] TB9 單位換算改為 Tool Box 獨立小工具（A）；PCB 線寬的壓降與功耗卡片常駐並加允許壓降：最長線長、最小線寬、線寬由溫度或壓降決定（B）
- 使用者 2026-12-11：參考 DigiKey PCB 線寬計算機（頁面有 Cloudflare 檢查，依使用者截圖）。比對：IPC-2221 公式與常數相同；DigiKey 環境溫度不影響線寬、溫升低於 10 °C 不提示、結果 10 位數。使用者同意建議 1＋2：
- [x] TB10 單元測試鎖定 IPC-2221 公式：DigiKey 截圖的例子（1 A、1 oz、溫升 5 °C → 內層 1.1901 mm、外層 18.011 mil；DigiKey 1 oz 取 35 µm 整，差 0.003%）；電阻依環境＋溫升，比 DigiKey 高 2.9%（20 °C 退火銅 1.72×10⁻⁸ Ω·m、0.393 %/°C，偏安全）。`pcb.ipc2221.test.js`
- [x] TB11 主結果區加「IPC-2221 對照」：溫升欄（預設 10 °C）、內層／外層最小線寬並排、建議線寬是否足夠；超出 IPC-2221 曲線範圍（溫升 10–100 °C、35 A、400 mil）時提示；建議線寬仍依 IPC-2152。`toolbox.spec.js`「IPC-2221 check card」

### 編輯畫面評審修正（使用者 2026-12-08：`/impeccable critique` 30/40；先做線路選取，五項全做，連續做完）
- [x] CQ1 線路浮動選取列拿掉讀錯欄位的「線型」與「箭頭」（殼層依位置讀面板分段控制，AD1 加「類型」後錯位：粗細畫成虛線、箭頭顯示相反）
- [x] CQ2 線路浮動選取列的 9 個色塊收成一顆「線路顏色」按鈕，點開才顯示色盤
- [x] CQ3 右側面板的分段按鈕改淺色（白色選中塊）；實心墨色只留給「功能檢視／電源檢視」
- [x] CQ4 浮層不蓋圖：新手提示卡不蓋方塊、第一次適合畫面置中、浮動選取列避開文字
- [x] CQ5 狀態列訊息在圖變動後清除；「新增設計」改成實際名稱

### 編輯畫面精簡（使用者 2026-12-07：`/impeccable distill` 架構圖編輯畫面，四組全做，每組一個 commit）
- [x] DS1 右側面板（未選取）：刪除重複的「選取方塊設定型號…」段落；設計檢視、線路顏色、投影片框的說明各縮成一行；投影片框未勾選時隱藏比例與大小選項；線路顏色三張卡片改成一列色塊
- [x] DS2 選取線路面板：刪除「預覽」列；線數說明改成欄位提示（浮動選取列不變）
- [x] DS3 工具列：移除剪下／複製／貼上按鈕（N2b）；「適合畫面」移到右下縮放控制旁（F 鍵不變）
- [x] DS4 畫布左下提示膠囊移除；狀態列不再重複方塊／接點／線路數量

### 外部稽核建議（2026-12-04，四個獨立 agent；細節原在 `docs/review-2026-12-04.md`（2026-12-07 移除，見 commit `42cd49c` 之前的版本）；**尚未決定實作順序，等使用者選**）
建議順序：資料完整性 → 輸出品質 → 鍵盤建立線路 → 其餘。
- [x] R1 自動暫存：每個 session 自己的 key、寫入失敗提示並刪除舊副本（多分頁互刪、容量滿靜默失敗；已複驗）（2026-12-07；`40-autosave.js`，`autosave-tabs.spec.js`）
- ~~R2~~ 刪除（使用者 2026-12-07：R1–R3 用不到，程式已移除）：交易式開檔：解析 → 驗證 → 一次寫入；bindings／customStyles 驗證後才寫；afSlide 座標範圍；使用者錯誤類別（已複驗）（2026-12-07；`io.open-transaction.test.js`）
- ~~R3~~ 刪除（使用者 2026-12-07：R1–R3 用不到，程式已移除）：流程圖圖片存進專案檔或存檔時警告（2026-12-07：存進專案檔，`41-flow-images.js`，`flow.images.test.js`）
- ~~R4~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：電源檢視淡化線：線名維持 AA、圖例畫實際樣式、匯出可選是否淡化
- ~~R5~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：線名避開線段與方塊框；修正車用範本；「圖面檢查」加重疊檢查
- ~~R6~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：新增方塊依順序由左到右排列
- ~~R7~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：縮小方塊間距：縮完重排線名並置中；效果 < 5% 時不改圖並說明
- ~~R8~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：鍵盤建立線路（屬性面板接腳列「連接到」、指令面板「連接接腳…」）
- ~~R9~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：焦點管理（起始畫面 inert、殼層 modal 鎖焦點與 Esc、設計選單、線路標註 Tab 停點、刪除／建立後焦點）
- ~~R10~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：非文字對比（輸入框框線、選單與專案名稱焦點）
- ~~R11~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：無障礙語意（aria-current、activedescendant、標題、Gamma Tuner axe critical）
- ~~R12~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：大圖效能（單一方塊移動局部更新、render 熱點、匯出共用 DOM）
- ~~R13~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：設計系統整併（灰／藍 token、輕樣式分段、outline 按鈕、線路色票、起始畫面字級並納入 type-scale E2E）
- ~~R14~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：狀態一致（浮動列與面板、元件代號不重複、清單數量）
- ~~R15~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：匯出流程（複製圖片、對話框內回饋、頁面選項精簡）
- ~~R16~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：1024 px 保留重點按鈕文字、投影片框按鈕可見
- ~~R17~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：小項（見 review 文件），拆成：
  - ~~R17a~~ 刪除： 元件庫按 Esc 關閉
  - ~~R17b~~ 刪除： 空白畫布打字不觸發單鍵快捷（L 開元件庫、Enter 插入元件）
  - ~~R17c~~ 刪除： 從清單選取已在畫面內的線時不平移
  - ~~R17d~~ 刪除： 「搜尋任務或元件」用詞
  - ~~R17e~~ 刪除： 中文介面 LCD 預設名稱用中文
  - ~~R17f~~ 刪除： 復原訊息說明復原了什麼
  - ~~R17g~~ 刪除： 開檔前提示改用自訂對話框並提供「先儲存」
  - ~~R17h~~ 刪除： 選取線路時面板標題顯示線名
  - [x] R17i 作者姓名從狀態列移到使用說明底部的「關於」（使用者 2026-12-07 決定；`38-credit-help.js`）
- ~~R18~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：可維護性（en 由 zh 產生、惡意輸入與多分頁回歸測試、空 catch）

### 功能方塊優化（2026-12-05，四個獨立 agent 審查；細節原在 `docs/fb-review/README.md`（2026-12-07 移除，見 commit `42cd49c` 之前的版本）；**順序與 FB9–FB11 等使用者決定**）
**使用者決定（2026-12-07）**：方塊樣式 B 變更太大，只保留概念、不實作（FB9）；功能檢視的電源線不調整（FB11）；作者姓名移到說明（R17i，已完成）。原本待決定的內容：
1. 方塊視覺是否採用 B（`docs/fb-review/mock-B.png`：類別頁首、白底、接腳名框內、箭頭、／n、匯出附圖例）；採用會推翻 BD1 預設並修改 DESIGN.md 圖面字級。
2. 功能檢視的電源線：完全隱藏或完整顯示（取代 30% 透明虛線）。
3. 順序建議：先 FB1–FB4（已複驗的錯誤），再 FB5–FB7，最後依 1、2 做外觀。
編輯區程式方向（2026-12-05 完成）：三個外部 agent（互動架構、FB 修法、畫布效能）的結果與綜合順序在 `docs/fb-review/editor-code-directions.md`；FB1、FB3、FB5（L1564）、側欄搜尋 CSS（L127）、方向鍵完整 render、dedupe 三次已在原始碼複驗。尚未改程式；2026-12-07 已全部加入待辦（下方「編輯區程式方向」與 R17a–i），順序等使用者決定。
第一批：錯誤修正（已複驗）
- [x] FB1 線數 `afLines` 開檔後保留（78 補驗證步驟）＋存檔再開啟測試
- [x] FB2 實際大小投影片框外有方塊時，匯出對話框阻擋式提醒（目前靜默裁掉）（2026-12-07；`88-slide-export-guard.js`，`slide-export-guard.spec.js`）
- [x] FB3 新接腳加在同側最後、依建立順序排列
- [x] FB4 雙擊接腳名稱／線路就地改名（不再新增文字框）；F2／Enter 改名（2026-12-07；L291 `afRenamePin`、L3741–3776；`rename-inplace.spec.js`）
第二批：編輯
- [x] FB5 接腳排序（拖曳、Alt+↑↓）；~~「依連線自動排列」依對側接腳順序~~（基本修正 2026-12-07 完成：網格開啟時也會排序，`pins.arrange.test.js`；重心法已在 `afArrangeIO`（相連接腳位置平均）；多輪排列樹狀圖一輪即收斂，不做）；~~Alt+↑↓、面板拖曳排序~~（2026-12-07 完成，`68-pin-order.js`，`pins.order.test.js`）
- ~~FB6~~ 不做（使用者 2026-12-07：編輯區待辦不要了）：屬性面板縮成一屏（區段順序固定、電氣資料兩種檢視共用一份）
- [x] FB7 快捷與一致性：~~側欄搜尋過濾方塊~~（2026-12-07 完成，`nav.search.test.js`）、~~Ctrl+A 全選方塊~~（2026-12-07 完成，`select-all.spec.js`）、~~Ctrl+D~~（2026-12-07 完成，`core.clipboard.test.js`）／~~Alt 拖曳複製~~（2026-12-07 完成，`core.multimove.test.js`）、~~多選直接加區域框~~（2026-12-07 完成，`frames.test.js`）、~~刪除接腳改可復原通知~~（2026-12-07 完成，`pins.delete.test.js`；通知寫 Ctrl＋Z，沒有按鈕）、~~接點與縮放把手熱區 ≥ 16 px~~（2026-12-07 完成，`hit-areas.test.js`）、~~複製的方塊名稱加序號~~（2026-12-07 完成，`core.clipboard.test.js`）、數值欄接受「3.3V」
- [x] FB8 一般方塊的接腳可設為電源型（2026-12-07；L1251 V1 選單加電源／GND、L2898 標籤循環輸入→輸出→雙向→電源→GND；`pins.power-type.test.js`）
第三批：輸出與外觀（需決定）
- ~~FB9~~ 不實作（使用者 2026-12-07：變更太大，保留概念）：方塊視覺方向 B（類別頁首、白底、接腳名框內、箭頭、／n、相連圓點、匯出附圖例）——會推翻 BD1 預設、改 DESIGN.md 圖面字級
- ~~FB10~~ 不做（使用者 2026-12-07：編輯區待辦不要了）：線名避開接腳名、線段與方塊框（併 R5）
- ~~FB11~~ 不調整（使用者 2026-12-07）：功能檢視的電源線維持 30% 虛線
- ~~FB12~~ 不做（使用者 2026-12-07：編輯區待辦不要了）：依區域框／選取範圍拆成多張投影片匯出（SF2）；「調到投影片可讀」後框外仍有內容時建議拆頁
- ~~FB13–FB19~~ 刪除（使用者 2026-12-07：不做）：差動對／lane、網路名稱批次改名、多點匯流排、圖面檢查電氣規則、介面定義、電源樹加總、存成元件／接腳表 CSV。
- [x] VB1 「同時顯示電源與功能」開關（使用者 2026-12-07）：設計檢視列多一個開關，開啟後兩種檢視都不淡化線路、方塊都顯示電源數值，狀態列寫「架構圖 · 電源＋功能」；存在專案、可復原、匯出跟著顯示（`10-view-switch.js`、`71-view-emphasis.js`、`37-status-kind.js`）

### 編輯區程式方向（2026-12-07 使用者：全部建議加入待辦；細節與行號原在 `docs/fb-review/editor-code-directions.md`（2026-12-07 移除，見 commit `42cd49c` 之前的版本）；**順序等使用者決定**，建議順序見該文件「綜合建議順序」）
FB1、FB3、FB4、FB5、FB7 的具體修法（根因、行號、測試）已寫在該文件第二節，實作時照該節做，不另列項目。
互動架構（不重寫；每階段可單獨上線）
- ~~ED1~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：單一「游標下是什麼」判斷（afHit）與就地改名元件（afInline）；接點與縮放把手熱區螢幕上 ≥ 16 px（與 FB4、FB7 熱區一起做）
- ~~ED2~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：單一選取狀態（afSel）：浮動工具列與面板都讀它；攤平 `select` 的掛鉤，不重新指定 `select`
- ~~ED3~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：單一命令表（afCmd）供工具列、右鍵選單、快捷鍵清單、Ctrl+K 共用；單一鍵盤處理器（afKeys），統一「是否正在打字」判斷
- ~~ED4~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：屬性面板固定區段順序；電壓改為單一資料模型（併 FB6）
- ~~ED5~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：鍵盤接線：從 L319 `finish()` 抽出 `connectPorts`；選接腳按 W、選目標、Enter（併 R8）；Alt+↑↓ 調整接腳順序（併 FB5）
- ~~ED6~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：測試確認無作用後移除舊的面板層
畫布效能（300 方塊實測；全部屬共用核心，推送前跑完整 `v2:check`；併 R12）
- ~~PF1~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：（A）接腳只在有變動時重新擺放；`afPortBorder` 快取或改從主題 token 計算；`syncPortVisibility` 先建 Set
- ~~PF2~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：（C）`dedupeLabels` 每 frame 最多一次（匯出 clone 前同步跑一次）；ResizeObserver 快取 view 大小；`checkRow` 延到 rAF；浮動列只看附近方塊；加 300 方塊 render < 300 ms 回歸測試
- ~~PF3~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：（B）`ggAssert` 沿用畫面上的路徑（以 `afGeoVersion` 確認版本一致）
- ~~PF4~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：（D）具名清單 `afGeometrySteps`＋`afGeometryRender(ids)`：方向鍵、拖曳放開、`finish` 只動位置時走快速路徑；非格線拖曳的 drawEdges 每 frame 一次；先寫「快速路徑＝完整 render」等價測試
- ~~PF5~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：（E）復原／重做只有位置變動時走快速路徑；`past` 格式不變
- ~~PF6~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：（G）匯出共用一份 DOM、只跑一次 drawEdges；golden 逐位元組相同
- ~~PF7~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：（F）路徑快取依移動方塊失效（效益小，視需要）
- ~~PF8~~ 刪除（使用者 2026-12-07：非必要的檢查項目先刪除）：（H）render 以 key 重用 DOM、復原存差異（風險高，延後）

### 工具箱（使用者 2026-12-07：新增工具箱收納小應用；PCB 線寬計算改成 ArchFlow 設計語言放進去）
- [x] TB1 Toolbox 視窗（名稱用英文；標題列分頁切換小應用，小應用占滿視窗；`89-toolbox.js`，`window.afToolbox`）＋PCB 線寬計算（`legacy/tools/pcb-trace-width.html`）。新增小應用：頁面放 `legacy/tools/`，補丁加 `@embed` 與 `TOOLBOX_APPS` 一筆；頁面讀 `parent.afToolboxHost.lang`，可定義 `window.afSetLang(lang)`。
- [x] TB2 電阻分壓／回授計算（`legacy/tools/resistor-divider.html`，`window.afDivider`）：回授／分壓模式、E12–E96、R2 範圍、公差最壞情況、候選表。
- [x] TB3 名稱改為「Tool Box」（使用者 2026-12-07）。
- [x] TB4 電阻分壓／回授計算加「標準值」模式（使用者 2026-12-09：E 系列併入分壓工具，不另開分頁）：單顆最接近值、兩顆串聯／並聯、E6–E192、電阻／電容、工程寫法輸入（7.15k、4k7、100n）；`window.afDivider.std`。
- [x] TB5 RC 延遲／軟啟動計算（使用者 2026-12-09 定名；英文 RC delay / soft-start）：新增 `legacy/tools/delay-softstart.html`，`TOOLBOX_APPS` 一筆（id `delay-softstart`）。RC 充電、RC 放電、電流源充電（CT／SS 腳），R、C 公差與門檻 min／max 的最快～最慢、誤差來源、反算 R／C；軟啟動的湧浪電流、開關能量與峰值功耗、由湧浪上限反推上升時間。DEMO 原型在 claude.ai artifact（面板設計小工具）。`window.afDelaySoft`；編輯畫面「小工具」選單與 Ctrl+K 也列出（`43-editor-tools.js`）。

### 交接
- **分支**：2026-11-28 使用者同意合併，`claude/lucid-turing-qr3qvw` 已快轉合併回 `v2-fix`；之後的提交同時推送兩個分支。
- **已完成**（細節見 `CHANGELOG-V2.md`）：O8、O6、O1、O3、B2+D9、B1、B3、O5、F1–F9、D4、D5、D7、D8、D17–D23。
- **重要位置**：版本常數 `AF_VERSION`（L252 開頭）；`batch(fn, mode)`（L288）；區域框模組 af40（約 L4294 起：`paintPanel`／`paintNav`／`uncut`／`frameSelected`／`nudge`）；刪除的程式行都留空行或 `var X=null` 宣告，**行號與 docs 一致**。
- **複查更正**：D6 不刪（線路引擎在用）；D19 的 L1214 不是死層（`rcAutoEngine`）；D21 的 L408 保留（L424 載入時呼叫）。
- **延後**：D10–D12（RC1–RC3 介面與 RC4／殼層共用元素與函式；需遞移依賴表＋整理預覽 E2E，建議在 O2 前做）。
- **F7 完成**（使用者決定：依框內方塊重新貼合）。
- **F9 區域框易用性（第 8.1 節）完成**：F9a 標示框內方塊、F9b 標出擋路方塊、F9c 縮放不切方塊、F9d 面板列出框內方塊。
- **B7 完成**。
- **B8 複查結案**（原方向會讓線穿過方塊，見 B8 列）。
- **B9 完成**（`check-locales` 容許規則剩 6 處）。
- **B10 完成**。
- **B4–B11 完成**（B4、B8 經複查不照原方向修）。
- **M4 完成**：電源與功能共用接腳模型；`ioConfig` 不再建立與保存。注意：L456 `function ioSettings(n){}` 不能刪（語言切換還原時，L1241 尚未載入就會繪製面板）。
- **L1 完成**：`PARTS`（L3878 起）。
- **L2 完成**：`PARTS` 的 `module` 資料＋`insertModule(key)`。
- **L3 完成**：`tests/legacy/unit/parts.registry.test.js`（中英各 5 項）。
- **L1–L4 完成**（元件庫登錄表、模組資料、檢查測試、新增說明 `docs/parts-library.md`）。
- **M5a 完成**：電源設計可用元件庫與電壓標示（`activeWorkspace` 別名對非時程設計一律 `'circuit'`，殼層 `D.fn()` 只用它決定元件庫可見）。
- **M5 完成**：電壓標註互通的部分不另做：功能設計本來就有「電壓標示」徽章（`afRails`，現在電源也有）；完整的電壓／電流／功率／效率欄位由 M6 的「切換檢視」提供（同一張圖切到電源檢視即可編輯與顯示），避免功能面板再複製一套電源欄位。
- **M6 完成**：屬性面板「設計檢視」＋Shift＋V；`syncViewType()`；補丁區 `<script id="v2-fix">` 已建立（檔案末端）。殼層的設計選單與指令面板無原始碼，未加入切換指令。
- **M0–M7 完成**：功能方塊與電源架構共用一套引擎與接腳模型，可就地切換檢視。
- **O2 進行中**：`projectData` 完成（L555 單一定義）；`exportSvgDocument` 完成（L390 管線＋`afExportSteps` 具名步驟；新的匯出後處理請 `afExportSteps.push(function 名稱(prev,...args){…})`，不要再包覆）；`drawEdges` 完成（L299 管線：`afDrawPre`／`afScheduleEdges`／`afDrawPost`）；`validateDiagram` 完成（L358 管線：`afScheduleValidate`／`afValidatePost`，`afValidateBefore(step,raw)`）；`render` 完成（L308 `afRenderLayers` 具名中介層，`function 名稱(next,…)`；新的繪製行為請加一個中介層或直接改對應層，不要再 `render=function`）；`inspector` 完成（L314 `afInspectorLayers`）。**O2 完成**。跨行的層用 `清單[清單.length]=function 名稱(__r,…){…};` 寫法，只改開頭與內層呼叫、不必找結尾。轉換工具 `scripts/audit/flatten-wrappers.mjs`（只處理單行完整的包覆層，跨行的要手動改）。攤平時要注意：被包覆的層常在閉包裡用到只有該閉包看得到的名稱，需要在原層位置用 `window.X=` 公開（不是包覆層）。
- **D1、D2、D24、D25、D27 完成**：中英兩份檔案行號完全對齊（en 不再多 8 行），`check-locales` 只剩 1 處容許（翻譯過的註解）。
- **B13、B14、B16、B17、B18 完成**（B18：`afRepairs`／`afCountRepairs`，L358；B17：匯出符號補 `color`，L4128–L4129）。
- **O4a 完成**：`inspector()`（L314）結尾呼叫 `afQueueSettle()`；原本 7 層的 setTimeout（L2303、L3509、L3703、L3843、L10536、L10587、L10627）改成 `afSettle(延遲ms, fn)` 登記，每個畫面在繪製前（requestAnimationFrame）依原延遲順序跑一次。探測（中英、功能／電源／時程／含符號連接器區域框，112 種選取）：最終面板與修正前完全相同；修正前 16 種在第一個畫面後還會變（閃動），現在 0。探測腳本做法：select 後比較「一個 rAF 後」與「700 ms 後」的 `#inspector.innerHTML`。
- **O4b 完成**：7 層 microtask 改成 `afSettle(-4…-1, fn)`，順序同原本的深度；112 種選取的最終面板與 V2.10.1 相同。`inspector` 層已無任何 queueMicrotask／setTimeout。
- **O4 完成**（O4a＋O4b；O4c 複查不做，原因見清單）。
- **D11 完成**。依賴表做法：執行期涵蓋率（Playwright `page.coverage`，跑功能／電源的所有整理入口按鈕、`autoArrange()`、分層與套用、時程整理）找出從未執行的函式，再逐一 grep 引用。結論：RC4 只用 RC2／RC3 的計算函式與 `uiDraw`；`uiDraw` 最後會呼叫 `uiSyncView()` 設定舊對話框 `#uiBefore`／`#uiAfter` 的 viewBox，**D10 刪對話框時要一併拿掉這個呼叫**。RC4 只用到 `ui-label` 這個 class（L1685 的 `uiCss` 其餘樣式只給舊對話框）。
- **D10 完成**（`var uiOpen=null` 留在 L1728，L1862 設成 `v4Open`）。
- **D12 完成**（D10–D12 全部完成）。三個舊對話框的 30 個元素 id 在剩下的程式（含殼層）都沒有引用；`roStyle`／`rcStyle` 的舊對話框樣式還在（無作用，留待日後整理）。
- **第 3 節 3.2 完成**；3.1、3.3、3.5 已由 B1／B18、B15／B17、B11 涵蓋。
- **第 3 節 3.4 完成**（文字框重疊以文字本身的範圍判斷，不算內距；範例的標題與副標題外框相疊 13 px 但文字不重疊，不會誤報）。
- **第 3 節完成**（3.6：零件常用值快選；其餘兩項 V2 已有）。
- **N1 完成**（使用者在驗收時提出：左側不要列元件庫元件；分支接點已不使用）。
- **N2 完成**：程式在檔尾 `<script id="v2-fix">` 的 N2 區段（`window.afClipboard`），行號不變；中英檔案現為 10712 行。
- **N3、N5–N10 完成**；N4 複查不改（內容本來就置中，字小是畫布寬度不足，改善方向待使用者決定）。N3 第一版的自動暫存會搶走輸入框焦點，已修正。
- **P0、S1–S4 完成**：補丁改為 `legacy/patches/*.js`＋`tools/patches.mjs` 產生（見 `CLAUDE.md`「補丁管理」、`docs/patches.md`）；殼層補丁 6 個，依賴元素由 E2E `patch-anchors` 檢查。
- **A、B 完成**（起始畫面「架構圖設計」＋雙檢視預覽、範本重做：入門、01 車用電源架構、02 車用顯示控制系統）。「新增設計」的類型清單與編輯中範本視窗的檢視自動切換尚未調整，待使用者決定。
- **AD1–AD5 完成**（走查改善）。AD5：`PARTS` 開頭的 8 個 `blk_*` 項目（`cat:'blk'`、`role`、有類型的接腳），`shape()` 依 `item.role` 設定電源檢視角色。
- **AD6 完成**：`fitReadable()`（L336，接在 `fit` 之後的新函式，不是包覆層）；只有用範本建立（`closeStart(examples)` L469／L554）、範本視窗套用（L422）與新增設計（L552）使用，「適合畫面」與開啟檔案不變。
- **AD7 完成**：殼層補丁 `73-power-first.js`（殼層排好面板並放上 `.af2-arranged-mark` 後，把電源設定之前的群組移到它後面；不移動電源設定本身，輸入中不會失去焦點）。
- **AD9 完成**：`#managedDesignType` 只剩「架構圖」（value `function`）與時程（殼層另加循序圖、流程圖）；從電源檢視設計開啟視窗時預設仍選「架構圖」（L541）。N4 使用者決定不處理。
- **AD8 完成**：補丁 `74-export-legend.js`（`afExportSteps` 具名步驟 `exportLegendStep`；匯出視窗「加入線路圖例」，預設關閉，`localStorage` 鍵 `archflow-export-legend`）。AD1–AD8 全部完成。
- **E1 完成**：L10568 任何角落拖曳都是自由尺寸；L1560 格線縮放最小 2 格；L10606 起原「非自由」縮放處理器移除（留註解與空行）；`afTextDir`（L359 存檔、L389 匯出直書、`afOnResized` 直書依高度縮放）；補丁 `75-vertical-text.js`。
- **E2 完成**：`PARTS` 的 `blk_sensor`、`conn_b2b` 移除（行號不變），新增 `blk_tcon`／`blk_tddi`／`blk_sic`／`blk_gic`；連接器 `KINDS` 拿掉 b2b（舊檔的 b2b 仍可繪製）。
- **E3 完成**：`PARTS` 的 `bat`（接在 fuse 那一行後，行號不變），新欄位 `pinTypes`；`placeSymbolPins` 讀 `pinTypes`；兩腳零件 `afFlip`（對調兩端）。
- **E4 完成**：`PARTS` 新欄位 `pins3`（名稱、60×60 圖中座標、類型）；`canTurn`、`rotate`（三腳 90° 一步）、`glyphSvg`、`placeSymbolPins`（依座標旋轉換算邊與位置）、符號面板「方向」列、`partsStep` 存 90／180／270。
- **E5 取消**（使用者決定不加背對背 MOS）；同一個 commit 把 Source IC 的 OUT 改到右側（下方接腳名稱會壓到副標題）。
- **E6 完成**：`tpl_lcd` 的 `module` 改為面板外框（區域框新樣式 `panel`「粗框」、新顏色 `ink`「黑」）＋直書面板名稱＋兩顆直書 TDDI／DDI 串接；模組方塊新欄位 `free`／`vertical`／`look`、接腳第 5 欄隱藏名稱；`block()` 不再繼承原型方塊的 `afTextDir` 等欄位。舊 LCD 模組（FPC、TCON、Source／Gate、背光）已移除；`conn.grid` 改為自己放 FPC 並拉線。E1–E6 全部完成。
- **E7 完成**：`PARTS` 項目可標 `hidden:true`（`window.afLib.items` 不列出，插入與繪製照常，供舊檔使用）；殼層補丁 `76-parts-scroll.js`。**驗證**：使用者要求只驗證修改部分：`parts.blocks`、`parts.scroll`、`parts.registry`、`parts.values`、E2E `patch-anchors`、locale 與補丁檢查通過；下一次提交前請跑完整 `npm run v2:check`。
- **B19 完成**：`baseSvgExport` 不量測隱藏的數值區與元件代號。
- **X2 完成**：時程文字框外觀卡在「外觀」分頁（不是隱藏）；修正字型（L32、`apply()` L2269、字型選單）與選取中的對齊（L2182）。
- **W1 完成**：引擎補丁 `77-wire-kind-colors.js`（`window.afKindColors`；顏色存在 `model.afKindColors`，訊號線同步 `afLineDefaults.color`；面板區塊 `#v2fKindColors` 在未選取時的屬性面板）；`70-wire-legend.js` 的簽章包含顏色。
- **W2 完成**：`mountWire`（L2983）新增「線數」欄位；引擎補丁 `78-wire-multi.js`（`afDrawPost` 在 `#edges` 畫斜線與數字，`window.afSetWireLines`；存在線上的 `afLines`）。
- **V2.12.1 已發佈**（2026-11-30，使用者要求；`AF_VERSION='V2.12.1'`）。內容：X3。依使用者指示不跑完整驗證，只跑快速檢查；最後一次完整驗證是 c9ebe7c（W2 後）。
- **U1 完成**：L1876 工作區只放格線列（對齊按鈕留在多選面板）；L1882 `rfApply` 後 `mPlace()` 把 `#rfPanels` 變成按鈕下方的彈出面板（`.m-pop`），`mClose` 處理 Esc 與點外面（window 捕捉階段：畫布在 window 上攔截事件）；L1873 樣式。
- **U3 完成**：L310 接點的 pointerdown 改為 `select({type:'node',id,port})`；L329 刪除時 `selection.port` 仍只刪接點；L314 移除接點專用的舊面板分支（`ioSettings` 單獨顯示）；L1247 用 `selection.port`；`enhance()`（L3040）標亮該列並捲到可見；L2544 樣式 `.af15-port.is-focus`。
- **U2 完成**：殼層補丁 `81-tips-compact.js`（`window.afTips`）；產生器 `STATES` 與 `patch-anchors` 新增 `tips` 狀態（建立專案後、標記提示已讀之前）。
- **U4 完成**：L336 `fit` 上 52／下 70 px 邊界（圖例與縮放控制）；補丁 `32-selbar-placement.js` 障礙物加入 `.zoomtools` 與 `.af2-tips`（固定定位元素用 `getClientRects` 判斷可見）、右鍵選單開啟時隱藏選取列。黃金檔 `layout`（power、scrambled）只有 camera.y 改變 9 px，已更新。
- **U9 完成**：引擎規則就地修改：`.empty-inspector`、`.p13-hint`、`.gg-help`、`.rc-muted`、`.custom-caption`、`.add-custom-style`、自訂外觀按鈕文字色、`.p13-unit>span` 改為 ≥ 4.5:1 的灰；`.af15-hint`／`.af15-ports-hint` 12 px；補丁 `10-view-switch`（`.v2f-hint`）、`70-wire-legend`（圖例 12 px）；殼層字級用新殼層補丁 `82-type-scale.js`。字級表：10（接腳標籤）、11、12、13、14、15、18、24。
- **U5 完成**：L1917 新增方塊找空位時，`freeTextBounds()` 的文字框（四周 10 單位）也算障礙。
- **U6 完成**：殼層補丁 `83-selbar-swatches.js`（只有 CSS）。
- **U7 完成**：L10518 `syncAll` 依各接腳是否一致切換 `.af-pos-collapsed`；L10523「全部」列加「個別設定」按鈕（狀態 `window.afPinEach`）；L2544 樣式。
- **U8 完成**：L251 匯出視窗標記：解析度與勾選項移到可讀性提示之前，「匯出檔案」移到 `.dialog-body` 外的 `.export-foot`；N5 的黏貼按鈕樣式改為頁尾與 flex 版面（視窗高度不足時只有選項區捲動）。
- **U10 完成**：補丁 `60-multi-select.js`：記住多選提示文字（`multiHint`），`paintMulti` 在少於兩個方塊時若狀態列仍是這段提示就清除。
- **U11 完成**：L2544 樣式：面板第一個區塊（略過隱藏的 `.af2-arranged-mark`）不畫上框線、不留上方間距；`.p13-section` 下方內距 18→4 px、最後一個欄位不留下邊距。
- **U12 完成**：L317 畫布捕捉階段處理中鍵（`ev.button===1`）：直接設定平移拖曳並阻止選取、阻止瀏覽器自動捲動；畫布提示 `#view::after` 文字色 #61758c→#4d5f72。
- **U13 完成**：L2725 區域框標題：虛線框圖示（隱藏殼層的游標 svg）、字級 12／15 px；`.af15-swatches` 改為單列格線（9 欄平均分配、最大 22 px，自訂色的 label 對齊）。
- **U14 完成**：L317 畫布 `ResizeObserver`：尺寸改變時保持畫面中央的點不動；原本整張圖都看得到、改變後放不下時重新「適合畫面」（時程設計不處理）。評審建議的「1366 px 以下預設收合屬性面板」未做：收合會讓使用者找不到設定，改用此項處理圖面被切掉的問題。
- **完整驗證第一次失敗**：`inspector.layout`（N6）預設色票會換行，U13 改成一列後前提不成立；改為檢查不換行、標籤仍對齊（有意的行為改變）。
- **V2.13.0 已發佈**（2026-11-30，使用者要求；`AF_VERSION='V2.13.0'`）。內容：U1–U14。發佈 commit 只改版本常數與文件，跑快速檢查；完整驗證在相同程式碼（2c180f0）已通過。之後修正發 V2.13.1…，新功能發 V2.14。
- **V1 完成**：連接器模組 af41（約 L4455 起）：`afConn.rot`（0／90／180／270，順時針）；`layout` 先排直立再轉；`glyph` 外包 `<g transform>`；`decorate` 依轉向放編號與名稱（橫放時名稱直書，不會上下顛倒）；面板加「方向 ↻ 旋轉 90°」；存檔保留 `rot`。L3942 `canTurn` 與 L3959 `rotate` 把 `conn` 轉給 `afConn.rotate`（殼層的 R 與選取列「旋轉」走 `afLib.canRotate/rotate`）。
- **LCD 模組規格定案**（2026-11-30）：見 `docs/lcd-module.md`；工作項 LM1–LM5（上方清單）。尚未實作，**下一項：LM1**（等使用者說開始）。
- **V2.13.1 已發佈**（2026-11-30，使用者要求；`AF_VERSION='V2.13.1'`）。內容：V1。依使用者指示只驗元件庫相關測試（快速檢查），完整驗證未跑；最後一次完整驗證是 2c180f0（U1–U14 後）。
- **下一項**：等待使用者的新需求。
- **X3 完成**：`mountText`（L3015）不再排除時程；時程文字框不再建「外觀」卡（L2271 `mount()`，`appearancePanel` L2270 刪除）；選取文字框時隱藏「屬性／外觀」分頁與外觀區（L2277 CSS）。
- **下一項**：等待使用者的新需求。
- **V2.12.0 已發佈**（2026-11-30，使用者要求正式發佈；`AF_VERSION='V2.12.0'`）。內容：T1、T2、X1、B19、X2、W1、W2。發佈時使用者指示不跑完整驗證：發佈 commit 只改版本常數與文件，只跑快速檢查（patches --check、check:locales、pack）；最後一次完整驗證是 W2 後（c9ebe7c，內容與此版相同）。之後修正發 V2.12.1…，新功能發 V2.13。
- **完整驗證第一次失敗**：W2 在線路面板加了「線數」欄位，golden `panels.json`（功能、電源）的面板文字跟著改變；確認差異只有這個欄位後更新黃金檔（記錄於 CHANGELOG W2）。
- **下一項**：等待使用者的新需求。
- **X1 完成**：L32 樣式讀取文字框面板設的 CSS 變數；L507 `appendFreeTextExport` 匯出底色。
- **T2 完成**：`legacy/tools/gamma-tuner.html` 的「綁點 VLC」卡（`tpGrays`／`renderTP`，設定存在 `st.tp`）；`chart()` 新增 `cfg.marks`。
- **T1 完成**：工具頁面 `legacy/tools/gamma-tuner.html`；`tools/patches.mjs` 新增 `@embed`；殼層補丁 `80-gamma-tuner.js`（起始畫面小工具磚與上方工具列按鈕、工具視窗、`window.afGammaHost`／`window.afGamma`）；`20-tool-esc.js` 的 Esc 對照加入 Gamma Tuner。下一版發佈時版本號改 V2.12（新功能）。
- **V2.11.0 已發佈**（`AF_VERSION='V2.11.0'`）。之後的修正版本依第 10 節：修正發 V2.11.1…，新功能發 V2.12；開發中可改回 `V2.11.1-dev` 之類的字樣。
- **下一項**：等待使用者的新需求。
- **R1 完成**：`afOnResized`（L10602，唯一定義）改為相對基準 `n.afTextScale` 計算；縮小取較小比例、放大取幾何平均；手動改字級後以新字級為基準；被退回的調整不提示。
- **G1 完成**：連接器模組（af41，約 L4461 起）`pitch(g)`／`barW(g)`；`layout(n,g)` 在格線開啟時寫入 `afGridOffset`；`glyph`／`decorate` 依 `h/(列數+1)` 畫列；`ggNormalize`（L1492）遇到連接器改呼叫 `afConn.layout(n,g)`。已損壞的舊圖：重新套用一次格距即可修正。
- **AD10 完成**：複查後現行行為已符合（L422 的範本套用不改設計類型），只補測試固定；只有起始畫面依範本的檢視開啟（L554）。
- **V2.11.0 已發佈**（`AF_VERSION='V2.11.0'`）。之後的修正版本依第 10 節：修正發 V2.11.1…，新功能發 V2.12；開發中可改回 `V2.11.1-dev` 之類的字樣。
- **下一項**：等待使用者的新需求。
- **D13 完成**（L596、L609 刪除；L626 更正為使用中）。
- **D14 完成**。行內容檢查：`node scripts/audit/statements.mjs <行號…>`。
- **D13–D23 完成**（D13 保留 L626、D19 保留 L1214、D21 保留 L408：複查後仍在使用）。
- **M0 完成**（6.4 表）。
- **M1 完成**：功能／電源 golden 原本已有行為摘要與 SVG 匯出；新增 `saved.json`（存檔 JSON）與 `panels.json`（每個方塊與線路的屬性面板文字），`tests/golden/golden.js` 的 `savedAndPanels()`。M2–M4 必須讓這些快照不變。
- **M2 完成**：`designMode()`（L340）。`activeWorkspace` 只剩 6.4 表 W 類 16 行：289、292、340、344、346、402、405、422、423、424、470、474、547、548、550、2332。
- **M3 完成**：分頁 UI（M3a）與 `workspaces` 狀態（M3b）移除；`activeWorkspace` 只剩相容別名（殼層 `D.fn()` 讀它，`activateDesign` 設定）。存檔不再有 `cameras` 欄位。
- **B4 複查結案**（不是缺陷，見 2. 待修清單 B4 列）。
- **B5 完成**。
- **B6 完成**。
- **工具**：`npm run v2:check`（全部驗證）；`python3 scripts/audit/override-chain.py <函式名>`（DEF／SET／CAP；另需人工檢查 `.onclick=函式名` 等直接引用與載入時呼叫）。**只在 `v2:check` 結束碼為 0 時 commit。**
- **驗證方式（2026-11-30 起，分層驗證，見 CLAUDE.md「每完成一項」）**：commit 前跑快速檢查（patches --check、check:locales、pack、相關測試）；一批推送前、發佈前、改到共用核心時跑完整 `npm run v2:check`。完整驗證失敗要先修好再推送，並在此記錄原因。
- **最後通過的驗證**：V2.22.0 版本 commit e1ba156 **完整驗證**：unit＋golden 103 檔 472 個、E2E 371 個全部通過。發版前另做探索驗證（VA 系列，兩種語系 × 三個範本 × 兩種檢視、整理、互動、大型圖、.pptx），找到並修正 VA1–VA4。
  - 完整驗證（V2.16.2 發佈前）：見下一行（CR1–CR7 後；發版只改版本號，另跑快速檢查與 smoke）。
  - 完整驗證（CR1–CR7 後，85e988f）：patches、locales、pack；單元＋golden 78 個檔案 371 項（132 s）、E2E 71 項（262 s）全部通過。
  - 完整驗證（V2.16.1 發佈前）：patches、locales、pack；單元＋golden 78 個檔案 366 項（116 s）、E2E 71 項（232 s）全部通過。
  - 完整驗證（GT1–GT4 與自動切換後，0c448ec）：單元＋golden 78 個檔案 366 項、E2E 71 項全部通過（第一次 core.render-perf 高負載不穩定，重跑通過）。
  - 完整驗證（V2.16.0 發佈前）：patches、locales、pack；單元＋golden 78 個檔案 366 項（112 s）、E2E 70 項（210 s）全部通過。
  - 完整驗證（SF10–SF12、BD1–BD4、golden power panels 更新後）：patches、locales、pack；單元＋golden 77 個檔案 360 項（111 s）、E2E 70 項（205 s）全部通過。注意：`core.render-perf` 在完整驗證高負載下偶爾超過門檻（樣式重算 196–273 次／100 方塊；單獨跑 41 次，BD4 前後相同；0947dde 也有一次失敗），是既有的不穩定，不是這批造成。
  - 完整驗證（f97219e：LM13d、CN1、golden panels 更新後）：patches、locales、pack；單元＋golden 74 個檔案 347 項（115 s）、E2E 70 項（225 s）全部通過。
  - 完整驗證（9db1e60：SF5、SF7、LM13 後）：patches、locales、pack；單元＋golden 73 個檔案 342 項（129 s）、E2E 70 項（256 s）全部通過。
  - 完整驗證（171e0c9：SF3、SF4、SF6、SF9 後）：patches、locales、pack；單元＋golden 71 個檔案 331 項（124 s）、E2E 69 項（243 s）全部通過。
  - 完整驗證（發佈 V2.15.0 前）：patches、locales、pack；單元＋golden 321 項、E2E 69 項全部通過。
  - 完整驗證（788c126：SF1 合併 v2-fix AU5–AU14 後）：patches、locales、pack；單元＋golden 70 個檔案 321 項、E2E 69 項全部通過。
  - 完整驗證（SF1 後，0b7628a）：單元＋golden 69 個檔案 319 項全過；E2E 58 過 1 失敗——`type-scale`：AU4 線路清單的「起點 → 終點」10.5 px（殼層 `.navitem small`），不是 SF1 造成。修正：補丁 64 加 11 px 樣式（合併 v2-fix 後移除：AU7 已把 `.navitem small` 全面改為 11 px）；`type-scale`、`keyboard-canvas` 重跑通過，E2E 全部重跑見下一行。
  - 完整驗證（926960a，AU4 修正後）：`test:legacy:e2e` 59 項全部通過（單元＋golden 沿用上一行，修正只改 CSS）。
  - 快速檢查：SF1——patches --check、check:locales、pack；unit slide.frame（新增，中英各 7 項）、export.legend、readability、io.roundtrip、templates.zoom、golden；E2E slide-frame（新增）、export-dialog、patch-anchors、smoke。完整驗證未跑（推送前跑）。
  - 快速檢查：V1——patches --check、check:locales、pack；unit conn.rotate（新增）、conn.grid、io.roundtrip、io.validate、export.*、parts.*、golden（function 的 `panels.json` 因連接器面板新增「方向」列與 R 提示而更新）；E2E create-and-wire、context-menu、selbar、smoke。完整驗證未跑（使用者指示）。
  - 完整驗證：U1–U14 後（b3560d0）——patches、locales、pack、`test:legacy` 58 個檔案 253 項、`test:legacy:e2e` 42 項全部通過（E2E 另外執行：v2:check 的 590 秒逾時截斷在 E2E 階段）。
  - 快速檢查：U14——patches --check、check:locales、pack；unit golden、zoom／template／view／schedule 相關；E2E resize-center、floating-overlap、selbar、smoke、designs-save-reopen
  - 快速檢查：U13——patches --check、check:locales、pack；unit golden、frame／text／wire 相關；E2E swatch-row、frames-panel、type-scale
  - 快速檢查：U12——patches --check、check:locales、pack；unit core.*、golden；E2E middle-pan、create-and-wire、context-menu
  - 快速檢查：U11——patches --check、check:locales、pack；unit golden；E2E inspector-top、shell-ids
  - 快速檢查：U10——patches --check、check:locales、pack；unit core.multiselect、core.multimove、core.align
  - 快速檢查：U8——patches --check、check:locales、pack；unit export.*；E2E export-layout、export-dialog、export-and-language
  - 快速檢查：U7——patches --check、check:locales、pack；unit ports-compact、port-select、pin／port／label 相關、golden；E2E shell-ids、patch-anchors
  - 快速檢查：U6——patches --check、check:locales、pack；E2E selbar-swatches、patch-anchors、selbar
  - 快速檢查：U5——patches --check、check:locales、pack；unit core.add（新增項目，未修正前會失敗）、golden；E2E new-block-name、create-and-wire
  - 快速檢查：U9——patches --check、check:locales、pack；unit golden、wire-colors、wire-kind、parts.blocks；E2E type-scale、patch-anchors、smoke、selbar
  - 快速檢查：U4——patches --check、check:locales、pack；unit golden（含 layout 更新）、templates.zoom；E2E floating-overlap、selbar、context-menu、patch-anchors
  - 快速檢查：U2——patches --check、check:locales、pack；E2E tips-compact、patch-anchors（含新 tips 狀態）、start-screen、smoke
  - 快速檢查：U3——patches --check、check:locales、pack；unit port-select、core.pinside、power.pins、conn.grid、wire-*、io.*、export.*、golden（22 檔 89 項）；E2E create-and-wire、context-menu、selbar、shell-ids、patch-anchors
  - 快速檢查：U1——patches --check、check:locales、pack；unit conn.grid、core.align、core.multiselect、golden；E2E grid-popover、patch-anchors、shell-ids
  - 完整驗證（`npm run v2:check`）：W2 後（X2、W1、W2 一起推送前）——`test:legacy` 56 個檔案 248 項、`test:legacy:e2e` 32 項全部通過。
  - 快速檢查：X3——patches --check、check:locales、pack；`text.schedule`（改寫）、`text.style`、`schedule.*`、`tests/legacy/golden`（10 個檔案 43 項）、E2E `patch-anchors`、`smoke` 通過。
  - 快速檢查：W2——patches --check、check:locales、pack；`wire-multi`、`wire-colors`、`wire-kind`、E2E `create-and-wire`、`export-dialog`、`patch-anchors` 通過。
  - 快速檢查：W1——patches --check、check:locales、pack；`wire-colors`、`wire-kind`、E2E `wire-kind`、`patch-anchors` 通過。
  - 快速檢查：X2——patches --check、check:locales、pack；`text.schedule`、`text.style`、`schedule.*`、`tests/legacy/golden`（10 個檔案 42 項）通過。
