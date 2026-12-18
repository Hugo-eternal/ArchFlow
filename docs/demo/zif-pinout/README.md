# PCB 端腳位（ZIF）— 設計保留

FPC Pinout Planner 的擴充設計：決定好 ILB → FPC bonding 之後，接著規劃 **FPC → PCB（ZIF 連接器）** 的腳位。
使用者 2026-12-18 決定：**先不做進新版本**，設計與 DEMO 保留在 `v2-fix`，做為未來開發的依據。

| 檔案 | 內容 |
|---|---|
| `zif.js`／`zif.css`／`zif.html` | DEMO 原始碼（DEMO v9；所有名稱以 `zf`／`#zf` 開頭） |
| `build.mjs` | 把上面三個檔插進 `legacy/tools/fpc-pinout.html`，產生 `FPC_Pinout_Planner_ZIF_DEMO.html` |
| `FPC_Pinout_Planner_ZIF_DEMO.html` | 2026-12-18 產生的快照，可直接用瀏覽器開；工具頁之後改了就重新 `node docs/demo/zif-pinout/build.mjs` |
| `smoke.cjs` | 冒煙測試（Playwright；不在 `v2:check` 裡）：`node docs/demo/zif-pinout/smoke.cjs` |

DEMO 只有繁中；不在 App、`index.html` 或補丁裡，`v2:check` 不會檢查它。

## 已定的需求（grill-me，2026-12-17～18）

1. PCB 端只有 **一個 ZIF 連接器**，多數是 **下接點**。
2. 放在同一個工具、同一個專案檔裡，是新的分頁（`.fpcpin.json` 的 `work.zf`）。
3. bonding 腳縮減成 ZIF 需要的腳由使用者自己決定，工具提供規則預設與檢查。
4. FPC 兩層、走線不可交叉；同一個電壓左右都有（例如 VGHO），**在 FPC 上短接，再找走線順的位置往下拉到 ZIF**。電源與 GND 當作匯流排，不算交叉。
5. 產出：腳位表 `.xlsx`、兩端對照示意圖（SVG／PNG，不依比例）、檢查。
6. 腳號方向：ZIF 腳號要和 FPC 線路面的順序一致；FPC 第 1 腳預設從右邊算。
7. bonding 端可以直接 **Tie H／Tie L／NC**，Tie 要能選接到哪個電源／GND，可以多選一起設定。
8. 排法照過去的做法：**照 bonding 順序挑腳排下來**；GND、AGND 等接在一起。
9. 示意圖大的時候要能縮放（v9 已做，使用者確認「Zoom works」）。

## 模型

**一張順序清單＝ZIF。** 清單從 ZIF Pin 1 那一側開始，每一列是一「段」（連在一起的同名 bonding 腳），ZIF 腳號照清單往下累加。

- **段**：名稱不同、腳號不連續或使用者「拆成單腳」就分段；段的 key＝`名稱大寫@最小 bonding idx`（存檔用）。
- **處理**：出 ZIF／NC／Tie H／Tie L。預設：DUMMY 與名稱像 `ALIGN`、`MARK`、`MEAS`、`TEST`、`NC` 的設成 NC，其他出 ZIF。
- **ZIF 名稱**：留空＝bonding 名稱；勾「GND 類併成一個 GND」時，AGND／DGND／VSS 等改用主 GND（依 GND → DGND → VSS → AGND 挑一個）。
- **短接與出口**（GND 以外）：同一個 ZIF 名稱、出 ZIF 的多段視為在 FPC 上短接，整組的腳都放在「出口」段的位置，其他段是 0 腳（ZIF 腳號欄顯示「↔ 腳號」）。按「設出口」或 **E** 換出口；另一段自己填腳數就成為第二個出口。
- **腳數預設**（`自動建議`；另有 `全部 0`）：使用者填的值優先 > 有電流的電源依「電流 ÷ 每腳電流」無條件進位（整組取最大電流）> 其他 1 腳。GND **每段 1 腳**（不套短接）。
- **插入列**：在選取列下方插入 GND／NC／預留（G／N／R），可以 Alt+↑↓ 移動、Delete 刪除；bonding 段本身不能移動。
- **剩下的腳**：留 NC，或最後補 GND。
- **方向**：`zfPin1Fpc()`＝PCB 俯視的 Pin 1，下接點鏡像一次，FPC 反折再鏡像一次；與 FPC Pin 1 不同側時提出警告。

## 畫面

- ① 連接器：腳數（有「需要 N 腳 → 用 xxP」建議）、Pitch、上／下接點、PCB 俯視 Pin 1、FPC 反折，右邊即時顯示「FPC 線路面看 Pin 1 在哪一側」。
- ② 腳數規則：自動建議／全部 0、每腳電流、剩下的腳、GND 類併成一個。
- ③ 順序清單：腳數預算條（超過時「自動縮減到放得下」）、搜尋、篩選（全部／出 ZIF／不出 ZIF／短接／需注意）、插入與拆段工具、多選批次（處理、Tie 到、腳數）。
- ④ ZIF 腳位：唯讀，點一腳跳到清單上的列；「線路面序」欄和 FPC 腳號同一側起算。
- ⑤ 檢查／Net 彙總。
- 示意圖：bonding（上）→ ZIF（下），bonding 下方的橫線＝FPC 上短接、圓點＝出口；縮放（−／＋／100%／全圖、Ctrl＋滾輪）、拖曳平移、放大檢視（Esc 還原）、選列時自動捲到那一段。
- 快捷鍵：↑↓ 選列、E 設出口、G／N／R 插入、Alt+↑↓ 移動插入列、Delete、Ctrl+Z／Y、Esc（先清選取／還原放大，再關閉）。

## 檢查

錯誤：腳數超過 ZIF、電源腳數不夠承受電流、差動對在 ZIF 上不相鄰、Tie 找不到可接的電源／GND。
警告：還沒設 ZIF 腳數、電源／GND 被設成 Tie、出 ZIF 的 Net 一腳都沒有、ZIF 與 FPC Pin 1 不同側。
提醒：差動對旁邊沒有 GND、短接的組與出口、併成同名、依名稱預設 NC、剩幾腳。

## 匯出 `.xlsx`

`ZIF 腳位`（ZIF Pin、線路面序、Net、類型、來源 bonding 腳號、原 bonding 名稱、AutoLayout＝Net，NC 留空）、`順序清單`（含「FPC 上短接」欄）、`Net 彙總`、`bonding 端腳位`、`檢查`（含連接器與規則設定）。

## 存檔格式

專案檔 `work.zf`（DEMO 加在 `packWorkState`／`applyWorkState`）：

```json
{ "v": 3,
  "cfg": { "n": 50, "pitch": 0.5, "contact": "bottom", "pin1": "left", "fold": false,
           "iPin": 300, "mode": "auto", "spare": "NC", "mergeGnd": true },
  "ov": { "TP_SCL@50": { "act": "L", "tie": "GND" }, "VSN@24": { "n": 1 }, "AGND@26": { "alias": "GND" } },
  "splits": [12], "ins": [{ "id": 1, "after": "VGLO@4", "what": "GND", "n": 1 }], "insSeq": 2,
  "exits": { "VGHO": "VGHO@2" } }
```

`v` 不是 3 時只保留連接器設定，其他從頭開始（DEMO 期間的舊格式不相容）。

## 未來做進工具時

建議拆成 4 個 FP 項目，各一個 commit，每項都有英文版與測試（`tests/legacy` 的 unit／E2E 檔名含 `fpc-pinout`），只改這個工具時照 VR1 跑快速檢查：

1. 分頁與順序清單（段、處理、ZIF 名稱、腳數規則、方向、存檔）。
2. 短接與出口、插入列、拆段／合併、批次設定。
3. 檢查與 `.xlsx` 匯出。
4. 示意圖（SVG／PNG）與縮放。

**做之前還要使用者確認**（2026-12-18 提出、尚未回答；括號是建議）：

- Q1 預設出口：bonding 腳最多的段、一樣多取靠 ZIF Pin 1 那一側（建議）／一律靠 Pin 1 側／靠中間。
- Q2 GND 維持每段 1 腳、不套短接（建議維持）。
- Q3 拆成上面 4 項（建議）或一項做完。
- Q4 發成 V2.26.0（建議）。

**已知問題**：清單一列約 30px 高，1600×950 的畫面一次約看到 8 列；DEMO 的分頁與 DEMO 入口是插進工具頁的，正式版要放進工具本身的分頁結構與 `afFpcPinout` 介面。
