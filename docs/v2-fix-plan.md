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

### ★ 接手指南（2026-11-30 更新；換帳號／新 session 先讀這節）
**現況**
- **2026-12-10 驗證加速（VS 系列，使用者要求 5 小時自動執行）**：清單見「驗證加速、省 token 與 UI／UX 修正」。VS1 完成（快速檢查 patches、locales、pack；E2E 改動的 23 個 spec 連跑 2 次 38/38；完整 E2E 196/196）。VS2 完成（改動的 7 檔＋vendor 連跑 2 次 99/99；完整 unit＋golden 424/424）。**結論**：完整驗證兩段都受 CPU 總量限制，減少等待或少量開頁都不會縮短；有效的是開發中少跑（VS4）與輸出精簡（VS5）。VS2 修正：lcd.backlight 共用頁面後對話框處理器重複（vitest 1 unhandled error），已修。VS3 不做（理由見清單）。VS4、VS5 完成（同一個檔案，一個 commit；`--quick` 實跑 unit＋golden 424/424）。下一項 VS6。
- **2026-12-10 SD9 匯出修正**：開始 KD1 時發現時程匯出（`afScheduleSvg`，L754）另外畫卡片，仍是兩列日期，SD9 卡片變矮後第二列會超出卡片；改為與畫面相同的一行（兩份），golden schedule 有意更新（只有日期文字）。PR #17 尚未合併，修正會一起進去。
- **2026-12-10 獨立時間點提案**（使用者：時程有時由獨立時間點組成）：提案頁 `docs/demo/schedule-key-dates.html`；使用者回答四個問題（預設五類、只提醒、保留原日期、重複先不做），排成 KD1–KD5。**KD1 完成**（快速檢查 patches、locales、pack；E2E schedule-key-dates（新增，重複 3 次）、schedule-*、export 相關、autosave、designs-*、patch-anchors、shortcut-sheet 共 58 項；unit＋golden 全部，既有黃金檔未變；另修 golden fishbone 負載下的讀取時機）。**KD2 完成**（快速檢查 patches、locales、pack；E2E schedule-key-date-edit（新增 2 個，重複 3 次）、schedule-*、patch-anchors、shortcut-sheet、keyboard-*、editor-tools、narrow-window、selbar、tips-*、context-menu 共 50 項；golden 全部；unit schedule、smoke）。使用者要求 KD2–KD5 一次做完再跑完整驗證。**KD3 完成**（快速檢查 patches、locales、pack；E2E schedule-key-date-links（新增，重複 3 次）、schedule-*、patch-anchors、shortcut-sheet 共 38 項；golden 全部；unit navigator、schedule、smoke）。**KD4 完成**（快速檢查 patches、locales、pack；E2E schedule-events（新增 2 個）、schedule-*、designs-*、autosave、patch-anchors 共 41 項；golden 全部；unit schedule.*、text.schedule、text.export-schedule）；起始畫面範本改為「載入範例事件」。**KD5 完成**（快速檢查 patches、locales、pack；E2E schedule-key-date-moved（新增 2 個）、schedule-*、designs-*、autosave、patch-anchors、shortcut-sheet 共 44 項；golden 全部；unit schedule.*、text.schedule、text.export-schedule）。**完整驗證通過**（2026-12-10，`npm run v2:check`：unit＋golden 92 檔 424 項、E2E 184 項，全部通過），KD2–KD5 已推送。KD4 與計畫的差異：起始畫面範本改為事件檢視空白時的「載入範例事件」（範本清單由殼層產生、以順序對應）。關鍵日期 KD1–KD5 完成。**發佈 V2.18.0**（使用者 2026-12-10）：版本 commit fda7e55 上完整驗證通過（unit＋golden 424、E2E 184），PR Hugo-eternal/ArchFlow#18（v2-fix → release）已合併（2026-12-10 13:12Z，merge 8421c1e）。**KD6 完成**（快速檢查 patches、locales、pack；E2E schedule-key-date-cats（新增 2 個）與 schedule-* 共 44 項、patch-anchors、shortcut-sheet；完整驗證 `npm run v2:check` 通過：unit＋golden 424、E2E 186），已推送 v2-fix（未發版，目前發佈版為 V2.18.0）。**KD6 視窗優化**（使用者 /impeccable）：清單用掉視窗剩下的高度、刪除改圖示、列內調色盤、名稱改成行內編輯；快速檢查＋E2E schedule-key-date*、schedule-events、patch-anchors；完整驗證通過（unit＋golden 424、E2E 186），已推送。**KD7 完成**（快速檢查＋E2E schedule-*（含新增 schedule-key-date-crowd）、patch-anchors、golden 全部；完整驗證通過，已推送）；**KD7 調整**（使用者：三層、最多 5 個字；完整驗證通過：unit＋golden 424、E2E 188，已推送）。**發佈 V2.18.1**（使用者 2026-12-10）：版本 commit 8018237 上完整驗證通過（unit＋golden 424、E2E 188），PR Hugo-eternal/ArchFlow#19（v2-fix → release）待合併。**KD8 完成**（快速檢查＋E2E schedule-*（含新增 schedule-events-edit）、text-box、text-contrast、keyboard-canvas、patch-anchors）；完整驗證通過（unit＋golden 424、E2E 191）。**SD10 完成**（快速檢查＋E2E schedule-*（含新增 schedule-date-inputs，重複 3 次）、patch-anchors、keyboard-canvas；schedule-stream 在 4 個 worker 下偶發失敗一次，是工作流名稱文字欄，單獨跑與重複 8 次都通過；之後完整驗證通過：unit＋golden 424、E2E 193）。**KD9–KD12、SD11 完成**（使用者 2026-12-10：照 demo 重做事件總表、與時間軸脫鉤、甘特保留關鍵日期列但範圍只依任務、範例改車用；完整驗證通過：unit＋golden 424、E2E 196）。**發佈 V2.18.2**（使用者 2026-12-10「推送 2.18.2」）：版本 commit 3cb4495 上完整驗證通過（unit＋golden 424、E2E 196），推送 v2-fix。V2.18.1 的 PR Hugo-eternal/ArchFlow#19 其實已於 2026-12-10 17:18Z 合併（merge cd8e259；PR API 一度回傳過期的「未合併」，曾誤把 #19 改名為 V2.18.2，已改回）。V2.18.2 另開 PR Hugo-eternal/ArchFlow#20（v2-fix → release），待合併。**下一步**：等 PR #20 合併；之後依使用者指示。**下一步**：依使用者指示。
- **2026-12-10 發佈 V2.17.2**（使用者要求）：AF_VERSION V2.17.2，CHANGELOG 版本節，含 SD4–SD9。完整驗證通過於版本 commit（unit＋golden 424、E2E 176）。發佈 PR [Hugo-eternal/ArchFlow#17](https://github.com/Hugo-eternal/ArchFlow/pull/17)（v2-fix → release）已由使用者合併（含之後推上的 SD9 匯出修正與 golden fishbone 測試修正）。KD1 等 PR #17 合併後才推送，避免沒有操作介面的功能混進 V2.17.2。
- **2026-12-10 發佈 V2.17.1**（使用者要求）：AF_VERSION V2.17.1，CHANGELOG 版本節，含 CR1–CR4、SD1–SD3 與 context-menu 測試修正。完整驗證通過於版本 commit（unit＋golden 424、E2E 171）。發佈 PR [Hugo-eternal/ArchFlow#16](https://github.com/Hugo-eternal/ArchFlow/pull/16)（v2-fix → release）已由使用者合併（2026-12-10，`release` 為 8860a1f）。
- **2026-12-10 P2 排成 SD4–SD6**（使用者「處理 P2 項目」）。**SD4 完成**（快速檢查 patches、locales、pack；E2E schedule-inspector（新增 SD4）、schedule-*、patch-anchors、shortcut-sheet、tips-*、start-* 共 49 項；golden 全部、unit schedule 相關、smoke）。**SD5 完成**（快速檢查 patches、locales、pack；E2E schedule-explorer（新增 2 個，重複 8 次全過）、讀到任務清單的 spec 與 schedule-*、patch-anchors 共 38 項；golden 全部；unit schedule 相關、smoke）。**SD6 完成**（快速檢查 patches、locales、pack；E2E schedule-details（新增）、schedule-*、tips-*、start-*、patch-anchors、keyboard-canvas、narrow-window 共 53 項；golden 全部（gantt 有意更新：今天線顏色）；unit schedule、render、smoke 相關）。**完整驗證通過**（unit＋golden 424、E2E 175）並推送 `v2-fix`（未發版）。時程設計評審的 P1、P2 全部完成（SD1–SD6）。
- **2026-12-10 時程重評** 27/40，排成 SD7–SD9（使用者選里程碑先做、三個 P1、預設檢視維持時間軸）。**SD7 完成**（快速檢查 patches、locales、pack；E2E schedule-milestone（改寫為 SD7，重複 3 次）、schedule-inspector（SD1 測試去掉類型）、schedule-*、export 相關、patch-anchors、shortcut-sheet 共 54 項；golden 全部（未變）；unit io.roundtrip、schedule、smoke；完整驗證時 unit navigator 失敗：它要求每列都是「起 → 迄」，里程碑列改為「◆ 日期」是有意的改變，測試已更新並併入 SD7 commit）。**完整驗證通過**（unit＋golden 424、E2E 175）並推送 `v2-fix`（未發版）。**SD8 完成**（快速檢查 patches、locales、pack；E2E schedule-dates（新增，重複 3 次）、schedule-*、export 相關、patch-anchors、shortcut-sheet 共 55 項；golden 全部；unit io.roundtrip、navigator、schedule、smoke）。**完整驗證通過**（unit＋golden 424、E2E 176）並推送 `v2-fix`（未發版）。**SD9 完成**（快速檢查 patches、locales、pack；E2E schedule-*、export 相關、rename-inplace、selbar、tips-*、patch-anchors、shortcut-sheet 共 67 項；unit＋golden 全部，golden schedule 有意更新：卡片高度、連線標籤與說明）。**完整驗證通過**（unit＋golden 424、E2E 176）並推送 `v2-fix`（未發版）。時程重評的三個 P1（SD7–SD9）全部完成。**下一步**：可再重評、處理重評範圍外的 P2／P3，或發版。
- **2026-12-10 時程設計評審**（`/impeccable critique` 屬性面板＋編輯區，雙代理）：26/40。使用者選先做屬性面板整理，範圍三個 P1，負責組與階段先不加；排成 SD1–SD3。**SD1 完成**（快速檢查 patches、locales、pack；E2E schedule-inspector（新增）、schedule-*、patch-anchors、shortcut-sheet 共 16 個 spec；golden gantt；unit schedule.view）。**完整驗證通過**（unit＋golden 424、E2E 169，302 秒）並推送 `v2-fix`（未發版）。**SD2 完成**（快速檢查 patches、locales、pack；E2E schedule-milestone（新增）、schedule-*、export 相關、patch-anchors、shortcut-sheet 共 49 個測試；golden 全部、unit io.roundtrip、schedule 相關，黃金檔未變）。**完整驗證通過**（unit＋golden 424、E2E 170）並推送 `v2-fix`（未發版）。**SD3 完成**（快速檢查 patches、locales、pack；E2E schedule-stream（新增，重複 10 次全過）、schedule-*、export 相關、patch-anchors、shortcut-sheet 共 50 個測試；golden 全部、unit io.roundtrip、schedule 相關）。**完整驗證通過**（unit＋golden 424、E2E 171）並推送 `v2-fix`（未發版）。SD1–SD3 全部完成。**下一步**：依評審建議跑 `/impeccable polish`、重跑 critique 看分數，或使用者指定（評審範圍外的 P2 已記在本節）。
- **2026-12-09 新功能評審**（`/impeccable critique`，雙代理：A 設計評審、B 偵測器＋注入）：27/40。使用者選先做匯出正確性，範圍 P0＋兩個 P1，甘特「狀態色＋分支色邊」；排成 CR1–CR4。PR #15 已合併。**CR1 完成**（快速檢查 patches、locales、pack；E2E fishbone-start、-edit、-export（新增 CR1）、-polish；unit fishbone.io；golden fishbone 匯出黃金檔有意更新：字級、折行、標題）。**CR2 完成**（快速檢查 patches、locales、pack；E2E schedule-*（含 schedule-gantt-export 新增 CR2）、shortcut-sheet、patch-anchors；unit schedule.view、schedule.gantt-settings；golden gantt 有意更新：`color` 欄位與圖例）。**CR3 完成**（快速檢查 patches、locales、pack；E2E schedule-gantt-long（新增，3 個；重複 8 次全過）、19 個時程／甘特／縮放相關 spec、patch-anchors；unit schedule.view、schedule.gantt-settings；golden gantt）。**CR4 完成**（快速檢查 patches、locales、pack；E2E editor-consistency（新增 2 個）、fishbone-*、flow-*、patch-anchors、shortcut-sheet；unit fishbone.io；golden fishbone）。**完整驗證**：第一次 unit＋golden 全過、E2E 167 過 1 失敗（`context-menu` 多選那段：選單開啟後立刻讀項目，`33-context-menu` 還沒加上「剪下 2 個方塊」；也沒等 fit 後畫面停穩）。修改前的基準 commit 重複 30 次也失敗 2 次，是既有的測試時序問題，與 CR1–CR4 無關；改為等畫面停穩並輪詢項目，重複 40 次全過，再跑 E2E 全部：168 全過。**完整驗證通過**（unit＋golden 全過、E2E 168）並推送 `v2-fix`（未發版）。**下一步**：等使用者驗證 CR1–CR4、決定是否發版；評審範圍外的 P2／P3 與 DESIGN.md 字級表待使用者決定。
- **2026-12-09 發佈 V2.17.0**（使用者要求）：AF_VERSION V2.17.0，CHANGELOG 版本節，含 GT1–GT8、IS1–IS5、自動暫存失焦掉字與右鍵選單兩項修正。PR [Hugo-eternal/ArchFlow#15](https://github.com/Hugo-eternal/ArchFlow/pull/15)（v2-fix → release）待使用者合併。完整驗證通過於版本 commit（unit＋golden 424、E2E 161；第一次 core.render-perf 因負載 113＞100，單獨量 41，重跑全過）。**下一步**：等使用者合併 PR #15。
- **2026-12-09 IS5、右鍵選單修正與兩個測試時序修正，完整驗證通過並推送 `v2-fix`**（unit＋golden 424、E2E 161，339 秒；未發版）。**下一步**：等使用者決定是否發版。
- **2026-12-09 project-choice 測試**：「新建」後起始畫面會清空專案名稱，太快輸入會被清掉；改為先等名稱欄變空白再輸入（重複 10 次全過）。之後整套 E2E 每項跑兩次（322 次）全過，加速後的時序問題應已找完。
- **2026-12-09 修正右鍵選單偶發少了剪下／複製**（`33-context-menu.js`：`ctxShown`，看過選單開啟後才當成關閉）；`context-menu` 測試先 `fit()` 並等方塊位置停穩再右鍵（貼上會移動畫面）。重複 12 次全過。
- **2026-12-09 IS5 完整驗證通過並推送 `v2-fix`**：第一次完整驗證 E2E `context-menu` 失敗（「剪下／複製」由 33-context-menu 在殼層選單畫好後才加入，選單已有焦點但項目還沒加上時就按方向鍵），測試改為先等「複製」出現；重複 8 次全過；之後只改測試與文件，重跑 E2E（unit＋golden 同一份程式已過）。
- **2026-12-09 IS5 完成**（未發版、未推送）：魚骨圖卡片排最後（`56c` 觀察 V1 fieldset，把卡片移到最後一張之後；殼層依 V1 順序畫卡）；預覽動畫（`56d`，`v2f-fpv-draw`／`v2f-fpv-in`，減少動態效果時停用）。量測起始畫面：1366×768 與 1536×864 下「第一張設計」5 張卡佔 277→676 px，第 3 步（起始內容與範本）在 698 px 之後，需捲動；原型 A（兩欄）到 491 px、B（一排圖塊）到 392 px，截圖給使用者選（ST1），使用者決定維持現狀。快速檢查 patches、locales、pack；E2E fishbone-start、fishbone-*、start-*。**下一步**：等使用者決定是否發版。
- **2026-12-09 IS4 完整驗證通過並推送 `v2-fix`**（unit＋golden 424、E2E 161，共 322 秒；未發版）。甘特 GT1–GT8 與魚骨圖 IS1–IS4 全部完成。**下一步**：等使用者決定是否發版。
- **2026-12-09 IS4 完成**（未發版、未推送；魚骨圖 IS1–IS4 全部完成）：圖示用 CSS（`[data-kind="fishbone"]` 的 `.af2-kind-dot`、`.af2-status-kind` 隱藏 svg、以 mask 畫魚骨），設計選單依專案順序換圖示；快速鍵清單加「魚骨圖」一節（從魚骨圖開啟時在最前）；編輯器按 ? 經 `afFishHost.showKeys` 送 ? 給殼層；魚頭英文依單字換行；引擎 L997 英文時程卡片說明（GT4 漏改的英文）。範例（8D 低溫冷啟動閃爍）與空白範本已在 IS1 完成。已知殼層行為：在 iframe 編輯器（流程圖、魚骨圖）裡點擊不會關掉應用列已開的選單（點擊不會傳到外層），未處理。快速檢查 patches、locales、pack；E2E fishbone-polish（新增，跑兩次）＋ shortcut-sheet、start-*、fishbone-*、schedule-start-view、shell-ids、patch-anchors、smoke、export-and-language、gamma-tool、keyboard-canvas、tips-*（42 項）；golden fishbone（不變）。**下一步**：完整驗證後推送；之後等使用者決定發版（甘特 GT1–GT8＋魚骨圖 IS1–IS4）。
- **2026-12-09 IS3 完整驗證通過並推送 `v2-fix`**（unit＋golden 424、E2E 159，共 326 秒；未發版）。**下一步**：IS4 魚骨圖範例與說明（含應用列麵包屑與設計選單的類型圖示、快捷鍵清單）。
- **2026-12-09 IS3 完成**（未發版、未推送）：魚骨圖匯出。對話框在 `legacy/tools/fishbone.html`（`openExport`、`exportSvg`、`csvText`、`copyTable`）；`56d` 在魚骨圖時攔下應用列「匯出」（document 捕捉階段，比 React 早）改開編輯器的對話框，iframe 的 allow 改為 `clipboard-read *; clipboard-write *`；`56c` 的 `afFishHost` 加 `download`（引擎 `downloadBlob`）與 `fileName`。注意：headless Chromium 在 file:// 下把 blob 下載回報為「download」（PNG、含中文檔名的 CSV 都會），真實 Chrome／Edge 正常（使用者先前確認），測試照 export-and-language 的做法記錄 `<a download>` 要求的檔名。快速檢查 patches、locales、pack；E2E fishbone-export（新增）、fishbone-edit、fishbone-start（各兩次）、export-*、flow-export、frame-clipboard、patch-anchors、smoke、shell-ids、schedule-gantt-export、designs-save-reopen、autosave；golden fishbone（新增，跑兩次確認穩定）。**下一步**：完整驗證後推送；之後 IS4 魚骨圖範例與說明（含麵包屑與設計選單圖示）。
- **2026-12-09 IS2 完整驗證通過並推送 `v2-fix`**（unit＋golden 421、E2E 156，共 316 秒，E2E 4 個 worker；未發版）。**下一步**：IS3 魚骨圖匯出。
- **2026-12-09 IS2 完成**（未發版、未推送）：魚骨圖編輯器（`legacy/tools/fishbone.html`；`fishSvg(doc, W, ui)` 的 `ui` 控制選取框與 ＋，匯出時不傳）。過程中找到既有 bug：`projectData()`（L555）先 `document.activeElement.blur()`，焦點在 iframe 編輯器時 blur 掉的是 iframe，每 2 秒自動暫存讓魚骨圖與流程圖的輸入框失焦、掉字；L555 改為焦點是 IFRAME 時不 blur。`flow-ime` 第一個測試原本依賴這個 blur（Tab 後流程圖本身開的改名框被關掉，IME 代理才接手），改為期望改名框保持焦點並直接用輸入法輸入。快速檢查 patches、locales、pack；E2E fishbone-edit（新增，含自動暫存掉字的回歸測試：拿掉修正會失敗）、fishbone-start（重複 5 次）、flow-*、seq-*、autosave、designs-save-reopen、patch-anchors、smoke、frame-clipboard、export-and-language；unit core.autosave、io.*、fishbone.io、smoke。改到引擎 `projectData`，推送前完整驗證。**下一步**：IS3 魚骨圖匯出（PNG／SVG＋8D 表格 CSV 與複製表格）。
- **2026-12-09 E2E 加速**（使用者要求「E2E 流程太久」）：分析上次完整驗證：E2E 152 項合計 1,182 秒（平均 7.8 秒），App iframe 內每個 Playwright 動作 600–800 ms，原因是每次都要讀 3.4 MB 的 `srcdoc` 屬性。`tests/legacy/e2e/helpers.js` 的測試用 `index.html` 副本改用 `document.write` 寫入 iframe（同源、沒有屬性要讀；切換語言時換新的 iframe 元素，因為導到 about:blank 的 iframe 在 file:// 下會變成不同源）；正式 `index.html` 不變，`realFonts`（svg-fonts）照舊用正式檔。結果：一次點擊 650 → 70 ms、開啟 1.6 → 1.0 秒；E2E 595 秒（2 worker）→ 150 秒（4 worker），記憶體峰值 2.5 GB／15 GB（先前的容器重啟不是 4 個 worker 造成，`V2_E2E_WORKERS=2` 不再需要）。變快後有 3 個測試按鍵比 App 移焦點早（context-menu、editor-tools、shortcut-sheet），改為先等焦點。單元測試把固定等待改成「畫面靜止 150 ms」只快 4 秒，未採用。驗證：E2E 全部兩次（154、147 秒）全過；三個改過的測試重複 4 次全過。完整驗證約 5 分鐘（原約 13 分鐘）。**下一步**：IS2 魚骨圖編輯器。
- **2026-12-09 IS1 完整驗證通過並推送 `v2-fix`**（unit＋golden 421、E2E 152，約 2.8＋9.9 分鐘，`V2_E2E_WORKERS=2`；未發版）。**下一步**：IS2 魚骨圖編輯器。
- **2026-12-09 IS1 完成**（未發版、未推送）：魚骨圖設計類型。做法比照殼層的流程圖：V1 `#startScreen` 加一張 type-card（殼層依 V1 卡片畫起始卡）、`#managedDesignType` 加選項、編輯時 `body.af2-fish` 並在 `.layout` 放 `iframe#af2-fish-frame`（srcdoc＝`legacy/tools/fishbone.html`＋app 字型），頁面經 `parent.afFishHost` 讀寫，切換設計或開檔時呼叫頁面 `afFishApi.reload()`。引擎 L527、L549、L552、L554、L559、L967（範本命名的那層會把設計改名成「入門方塊圖」並寫範本綁定，魚骨圖略過）、L3542。`afFishDiagram` 的空方塊圖部分經 `validateDiagram`（保留新設計都會加的 theme，否則 io.roundtrip 會掉 `.theme`）。未做：appbar 麵包屑與設計選單的類型圖示仍是架構圖圖示（IS4）、匯出按鈕在魚骨圖時仍是架構圖匯出（IS3）。快速檢查 patches、locales、pack；unit fishbone.io（新增）、io.roundtrip（加 fishbone）、io.validate、templates、core.designmode、core.autosave、smoke、a11y.dialogs、vendor、schedule.view；E2E fishbone-start（新增）＋ start-*、project-choice、designs-save-reopen、patch-anchors、smoke、flow-*、seq-*、editor-tools、shell-ids、tools、toolbox、narrow-window、audit-p3、autosave、schedule-start-view、frame-clipboard、terms、status-*（54 項）。改到引擎與殼層，推送前需完整驗證。**下一步**：IS2 魚骨圖編輯器。
- **2026-12-09 GT6–GT8 完整驗證通過並推送 `v2-fix`**（unit＋golden 415、E2E 150，約 2.7＋9.6 分鐘，`V2_E2E_WORKERS=2`；未發版）。GT8 第一次提交時 golden `gantt` 失敗：`afGantt.rows()` 多了 `collapsed` 欄位，改為不加欄位（黃金檔不動），已併入 GT8 commit。**下一步**：等使用者決定發版或 IS1 魚骨圖。
- **2026-12-09 GT8 完成**（未發版、未推送；GT6–GT8 一批，接著跑完整驗證）：分支收折。新補丁 `57c-schedule-gantt-lanes.js`（殼層，anchor `editor #view`）；`57` 版面加 `closed`／`sum` 列、收起分支內的箭頭略過、選到收起分支的任務時自動展開；`59b` 名稱欄。分支名稱目前是「分支 N」（引擎沒有分支名稱）。快速檢查 patches、locales、pack；E2E schedule-gantt-lanes（新增）＋ schedule-gantt*、schedule-start-view、patch-anchors；golden gantt（不變）；unit schedule.gantt-settings。**下一步**：完整驗證 GT6–GT8 後推送；之後 IS1 魚骨圖或發版（等使用者決定）。
- **2026-12-09 GT7 完成**（未發版、未推送；GT6–GT8 一批）：收折空白期。新補丁 `57b-schedule-gantt-fold.js`（殼層，anchor `editor .af2-cmdbar`）：`gtFolds` 依任務＋今天算出空白期、`gtMap` 提供 X 與反向 `inv`（斷軸內的點算成斷軸旁的那一天）、`gtFoldMarks`、工具列開關與門檻；`57` 改用 `gtMap`，斷軸後補月份／年份、被斷軸蓋到的標籤不畫；`58` 拖曳用 `GT.geo.inv` 與 `GT.lock.folds`，`gteClampFolds` 讓色條停在斷軸邊。E2E 注意：開關後要等下一個 frame 才重畫，讀 `afGanttFold.folds()` 前先等斷軸出現（並行時曾因此失敗一次）。快速檢查 patches、locales、pack；E2E schedule-gantt-fold（新增）＋ schedule-gantt*、schedule-start-view、patch-anchors、narrow-window、editor-tools、keyboard-canvas、smoke；golden gantt（不變）；unit schedule.gantt-settings。1024 px 截圖：工具列與刻度按鈕排得下。**下一步**：GT8 分支收折。
- **2026-12-09 GT6 完成**（未發版、未推送；GT6–GT8 一批，做完一起完整驗證再推送）：甘特刻度日／週／月／季，甘特設定存在設計層 `designs[].gantt`（`{zoom, fold:{on,weeks}, collapsed:[lane]}`，預設不寫入）。引擎 L547、L552、L555、L559；新補丁 `56b-schedule-gantt-settings.js`；`57` 的 `GT.zoom` 移除，改讀設定（`gtZoom()`）。快速檢查 patches、locales、pack；unit schedule.gantt-settings（新增）、schedule.*、io.roundtrip、io.validate、core.autosave、core.designmode；golden gantt、schedule；E2E schedule-gantt-scale（新增）、schedule-gantt、schedule-gantt-edit、schedule-gantt-export、schedule-start-view、patch-anchors、autosave、designs-save-reopen。**下一步**：GT7 收折空白期。
- **2026-12-09 GT5 完整驗證通過並推送 `v2-fix`**（unit＋golden 411、E2E 146，約 2.7＋9.0 分鐘，`V2_E2E_WORKERS=2`；甘特系列 GT1–GT5 全部完成，未發版）。**下一步**：IS1 魚骨圖設計類型接線；或先依使用者決定是否發新版。
- **2026-12-09 GT5 完成**（未發版、未推送；甘特系列 GT1–GT5 全部完成）：甘特匯出。引擎 L390、L706、L760；新補丁 `59b-schedule-gantt-export.js`（engine，`window.afGanttSvg`）；`57` 拆出 `gtChart(opts)`（`fit` 供匯出、`lock` 供拖曳），文字樣式改為屬性（`GT_TXT`）。快速檢查 patches、locales、pack；E2E schedule-gantt-export（新增）、schedule-gantt、schedule-gantt-edit、schedule-start-view、export-consistent、export-unify、export-foot、export-dialog、frame-clipboard、svg-fonts、patch-anchors、smoke（27 項）；golden gantt（新增）、schedule。改到匯出管線，推送前需完整驗證。**下一步**：IS1 魚骨圖設計類型接線（IS3 的 8D 表格：CSV 下載＋複製表格兩種都做）。
- **2026-12-09 GT4 完整驗證通過並推送 `v2-fix`**（unit＋golden 408、E2E 145，約 2.8＋9.1 分鐘，`V2_E2E_WORKERS=2`）。**下一步**：GT5 甘特匯出（依目前檢視輸出 PNG／SVG；golden 新增甘特快照）。
- **2026-12-09 GT4 完成**（未發版、未推送）：起始檢視。引擎 L246（卡片說明，殼層從這裡讀）、L538（對話框 `#managedViewRow`／`#managedDesignView`）、L541（開啟時重設、只在新增＋專案時程顯示）、L542（類型改變時顯示／隱藏）、L552（建立時寫 `d.state.view`）、L554（`createWorkspaceProject` 讀 `window.afStartScheduleView`）；新補丁 `59-schedule-start-view.js`（殼層，anchor `start .af2-start-form .af2-step > .af2-seg`、`start .af2-board .af2-board-stage`）；`57` 的工具列切換在起始畫面時隱藏。注意：`check-locales` 會把註解裡的撇號（例如 screen's）當成字串開頭，造成中英「結構不同」的誤報，註解不要用撇號。快速檢查 patches、locales、pack；E2E schedule-start-view（新增）＋ start-*、project-choice、designs-save-reopen、patch-anchors、smoke、schedule-*、narrow-window、audit-p3、tools、shell-ids、autosave（46 項）；unit io.*、core.designmode、schedule.*、templates、smoke、a11y.dialogs；golden schedule、function。改到引擎與殼層，推送前需完整驗證。**下一步**：GT5 甘特匯出。
- **2026-12-09 GT3 完整驗證通過並推送 `v2-fix`**（unit＋golden 408、E2E 143，約 2.9＋9.1 分鐘，`V2_E2E_WORKERS=2`）。**下一步**：GT4 起始選擇（建立專案時程時選時間軸或甘特）。
- **2026-12-09 GT3 完成**（未發版、未推送）：甘特編輯。新補丁 `58-schedule-gantt-edit.js`（殼層，anchor `editor #view`；window 捕捉階段的 pointer／keydown，`window.afGanttEdit`）；`57` 加 `GT.lock`（拖曳時固定刻度起點）與 `GT.geo.b`。拖曳中直接改 model、只重畫甘特，放開時 `render(); commit()` 一次＝一個復原步驟。快速檢查 patches、locales、pack；E2E schedule-gantt-edit（新增，4 項）、schedule-gantt、patch-anchors、keyboard-canvas、schedule-append、schedule-date-scale、schedule-readable、smoke、narrow-window、shortcut-sheet、selbar、designs-save-reopen、autosave；unit schedule.*、smoke；golden schedule。E2E 注意：日刻度下色條可能在可見範圍外，拖曳前要 `scrollIntoViewIfNeeded`。殼層補丁，推送前需完整驗證。**下一步**：GT4 起始選擇（建立專案時程時選時間軸或甘特）。
- **2026-12-09 GT2 完整驗證通過並推送 `v2-fix`**（unit＋golden 408、E2E 139，約 3.2＋9.3 分鐘；E2E 用 `V2_E2E_WORKERS=2`：第一次以 4 個 worker 執行時容器重啟（exit 137，疑似記憶體不足），不是測試失敗）。**下一步**：GT3 甘特編輯（拖曳）。
- **2026-12-09 GT2 完成**（未發版、未推送）：甘特檢視（顯示）。新補丁 `57-schedule-gantt.js`（殼層，anchor `editor .af2-cmdbar`、`editor #view`；`window.afGantt`）；引擎 L3394 同一行加 `window.afScheduleIssues=issues`。甘特蓋在 `#view` 上（`html[data-af-gantt]`），監看 `#world` 的 MutationObserver 重畫，沒有包覆層；甘特時隱藏 auto／snap／fit／text、依日期比例、縮放按鈕與 `.af2-selbar`。快速檢查 patches、locales、pack；E2E schedule-gantt（新增）、designs-save-reopen、editor-tools、keyboard-canvas、narrow-window、patch-anchors、schedule-append、schedule-date-scale、schedule-readable、selbar*、shortcut-sheet、smoke、start-screen、tips-*、toolbox；unit schedule.*、text.schedule、smoke；golden schedule。1024 px 截圖確認工具列排得下。殼層補丁，推送前需完整驗證。**下一步**：GT3 甘特編輯（拖曳）。
- **2026-12-09 GT1 完整驗證通過並推送 `v2-fix`**（unit＋golden 408、E2E 136，約 2.4＋4.5 分鐘；未發版）。**下一步**：GT2 甘特檢視（顯示）：殼層補丁比照 `52-schedule-toolbar.js` 在工具列加「時間軸｜甘特」，甘特蓋在 `main#view` 上、依 `graphLane` 分組（0＝主線）、連線 `a.node→b.node`、負責人在 `note`、狀態 `afStatus`；甘特時隱藏自動調整／依日期比例／磁吸；點選走 `select({type:'node',id})`。
- **2026-12-09 GT1 完成**（未發版）：專案時程記住目前的檢視（時間軸／甘特），存在設計層 `designs[].view`（只存 `gantt`）；改了引擎 L547、L552、L555、L559（同一行修改）、補丁 `40-autosave.js`（簽章）、新補丁 `56-schedule-view.js`（`window.afScheduleView`，事件 `af-schedule-view`）。PR Hugo-eternal/ArchFlow#14 已合併（使用者 2026-12-09 告知）。使用者決定 IS3 的 8D 表格做 CSV 與複製表格兩種。快速檢查 `v2:check --changed`（patches、locales、pack）；unit schedule.view（新增；拿掉自動暫存簽章修正時會失敗）、io.roundtrip、io.validate、core.autosave、schedule.ui、schedule.dates、text.schedule、templates、smoke、core.designmode；golden schedule、function；E2E autosave、designs-save-reopen、patch-anchors、project-choice、schedule-append、schedule-date-scale、schedule-readable、smoke、start-screen。改到引擎的存檔與開檔，推送前需完整驗證。**下一步**：GT2 甘特檢視（顯示）。
- **2026-12-09 規劃 GT1–GT5、IS1–IS4**（使用者看過 demo 後決定，未實作）：專案時程加甘特檢視（可選甘特或時間軸起始、自由切換；拖曳不推後後續任務；預設週）、新設計類型魚骨圖（自動排版、要能匯出）。demo 存在 `docs/demo/schedule-gantt-fishbone.html`（試作，不是產品程式）。只改文件，快速檢查 patches、locales、pack。**下一步**：等 PR Hugo-eternal/ArchFlow#14 合併後從 GT1 開始；IS3 的 8D 表格格式要先問使用者。
- **2026-12-09 發佈 V2.16.11**（使用者檢查檔案後要求）：AF_VERSION V2.16.11，CHANGELOG 版本節，含 TB4–TB5；PR [Hugo-eternal/ArchFlow#14](https://github.com/Hugo-eternal/ArchFlow/pull/14)（v2-fix → release）待使用者合併。完整驗證通過於 TB5 之後（E2E 136）；版本 commit 只改版本號，快速檢查 patches、locales、pack；E2E smoke、start-simplify。
- **2026-12-09 TB4–TB5 完整驗證通過並推送 `v2-fix`**（unit＋golden、E2E 136 全過，約 2.4＋4.9 分鐘；未發版，使用者尚未決定是否發新版）。**下一步**：等使用者決定是否發版；面板尺寸、色域覆蓋率 DEMO 不放進 ArchFlow（使用者 2026-12-09）。
- **2026-12-09 TB5 完成**（未發版）：Tool Box 新增「RC 延遲／軟啟動計算」（`legacy/tools/delay-softstart.html`），Tool Box 變 4 個小應用；編輯畫面小工具選單 8 → 9 項（`editor-tools` 測試同步更新）；分壓工具的 Ctrl+K 關鍵字加上標準值。快速檢查 `v2:check --changed`（patches、locales、pack；E2E toolbox-delay-softstart（新增）、editor-tools、toolbox、gamma-tool）＋ toolbox-standard、toolbox-divider、tools、start-tools、toolbox-units、patch-anchors、narrow-window。1024 px 寬時 Tool Box 4 個分頁放得下（截圖確認）。**下一步**：完整驗證後推送 `v2-fix`（已完成，見上一則）。
- **2026-12-09 TB4 完成**（未發版；使用者要求推送 `v2-fix`）：分壓工具「標準值」模式。快速檢查 `v2:check --changed`（patches、locales、pack；E2E toolbox-standard（新增）、toolbox、gamma-tool）＋ toolbox-divider、tools、editor-tools、start-tools、toolbox-units、patch-anchors。改到殼層補丁 `89-toolbox.js`（分頁說明），推送前需完整驗證。**下一步**：TB5 RC 延遲／軟啟動計算。
- **2026-12-09 V2.16.10 已合併進 `release`**（使用者要求）：PR [Hugo-eternal/ArchFlow#13](https://github.com/Hugo-eternal/ArchFlow/pull/13) 以一般 merge 合併（merge commit `e17ee2a`，內容與 `v2-fix` `e284898` 相同），含 V2.16.9、UX1–UX20、ED1、AC1–AC5。最後一次完整驗證：AC4–AC5 之後（unit＋golden 403、E2E 134）。**下一步**：之後的修改列在 CHANGELOG-V2 的「未發佈」，下次發版另開 PR；評審第三輪其餘項目（編輯器骨架、1024 版面、浮層截斷與低對比、起始畫面降噪、畫布標示超載）等使用者決定。
- **2026-12-09 AC4–AC5 完整驗證通過並推送 `v2-fix`**（unit＋golden 403、E2E 134，約 2.5＋4.8 分鐘；併入 V2.16.10，PR #13 說明已更新）。**下一步**：等使用者合併 PR #13；評審第三輪其餘項目未排入：四種設計的編輯器骨架（P1，需先 /impeccable shape）、1024 px 版面（P2）、浮層截斷與殘留低對比（P2：右鍵選單出界、專案名截斷、上電時序「上電」2.6:1、時程匯出副標 3.7:1）、起始畫面降噪（P3）；畫布方塊上標示超載（會出現在匯出圖上）也未做。
- **2026-12-09 AC5 完成**（併入 V2.16.10，PR #13 未合併）：使用者確認範本數值錯了。原因是拓撲：24 V／0.36 A 的 Buck-Boost（LED 驅動，效率 88%）接在 HV Buck 的 3V3 上，3.3 V 端要 ≈2.98 A，加上解串器 0.3 A ＝ 3.28 A，超過 HV Buck 額定 2.5 A（131%）。實際車用顯示器的背光 Buck-Boost 由電池（VBAT）供電。修正（引擎 L3267 說明文字、L3271、L3274–3277 下排高度、L3280 線路；同一行修改）：線路 `HV Buck.OUT→Buck-Boost.VIN 3V3` 改成 `車用電池.OUT→Buck-Boost.VIN VBAT`；說明改為「電源：電池 → HV LDO／HV Buck／Buck-Boost，HV Buck → PMIC；…」；HV LDO 額定 0.1 → 0.15 A（MCU 0.1 A 原本 100%）；下排四個方塊高 110 → 100 px（新的 VBAT 線繞到 HV Buck 下方，不縮的話 16:9 投影片只能放 99.6%，EX1 要 1:1）。結果：圖面檢查 ✓；下游需求 電池 1.73 A / 3 A（58%）、HV LDO 67%、HV Buck 12%、Buck-Boost 100%（LED 驅動的設定電流本來就等於燈條電流）；線路交叉 8 → 9（新的 VBAT 線必定越過 HV LDO→MCU 的 3V3_AON；試過 Buck-Boost VIN 放上方：13 個交叉；放左側其他位置與下方：都 9 個），紅線 0。快速檢查 patches、locales、pack；unit templates*、inspector.*（inspector.electrical 加入車用範本 ✓）、power.*、slide*、metrics*、view*、export.fnview、port-select、block*；golden power、function、layout（黃金檔用固定的專案檔，不受範本影響）；E2E arrange-apply、patch-anchors、smoke、start-screen、tips-place。下一步：完整驗證、推送、更新 PR #13。
- **2026-12-09 AC4 完成**（併入 V2.16.10，PR #13 未合併）：評審第三輪（29/40）P1。圖面檢查新增三組（列在原本四組之前）：負載超過額定電流（下游需求 > 標註電流）、電源接腳沒有連線（有其他連線的方塊上，非輸出的 power 接腳沒接線）、電壓不符（負載＝沒有效率也不供電給別人，標示電壓與單一輸出電源差 > 5%／0.1 V；轉換器不比較）。引擎 L3806、L3810、L3814、L3843（同一行修改）：`fedBy` 只沿電源線（`kind==='power'`，沒有 kind 時看端點接腳是否 power／gnd），輸出接腳加上名稱 OUT／VOUT（車用電池的 OUT 在下方），並以 `window.afPowerLoad` 提供給補丁 50。影響：屬性面板的「下游需求」不再把 PWM／I2C 訊號線另一端算成負載（MCU 原本會顯示 LED 驅動的 2.97 A），車用電池現在有下游需求（864 mA / 3 A）。power、function 黃金檔不變。車用範本現在列出「HV Buck：≈ 3.28 A / 額定 2.5 A（131%）」，由 AC5 修正。快速檢查 patches、locales、pack；unit inspector.electrical（新增）、inspector.*、power.*、templates*、view*、metrics*、wire-kind*、block.pins、parts*；golden power、function、layout；E2E patch-anchors、smoke、create-and-wire、tips-place、wire-kind、inspector-top。未做：畫布方塊上標示超載（會出現在匯出圖上，需另議）。下一項 AC5。
- **2026-12-09 AC1–AC3 完整驗證通過並推送 `v2-fix`**（unit＋golden 397、E2E 134，約 2.1＋4.0 分鐘；併入 V2.16.10，PR #13 說明已更新）。**下一步**：等使用者合併 PR #13；評審第二輪其餘 P2（上方應用列專案名被截、檢視切換位置與 1024 面板、起始畫面選擇過多與字級）未排入，等使用者決定。
- **2026-12-09 AC3 完成**（併入 V2.16.10，PR #13 未合併）：四種設計的匯出一致——標題「匯出與預覽」；架構圖、專案時程、流程圖頁尾右下「取消」＋「下載 PNG／SVG／JSON」；架構圖預設 2×；架構圖匯出裡 4 個改設計的按鈕移除（推翻 UX7），改為連結到「版面與字體」，那裡新增「方塊大小」列（緊湊化全部方塊、縮小方塊間距），「整張圖文字比例」等列移進內容區；時程「重新預覽」移除、預覽區改 `min(52vh,560px)`（1024 × 768 不捲動）；上電時序只改標題（`47b-export-consistent.js`，FRAME_SRC_FIXES）。黃金檔沒有變動。快速檢查 patches、locales、pack；unit arrange.compact、metrics.compact、slide.frame、export.legend、vendor、schedule.ui；golden flowchart、schedule、sequence；E2E export-consistent（新增）、export-*、flow-*、schedule-*、seq-*、slide-*、svg-fonts、text-contrast、audit-p3、toolbox*、patch-anchors、frame-clipboard、smoke、narrow-window、type-scale、target-size、focus-ring、contrast-fixes、designs-save-reopen、terms。`#readability` 關閉時清 `afSlideActDone`（L10428）已無作用但無害，未刪。下一步：完整驗證、推送、更新 PR #13 說明；評審第二輪其餘 P2（上方應用列優先順序、檢視切換位置、起始畫面選擇過多）未排入。
- **2026-12-09 AC1–AC2 完整驗證通過並推送 `v2-fix`**（unit＋golden 397、E2E 131，約 2.2＋4.0 分鐘；未發版，PR #13 會一併帶入）。**下一步**：AC3 四種設計的匯出一致——範圍要使用者先決定：架構圖匯出內 4 個會改設計的按鈕（UX7 加的說明）要不要移出、架構圖預設解析度 1×→2×、主要按鈕一律「下載 PNG／SVG…」並放右下＋取消、時程匯出按鈕移到頁尾；上電時序的對話框是殼層原始碼（只能用 FRAME_SRC_FIXES 改壓縮後程式），建議只改用詞不搬版面。
- **2026-12-09 AC2 完成**（未發版）：主要工具列按鈕懸停保持白字與白色圖示（引擎 L4744，同一行加規則；原因是 L5073 `.af2-tool:hover` 的 `color … !important` 與 L4737 的 svg 規則權重較高），1.7:1 → 8.8:1；專案時程左欄日期 `.navigator .schedule-navdate`（L127）10.5 px #74859d → 11 px #607386（4.7:1，1024／1440 都不換行）；上電時序表提示 `.tbl-hint` 改用 `--muted`（新補丁 `49b-seq-hint-contrast.js`，`FRAME_SRC_FIXES`），2.6:1 → 5.0:1。未做：起始畫面字級（21／14.5／13.5／12.5 px，屬起始畫面版面，這次未排入）。快速檢查 patches、locales、pack；unit vendor（樣式表也套用修正後比對）、schedule.ui；golden sequence、schedule；E2E contrast-fixes（新增）、text-contrast、type-scale、target-size、focus-ring、seq-*、schedule-*、frame-clipboard、patch-anchors、create-and-wire、selbar*、floating-overlap、narrow-window、smoke、keyboard-canvas、add-block-place、export-unify（33 項）。下一項 AC3（先給使用者確認範圍）。
- **2026-12-09 AC1 完成**（未發版）：全 App 評審第二輪（28/40，報告存在 `.impeccable/critique/`）P1：起始畫面時 `#af2-appbar`、`#af2-cmdbar`、`#af2-status` 等設為 inert（新補丁 `42-start-inert.js`，殼層；只釋放自己設的，與 Tool Box 的 inert 不互相干擾）。Tab 現在只在起始畫面內循環。未做：起始頂列在 DOM 裡仍排在表單之後（React 殼層的節點不搬動）；範本清單第 3 項以後在頁尾下方（P2 起始畫面，未排入）。快速檢查 patches、locales、pack；E2E start-inert（新增）、toolbox（inert 斷言改為排除起始畫面的）及 start-*、toolbox*、gamma-*、editor-tools、narrow-window、patch-anchors、project-choice、shell-ids、smoke、designs-save-reopen、autosave*、keyboard-canvas、focus-ring、shortcut-sheet、create-and-wire、tools、audit-p3、status-notice、tips-*（50 項）。下一項 AC2。
- **2026-12-09 UX20 之後完整驗證通過並推送 `v2-fix`**（unit＋golden 397、E2E 127，約 2.6＋5.0 分鐘）。第一次失敗於 golden `flowchart` 的 SVG 匯出：FC4 在匯出標題下印「今天」的日期，黃金檔是 12/08 產生的，換日就不符（與 UX20 無關）。修法：測試以 `openApp({ now })` 把頁面時鐘固定在 2026-12-08（同 sequence.test.js），黃金檔不變；之後完整驗證全過。V2.16.10 含 ED1、UX20 都已涵蓋。**下一步**：等使用者合併 PR #13。
- **2026-12-09 UX20 完成**（使用者要求，併入 V2.16.10，PR #13 未合併）：起始畫面上方列固定顯示六個小工具圖示（名稱在提示與 aria-label），右下卡片保留。快速檢查 patches、locales、pack；E2E start-simplify、start-top-fit、audit-p3、editor-tools、gamma-tool、gamma-vlc-order、narrow-window、patch-anchors、project-choice、shell-ids、start-screen、start-tools、toolbox、toolbox-divider、toolbox-units、tools。toolbox 的 UX13 斷言（上方列圖示應隱藏）改為檢查提示含名稱。完整驗證未跑（只動起始畫面殼層 CSS 與 Tool Box 提示文字）。下一步：等使用者合併 PR #13。
- **2026-12-08 ED1 完成**：EDID Generator 匯入 Intel HEX 檢查長度、延伸位址與空洞（使用者要求；匯出經 objcopy 與獨立檢查確認無誤）。PR #13 未合併，ED1 列在 V2.16.10。快速檢查 patches、locales、pack；E2E edid-hex-import（新增）、tools、editor-tools、patch-anchors；unit vendor。完整驗證未跑（只動 EDID 工具頁的匯入函式）。
- **2026-12-08 發佈 V2.16.10**（使用者：另發新版；UX18 視為沒有問題；刪除 zz-lcd 除錯測試）。AF_VERSION V2.16.10，CHANGELOG 版本節；PR #13（v2-fix → release）改名為 Release V2.16.10，含 V2.16.9 與 UX1–UX19，等使用者合併。完整驗證通過於 UX19 之後；發佈 commit 只改版本號（快速檢查＋E2E smoke）。
- **2026-12-08 UX11–UX19 完整驗證通過並推送 `v2-fix`**（unit＋golden 397、E2E 127，約 2.8＋4.8 分鐘；未發版）。全工具評審 21 項全部完成。第一次完整驗證時 E2E `seq-table` 失敗：UX13 讓上電時序預設改為 6 列的入門範本，UX12 的測試需要 12 列 → 測試改為明確選「車用顯示控制器」（另一個 commit），之後只重跑 E2E（`--e2e-only`）全過；unit＋golden 那次已全過、之後沒有改 HTML。同樣原因先前修了 frame-clipboard 與 flow-design。**下一步**：版本號——PR #13（V2.16.9）的分支已含 UX1–UX19，請使用者決定併入 V2.16.9 還是另發 V2.16.10；UX18 建議在 Windows 用實際注音／倉頡試一次。未做：起始畫面背景裝飾圖示調淡（S3 的一小部分）、流程圖回頭線改走左側（路由器不避開方塊）。`tests/legacy/e2e/zz-lcd.spec.js` 是 SF5 時誤提交的除錯測試（會截圖到舊 session 的暫存路徑），完整驗證會跑到它；可刪，等使用者決定。
- **2026-12-08 UX19 完成**（未發版）：F3 流程圖「匯出與預覽」對話框（PNG 1×／2×／3×、白色／透明背景、預覽與尺寸，Mermaid／JSON 先看內容）。全工具評審 21 項全部完成。快速檢查 patches、locales、pack；E2E flow-export（新增）、flow-design、flow-json-open、frame-clipboard、export-unify、flow-ime、flow-images、patch-anchors；unit vendor；golden flowchart（測試的匯出步驟改用對話框，黃金檔不變）。
- **2026-12-08 UX18 完成**（未發版）：F2 流程圖用中文輸入法直接命名（輸入法以 DevTools 協定模擬；實際注音／倉頡仍建議在 Windows 上手動確認一次）。另修兩個先前項目漏改的測試：frame-clipboard（UX13 起預設入門範本，改找 5V0）、flow-design（只檢查流程圖的修正）。快速檢查 patches、locales、pack；E2E flow-ime（新增，重複 3 次）、export-unify、flow-design、flow-images、flow-json-open、frame-clipboard、patch-anchors；unit vendor。
- **2026-12-08 UX17 完成**（未發版）：SC3 依日期比例（選用，預設等距）、空白時程「新增任務」、停用的新增分支有說明。快速檢查 patches、locales、pack；E2E schedule-date-scale（新增）、patch-anchors、schedule-readable、schedule-append；unit schedule.ui、schedule.dates、io.roundtrip、io.validate；golden schedule。
- **2026-12-08 UX16 完成**（未發版）：SC2 接續任務插入時後續任務順延。快速檢查 patches、locales、pack；E2E schedule-append（新增）；unit schedule.ui、schedule.dates、text.schedule、navigator；golden schedule。
- **2026-12-08 UX15 完成**（未發版）：A3 新方塊放在選取（或剛加入）方塊的右邊，上緣對齊。快速檢查 patches、locales、pack；E2E add-block-place（新增；未修正時失敗）、create-and-wire、new-block-name、wire-hint、export-and-language；unit core.add、block.vertical、conn.grid、conn.rotate、export.selfcontained、wire-colors、wire-kind。黃金檔不受影響（不經新增方塊）。
- **2026-12-08 UX14 完成**（未發版）：A2 整理預覽套用鈕固定在底部。快速檢查 patches、locales、pack；E2E arrange-apply（新增；未修正時失敗）及相關整理預覽測試。
- **2026-12-08 UX13 完成**（未發版）：S3 起始畫面精簡、P3 入門範本預設。背景裝飾圖示未調整（找不到可單獨調淡的元素，影響小）。快速檢查 patches、locales、pack；E2E start-simplify（新增）、start-top-fit、gamma-tool、gamma-vlc-order、toolbox*、start-tools、start-screen、patch-anchors、editor-tools、narrow-window、tools、shell-ids、audit-p3；unit vendor。
- **2026-12-08 UX12 完成**（未發版）：P1 時序表格跟隨選取與預設高度。快速檢查 patches、locales、pack；E2E seq-table（新增）、seq-rail-names（改為檢查全部修正都套用）、frame-clipboard、patch-anchors；unit vendor；golden sequence。
- **2026-12-08 UX11 完成**（未發版）：P2 新電源軌自動編號。快速檢查 patches、locales、pack；E2E seq-rail-names（新增）、frame-clipboard、patch-anchors；unit vendor；golden sequence。
- **2026-12-08 UX6–UX10 完整驗證通過並推送 `v2-fix`**（unit＋golden 397、E2E 全過 277 s；未發版）。`resize.text` 在完整驗證下又偶發失敗（縮小被拒：「未套用：方塊不重疊…」，代表佈局被稍後的補丁改掉）：測試在 createProject 後多等 1 s、拖曳前等手把可點到；之後完整驗證通過。
- **2026-12-08 UX10 完成**（未發版）：T2 PCB 計算依據、T3 錯誤位置。快速檢查 patches、locales、pack；E2E toolbox、editor-tools。
- **2026-12-08 UX9 完成**（未發版）：E1 匯出介面一致（架構圖即時預覽、用詞一致）。快速檢查 patches、locales、pack；E2E export-unify（新增）、export-foot、export-layout、export-dialog、export-adjust-note、flow-design、patch-anchors、svg-fonts；unit vendor、schedule.ui、text.export-schedule；golden flowchart、schedule、function。
- **2026-12-08 UX8 完成**（未發版）：E3 匯出預覽與結果移到底部。快速檢查 patches、locales、pack；E2E export-foot（新增）、export-layout、export-dialog、export-and-language、svg-fonts、slide-export-guard。
- **2026-12-08 UX7 完成**（未發版）：E2 匯出調整按鈕說明與回饋。快速檢查 patches、locales、pack；E2E export-adjust-note（新增）、export-dialog、export-and-language、slide-export-guard；unit arrange.compact、slide.frame、slide.fix。
- **2026-12-08 UX6 完成**（未發版）：F1 流程圖圖片存進專案。快速檢查 patches、locales、pack；E2E flow-images（新增）、flow-design、flow-json-open、frame-clipboard、autosave；unit io.roundtrip、io.validate、vendor；golden flowchart。
- **2026-12-08 VS1–VS2、UX1–UX5 完整驗證通過並推送 `v2-fix`**（未發版）：unit＋golden 除 `resize.text` 外全過（負載下偶發：拖曳後 200 ms 內尺寸未更新；單跑 2 次都過；測試改為最多等 2 s 讓尺寸更新），E2E 全過（237 s）。
- **2026-12-08 UX5 完成**（未發版）：SC1 時程開啟 100%、卡片字 12／11 px。快速檢查 patches、locales、pack；E2E schedule-readable（新增）；unit schedule.*、text.schedule、text.export-schedule；golden schedule（未變）。
- **2026-12-08 UX4 完成**（未發版）：A1 連線提示（接點外圈、提示文字、首次連線提示）。快速檢查 `--changed`（wire-hint 新增）＋ create-and-wire、rename-inplace、tips-place、patch-anchors；golden function、power、layout。
- **2026-12-08 UX3 完成**（未發版）：編輯畫面「小工具」選單與 Ctrl+K 小工具結果。另 VS2：patches.mjs 編譯補丁區塊，語法錯誤直接報檔名。快速檢查 `--changed`（editor-tools 新增）＋ toolbox、gamma-tool、tools、patch-anchors、narrow-window。
- **2026-12-08 UX2 完成**（未發版）：有專案時建立專案改為選擇對話框；設計名稱旁「＋」。快速檢查 `--changed`（project-choice 新增）＋ designs-save-reopen、start-screen、autosave、status-notice、patch-anchors、create-and-wire。
- **2026-12-08 UX1 完成**（未發版）：起始畫面上方列量測後收合。快速檢查 `v2:check --changed`（start-top-fit、gamma-tool…）＋ narrow-window、start-tools、gamma-tool、start-screen、patch-anchors。
- **2026-12-08 VS1 驗證加速**（使用者要求）：E2E 開啟 index.html 的副本，字型改指向暫存檔（`tests/legacy/e2e/helpers.js` `e2eIndex()`，與單元測試的 load-app 相同做法；文字度量不變）。原因：Playwright 對 iframe 內元素的每個動作都會經由 DevTools 讀取 iframe 元素（含 9 MB 的 srcdoc），每次點擊約 1.3 s。E2E 419 s → 228 s，完整驗證約 9.5 → 6.4 分鐘。`svg-fonts.spec.js` 與 `V2_E2E_REAL_FONTS=1` 仍用原檔。新增 `npm run v2:check -- --changed`（快速檢查＋自動挑相關測試）。試過單元與 E2E 同時跑：只快 5%，且負載下有測試失敗，未採用。
- **2026-12-08 V2.16.9 併入 FC1–FC4**（使用者要求；版本號不變）。CHANGELOG-V2 的 V2.16.9 一節改為涵蓋 FC1–FC4，PR [Hugo-eternal/ArchFlow#13](https://github.com/Hugo-eternal/ArchFlow/pull/13) 說明已更新，待使用者合併進 `release`。最後一次完整驗證：FC1–FC4 後（unit＋golden 397、E2E 97）。
- **2026-12-08 FC1–FC4 完整驗證通過**（unit＋golden 397、E2E 97；未發版）並推送 `v2-fix`。FC2–FC4 各自的 commit 未含黃金檔更新（在其後的黃金檔 commit），單獨檢出時 golden flowchart 會失敗。
- **2026-12-08 FC1–FC4 黃金檔更新**（有意的行為修正，已記錄於 CHANGELOG-V2）：流程圖 golden 的 canvas、SVG、.flow.json 快照；vendor 測試比對 vendor＋原始碼修正。
- **2026-12-08 FC4 完成**（未發版）：流程圖匯出加標題與日期。快速檢查 patches、locales、pack；E2E flow-design。
- **2026-12-08 FC3 完成**（未發版）：流程圖數值與單位不拆行。快速檢查 patches、locales、pack；E2E flow-design。
- **2026-12-08 FC2 完成**（未發版）：流程圖排版層距 32 px、主幹等寬 180 px；起始畫面範例重新排版。快速檢查 patches、locales、pack；E2E flow-design、flow-json-open。
- **2026-12-08 FC1 完成**（未發版）：流程圖開啟時可讀的縮放；新增殼層 srcdoc 原始碼修正清單 `FRAME_SRC_FIXES`。快速檢查 patches、locales、pack；E2E flow-design（新增）、frame-clipboard。
- **2026-12-08 發佈 V2.16.9**（使用者要求：V2.16.8 未合併，併入本版；`AF_VERSION`；DS1–DS4、CQ1–CQ5、EX1–EX2、TB1、TB4–TB9）。完整驗證通過於 TB9 後（unit＋golden 397、E2E 92）；發佈 commit 只改版本號：快速檢查＋E2E smoke、start-screen、toolbox。PR [Hugo-eternal/ArchFlow#13](https://github.com/Hugo-eternal/ArchFlow/pull/13) 改名為 V2.16.9，待使用者合併進 `release`。
- **2026-12-08 TB9 完整驗證通過**（unit＋golden 397、E2E 92；未發版）並推送 `v2-fix`。
- **2026-12-08 TB9 完成**（未發版）：Tool Box「單位換算」小工具；PCB 線寬「壓降與功耗」常駐並加允許壓降反算。快速檢查 patches、locales、pack；E2E toolbox-units（新增）、toolbox、toolbox-divider、patch-anchors。
- **2026-12-08 EX1、EX2 完整驗證通過**（unit＋golden 397、E2E 91；未發版）並推送 `v2-fix`。
- **2026-12-08 EX2 完成**（未發版）：流程圖 `.flow.json` 可用「開啟 JSON 專案」開啟（引擎 L558）。快速檢查 patches、locales、pack；unit io；E2E flow-json-open（新增）、designs-save-reopen、frame-clipboard。測試名稱保持 ASCII：本環境下 setFiles 從非 ASCII 的輸出資料夾讀檔失敗。
- **2026-12-08 EX1 完成**（未發版）：上電時序／流程圖 iframe 的剪貼簿權限（複製圖片、複製時序表、Mermaid）。快速檢查 patches、locales、pack；E2E frame-clipboard（新增）、patch-anchors、designs-save-reopen。
- **2026-12-08 TB8 完成，完整驗證通過**（unit＋golden 397、E2E 88；未發版）並推送 `v2-fix`。第一次 E2E 失敗於 toolbox.spec.js 主測試在負載下超過 60 秒（步驟變多），加 `test.slow()` 後重跑 E2E 全過：PCB 線寬加「單位換算與線路電阻」卡片（長度、銅厚、截面積＋AWG、溫度、電阻／壓降／功耗），預設收合。快速檢查 patches、locales、pack；E2E toolbox、toolbox-divider、patch-anchors。
- **2026-12-08 TB7 完成，完整驗證通過**（unit＋golden 397、E2E 88；V2.16.8 之後，未發版）並推送 `v2-fix`：PCB 線寬圖表加 IPC-2152／IPC-2221 外層／內層切換（IPC-2221 僅對照）。快速檢查 patches、locales、pack；E2E toolbox、toolbox-divider、patch-anchors。
- **2026-12-08 發佈 V2.16.8**（使用者要求；`AF_VERSION`；DS1–DS4、CQ1–CQ5、TB1、TB4–TB6）。完整驗證通過於 TB6 後（unit＋golden 397、E2E 88）；發佈 commit 只改版本號：快速檢查＋E2E smoke、start-screen、toolbox。PR [Hugo-eternal/ArchFlow#13](https://github.com/Hugo-eternal/ArchFlow/pull/13) 合併進 `release`（待使用者合併）。
- **2026-12-08 TB6 完整驗證通過**（unit＋golden 397、E2E 88）並推送 `v2-fix`（未發版）。
- **2026-12-08 TB6 完成**：PCB 線寬只看環境溫度（維持 25 °C 規範的安全餘裕；上限 125 °C 收進進階設定；降額表；技術細節收合含圖表）。快速檢查 patches、locales、pack；E2E toolbox、toolbox-divider、patch-anchors、start-tools。
- **2026-12-08 TB5 完整驗證通過**（unit＋golden 397、E2E 88）並推送 `v2-fix`（未發版）。
- **2026-12-08 TB5 完成**：PCB 線寬加「IPC-2152 圖表查詢」（IPC-2221 圖 6-4 的兩張對齊圖；IPC 最小查法＋規則線寬反查溫升與線路溫度）。快速檢查 patches、locales、pack；E2E toolbox、toolbox-divider、patch-anchors。使用者對「建議線寬取較大值／銅電阻溫度修正」尚未決定（A／B／C 方案），先不做。
- **2026-12-08 TB1＋TB4 完整驗證通過**（unit＋golden 397、E2E 88；第一次 unit 有 1 項偶發失敗，重跑全過）並推送 `v2-fix`（未發版）。
- **2026-12-08 TB4 完成**：PCB 線寬改用 IPC-2152 基準曲線擬合（SMPS.us／Olson），輸入環境溫度與線路最高溫度（預設 85／105 °C），溫升＝相減；移除內外層選項；超出擬合範圍時提示。快速檢查 patches、locales、pack；E2E toolbox、toolbox-divider、start-tools、patch-anchors。修正係數（板厚、銅平面）找不到可靠公式，未做。
- **2026-12-08 TB1 完成**：`legacy/tools/pcb-trace-width.html`（由補丁 89 `@embed`）。計算公式不變（IPC-2221，已確認 2 A／1 oz／外層／10 °C＝30.8 mil）。快速檢查 patches、locales、pack；E2E toolbox（加 TB1 斷言）、toolbox-divider、start-tools、tools、patch-anchors。
- **2026-12-08 CQ1–CQ5 完成，完整驗證通過**（unit＋golden 397、E2E 88）並推送 `v2-fix`（未發版）。黃金檔沒有變動。
- **2026-12-08 CQ5 完成**：新補丁 `38b-notice-clear.js`（引擎）在 window 捕捉階段的 pointerdown／keydown 清除較舊的 `#notice`（600 ms 內、或同一事件先寫入、觀察者還沒看到的訊息保留；輸入欄位內打字、狀態列上點按不清除）。引擎 L554 建立專案的訊息改成「要新增或管理圖面，用設計名稱旁的 ▾ 選單」（中英）。快速檢查 patches、locales、pack；unit 所有讀 notice 的 15 個檔案；E2E status-notice（新）、context-menu、terms、shell-ids、text-box。下一步：完整驗證後推送 CQ1–CQ5。
- **2026-12-08 CQ4 完成**：新補丁 `81b-tips-place.js`（殼層）用 CSS `translate` 把首次提示卡移到左下／右上／右下（縮放控制上方）中不蓋方塊、線名、圖面文字、圖例、縮放控制的位置；都會蓋到時收成 U2 小按鈕（1024 寬的入門範本即是）。補丁 32 的選取列障礙物加入圖面文字（以文字範圍，不用整個文字框）。**未改**：第一次適合畫面的縮放與置中（`fit`／`fitReadable` 會改黃金檔的視角，ZM1 已決定不改）；1440 寬的「偏左」其實是副標題文字框寬度，內容是置中的。快速檢查 patches、locales、pack；E2E tips-place（新）、tips-compact、floating-overlap、selbar、selbar-wire、patch-anchors、narrow-window、context-menu、resize-center。下一項 CQ5。
- **2026-12-08 CQ3 完成**：引擎 L2547–2550、L2582 的 `#inspector .af15-seg` 改成 DESIGN.md 的面板內（輕）樣式（#EEF2F6 軌道、白色選中塊、#405366 字、高 28 px）；補丁 10 讓 `.v2f-view` 的設計檢視保留重樣式（1 px 框、35 px、實心墨色）。快速檢查 patches、locales、pack；unit contrast、text.style、inspector.layout、view-emphasis、schedule.ui、core.designmode、readability；E2E type-scale、target-size、text-contrast、focus-ring、inspector-top、text-box、wire-kind、create-and-wire、patch-anchors。下一項 CQ4。
- **2026-12-08 CQ2 完成**：新補丁 `83c-selbar-wire-colour.js`（殼層）在線路選取列的色點群組前加 `.v2f-sb-colour`（顯示目前顏色、aria-expanded），色點群組沒有 `data-v2f-open` 時隱藏；選色、點列外、Esc、換選取都會收起。`window.afWireColour`。快速檢查 patches、locales、pack；E2E selbar-wire（加 CQ2）、selbar、selbar-swatches（線路先點開色盤）、wire-kind、patch-anchors、floating-overlap、target-size、focus-ring。下一項 CQ3。
- **2026-12-08 CQ1 完成**（`/impeccable critique` 30/40，使用者選五項全做）：新補丁 `83b-selbar-wire-trim.js`（殼層 CSS）隱藏線路選取列的 `.af2-sb-dashes` 與「箭頭」鈕。根因：殼層 `_g()`／`Mg()` 以 `#inspector .af15-wire .af15-seg` 的第 2、3 個當線型、箭頭，AD1 把「類型」放在第一個後錯位。快速檢查 patches、locales、pack；E2E selbar-wire（新）、selbar、selbar-swatches、wire-kind、patch-anchors、floating-overlap。下一項 CQ2。
- **2026-12-07 DS1–DS4 完成，完整驗證通過**（unit＋golden 397、E2E 81）並推送 `v2-fix`（未發版）。完整驗證第一次失敗於 golden `function`、`power` 的 `panels.json`：DS2 刻意移除的「2 以上在線中央畫斜線與數字 預覽」，只有這段差異，已更新黃金檔（另一個 commit，寫入 CHANGELOG），兩個 golden 重跑通過，E2E 全部通過。
- **2026-12-07 DS4 完成**：引擎刪除 `#view::after` 提示（L128 的「拖曳畫布移動視野／滾輪縮放」、L163 配色、L1480 `data-grid-hint` 內容、L1514 `view.dataset.gridHint`；同一行內刪除，行號不變），補丁 81 刪對應位移規則；新補丁 `39-status-quiet.js`（DS4，殼層）在架構圖／電源設計隱藏 `.af2-status-stats`（`#stats` 不變，時程、流程圖、時序照舊）。快速檢查 patches、locales、pack；unit canvas.quiet（新）、navigator、core.multiselect、schedule.ui、smoke、conn.grid；E2E patch-anchors、narrow-window、tips-compact、floating-overlap、shell-ids、text-contrast、grid-popover、smoke。下一步：完整驗證後推送 DS1–DS4。
- **2026-12-07 DS3 完成**：刪除補丁 `31-clipboard-buttons.js`（N2b；圖示移到 33-context-menu，60-multi-select 不再呼叫 `syncClipButtons`）；新補丁 `31-zoom-fit.js`（DS3，殼層）以 CSS 隱藏工具列的「適合畫面」，在 `.zoomtools` 最後加 `#v2fZoomFit`（點隱藏的 V1 `#fit`）；F 鍵、指令面板與右鍵選單不變。快速檢查 patches、locales、pack；unit core.clipboard（N2b 測試改成 DS3）、core.multiselect；E2E resize-center、floating-overlap、patch-anchors、shell-ids、keyboard-canvas、context-menu、narrow-window、shortcut-sheet、target-size、focus-ring、select-all。下一項 DS4。
- **2026-12-07 DS2 完成**：引擎 L2982 線數說明改成輸入框的 `title`，L2983–2984 預覽列與 L2557–2559 預覽 CSS 改成空行（行號不變）；補丁 78 刪 `.v2f-lines-hint`。快速檢查 patches、locales、pack；unit wire-multi、wire-kind、wire-colors、text.style、inspector.layout；E2E create-and-wire、wire-kind、selbar、selbar-swatches、swatch-row、inspector-top、type-scale、target-size、patch-anchors。下一項 DS3。
- **2026-12-07 DS1 完成**（`/impeccable distill`，使用者選四組 DS1–DS4）：引擎 L314 在架構圖／電源設計不再加 `p.empty-inspector`（時程等其他設計照舊）；補丁 10、77、85 說明縮短，77 色塊改一列，85 未勾選時只留勾選框與一行說明。快速檢查 patches、locales、pack；unit wire-colors、slide.frame、slide.fix、view-emphasis、inspector.check／layout／settle、core.view、core.designmode、schedule.ui；E2E slide-frame、inspector-top、patch-anchors、type-scale、target-size、text-contrast、narrow-window、wire-kind、floating-overlap。下一項 DS2。
- **2026-12-07 ZM1 退回**（使用者：不用更新黃金檔，退回）。ZM1（L562 `closeStart(true)`，開檔至少 75%）造成 golden `layout` 視角與 golden `power` SVG 上緣 1 px 的差異，使用者決定不更新，程式回到 8ab5e0c（整理後完整驗證通過的狀態）。已知行為：瀏覽器放大 150% 時從起始畫面開 JSON，入門方塊圖只顯示 45%（畫布只剩約 530 px，開檔用整張圖塞進畫布、最小 20%）。待辦只剩 SF2（待決定）、SF8（先不做）。
- **2026-12-07 整理倉庫（使用者確認清單 A、B）**：A 移除 V3（`src/`、`tests/unit`、`tests/e2e`、`tests/tools`、`tests/golden` 的 V3 測試與 `project.v3.json`、`i18n/`、6 個 V3 檢查腳本、vite／tsconfig／V3 的 vitest、playwright 設定、`CHANGELOG.md`、`docs/v3-plan|progress|prompts|port-checklist|layout-callgraph`；`package.json` 只留 V2 指令與 `@playwright/test`、`vitest`，重產 lock；`tests/README.md` 改寫成 V2 版；CLAUDE.md 改為 V3 只在 `v3-refactor`）。B 移除 `scripts/audit/`、`docs/fb-review/`、`docs/review-2026-12-04.md`、`docs/lcd-module-mock.html`（本文件中指向它們的連結是歷史紀錄）。C 類（vendor、ui-ux-pro-max、v2-screens、PRODUCT／DESIGN）保留。在 `v2-fix` 刪除；V2.16.7（Hugo-eternal/ArchFlow#11）已先合併進 `release`，整理另開 PR [Hugo-eternal/ArchFlow#12](https://github.com/Hugo-eternal/ArchFlow/pull/12) 進 `release`（待使用者合併）。**完整驗證通過**（整理後；unit＋golden 396、E2E 81）。
- **2026-12-07 發佈 V2.16.7**（使用者要求；`AF_VERSION`；CR8–CR14）。完整驗證通過於 CR14 後（unit＋golden 396、E2E 81）；發佈 commit 只改版本號：快速檢查＋E2E smoke、start-screen、toolbox。發佈 PR [Hugo-eternal/ArchFlow#11](https://github.com/Hugo-eternal/ArchFlow/pull/11)（`v2-fix` → `release`）已合併。
- **2026-12-07 CR11–CR14 全部完成，完整驗證通過**（unit＋golden 396、E2E 81）並推送 `v2-fix`（未發版）。待辦只剩 SF2（待決定）、SF8（先不做）。
- **2026-12-07 CR14 完成**：快速檢查 patches、locales、pack；E2E slide-export-guard（新增 16:9 尺寸與 4:3 原始大小；刪掉測試裡寫到舊 session 暫存目錄的截圖）、slide-frame、export-dialog、svg-fonts。
- **2026-12-07 CR13 完成**：Tool Box 開著時 `document.body` 其他子元素設 `inert`（只還原自己設的）。快速檢查 patches、locales、pack；E2E toolbox（新增 CR13，未修正時焦點跑到起始畫面的卡片）、toolbox-divider、gamma-tool、tools、start-screen、patch-anchors。
- **2026-12-07 CR12 完成**：快速檢查 patches、locales、pack；unit metric-units（新增 CR12：μ、µ、u）。
- **2026-12-07 CR11 完成**（使用者：也修 code review 第 4–7 項，CR11–CR14）：快速檢查 patches、locales、pack；unit metric-units（新增 CR11，未修正時存成 2000000）。
- **2026-12-07 程式審查修正 CR8–CR10**（使用者：修 code review 第 1–3 項；清單在「程式審查修正（2026-12-07）」）。CR8 完成：快速檢查 patches、locales、pack；unit metric-units（新增逗號案例）。CR9 完成：快速檢查 patches、locales、pack；unit core.clipboard（新增 CR9，未修正時失敗）。CR10 完成：快速檢查 patches、locales、pack；unit core.multimove（新增 CR10，未修正時失敗；pointercancel 用真的滑鼠拖曳＋送出事件，失去捕捉用送出的 lostpointercapture，因為無頭 Chromium 的 CDP 滑鼠拿不到實際的指標捕捉）、core.clipboard；E2E smoke、select-all。**完整驗證通過**（CR10 後；unit＋golden 394、E2E 80）並推送 `v2-fix`（未發版）。之後使用者要求再修第 4–7 項（CR11–CR14，見上方）。
- **2026-12-05 功能方塊審查完成**（實務驗證、視覺 mockup、編輯互動、同類工具對標）：彙整與 mockup 在 `docs/fb-review/`，清單 FB1–FB19 在「功能方塊優化」，等使用者決定。已複驗：FB1 線數開檔遺失、FB3 接腳順序、FB4 雙擊誤建文字框、車用範本匯出無接腳名與方向。
- **2026-12-04 外部稽核完成**（UX、視覺、程式、無障礙與效能四個 agent）：彙整在 `docs/review-2026-12-04.md`，清單 R1–R18 在「外部稽核建議」，等使用者決定順序。V2.16.2 已合併進 `release`（Hugo-eternal/ArchFlow#6）。
- **2026-12-03 已發佈 V2.16.2**（CR1–CR7）；發佈 PR Hugo-eternal/ArchFlow#6（`v2-fix` → `release`）待使用者合併。
- **2026-12-07 TB1 工具箱完成並推送 `v2-fix`**（未發版）。快速檢查：patches、locales、pack；E2E toolbox（新增）、gamma-tool（卡片數 6）、patch-anchors、tools、start-screen、start-tools、narrow-window。完整驗證未跑（殼層補丁，未動共用核心；下一批推送或發版前跑）。下一步仍是 FB4。
- **2026-12-07 TB2 電阻分壓／回授計算加入 Toolbox 並推送 `v2-fix`**（未發版）。快速檢查：patches、locales、pack；E2E toolbox-divider（新增）、toolbox、gamma-tool、patch-anchors。完整驗證未跑（殼層補丁＋工具頁；下一批推送或發版前跑）。下一步仍是 FB4。
- **2026-12-07 發佈 V2.16.4**（使用者要求；`AF_VERSION`；TB1、TB2、TB1 Esc 修正）。**完整驗證通過**（unit＋golden 377、E2E 75）。第一次 v2:check 失敗於 `svg-fonts.spec.js`：Toolbox 從未開啟時 `!getElementById(...)?.hidden` 為真，攔截了所有 Esc，匯出對話框關不掉；改成先確認 scrim 存在（2eb146d，新增回歸測試）。PR [Hugo-eternal/ArchFlow#8](https://github.com/Hugo-eternal/ArchFlow/pull/8) 合併進 `release`（待使用者合併）。下一步仍是 FB4。
- **2026-12-07 TB3 名稱改為 Tool Box**（未發版；V2.16.4 已合併進 `release`）。快速檢查：patches、locales、pack；E2E toolbox、toolbox-divider、gamma-tool、patch-anchors。下一步仍是 FB4。
- **2026-12-07 發佈 V2.16.5**（使用者要求，並指示不跑完整驗證；`AF_VERSION`；TB3）。**完整驗證未跑**（上次通過是 V2.16.4）；快速檢查＋E2E toolbox、smoke、start-screen。PR [Hugo-eternal/ArchFlow#9](https://github.com/Hugo-eternal/ArchFlow/pull/9) 合併進 `release`（待使用者合併）。下一步仍是 FB4。
- **2026-12-07 FB4 完成**（使用者：工具評估先不做，接續待辦）。雙擊接腳名稱／線路改為就地改名（依幾何找接腳名稱與線段，因為接腳名稱不接收指標事件、線路第一下就重畫）；F2／Enter 改名選取的方塊名稱、接腳或線路（焦點在輸入框、清單、選單、對話框時不觸發；忽略程式送出的按鍵）。接腳改名共用 `afRenamePin`（面板欄位同一路徑）。行數不變。快速檢查：patches、locales、pack；E2E rename-inplace（新增，未修正時 3 項都失敗）、text-box、selbar、frames-panel、smoke、patch-anchors；unit 與接腳相關 121 項。**完整驗證之後通過**（unit＋golden 377、E2E 78；涵蓋 TB3 與 FB4）。下一步：FB2 或 FB7 其餘（使用者決定）。
- **2026-12-07 VB1 同時顯示電源與功能**（使用者要求）。`model.afViewBoth`；改 AD2 的實際生效層 `viewEmphasis`（不加包覆層）。快速檢查：patches、locales、pack；unit view-emphasis（新增 VB1）、core.view、export.fnview、core.multiselect；E2E start-screen、terms、patch-anchors。**完整驗證通過**（unit＋golden 378、E2E 78）。
- **2026-12-07 FB2 完成**。匯出頁面是「投影片框」、框為實際大小且框外有方塊時，按「匯出檔案」先在對話框內詢問：改匯出整張圖（預設焦點）／仍只匯出框內／取消；貼合內容的框不檢查。16:9 投影片框與「PPT 投影片 2560×1440」同值，改頁面時依選項元素選取。快速檢查：patches、locales、pack；E2E slide-export-guard（新增）、slide-frame、svg-fonts、toolbox、patch-anchors、smoke；unit slide.*、export.* 46 項。完整驗證未跑（下一批推送前）。下一步：FB7 其餘。
- **2026-12-07 發佈 V2.16.6**：Hugo-eternal/ArchFlow#9 已合併進 `release`（merge 360da09，含 6e583a1），PR 標題改為 Release V2.16.6。完整驗證最後通過於 FB5／FB8 之後；之後只改版本號（R1–R3 已移除）。待辦只剩 SF2（待決定）、SF8（先不做）。
- **2026-12-07 R1–R3 程式移除**（使用者：用不到）：還原 `40-autosave.js`、`85-slide-frame.js` 與兩份 HTML 的 R2／R3 改動，刪除 `41-flow-images.js` 與三個測試檔；程式回到 FB5／FB8 完整驗證通過時的狀態，只差版本號 V2.16.6。V2.16.6 檔案重新產生。
- **2026-12-07 V2.16.6 建置（不發佈）**：使用者要求出 V2.16.6 檔案、不合併到 `release`，並刪除非必要的檢查項目（AU10、R4–R18、R17a–h、ED1–ED6、PF1–PF8 劃掉）；剩 SF2（待使用者決定）、SF8（先不做）。R1–R3 後的完整驗證被使用者中斷，**完整驗證未跑**；版本 commit 跑快速檢查＋unit io.*、flow.images、core.autosave、golden；E2E autosave、autosave-tabs、patch-anchors。PR Hugo-eternal/ArchFlow#9 仍開著，會跟著 `v2-fix` 更新，合併前要先確認。
- **2026-12-07 R3 完成（已複驗：圖片只存在記憶體的 `afFlowHost.images`，專案檔只有 id）**：`projectData`（L555）加上 `afFlowImages`（只含流程圖用到的圖片）；開檔外層（L2332）在載入設計前把圖片放回對應表；只接受 png／jpeg／gif／webp／bmp 的 data URL，最多 200 張、6 MB；殼層存檔時「圖片只在本次開啟期間保留」的提醒改為隱藏（殼層補丁，anchor `editor .af2-toasts`）。自動暫存同樣帶著圖片（受 4.5 MB 上限）。快速檢查＋unit `flow.images`（新）、`io.roundtrip`、`io.open-transaction`、golden；E2E `patch-anchors`、`autosave`。
- **2026-12-07 R2 完成**：開檔外層（L2332）的快照加上線路樣式（記憶體與 localStorage 原值），開檔失敗時一併還原；L1009 只接受 `bindings.nodes`／`designs` 與 `catalog` 都是物件的在地化資料，否則不翻譯（以前 `nodes:null` 會讓之後的「新專案＋範例」TypeError）；`afSlide.x／y` 絕對值須 < 1e6（與設計鏡頭相同）；驗證器的內部代碼改成無空白（`pin-ref` 等），開檔對話框改顯示通用句子。名稱綁定（afBindings）在 IIFE 內、只在成功後改寫，不放進快照。快速檢查＋unit `io.open-transaction`（新）、`io.validate`、`io.roundtrip`、slide 系列、`locale.tidy`、golden。
- **2026-12-07 R1 完成**：每個分頁自己的暫存 key（`archflow-v2-autosave:<分頁>`，分頁 id 存在 sessionStorage，重新整理仍找得到）；分頁以心跳（`archflow-v2-alive:`，7 秒）表示仍開著；啟動時先提供本分頁的暫存，否則提供已關閉分頁中最新的一份（含舊的共用 key），恢復後搬到本分頁並刪除原 key；寫入失敗時刪掉本分頁的舊副本並提示一次。快速檢查＋E2E `autosave-tabs`、`autosave`；unit `core.autosave`。
- **2026-12-07 FB6、FB10、FB12 刪除**（使用者：編輯區待辦不要了，接續其他項目）。ED1–ED4 未刪，仍等使用者決定順序。下一步：R1（自動暫存）起依序做 R 項。
- **2026-12-07 FB8 完成**：屬性面板接腳的 IN／OUT 標籤循環加上電源、GND（原本只有輸入／輸出／雙向；隱藏的 V1 方向選單也沒有這兩個選項，所以無法設定）。從電源／GND 接腳拉出的新線是電源線（既有的 `afWireKind`）。既有的線不改種類。快速檢查＋unit `pins.power-type`、`pins.order`、`block.pins`；E2E `patch-anchors`。FB5 的重心法其實已在 `afArrangeIO`（分數＝相連接腳位置平均）；多輪排列在樹狀圖一輪就收斂，先不做。**完整驗證通過**（FB5 接腳排序、FB8、黃金檔更新後；unit＋golden 391、E2E 80）並推送 `v2-fix`。第一次完整驗證失敗在 `golden/power`：面板接腳說明文字是 FB5／FB8 有意改的，更新黃金檔並記在 CHANGELOG。下一步：FB6（屬性面板縮成一屏）或 FB10（線名避開，併 R5）。
- **2026-12-07 FB5 接腳排序（Alt＋↑↓、面板拖曳）完成**：接腳與同一邊的鄰居換位置，該邊原有的位置（t、網格 afGridOffset）不變；鎖定的接腳與鎖定的方塊不動；移動的接腳上的線清掉手動路徑重新走線；一次復原。焦點在面板接腳列或在畫布選取接腳時 Alt＋↑↓；拖曳接腳列（名稱、所在邊、刪除鈕以外，含 IN／OUT 標籤；拖曳後不會切換方向）。快速檢查＋unit `pins.order`、`pins.arrange`、`pins.delete`、`core.multimove`；E2E `rename-inplace`、`patch-anchors`。FB5 剩重心法與多輪排列。
- **2026-12-07 FB7 全部完成**：名稱加序號、數值欄單位、熱區 ≥ 16 px、Alt＋拖曳複製（各一個 commit）。Alt＋拖曳：按住 Alt（Mac Option）拖曳方塊，拖出複本、原方塊不動；多選時整組（含之間的線）一起複製；複製＋移動一次復原；只點不拖或放到其他方塊上則還原；`pasteSet` 拆出 `placeSet`（不 render／commit）。快速檢查＋unit `core.multimove`、`core.clipboard`。**完整驗證通過**（9f25bcb；unit＋golden 388、E2E 80），已推送 `v2-fix`。下一步： FB5 其餘、FB6、FB10、FB12。
- **2026-12-07 FB7 部分完成（Ctrl＋A、Ctrl＋D、多選加區域框、刪除接腳不確認）**，各一個 commit。**完整驗證通過**（unit＋golden 381、E2E 80；涵蓋 FB2 與這四項）。FB7 剩下：Alt 拖曳複製、~~接點與縮放把手熱區 ≥ 16 px~~（2026-12-07 完成，`67-hit-areas.js`，`hit-areas.test.js`）、~~複製的方塊名稱加序號~~（2026-12-07 完成，`core.clipboard.test.js`）、~~數值欄接受「3.3V」~~（2026-12-07 完成，`66-metric-units.js`，`metric-units.test.js`）。
- **2026-12-07 發佈 V2.16.3**（使用者要求；`AF_VERSION`；FB1、FB3、FB5 基本、FB7 搜尋、R17i）。完整驗證在 f4a72e2 前通過（unit＋golden 377、E2E 72）；發佈 commit 只改版本與文件：快速檢查＋unit io.roundtrip、golden layout、E2E smoke、start-screen、credit-help。PR [Hugo-eternal/ArchFlow#7](https://github.com/Hugo-eternal/ArchFlow/pull/7) 合併進 `release`（待使用者合併）。
- **2026-12-07 FB1、FB3、FB7（側欄搜尋）、FB5（基本）完成並推送 `v2-fix`**（使用者：開始修正、一項一 commit）。**完整驗證通過**（FB5 後，E2E 72 項）。下一步：FB4（雙擊接腳名稱／線路就地改名、F2／Enter），修法見 `docs/fb-review/editor-code-directions.md` 第二節；之後 FB7 其餘、效能 PF1＋PF2。
- **2026-12-07 R17i 完成並推送 `v2-fix`**（使用者決定：作者姓名移到使用說明；FB9 只保留概念、FB11 不調整）。快速檢查：patches、locales、pack；E2E credit-help（新增）、patch-anchors、narrow-window、shortcut-sheet。完整驗證未跑（只加一個殼層 CSS／說明補丁，未動共用核心；下一批推送前跑）。下一步：等使用者選擇 R／FB／ED／PF 的實作順序（建議見 `docs/fb-review/editor-code-directions.md`）。
- **2026-12-03 程式審查修正 CR1–CR7 完成並推送 `v2-fix`**（清單在「程式審查修正」；未發版）。完整驗證通過（見「最後通過的驗證」）。CR1 完成，快速檢查：patches、locales、pack；unit slide.fix（新增滿紀錄案例）、slide.frame、block.pins、arrange.compact。CR2 完成，快速檢查：patches、locales、pack；E2E gamma-vlc-order（新增雙向）、gamma-tool、patch-anchors。CR3 完成，快速檢查：patches、locales、pack；unit slide.fix（新增無文字案例）、slide.frame。CR4 完成（`slideKeepPlace`），快速檢查：patches、locales、pack；unit slide.frame（新增）、slide.fix、templates.slide、io.roundtrip；E2E slide-frame。CR5 完成（`slideMemo`／`slideSig`；100 方塊重畫 224 → 0.4 ms），快速檢查：patches、locales、pack；unit slide.frame（新增）、slide.fix、templates.slide、lcd.module、export.legend；E2E slide-frame、export-dialog。CR6 完成，快速檢查：patches、locales、pack；unit arrange.compact（新增）、slide.fix、templates.slide；E2E slide-frame。CR7 完成，快速檢查：patches、locales、pack；unit block.pins、slide.fix、templates.slide。下一步：完整驗證後推送（未發版）。完整驗證未跑（全部完成後推送前跑）。
- **完整驗證第一次失敗（SF3–SF9 後）**：`frames` F1（框住全部方塊的區域框，名稱標籤被說明文字蓋住，拖不動）與 `lcd.module`（插入位置因標題改變，40 吋放大撞到電源方塊被拒，後續兩項連鎖失敗）。都由 SF6 造成：標題改放最上緣 −126／−90（標籤讓開）；`lcd.module` 面板測試先把模組移到空處再放大（預期值不變）。
- **2026-12-03 分支規則**（使用者）：建立 `V2-fix_test`；以後不再新增分支，直接在 `v2-fix` 提交推送（見 CLAUDE.md「分支」）。PR #5（`claude/tender-hawking-pphfsj` → `release`）已合併，該分支已刪除。
- **2026-12-03 已發佈 V2.16.1**（GT1–GT5、TS1）。
- **2026-12-03 GT1–GT4 完成**（`legacy/tools/gamma-tuner.html`，`npm run patches` 嵌入）。快速檢查：patches、locales、pack；E2E gamma-vlc-order（新增）、gamma-tool、patch-anchors。未發版。
- **2026-12-03 已發佈 V2.16.0**（`AF_VERSION`；SF3–SF13、BD1–BD5、EX1、LM13a–d、CN1）。下一步：使用者新需求；待決定 L1（依投影片比例編排）、SF2（多頁）、SF8（先不做）。
- **2026-12-03 EX1 完成**（L3265 起範本、L3346 build、L1257 多腳最小高度、L336 fit 先畫框、L317 U14、L10440 BD5 CSS、85 SF13）。快速檢查：patches、locales、pack；完整單元（只有 core.render-perf 高負載不穩定）、E2E 全部（resize-center 修正後通過）。下一項：發佈 V2.16.0。
- **2026-12-03 評估不做**：「方塊只顯示名稱」（省去副標題與電源標註）。實測方塊高度 −33%、寬度不變；01 電源樹 88% → 100%，02 車用 63% → 67%。使用者決定不做。
- **2026-12-03 SF10–SF12、BD1–BD4 合併回 `v2-fix`**（使用者同意更新 golden power panels）。尚未發版。待決定：L1 依投影片比例編排、SF2 多頁（01、02 範例仍需其一才能 1:1）。
- **完整驗證（23ebc88）**：單元＋golden 77 個檔案 360 項只剩 golden `power` panels.json（BD1 的「不顯示」，有意的改變，**待使用者同意更新快照**：`npx vitest run -c vitest.legacy.config.js tests/legacy/golden/power.test.js -u`）；`core.render-perf` 這次通過；E2E 70 項全過（`-- --e2e-only`）。**尚未推送**（等快照更新後重跑完整驗證再推）。
- **完整驗證（BD1–BD4 後）第一次失敗**：golden `power` panels（BD1 的「不顯示」，待使用者同意更新）；`view-emphasis` 以「電壓」字樣判斷匯出有數值（BD2 造成，改用單位判斷）；`core.render-perf` 在完整驗證高負載下 196 次樣式重算（單獨跑與 BD3 前都通過，重跑確認）。
- **2026-12-03 BD4 完成**（L10440 CSS 同一行；DESIGN.md「圖面字級」）。實測（BD1–BD3＋調到投影片可讀）：入門 100%／13 pt；01 電源樹 88%／13 pt（三排錯開，高度放不下 540）；02 車用 63%／13 pt，LCD 面板 520 → 260。最小字全部 13 pt，但 01、02 仍需 L1（依比例編排）或 SF2（拆頁）才能 1:1。
- **2026-12-03 BD3 完成**（補丁 `87-block-pins.js`／`window.afBlocks`；`render()` 會依內容把方塊撐高，所以第二次依實際高度置中；85 `slideFix` 也呼叫）。快速檢查：patches、locales、pack；unit block.pins（新增）、slide.fix、arrange.compact、conn.grid、core.*、golden（只有 BD1 panels 待更新）。下一項 BD4。
- **2026-12-03 BD2 完成**（L2053 `appendMetrics` 層加 class 與 title、L18 CSS、L3140 存檔、L3144／3145／3367 預設、L10430 版面與字體勾選）。快速檢查：patches、locales、pack；unit metrics.compact（新增）、power.pins、export.*、readability、slide.*、golden（只有 BD1 的 panels 待更新）。下一項 BD3。
- **2026-12-03 BD1 完成**（L3140 存檔接受 hidden、L3144／3145／3367 預設 outside、L3159 三選、L10440 CSS、L10473 `applyPinModes` 的 `data-af-hide`）。golden `power` 的 panels.json 待更新（屬性面板多「不顯示」）。下一項 BD2。
- **2026-12-03 SF12 完成**（L336 `fit()`；85 `slideMask`／`slideFocus`；遮罩 z-index 15 蓋過文字框 14，框 16）。快速檢查：patches、locales、pack；unit slide.frame、slide.fix、templates.zoom、text.*；E2E slide-frame、resize-center、floating-overlap。下一項 BD1。
- **2026-12-03 SF10、SF11 完成**（同一個 commit：同一段框位置與匯出比例；85 `slideCentre`／`slideOutside`／`slidePageRect`／標籤拖曳；L441 `afSlide.pageRect`）。快速檢查：patches、locales、pack；unit slide.frame、slide.fix、readability、export.*、arrange.compact、golden；E2E slide-frame、export-dialog、export-layout。改到匯出管線 → 推送前完整驗證。下一項 SF12。
- **2026-12-03 計畫**：投影片框與方塊設計 SF10–SF12、BD1–BD4（見該節；使用者決定接腳預設方塊外、匯出只取框內、視角以框為主）。尚未實作，等使用者說開始。
- **2026-12-03 合併回 `v2-fix`**（使用者要求）：SF3–SF7、SF9、LM13a–d、CN1。尚未發版（`AF_VERSION` 仍 V2.15.0，變更在 CHANGELOG-V2.md「未發佈」）。待決定：SF2 多頁、SF8（先不做）。
- **2026-12-02 CN1 完成**（引擎 af41 模組 L4461 起，中英；`sizeOf`、`pitch(g,k)`、`barW(g,k)`、CSS `--af41-k`）。快速檢查：locales、pack；unit conn.size（新增）、conn.grid、conn.rotate、lcd.module、export.*、golden 的 SVG 通過。golden `function` 的 `panels.json` 因新增「大小」列，經使用者同意更新（2026-12-03）。
- **2026-12-02 LM13d 完成**（91 `driversGeom` 收起時不排連接器；93 收起的背光不排模塊與接點）。快速檢查：patches、locales、pack；unit lcd.*。下一項 CN1。
- **2026-12-02 SF7 完成**（`SLIDE_RATIOS` 加 `16:9c`）。下一步：完整驗證後推送；SF8 先不做，SF2 待決定。
- **2026-12-02 SF5 完成**（85 `slideFix`／`afSlide.fix`；86 改進：上下最小 40 px、區域框整塊、文字寬度、最多 3 次）。快速檢查：patches、locales、pack；unit slide.fix（新增）、arrange.compact、frames、slide.frame。下一項 SF7；SF8 使用者說先不要做。
- **2026-12-02 LM13a–c 完成**（同一個 commit：改同幾行；`91`、`92`、`93`，`lcdCnK`／`lcdPitchK`；格線 20 時 BLU 層標籤的空間取整格，否則 150% 被拒）。快速檢查：patches、locales、pack；unit lcd.*（含新增 lcd.connector-scale）、conn.grid、golden、export.*、slide.frame。下一項 SF5。
- **2026-12-02 SF9 完成**（補丁 `86-compact-arrange.js`／`window.afArrange`；slideInfo 動作清單 L10424 加按鈕，中英）。四欄以上的圖（入門電源樹、車用顯示器）單靠間距仍放不進 16:9，需要拆頁（SF2）或縮短名稱。快速檢查：patches、locales、pack；unit arrange.compact、slide.frame、readability；E2E slide-frame。下一項 LM13a。
- **2026-12-02 SF6 完成**（L3366，中英；說明字級不改：實際大小下已約 14.7 pt）。快速檢查：patches、locales、pack；unit templates、templates.zoom、wire-kind、golden、slide.frame；E2E start-screen、smoke。下一項 SF9。
- **2026-12-02 SF4 完成**（改到匯出管線 `pageExportDocument` → 推送前要跑完整驗證；快速檢查：patches、locales、pack；unit slide.frame、readability、export.legend；E2E slide-frame、export-dialog、export-layout）。入門範本在實際大小下超出框（高 740 對 540），SF6／SF9 處理。下一項 SF6。
- **2026-12-02 SF3 完成**（快速檢查：patches --check、check:locales、pack；unit slide.frame、readability、export.legend；E2E slide-frame、export-dialog）。下一項 SF4。
- **2026-12-02 新增待辦**：LM13a–c LCD 模組連接器隨比例放大／可不顯示（待使用者確認兩點）；SF3–SF8 投影片上的字偏小（實測表在投影片框一節，待使用者決定方向，SF4 是主要決策）。
- **2026-12-02 已發佈 V2.15.0**（使用者要求；`AF_VERSION`；投影片框 SF1 與審核待修 AU1–AU9、AU11–AU14；完整驗證通過，數字見「最後通過的驗證」）。下一步：使用者新需求；待決定 SF2 多頁、AU10。
- **2026-12-02 SF1 投影片框完成**（使用者要求；補丁 `85-slide-frame.js`／`window.afSlide`；`fit()` L336 與 `slideInfo()` 約 L10418 直接改，中英兩份）。完整驗證通過；之後合併 v2-fix 的 AU5–AU14 再跑一次（見「最後通過的驗證」）。使用者決定：比例 16:9／4:3／A4 橫直／自訂 cm 都可選；框依內容自動貼合；先做單頁（多頁之後再議）。AU5 起的審核待修順序不變。
- **2026-12-02 審核待修 AU1–AU9、AU11–AU14 完成**（未發版，`AF_VERSION` 仍是 V2.14.0；變更記在 CHANGELOG-V2.md「未發佈」）。AU10 使用者決定這次跳過（保持未勾選）。使用者決定：AU7 接腳標籤 11 px（字級表不再有 10 px）、AU8 支援 1024 px 以上＋更窄時提示。**完整驗證通過**（AU14 之後：單元＋golden 307 項 128 s、E2E 68 項 294 s）。完整驗證中修掉兩件事：AU6 改了電源時序表格的 CSS，`vendor/sequence-editor` 用 `scripts/extract-vendor.mjs` 重新抽取；E2E 在 4 個 worker 下偶發失敗（測試在 App 還沒解析完時就操作），`openIndex` 改為等到 `afPatches` 存在。新測試：單元 `core.render-perf`、`a11y.dialogs`；E2E `text-contrast`、`focus-ring`、`keyboard-canvas`、`svg-fonts`、`narrow-window`、`target-size`、`start-tools`、`audit-p3`。新補丁 64（鍵盤）、79（SVG 字型與標題）、84（窄視窗）；`index.html` 第 2 行改為 gzip 格式（`tools/sources.mjs`）。下一步：發佈新版（建議 V2.15.0）或使用者新需求；AU10 留待之後。
- 已發佈 **V2.13.1**（`AF_VERSION='V2.13.1'`，commit d80ff09）：V1 元件庫連接器可旋轉。V1 只跑快速檢查（使用者指示只驗元件庫）；**最後一次完整驗證是 2c180f0（U1–U14 後）**，V1 之後尚未跑 `npm run v2:check`。
- **2026-12-02 文字框 TX1–TX7 完成**（未發版，`AF_VERSION` 仍是 V2.13.1；變更記在 CHANGELOG-V2.md「未發佈」）。**完整驗證通過**（a1a6ef1 之後：單元＋golden 87 s、E2E 54 項 170 s）。新測試：E2E `text-box`（14 項）、單元 `text.export-schedule`。
- **2026-12-02 已發佈 V2.14.0**（`AF_VERSION`；LCD 模組 LM1–LM12d 與文字框 TX1–TX7；完整驗證通過：單元＋golden 301 項、E2E 全過）。是否打 git 標籤、合併到預設分支待使用者決定。下一步：審核待修 AU1–AU14 或使用者新需求。
- **2026-12-02 LM12a–c 完成**（背光顯示項目勾選 `bl.show`、兩片背光左右並排與自由移動 `bl.rel`、面板改版 99）。**完整驗證通過**（單元＋golden 301 項、E2E 全過）。剩「發佈 V2.14.0」等使用者同意。
- **2026-12-02 LM5、LM6、LM10、LM11 完成**（摘要與說明卡 96、GOA 97、殼層標題 98、文件）。**完整驗證通過**（單元＋golden 300 項、E2E 全過）。LCD 模組清單只剩「發佈 V2.14.0」：等使用者同意後改 `AF_VERSION`、CHANGELOG 版本標題，跑完整驗證再推送。
- **2026-12-02 LM9、LM9b、LM9d、LM9c 完成**（無 FPC、背光模塊、拖曳 `cnOff`、連接器名稱 `cnNames`；補丁 94、95）。**完整驗證通過**（2c602b4 之後：單元＋golden 294 項、E2E 全過）。下一步 LM5（說明卡與摘要），再 LM6、殼層標題、文件、發佈。
- **2026-12-02 LM8a–g 完成**（f→b/g→c→d→e→a 的順序；LM8b、LM8g 同一個 commit，因為改同幾行）。**完整驗證通過**（1e06fd5：單元＋golden 291 項、E2E 全過）。下一步 LM5（說明卡與摘要：要用 `lcdBls`／`lcdBluEval`／`lcdBlEff`，兩片背光各一張卡），再 LM6，然後發 V2.14.0。
- **2026-12-02 LM7a–c 完成**（面板分類、FPC 顏色與走線數、IC 腳位類型；改在 90／91／92／93 原檔）。**完整驗證通過**（b50562b：單元＋golden 288 項、E2E 全過）。下一步依序 LM8a–g → LM5 → LM6 → 發 V2.14.0（見 LCD 模組清單）。
- **2026-12-02 LM4 完成**（背光，補丁 `93-lcd-backlight.js`；BLU 接點 `afCn: 9`；接點擴充點改為回傳接點、由 90 統一刪線）。**完整驗證通過**（3dd8ac7：單元＋golden 285 項、E2E 全過）。下一步 LM5（說明卡＋連接器旁摘要；評估公式在 `lcdBluEval`），再 LM6（GOA 帶），完成後發 V2.14.0。
- **2026-12-02 LM2b、LM3 完成**（FPC 置中；合併 FPC、LVDS 2 Port、Cascade SYNC，補丁 `92-lcd-fpc-lvds.js`；連接器由 91 的 `lcdConns`／`lcdConnSteps` 產生）。**完整驗證通過**（e8c556d：單元＋golden 279 項、E2E 全過）。下一步 LM4 背光，之後 LM5、LM6（GOA 帶，使用者選 A）。
- **2026-12-02 LM2 完成**（驅動 IC、FPC、連接器；補丁 `91-lcd-drivers.js`，接在 90 的擴充點 `lcdCleanSteps`／`lcdGeomSteps`／`lcdLayoutSteps`／`lcdDrawSteps`／`lcdPanelSteps`／`lcdValidateSteps`）。使用者決定不提供 Gate IC（閘極由 GOA 驅動），並詢問 GOA 線路的呈現方式（待使用者選擇，見對話；可作為新項目 LM6）。**完整驗證通過**（17ee81e：單元＋golden 273 項、E2E 全過）。LM3 下一步：合併一條 FPC、LVDS 2 Port、Cascade SYNC。
- **2026-12-02 LM1b 完成**（使用者要求：LCD 模組等比例縮放，`afLcd.scale`，右下角把手與面板比例欄位）。**完整驗證通過**（單元＋golden 265 項、E2E 全過）。
- **2026-12-02 LM1 完成**（LCD 模組本體，補丁 `legacy/patches/90-lcd-module.js`／`window.afLcd`；引擎元件庫在連接器的同一組接點交給它）。**完整驗證通過**（f92cf99 之後：單元＋golden 264 項 85 s、E2E 173 s）。LM2 從 `lcdGeom` 的 `pad`（外框外留給 FPC／連接器的空間）與 `n.ports` 開始；腳位與接線保留規則參考 af41 `layout`（約 L4471）。已知小問題：選取 LCD 模組時殼層面板標題的類型寫「電路符號」（殼層依 afSym 判斷），可在 LM5 一併處理。
- 再之前只有文件提交：PRODUCT.md、DESIGN.md＋`.impeccable/design.json`、LCD 模組規格（`docs/lcd-module.md`、`docs/lcd-module-spec.png`、提案圖原稿 `docs/lcd-module-mock.html`，瀏覽器直接開）。
- 分支：在 `v2-fix` 開發，每次同時推送 `v2-fix` 與 `claude/lucid-turing-qr3qvw`（兩者目前相同）。工作規則見 `CLAUDE.md`（分層驗證、每項一個 commit、不加覆寫層、補丁管理）。

**下一步（依序）**
0. ~~文字框 TX1–TX7~~ 已完成（2026-12-02）。可與 LCD 模組一起發 V2.14.0，或先單獨發 V2.13.2（待使用者決定）。
1. **LCD 模組 LM1–LM5**（下方清單；規格已定案，使用者說開始即做，完成後發 **V2.14.0**）。LM1 會改共用核心的機會不大，但插入／存檔／匯出要補 `tests/legacy` 測試；發佈前必跑完整驗證。
2. **審核待修 AU1–AU14**（下方清單，來源：impeccable audit 2026-11-30，分數 9/20）。使用者尚未要求修，排在 LCD 模組之後或依使用者指示。

**待使用者決定**
- 是否發佈 AU 修正（建議 V2.15.0：有新功能 SVG 內嵌字型、鍵盤操作）；AU10 顏色集中化何時做。
- （已決定 2026-12-02：最小支援寬度 1024 px → AU8；接腳標籤 11 px → AU7。）

**工具備註**
- impeccable skill 是使用者上傳的 zip（不在 repo）；換帳號要重新上傳才能用。啟動器沒有執行權限時用 `sh <skill>/scripts/impeccable …`。審核報告存在 `.impeccable/audit/`（自帶 .gitignore，不會提交），所以發現項目已抄到下方 AU 清單。
- 完整驗證 `npm run v2:check` 已加速（2026-11-30）：單元測試字型改由暫存檔載入、單元 6 個 worker（`vitest.legacy.config.js`，測試多半在固定等待，CPU 閒置）、E2E 4 個 worker＋`fullyParallel`（`playwright.legacy.config.js`）。實測整套 290 s：單元＋golden 110 s、E2E 179 s，全部通過（原本 E2E 單一 worker 約 7–9 分鐘，常被 590 秒逾時截斷）。每步會印出耗時；`-- --e2e-only` 只跑 E2E；懷疑時序問題時用 `V2_E2E_WORKERS=1` 逐一跑。
- 提案圖用 Playwright 截圖時要注入 `index.html` 第 3 行的 `AF_FONT_CSS`（同 `tests/helpers/load-app.js` 的 `withFont`）。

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
- [ ] VS6 交接封存：「進度與交接」203 KB 舊紀錄原文搬到 `docs/archive/`，本檔只留精簡接手指南
- [ ] VS7 `/impeccable` audit＋`/ui-ux-pro-max:design-system` 檢查，列出問題後逐項修正（每項一個 commit；需新功能或黃金檔變更的列為待決定）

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
- **最後通過的驗證**：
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
