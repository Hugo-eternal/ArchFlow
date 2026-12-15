# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

顯示器硬體工程師（面板、車用顯示器研發）。工作內容是畫系統架構、電源樹與上電時序，整理專案時程，並處理 EDID、Gamma、測試圖樣、BOM 等日常工程資料。他們熟悉 LVDS、TCON、TDDI、PMIC、FPC 這類術語，期待工具用同樣的語言說話。

## Product Purpose

ArchFlow 是離線的架構設計工作台：在一個 HTML 檔裡畫出硬體架構圖、專案時程、上電時序、流程圖與魚骨圖，並內建工程小工具。成功的樣子是：工程師不必另外安裝軟體或上傳資料，就能做出可以直接放進規格書、簡報或客戶報告的圖。

## Positioning

**懂硬體語意。** 和 Visio、draw.io、PowerPoint 這類一般繪圖工具不同，ArchFlow 的圖是有意義的資料：方塊有接腳（輸入／輸出／雙向／電源），線路分電源與訊號，同一張圖可切換「功能檢視」與「電源檢視」，接點與連接器腳位對齊格線，元件庫有連接器、MOSFET、電池等電路符號，整理配線時不改變電氣連接。

## Operating Context

- 在公司電腦或內網用瀏覽器直接開啟 `index.html`；不依賴伺服器，也不上傳資料。
- 專案存成 JSON 檔，之後再用「開啟」載入。編輯中自動暫存在瀏覽器（IndexedDB，保留 5 個時間點，不寫入任何檔案）；Chrome／Edge 以 http(s) 開啟時，「儲存」可原地覆寫第一次選定的檔案（`file://` 開啟時一律下載新檔）。
- 一個專案可有多張設計：架構圖（功能／電源檢視）、專案時程、上電時序、流程圖、魚骨圖（8D 根因分析）。
- 匯出 SVG／PNG 給規格書、簡報與客戶報告，匯出品質是成果的一部分；架構圖另可匯出可編輯的 PowerPoint，流程圖可匯出 Mermaid。
- 內建小工具不必建立專案就能用：RSI BOM Converter、EDID Generator、Hex/Bin Editor & Compare、Pattern Generator、Gamma Tuner，以及 Tool Box（PCB 線寬、電阻分壓、延遲／緩啟動、單位換算）。

## Capabilities and Constraints

- **必須離線、單一 HTML 檔。** 發佈檔 `index.html` 內含中英兩份 App 與嵌入字型；不可加入需要網路的相依。
- **中英雙語。** 繁體中文為主，英文版必須同步；兩份原始碼（`legacy/app.zh-Hant.html`、`legacy/app.en.html`）結構一致，由 `npm run check:locales` 把關。
- **只支援桌機。** 不需要手機／平板版面；最小支援寬度 1024 px（使用者決定 2026-12-02）；760–1023 px 時屬性面板改成可收合的抽屜（OPT6，V2.24.0），更窄時狀態列提示，480 px 以上仍可儲存、開啟、匯出（AU8）。
- 程式以 V2.10.1 為主體修正（`docs/v2-fix-plan.md`）；React 殼層沒有原始碼，改殼層行為只能用 `legacy/patches/` 的補丁。
- 術語：方塊、接腳／接點、線路（電源／訊號／匯流排）、區域框、元件庫、連接器、格線與對齊、整理預覽、重新配線。

## Brand Commitments

- 名稱 ArchFlow；現有標誌圖示與標語「讓架構清晰，讓協作有序。」。
- 版本號顯示在品牌旁（`AF_VERSION`），依 `docs/v2-fix-plan.md` 第 10 節管理。

## Evidence on Hand

- 內建範本：入門方塊圖、入門電源樹、車用顯示器架構等（起始畫面「範本」）。
- 畫面截圖：`docs/v2-screens/`。
- 元件庫說明：`docs/parts-library.md`。
- 沒有使用者見證、客戶名單或效益數據；之後的工作不得自行編造。

## Product Principles

1. **圖就是工程資料。** 任何操作（旋轉、整理、換格距、匯出）都不得改變接腳與電氣連接。
2. **用工程師的語言。** 介面與元件以硬體術語命名，預設值貼近實際電路。
3. **匯出可直接交付。** 畫布上看到的就是匯出的，放進文件不需再修。
4. **離線與資料留在本機是底線。** 不為方便而犧牲這一點。
5. **中英一致。** 任何改動兩種語言同時成立。

## Accessibility & Inclusion

現行目標是 WCAG AA 文字對比（4.5:1，V2.13.0 U9 起）。其他特定需求尚未確認。
