# vendor/toolbox

**Do not edit.** The original pages the Tool Box apps TB12 and TB13 were ported from (given by the user on 2026-12-17). They are kept only as a reference and as the source of the golden test data.

| File | Original | Ported to | Golden data |
|---|---|---|---|
| `lcd-bandwidth-v1.2.html` | LCD Interface Bandwidth Calculator V1.2 | `legacy/tools/lcd-bandwidth.html` (TB12) | `tests/legacy/fixtures/lcd-bandwidth/` |
| `tddi-touch-v1.2.html` | TDDI Touch Design Evaluator V1.2 | `legacy/tools/tddi-touch.html` (TB13) | `tests/legacy/fixtures/tddi-touch/` |

The ported pages keep the formulas unchanged. Each `make.mjs` in the fixture folders opens an original page here, runs the cases and writes the expected results (`golden.json`). The E2E tests compare the ported pages with them.
