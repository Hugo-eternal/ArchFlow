/**
 * @patch FC3
 * @title 流程圖文字換行時，數值與單位（含 ≥、≤ 等符號）留在同一行，例如「≥ 10 ms」「3.3 V」
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FC3: the flowchart wraps a label by tokens (one CJK character, one run of other characters, or spaces), so
 * 「等待 VDD 穩定 ≥ 10 ms」 broke into 「… ≥ 10 / ms」. A number with an optional comparison sign before it and an optional
 * unit after it is now one token. The number must stand alone (not inside a name such as 0V8_CORE or I2C), and the
 * unit must end there. The same wrapping is used for the canvas and the PNG / SVG export.
 * FQ15 (flowchart audit 2026-12-14): an opening bracket before the number ate it into one run of other characters,
 * so the English example read 「Turn on panel VDD (3.3 | V)」 and 「Wait 2 frames (~35 | ms)」; a minus sign (−40 °C) and the
 * units nF, µF, uF, pF, dB, bps, kbps, Mbps and 小時 broke too. The token now takes an opening bracket ( [ （ 「 and a minus
 * (- or −) before the number, and knows those units. */
frameSrcFix('af2-flow-frame', 'FC3 number and unit', 'let o=i.match(/',
  'let o=i.match(/[(\\[（「]?(?:[≥≤<>=~≈±−-]\\s?)?(?<![A-Za-z0-9_.])\\d[\\d.,]*(?:\\s?(?:ms|µs|us|ns|s|mV|kV|V|µA|mA|A|mW|W|kHz|MHz|GHz|Hz|kΩ|MΩ|Ω|nF|µF|uF|pF|dB|kbps|Mbps|bps|°C|%|mm|mil|ppm|fps|bit|bytes|KB|MB|次|幀|秒|分鐘|小時|個))?(?![A-Za-z0-9_])|');
window.afFlowUnits = { re: /[(\[（「]?(?:[≥≤<>=~≈±−-]\s?)?(?<![A-Za-z0-9_.])\d[\d.,]*(?:\s?(?:ms|µs|us|ns|s|mV|kV|V|µA|mA|A|mW|W|kHz|MHz|GHz|Hz|kΩ|MΩ|Ω|nF|µF|uF|pF|dB|kbps|Mbps|bps|°C|%|mm|mil|ppm|fps|bit|bytes|KB|MB|次|幀|秒|分鐘|小時|個))?(?![A-Za-z0-9_])/ };
