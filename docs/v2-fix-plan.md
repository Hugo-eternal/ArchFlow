# V2.10.1 死碼與待修清單（改回以 V2 為主體修正）

使用者決定：V2 的視覺化 UI／UX 體驗較好，改回 V2.10.1 修正，不再以 V3 取代。本文件列出 V2 的死碼（可刪除）與待修缺陷，作為之後逐步修正的依據。

- 來源：`docs/v3-audit.md`（§1 覆寫鏈、§4 死碼）、`tests/legacy/`（V2 行為測試，`QUIRK:` 與 `KNOWN_LOSS`）、V3 移植時發現並記在 `CHANGELOG.md` 的 V2 錯誤。
- 行號都是 `legacy/app.zh-Hant.html`。`legacy/app.en.html` 在約 L2361 之後多約 8 行（en 獨有的 `v147-en-text-tidy`），修改時兩份都要改。
- 死碼的判斷在盤點時已用瀏覽器實測（建立專案後檢查元素是否存在、呼叫函式看實際開啟哪個對話框）。**刪除前每一項都要再用 `tests/legacy` 確認一次**，因為之後修改可能改變行號。

## 0. 工作方式

1. 修改 `legacy/app.zh-Hant.html` 與 `legacy/app.en.html`（兩份都改），再執行 `node tools/pack.mjs` 產生 `index.html`（第 2 行是 base64，不要直接改）。
2. 驗證：`npm run test:legacy`（單元與 golden）、`npm run test:legacy:e2e`（E2E）。黃金檔只能在有意的行為修正時更新，並寫進變更紀錄。
3. 一項一個 commit，修正前後各跑一次測試。
4. V2 的 React 殼層（`af20-shell` bundle）沒有原始碼，只能改它外面的 HTML／JS／CSS，或在殼層之後加補丁層。殼層透過「點擊隱藏的 V1 按鈕」驅動引擎（audit §4.1 列出的 42 個 id），**這些隱藏按鈕不是死碼，不能刪**。

## 1. 死碼（可刪除）

### 1.1 已廢止的功能

| # | 項目 | 位置 | 證據 | 刪除風險 |
|---|---|---|---|---|
| D1 | 工作區標題（heading） | CSS L26、L28；HTML L247、L251（`#headingDialog`）；`cleanHeading`／`renderHeading`／`headingBounds`／`appendHeadingExport`／`openHeading` L458–463；`render` L310、`fit` L336、`exportSvgDocument` L390／L398、`validateDiagram` L360 中的呼叫；L1197 換成空函式 | `#headingBtn` 已不在 DOM，L240 以 CSS 隱藏 `.workspace-heading`，L1195 註明停用 | 低。舊檔若有 heading 欄位，驗證時要繼續忽略而不是報錯 |
| D2 | 隱藏的 `both` 專案類型 | `allowedWorkspace` L465、`createWorkspaceProject` L470、L2329、`acceptLoadedProject` L474、L3370、L3526；啟動畫面卡片 L246（`hidden`） | 卡片隱藏，殼層 bundle 也把它濾掉 | 低 |
| D3 | V1 雙工作區（circuit／current 分頁） | `workspaces`、`switchWorkspace`、`updateWorkspaceUI` L340–346；`#tab-circuit`、`#tab-current` | 分頁隱藏，已被多設計（`designs[]`）取代 | **中**：`activeWorkspace` 仍被大量拿來判斷「是不是電源設計」，要先把判斷改成看設計類型，再刪分頁 |
| D4 | `version: 4` 專案格式轉換 | L363、L560、L2332 | 只在載入舊檔時轉換 | **高**：刪掉後 V2 打不開 v4 舊檔。建議保留，除非確定沒有 v4 檔 |
| D5 | 時程舊銅色主題轉換 | L817–818 | 只在載入舊檔時把 amber 主題轉為自訂樣式 | 中（同 D4，影響舊檔外觀） |
| D6 | 舊圖未對齊格線的端點轉接 | `roLegacyNote` L1593–1613、`ggLegacy` L1483／L1514、L1542 | ~~只對未對齊格線的舊檔接點產生短轉接線~~ **2026-11-28 複查：不是死碼**。`roAdapters` 被 `roOptimize`（L1601）、`uiRoutes`（L1706，RC4 仍使用）與 RC3 計算（L1754）呼叫，處理所有不在格線上的端點（格線關閉時的新圖也會有）；`ggLegacy` 是「尚未啟用格線吸附」的狀態提示，也是工具列其他按鈕的插入錨點 | **不刪**。只是文字寫成「舊圖」，之後可在 B7／O2 一併改成「格線關閉／端點不在格線上」 |
| D7 | 範本綁定推論 | `afInferLegacyBindings` L971、L976 | 只在讀舊檔時推論 `archflowLocalization` 綁定 | 中（同 D4） |
| D8 | 舊接點網路拒絕載入 | L1325–1327 | 載入檢查 | 中（同 D4） |
| D9 | 版本字樣反覆改寫 | 3 個 `render` 層各自把 `.af-brand-version` 改成 V2.10.1（L1745、L1779、L1858），`archflow-v13-release-lock`（L2352–2360）定時覆寫 | 同一件事做 4 次 | 低；改成單一版本常數，同時修 B2 |

### 1.2 自動整理：RC 實驗分支的死入口

最後生效的是 RC4（`v4Open`，L1848）：方塊圖的「整理預覽」開 `v4Dialog`，時程走 `rcAutoEngine`。下列入口與對話框已經沒有任何路徑會開到：

| # | 項目 | 位置 |
|---|---|---|
| D10 | RC2 整合預覽對話框 `#uiDialog` 與 `uiOpen()` 本體 | L1681–1745 **完成**：L1687–1689、1719、1721、1723–1734、1760 刪除；`uiDraw` 不再呼叫 `uiSyncView`；保留計算函式、`uiCss`（RC4 預覽用 `.ui-label`／`.ui-leader`）、`#uiOpen` 按鈕與 `ArchFlowUnified` |
| D11 | RC3 預覽介面 `#ssPreview`、`#ssMode`、`#ssScope` | L1747–1781 **完成**：L1763–1776、L1778 刪除（保留 ss* 路線計算、`ArchFlowShared`、`layoutBtn` 提示） |
| D12 | 路線整理 `ro*` 對話框入口、`#rcPortDialog`（接點評估）、`#rcAutoDialog` 的介面 | 散在 L1560–1650 **完成**：L1577、1581、1582、1588、1600–1604、1606–1621、1645、1648（留按鈕事件）、1659、1660、1662–1666、1668–1672 刪除；保留 `roFind` 等路線計算、線路複選、`roBar`、按鈕、`ArchFlowRouteTest`／`ArchFlowRC` |

**注意**：RC2／RC3 的計算函式仍被 RC4 使用，不能一起刪：`uiCandidate`、`uiRoutes`、`uiNoOverlap`、`uiArrangeLabels`、`uiVerify`、`roGeometry`、`roLocked`、`roCurrentPaths`、`rcEndLabel`，以及時程用的 `rcAutoEngine`。只刪介面與入口。

### 1.3 被後面的層完全蓋掉的實作

V2 用「後面的程式再包一層」的方式修改函式，同一個函式最多有 37 層（audit §1）。下列各層已經沒有效果：

| # | 函式 | 已無作用的層 | 實際生效 |
|---|---|---|---|
| D13 | `render` | 596、609（**2026-11-28 已刪**）；~~626 的時程分支~~（**複查：626 仍在使用**，時程由它繪製） | 626＋648 以後各層 |
| D14 | `drawEdges` | 597、629、668 的時程分支（**2026-11-28 已刪**，整層） | 688 以後 |
| D15 | `inspector` | 599、631、647、673、693 的時程分支；797 被 844 回退（**2026-11-28 已刪**，整層） | 741 以後 |
| D16 | `exportSvgDocument` | 606、634、676、697–698 的時程分支（**2026-11-28 已刪**，整層） | 754、760 |
| D17 | `scheduleExample` | 579、620、677（**2026-11-28 已刪**） | 925 之後的包覆 |
| D18 | `axisLayout` | 618、657（**2026-11-28 已刪**） | 685＋722 |
| D19 | `autoArrange` | 378 本體、~~1214~~、1647、1736、1771（**2026-11-28 已刪**；1214 不是死層，它是 `rcAutoEngine`） | 1850＋1214 |
| D20 | `projectData` | 361 本體、520（被 555 整個取代）（**2026-11-28 已刪**） | 555 起 |
| D21 | `workspaceExample` | L602 的時程範例分派層：L907 存了 `afOriginalExample` 卻從未呼叫（**2026-11-28 已刪**；L408 保留，L424 載入時會呼叫） | 907 |
| D22（**2026-11-28 已刪**） | 時程輔助函式舊版 | `scheduleTask`、`taskHeight`、`graphBounds`、`graphAutoFit`、`storeWorkspace`、`allowedWorkspace` 的舊定義（L619、721、689、692／736、547、548 被取代） | 取代後的版本 |
| D23 | `openScheduleTemplates` | L751（按鈕在 L765 移除）、L769（被 861 取代）（**2026-11-28 已刪**） | 861 |

刪除方式：一次刪一層，刪完跑 `test:legacy` 與 `test:legacy:e2e`。這是風險最低、也最能減少日後「改了沒效果」的部分。

### 1.4 換成空函式的舊功能

| # | 項目 | 位置 |
|---|---|---|
| D24 | 舊接點修復與轉角分支：`repairJunctionGeometry`、`drawBranchCorners`、`beginCornerBranch`、`afNormalizeSharedBranches`、`splitAtCorner` | L1109、L1305、L1306、L1304；被換成空函式或 `return 0`，`splitAtCorner` 沒有任何呼叫者 |

刪除時要連同呼叫端一起刪，不能只刪定義（呼叫端仍會呼叫空函式）。

### 1.5 沒有用的欄位

| # | 欄位 | 情況 |
|---|---|---|
| D25 | `review` | 只有讀取（L308，加上的 `.review-tag` 被 CSS L14 隱藏）與驗證（L359），沒有任何地方設定它，五種範例存檔都沒有此欄位 |
| D26 | `ioConfig` | 電源設計的接腳槽位（L451–456），V2.4 之後接腳改用接腳表格管理；**刪除前要先用測試確認它是否仍影響畫面** |

### 1.6 英文版獨有的程式

| # | 項目 | 位置 |
|---|---|---|
| D27 | `v147-en-text-tidy` | en L2361–2368，只存在英文版。要嘛兩份都保留，要嘛把它的修正併入共用程式後刪除，讓兩份結構一致 |

## 2. 待修清單（V2 缺陷）

### P1：會遺失資料或存錯資料

| # | 缺陷 | 位置／證據 | 修正方向 |
|---|---|---|---|
| B1 | **存檔後重新開啟會遺失資料**：功能／電源設計文字框的 `align`、`background` 遺失；**時程設計的文字框全部消失、外觀 `theme` 被清除** | `validateDiagram`／`projectData` 的層沒有保留這些欄位；`tests/legacy/unit/io.roundtrip.test.js` 的 `KNOWN_LOSS` 鎖定現況 | 在驗證與存檔的最後一層補上這些欄位；修好後把 `KNOWN_LOSS` 改成空集合 |
| B2 | 存檔的 `applicationVersion` 是 `'1.8-rc4'`，不是 V2.10.1 | L1057 寫入後被 L1471…L1857 依序覆寫；測試 `QUIRK: saved applicationVersion is 1.8-rc4` | 單一版本常數（同 D9） |
| B3 | 超過 8 MB 的檔案只顯示「載入失敗，原專案已保留。」，專屬訊息被外層 loader 蓋掉 | L563 | 讓外層 loader 顯示帶有原因的錯誤 |

### P2：功能結果錯誤

| # | 缺陷 | 位置／證據 | 修正方向 |
|---|---|---|---|
| B4 | 時程「含頭尾」天數規則完全沒有作用 | L624 把 `scheduleLabel` 換成 `intervalState(e).label`；測試 `QUIRK: scheduleLabel ignores the inclusive counting rule` | **2026-11-28 複查：不是缺陷**。`inclusive` 是已退役的規則：L633 在每次載入時把 `scheduleRules.count` 設回 `difference`，介面也沒有任何地方能設定它，所以使用者不會遇到。只把測試改成記錄目前行為；若要「含頭尾」功能，需另做設定介面（新功能，V2.12） |
| B5 | 零件數值把所有 k／M 補成 kΩ／MΩ（晶振 `32.768k` 變成 `32.768kΩ`） | `normValue` L4268 | 只對以歐姆計的零件補 Ω，其他零件依單位補（例如晶振補 Hz） |
| B6 | 時程的「專案內容」分組標題寫成「功能方塊」 | 時程版 `updateExplorer`（L775）沿用 HTML 的「功能方塊」分組標題（L248） | 時程時顯示「任務」 |
| B7 | 格線關閉時，失效的手動路徑原樣保留並顯示為錯誤；格線開啟時才改回自動繞線 | `fullPath` 與格線層（L1591 前後） | 兩種模式一致：未鎖定的線改回自動繞線 |
| B8 | 繞線用畫面量到的方塊大小（例如高 267.094），不是存檔的 `w`／`h` | 格線關閉時的繞線 | **2026-11-28 複查：不照原方向修**。格線關閉時 `n.h` 只是 CSS `min-height`，方塊會被內容撐高（實測：存檔 160、畫面 168.188；電源範本 120 → 134.188），用存檔尺寸繞線會讓線穿過方塊下緣。目前用畫面尺寸才與使用者看到的一致；格線開啟時 `ArchFlowGridSize` 已用存檔尺寸（`ggNormalize` 會把尺寸對齊內容）。若要消除小數與字型差異，正確做法是在格線關閉時也把 `n.h` 更新為內容高度（取整），會改變存檔，列為之後的選做 |
| B9 | 中文版與英文版判斷「載入失敗」訊息的規則不同 | L563（audit §3.2 第 1 項） | 統一成同一套規則 |
| B10 | 方塊標題長度沒有上限 | 測試 `QUIRK: does not cap block title length` | 設上限（例如 200 字） |
| B11 | 新增方塊一律放在畫面中央，常疊在既有方塊上 | `$('#add').onclick` L327 | 從中央往外找最近的空位（**2026-11-28 已修**：實際生效的是 L1907，原本已避開重疊，但只往右下找；改為四周最近空位） |

### P3：體驗與可讀性

| # | 缺陷 | 位置／證據 | 修正方向 |
|---|---|---|---|
| B12 | 屬性面板分好幾層延遲改寫（最多 4 層 microtask 加 4 個 timer），會閃動，也有時序造成的錯誤 | `inspector` 後期各層的 `enhance()`（audit §1.4） | 把延遲修補改成同步一次產生；風險高，建議最後做、分多步 |
| B13 | 電源量測的單位文字對比約 3.6:1（`#6f84a0` 在 `#f0f5fc` 上），低於 4.5:1 | 量測帶 CSS | 加深單位顏色 |
| B14 | 說明寫「雙擊線段可插入直角繞線」，實際上雙擊是行內改名 | 說明文字 L251 | 改說明文字 |
| B15 | 匯出檔名固定為 `circuit-architecture.svg`／`current-architecture.png` | 匯出程式 L399 起 | 改用「專案名 - 設計名」（**2026-11-28 隨 M7 完成**，L565） |
| B16 | 小工具視窗沒有「關閉」按鈕，也不能按 Esc 關閉 | `af2-tool-scrim` | 加關閉按鈕與 Esc（要在殼層外加補丁層）（**2026-11-29**：實測工具標題列本來就有「×」；已補 Esc，見 `v2-fix` 補丁區） |
| B17 | 匯出 SVG 從畫面 DOM 複製樣式，必須有畫面才能匯出 | `exportSvgDocument` | **完成**（範圍調整）：匯出檔本來就把顏色、線寬、字型寫成屬性，缺的是符號 `currentColor` 的 `color`，已補上；位置與換行仍量測畫面 |
| B18 | 開檔驗證會默默略過或修補錯誤資料（未知欄位、超出範圍、指向不存在接腳的線、重複 id） | `validateDiagram` | **完成**：狀態列告知「已自動修補 N 處」（被換成預設或截斷的值；拒絕開檔的錯誤與未知欄位不計） |

## 3. 可從 V3 帶回 V2 的改進（選做）

V3 已經做好、而且不影響 V2 介面風格的功能。要帶回需要另外移植成 V2 的寫法，每項都要個別評估：

1. 存開檔不遺失資料的完整驗證規則（對應 B1）。**已由 B1、B18 涵蓋**。
2. 方塊「依連線排列接腳」以外的接腳表改進：改接腳所在的邊時，重新平均分配並清掉該接腳線路的手動路徑。**完成**（L1238 無格線、L1563 格線＋`ggRespace`）。
3. 匯出不依賴 CSS 的 SVG（對應 B17）與匯出檔名（對應 B15）。**已由 B15、B17 完成**。
4. 可讀性檢查加入「沒有合法路徑的線路數」與「重疊的文字框數」。**完成**（L442 `readabilityIssues`）。
5. 新增方塊與零件避開既有內容（對應 B11）。**已由 B11 完成**。
6. 時程總覽、零件數值常用值清單、線路標註手動固定等，V3 已補齊的 V2 半成品功能。**評估完成**：時程總覽（V2 L3430，未選取時顯示總天數、狀態統計、里程碑、需注意事項）與線路標註手動固定（`afLabelMark`，整理預覽可固定標註位置）V2 本來就有；零件常用值是登錄表有資料但沒有任何程式使用 → 已補上（屬性面板「標示」欄下方的快選按鈕，L4085）。插入時不自動填預設值是 V2.3.3 的刻意設計，保留。

## 4. 建議順序

已併入第 7.1 節（加入合併功能方塊／電源架構與維護優化後的整體順序）。

## 5. 決定紀錄

| 日期 | 決定 |
|---|---|
| 2026-11-27 | 在 `v2-fix` 分支修 V2；V3 暫停，保留在 `v3-refactor`；`CLAUDE.md` 改為 V2 修正流程 |
| 2026-11-27 | 合併功能方塊與電源架構採**方案 A**（第 6 節） |
| 2026-11-27 | **刪除**開舊檔用的轉換程式 D4–D8（v4 格式、舊銅色主題、未對齊格線轉接、範本綁定推論、舊接點拒絕載入）。之後這些舊檔無法再開啟或外觀改變，記入 `CHANGELOG-V2.md` |
| 2026-11-27 | 修正版版本號 **V2.11**；之後的版本管理交給 Claude（規則見第 10 節） |
| 2026-11-27 | 元件庫之後會再新增模塊 → 元件庫改成容易擴充（第 9 節） |
| 2026-11-27 | 修復區域框（第 8 節） |
| 2026-11-28 | F7：套用整理預覽後，區域框**依框內方塊重新貼合**；並請針對區域框做易用性優化（第 8.1 節） |

## 6. 合併「功能方塊設計」與「電源架構設計」

### 6.1 V2.10.1 現況

兩者其實是**同一種圖**（方塊、接腳、線路、接點、文字框、區域框的資料結構相同），差別都靠「目前是哪個工作區」在程式各處分支：

| 面向 | 怎麼分的 | 位置 |
|---|---|---|
| 判斷依據 | 設計類型 `function`／`power` 對應 V1 的工作區 `circuit`／`current`，存在全域變數 `activeWorkspace` | L470、L474（建立／載入）、L547–550 |
| 分支數量 | `activeWorkspace` 出現在 43 行、64 處（其中 `==='current'` 25 處）；`type==='power'` 9 處；另有 `afFunctionMode()`（L1235）、`isFn()`（L3876）兩個各自的判斷函式 | 見 6.4 盤點 |
| 接腳模型（**最大差異**） | 功能方塊：接腳陣列由使用者自由管理（L1241「Function blocks own their port arrays」）。電源架構：仍用 V1 的「槽位」模型 `ioConfig`（輸入／輸出各幾個、位置 .25／.5／.75），每次重繪 `normalizeSlots()`（L451）依槽位**新增或刪除接腳** | `ioConfig` 出現在 16 行；`normalizeSlots`、`cleanIO`、`setIO`、`ioSettings` L451–456 |
| 欄位 | 電源方塊多「電源角色、電壓、電流、效率」；電源線多「電壓、電流」，線名提示不同（電源軌／支路名稱 vs 訊號名稱／匯流排標籤） | `currentNodeFields`、`currentEdgeFields`、`edgeLabel` |
| 預設值 | 電源檢視新方塊角色 `converter`、新線 `kind: power` 且有箭頭 | L319、L1913 附近 |
| 呈現 | 線色、選取色、方塊外觀、說明文字、狀態列名稱、匯出檔名（`current-architecture`／`circuit-architecture`） | 多處 |
| 功能落差 | 零件庫（被動元件、符號、連接器、LCD）只在功能方塊（殼層 `D.fn()`、`afFunctionMode`）；電壓色帶、負載警告只在電源 | L1235、L3876、殼層 bundle |
| 範本與殼層 | 兩組範本（`AF.variants`／`AF.power`）；React 殼層的啟動卡片、設計圖示、`managedDesignType` 選單都寫死兩種類型（無原始碼） | L966、L538、bundle |

使用者面的問題：同一套系統要畫兩張圖、兩邊不同步；功能圖不能直接標電壓；電源圖不能用零件庫；電源方塊的接腳會被槽位規則改掉。維護面的問題：每個功能都要想「兩個工作區各要不要」，64 處分支散在 30 幾層覆寫裡。

### 6.2 方案比較

| 方案 | 做法 | 優點 | 風險／成本 |
|---|---|---|---|
| A. 只合併引擎、保留兩種類型（**建議**） | 檔案格式與殼層都不動，設計仍是 `function` 或 `power`；但引擎只有一套：所有 `activeWorkspace` 分支收斂到一個 `designMode()`，電源也改用功能方塊的接腳模型，零件庫與電壓標註兩邊都能用。再加一個「切換為電源檢視／功能檢視」指令，**就地改設計類型**（資料相同，只換呈現與預設值），一個復原步驟 | 不改存檔格式、舊檔照開；殼層無原始碼也不用改；使用者得到「同一張圖兩種看法」 | 中：電源接腳模型要遷移（`ioConfig` → 接腳陣列），要以測試確認舊電源檔開啟後圖面不變 |
| B. 完全合併成一種類型（V3 的做法） | 檔案只剩 `function`＋`view` 欄位；載入時把 `power` 轉成 `function`＋`view: power`；啟動畫面與殼層只剩一張卡 | 概念最單純 | 高：存檔格式改版，舊版 V2 打不開新檔；殼層寫死的類型、圖示、範本清單都要用補丁層改（沒有原始碼） |
| C. 維持現狀，只同步功能 | 兩邊各自補功能 | 改動最小 | 分支只會越來越多，不解決維護問題 |

**建議 A**：維護面的好處（一套引擎）與使用者面的好處（同一張圖切換看法）都拿到，又不冒存檔格式與殼層補丁的風險。日後若真的要 B，A 做完後只剩「格式與殼層」這一步。

### 6.3 方案 A 步驟（每步一個 commit，跑 `test:legacy` 與 `test:legacy:e2e`）

| # | 步驟 | 驗收 |
|---|---|---|
| M0 | 盤點：把 43 行 `activeWorkspace`、9 處 `type==='power'`、16 行 `ioConfig`、`afFunctionMode`、`isFn`、殼層 `D.fn()` 逐一分類（資料預設／欄位／呈現／匯出／範本／殼層），寫成 6.4 的表 | 每一處都有分類與處置 |
| M1 | 加 golden：功能與電源範本各一組「載入 → 存檔 JSON」與「匯出 SVG」快照，作為之後重構的基準 | 新測試通過 |
| M2 | 單一判斷：新增 `designMode()`（回傳 `function`／`power`，由目前設計類型決定），所有分支改呼叫它；刪掉 `afFunctionMode`、`isFn` 的重複判斷 | M1 快照完全不變（純重構） |
| M3 | 拿掉 V1 工作區（D3）：`workspaces`、`switchWorkspace`、`updateWorkspaceUI`、`#tab-circuit`／`#tab-current`；`activeWorkspace` 只剩相容別名或完全移除 | M1 快照不變 |
| M4 | 電源接腳模型遷移：電源方塊改用功能方塊的接腳陣列與接腳表；載入舊電源檔時，把 `ioConfig` 已產生的接腳原樣保留、`ioConfig` 不再用來增刪接腳；`normalizeSlots`、`setIO`、槽位版 `ioSettings` 刪除（D26 隨之解決） | 舊電源範本與測試檔開啟後，接腳位置、線路、圖面與 V2.10.1 相同（M1 快照；`ioConfig` 欄位可在存檔時移除，需記錄） |
| M5 | 功能互通：零件庫、連接器、LCD 在電源設計也可用；電壓／電流標註在功能設計可選擇顯示（預設不顯示，維持現有外觀） | 兩種設計都能插入零件；功能圖的 golden 不變 |
| M6 | 「切換檢視」指令：功能方塊 ⇄ 電源架構就地切換（改設計類型、保留全部資料、一個復原步驟），放在設計選單與指令面板（殼層外的補丁層）；新方塊與新線的預設值跟著目前類型 | 切換兩次回到原狀；資料不遺失；E2E 測試 |
| M7 | 收尾：說明文字、狀態列、匯出檔名依類型統一處理；更新程式地圖與本文件 | 全部測試通過 |

### 6.4 分支盤點表（M0，2026-11-28）

範圍：`legacy/app.zh-Hant.html`，排除殼層 bundle（L5300–10379）；D4–D23 清理後的行號（刪除的行留空，行號不變）。
數量：`activeWorkspace` 39 行 57 處、`type==='power'` 8 行、`ioConfig` 16 行 27 處、`afFunctionMode()` 8 行、`isFn()` 14 行（另有 `isPower()` L3802）。殼層 bundle 的 `D.fn()`、啟動卡片、設計圖示、`managedDesignType` 選單寫死兩種類型，依方案 A 不動。

分類代號：**W** V1 工作區機制、**J** 判斷函式、**D** 新物件預設值、**F** 屬性面板欄位、**R** 呈現（文字、顏色、標籤）、**E** 匯出、**T** 範本／命名、**P** 接腳模型（`ioConfig` 槽位）、**K** 設計類型本身（保留）。

| 行 | 片段 | 類 | 處置 |
|---|---|---|---|
| 289、292 | `typeof activeWorkspace!=='undefined'` 時呼叫 `updateWorkspaceUI`／`updateExplorer` | W | M3：改成直接呼叫或移除守衛 |
| 340 | `let activeWorkspace='circuit'` | W | M3：移除；需要時由 `designMode()` 推得 |
| 344 | `switchWorkspace`（分頁切換） | W | M3：刪除（D3） |
| 346 | `updateWorkspaceUI`：`body.workspace-current`、分頁 active、`#modeTitle`、`#workspaceNote` 文字 | W＋R | M3 刪分頁；`workspace-current` class 改由 `designMode()` 設定（CSS 依賴此 class）；文字 → M7 |
| 402、405、424 | 新專案／初始化時重設 `workspaces` 與 `activeWorkspace='circuit'` | W | M3 |
| 422、423 | V1 範例對話框（依工作區選範例與說明） | W＋T | M3：確認殼層「範本」不經過這裡後刪除 |
| 470、474 | 建立／載入專案：`type==='power'?'current':'circuit'`，`allowedWorkspace` | W | M2／M3：改為設定目前設計並呼叫 `designMode()` |
| 547、548、550 | `storeWorkspace`／`allowedWorkspace`／`activateDesign` 在設計與工作區之間同步 | W | M3：設計狀態只存在 `designs[]` |
| 2332 | 開檔失敗還原快照存 `activeWorkspace`／`workspaces` | W | M3：快照只存 `designs`、`activeDesignId` |
| 1235 | `afFunctionMode=()=>activeWorkspace==='circuit'&&!isSchedule()` | J | M2：改成 `designMode()==='function'` |
| 3802 | `isPower()` | J | M2：改成 `designMode()==='power'` |
| 3876 | `isFn()`（零件庫模組） | J | M2：改成 `designMode()==='function'`；M5 放寬為「非時程」 |
| 314 | 線路面板：電源線多 `currentEdgeFields`；線名提示「電源軌／支路名稱」vs「訊號名稱／匯流排標籤」 | F | M2；M5 視需要讓功能圖也可選顯示 |
| 1952 | 功能方塊面板補強層（`activeWorkspace!=='circuit'` 時略過） | F | M2 |
| 1998、2060 | 電源方塊面板（量測、負載）層 | F | M2；M5 |
| 2951 | `mountPorts`：電源時用槽位式接腳 UI | F＋P | M4：電源改用功能方塊接腳表 |
| 319 | 新線預設 `kind:'power'`、`arrow:true`（電源） | D | M2；M6 依目前類型 |
| 327、1913 | 新方塊：電源時 `role:'converter'`、電壓電流欄位、`ioConfig` | D＋P | M2；M4 拿掉 `ioConfig` |
| 1342 | 新方塊樣式預設色（電源綠、功能藍） | D＋R | M2 |
| 349 | `edgeLabel`：電源線標籤附電壓／電流 | R | M2；M5 |
| 353 | 分割線時清除電流（電源） | D | M2 |
| 368 | 量測預設顯示（電源顯示電壓／電流） | R | M2；M5（功能預設不顯示） |
| 393、434 | 選取色、預設強調色（電源 `#b45309`、功能 `#1d4ed8`） | R | M2 |
| 452 | 接腳提示文字「鎖點」vs 接腳名稱 | R＋P | M4（電源也顯示接腳名稱） |
| 2053 | `appendMetrics`：電源量測帶 | R | M2；M5 |
| 399 | 匯出檔名 `current-architecture`／`circuit-architecture` | E | M7（＝B15：專案名－設計名） |
| 549、554 | 設計選單類型名、新設計預設名 | K | 保留 |
| 966、970 | 範本名稱與翻譯依設計類型 | K | 保留 |
| 3370、3517、3542 | 範本說明／命名依目前類型（`activeWorkspace==='current'?'power':…`） | T | M2：改用目前設計的 `type` |
| 1229、1241、1256–1258、1264、1277、1287 | `afFunctionMode()` 守衛：多接腳管理、加接腳、依連線排列、接腳標籤 | P | M2 換判斷；M4 電源也走同一套（守衛改成「非時程」） |
| 3979–4284（`isFn()` 13 處） | 零件庫：清單、插入、拖放、符號旋轉、線上加分支 | P＋F | M2 換判斷；M5 電源也可用 |
| 359 | 驗證保留 `ioConfig:cleanIO(...)` | P | M4：存檔時移除（記錄於變更紀錄） |
| 451、455、456 | `normalizeSlots`、`setIO`、槽位版 `ioSettings` | P | M4：刪除（D26） |
| 922 | V1 範例設定 `ioConfig` | P | M3／M4（範例若已不可達則隨 M3 刪除） |
| 1353、1912 | 新增方塊時重設／建立 `ioConfig` | P | M4 |
| 2926–2927 | `ensureIO`：範本方塊補 `ioConfig` 給接腳管理器 | P | M4：接腳管理器改讀 `ports` 後刪除 |
| 3348 | 範本套用時 `delete n.ioConfig` | P | M4：刪除後不需要 |
| 4031、4035、4491、4606、4611 | 零件／連接器／LCD 插入時設定 `ioConfig` | P | M4 |

**M0 結論**：W 類 15 行全部可在 M3 移除（前提是 M2 先讓其他類別改讀 `designMode()`）；P 類 24 行是 M4 的範圍；K 類保留；F／R／D／E／T 類在 M2 只換判斷式，行為不變（M1 快照保護）。

## 7. 整體維護優化

V2 難維護的根源與對策，依「效益／風險」排序：

| # | 問題 | 對策 | 時機 |
|---|---|---|---|
| O1 | **中英兩份檔案幾乎相同**（各 2.8 MB），每個修正都要改兩次，容易漏改；目前只有 7 處結構差異（audit §3） | 先加檢查工具 `tools/check-locales.mjs`：把兩份檔案的字串抽掉後比對結構，有差異就失敗（容許清單＝audit §3 的 7 處），每次提交前跑。之後評估改成「單一原始檔＋翻譯表，打包時產生兩份」 | 立即（檢查工具）；中期（單一原始檔） |
| O2 | **覆寫鏈過深**（8 個主要函式共 167 層，例如 `inspector` 37 層、`render` 31 層），改一個行為要找對層 | 先刪死層（第 1.3 節），再對每個主要函式「攤平」成一個定義：以 M1 類的 golden 快照確認攤平前後輸出相同。順序：`projectData`（14 層）→ `exportSvgDocument`（11）→ `drawEdges`（24）→ `validateDiagram`（28）→ `render`（31）→ `inspector`（37） | 第 1 節之後，一個函式一個步驟 |
| O3 | 新修正又加一層包覆，鏈只會更長 | 規則：v2-fix 的修改**直接改原定義或攤平後的定義**，不再新增包覆層；真的需要補丁（例如殼層行為）時集中在檔案末端一個 `v2-fix` 區塊，用具名函式 | 立即寫進 `CLAUDE.md` |
| O4 | 屬性面板用 microtask／timer 延遲改寫 DOM（B12），閃動又有時序錯誤 | 在 O2 攤平 `inspector` 時一併改成同步產生 | 隨 O2 |
| O5 | 用「暫時把 `commit` 換成空函式」控制復原步驟（L1348、L1648、L3564） | 加一個明確的 `batch(fn)`：在裡面的多次修改只記一個復原步驟，失敗時還原 | O2 之前或同時 |
| O6 | 殼層靠點擊隱藏按鈕驅動引擎，id 一改殼層就壞 | 加測試：audit §4.1 的 42 個 id 都存在且可點；改 HTML 前先跑 | 立即 |
| O7 | 測試只鎖住現況，缺少「功能有沒有壞」的覆蓋 | 每修一項就補 `tests/legacy` 測試；M1 的 golden 快照涵蓋五種設計 | 持續 |
| O8 | 發佈流程手動（改 legacy → pack → 測試） | `npm run v2:check` 一次跑：locale 結構檢查（O1）、pack、`test:legacy`、`test:legacy:e2e`；之後可接 CI | 立即 |

### 7.1 建議的整體順序

1. 立即的保護網：O8、O6、O1（檢查工具）、O3（規則）。
2. P1 資料遺失（B1–B3）。
3. 刪死碼：第 1.2、1.3 節。
4. 合併引擎：M0–M3（純重構，快照不變）。
5. P2 缺陷（B4–B11）。
6. 合併功能：M4–M7。
7. 攤平覆寫鏈：O2（含 O4、O5）。
8. P3 與選做。

## 8. 區域框（V2.4.0 `af40`，L4294–L4460）修復

2026-11-27 在瀏覽器實測 V2.10.1（建立「入門方塊圖」，用命令列「區域框」畫框、改名、拖曳、復原、存檔、匯出）：

| # | 問題 | 實測結果 | 修正方向 |
|---|---|---|---|
| F1 | **移動被拒絕時仍顯示「已移動」** | 拖曳名稱標籤，讓框內方塊會壓到別的方塊時，引擎拒絕（「未套用，原圖已保留：方塊不重疊…」），框與方塊都回到原位，但區域框隨後用「已移動區域框與框內 1 個項目。」蓋掉拒絕訊息，使用者以為移動成功 | `up()` 只在 commit 真的成功時通知；失敗時保留引擎的原因，拖曳中就預覽「會重疊」 |
| F2 | **選取區域框時屬性面板顯示「未選取」**，專案內容清單也沒有區域框 | 框只有自己舊樣式的浮動列（改名／線型／顏色／貼合內容／刪除），和 V2.10.1 的選取快捷列、屬性面板不一致 | 屬性面板加「區域框」：名稱、線型、顏色、貼合內容、刪除、框內項目數；專案內容加「區域框」分組；浮動列改用 V2.10.1 快捷列樣式 |
| F3 | 新增一個框要復原兩次 | 「畫框」與「命名」各記一步 | 畫框＋命名合成一步（O5 的 `batch`） |
| F4 | 畫完框後狀態列仍顯示「在畫布上拖曳畫出區域框…按 Esc 取消。」 | 提示沒有清掉 | 結束繪製時清除提示 |
| F5 | 框線常穿過方塊 | 畫框不會對齊內容；「框內」以方塊中心判斷，邊框可能切過方塊中間 | 放開滑鼠時，若有方塊被框線切過，自動擴大到完整包住（或提示「貼合內容」）；選取方塊後新增區域框時直接框住選取（同 V3） |
| F6 | 無法用鍵盤選取或操作區域框 | 只能用滑鼠點名稱標籤 | 專案內容清單可選取；Tab 可聚焦標籤；方向鍵移動 |
| F7 | 「整理預覽」移動方塊時區域框不跟著 | 待確認（框不參與整理） | 確認後：整理後框依框內成員重新貼合，或整理時把框內成員當成一組 |
| F8 | 匯出時框名稱的標籤是從畫面上的元素量位置 | 框不在畫面上（例如切換設計後）時可能缺標籤 | 匯出改用資料計算標籤位置 |

每項一個 commit，補 `tests/legacy` 測試（E2E：畫框、改名、移動成功／被拒、復原一步、存開檔、匯出含框）。

### 8.1 區域框易用性優化（使用者要求，2026-11-28）

在瀏覽器實際操作後找出的問題：

| # | 問題 | 改善 |
|---|---|---|
| F9a | 選取或拖曳區域框時，看不出哪些方塊會一起移動 | 選取／拖曳時，框內方塊以框的顏色加上外框標示 |
| F9b | 移動會被拒時只有框線變色，不知道撞到哪個方塊；警告只在狀態列 | 把會撞到的框外方塊標成紅色外框，並在框的名稱標籤旁顯示「會重疊」 |
| F9c | 拖曳角落縮放仍會切過方塊（F5 只處理畫框） | 放開角落時同 F5：擴大到完整包住被切過的方塊 |
| F9d | 屬性面板只寫「框內 N 個方塊」 | 列出框內方塊名稱，點一下選取該方塊 |

## 9. 元件庫可擴充（之後會新增模塊）

V2.10.1 新增一個零件要改**至少 6 個地方，而且中英兩份檔案都要改**：`ITEMS`（L3902，名稱、分類、前綴、預設值、常用值、關鍵字）、`IC` 圖示（L3878）、`GLYPH` 電路符號（L3925 起）、`SIZES`／`SYM_SIZE` 尺寸、`placeSymbolPins` 寫死的接腳名稱（例如二極體 A／K）、`normValue` 的單位表（L4268）。模組範本（目前只有 LCD）還有自己的插入程式。

| # | 步驟 | 內容 |
|---|---|---|
| L1 | 單一登錄表 | 每個零件／模塊一筆資料：`id`、分類、中英名稱、前綴、預設值、常用值、單位、關鍵字、清單圖示、電路符號、尺寸、接腳定義（名稱、邊、類型）。上述 6 處改成讀這張表 |
| L2 | 模塊（多方塊範本）也進登錄表 | 例如 LCD 模組：要插入的方塊、接腳、連線、區域框以資料描述，插入程式共用 |
| L3 | 登錄表檢查測試 | 每筆都有圖示與符號、id 不重複、接腳合法、中英名稱齊全、常用值經 `normValue` 後不變 |
| L4 | 新增零件說明文件 | `docs/parts-library.md`：新增一個零件或模塊要填哪些欄位、如何預覽、如何跑測試 |
| L5 | 兩種設計都能用 | 與 M5 合併：電源架構也能插入零件與模塊 |

做 L1 之前要先完成 O1（中英結構檢查），避免兩份登錄表不一致；O1 的長期方案（單一原始檔）完成後，登錄表只需維護一份。

## 10. 版本管理

- 目標版本 **V2.11**。版本號只存在一個常數（B2＋D9），存檔、畫面、匯出都讀它。
- 開發中顯示 `V2.11-dev`；第 7.1 節的 P1、區域框、合併功能方塊／電源架構與元件庫擴充完成並通過人工驗收後發佈 **V2.11.0**。之後的修正發 V2.11.1、V2.11.2…；有新功能時發 V2.12。
- `CHANGELOG-V2.md` 依版本分節（`## V2.11.0` …），每項寫 V2.10.1 行為、新行為、對應測試。
- 發佈時：更新版本常數與變更紀錄、`node tools/pack.mjs` 產生 `index.html`、跑完整驗證、提交；是否打 git 標籤與合併到預設分支，發佈時再向使用者確認。

## 進度與交接

### ★ 接手指南（2026-12-10 VS6 精簡；換帳號／新 session 先讀這節）
舊的逐日紀錄（2026-11-26 – 2026-12-10，188 則）原文在 `docs/archive/v2-fix-handoff-2026-11-26_2026-12-10.md`，要查某項為什麼這樣做時再搜尋（例：`grep -n "KD11" docs/archive/*.md`），不必整份讀。

**現況**
- 最新發佈 **V2.22.0**（2026-12-12：AX7 可編輯 PowerPoint、RT 繞線、AX1–AX6、RT5、DC 死碼清理、VA 發版前驗證修正；發版 PR Hugo-eternal/ArchFlow#25）。前一版 V2.21.1 已由 PR Hugo-eternal/ArchFlow#24 合併到 `release`（ff70b52）。
- **VS 系列**：VS1–VS39 完成（VS7 稽核總項持續開著；稽核範圍列在 VS7 底下，新稽核先看那裡）。
- **RV／CT／DV 系列（2026-12-11，`/code-review`）**：完成，推到使用者指定的 **`v2-fix-review`** 分支（已隨 V2.21.1 發佈）。
- **RT 系列（2026-12-12，自動配線離方塊一格）**：RT1–RT4b 完成（`ggFind`／`ggRoute`／`ggCompute`、整理預覽 `uiRoutes`；同源線共用主幹）。golden `layout`、`power` 有更新（見封存檔）。
- **DC 系列（2026-12-12，使用者「程式死碼修復」）**：用 `AF_COVERAGE` 覆蓋率（`tools/coverage-report.mjs`）找出從未執行的函式，再逐一確認到不了才刪：DC1（`#add` 處理鏈 5 層 → 1 層）、DC2（RC2 繞線殘留，`uiRoutes` 只剩一個定義）、DC3（V1 目前工作區）、DC4（舊時程小工具）、DC5（停用的時程外觀面板）、DC6（`afExtraFontFields`）、DC7（沒人用的除錯介面）；引擎兩份各少 26 行。行為不變。剩下約 550 個未執行函式多半是到得了但沒測到（清單 DC 段落）。
- **AX 系列（架構圖設計優化，使用者 2026-12-12）**：AX1–AX6 完成（補丁 `78b`～`78f`）；**AX7 可編輯 .pptx 完成**（AX7a–e，補丁 `79c-pptx-export.js`，`window.afPptx`；每個方塊連同接腳名稱是一個群組、線是折線、符號與 LCD 是 SVG＋PNG 圖片、投影片框或 16:9、字型照版面與字體、只限架構圖；比對工具 `node tools/pptx-check.mjs`）。AX8（小地圖）不做。RT5 已修。
- **AQ 系列（架構圖完整稽核，2026-12-13）**：只讀稽核完成，AQ1–AQ38（P0 3、P1 9、P2 12、P3 14）寫在清單「架構圖完整稽核」；**全部等使用者挑選**，標「（決定）」的要先問。紀錄 `docs/archive/aq-audit-2026-12-13.md`。
- **最後通過的驗證**：V2.22.0 版本 commit e1ba156 **完整驗證**：unit＋golden 103 檔 472 個、E2E 371 個全部通過。發版前另做探索驗證（VA 系列，兩種語系 × 三個範本 × 兩種檢視、整理、互動、大型圖、.pptx），找到並修正 VA1–VA4。 之後 2026-12-13 AQ 稽核時跑了一次 `AF_COVERAGE` 完整驗證（程式未改）：unit＋golden 全過、E2E 370／371（`svg-fonts` AU5 逾時：四個子代理同時開瀏覽器，E2E 381 s；單獨重跑 22.8 s 通過）。

**下一步**：等使用者從 AQ 系列挑選要修的項目與順序（建議 P0 的 AQ1–AQ3 → 不需決定的 P1 AQ4–AQ10）。V2.22.0 發版 PR Hugo-eternal/ArchFlow#25（`v2-fix` → `release`）等使用者合併（未打 git 標籤）。AX7 尚未用真正的 PowerPoint 開過，等使用者試開回饋。

**待使用者決定**（清單中標「等使用者」的區段，未經同意不要做）
- AQ 系列要修哪些、順序；以及 AQ2 上限值、AQ3 數量上限、AQ11、AQ12 支援規模、AQ14、AQ18、AQ20、AQ22、AQ32、AQ38。
- AX7：使用者用 PowerPoint 試開 `tools/pptx-check.mjs` 產生的檔案後的回饋（群組拖曳、字型替換、SVG 圖片）。AX8 小地圖不做。
- SF2 多頁投影片框；SF8 匯出量字級工具（使用者：先不要做）。
- DR1 工具頁半像素字級、DR2 工具頁共用小工具 `_kit.js`、DR3 RSI「Project Name」未翻譯、DR4 匯出座標隨縮放有次像素差、DR5 四種匯出對話框不一致（清單「整體設計審查」區段）；顏色統一（使用者：先放著）。
- （2026-12-11 複查）「外部稽核建議」、「功能方塊優化」FB9–FB11、「編輯區程式方向」已在 2026-12-07 由使用者全部決定（做完、不做或刪除），沒有待決定的項目。

**交接寫法**：本節只放現況、下一步、待決定、最後通過的驗證與工具備註，維持約 3 KB；每項的驗證細節與稽核紀錄追加在 `docs/archive/` 當期封存檔的檔尾（目前 `v2-fix-handoff-2026-12-10_2026-12-11.md`），不要累加在本節。

**工具備註**
- `/impeccable`、`/ui-ux-pro-max` 是已安裝的 skill；評審報告存 `.impeccable/critique/`、`.impeccable/audit/`（不提交），發現項目要抄進本文件清單。
- 驗證（2026-12-11 實測，4 核心）：unit＋golden 約 135 s、E2E 約 190 s（235 個），兩段 CPU 都 87–94% 忙碌，所以減少等待不會縮短完整驗證。開發中用 `npm run v2:check -- --changed`（改到引擎也會自動挑測試；`--changed --dry` 只列出），輸出預設精簡（`--verbose` 逐項）。E2E 用 `settle(page)` 等畫面穩定，不要再加固定 `waitForTimeout`。
- 找死碼：`AF_COVERAGE=<目錄> npm run v2:check` 記錄每個頁面跑過哪些函式（`tests/helpers/coverage.js`，平常不啟用），再 `node tools/coverage-report.mjs <目錄> --out 報告.md` 列出全部測試都沒跑過的引擎函式（行號、大小、名稱在檔內其他出現次數；`--layers` 列重複定義而有一層沒跑過的名稱）。沒跑過不等於死碼（可能只是沒測到的介面路徑），刪前要讀呼叫端。
- 提案圖用 Playwright 截圖時要注入 `index.html` 第 3 行的 `AF_FONT_CSS`（同 `tests/helpers/load-app.js` 的 `withFont`）。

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
- [ ] AQ10 整理預覽「逐條改善」在車用範本套用後，3 條 3V3 線經過 MCU.PWM 接腳並沿 MCU 邊走 80 單位，VBAT 名稱出現 3 次、PWM 多一條斜引線，圖面檢查仍「沒有需要處理的項目」（「整理線路」與其他範本為 0）。修：`uiVerify`／`uiCandidate`（L1689–1690）把「經過其他網路的接腳」「沿方塊邊超過一格」列為不可套用或高成本；圖面檢查加「線經過別的接腳」；套用後同名名稱交給 AX2 去重。golden `layout` 可能更新
- [ ] AQ11（決定）.pptx 與投影片框外的方塊：框外有方塊時會問「只匯出框內／改匯出整張圖」，但 .pptx 一律照框大小輸出，框外方塊落在投影片外，兩個選項結果相同（`88-slide-export-guard.js`、`79c` `pptxPlacement`）。要決定 .pptx 選「整張圖」時怎麼做（建議：照非框模式縮放到 16:9）
- [ ] AQ12（決定）大圖效能：100 方塊／300 線、格線開時每次編輯頁面卡 35–73 秒（render 70 s、方向鍵一格 73 s、復原 38 s），格線關 6–42 秒；100／150 約 2–4 秒；50／75 在 1 秒內。剖析：`ggFind` 17.3 s、`cuts` 8.6 s、`ggRoute` 2.7 s（`ggCompute` L1506 每次幾何改變重算整張圖，修正輪約 O(E²)）；`78c` 線名避讓每個候選重量文字框，480 方塊時一次 2.5 s。做法候選：修正輪時間預算、只重繞受影響的線、閒置時分段重算先畫舊路線、78c 快取文字框尺寸。要決定支援的規模與可接受延遲（與 AQ3 一起）

**P2 體驗、匯出細節**
- [ ] AQ13 新拉的線在補上線條格式之前就進了復原紀錄：電源檢視拉線 → 復原 → 重做後多出箭頭，存檔變 `arrow:true`，換 session 開又消失。原因：L319 建立的線沒有 `afLineFormat`，L320 先 `commit()`；`lineFormatDefaultsStep`（L1378）用 `uxSeen`（L1345，依 id）判斷已補過。修：建立時就帶 `uxDefault(kind)`，補格式改看有無 `afLineFormat`（新線維持現在畫面上的無箭頭）
- [ ] AQ14（決定）兩個已相連的接腳可再拉一條完全重疊的線，沒有提示、圖面檢查不列（AX6 要 3 條以上），匯出也有兩條。選項：拒絕並選取既有的線／允許但在圖面檢查列「重複的線」
- [ ] AQ15 線路名稱壓在別條線上（車用範本剛建立就有，兩語系各寬度：PWM✕3V3、3V3_AON 貼著 VBAT 與分岔點；PMIC 的 AVDD／AVEE／VGH／VGL 各夾在兩線之間碰到上一條）。`78c-label-avoid.js` 只避方塊與其他名稱。修：把非本網路的線段算進重疊成本、名稱靠近自己的線；圖面檢查加「名稱靠在其他線上」。golden power／layout 名稱位置可能變
- [ ] AQ16 右鍵選單超出視窗：1366×768 在畫布下半部按右鍵，選單底部到 843，「複製」「刪除」看不到（單選、多選、中英）。`33-context-menu.js` L23–31 插入項目後沒有重新定位。修：插入後量位置往上移或限高＋ E2E
- [ ] AQ17 選取線路後在它的轉角把手上按右鍵，出現畫布選單而不是線路選單（L2102 `rc48-corner-handle` 蓋在線上）。修：把手上的右鍵轉給該線
- [ ] AQ18（決定）多選後按右鍵，選單混入只作用於一個方塊的項目（編輯名稱、新增接腳、依連線排列接腳）；執行後畫面仍多選、但按 Delete 只刪 1 個。選項：A 多選時隱藏單一方塊項目、標題改「N 個方塊」；B 保留但註明並先清除多選（S3 的既有設計）
- [ ] AQ19 按 Ctrl+Z 後殼層的「已刪除 1 個方塊［復原］」提示還在，再點會復原更前一步（例如一次移動）。殼層提示，用補丁在 undo／redo 後關閉，或只在堆疊頂端仍是那次刪除時可用
- [ ] AQ20（決定）新增第二個方塊時兩塊只隔 80 單位：接腳名稱擠成「OUT VIN」、連到 IN 的線沿 VIN 的高度走到前一格才轉上，看起來接到 VIN；新增後畫面把第一個方塊推出左緣。建議：新方塊間距 ≥ 兩側接腳名稱寬＋兩格（約 160）、`ggFind` 把非端點接腳的外伸一格設高成本、新方塊在畫面內時不平移（間距是預設值，要問）
- [ ] AQ21 整理預覽左窗「原圖」沒有經過 AX1–AX3（線名重複、疊字「VBAT 3V3_AON」、斜引線），指標「交叉 5、標註衝突 3」偏高，畫布的圖面檢查是 0。修：原圖用畫布目前的 SVG 或同一套標籤處理（core.arrange、frames F7 預期可能要調整）
- [ ] AQ22（決定）預設匯出「PPT 2560×1440（放滿）」最小字 11.1 pt 並出現「字太小」警告，同一張圖用投影片框 1:1 是 13.0 pt；圖只佔頁寬約 79%。疑似 `pageExportDocument`（L438）以含外圍空白的 viewBox 計算再加 3% 頁邊。改「放滿」的計算會改變預設匯出（golden）
- [ ] AQ23 .pptx 線路圖例超出投影片上緣約 5.6 pt（`79c` L400 假設四邊留 48 px，`74-export-legend` 讓上方多 32）
- [ ] AQ24 直書方塊（`75-vertical-text`）在 .pptx 變成橫排：`pptxBlock` 沒處理旋轉，`bodyPr` 沒有 `vert`

**P3 小問題與可維護性**
- [ ] AQ25 匯出對話框存 JSON 的檔名固定 `archflow-project.json`（L396），「儲存 JSON」（L472）用專案名稱；改成同一套規則
- [ ] AQ26 格線模式拖曳方塊中按 Ctrl+Z：`ggDragging`（L1535–1540）握著舊物件，放開後位移消失；拖曳中按 Delete 會刪掉方塊。修：keydown（L334）與 `undo`／`redo` 在 `drag`／`ggDragging`／`groupDrag` 時直接返回
- [ ] AQ27 名稱截斷把表情符號切半（L288 `slice(0,200)`、L291 `slice(0,40)`、`cleanLabel`）→ 存檔 `"\ud83d"`、.pptx 顯示 �；改依字元截斷
- [ ] AQ28 連續新增接腳時間距越來越大（10 個 h=200、50 個 1170、70 個 3190、99 個 6530；平均每個 20 → 66 px），是 AQ2 很快超過 3000 的原因
- [ ] AQ29 `70-wire-legend.js:10` 的「沒變就不重建」`if(…)return;` 跟註解黏在同一行，被當成註解，每次重畫都重建圖例
- [ ] AQ30（疑似）`76-parts-scroll.js:10` 監看整份文件所有 style 變更，拖曳、平移時一直觸發（只讀程式，未量測）
- [ ] AQ31 游標還在方塊上時按 Esc，I2C 線名被 `dedupeLabels`（L3052–3066）當成與接腳同名而藏起，移開也不回來；選取時出現「I2(VDD」疊字（匯出不受影響）。修：只因 hover／選取顯示的接腳名稱不算，或 pointerleave 時重算
- [ ] AQ32（決定）英文用詞不一致：工具列 Tidy preview、對話框 Organize preview／Organize routes；狀態列「power view」小寫
- [ ] AQ33 英文 1366 寬「未儲存的變更」只剩 24 px 橘點，只有瀏覽器 title；改用 data-tip
- [ ] AQ34 768 高的視窗開整理預覽，指標卡被底部動作列蓋住（捲動高度 865／可見 653）
- [ ] AQ35 從元件庫加入 LCD 模組後畫面整個移到新元件、原圖不在畫面上；快捷列按鈕叫「標示」，一般方塊叫「名稱」
- [ ] AQ36 新增接腳並改名為 VIN 後，狀態列仍是「已新增 IN1」
- [ ] AQ37 投影片框開再關後，縮放 79% → 76%、圖移位
- [ ] AQ38（決定）1024 寬開車用範本時右側方塊在畫面外而沒有提示（AD6 開啟縮放下限的取捨）

**沒有測試的路徑**（覆蓋率；修到相關項目時順便補）：非格線線段拖曳（`moveSegment`、`insertDogleg`，見 AQ1）、`junctionInspector`、`afAddFunctionPort`、線路電壓電流面板（L1430–L1435）、LCD 連接器分頁 `lcdCnTab`、`lcdRemapPins` 原地改名、背光數值欄與腳位 textarea 按鍵、88 的「整張圖」選項、86 緊湊排列的手動路徑、62 靠右對齊與水平置中。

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

### 整體設計審查（CT／DR 系列；使用者 2026-12-11：「整體設計」也要審查，包括流程圖、時序圖、架構圖；**顏色統一先放著（太花 token），對比問題可以修**；推到 `v2-fix-review`）
量測（2026-12-11，1440×900）：架構圖、流程圖、上電時序、專案時程四個編輯畫面的 HTML 文字對比全部 ≥ 4.5:1（只有裝飾用的「/」與縮放三角）；SVG 圖面文字與小工具頁另有下列不足。
- [x] CT1 EDID Generator：頁尾 #687685（灰底 4.26:1）→ muted-ink #5F6C77；CEA 填充位元組 #B4BEC9（1.88:1）→ hint-ink #607386。測試：`edid-layout.spec.js` CT1
- [x] CT2 RSI BOM Converter：來源列號與「列」欄標題 `--faint` #97A2AD（2.3–2.9:1）、「BOM 檢查」數量徽章白字（3.64:1）、「沒有料號」分隔列白字 #6C8EBF（3.36:1，只改畫面，Excel 輸出不變）。完成：列號 #4F5B66（灰底列也 ≥ 4.5）、表頭「列」#DCE4F0、徽章與規則測試徽章底 #8A5A16（深銅）、分隔列 #4A6A9A；都寫在重做頁的樣式區（原版樣式表不動）。測試：`rsi-bom-format.spec.js` CT2
- [x] CT3 Pattern Generator：腳本編輯器行號 #9AA8B6（2.22:1）→ muted-ink #5F6C77（行號欄底 #F3F5F8 上約 4.9:1）。測試：`tool-windows.spec.js` CT3
- [x] CT4 架構圖（功能檢視）：電源線名稱（例「3V3」）跟著線 35% 透明（約 1.9:1）；線保持淡，名稱改成可讀。完成：`71-view-emphasis.js` 名稱不再降透明度，淡化時改 hint-ink #607386（inline `!important`，因引擎 `.netlabel` 的 fill 是 `!important`），回到強調檢視時還原線色。測試：`view-emphasis.test.js` CT4
- [x] CT5 上電時序：軌名下方的電壓／上升時間 #7A8694（3.57:1）、壓縮區段說明（3.57:1）、「可能回落」80% 透明（約 3.7:1）。完成：補丁 `49h-seq-svg-contrast.js`（frameSrcFix，同 AC2）：三處文字（另含「運作中」）改 muted-ink #5F6C77，「可能回落」去掉 fillOpacity；箭頭、圓點等非文字維持 #7A8694；匯出同一個 SVG。測試：`contrast-fixes.spec.js` CT5
- [x] CT6 上電時序表：「在圖上隱藏這一列」「隱藏這個標籤」眼睛圖示平時 50–55% 透明（約 2:1，控制元件需 3:1），只有滑鼠移到該列才完整；鍵盤與觸控看不清。完成：補丁 `49i-seq-eye-contrast.js`（frameSrcFix）平時 80%（約 3.4:1，灰底列 3.2:1），該列有鍵盤焦點時同懸停完整顯示；「已隱藏」紅色不變。測試：`contrast-fixes.spec.js` CT6
- [x] DV1 開啟儲存的專案（JSON）時用「適合畫面」的一般縮放，和從範本建立的同一張圖不同：專案時程 1280×720 開成 49%（卡片 11–12 px 字約 6 px，UX5 說的不可讀），架構圖 70%（AD6 下限 75%）。完成：引擎開啟專案處（L562）`closeStart()` → `closeStart(true)`，與範本一樣用 `fitReadable`。golden `layout`（存檔裡的 camera .7066→.75）與 `power` 匯出（文字座標的次像素差異、外框高 620→619）因開啟縮放改變而更新。測試：`open-zoom.spec.js` DV1
- [x] DV2 切換語言時縮放與位置被重設：引擎本來就把 camera 帶到新語言（`reviewCamera`，L1033 還原），但開機程式十處 `requestAnimationFrame(fit)`（L613–L900）在下一格把它蓋掉（時程 125% → 49%），而且還原當下畫布比殼層建好後高，L317 的縮放保持中心會再移 61 px。完成：session 多存畫布大小 `reviewView`；還原處用 ResizeObserver 在畫布第一次有尺寸時（在那些 fit 之後、L317 的觀察者之後）放回 camera，依尺寸差的一半校正（與 L317 一致）。測試：`open-zoom.spec.js` DV2
- [x] DV3 專案時程甘特：太短放不下文字的色條（例：範本「規劃」5 天，週刻度 45 px）把「5 天」放在色條後 6 px，而往下一個任務的箭頭在色條後 7 px 轉彎，線穿過「5」。完成：`57-schedule-gantt.js` 有後續箭頭時外側標籤從 13 px 開始（里程碑不變）。測試：`schedule-gantt.spec.js` DV3
- 設計審查其他發現（**等使用者**，未經同意不做）：
  - DR1 小工具頁字級：EDID／RSI／Hex／Pattern／Gamma 都有半像素字級（11.5、12.5、13.5、10.83 px）與 17／22 px。VS7（2026-12-10）列為「不處理」的理由是頁面原始碼在殼層 bundle 內；TL1 起都已是 `legacy/tools/` 的原始檔，理由不再成立，可逐頁改回字級表（11／12／13／14／15／18／24）。
  - DR2 小工具頁共用小工具：toast、複製（含後備）、下載、時間戳記、確認框在 EDID、RSI、Hex、Gamma 各寫一份（行為略有不同，例如複製失敗的提示）；可抽成 `legacy/tools/_kit.js` 由產生器嵌入各頁。
  - DR3 RSI BOM Converter 的「Project Name」標籤在中文介面沒有翻譯（它是寫進 Excel 的欄名，可改成「專案名稱（Project Name）」）。
  - DR4 匯出座標隨縮放：匯出 SVG 的座標是從畫面量的（文字與方塊位置 ÷ 縮放），所以同一張圖在不同縮放下匯出，數字有次像素差異，40% 以下外框可差 1 px（power golden：0.4 → 620，0.5 以上 → 619）。要改得動匯出管線（`exportSvgDocument`），屬共用核心
  - DR5 四種匯出對話框各是一種設計（2026-12-11 截圖比較）：架構圖＝下拉選單＋可讀性估算＋右下「取消／下載」；上電時序＝「要放在哪裡」卡片＋分段按鈕，下載與複製在左欄、沒有取消；專案時程＝下拉選單、沒有可讀性估算、尺寸寫在左欄；流程圖＝單選卡片＋1×/2×/3× 分段，遮罩只蓋編輯器框架（上方列沒變暗）。統一要改版面與互動，屬設計決定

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

### 投影片框（使用者 2026-12-02 要求：畫布上顯示實際簡報大小的框，匯出到簡報時知道比例）
- [x] SF1 投影片框：未選取時的面板「投影片框」開關＋比例（16:9、4:3、A4 橫向／直向、自訂 cm）；框依內容自動貼合（與匯出的頁面擺放相同）；標籤顯示尺寸與投影片上的最小字（pt）；匯出視窗多「投影片框」版面並預設選取；「適合畫面」包含整個框；存於 `model.afSlide`，一個復原步驟
- [x] 發佈 V2.15.0（2026-12-02，使用者要求；完整驗證通過）
- [ ] SF2（待使用者決定）多頁：一張圖分成多個投影片框，各自匯出
#### 投影片上的字偏小（使用者 2026-12-02 回報：開投影片框後，輸出到 PPT 等報告的設計都偏小；先檢討，待使用者決定方向）
實測 V2.15.0（投影片框 16:9，匯出頁面「投影片框」）：
| 圖 | 投影片上最小字 | 方塊名稱 | 方塊佔投影片寬／高 |
|---|---|---|---|
| 入門方塊圖（4 方塊） | 8.9 pt（接腳、線名、功能名稱） | 13.7 pt | 64%／51% |
| 01 入門電源樹（5） | 7.8 pt（數值） | 14.1 pt | 90%／52% |
| 02 車用顯示器（10） | 5.5 pt（數值） | 10 pt | 92%／65% |
| 單獨 LCD 模組 | 9.5 pt（SYNC）、IC 名 9.8 pt | 面板名 16.3 pt | 32%／67%（放大上限 3 倍） |
原因：① 投影片框「隨內容貼合」，畫布 px 對應投影片 pt 的比例每張圖都不同，畫的時候看不出實際字級；② 預設字級小（新專案方塊名稱 20 px、其他 13 px，數值再小 2 px）；③ 標題與方塊之間的大片空白、3% 頁邊佔掉高度（入門圖方塊只佔 51% 高）；④ 框標籤與匯出檢查只量方塊名稱與接腳，數值、線名、區域框名、LCD 模組文字沒量，門檻 10 pt；⑤ 實際簡報頁還有標題列，貼進去的圖通常只佔內容區（約 85%×75%），會再縮小。
**完整評估（2026-12-02，impeccable optimize 前置；依此調整項目內容與順序）**
- 投影片框現在是「隨內容貼合」：`slideRect`（85）與 `pageExportDocument`（L441）都用 `min((W−2m)/w,(H−2m)/h,3)`，所以圖越小放越大、越大縮越小，畫布 px 對投影片 pt 沒有固定比例。固定框只要在這兩處多一個上限 `s0 = 頁寬 px ÷ 框寬 pt`（1 px＝1 pt）：內容放得下時照 1:1，放不下時照舊縮小並在框上警告。改動小，但 `pageExportDocument` 是匯出管線 → 完整驗證。
- 1 px＝1 pt 下，預設字級已是方塊名稱 20 pt、接腳／線名／功能名稱 13 pt、數值標籤 11 pt，都過門檻。**不放大預設字級**（原 SF5 改寫）：放大只會讓更多圖超出框而被縮小。真正的瓶頸是圖太寬（02：1760 px 對 960 pt 的框），要靠 SF9。
- 入門範本的大片空白來自範本本身：標題文字固定放在 y=−70／−34（L3366），方塊從 y=180 開始。SF6 改成依方塊最上緣放標題，不必動匯出管線；說明文字 11 → 13 pt。
- 匯出 SVG 的文字沒有分類 class（方塊名稱、功能名稱、數值都是無 class 的 `text`），SF3 以字級量全部文字、回報最小的那一段文字內容；方塊名稱另用 model 量。
- SF9 採「空白帶壓縮」：沿 x、y 各找出沒有任何方塊／文字框投影到的空白帶，壓到 max(格距倍數 40 px, 穿過該帶的線名寬＋24 px)。單調映射保證方塊順序不變、不會重疊；分支接點、文字框跟著同一個映射；手動繞線清除後重新配線；區域框用 `afFrames.refitAfterLayout`。一個復原步驟。
- LCD 模組文字低於設計規範（腳位編號、摘要 9 px，DESIGN.md 禁止低於 10 px）：LM13a 一併把 100% 的基準調為編號 10、腳位名 11、CN 名稱 12、摘要 10 px。
- **新順序**：SF3 → SF4 → SF6 → SF9 → LM13a → LM13b → LM13c → SF5 → SF7 → SF8。

- [x] SF3 量測完整：框標籤與匯出檢查改量匯出 SVG 裡所有文字（含數值、線名、區域框名、LCD 模組），回報最小的類別；門檻改為內文 12 pt、方塊名稱 16 pt（數值 10.5 pt）
- [x] SF4（使用者 2026-12-02 決定：固定）固定尺寸投影片框：框不再隨內容縮放，而是固定 1 px＝1 pt（16:9＝960×540 px），畫布上的字級就是投影片上的 pt；內容超出框時標示並建議緊湊化或拆頁（SF2）。保留現行「貼合內容」為另一個選項
- [x] SF5（評估後改寫）投影片可讀一鍵修正：不改預設字級；檢查結果依原因給動作——超出框 → 緊湊化方塊＋緊湊排列（SF9）；字小於門檻 → 算出倍數放大文字（`afScaleText`）再量一次
- [x] SF6（評估後改寫）範本標題貼齊內容：標題與說明依方塊最上緣放（不再固定 y=−70），說明 11 → 13 pt；匯出頁邊不動
- [x] SF7 內容區比例：投影片框多「16:9 內容區（扣標題列）」選項，或自訂 cm 的常用值，符合實際貼進簡報的大小
- [x] SF9（使用者 2026-12-02 以 optimize 要求執行）緊湊排列：實測方塊只佔圖面外框 35–36%（入門、02），其餘是方塊之間的間距與繞線；現有「緊湊化」只縮方塊（面積 −21%～−34%），不移動方塊，所以圖的寬只少 2–4%。新增「緊湊排列」：保持方塊上下左右順序與連線，把欄距／列距縮到線名與接腳需要的最小值，一個復原步驟；可接在「緊湊化」之後自動執行
- [ ] SF8（使用者 2026-12-02：先不要做）驗證工具：把匯出的 PNG／SVG 放進 .pptx（python-pptx）再用 LibreOffice 轉圖量字級，作為 E2E 以外的實際驗收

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

### 驗證加速、省 token 與 UI／UX 修正（使用者 2026-12-10：約 5 小時自動執行；不加新功能，只修現有 UI／UX；直接在 `v2-fix` 提交）
基準（2026-12-10，4 核心容器）：E2E 196 項 160 s（4 workers，CPU 約 87% 忙碌）；unit＋golden 92 檔 424 項 143 s（6 workers，CPU 約 94% 忙碌）。兩段都受 CPU 限制：減少固定等待不會縮短完整驗證，只有減少實際運算（開 App 次數、啟動成本）或少跑不相關的測試才有效。開頁約 0.8 s CPU（解壓 74 ms、HTML 與腳本約 300 ms、起始畫面後方的 render 約 200 ms）。
- [x] VS1 E2E 輪詢與「等畫面穩定」：`expect.poll` 預設間隔 100/250/500/1000 ms 改為 20/50/100/100/250 ms（helpers.js 統一設定）；新增 `settle(page)`（app 文件 200 ms 內沒有 DOM 變動，最多 1.5 s），取代 `createProject` 的固定 800 ms 與 22 處固定等待。順帶修正 8 個時程 spec 的潛在時序錯誤：建立後「等焦點離開專案名稱」的輪詢其實沒有等到任何事（焦點從未到過專案名稱），只靠預設 100 ms 的第一次重試；`schedule-stream` 在改動前單獨以 1 worker 執行即會失敗（面板在輸入後重建）。開發中單跑 6 個常用 spec：22.4 s → 19.0 s；完整驗證時間不變（CPU 滿載）。
- [x] VS2 單元測試共用 App：同一檔內預設語系的 describe 共用一個頁面（frames 10→1、io.validate 3→1、lcd.backlight 3→1、slide.frame、slide.fix、router.findpath、power.pins 2→1；共少 15 次開頁）。vendor 的兩組會互相影響（工具頁 iframe 逾時），維持各自開頁。單檔：frames 38 s → 24 s；完整 unit＋golden 151 s（基準 144 s，誤差內，CPU 滿載）
- [ ] ~~VS3 E2E 測試副本預先解壓原始碼~~（評估後不做：每次開頁只省約 74 ms CPU，完整 E2E 約 2–3 s；且 E2E 就不再走正式檔的解壓路徑）
- [x] VS4 `v2:check --changed` 改到引擎時自動找相關測試：每個改動行去掉相同的前後綴，取所在函式名稱（`function x(`、`x=function`、`x=()=>`）及改動處的 camelCase／`af`／`v2f` 名稱與 `af*-`／`v2f-` class；排除 JS／DOM 內建名稱與 8% 以上測試檔都提到的通用名稱，再選出提到這些名稱的測試。`--changed --dry` 只列出會跑哪些。以過去 commit 回推：KD12 → 9 個時程／事件 spec（含當時跑的 schedule-events、schedule-events-edit）、KD6 視窗 → 7 個、V2.18.2 → 14 個
- [x] VS5 `v2:check` 預設用 dot 輸出（每項一點，失敗時印完整報告）；`--verbose` 回到逐項列出。通過時的輸出從約 700 行降到數十行（agent 讀回的 token 約少 90%）
- [x] VS6 交接封存：接手指南的 188 則逐日紀錄（約 98 KB）原文搬到 `docs/archive/v2-fix-handoff-2026-11-26_2026-12-10.md`，接手指南改為約 2.5 KB（現況、下一步、待使用者決定、工具備註）；CLAUDE.md 的 session 開始步驟與驗證說明同步更新（只讀接手指南、`--changed` 引擎對應、`--dry`、`--verbose`、`settle`、實測耗時）
- [ ] VS7 `/impeccable` audit＋`/ui-ux-pro-max:design-system` 檢查，列出問題後逐項修正（每項一個 commit；需新功能或黃金檔變更的列為待決定）
  - 稽核方式（2026-12-10）：U9 的字級／對比探針加上目標尺寸 < 24 px、無名稱控制項、文字被裁切，掃過起始畫面、架構圖（範本、車用顯示器；選方塊、選線路、電源檢視、匯出）、專案時程（甘特／時間軸／清單／事件）、上電時序、流程圖、魚骨圖，1440×900 與 1024×768 各一次，所有 frame 都掃。編輯器本身已乾淨（U9 的 `type-scale` E2E 只檢查編輯器）；問題都在它沒檢查到的畫面。無頁面錯誤。
  - [x] VS7a 起始畫面字級不在字級表：標題 21 px、品牌字 23 px、步驟標題與小工具標題 13.5 px、類型名稱與工具名稱 14.5 px、說明 12.5 px（DESIGN.md「The One Scale Rule」）
  - [x] VS7b 編輯器中 `type-scale` 沒掃到的字級：匯出對話框關閉鈕 ✕ 16 px、多選時屬性面板標題（`::after`）14.5 px
  - [x] VS7c 對比不足 4.5:1：專案時程上方日期範圍 4.22、屬性面板未選分頁「外觀」4.35
  - [x] VS7d 流程圖／上電時序／魚骨圖工具框：字級 12.5／20／26 px；上電時序「上電」標籤 2.60:1、魚骨圖「新增分支」2.18:1
  - [x] VS7e 色票按鈕 16–20 px，小於 24 px 最小目標（WCAG 2.5.8）：方塊配色、選取列色票、上電時序色票；先確認間距例外是否成立，不成立才放大點擊範圍（外觀不變）。**使用者 2026-12-11 選 A**：屬性面板寬度不足 264 px（1024 寬視窗）時，8–9 個色票的列改成兩列（9 個 5＋4、8 個 4＋4），色票 22 px、間距 26 px；較寬時維持 U13 的一列（20 px、間距 24 px）。框線顏色等 4 個色票的列不變
    - 實測（只量測，未改程式）：選取列方塊配色 18 px、1440 寬時屬性面板線路色票 20 px、上電時序色票 16 px，中心距都 ≥ 24 px（24 px 圓不相交），**符合間距例外**。
    - **唯一不符**：視窗 1024 寬時屬性面板（239 px）的線路顏色 10 個色票縮到 17 px、中心距約 21 px。U13 決定「8 色＋自訂一列」（`inspector.layout` 測試把關）；標籤旁只剩 187 px，一列放 10 個不可能達到 24 px 間距。→ 列入「待使用者決定」：A 窄面板時改為 5＋5 兩列（每格 20 px、間距 ≥ 24，需改 `inspector.layout` 的一列預期）；B 維持一列（接受窄視窗下 21 px 間距）。
  - [x] VS8 `/ui-ux-pro-max:design-system` token 漂移檢查（只量測）：六個畫面（起始、架構圖含選方塊、專案時程、上電時序、流程圖、魚骨圖）所有可見文字的實際顏色 34 種，對照 DESIGN.md 色票。主介面幾乎都落在 token 上（body-ink 166 處、muted-ink 132、secondary-ink 52、blueprint-ink、hint-ink 距離 0–8）；偏離的集中在殼層內嵌的流程圖／魚骨圖編輯器（#22313F、#5A6B7D、#5B6B7C 等，與最近 token 差 6–17，肉眼難辨）與少數引擎單點（埠提示 #61758A、時程分組 #4F6175）。全部 ≥ 4.5:1（VS7 測試把關）。**不改**：差異看不出來，改殼層 srcdoc 要逐字串 frameSrcFix，成本與風險大於收益；技能的 `validate-tokens`（禁止寫死色碼）不適用於沒有原始碼的殼層與 3 MB 單檔引擎。
  - [x] VS9 英文版介面稽核（同 VS7 探針，英文、1440／1024）：文字層面乾淨（只剩隱藏標籤與停用按鈕）；探針不看表單控制項，另量輸入框與選單：1024 寬英文版接腳列方向選單顯示「Botto」、名稱欄「UAR」，且選單 12.5 px（兩語系都不在字級表）。已修，見 CHANGELOG。專案內容搜尋框英文 placeholder「Search tasks or com…」被截，屬文案長度，未改（之後若改文案再處理）。
  - [x] VS10 表單控制項掃描（兩語系 × 1440／1024 × 六個畫面）：字級已全在字級表；英文版應用列 1440 寬以下截掉專案名稱與設計名稱（中文版用「New project」這種名稱時也會），已修，見 CHANGELOG。上電時序表 1024 寬「控制訊號 ↑」「Signal ↑」類型選單與長的觸發條件被截，列為 VS11。
  - [x] VS11 上電時序表在 1024 寬時類型欄（74 px）放不下「控制訊號 ↑」／「Signal ↑」（修正時另發現英文版數值欄 3.3／1.8／1.5 也被截，一併處理）
  - 浮層稽核（2026-12-10，兩語系 × 1440／1024：設計選單、新增設計、指令面板、小工具、快速鍵、元件庫、格線、版面與字體、範本、整理預覽、右鍵選單）：
  - [x] VS12 選單與對話框字級：選單分組標題與指令面板分組 11.5、面板列 13.5、快速鍵表標題 16、元件庫名稱 12.5、小工具分組 11.5、字體縮放按鈕 12.5 px
  - [x] VS13 元件庫說明（4.28、「Buck 降壓」3.84）與底部提示 4.13、格線資訊 4.30、範本對話框（編號 3.13、型號提示 3.17、說明 4.23–4.43、10 px 標籤）對比與字級
  - [x] VS14 整理預覽對話框：十多處文字 3.2–4.3:1、10 px 指標標籤、17 px 標題
  - 小工具視窗稽核（2026-12-10，六個小工具 × 1440／1024，兩語系）：
  - [x] VS15 Gamma Tuner「複製」按鈕在載入數據前沒有文字（無無障礙名稱）；Pattern Generator 分組標題後的數量 #8193A6（白底 3.2:1）
  - 鍵盤焦點稽核（2026-12-10，Tab 走過起始畫面、架構圖編輯、匯出對話框、專案時程、上電時序、流程圖、魚骨圖，共約 230 個可聚焦元素）：
  - [x] VS16 魚骨圖畫布可用鍵盤聚焦（方向鍵、Delete），但 `.canvas{outline:none}` 蓋掉頁面的 `:focus-visible` 外框，看不出焦點在畫布上（WCAG 2.4.7）；其餘元素都有可見焦點
  - 文字截斷稽核（2026-12-10，五種設計 × 中英 × 1024／1440，含內嵌編輯器）：只有英文 1440 寬搜尋框提示以省略號收尾（VS10 的取捨，不處理）。稽核中發現：
  - [x] VS17 開著專案時程切換語系（App 會帶著專案重新啟動）時，補丁 59h 在啟動當下就畫任務清單，`typeof evActive` 碰到 59i 尚未初始化的 const 而拋錯；補丁共用一個 IIFE，所以 59i 之後的補丁全部沒有安裝（例：1024 寬英文版圖示按鈕的名稱、事件檢視），關鍵日期組也不見
  - [x] VS18 防止 VS17 這類錯誤再無聲發生：補丁產生器在區塊最後設 `window.afPatches.loaded=true`（只有全部檔案都跑完才會設）；`patch-anchors` E2E 檢查它，並對五種設計各測一次「開著專案切換語系」後仍為 true（把 VS17 修正還原時這項測試確認會失敗）；CLAUDE.md「補丁管理」加一條寫法規則
  - 屬性面板表單稽核（2026-12-10，選取方塊／線路／任務／流程步驟／魚骨原因 × 中英 × 1024／1440）：
  - [x] VS19 方塊「接點名稱位置」：1024 寬時「全部」列每個按鈕只剩 27 px 文字空間，「方塊內／方塊外／不顯示」擠成一串；英文 1024／1440 寬的 "Outside"／"Hidden" 與個別設定列也被截
  - [x] VS20 屬性面板的分段選項（線路類型、粗細、樣式、標籤位置、任務狀態…）等寬且左右 6 px 內距，英文 1024 寬時 "Normal"（選取時粗體）、"Heavy"、"Near start"、"Near end"、"In progress" 被截 1–6 px
  - 不處理：數字欄（線路條數 1、任務天數 12）的「可能被截」是量測假警報（Chromium 的上下箭頭只在滑過時出現）
  - 檢視與提示文字稽核（2026-12-10，甘特、事件、電源檢視 × 中英 × 1024／1440：無截字、圖上文字無重疊、無錯誤；另掃所有可見輸入框提示）：
  - [x] VS21 英文版左欄搜尋框提示 " Search tasks or components "（前後多空白）176 px 放在 115–145 px 的欄位被截；方塊「電壓」欄提示「其他電壓，Enter 加入（如 2.5、-5、VBAT）」兩語系都被截（255／267 px 放在 193–219 px）
  - [x] VS22（使用者 2026-12-11 選 A）英文介面的彎引號 ’“” 以全形顯示（介面字型 Source Han Sans TC 對這些字是 1 em，"project’ s"、"“No project”" 中間空一格）：約 130 處（引擎靜態 HTML、引擎程式、補丁、殼層 bundle）。A：英文字串改直引號 ' "（一致、不靠系統字型；殼層 bundle 無原始碼的 8 處不改）；B：加一個只含 U+2018–201D 的 `unicode-range` 字型指向系統 Arial／Helvetica／Liberation（一條 CSS，但結果依電腦字型而異，且介面字型堆疊也用在匯出）。截圖比較見交接紀錄。**完成**：以 JS 斷詞（字串常值，不碰註解）找出不含中文的字串中的 ’‘“”，改成直引號並依字串的引號跳脫：引擎 26 處（英文版靜態說明與訊息）＋中英共用的 T() 英文半邊 4 處、補丁 61 處、魚骨圖 3 處、Gamma Tuner 2 處。不改：英文排版整理（D27，L2361）本身用的 “ ”、流程圖框架原始碼的尋找字串（補丁 45 的尋找字串必須與框架原文相同，只改取代字串）、殼層 bundle 8 處（無原始碼）。放進 HTML 屬性的字串都經 `gtEsc`／`esc`，只有甘特「捲到…」直接放進 aria-label，改用 `&quot;`。新單元測試 `en-quotes`（舊版確認會失敗）
  - 匯出對話框稽核（2026-12-10，五種設計 × 中英 × 1024）：架構圖、流程圖、魚骨圖無問題；
  - [x] VS23 專案時程匯出對話框的副標、說明、預覽提示與載入中文字 #77869b（3.71:1），預覽提示 10 px，英文頁面選單第一項 " Crop automatically to the complete content " 被截（前後多空白）；上電時序匯出對話框的尺寸說明 11.5 px、預覽說明 4.25:1
  - 鍵盤焦點返回稽核（2026-12-10，五種設計 × 匯出、設計選單、指令面板、小工具、說明、新建：開啟後按 Esc，焦點應回到開啟它的按鈕）：
  - [x] VS24 關閉匯出對話框後焦點遺失：專案時程落在頁面 body（開啟時先 blur 了按鈕），流程圖、上電時序、魚骨圖落在編輯器框架的 body（對話框在框架內）；架構圖本來就會回到「匯出」
  - [x] VS25 「切換設計」選單用 Enter／↓ 開啟後焦點留在觸發按鈕，方向鍵與 Esc 都沒作用（選單項目 tabindex −1，Tab 直接跳過）：殼層選單元件想在開啟時把焦點移到第一項，但當時選單還沒繪製（要等一次重繪算位置）
  - [x] VS26 上電時序工具列選單（新增訊號、顯示、範本，開關式選單，項目用 Tab 到達）：「範本」按 Esc 不會關閉；焦點在選單項目時按 Esc，選單關閉後焦點落在框架 body（其餘殼層選單：切換設計、小工具在 VS25 後皆正常）
  - 對話框焦點圈稽核（2026-12-11，五種設計的匯出對話框與「加入／取代」對話框，Tab 30 次＋Shift+Tab 10 次）：架構圖、專案時程與「加入／取代」只多出瀏覽器自己的一站（原生 modal 的正常行為）；
  - [x] VS27 流程圖、上電時序、魚骨圖的匯出對話框在編輯器框架內，modal 只對框架有效：Tab 過最後一個控制項後離開框架，走過背後殼層的應用列（ArchFlow、專案名稱、設計選單、新建、開啟、匯出…），此時按 Esc 送到殼層而不是對話框
  - [x] VS28 殼層自己的覆蓋視窗（說明與快速鍵、指令面板 Ctrl+K、小工具視窗 EDID／Pattern…）是 aria-modal 的 div，Tab 過最後一個控制項後走到背後的應用列與編輯區，Esc 也就關不到它（說明視窗一直開著）
  - [x] VS29 從「小工具」選單開的小工具視窗（EDID、Pattern、PCB 線寬…）關閉後焦點落在頁面本身：選單在開工具前先被移除，工具把已消失的選單項目（或頁面）記成開啟者
  - 不處理：小工具箱（PCB 線寬等，89／CR13）開著時背後已設 inert，Tab 只會多出瀏覽器自己的一站，與原生 modal 相同；PCB 頁最後一個「技術細節」摘要的 Tab 不送進框架（Chromium 行為），不另處理。
  - 名稱與 ARIA 參照稽核（2026-12-11，五種設計 × 主文件與編輯器框架：可操作元素沒有名稱、aria-labelledby／describedby／controls 指向不存在的 id、重複 id、圖片缺 alt）：只有魚骨圖兩處；
  - [x] VS30 魚骨圖畫布（`tabindex=0`，VS16 加了焦點框）沒有名稱，螢幕閱讀器只念「群組」或什麼都不念
  - 不處理：魚骨圖匯出對話框 `aria-labelledby=expTitle` 在對話框關閉時指向不存在的 id：標題在開啟時才產生，關閉的對話框不會被讀到。
  - 無問題的稽核（2026-12-11）：名稱與 ARIA 另在英文 × 起始畫面、選取方塊／線路、匯出、指令面板、說明重掃，無缺；滑過狀態對比（五種設計含框架內，所有可見按鈕逐一滑過量文字對背景，只有上電時序色票本身的假警報）；減少動態（emulate reduce：主文件、三個編輯器框架、四個小工具頁都沒有仍在跑的 transition／animation）；欄位強健性（架構圖方塊 6 欄＋線路 2 欄、時程任務 6 欄、上電時序 31 欄、魚骨原因，填入空白、-1、1e9、abc、300 字、HTML：無錯誤、畫面無 NaN／undefined／Infinity）。焦點指示（2026-12-11，VS33 後）：起始畫面與五種設計各用 Tab 走完一輪（27／44／38／33／37／17 站，含框架內），每一站聚焦與不聚焦的樣式都有外框或陰影差異；只有淡色光暈的幾站（專案名稱、起始畫面名稱欄、上電時序表格欄位）量的是 transition 起點，結束時邊框都是線路色，不是缺陷。文字截斷（1024×768，兩語系 × 五種設計範本，含匯出對話框與框架）：只有專案時程檢視切換鈕的提示泡泡被算成溢出（按鈕 overflow 可見，滑過截圖確認提示完整），無缺。長名稱（1024 寬，五種設計，約 100 字的專案名稱、方塊副標題、任務名稱）：無橫向捲動、應用列與指令列按鈕都在畫面內、無頁面錯誤；專案名稱與設計名稱以省略號截短，任務在左欄換行、畫布卡片省略號截短。方塊副標題約 25 字時在預設尺寸方塊內換成三行仍在框內；約 100 字時會超出方塊上下緣蓋到圖面標題。方塊不會自動長高，尺寸由使用者拖曳決定，所以這是內容與尺寸的取捨；要自動長高或在「圖面檢查」提示屬新功能，不處理。
  - 空白畫面稽核（2026-12-11，五種設計各開一份空白設計，截圖檢視）：架構圖、專案時程是卡片（標題 18 px、說明 12 px、主要動作＋載入範例），魚骨圖直接顯示六個分類與「按 ＋ 新增原因」（約 5:1）；
  - [x] VS31 流程圖空白畫面標題 17 px（不在字級表）；上電時序空白畫面標題 15 px 粗體，下面的說明繼承頁面 16 px，比標題還大（層級顛倒）
  - 不處理：三種空白畫面的說明字級（12／13／14 px）與上電時序沒有卡片與按鈕：都在字級表上、動作就在上方工具列；統一外觀屬於重新設計，不在本輪。
  - 錯誤處理稽核（2026-12-11，有未儲存變更時「開啟」：不是 JSON、空檔、陣列、其他 JSON、欄位為 null、型別錯誤、PNG）：都擋下並保留原專案、沒有頁面錯誤；
  - [x] VS32 開啟檔案時「開啟專案將取代目前所有設計…繼續？」在讀檔之前就問：不是專案的 JSON（陣列、其他 JSON、欄位錯誤）先要使用者同意取代全部，按了才說「載入失敗」；英文版問句前有空格、"Save first JSON"、"Continue ?"
  - [x] VS33 載入失敗的兩種說法不一致：外層檢查（不是 JSON、超過 8 MB）說「原專案已保留」，內容不正確時只說「請使用本工具匯出的 JSON」，讓人不確定原專案還在不在；英文 "Load failed: The file…" 冒號後大寫，與外層 "the file…" 不同
  - [x] VS34（使用者 2026-12-11 選 A）英文引擎文案是逐句直譯：約 70 個字串在逗號／分號後大寫（"…are fixed, Adjust the middle segment."、"(V, Manual)"）、約 400 個字串前後多空白（多數在 HTML 會被收掉，但在 alert／confirm、提示框、title 會顯示）、片語不通（"Export first JSON"、"Save JSON Preserve custom appearance settings"）。機械式改小寫會誤改專有名詞與範例名稱（"System Overview, Power Tree"）、斜線成對詞（"Horizontal / Vertical"），也改不好片語；部分字串可能已被殼層或後來的流程取代（例如 L471 建立專案的 confirm 已由 UX2 對話框取代）。建議：A 只校對執行期看得到的英文（先掃提示列、toast、alert、title）；B 全面英文文案校對（約 470 處，需逐句改寫）。。**完成（A：執行期看得到的）**：英文模式走過五種設計（預設、選方塊／線路／任務、屬性分頁、電源檢視、甘特與事件、匯出、範本、小工具、說明、指令面板），收集主文件與框架內所有文字、title、aria-label、placeholder、data-tip、alert／confirm 與狀態列，只看可見的：① 殼層提示「Undo（Ctrl + Z）」用全形括號（殼層 bundle 不分語系組字）→ 在引擎既有的英文整理（D27，L2361）加上 data-tip、去前後空白、拉丁文字後的結尾「（鍵）」改半形；② 名稱與提示前後空白（同上；畫布內 4 個在原始碼修）；③「Selected block X, 1 pins」與線路「Wire SENSE，感測器…」的全形逗號（補丁 64）；④ 事件看板說明「in 月份格」（補丁 59l）；⑤ 架構圖與時程匯出說明、可讀性估算、範例說明、任務框提示、縮放鈕提示的逐字直譯（引擎英文版）；⑥ 甘特收折提示的「（3 週）」（補丁 57b）。隱藏或已被取代的舊對話框（例如引擎說明 `#helpDialog`）屬 B，不改。新 E2E `en-copy`（舊版確認會失敗）
  - [x] VS35 `v2:check --changed` 對只改訊息文字的引擎改動不挑任何測試，也不提示（VS33 改載入失敗訊息時 0 個測試，完整驗證才抓到 `io.validate` B9）：改動處所在的字串也拆成片語當關鍵字（中文 4 字以上、英文 3 字以上），英文版 `app.en.html` 的改動也看（只取訊息）；改到引擎一律印出用了哪些名稱。以 VS33／VS32／VS24／VS26 四個 commit 模擬：VS33 現在挑到 `io.validate`、`flow-json-open`、`open-invalid-file`，其他三個挑選範圍與之前相近
  - [x] VS36 英文介面的上電時序範本設計：麵包屑是「Starter MCU system」，狀態列卻是「Current design: 入門 MCU 系統」。上電時序 bundle（無原始碼）在啟動時把範本名改成目前語系的名字，但 activateDesign 已先寫好狀態訊息。新補丁 `86e-design-notice-name`（engine）：全部載入後，若狀態訊息仍以舊名稱指目前設計，用現名重寫；其他訊息不動。新 E2E `design-notice`（舊版確認會失敗）
  - [x] VS37（使用者選 A）切換語系時設計名稱的處理五種設計不一致：上電時序的預設名與範本名會跟著語系改（「上電時序」→「Power sequence」、「入門 MCU 系統」→「Starter MCU system」，上電時序 bundle 啟動時做），架構圖「架構圖」、時程「專案時程設計」、流程圖「LCD 面板上電流程」、魚骨圖「魚骨圖設計」都維持原名（IS1 的改名只在用範本建立時做）。A：其他四種也讓「仍是預設名或範本名」的設計跟著語系改名（使用者自己取的名字不動）；B：維持現狀（設計名稱是使用者資料，範本內容本身也不翻譯）。
    完成：引擎 `afTranslateDesigns`（語系切換與開啟其他語系的專案檔時實際生效的那一層，L970，中英兩份）加上預設名／範本名對照表（架構圖／專案時程設計／流程圖設計／上電時序設計／魚骨圖設計、簡易模式三個入門範本、進階範本、流程圖範本），名稱去掉結尾數字（「架構圖 2」）後完全相同才換成目前語系的名字；使用者取的名字（含「架構圖（舊版）」這類改過的）不動。英文版新專案的預設名去掉前後空白（「 Project schedule design 」「 New project 」）。測試 `design-name-locale.spec.js`（2 個，舊版確認會失敗）。
  - 動態稽核（2026-12-11，起始畫面與五種設計 × 主文件與編輯器框架，`getAnimations()`，有／無「減少動態」）：減少動態時全部不動；一般情況只有起始畫面預覽無限循環，其餘是 2 次的狀態燈與一次性的提示淡入。
  - [x] VS38 起始畫面「架構圖設計」預覽（S5）是裝飾性動態，在表單旁邊以 7 秒一輪無限循環（WCAG 2.2.2：自動播放超過 5 秒要能暫停；ui-ux-pro-max「無限動畫只用於載入指示」）：改為交替兩輪（14 秒）後停在功能檢視，滑鼠移到預覽上時暫停；減少動態時本來就不動。`35-start-preview.js`；測試 `start-screen.spec.js` VS38（舊版確認會失敗）。
  - [x] VS39（使用者 2026-12-11：用 21st 找參考優化起始畫面上方列）起始畫面上方列語言、六個彩色小工具圖示、開啟 JSON 專案、返回編輯排成一串，看不出分組；圖示的名稱只在瀏覽器 title（約 1 秒後才出現、鍵盤聚焦時不出現、樣式不一致）。參考 21st Cnippet Toolbar（群組＋細分隔線）與 Origin UI 圖示按鈕提示（立即、聚焦也顯示），沿用本專案 token 與編輯器的 `data-tip` 提示：兩條分隔線分成「語言｜小工具｜專案」三組，小工具圖示間距 4 px；圖示改用 `data-tip`「名稱 — 說明」並移除 title；上方列改為只水平裁切（`overflow-x:clip`），提示可垂到列下。維持 UX20（圖示只顯示圖示）。`50-start-simplify.js`、`80-gamma-tuner.js`（名稱同步那層）、`89-toolbox.js`；測試 `start-simplify.spec.js` VS39（舊版確認會失敗），`toolbox.spec.js`、`start-top-fit.spec.js` 改查 `data-tip`（有意變更）。
  - 不處理：畫布方塊無法用 Shift+F10 開右鍵選單：方塊本身不可聚焦，鍵盤操作走左欄清單；右鍵選單的剪下／複製／貼上都有 Ctrl+X／C／V。
  - 不處理：「新建」開啟起始畫面後 Esc 不會關閉：起始畫面是整頁的工作區，不是對話框（有自己的「返回」）。
  - 不處理：小工具視窗各有自己的字級（12.5／22／30 px 等）與淺灰 `--faint`（#8193A6，用在分隔、停用與裝飾）：它們是獨立的小 App，多數頁面原始碼在殼層 bundle 內，逐條改寫風險大於收益；只修正會讀不到或沒有名稱的地方。
  - 不處理：版面與字體的字樣預覽（20 px）與方塊預覽（13.33 px）是圖面文字。
  - 不處理：流程圖「復原／重做」文字 28>1 px 是只給螢幕閱讀器的隱藏標籤；`#afImeProxy` 2 px 是輸入法代理欄位，刻意不可見；起始畫面預覽圖中的方塊名稱 12.5 px 屬圖面內容。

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

### 外部稽核建議（2026-12-04，四個獨立 agent；細節 `docs/review-2026-12-04.md`；**尚未決定實作順序，等使用者選**）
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

### 功能方塊優化（2026-12-05，四個獨立 agent 審查；細節 `docs/fb-review/README.md`；**順序與 FB9–FB11 等使用者決定**）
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

### 編輯區程式方向（2026-12-07 使用者：全部建議加入待辦；細節與行號 `docs/fb-review/editor-code-directions.md`；**順序等使用者決定**，建議順序見該文件「綜合建議順序」）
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
