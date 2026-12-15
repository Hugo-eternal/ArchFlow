# 元件庫：新增零件或模組

元件庫（「元件庫」面板、拖放插入、電路符號）的所有資料都在**一張登錄表** `PARTS`：
`legacy/app.zh-Hant.html` 與 `legacy/app.en.html` 的 `const PARTS=[`（V2.24.0 在 L3850；兩份行號對齊、內容相同，兩份都要改）。
清單 `ITEMS`、清單圖示 `IC`、電路符號 `GLYPH`、尺寸 `SYM_SIZE`／`SIZES`、接腳名稱、數值單位、模組範本都由它推導，**不要再改其他地方**。

## 1. 新增一個被動元件／符號

在 `PARTS` 加一筆：

```js
{item:P('rth','熱敏電阻','Thermistor','RT','10kΩ','i_rth','thermistor ntc ptc 熱敏',['10kΩ','47kΩ','100kΩ']),
 iconSvg:'<path d="…"/>',          // 清單圖示：24×24 viewBox 的 SVG 內容
 glyph:'<path d="M0 20H30…H100"/>', // 電路符號：100×40 viewBox，引腳在 (0,20) 與 (100,20)
 unit:'Ω'}                         // 選填：數值單位（只輸入數字或 k／M 時補上）
```

`P(sym, 中文名, 英文名, 代號前綴, 預設值, 圖示鍵, 搜尋關鍵字, 常用值)`：

| 欄位 | 說明 |
|---|---|
| `sym` | 零件種類 id，也是清單 id；不可與現有重複 |
| 中文名／英文名 | 清單與屬性面板顯示的名稱，兩個都要填 |
| 代號前綴 | 插入時的元件代號前綴（`R` → R1、R2…）；電源、接地等符號留空 |
| 預設值 | 插入時的數值；沒有數值的零件（二極體等）留空 |
| 圖示鍵 | `i_` 開頭的唯一鍵，對應同一筆的 `iconSvg` |
| 搜尋關鍵字 | 中英關鍵字，以空白分隔 |
| 常用值 | 屬性面板提供的快速選項；**要寫成已整理好的格式**（例如 `4.7kΩ`、`32.768kHz`） |

選填欄位：

| 欄位 | 用途 | 預設 |
|---|---|---|
| `glyph` | 電路符號（兩腳零件必填） | 沒有符號的零件不可插入 |
| `unit` | 數值單位：`res`／`bead` 這類以歐姆計的零件，`k`／`M` 會補成 `kΩ`／`MΩ`；其他零件保留前綴再補單位 | 不補單位 |
| `pinNames` | 兩個引腳的名稱，例如二極體 `['A','K']` | `['1','2']` |
| `pins3` | 三腳符號（例如 MOSFET）：`[[名稱, x, y, 類型], …]`，x、y 是接腳在 `symSize` 圖中的座標（須在外框邊上）；可旋轉 90° 一步 | — |
| `hidden` | 寫在 `item` 裡：`true` 時元件庫不列出，但舊檔中的元件照常插入與繪製（停用某個零件時用，不要直接刪除） | — |
| `pinTypes` | 兩個引腳的類型，例如電池 `['power','gnd']`（連線因此是電源線） | `io` |
| `sizes`、`symSize` | 非兩腳零件（接地、電源）自己的 S／M／L 尺寸與符號 viewBox | 兩腳零件共用 `SIZES.two` |

## 1b. 新增一個常用方塊（`cat:'blk'`）

插入後是一般方塊（不是符號），放在 `PARTS` 開頭的 `blk_*` 之後：

```js
{item:{id:'blk_xxx',cat:'blk',icon:'i_blk_xxx',zh:'中文名',en:'English',code:'副標題',role:'converter',
  pins:[['VIN','l','power'],['EN','l','in'],['VOUT','r','power']],rails:[],kw:'中英關鍵字'},iconSvg:'<rect …/>'},
```

- `pins`：`[名稱, 邊 l/r/t/b, 類型 in/out/io/power/gnd]`；供電接腳用 `power`，連線才會自動成為電源線。
- `role`：電源檢視的角色，`converter`（電源轉換）、`distribution`（電源分配）或 `load`（負載）。

## 1c. 特殊元件：LCD 模組（`blk_lcd`）

登錄表項目帶 `sym:'lcd'`，插入、繪製、面板、旋轉都交給補丁 `legacy/patches/90-lcd-module.js` 的 `window.afLcd`（與連接器 `window.afConn` 同樣的接點）。規格見 `docs/lcd-module.md`，存檔欄位 `n.afLcd`。

後續功能各自一個補丁（91 驅動 IC 與連接器、92 共用連接器／LVDS／Cascade、93 背光、94 拖曳、95 連接器名稱、96 摘要與說明卡、97 GOA、98 殼層標題），都掛在 90 的擴充點上，不包覆函式：

| 擴充點 | 用途 |
|---|---|
| `lcdCleanSteps (raw, out)` | 存檔欄位整理（開檔、每次排版） |
| `lcdGeomSteps (n, z)` | 在玻璃外加空間（`z.pad`）並記下自己的版面（以玻璃左上角為原點） |
| `lcdLayoutSteps (n, z, d, pool) → ports` | 自己的接點（從 pool 取回舊接點以保留 id 與接線；沒人取回的接點連線會被刪除） |
| `lcdDrawSteps (n, z, ctx) → {under, over}` | 玻璃下方／上方的 SVG |
| `lcdPanelSteps (n, root)` | 屬性面板內容（`lcdGroup` 建立可收折類別） |
| `lcdValidateSteps (n, rawNode)` | 開檔時還原接點欄位（`afCn`／`afPin`） |
| `lcdConnSteps (a, list) → list` | 改變 IC 連接器清單（92 的共用連接器） |

## 2. 新增一個模組範本（多方塊）

在 `PARTS` 加一筆 `cat:'tpl'` 的項目，並附上 `module` 資料（參考 `tpl_lcd`）：

```js
{item:{id:'tpl_xxx',cat:'tpl',icon:'i_xxx',zh:'…',en:'…',code:'',pins:[],rails:[],kw:'…',tpl:'xxx'},
 module:{
  name:{zh:'…',en:'…'},
  frame:{title:{zh:'…',en:'…'},x:300,y:-20,w:800,h:480,style:'dash',color:'teal'}, // 選填：區域框
  nodes:[
   {key:'host',type:'block',x:0,y:110,w:200,h:180,name:{zh:'主機板',en:'Host board'},pins:[['PWR','r',.25,'power'],['LVDS','r',.5]]},
   {key:'cn',type:'conn',kind:'fpc',label:{zh:'FPC / FFC',en:'FPC / FFC'},pins:['VDD','GND'],side:'both',x:285,y:120},
   {key:'l1',type:'symbol',sym:'led',title:'LED',x:720,y:340}
  ],
  wires:[['host','PWR',null,'cn','VDD','l',false]], // [起點, 起點接腳, 起點端, 終點, 終點接腳, 終點端, 箭頭]
  done:{zh:'已加入…',en:'Added …'}
 },
 iconSvg:'<rect …/>'}
```

- 座標以插入位置為原點（放在現有內容右側），單位 px，請對齊 10 px 格。
- `type`：`block`（一般方塊，`pins` 為 `[名稱, 邊, 位置 0–1, 類型]`）、`symbol`（登錄表中的零件符號）、`conn`（連接器，`side:'both'` 時兩側都有接腳，連線用 `端`=`'l'`／`'r'` 指定哪一側）。
- 名稱可以是字串或 `{zh,en}`。
- 插入是一個復原步驟；`window.afTpl.xxx()` 會依登錄表自動產生，元件庫清單也會自動出現。

## 3. 預覽與測試

1. 改完兩份 `legacy/app.*.html` 後執行 `node tools/pack.mjs`，用瀏覽器開 `index.html`，在功能方塊設計開「元件庫」插入看看。
2. 執行 `npm run v2:check`。`tests/legacy/unit/parts.registry.test.js` 會檢查：
   - id 不重複、中英名稱與關鍵字齊全、分類存在；
   - 每一筆都有清單圖示；
   - 每個被動元件插入後有電路符號、接腳名稱與邊合法且不重複；
   - 每個常用值經過數值整理後不變（例如不能寫 `4.7k`，要寫 `4.7kΩ`）；
   - 每個模組的連線只指向自己的節點、有完成訊息，插入後節點與連線數量正確、沒有錯誤。
3. `npm run check:locales` 確認中英兩份結構一致。
