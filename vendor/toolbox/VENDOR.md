# vendor/toolbox

**Do not edit.** The original pages the Tool Box apps were ported from (TB12, TB13 given by the user on 2026-12-17; TDDI V1.4 and PCB Trace Width Review V5 on 2026-12-18). They are kept only as a reference and as the source of the golden test data.

| File | Original | Ported to | Golden data |
|---|---|---|---|
| `lcd-bandwidth-v1.2.html` | LCD Interface Bandwidth Calculator V1.2 | `legacy/tools/lcd-bandwidth.html` (TB12) | `tests/legacy/fixtures/lcd-bandwidth/` |
| `pcb-trace-review-v5.html` | PCB Trace Width Review V5 (its page title says V4) | `legacy/tools/pcb-trace-width.html`, 多線審查 tab (TB15) | `tests/legacy/fixtures/pcb-trace-review/` |
| `tddi-touch-v1.4.html` | TDDI Touch Design Evaluator V1.4 (RX limit; replaces V1.2, which is in git history) | `legacy/tools/tddi-touch.html` (TB13, TB14) | `tests/legacy/fixtures/tddi-touch/` |

The ported pages keep the formulas unchanged (fixes are listed in the ported page and its test). Each `make.mjs` in the fixture folders opens an original page here, runs the cases and writes the expected results (`golden.json`). The E2E tests compare the ported pages with them.
