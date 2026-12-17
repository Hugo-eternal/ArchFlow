# Synthetic pad table for the FPC Pinout Planner tests (FP1): two made-up ICs, one input row (ILB, y = -585.5)
# and one output row (OLB, y = +585.5). Not real vendor data. Run: python3 make-pads.py  ->  pads.xlsx
from openpyxl import Workbook
ilb = ['DUMMY', 'VSS', 'VSS', 'VSS', 'AVDD', 'AVDD', 'VDDI', 'VDDI', 'RESX', 'TE', 'SDA', 'SCL', 'CSX',
       'D0P', 'D0N', 'CLKP', 'CLKN', 'D1P', 'D1N', 'VGH', 'VGL', 'VCOM', 'AVEE', 'AVEE', 'VSS', 'VSS', 'DUMMY']
ic2 = {'VSS': 'VSSD', 'AVDD': 'VSP', 'AVEE': 'VSN', 'TE': 'TE1', 'CSX': 'CS', 'DUMMY': 'DUMMY'}
olb = ['DUMMY'] + [f'S{i}' for i in range(1, 25)] + ['DUMMY']
rows = [['IC_1', 'Pad No.', 'Spec Name', 'CX', 'CY', 'X-size', 'Y-size', 'IC_2', 'Pad No.', 'Spec Name', 'CX', 'CY', 'X-size', 'Y-size']]
n = 0
for i, nm in enumerate(ilb):
    n += 1; x = round(-39 * (len(ilb) - 1) / 2 + 39 * i, 1)
    rows.append(['', n, nm, x, -585.5, 20, 135, '', n, ic2.get(nm, nm), x, -585.5, 20, 135])
for i, nm in enumerate(olb):
    n += 1; x = round(-18 * (len(olb) - 1) / 2 + 18 * i, 1)
    rows.append(['', n, nm, x, 585.5, 12, 100, '', n, nm, x, 585.5, 12, 100])
wb = Workbook(); ws = wb.active; ws.title = 'PAD'
for r in rows: ws.append(r)
wb.save('pads.xlsx')
