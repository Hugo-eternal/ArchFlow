/**
 * @patch U6
 * @title 浮動選取列的方塊配色點看得出差別：以外框色為主的粗環、對深色列有清楚外圈、點擊範圍放大到 26 px
 * @layer shell
 * @anchor selected .af2-sb-swatches
 * @anchor selected .af2-sb-sw
 */
// The block presets are near-white fills told apart by their border colour, which the shell drew as a 3 px ring
// on an 18 px dot: five of six looked the same and 深墨 vanished on the dark bar. CSS only: block swatches get a
// 6 px ring (the preset's hue), every swatch a stronger light outline and a 26 px hit area. React is not touched.
{const css=document.createElement('style');css.textContent='.af2-sb-swatches:is([aria-label="方塊配色"],[aria-label="Block style"]) .af2-sb-sw{border-width:6px!important}.af2-sb-sw{position:relative;box-shadow:0 0 0 1.5px rgba(255,255,255,.6)!important}.af2-sb-sw[aria-pressed=true]{box-shadow:0 0 0 2px var(--af-ink),0 0 0 3.5px #fff!important}.af2-sb-sw::after{content:"";position:absolute;inset:-5px;border-radius:50%}.af2-sb-swatches{gap:6px!important}';document.head.append(css)}
