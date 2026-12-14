/**
 * @patch PQ15
 * @title 上電時序：列色票的選色框可用 Esc 或點外面關閉並把焦點還給色票；選項以顏色名稱命名；色票有 aria-expanded／aria-haspopup
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ15 (power-sequence audit 2026-12-14): a row's colour popover (M5) closed only when the mouse left it or the swatch
 * was pressed again: Esc and a click elsewhere left it open; a colour picked with the keyboard dropped the focus to
 * the body; the options were named by their codes (「#2B5C8A」) and the swatch had no aria-expanded. The component is
 * replaced in the source (it is one small function): Esc (captured, so the editor does not also clear the selection)
 * and a pointerdown outside close it and give the focus back to the swatch (Esc, a pick) or leave it where the click
 * put it; opening moves the focus to the current colour; options and the swatch say the colour's name; the swatch has
 * aria-haspopup and aria-expanded. Leaving the popover with the mouse still closes it, giving the focus back to the
 * swatch when it was inside. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ15 colour popover',
    U('function M5({color:t,onPick:a}){let[r,e]=(0,Ea.useState)(!1);return(0,T.jsxs)("span",{className:"swatch-wrap",children:[(0,T.jsx)("button",{type:"button",className:"swatch",style:{background:t},"aria-label":c("顏色","Colour"),onClick:()=>e(i=>!i)}),r?(0,T.jsx)("span",{className:"swatch-pop",onMouseLeave:()=>e(!1),children:Wi.map(i=>(0,T.jsx)("button",{type:"button",className:"swatch",style:{background:i},"aria-label":i,"aria-pressed":i===t,onClick:()=>{a(i),e(!1)}},i))}):null]})}'),
    U('function M5({color:t,onPick:a}){let[r,e]=(0,Ea.useState)(!1),af2B=(0,Ea.useRef)(null),af2P=(0,Ea.useRef)(null);const af2N=i=>({"#2B5C8A":c("藍","Blue"),"#2E6E62":c("綠","Green"),"#9A6A26":c("琥珀","Amber"),"#5B5394":c("紫","Purple"),"#A33A32":c("紅","Red"),"#2A6F8C":c("青","Teal"),"#5B6876":c("灰","Grey"),"#1C2733":c("墨黑","Ink")})[String(i).toUpperCase()]||i,af2C=f=>{e(!1),f&&requestAnimationFrame(()=>af2B.current?.focus())};(0,Ea.useEffect)(()=>{if(!r)return;const h=x=>{x.key==="Escape"&&(x.preventDefault(),x.stopPropagation(),af2C(!0))},o=x=>{af2B.current?.parentNode?.contains(x.target)||af2C(!1)};document.addEventListener("keydown",h,!0),document.addEventListener("pointerdown",o,!0),requestAnimationFrame(()=>(af2P.current?.querySelector("[aria-pressed=true]")||af2P.current?.querySelector("button"))?.focus());return()=>{document.removeEventListener("keydown",h,!0),document.removeEventListener("pointerdown",o,!0)}},[r]);return(0,T.jsxs)("span",{className:"swatch-wrap",children:[(0,T.jsx)("button",{ref:af2B,type:"button",className:"swatch",style:{background:t},"aria-label":c(`顏色：${af2N(t)}`,`Colour: ${af2N(t)}`),"aria-haspopup":"true","aria-expanded":r,onClick:()=>e(i=>!i)}),r?(0,T.jsx)("span",{ref:af2P,className:"swatch-pop",role:"group","aria-label":c("選擇顏色","Choose a colour"),onMouseLeave:()=>af2C(!!af2P.current?.contains(document.activeElement)),children:Wi.map(i=>(0,T.jsx)("button",{type:"button",className:"swatch",style:{background:i},"aria-label":af2N(i),title:af2N(i),"aria-pressed":i===t,onClick:()=>{a(i),af2C(!0)}},i))}):null]})}'));
}
