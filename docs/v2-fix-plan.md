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
- 發佈時：更新版本常數、`package.json`／`package-lock.json` 的 `version`（使用者 2026-12-13：與 App 版本一致；2.16.7 起未同步，已改 2.22.0）與變更紀錄、`node tools/pack.mjs` 產生 `index.html`、跑完整驗證、提交；是否打 git 標籤與合併到預設分支，發佈時再向使用者確認。

## 進度與交接

### ★ 接手指南（2026-12-16 改寫；換帳號／新 session 先讀這節）
舊紀錄在 `docs/archive/`（逐日紀錄、已完成計畫、AQ／PQ／FQ／LQ 稽核、本節以前的長版），用 `grep -n "編號" docs/archive/*.md` 查，不要整份讀。

**現況**
- 發佈：**V2.25.1**（含 V2.25.0：VR1、VR2、TB12、TB13、FP1–FP7），發版 PR Hugo-eternal/ArchFlow#34 已由使用者合併進 `release`（2026-12-17 17:28 UTC）。之前的 V2.24.6 由 Hugo-eternal/ArchFlow#33 合併。V2.24.2～V2.25.1 未打標籤。
- **V2.26.0（版號已改，`v2-fix`，未發佈）**：TB14 TDDI 觸控評估更新到 V1.4（RX Mapping 規則）、TB15 PCB 線寬計算加「多線審查」分頁。使用者 2026-12-18 試用後「Verify and open PR」：完整驗證全過，發版 PR（`v2-fix` → `release`）待合併。
- **FPC → PCB（ZIF）腳位：設計保留，暫不做進版本**（使用者 2026-12-18：「先不要做近新版本 但保留設計到 v2-fix 做為未來開發擴展」）。需求、模型、存檔格式與 DEMO 在 `docs/demo/zif-pinout/`（`README.md`；`node docs/demo/zif-pinout/build.mjs` 產生 DEMO、`smoke.cjs` 冒煙測試）。
- AR21–AR30（P3）未做，使用者說先不用。「Part Number 被改」已釐清：是舉例用的自編料號，不需修改。
- **最後通過的驗證**：TB15 **快速檢查**（`v2:check --changed`：E2E `toolbox-pcb-review`、`toolbox`、`toolbox-pip`、`toolbox-standard`、`editor-tools`、`toolbox-tddi-touch`）。V2.26.0（`997c323`）**完整驗證**全過：單元＋golden 187 檔、670 個；E2E 486/486。之前：AS1 **快速檢查**（`v2:check --changed`：單元 9 檔 37 個、E2E 15 檔 35 個）；`flow-json-open` 5 平行×5 連跑 4 輪全過。上一次完整驗證：V2.25.1 版號 commit（unit＋golden 669 全過；E2E 483/484，失敗的 `flow-json-open` 即 AS1）。
- **AS1（偶發測試的原因）**：`flow-json-open` 重開頁面時跳出「恢復未儲存的專案？」（`#v2fRecover` 擋住「開啟 JSON 專案」）。殼層的「儲存」走引擎原本的下載＋`markSaved()`，只有 OPT2 原地存檔會清自動暫存；下載儲存後要等 2 秒的自動暫存檢查或 `pagehide`，而 `pagehide` 的 IndexedDB 清除是非同步的，`page.goto` 離開得快就沒清完。現在 `markSaved()` 立即清（App 本身的修正，不是改測試）。

**下一步**
0. V2.26.0 發版 PR 待使用者合併；合併後更新「發佈」。
0a. **TB16–TB23 待修**（2026-12-18 稽核，見「Tool Box 稽核」區段）：先做 TB16–TB18（P1，建議在 PR #35 合併前），再做 TB19–TB23。
0b. ZIF 腳位（ZF 系列）等使用者說要做才開始；先問 `docs/demo/zif-pinout/README.md` 末段的 Q1–Q4。
1. 決定是否為已發佈版本打 git 標籤（V2.24.6、V2.25.1 的 PR 都已合併）。
2. 請使用者用 PowerPoint 確認 LB4。
3. 若公司防毒又擋：問產品與偵測名稱（剩下可能被注意的：殼層 `new Function`、小工具檔案下載）；不要加回編碼後解碼的寫法（`no-packed-script`）。

**待使用者決定**：AX7 PowerPoint 實機回饋；SF2 多頁投影片框、SF8（先不做）；DR1、DR2、DR4、DR5 與顏色統一（先放著；DR3 已做）；AX8 不做。

**已知限制**：50 方塊／150 線、格線開、長線自動配線約 5 s；流程圖自動配線不保證避開方塊（FQ28）；流程圖切換語系清空復原（FQ23）；FQ42 沒有 E2E。

**交接寫法**：本節維持約 3 KB；每項驗證細節追加在當期封存檔檔尾（目前 `docs/archive/fp-tb-2026-12-17.md`；AR 系列在 `docs/archive/ar-audit-2026-12-16.md`；LQ 系列在 `docs/archive/lq-audit-2026-12-15.md`；較早的在 `docs/archive/fq-audit-2026-12-14.md`）。

**工具備註**：開發中 `npm run v2:check -- --changed`（`--dry` 只列出）；完整驗證約 7 分鐘（6 worker）。E2E 用 `settle(page)`、按鍵前先 `toBeFocused()`，不加固定等待。改開檔驗證時手動加跑 `io.validate`、`io.roundtrip`。PPT 檢查 `node tools/pptx-check.mjs`（本機有 LibreOffice）。找死碼 `AF_COVERAGE=<目錄>` ＋ `tools/coverage-report.mjs`。

## 偶發測試（2026-12-17，使用者：`flow-json-open` 平行執行時偶發失敗，找出真正原因）
細節在 `docs/archive/fp-tb-2026-12-17.md` 檔尾。
- [x] AS1 儲存 JSON 後自動暫存立即清掉：`markSaved()`（儲存、Ctrl+S、匯出對話框 JSON、OPT2 原地存檔都經過）直接呼叫 `afAutosave.clear()`；原本下載儲存不清，要等 2 秒檢查或 `pagehide`（IndexedDB 清除可能被離開頁面打斷），儲存後立刻重開會問要不要恢復剛存的專案。單元 `autosave.idb-and-fs`（新）、E2E `flow-json-open` 5×5 平行 4 輪全過

## FPC Pinout Planner 與 Tool Box 新應用（FP／TB 系列；TB 接續 Tool Box 的 TB1–TB11，2026-12-17，使用者：PinBridge 改名整合進 ArchFlow，並整合老闆提供的兩個附件；評估問答 Q1–Q18 已定案）
細節與決定在 `docs/archive/fp-tb-2026-12-17.md`。目標版本 V2.25.0；每項只跑快速檢查即推送，完整驗證在發佈前跑（VR1）。
- [x] VR1 驗證規則：只改單一小工具自己的檔案時，commit 與推送只需快速檢查，完整驗證只在發佈前（`CLAUDE.md`「每完成一項」第 3 點）
- [x] VR2 `v2:check --changed` 不把兩份 App 裡產生的區塊（小工具頁嵌入 `data-af-embed`、補丁區塊 `<script id="v2-fix">`）當成引擎變更：改一個小工具原本會挑出 70 多個無關的 spec，現在只挑工具頁與補丁檔名相關的測試；引擎本身的變更照舊（`scripts/v2-check.mjs` `engineKeys`）
- [x] TB12 Tool Box「LCD 介面頻寬計算」（附件 LCD Interface Bandwidth Calculator V1.2）。完成：`legacy/tools/lcd-bandwidth.html`（Tool Box 風格、中英雙語、輸入即時計算；公式原樣搬移，20 個黃金案例與原版一致，含 7 個錯誤訊息）；匯出真正的 .xlsx（明細、各連結、IC 數量比較、簡化假設、原版的 Data 表）、JSON（原版格式，可再開啟，原版的 JSON 也能開）、PNG、列印；「簡化假設」卡片標明 P2P 平均分配、LVDS 檢查只看色深與資料對數、eDP 保守估算；不顯示版本號。Tool Box：小應用可用 `afToolSummary()` 提供「填入方塊」的內容；分頁太多時在一列內捲動（滾輪可橫向捲、邊緣淡出、選到的分頁自動捲入；浮動小窗不再換行）。原版放 `vendor/toolbox/`，黃金資料 `tests/legacy/fixtures/lcd-bandwidth/`（`make.mjs`）。E2E `toolbox-lcd-bandwidth`（新）、`toolbox-pip`（分頁捲動）、`editor-tools`（多一項）；單元 `embeds.lazy`（嵌入數改依 `@embed` 計算）
- [x] TB13 Tool Box「TDDI 觸控設計評估」（附件 TDDI Touch Design Evaluator V1.2）。完成：`legacy/tools/tddi-touch.html`（Tool Box 風格、中英雙語、輸入即時計算；公式與矩陣搜尋原樣搬移，16 個黃金案例與原版一致，含點選其他矩陣與 4 個錯誤）；修正：觸控「容量檢查」改為實際比較（原版寫死 PASS），顯示「PASS (1,420 ≤ 1,440)」；輸入錯誤時清掉舊結果（原版留著舊數字）；開啟 JSON 保留選定的矩陣（原版回到第一名）。感測矩陣圖（顯示區比例＋格線）、.xlsx（明細、其他矩陣、簡化假設、原版的 Data 表）、JSON、PNG、列印；不顯示版本號。6 個分頁在 1024 寬的視窗以捲動呈現（TB12）。黃金資料 `tests/legacy/fixtures/tddi-touch/`。E2E `toolbox-tddi-touch`（新）、`editor-tools`
- [x] FP1 FPC Pinout Planner（PinBridge 1.28 移植）：獨立小工具視窗、完整中英雙語、`.fpcpin.json` 專案檔（含完整 Pad，不讀舊 Excel 專案檔）、自動暫存存完整專案；起始畫面小工具改兩排 3＋4（第一排置中）、工具列與選單入口。完成：`legacy/tools/fpc-pinout.html`（唯一原始碼；中文字串包成 `tL()`，英文依段查 `L_EN` 1,060 段；`afSetLang` 存暫存後重載）＋`80b-fpc-pinout.js`（`toolWindow`、`afFpcHost`、Gamma Tuner 後的卡片與工具列按鈕）；`43-editor-tools` 加 `fpc-pinout`；`89-toolbox` 起始畫面改 8 欄格線（3＋4、第一排置中、卡片寬不變；窄時 3 欄、第 7 張置中）。虛構 pad 表 `tests/legacy/fixtures/fpc-pinout/`。E2E `fpc-pinout`（新）、`editor-tools`、`gamma-tool`、`start-simplify`、`start-top-fit`
- [x] FP2 起始畫面小工具改一排 7 張、只顯示圖示與名稱（說明改成滑鼠提示），不再擋住架構圖說明動畫（使用者試用 FP1 後 2026-12-17）。E2E `fpc-pinout`、`start-*`、`gamma-tool`
- [x] FP3 FPC Pinout Planner 視窗加寬：與 Pattern Generator 相同，視窗四周各留 12 px（最大 2200×1400）。E2E `fpc-pinout`
- [x] FP4 所有小工具頁都用 App 內嵌的思源黑體（Source Han Sans TC）：EDID、Hex、Pattern、Gamma Tuner、Tool Box 各小應用與 FPC Pinout Planner 的 iframe 都放入 `#af2-fonts`（`withFonts`，原本只有 RSI BOM）；EDID／Hex／Pattern 字型清單補上思源黑體；FPC 等寬字型清單與其他頁一致。單元 `vendor`、E2E 工具相關 169 個
- [x] FP5 FPC Pinout Planner 左右邊對齊：頂列與狀態列的左右內距改成與工具列、工作表卡片相同（10px），頂列按鈕靠右對齊（使用者 2026-12-17：「感覺邊框沒有左右對齊」）。E2E `fpc-pinout`
- [x] FP6 FPC Pinout Planner 稽核（使用者 2026-12-17）：視窗偏右下、右邊與下緣被切（遮罩自帶 24 px 內距，視窗只扣 24 px；改成與 Pattern Generator 相同的 12 px）；英文版面：狀態／快捷欄的「To review＋Assign／NC」擠在一起、上方分頁與篩選互相重疊、搜尋提示被截、側欄標題換行、腳位設定類別選單被截、「table Left」等用詞。E2E `fpc-pinout`（位置、英文版面不擠壓）
- [x] FP7 FPC Pinout Planner：狀態欄的快捷「NC」直接跳出 NC 原因／備註對話框，按確定才標 NC（取消不改；原本先標 NC，要再按「備註」）。快捷鍵 N 不變（批次用）。E2E `fpc-pinout`

## Tool Box 更新（TB14–TB15，2026-12-18，使用者：附件 TDDI Touch Design Evaluator V1.4、PCB Trace Width Review V5；「將 TDDI Touch Design 更新內容，新增 PCB Trace width 到小工具 trace 中」；Q1–Q7 照建議）
目標版本 V2.26.0；每項快速檢查即推送（VR1），發版前完整驗證並先給使用者試用。細節在 `docs/archive/fp-tb-2026-12-17.md` 檔尾。
- [x] TB14 TDDI 觸控設計評估更新到 V1.4：RX Mapping 規則 1–4（規則 2 上限、規則 3 間距差、規則 4 間距範圍都可填，預設 180／10%／5–6.5 mm，同原版）、只搜尋規則 4 範圍附近的矩陣、通過的優先（最多 20），都不通過時「沒有符合的矩陣」並列參考矩陣；規則驗證卡、矩陣表 RX Mapping 欄、Excel／JSON 加 RX 欄位。修正原版：沒有符合的矩陣時參考矩陣選不了；V1.2 時的三個修正保留；舊 JSON 缺的欄位用預設值。黃金資料改由 V1.4 原版產生（24 例，含 6 個錯誤）。E2E `toolbox-tddi-touch`
- [x] TB15 PCB 線寬計算加「多線審查」分頁（附件 PCB Trace Width Review V5，頁面標題寫 V4）：頁首分頁「單線計算／多線審查」；疊構、電源準則、訊號準則在左側，電源 Rail 與訊號各一張可直接編輯的表（輸入與結果同一列；設計線寬、線距留空＝公式／預設值，填了即指定並標色），新增／刪除列；公式、範圍與判定同原版（IPC-2221＋餘裕＋級距、溫升、線溫、R、壓降、功耗；外層 microstrip 差動阻抗）。改動：訊號線距與「訊號預設線距」比較（原版用電源預設線距）；加 IPC-2152 最小線寬對照欄。原版 JSON 可開（設計線寬、線距與公式值不同才當成指定值）；真正的 .xlsx（電源 Rail、訊號、設計準則、說明）、JSON、PNG、列印；Tool Box「套用」在這個分頁時讀審查摘要。評估時說要改的「訊號溫升固定外層係數」沒改：原版的訊號就是外層 microstrip 模型，電源走線層的設定不適用於訊號。黃金資料 18 例（7 個錯誤）。E2E `toolbox-pcb-review`（新）、`toolbox`、`toolbox-pip`、`toolbox-standard`、`editor-tools`

## Tool Box 稽核（TB16–TB23，2026-12-18，使用者：「幫我稽核新加入的小工具是否有問題」→「所有待修列到 plan 裡面」；未修，計算與原版一致、xlsx／JSON／PNG 正常）
前三項建議發版前修（PR Hugo-eternal/ArchFlow#35 未合併時修，會直接進該 PR）；只改小工具，快速檢查即可（VR1）。
- [ ] TB16（P1）TDDI 規則 4 間距下限填很小（0.01 mm）且觸控容量很大（1e9）時，`findCandidates()` 搜尋 5000×5000 格、畫面卡約 28 秒（每打一字一次；稽核實測）。規則 4 可填是 TB14 新增的（原版固定 5–6.5 mm）。修法：搜尋格數超過上限（例 200 萬）時丟出錯誤「規則 4 間距下限太小」並標紅 `pMin`，不搜尋；補 E2E `toolbox-tddi-touch`
- [ ] TB17（P1）PCB 多線審查：表格設計線寬／線距的灰字提示被截成「0.15C」「0.05C」（`.rvt input.ed{width:64px}`，數字欄右側保留空間）。修法：提示去掉多餘的 0（0.15），欄位加寬到約 72 px；確認 1440 寬 Tool Box 不溢出（TB15 時溢出過）
- [ ] TB18（P1）PCB 多線審查：開原版 JSON 時若有數值超出範圍（例 rise 500），`rvLoad()` 內 `review(d)` 拋錯，畫面只顯示「無法開啟這個 JSON：range」。修法：比對指定值失敗時仍載入，交給 `rvCalc()` 把該欄標紅並顯示一般錯誤訊息
- [ ] TB19（P3）PCB 多線審查列印／PDF 沒有設計準則（側欄 `@media print` 隱藏）：餘裕、基準溫度、線寬級距、預設線距、εr 等不在紙上。修法：加只在列印顯示的準則摘要（含日期、整體判定）；順便隱藏列印時 select 的箭頭
- [ ] TB20（P3）TDDI 沒有符合規則的矩陣時，卡片仍寫「建議的感測解析度」「建議的感測設計」（實為參考矩陣），且「規則 2 RX 數」顯示「200 < 10」像是成立。修法：標題改「參考矩陣」，RX 數改「200（須 < 10）」並依結果標色
- [ ] TB21（P3）TDDI 頂端「像素間距 H × V」數值被截成「0.147 × 0.14…」（TB13 起就有；1240 寬 iframe 實測 `scrollWidth > clientWidth`）。修法：縮小該值字級或允許換行／減少位數
- [ ] TB22（P3）PCB 訊號表：非差動訊號的「差動目標」欄已 `disabled`，外觀卻和可編輯欄一樣。修法：`.rvt input.ed:disabled` 灰底淡字
- [ ] TB23（P3）PCB 多線審查 PNG：中文模式標題列仍是英文「4 layers / 1 mm / external」。修法：依語系顯示（4 層、外層／內層）

## PCB 端腳位（ZF 系列，2026-12-17～18，使用者：ILB to FPC 決定後，規劃 FPC to PCB 的排 pin；「先不要做近新版本 但保留設計到 v2-fix 做為未來開發擴展」）
設計、DEMO 與冒煙測試在 `docs/demo/zif-pinout/`（`README.md`）。**等使用者**：要做時先確認 README 末段 Q1–Q4，再照下面的順序，每項一個 commit（英文版、`fpc-pinout` 測試、VR1 快速檢查）。
- [x] ZF0 保留設計：DEMO v9 原始碼、`build.mjs`、快照、`smoke.cjs`、設計說明（不進 App）
- [ ] ZF1 分頁與順序清單（段、處理、ZIF 名稱、腳數規則、方向、`work.zf` 存檔）（等使用者）
- [ ] ZF2 短接與出口、插入列、拆段／合併、批次設定（等使用者）
- [ ] ZF3 檢查與 `.xlsx` 匯出（等使用者）
- [ ] ZF4 示意圖（SVG／PNG）與縮放（等使用者）

## 公司防毒誤判（AV 系列，2026-12-17，使用者：「我的 archflow 被公司 scr.malscript!gen 擋下 請修改」）
細節在 `docs/archive/av-antivirus-2026-12-17.md`。
- [x] AV1 `index.html` 不再有「base64／gzip 資料由程式解碼後寫進畫面」的打包手法：App 原始碼（AU9）、內嵌字型（OPT1 的 Blob URL）、10 個小工具頁（OPT3 的 gzip）都改存純文字。`tools/sources.mjs`（新格式 `{html}`／`{base,lines,diff}`，`sourcesLine` 跳脫 `</script`、`<!--`；舊格式仍可 unpack）、`tools/pack.mjs`、`tools/patches.mjs`（`<script type="text/plain" data-af-embed>`＋`embedEscape`）、`index.html` 第 3、7 行。`index.html` 7.5 → 約 10.2 MB；子畫面又各帶一份字型 CSS。單元 `no-packed-script`（新）、`embeds.lazy`（原 `embeds.lazy-gzip`）、`smoke`、`en-quotes`（不掃描小工具頁區塊，範圍同前）；E2E `font-dedup`、`svg-fonts`；完整驗證通過
- [x] 發佈 V2.24.6（2026-12-17，使用者「發佈 V2.24.6」：AV1）

## 使用者回報（2026-12-15：「元件庫的方塊不能使用了」「方塊編輯大小 刪除等功能失效」）
- [x] LB1 元件庫的 MCU／PMIC／SoC（縮小畫面時所有方塊）拖右下角改不了大小：接點點擊範圍蓋住縮放把手；把手改畫在接點之上（`67-hit-areas.js`）。單元 `hit-areas`、E2E `library-resize`
- [x] SQ21b 甘特 ↑ ↓ 立即重畫，焦點跟著換列（`58-schedule-gantt-edit.js`；`schedule.keyboard` 偶發失敗）
- [x] VS28b 小工具頁解壓完成前（空白頁）按 Tab 不會跑出視窗（`86d-shell-modal-tab.js`；`shell-modal-tab` 偶發失敗）
- [x] 發佈 V2.24.1（2026-12-15，使用者「請先發版v2.24.1」：LB1）
- [x] LB2（使用者 2026-12-15 決定）新增方塊／元件庫方塊後名稱欄自動取得焦點（AD4），在名稱未修改且游標／選取未移動時按 Delete 直接刪除此方塊並可一步復原；開始打字、移動游標、按 Backspace 或離開後再點回欄位時維持刪文字（`72-new-block-name.js`；Esc 本來即透過 SQ24 回到畫布並保留選取）。E2E `new-block-name`
- [x] LB3 編輯方塊文字要按 Enter 才看到（使用者 2026-12-15）：右側面板的名稱／副標題／元件代號與 LCD 模組名稱／副標題，打字時畫布即時更新；離開欄位或 Enter 才存一次復原，Esc 還原（`99d-live-block-text.js`，`afRenderBase` 的 `window.afHoldInspector`）。E2E `live-block-text`
- [x] LB4 LCD 模組匯出 PPT：TDDI 文字跑掉、不能編輯（使用者 2026-12-15）。元件庫符號與 LCD 模組的圖片只留圖形，文字改成同一群組裡的文字方塊（瀏覽器量的位置，轉向的文字用旋轉的文字方塊），可編輯，也不再依賴 PowerPoint 不支援的 SVG `dominant-baseline`（`79c-pptx-export.js`）。單元 `pptx-export` AX7c，`tools/pptx-check.mjs --only stress` 以 LibreOffice 看過
- [x] LB5 完整驗證發現：App 裡的 RSI BOM 開著「轉換規則」按 Esc，有時整個小工具被關掉（約一半；V2.24.1 也一樣）。App 的 Esc 關工具監聽有時比工具自己的 Esc 先註冊（OPT3 延後解壓），改成等事件跑完工具自己的處理再決定（`20-tool-esc.js`）。E2E `rsi-bom` 重複 8 次通過

## RSI BOM 修正（RM 系列，2026-12-17，使用者：老闆想自訂 04 每一顆的功能但改了其他都變 Other；輸出表格沒有自動加寬會擠在一起；「請先稽核與建議」→「照建議全部修正」）
稽核與重現在 `docs/archive/rm-rsi-2026-12-17.md`。
- [x] RM1 單一料號自訂類型：點類型的視窗可選「只改這個料號」（新增完整料號的規則，較長的開頭優先，同類其他料號不變）；規則清單標示「單一料號」。完成：`openPop` 對有規則的列加「整類（預設）／只改這個料號」單選；只改這個料號時新增 `prefix` 為完整料號的規則（格式、分隔、廠商欄沿用原規則，類型固定）；開頭等於某個料號的規則在清單標「單一料號」，再開視窗標題為「只有料號 …」。E2E `rsi-bom-page` RM1
- [x] RM2 防呆：料號開頭欄位上限 12 → 40、欄寬跟著內容；在規則清單改開頭時，若原本符合的列會變成 Other，先提醒並提供「改成另外新增一條規則」。完成：規則清單與類型視窗的料號開頭欄位 `maxLength` 12 → 40，規則清單的開頭欄寬跟著內容（`field-sizing:content`，64–190 px）；改開頭時（`S.pfxEdit` 記下開始編輯前的開頭）若原本符合、現在沒有規則可套的列 > 0，規則下方顯示警告，提供「改成另外新增一條規則」（保留原規則、新開頭另成一條）與「就這樣」。E2E `rsi-bom-page` RM2
- [x] RM3 Function 欄依料號記住：手打的 Function 存在這個瀏覽器，下次開 BOM 自動帶入；隨規則一起匯出／匯入。完成：`S.fnByPn`（localStorage `archflow-rsi-functions-v1`，料號大寫為鍵，最多 5000 筆、每筆 200 字）；`itemsOf` 沒有本次手打值時依料號帶入；在有料號的列打 Function 同時記住（清空則刪除）；匯出規則多 `functions`，匯入時併入（檔案的值優先）。E2E `rsi-bom-page` RM3，既有「Function cells」測試的重開檔期望值改為帶入（有意的行為改變）
- [x] RM4 輸出表格欄寬與列高：欄寬依內容加寬（RSI 範本寬度為下限，中文算 2 字寬，有上限），列高依各欄折行數決定（原本只看 Specifications）。完成：`buildRsi` 在內建 RSI 格式下依各欄最長文字算欄寬（RSI 範本寬度為下限，中文 2 字寬、粗體 ×1.1，Specifications 上限 80、其他 45）；列高取各欄折行數最多者（每行 15 pt＋4，上限 409），原本依 Specifications 的高度仍是下限，內容放得下的列高度不變；自訂輸出格式保留自己的欄寬。E2E `rsi-bom-page` RM4
- [x] 發佈 V2.24.5（2026-12-17，使用者「發佈 V2.24.5」：RM1–RM4）

## 架構圖重新稽核（AR 系列，2026-12-16，使用者「請重新完整針對架構圖設計包含元件庫進行稽核 可以使用代理」）
只讀稽核（四個子代理＋主 session 重現 AR1–AR10），程式未改；方法、重現腳本、四份報告原文在 `docs/archive/ar-audit-2026-12-16.md`。沒有 P1；P2 9 項、P3 21 項。**等使用者挑選**後才修（使用者：「稽核完成後列出 AR 清單給我挑」）；P2（AR1–AR9）已依使用者「先修全部 P2」修完，P3 待挑。AR2 是 LQ10 的副作用。
- [x] AR1（P2）選取線路後兩端的改接把手不能用，從把手拖曳反而新增一條線。原因：L302 把手畫在 `#edges` 下層，被 `.port`／`circle.junction-hit` 蓋住；L319 reconnect 分支走不到（代理 B1） 完成：新補丁 `68b-wire-reconnect.js` 在捕獲階段接下落在選取線端把手（10 px，縮小時至少 16 螢幕 px）上的按下，改走引擎原有的 `reconnect`；選取線的端點把手改為看得到；鎖定的線與鎖定方塊的端點不改接；引擎 `finish()` 的改接分支（兩份 L319）比照 AQ14 拒絕改接成重複的線。E2E `wire-reconnect`（2 個）
- [x] AR2（P2）插入元件後按 R 不旋轉，名稱變成「r」（LQ10 副作用；連接器在 LQ10 前就會）。原因：`72-new-block-name.js` `nameField()` 讓符號／LCD 進名稱欄並全選（代理 C4） 完成：`72-new-block-name.js` 名稱欄自動取得焦點且未修改時，按小寫 r（無修飾鍵；大寫 R 仍可打 R1 這類標示）改呼叫 `afLib.rotate()` 並離開欄位，下一次 R 由畫布快速鍵處理；不能轉的元件（GND、一般方塊）照常打字。E2E `new-block-name` AR2
- [x] AR3（P2）元件拖到方塊邊緣但自動接線失敗時，一次復原連前一個無關操作一起拿掉。原因：L4231 `attach()` 假設兩筆紀錄 `past.splice(past.length-2,1)`（代理 C1） 完成：兩份引擎 `insert()` 在按下 Add 前記下 `past.length`，`attach()` 結束後把這次新增的紀錄合併成剛好一步（保留最後一筆）；`attach()` 兩處 `past.splice(past.length-2,1)` 刪除。單元 `parts.attach-undo`
- [x] AR4（P2）複製／貼上／Ctrl+D／Alt 複製把符號的值當名稱加編號（10kΩ 2、3.3V 2、CN1 2）。原因：`30-clipboard.js:38` `placeSet()` 對所有 `partNumber` 套 `nameFor()`（代理 C2） 完成：`30-clipboard.js` 的 `placeSet()`：符號（`afSym`）的 `partNumber` 改用 `refFor`（只有像 CN1、R1、D1 這種代號才換下一個沒用過的號碼，數值與電壓不變），LCD 模組不改；一般方塊照舊依名稱編號。單元 `parts.copy-names`
- [x] AR5（P2）元件庫插入的連接器一律叫 CN1。原因：L3915 `nextRef()` 只看 `ref`，連接器代號存在 `partNumber`（代理 C3） 完成：兩份引擎 `nextRef()`（L3915）也看連接器的 `partNumber`。單元 `parts.copy-names` AR5
- [x] AR6（P2）舊檔的 B2B 連接器開檔後變成 FPC，再存檔就永久改掉。原因：L4547 `clean()` 只接受 `KINDS`（E2 已移除 b2b）（代理 C6） 完成：兩份引擎連接器 `clean()`（L4548）也接受 `b2b`；面板的類型仍只列 FPC 與線束。單元 `conn.rotate` AR6
- [x] AR7（P2）切換語系後 LCD 模組只剩接腳點，要等下一次重畫。原因：L975 還原時補丁尚未定義 `afLcd`，`90-lcd-module.js` 安裝後不補畫（代理 C5） 完成：`90-lcd-module.js` 檔尾 `queueMicrotask`：全部補丁裝好後，設計裡有 LCD 模組就重畫一次。E2E `lcd-language`
- [x] AR8（P2）切換語系後狀態列說「N 條路徑無法避開方塊（紅色）」，實際沒有紅線。原因：L975 還原時格線繞線未裝好，L303 `notify` 寫入後從不清除（代理 D1） 完成：兩份引擎 `drawEdges` 尾端（L303）記下自己寫的警告（`window.afRouteNote`），之後重畫時沒有紅線、而且狀態列仍是這則警告，就改回「目前設計：…」。E2E `language-route-notice`（入門電源樹、車用）
- [x] AR9（P2）電源檢視「電流單位」A→mA 把已輸入的數值放大 1000 倍。原因：L2039 只改顯示單位，`displayCurrent`（L2022）換算（代理 A1） 決定（主 session，使用者要求「先修全部 P2」時未另外指定）：欄位是「數值＋單位」，改單位時畫面上的數字不變、存的安培值跟著換算。完成：兩份引擎電流單位選單 `onchange`（L2039）。單元 `power.current-unit`
- [x] AR10（P3）存開檔丟掉 `afTextScale`，縮小後重開再拉回，字級回不到原值。原因：L356 驗證的 `out` 沒有帶 `afTextScale`（代理 A2） 完成：兩份引擎驗證（L356）保留 `afTextScale`（`dir` 為 h／v、其餘 7 個欄位為正數才保留）。單元 `io.roundtrip` AR10
- [x] AR11（P3）復原／重做一律清掉選取（區域框則保留），無法方向鍵→復原→繼續微調。原因：L330–331 `selection=null`（代理 A3） 完成：兩份引擎 `undo()`／`redo()`（L330–331）改用 `historyKeep(selection)`：選取的方塊、線、分支點、文字框仍在還原後的圖上就保留。單元 `core.history-select`
- [x] AR12（P3）右下角把手縮到最小 2 格時名稱超出方塊。原因：`afOnResized`（L5961）字級下限 12 對上 `ggEnd`（L1538）最小 2 格（代理 A4） 完成：兩份引擎 `.af-free` 樣式（L5899）加一行：自由尺寸方塊的 `.head` 左右留白在 72 px 以下縮小（最小 2 px）並裁切文字；72 px 以上不變。單元 `free-size-text`
- [x] AR13（P3）「基本資料」欄位順序：功能檢視 名稱→副標題→代號，電源檢視 代號→名稱→副標題。原因：`afInspectorBase`（L314）為代號在前，後層只重排功能檢視（代理 A5） 完成：兩份引擎基本面板（`afInspectorBase`，L314）的欄位順序改成名稱 → 副標題 → 元件代號（功能檢視原本由後層排成這樣）。單元 `inspector.basic-order`（中、英）
- [x] AR14（P3）「未套用：方塊不重疊」與「未套用，原圖已保留：…」兩種用字，且停留到之後不相關的成功操作。原因：各欄位各自 notify（代理 A6） 完成：兩份引擎格線檢查的兩條拒絕路徑（commit 包覆 L1513 與 `ggTransaction` L1515）改用同一個 `ggRefused()`：「未套用：<原因>」；之後有改變圖面的提交時 `ggRefusedClear()` 清掉這則訊息。單元 `core.refused-notice`
- [x] AR15（P3）對自動路徑的線按「重新配線」多一個看不出效果的復原步驟（並標為已修改）。原因：L1437 一律 `commit()`（代理 B2） 完成：兩份引擎「重新配線」（`#m2Reroute`，L1905）在線沒有手動轉折、沒有整理紀錄時只提示、不提交。單元 `wire.reroute-noop`
- [x] AR16（P3）格距轉換被鎖定的線擋下時，訊息顯示內部 id（xfho0rgb0k）。原因：L1480 `+e.id`（代理 B3） 完成：兩份引擎新增 `ggWireName(e,m)`（L1467 前）：有線名用線名，否則「方塊.接腳 → 方塊.接腳」（分支點用其名稱）；L1480 的錯誤訊息改用它。單元 `grid.locked-name`
- [x] AR17（P3）「車用顯示器架構」無法轉成格距 20／40，訊息叫人「解除衝突鎖定」但圖上沒有鎖定。原因：`ggConvert` 只對齊不拉開間距；L1469–1510 直接串檢查名稱（代理 B4） 完成（只改訊息）：兩份引擎 `ggOpen`（L1520）轉換失敗時，圖上沒有任何鎖定就改說「這個格距下方塊或線路的間距不夠，請先拉開方塊（例如用「整理」）再試」；有鎖定時照舊。**未做**：轉換時自動依格距比例拉開方塊（改動大，需另決定）。單元 `grid.locked-name` AR17
- [x] AR18（P3）選取線路時選取列每一畫格重新定位（量測全部方塊），選線後 `settle()` 永遠等滿。原因：`32-selbar-placement.js` L18／L29–30，殼層每格寫回 translate（代理 B5） 完成：`32-selbar-placement.js` 改用 CSS 變數 `--v2f-selbar-t` 加 `.af2-selbar[data-v2f-placed]{translate:…!important}` 套用位置（殼層每格寫回的 inline translate 蓋不掉），並記住殼層的值＋選取＋鏡頭＋復原深度，沒變就不重算。E2E `selbar-wire` AR18
- [x] AR19（P3）電源符號改電壓後，接腳名稱（含 attach 在方塊上建立的接腳）仍是舊值。原因：`placeSymbolPins`（L3916）、`addBlockPin` 只在建立時命名（代理 C7） 完成：兩份引擎 `symbolPanel`（電源符號的電壓欄）在欄位存檔前（捕獲階段）把符號接腳與相連方塊上同名的接腳改成新電壓，同一步復原。單元 `parts.vcc-pin`
- [x] AR20（P3）數值正規化不一致（`100N` 不轉、`47`→`47F`、`1M`→`1MF`、`2.2u`→`2.2µΩ`、`24m`→`24mHz`、`12v` 不轉）。原因：`normValue()` L4237（代理 C8） 完成：兩份引擎 `normValue()`（L4237）依元件只接受合理的前綴（電容 p n µ m、電感 n µ m、晶體 k M 且 m 視為 M、保險絲 m µ、電阻／磁珠 m k M）、修正大小寫（100N → 100nF）、電阻用 R 表示法（120R → 120Ω、4R7 → 4.7Ω）、單純數字只對 Ω／V／A 補單位、12v → 12V。單元 `parts.values`（新增 13 例）
- [x] 發佈 V2.24.4（2026-12-16，使用者「跑完完整驗證就直接發版v2.24.4」：AR1–AR20）
- [ ] AR21（P3）焦點在面板「常用值」或「⇄ 對調」按鈕時，方向鍵移動畫布上的元件。原因：L13659 用 `widgetKeys()`（L6022）只排除 radiogroup 等（代理 C9）
- [ ] AR22（P3）切換語系後，元件庫加入的預設名稱（Buck 降壓、電阻）不跟著換。原因：元件庫節點沒有登記到 `afBindings`（代理 C10）
- [ ] AR23（P3）分段鈕（role=radio）每顆都是 Tab 停駐點，方向鍵不能在組內移動。原因：面板分段鈕沒有 roving tabindex（代理 C11）
- [ ] AR24（P3）開檔錯誤露出內部代碼（`載入失敗：pin ref …`，B9 回歸）；中文介面預設名稱「Design」「Imported Project」；多餘空白、「between 1 to 100」。原因：L560 用「含空白」判斷句子；L556 英文預設名（代理 D2）
- [ ] AR25（P3）自動暫存「恢復」視窗：「捨棄」被擠成直排、時間點只到分鐘看不出差別。原因：`40-autosave.js` L271 `export-action`、L268 `timeStyle:'short'`（代理 D3）
- [ ] AR26（P3）切換語系後「範本」視窗預選跳回「入門」，按「使用所選範本」會換掉；「5 個節點／5 個方塊」用字不一。原因：L3483 開機設 `afTemplateMode='simple'`，session（L951）未保存（代理 D4）
- [ ] AR27（P3）投影片框 16:9 匯出的 .pptx 寬 12192120 EMU，不是標準 12192000（PowerPoint 視為自訂大小）。原因：`85-slide-frame.js` L14 33.867 cm、`79c-pptx-export.js` L112（代理 D5）
- [ ] AR28（P3）JSON 檔名規則和圖片／PPT 不同（「AR-匯出.json」、v2.1→v2-1、Café→Caf-、長度不限）。原因：L472 `afJsonFileName` vs L562 `afDownloadBase`（代理 D6）
- [ ] AR29（P3）英文介面截字：1366 寬搜尋框「Search co…」；1024 寬電源欄「≈ 0.49」。原因：英文標籤較寬（代理 D7）
- [ ] AR30（P3）線路顏色色票的無障礙名稱是色碼（#44546A）。原因：L2937 `swatches()` `aria-label:c`（代理 D8）

## 元件庫稽核（LQ 系列，2026-12-15，使用者「幫我開始做元件庫稽核」）
只讀稽核，程式未改；方法、證據、重現步驟與「測過沒有問題」在 `docs/archive/lq-audit-2026-12-15.md`。24 項 × 插入／點擊範圍／移動／縮放／旋轉／複製／刪除＋復原／拖線／面板／存開檔／SVG・PNG・PPT 匯出／中英／格線開關／電源檢視。修正前等使用者挑選（建議第一批 LQ1–LQ4）。
- [x] LQ1（P1）魚骨圖設計按 L 開元件庫、按 A 新增方塊，元件加進看不到的架構圖模型並存進檔案。完成：殼層在魚骨圖模式擋下架構單鍵（`56d-fishbone-frame.js`），引擎 `isFn()` 與 `add.onclick`（兩份 L3843、L1879）只允許 `function`／`power`。E2E `fishbone-edit` LQ1
- [x] LQ2（P1）電源檢視選取符號／連接器／LCD 時面板是一般方塊的（電源設定、接腳方向與邊、外觀），LCD 的尺寸／IC／FPC 欄位不見。完成：`symbolPanel`、`afConn.panel`、`afLcd.panel`（`90-lcd-module.js`）與雙擊符號改為同時認 `.pd-group`／`[data-pd-group="basic"]`／`.pd-body`，隱藏電源設定（`.af24-sym` 原本即隱藏 `.block-metrics`）、輸入／輸出與外觀，兩種檢視面板一致；`73-power-first.js` 跳過已隱藏的電源設定。E2E `library-lq` LQ2
- [x] LQ3（P1）格線關閉時符號插入就被加寬（GND 40→132、NMOS 60→152、FPC 30→132，圖形拉長），開格線插入後再關格線也會改模型寬度並存檔。完成：兩份引擎的 `ensureBlockWidth`（L487）跳過 `n?.afSym`。E2E `library-lq` LQ3
- [x] LQ4（P2）LB1 副作用：75 % 以下 MCU／PMIC／SoC 右下角接腳中心被縮放把手蓋住（50 % 只剩約 30 % 範圍）。完成：`67-hit-areas.js` 將 `.resize::after` 改錨定於右下角（`right:-10px; top:calc(100% - 5px)`），所有 7 個非符號元件庫方塊在 100／75／50／35 % 的接腳中心與縮放把手中心全命中，角落接腳 ±8 px 可點點數提升為 72/81（75 %）、42/81（50 %，無把手上限 49）、35/81（35 %，上限 49）。單元 `hit-areas` LQ4、E2E `library-resize` & `library-lq`
- [x] 發佈 V2.24.2（2026-12-15，使用者「發布v2.24.2」：LB2–LB5、LQ1–LQ4）
- [x] LQ5（P2）把元件庫方塊拖到既有方塊旁放開：沒有加入，卻顯示「新增已取消，既有線路已保留」。完成：引擎 `placeAt`（元件庫，兩份 L4009）在放開處重疊時找最近的空位（障礙同 Add 的 `m2Safe`：方塊、線段、線路標籤、文字框，間距 24 px；標籤在 `insert` 按下 Add 前量好），找不到時保留 Add 的位置。E2E `library-lq` LQ5
- [x] LQ6（P2）LB3 即時預覽沒有涵蓋符號「標示」、電源符號「電壓」、連接器「名稱」、接腳名稱、LCD 的 IC／連接器名稱。完成：`symbolPanel`／`afConn.panel` 給名稱欄加 `data-af-live`（兩份引擎），`99d` 認 `data-af-live` 與 `.af15-port-name`，change 時先還原打字前的值再交給欄位自己的處理（`afRenamePin` 拒絕和目前相同的名稱）；LCD 的全部文字欄位改在 `lcdField`（`90-lcd-module.js`）預覽，`lcdApply` 在 `lcdLive` 時只改模組並重畫，每次預覽從打字前的線開始。E2E `live-block-text` LQ6
- [x] LQ7（P3）LCD 模組 Alt＋拖曳不會複製（其他 23 項會）。原因：模組大，短距離拖曳時複本疊在原模組上，`endGroupDrag` 的重疊檢查取消複製（其他元件拖得夠遠就不會疊）。完成：`61-multi-move.js` 的 `dupFreeOffset`，Alt 複製的複本重疊時移到最近的空位（整格位移、相隔一格，範圍為群組本身大小），移動仍照舊放回。E2E `library-lq` LQ7
- [x] LQ8（P3）符號面板的「方塊寬度／寬／高」會把圖形拉長。完成：`symbolPanel` 與 `afConn.panel`（兩份引擎，同一行）隱藏「位置與尺寸」裡的 `.size-controls`（方塊寬度）、「依內容縮合」「恢復自動高度」、`#ggNodeW`／`#ggNodeH`；格線關閉時整組沒有欄位就隱藏。E2E `library-lq` LQ8
- [x] LQ9（P3）元件庫彈出視窗擋住畫布，拖曳磚塊時不讓開。複查：**不是程式問題，未改程式**。殼層在 dragstart 後一個畫面給視窗加 `.is-dragging`，殼層樣式（兩份 L5217）`opacity:0; pointer-events:none`，真的用滑鼠拖時視窗會消失、可以放到被蓋住的方塊；稽核時是 Playwright `dragTo` 在開始拖曳前做可點檢查才報「intercepts pointer events」。補 E2E `library-lq` LQ9（1024×768，用滑鼠拖電阻到被視窗蓋住的 LDO 左緣：新增並接線）鎖住這個行為
- [x] LQ10（P3）插入後焦點不一致：方塊、連接器進名稱欄，符號、LCD 不會。決定（2026-12-16，使用者要求做 LQ5–LQ11）：統一進名稱欄，與 AD4／LB2 一致。完成：`72-new-block-name.js` 的 `nameField()` 先找看得到的 `.af50-name input`、`input[data-af-live="partNumber"]`（LQ6 的標記），再找沒有隱藏的「名稱」標籤；GND 沒有名稱欄則留在畫布。E2E `new-block-name` LQ10
- [x] LQ11（P3）英文元件庫說明用了彎引號 `part’s`（殼層 bundle），改成直引號。完成：殼層補丁 `76b-parts-quote.js`（`onBodyChange`，只改 `.af2-parts-foot` 的文字節點）。E2E `en-copy` LQ11（含搜尋後重畫）。另發現流程圖英文提示「Drag a column’s right edge」（流程圖 iframe 原始碼，兩份 L5534）也是彎引號，不在 LQ 範圍，記在接手指南待決定
- [x] LQ11b（使用者 2026-12-16「先做兩項小修正」）英文流程圖泳道提示「Drag a column’s right edge」的彎引號改直引號：加在 FQ41 的 `FLOW_WORDS`（`54zh-flow-wording.js`，`frameSrcFix`），沒有新增覆寫層。E2E `flow-wording`（點泳道標題，提示為 `column's`）
- [x] 發佈 V2.24.3（2026-12-16，使用者「發佈 V2.24.3」：LQ5–LQ11、LQ11b、DR3）

## 未完成與待決定的區段

已完成的區段（AQ、FQ、PQ、SQ、RT、DC、VA、AX、RV、EG、HX、TL、RB、AU、LCD 模組、甘特與魚骨圖等，以及 2026-11-28 起的舊「交接」）在 `docs/archive/v2-fix-plan-done-2026-12-15.md`，原文保留，用 `grep -n "編號" docs/archive/*.md` 查。下面三個區段仍有未完成或等使用者決定的項目。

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
  - [x] DR3 RSI BOM Converter 的「Project Name」標籤在中文介面沒有翻譯（它是寫進 Excel 的欄名，可改成「專案名稱（Project Name）」）。完成（使用者 2026-12-16「先做兩項小修正」）：`legacy/tools/rsi-bom.html` 標籤改 `T('專案名稱（Project Name）','Project Name')`，Excel 欄名不變。E2E `rsi-bom-page` DR3
  - DR4 匯出座標隨縮放：匯出 SVG 的座標是從畫面量的（文字與方塊位置 ÷ 縮放），所以同一張圖在不同縮放下匯出，數字有次像素差異，40% 以下外框可差 1 px（power golden：0.4 → 620，0.5 以上 → 619）。要改得動匯出管線（`exportSvgDocument`），屬共用核心
  - DR5 四種匯出對話框各是一種設計（2026-12-11 截圖比較）：架構圖＝下拉選單＋可讀性估算＋右下「取消／下載」；上電時序＝「要放在哪裡」卡片＋分段按鈕，下載與複製在左欄、沒有取消；專案時程＝下拉選單、沒有可讀性估算、尺寸寫在左欄；流程圖＝單選卡片＋1×/2×/3× 分段，遮罩只蓋編輯器框架（上方列沒變暗）。統一要改版面與互動，屬設計決定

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
