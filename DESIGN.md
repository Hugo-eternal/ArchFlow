---
name: ArchFlow
description: 離線的硬體架構設計工作台：安靜的檯面，圍繞一張格線描圖紙。
colors:
  blueprint-ink: "#2B5C8A"
  blueprint-ink-hover: "#234D75"
  blueprint-tint: "#EAF0F6"
  drafting-graphite: "#14202C"
  body-ink: "#1B2733"
  secondary-ink: "#4A5765"
  muted-ink: "#5F6C77"
  hint-ink: "#607386"
  drafting-table: "#ECEFED"
  tracing-paper: "#FAFBFA"
  sheet: "#FFFFFF"
  rule: "#D2D9D5"
  rule-soft: "#E3E7EB"
  hover-wash: "#EEF2F1"
  soft-wash: "#F3F5F7"
  copper: "#C7832F"
  copper-tint: "#F6E7D3"
  verified-green: "#2F7D5B"
  verified-green-tint: "#E3F1EA"
  danger: "#B4362B"
  wire-signal: "#334E70"
  wire-power: "#A14D0A"
  wire-bus: "#0F766E"
  wire-clock: "#6D28D9"
typography:
  display:
    fontFamily: "Source Han Sans TC, Noto Sans CJK TC, Noto Sans TC, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.4px"
  headline:
    fontFamily: "Source Han Sans TC, Noto Sans CJK TC, Noto Sans TC, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "Source Han Sans TC, Noto Sans CJK TC, Noto Sans TC, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Source Han Sans TC, Noto Sans CJK TC, Noto Sans TC, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Source Han Sans TC, Noto Sans CJK TC, Noto Sans TC, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.25
  caption:
    fontFamily: "Source Han Sans TC, Noto Sans CJK TC, Noto Sans TC, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.5
  pin-badge:
    fontFamily: "Source Han Sans TC, Noto Sans CJK TC, Noto Sans TC, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1
  block-title:
    fontFamily: "Source Han Sans TC, Noto Sans CJK TC, Noto Sans TC, PingFang TC, Microsoft JhengHei, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.2
  mono:
    fontFamily: "Cascadia Mono, Consolas, SF Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  xs: "4px"
  sm: "6px"
  control: "7px"
  md: "8px"
  lg: "10px"
  xl: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
components:
  button-primary:
    backgroundColor: "{colors.blueprint-ink}"
    textColor: "{colors.sheet}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 11px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "{colors.blueprint-ink-hover}"
    textColor: "{colors.sheet}"
  button-tool:
    backgroundColor: "transparent"
    textColor: "{colors.secondary-ink}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "32px"
  button-tool-hover:
    backgroundColor: "{colors.hover-wash}"
    textColor: "{colors.body-ink}"
  button-outline:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.blueprint-ink}"
    rounded: "{rounded.sm}"
    padding: "0 6px"
    height: "34px"
  input-field:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.body-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "9px 10px"
    height: "39px"
  segmented-option:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.drafting-graphite}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "35px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.body-ink}"
    padding: "6px 10px"
    height: "30px"
  nav-item-active:
    backgroundColor: "{colors.blueprint-tint}"
    textColor: "{colors.blueprint-ink}"
  selection-bar:
    backgroundColor: "{colors.drafting-graphite}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.lg}"
    padding: "4px"
    height: "38px"
  dialog:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.body-ink}"
    rounded: "{rounded.xl}"
  pin-badge-in:
    backgroundColor: "{colors.blueprint-tint}"
    textColor: "{colors.blueprint-ink}"
    typography: "{typography.pin-badge}"
    rounded: "{rounded.sm}"
  pin-badge-power:
    backgroundColor: "#F7EBDD"
    textColor: "#8A5A16"
    typography: "{typography.pin-badge}"
    rounded: "{rounded.sm}"
  pin-badge-io:
    backgroundColor: "#EEF0F2"
    textColor: "{colors.muted-ink}"
    typography: "{typography.pin-badge}"
    rounded: "{rounded.sm}"
  kbd:
    backgroundColor: "{colors.sheet}"
    textColor: "#5C6872"
    rounded: "{rounded.xs}"
    padding: "0 4px"
    height: "18px"
---

# Design System: ArchFlow

## Overview

**Creative North Star: "The Engineer's Drafting Table"（工程師的繪圖桌）**

ArchFlow 是一張安靜的繪圖桌：灰綠的檯面（#ECEFED）圍著一張淡格線描圖紙（#FAFBFA），工具列、面板與對話框都是擺在桌邊的白色紙張與量具。視線的中心永遠是那張圖；介面退到邊緣，只在被叫用時出現。

氣質是**精準而內斂**：細框線、6–10 px 的小圓角、幾乎沒有陰影；整個介面只有一個主色（藍曬圖墨 #2B5C8A），保留給最主要的動作與選取狀態。密度偏高但不擁擠，資訊靠對齊與分組而非裝飾區分。中文為主、英文同步，兩種語言共用同一套字型與字級。

顏色的語意集中在圖面上：方塊的類別色條、線路的種類色（電源銅褐、訊號藍灰、匯流排青綠）、接腳的方向標籤。介面本身用中性色，讓圖的顏色說話。

**Key Characteristics:**
- 檯面灰綠、描圖紙近白、紙張白：三層中性色構成全部背景。
- 一個主色（藍曬圖墨），只用在主要動作、選取與焦點。
- 平面為主；只有浮在圖上、可以關掉的東西才有陰影。
- 一套字級（10／11／12／13／14／15／18／24 px），說明文字對比 ≥ 4.5:1。
- 深色只用在一個地方：選取後浮在圖上的快捷列（繪圖墨 #14202C）。

## Colors

中性的檯面與紙張，加上一支藍曬圖墨；其餘顏色都屬於圖面的語意。

### Primary
- **藍曬圖墨（Blueprint Ink）**（blueprint-ink）：主要按鈕（新增方塊、儲存、確認）、左側清單與分段開關的選中狀態、焦點框、文字連結。懸停加深為 blueprint-ink-hover；選中背景用淡藍曬（blueprint-tint）。

### Secondary
- **銅（Copper）**（copper）：狀態提示，例如「未儲存的變更」的小圓點；淡銅（copper-tint）作為電源相關的底色。對白底只有約 3.1:1，**不可用於文字**。

### Tertiary
- **校驗綠（Verified Green）**（verified-green）：檢查通過、完成狀態（例如「圖面檢查：沒有需要處理的項目」）；淡綠（verified-green-tint）作底。
- **警示紅（danger）**：刪除與錯誤。

### Neutral
- **繪圖墨（Drafting Graphite）**（drafting-graphite）：最深的墨色；標題、選取快捷列的底色。
- **正文墨（body-ink）**：一般文字。
- **次要墨（secondary-ink）**：工具列按鈕文字、次要標籤。
- **淡墨（muted-ink）**與**說明墨（hint-ink）**：說明與提示文字；hint-ink（#607386）是白底與描圖紙上仍達 4.5:1 的最淺灰；在檯面（#ECEFED）與淺藍灰底上只有約 4.2–4.4:1，那些底色上的說明文字用 muted-ink（#5F6C77，約 4.7:1）（VS7c，2026-12-10 實測）。
- **繪圖桌灰綠（Drafting Table）**（drafting-table）：起始畫面與整體檯面。
- **描圖紙（Tracing Paper）**（tracing-paper）：畫布與左側導覽的底色。
- **紙張白（sheet）**：面板、對話框、輸入框、方塊（標準配色）。
- **框線（rule／rule-soft）**：輸入框與卡片框線用 rule，分隔線與狀態列上框用 rule-soft。
- **懸停（hover-wash）／淡底（soft-wash）**：按鈕懸停與次要區塊底色。

### 圖面色（Diagram Palette）
線路預設：訊號 wire-signal（2.2 px）、電源 wire-power（2.6 px，功能檢視中為虛線）、匯流排 wire-bus（3.6 px）、時脈 wire-clock。這些是預設值，使用者可以自訂；不是禁止介面使用的保留色。

方塊類別色條（上緣 3 px）：#2A6F8C、#2B5C8A、#2E6E62、#9A6A26。方塊配色六種：標準（#FFFFFF）、霧藍（#F3F6FA）、霧綠（#F3F7F5）、暖砂（#F9F6F0）、石板（#F1F3F5）、深墨（#1F2A37）。

### Named Rules
**The Drawing Comes First Rule.** 介面用中性色；顏色的語意留給圖面（方塊類別、線路種類、接腳方向）。新增的介面元件不加彩色裝飾。

**The One Ink Rule.** 藍曬圖墨是介面唯一的主色：只給主要動作、選中、焦點與連結。一個畫面上只有一到兩個實心主色按鈕。

**The Copper Is a Signal Rule.** 銅色只作狀態提示與電源相關的底色，從不作為文字色。

**The Readable Gray Rule.** 說明文字最淺用 hint-ink（#607386）；不得再引入更淺的灰色文字。

## Typography

**Display Font:** Source Han Sans TC（思源黑體，內嵌於發佈檔；後備 Noto Sans CJK TC、PingFang TC、Microsoft JhengHei、system-ui）
**Body Font:** 同上
**Label/Mono Font:** Cascadia Mono（後備 Consolas、SF Mono、ui-monospace），用於十六進位、數值與程式碼

**Character:** 單一黑體貫穿中英文，靠字重（400／500／600／650／700）與字級分層，不用第二種字型製造對比。思源黑體內嵌在 `index.html`，離線也一致。

### Hierarchy
- **Display**（650，30 px，1.2，字距 −0.4 px）：起始畫面的頁首「建立新專案」。
- **Headline**（700，24 px，1.3）：圖面標題（畫布上的圖名）。
- **Block Title**（600，20 px，1.2）：畫布上方塊的名稱；屬於圖面內容，不受介面字級表限制。
- **Title**（600，15 px，1.4）：面板與對話框標題、起始畫面的選項名稱。
- **Body**（400，13 px，1.5）：介面正文、面板欄位、清單。
- **Label**（500，12 px）：工具列標籤、分段開關、狀態列。
- **Caption**（400，11 px）：快速鍵提示、次要說明。
- **Pin Badge**（700，11 px）：接腳方向標籤（IN／I/O／PWR）；AU7（2026-12-02）起由 10 px 改為 11 px。

### Named Rules
**The One Scale Rule.** 介面文字只用 11、12、13、14、15、18、24 px（V2.13.0 U9 起，E2E `type-scale` 把關；AU7 起不再有 10 px）；不用半像素字級。18 px 只給圖示字元。

**The One Family Rule.** 中英文共用同一套黑體；等寬字只用在數值、位址與程式碼。

### 圖面字級（Diagram Scale，2026-12-03 BD4）
圖面文字屬於圖的內容，不受介面字級表限制，但只用四級（預設值，「版面與字體」可整體調整；投影片框實際大小下 1 px＝1 pt）：
- **方塊名稱**（600，20 px）：投影片上至少 16 pt。
- **副標題**（400，13 px，muted-ink）。
- **接腳與線路名稱**（13 px）：接腳名稱預設在方塊外（BD1），可不顯示。
- **數值**（13 px，數字與單位同大小；BD2 起不寫「電壓／電流」字樣）。
投影片上的內文至少 12 pt、任何字不低於 10.5 pt（SF3 量測全部匯出文字）。方塊的縮放三角只在選取或滑過時顯示；接腳以固定間距置中排列（BD3）。

**The Slide Scale Rule.** 新增圖面文字時不得小於接腳字級；需要次要層級時用顏色（muted-ink），不用更小的字。

## Layout

桌機專用（PRODUCT.md）。編輯畫面是固定的三欄加上下兩列：
- 上方應用列（高 50 px，白底）：品牌與版本、專案名／設計名、指令搜尋、語言切換、檔案動作。
- 工具列（按鈕高 32 px）：新增方塊（主色）、元件庫、區域框、新增文字、編輯、整理、格線，右側為版面、範本、適合畫面。
- 左欄「專案內容」（描圖紙底）、中央畫布（描圖紙底，淡格線）、右欄屬性面板（白底，可收合）。
- 下方狀態列（高 28 px，上框 rule-soft）：設計類型、檢視、數量與最新訊息；架構圖在沒有訊息時，依滑鼠所在位置顯示可用的組合鍵操作（OPT7，視窗窄於 1120 px 時不顯示）。

浮層（選取快捷列、縮放控制、提示卡、線路圖例）浮在畫布上，彼此避開也避開方塊。

間距以 4 px 為基本單位：元件內距 4／8／12 px，區塊間距 16–20 px。視窗變窄時工具列文字收成只剩圖示（約 1024 px 寬時），760–1023 px 時右側屬性面板改為蓋在畫布上的抽屜，可收合（OPT6）；最小支援寬度 1024 px，見 PRODUCT.md。

### Named Rules
**The Drawing Stays Centred Rule.** 畫布尺寸改變時，畫面中央的內容保持不動；任何浮層都不得長期遮住圖面。

## Elevation & Depth

平面為主。檯面、面板、輸入框與方塊都是平的，層次靠三層中性色（檯面 → 描圖紙 → 紙張）與細框線表現。方塊只有幾乎看不見的紙張浮起感。陰影只給浮在圖上、可以關掉的東西。

### Shadow Vocabulary
- **紙張浮起（block-rest）**（`box-shadow: 0 2px 6px rgba(24,52,81,.03)`）：畫布上的方塊。
- **控制浮層（control-float）**（`box-shadow: 0 2px 8px rgba(20,32,44,.08)`）：縮放控制。
- **彈出（pop）**（`box-shadow: 0 1px 2px rgba(20,32,44,.08), 0 14px 36px -10px rgba(20,32,44,.30)`）：選單、彈出面板、提示卡。
- **快捷列（selbar）**（`box-shadow: 0 10px 28px -8px rgba(15,24,33,.55)`）：深色選取快捷列。
- **對話框（dialog）**（`box-shadow: 0 30px 80px -20px rgba(15,24,33,.5), 0 0 0 1px rgba(15,24,33,.08)`）：模態對話框。

### Named Rules
**The Floating Layer Rule.** 陰影代表「浮在圖上、可以關掉」。固定在版面中的面板、工具列、卡片不加陰影；需要分隔時用 rule／rule-soft 框線。

## Shapes

小而一致的圓角，像量具與紙張的邊：
- 4 px（xs）：鍵帽（kbd）。
- 6 px（sm）：輸入框、分段開關選項、接腳標籤、外框按鈕。
- 7 px（control）：工具列與主要按鈕。
- 8 px（md）：縮放控制、起始畫面的主要按鈕與輸入框。
- 10 px（lg）：起始畫面的選項卡、小工具磚、選取快捷列。
- 12 px（xl）：對話框、提示卡。
- 接點是圓形（50%）；方塊是 5 px 小圓角，上緣 3 px 類別色條。

框線一律 1 px；選中的卡片以 1 px 主色框加 1 px 主色外圈表示。

## Components

### Buttons
精準而內斂：一個實心主色，其餘都是透明或白底。
- **Shape:** 小圓角（7 px），高 32 px。
- **Primary:** 藍曬圖墨底、白字、12–13 px、字重 600，內距 0 11 px；懸停加深。只用在每個區域最主要的一個動作。
- **Tool (ghost):** 透明底、次要墨文字，懸停 hover-wash；工具列的大部分按鈕。
- **Outline:** 白底、主色字、1 px 淡框（#A9B8C6）、6 px 圓角；面板中的「＋ 輸入／輸出／雙向」。
- **Focus:** 2 px 藍曬圖墨外框。

### Segmented Controls
兩種，依份量區分：
- **面板內（輕）：** 淡灰軌道（#EEF2F6，8 px 圓角，內距 3 px）中的選項；選中項是白色、繪圖墨字、淡陰影（`0 1px 2px rgba(20,32,44,.14)`），未選中為透明、#405366 字。用於接點名稱位置、連接器類型與接線側、方向、大小。
- **檢視切換（重）：** 白底、1 px rule 框的方形分段，高 35 px；選中項實心藍曬圖墨、白字。只用於「功能檢視／電源檢視」這種改變整張圖的切換。

### Cards / Containers
- **Corner Style:** 10 px（起始畫面選項卡、小工具磚）；12 px（提示卡、對話框）。
- **Background:** 紙張白。
- **Shadow Strategy:** 固定卡片無陰影；浮層依 Elevation & Depth。
- **Border:** 1 px rule；選中時 1 px 藍曬圖墨加外圈。
- **Internal Padding:** 12–20 px。

### Inputs / Fields
- **Style:** 白底、1 px rule 框線、6 px 圓角（起始畫面 8–9 px）、內距 9 px 10 px。
- **Focus:** 框線轉藍曬圖墨並加 3 px 淡藍外圈。（目前屬性面板的輸入框焦點只有淡藍外圈、對比不足，屬待修項目，見審核報告。）

### Navigation
- **左側專案內容：** 13 px、字重 500，列高 30 px，右側 6 px 圓角；選中項為淡藍曬底、主色字，左側 2 px 主色線。
- **應用列：** 白底，品牌、專案名／設計名以「/」分隔，檔案動作在右；主要動作「儲存」為實心主色。

### Selection Bar（Signature）
選取方塊或線路後浮在其上方的深色快捷列：繪圖墨底、白字、10 px 圓角、內距 4 px，含名稱、輸入／輸出、配色點與刪除。它是介面中唯一的深色元件，代表「正在處理圖上的這個東西」。

### Pin Badges（Signature）
接腳方向標籤：11 px、字重 700、6 px 圓角。IN 用淡藍曬底與主色字；PWR 用淡銅底與深銅字（#8A5A16）；I/O 用淡灰底與淡墨字。

### Blocks（Signature）
畫布上的方塊：紙張或配色底、1 px 淡框、上緣 3 px 類別色條、5 px 圓角、紙張浮起陰影；名稱 20 px 字重 600、副標題與接腳名 13 px；接點為 6 px 白色圓點、1 px 框。連接器為窄條，每 20 px 一腳（格距大於 10 時為兩格），可旋轉 90°。

## Do's and Don'ts

### Do:
- **Do** 用 `--af-*` 變數取色（`--af-trace`、`--af-ink`、`--af-text`、`--af-paper`、`--af-board`、`--af-rule`…）；需要新顏色時先加進 DESIGN.md 的色票。
- **Do** 說明文字用 hint-ink（#607386）或更深；在白底、描圖紙、檯面上都要 ≥ 4.5:1（檯面與懸停底色上用 muted-ink）。
- **Do** 介面文字只用 10／11／12／13／14／15／18／24 px。
- **Do** 每個區域只放一個實心主色按鈕，其餘用工具按鈕或外框按鈕。
- **Do** 浮層（選單、提示卡、快捷列、對話框）才加陰影，並依 Elevation & Depth 的五種陰影選一種。
- **Do** 中英兩份同時修改，版面在兩種語言下都成立。

### Don't:
- **Don't** 再新增寫死的灰色或藍色（審核時已有約 1,150 種顏色值）；用既有變數。
- **Don't** 用銅色（#C7832F）當文字色：白底只有 3.1:1。
- **Don't** 用半像素字級（12.5、13.5、14.5 px）或低於 10 px 的字。
- **Don't** 移除焦點外框而不提供 ≥ 3:1 的替代。
- **Don't** 給固定面板、工具列或卡片加陰影。
- **Don't** 讓浮層長期遮住圖面或其他浮層。
