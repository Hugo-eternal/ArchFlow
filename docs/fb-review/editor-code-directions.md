# 編輯區：程式改善方向（三位外部 agent，2026-12-05）

對象：V2.16.2（`v2-fix`）。三份唯讀審查：①互動架構、②FB 問題的程式修法、③畫布效能。
行號以 `legacy/app.zh-Hant.html` 為準（en 對齊，兩份都要改）。標「已複驗」的項目我在原始碼或重跑腳本確認過。
**本文件只是方向，尚未改任何程式；要做哪幾項等使用者決定。**

---

## 一、互動架構（agent ①）

### 現況問題
- **選取狀態三處各自為政**：引擎單選 `selection`（L291 `select()`，已被 L646／L842／L893／L1396 包覆）、多選 Set（`60-multi-select.js`）、區域框選取（`afFrames.selected()`）。多選兩個方塊時面板標題仍是「未選取」、浮動工具列不出現。
- **鍵盤處理分散**：引擎約 57 個 keydown、補丁約 15 個，「是否正在打字」有 4 種判斷寫法。殼層已有命令表 `Na` 與單鍵表 `cy`，但引擎沒有共用。
- **雙擊**：L503 空白畫布雙擊建立文字框；`.pinname` 不接收指標事件，所以雙擊接腳名稱會落到畫布（見二、FB4）。
- **面板**：由 24 個 `afInspectorLayers`（L314）組成，各視圖區段順序不同；電壓存在 `n.voltage`、`n.afRails`、`edge.voltage` 三處。
- **刪除接腳**用原生 `confirm`（L1253／L2943）。

### 建議：六個引擎補丁，分階段上線（不重寫）
| 階段 | 補丁 | 內容 |
|---|---|---|
| 1 | `04-hit.js`（afHit）、`05-inline-edit.js`（afInline） | 單一「游標下是什麼」判斷；單一就地改名元件；熱區 ≥16 px |
| 2 | `01-sel-store.js`（afSel） | 單一選取狀態，浮動工具列與面板都讀它；攤平 `select` 的掛鉤，不重新指定 `select` |
| 3 | `02-commands.js`（afCmd）、`03-keys.js`（afKeys） | 一張命令表供工具列、右鍵選單、快捷鍵清單、Ctrl+K 共用；單一鍵盤處理器；Ctrl+A／Ctrl+D |
| 4 | `45-inspector-schema.js`（afSchema/afFields/afElec） | 面板固定區段順序；電壓改為單一資料模型 |
| 5 | — | 鍵盤接線：從 L319 `finish()` 抽出 `connectPorts`；選接腳按 W、選目標、Enter；Alt+↑↓ 調整接腳順序 |
| 6 | — | 測試確認無作用後移除舊面板層 |

### 不要做（V3 暫停的教訓）
不重寫殼層或 React；不另建平行引擎；不刪隱藏的 V1 按鈕；不加包覆層、不重新指定殼層已抓住的全域函式；不一次換掉整個面板；不加建置步驟或 TypeScript；不為了過測試改黃金檔。

---

## 二、FB 問題的程式修法（agent ②）

| 項目 | 根因 | 修法 | 量 | 複驗 |
|---|---|---|---|---|
| **FB1** 開檔後 `afLines` 遺失 | `78-wire-multi.js` 只寫入，`afValidatePost` 沒有對應步驟；`baseValidateDiagram`（L359）重建 edge 時丟掉。開檔與自動存檔還原都受影響；復原、貼上正常。其他補丁欄位全部保留 | 78 檔尾 `afValidatePost.push` 具名步驟 `wireLinesStep`（取 raw 的 `afLines`，≥2 才保留，上限 99）；新增 `io.patch-fields.test.js` 一次檢查所有補丁欄位存檔＋重開不遺失 | S | 已複驗（78 檔無 `afValidatePost`） |
| **FB3** 新接腳亂序 | L1239 新腳 `t: position ?? .5` 放在中間；網格關（L1263–1271）同分時用隨機 id 排序；網格開（L1564 `ggNormalize`）依 `oldH*t` 排序，新腳一樣插中間 | L1239 改成 `t: position ?? min(1, 同側最大 t + .001)`；L1269 同分改依 `ports.indexOf` | S | 已複驗（`t:position??.5`） |
| **FB4** 雙擊接腳名稱／線路新增文字框 | 接腳名稱 `pointer-events:none`；線路第一下點擊後 `render()` 換掉 `.wire-hit`。兩者第二下都落到 `#view`，走到 L503 | 直接改 L3753 的捕捉處理器：`if(!block)return` 前先用幾何判斷接腳名稱與線段；新增 `editPin`（仿 L3741 `editWire`），從 L2901 抽出共用的 `renamePin`；F2／Enter 依選取對象改名（焦點在清單時不觸發） | M | 先前已重現 |
| **FB5** 依連線自動排列無效 | 網格開（預設）時 L1564 的 `afArrangeIO` 直接 `ggNormalize`，完全不看連線 | 直接改 L1564：先 `ggOldArrange`，清掉未鎖定接腳的 `afGridOffset`，再 normalize。之後：重心法排序、多輪 sweep、整圖排列最後只 normalize 一次、Alt+↑↓ 與面板拖曳排序 | S → M–L | 已複驗（L1564） |
| **FB7** 側欄搜尋不過濾 | L127 `.navigator #nodeList .navitem:not(.schedule-navitem){display:flex!important}` 特異性高於 `#nodeList [hidden]{display:none!important}` | L127 選擇器加 `:not([hidden])`；64 補丁的線路清單用 `filterWireNav` 一起過濾 | S | 已複驗 |
| FB7 Ctrl+A | 沒有處理器，瀏覽器反白整頁 | `60-multi-select.js` 加 `selectAllKeys` | S | |
| FB7 Ctrl+D／Alt 拖曳 | 無 | `30-clipboard.js` 拆 `pasteSet`，`duplicateSelection` 不覆蓋剪貼簿；Alt 拖曳方塊本體（接腳已用於移動接腳）用 `batch` 包一步 | S／M | |
| FB7 多選＋區域框 | L4404 `frameSelected` 只看 `selection` | 改讀 `afMulti.ids()`，用 `wrapBoxes` | S | |
| FB7 刪除接腳 confirm | L1253；L2943 的 power 分支幾乎是死碼 | 去掉 confirm，commit 後顯示含「復原」按鈕的通知（`00-core.js` 的 `afNotifyUndo`） | S | |
| FB7 熱區 | 接腳點擊範圍約 19 px（世界座標，`.port:after{inset:-7px}`），50% 縮放剩約 10 px；縮放把手 9.4×14.1 | `applyCamera`（L290）設 `--af-z`，`inset:calc(-8px / var(--af-z,1))`；`.resize` 16 px 加 `::after{inset:-4px}` | S–M | |

建議順序：FB1 → FB3 → 搜尋 → FB5（基本） → FB4 → FB7 其餘 → 熱區 → FB5 進階。
FB5 與熱區改到共用核心（`afArrangeIO`／`ggNormalize`、殼層外觀），推送前要跑完整 `v2:check`。

---

## 三、畫布效能（agent ③）

量測：300 方塊／480 線、網格模式、headless Chromium；實驗在 scratch 複本以旗標切換，原始檔未改。快速路徑與完整 render 比對：480 條線 `d` 屬性 0 差異。

### 重複與強制排版（已複驗部分）
- `afPlacePortsAll` 每次 render 跑 3 次（`afRenderBase`、`ggSyncGeometry` L1533、`syncPortVisibility` L452），`afPortBorder` 每次讀樣式，合計約 528 ms。
- 每次 commit，`ggAssert`→`ggCompute`（L1528–1531）把全部線再算一次 A\*，沒沿用畫面上的路徑。
- `dedupeLabels` 每次 render 跑 3 次（同步 1、rAF 2；已複驗 3 個 `requestAnimationFrame(dedupeLabels)`），讀所有 `.pinname` 的 `getBoundingClientRect`，約 540 ms。
- `ggPaintBackground`（L1511）迴圈內讀 `view.clientWidth`；`diagramIssues`（50:8）用 Range 量文字；`placeSelbar` 把所有方塊當障礙物。
- 方向鍵 `nudgeGroup`（61:22）已直接移動 DOM，之後仍呼叫完整 `render()`（已複驗）。
- undo 的 JSON 快照（357 KB）stringify／parse 各約 1 ms，改快照格式只省記憶體（80 步約 28 MB），不會變快。
- 匯出 659 ms：5 個步驟各 parse＋serialize（約 172 ms），drawEdges 跑兩次。

### 量測（中位數，ms）
| 300 方塊 | 原始 | A＋B＋C | ＋D＋F |
|---|---|---|---|
| render() | 430–540 | 237 | 206–231 |
| 方向鍵（到畫面穩定） | 1287–1419 | 637 | 273 |
| commit（改名稱） | 84–110 | 23 | 24 |
| undo | 1067–1281 | 601 | 609 |
| 拖曳放開 | 1159–1348 | — | 946 |

100 方塊：render 131→57、方向鍵 456→77、undo 469→183。單獨開一項幾乎無效（強制排版會轉移到下一個讀取點），A＋B＋C 要一起做。

### 方向（依效益÷風險）
| 代號 | 內容 | 效益／風險 |
|---|---|---|
| A | `afPlacePortsAll` 以簽章略過未變動方塊；`afPortBorder` 快取（key 含 className，或改從主題 token 計算）；`syncPortVisibility` 先建 Set | 高／低 |
| B | `ggAssert` 沿用畫面上的路徑（以 `afGeoVersion` 確認版本一致） | 高／中低 |
| C | `dedupeLabels` 每 frame 最多一次（**匯出 clone 前必須同步跑一次**，否則黃金檔變）；ResizeObserver 快取 view 大小；`checkRow` 延到 rAF；selbar 只看附近方塊 | 高／低 |
| D | 新增具名清單 `afGeometrySteps`（照 O2 模式，不是包覆層）與 `afGeometryRender(ids)`；方向鍵、`ggEnd`／`ggTransaction`、`finish` 只動位置時走快速路徑；非格線拖曳的 drawEdges 每 frame 一次 | 最高／中 |
| E | undo／redo 在只有位置變動時改走 `afGeometryRender`；`past` 字串格式不變 | 中高／中 |
| F | 路徑快取依移動方塊失效 | 低／中（約省 15 ms） |
| G | 匯出共用一份 DOM、只跑一次 drawEdges（659→約 250 ms） | 中／共用核心 |
| H | render 以 key 重用 DOM、undo 存差異 | 延後（風險高） |

推出：① A＋C（行為不變，加 300 方塊 render <300 ms 的回歸測試）；② B＋D（先寫「快速路徑＝完整 render」等價測試再切換）；③ E 與 G（golden 逐位元組相同）。全部屬共用核心，推送前跑完整 `v2:check`。

---

## 綜合建議順序

1. **小而確定的錯誤**：FB1、FB3、側欄搜尋、FB5 基本修正（各 S，一項一 commit）。
2. **FB4 雙擊／F2 改名**：同時建立架構階段 1 的 afHit／afInline，避免之後重做。
3. **效能 A＋C**：行為不變，300 方塊時體感最明顯。
4. **FB7 其餘**（Ctrl+A、Ctrl+D、多選框、可復原刪除、熱區），此時可順勢做架構階段 2–3（單一選取、命令表、鍵盤）。
5. **效能 B＋D**、架構階段 4（面板順序、電壓單一模型）。
6. 架構階段 5（鍵盤接線）、效能 E／G、FB5 進階。

三份報告的實驗腳本：`/tmp/claude-0/-home-user-ArchFlow/6f3b9d48-941e-5040-89bd-7072a3b32ce9/scratchpad/agent-ed-code/`、`…/agent-ed-perf/`（暫存，session 結束後會消失）。
