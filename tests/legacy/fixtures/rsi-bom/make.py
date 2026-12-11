#!/usr/bin/env python3
"""Synthetic BOM files for the RSI BOM Converter tests (v2-fix RB0).

The user has no real BOM on hand, so these files are made up to cover what the
converter does: all eight default part-number prefixes, a prefix with no rule,
rows without a part number, rows without a quantity, a header row that is not
the first row, column-name variants (aliases), several worksheets, formula cells
(one with and one without a cached result), a workbook that already has an
RSI_BOM sheet, and a hand-made reference sheet (Sheet2) the tool checks against.
The same BOMs also come as an HTML table and as Excel 2003 XML saved with .xls,
which some systems export and the tool reads too.
checks.xlsx (v2-fix RBB) holds what the BOM checks look for: a quantity that does not
match its reference designators, a part number with two different specifications,
units written several ways and without a unit, columns the rules need but the BOM
lacks, and an empty maker.
checks-old.xls (v2-fix RBC) is an earlier version of checks.xlsx for the version compare: a part removed and
one added, quantities changed (one through its reference designators), a specification changed and
reference designators moved with the same quantity; an .xls with title rows and Location for Part Reference.

Run from the repository root (needs openpyxl and xlwt):
    python3 tests/legacy/fixtures/rsi-bom/make.py [file ...]
With file names, only those files are written (the others would change in their zip timestamps only).
The .xlsx/.xls files are committed; rerun only to change them, then refresh the
golden outputs (see tests/legacy/e2e/rsi-bom.spec.js).
"""
import os
import openpyxl
import xlwt

HERE = os.path.dirname(os.path.abspath(__file__))

STD_HEADER = ['ItemNumber', 'Quantity', 'Part_Number', 'Part Reference', 'Part_Type', 'Value', 'Maker',
              'Maker_Part_Number', 'Temperature_Characteristics', 'Package', 'Rate_Voltage',
              'Inductor_Value_Unit_Uh', 'Tolerance', 'Power_Raing_Unit_W', 'Maximum_Rate_Current']

# One dict per BOM line; keys are the standard field names. Numbers stay numbers
# (Excel stores them that way) so "1.0"-style values exercise the normaliser.
ROWS = [
    dict(Quantity=1, Part_Number='02.ASIC0001.001', **{'Part Reference': 'U1'}, Part_Type='Timing Controller',
         Value='', Maker='Acme Semi', Maker_Part_Number='AS1234-QFN', Package='QFN-48'),
    dict(Quantity=2, Part_Number='18.IND00100.0A1', **{'Part Reference': 'L1,L2'}, Part_Type='Inductor',
         Value='10uH', Maker='Coilcraft', Maker_Part_Number='XAL4030-103', Tolerance='20%',
         Maximum_Rate_Current='2.1A', Inductor_Value_Unit_Uh=10),
    dict(Quantity=1, Part_Number='20.CON00040.000', **{'Part Reference': 'CN1'}, Part_Type='FPC Connector',
         Maker='Hirose', Maker_Part_Number='FH12-40S-0.5SH', Package='SMD'),
    dict(Quantity=12, Part_Number='28.10404.0K1', **{'Part Reference': 'C1-C12'}, Part_Type='Capacitor',
         Value='0.1uF', Maker='Murata', Maker_Part_Number='GRM155R71C104KA88D', Temperature_Characteristics='X7R',
         Package='0402', Rate_Voltage='16V'),
    dict(Quantity=4.0, Part_Number='28.22606.0M1', **{'Part Reference': 'C20-C23'}, Part_Type='Capacitor',
         Value='22uF', Maker='Samsung', Maker_Part_Number='CL21A226MAQNNNE', Temperature_Characteristics='X5R',
         Package='0805', Rate_Voltage=25.0),
    dict(Quantity=8, Part_Number='33.10002.0F1', **{'Part Reference': 'R1-R8'}, Part_Type='Resistor',
         Value='10K', Maker='Yageo', Maker_Part_Number='RC0402FR-0710KL', Package='0402', Tolerance='1%',
         Power_Raing_Unit_W='1/16'),
    dict(Quantity=2, Part_Number='33.47R02.0J1', **{'Part Reference': 'R30,R31'}, Part_Type='Resistor',
         Value='47', Maker='Yageo', Maker_Part_Number='RC0603JR-0747RL', Package='0603', Tolerance='5%',
         Power_Raing_Unit_W='0.1W'),
    dict(Quantity=1, Part_Number='34.49R92.0B1', **{'Part Reference': 'R40'}, Part_Type='Resistor',
         Value='49.9', Maker='Susumu', Maker_Part_Number='RG1608P-49R9-B-T5', Package='0603', Tolerance='0.1%',
         Power_Raing_Unit_W=0.1),
    dict(Quantity=3, Part_Number='38.BEAD0600.001', **{'Part Reference': 'FB1-FB3'}, Part_Type='Bead',
         Value='600R@100MHz', Maker='TDK', Maker_Part_Number='MPZ1608S601A', Package='0603', Rate_Voltage=''),
    dict(Quantity=2, Part_Number='40.DIO00001.001', **{'Part Reference': 'D1,D2'}, Part_Type='Schottky Diode',
         Value='BAT54', Maker='Nexperia', Maker_Part_Number='BAT54,215', Package='SOT-23', Rate_Voltage='30V'),
    dict(Quantity=1, Part_Number='40.DIO00002.001', **{'Part Reference': 'D5'}, Part_Type='',
         Value='ESD', Maker='Semtech', Maker_Part_Number='RCLAMP0524P', Package='SLP2510'),
    # lower-case prefix still matches its rule
    dict(Quantity=1, Part_Number='ab.lower.case', **{'Part Reference': 'X9'}, Part_Type='Other', Value='?'),
    dict(Quantity=5, Part_Number='28c0402.lower', **{'Part Reference': 'C30-C34'}, Part_Type='Capacitor',
         Value='1.0', Package='0402', Rate_Voltage='50V'),
    # no rule for 99 → fallback rule "Other"
    dict(Quantity=1, Part_Number='99.MISC0001.000', **{'Part Reference': 'H1'}, Part_Type='Heatsink',
         Value='Al 10x10', Maker='Generic', Maker_Part_Number='HS-1010', Package='TH'),
    # no part number → noPart rule
    dict(Quantity=1, Part_Number='', **{'Part Reference': 'TP1'}, Part_Type='Test Point', Value='TP',
         Maker='', Maker_Part_Number='TP-1.0', Package='PAD'),
    dict(Quantity=2, Part_Number='', **{'Part Reference': 'MH1,MH2'}, Part_Type='', Value='M3',
         Maker_Part_Number='', Package='HOLE'),
    # no quantity → skipped (reported as missing)
    dict(Quantity='', Part_Number='33.00000.000', **{'Part Reference': 'R99'}, Part_Type='Resistor',
         Value='0', Package='0402'),
]

# RBB: BOM checks. No Tolerance / Maximum_Rate_Current column (rules 18 and 33 use them).
CHECK_HEADER = ['ItemNumber', 'Quantity', 'Part_Number', 'Part Reference', 'Part_Type', 'Value', 'Maker',
                'Maker_Part_Number', 'Temperature_Characteristics', 'Package', 'Rate_Voltage', 'Power_Raing_Unit_W']
CHECK_ROWS = [
    [1, 4, '28.10404.0K1', 'C1-C4', 'Capacitor', '0.1uF', 'Murata', 'GRM155R71C104KA88D', 'X7R', '0402', '16V', ''],
    # 3 parts but C5-C8 is four; the same part number written another way (UF, "16 V")
    [2, 3, '28.10404.0K1', 'C5-C8', 'Capacitor', '0.1UF', 'Murata', 'GRM155R71C104KA88D', 'X7R', '0402', '16 V', ''],
    # µF, and a voltage without its unit
    [3, 2, '28.22606.0M1', 'C20, C21', 'Capacitor', '22µF', 'Samsung', 'CL21A226MAQNNNE', 'X5R', '0805', '25', ''],
    # the same part twice with the same specification: not a conflict
    [4, 2, '33.10002.0F1', 'R1 R2', 'Resistor', '10K', 'Yageo', 'RC0402FR-0710KL', '', '0402', '', '1/16'],
    [5, 1, '33.10002.0F1', 'R3', 'Resistor', '10K', 'Yageo', 'RC0402FR-0710KL', '', '0402', '', '1/16'],
    # no maker
    [6, 1, '40.DIO00001.001', 'D1', 'Schottky Diode', 'BAT54', '', 'BAT54,215', '', 'SOT-23', '30V', ''],
    # a range written with ~
    [7, 2, '18.IND00100.0A1', 'L1~L2', 'Inductor', '10uH', 'Coilcraft', 'XAL4030-103', '', '', '', ''],
    # no part number: not checked
    [8, 1, '', 'TP1, TP2', 'Test Point', 'TP', '', '', '', 'PAD', '', ''],
]

OLD_HEADER = ['ItemNumber', 'Quantity', 'Part_Number', 'Location', 'Part_Type', 'Value', 'Maker',
              'Maker_Part_Number', 'Temperature_Characteristics', 'Package', 'Rate_Voltage', 'Power_Raing_Unit_W']
OLD_ROWS = [
    # the same quantity, other places: C1-C3, C9 → C1-C4
    [1, 4, '28.10404.0K1', 'C1-C3, C9', 'Capacitor', '0.1uF', 'Murata', 'GRM155R71C104KA88D', 'X7R', '0402', '16V', ''],
    [2, 3, '28.10404.0K1', 'C5-C8', 'Capacitor', '0.1UF', 'Murata', 'GRM155R71C104KA88D', 'X7R', '0402', '16 V', ''],
    # one more in the new version
    [3, 1, '28.22606.0M1', 'C20', 'Capacitor', '22µF', 'Samsung', 'CL21A226MAQNNNE', 'X5R', '0805', '25', ''],
    # R4 left out in the new version
    [4, 3, '33.10002.0F1', 'R1 R2 R4', 'Resistor', '10K', 'Yageo', 'RC0402FR-0710KL', '', '0402', '', '1/16'],
    [5, 1, '33.10002.0F1', 'R3', 'Resistor', '10K', 'Yageo', 'RC0402FR-0710KL', '', '0402', '', '1/16'],
    # another part under the same part number
    [6, 1, '40.DIO00001.001', 'D1', 'Schottky Diode', 'BAT54C', '', 'BAT54,215', '', 'SOT-23', '30V', ''],
    # removed in the new version (and 18.IND00100.0A1 added)
    [7, 2, '28.47206.0K1', 'C30, C31', 'Capacitor', '47nF', 'Murata', 'GRM155R71H473KA01D', 'X7R', '0402', '50V', ''],
    [8, 1, '', 'TP1, TP2', 'Test Point', 'TP', '', '', '', 'PAD', '', ''],
]


def table(header, keymap=None):
    """Rows as lists in the order of `header`; keymap maps a header cell to a standard field."""
    keymap = keymap or {}
    out = []
    for i, r in enumerate(ROWS, 1):
        line = []
        for h in header:
            f = keymap.get(h, h)
            line.append(i if f == 'ItemNumber' else r.get(f, ''))
        out.append(line)
    return out


TITLE = [['Project BOM (synthetic test data)'], ['Board: TEST-01'], ['Rev: A'], [], []]  # header lands on row 6

# Column-name variants: header on row 3, aliases instead of the standard names, a different order.
VAR_HEADER = ['Item', 'Designator', 'Qty', 'P/N', 'Type', 'Val', 'Manufacturer', 'MPN', 'Dielectric', 'Footprint',
              'Voltage', 'Inductance', 'Tol', 'Power Rating', 'Rated Current']
VAR_MAP = {'Item': 'ItemNumber', 'Designator': 'Part Reference', 'Qty': 'Quantity', 'P/N': 'Part_Number',
           'Type': 'Part_Type', 'Val': 'Value', 'Manufacturer': 'Maker', 'MPN': 'Maker_Part_Number',
           'Dielectric': 'Temperature_Characteristics', 'Footprint': 'Package', 'Voltage': 'Rate_Voltage',
           'Inductance': 'Inductor_Value_Unit_Uh', 'Tol': 'Tolerance', 'Power Rating': 'Power_Raing_Unit_W',
           'Rated Current': 'Maximum_Rate_Current'}
VAR_TITLE = [['零件表'], []]

# An RSI_BOM from an earlier conversion (replaced on download) ...
OLD_RSI = [[], [], [], [], [], [], [],
           ['', '', 'Function', 'Component_Type', 'Specifications', 'vendor', 'part_number', '# of parts'],
           ['', '', '', 'Capacitor', 'old spec', 'Murata', '28.10404.0K1', 10]]
# ... and a hand-made reference sheet the converter checks against: Sheet2/工作表2, spec in column F,
# part number in column G. One row matches, one differs, one part number is not in the BOM.
REF = [['', '', '', '', '', 'Specifications', 'part_number'],
       ['', '', '', '', '', '0.1uF/X7R/0402/16V/GRM155R71C104KA88D', '28.10404.0K1'],
       ['', '', '', '', '', '10K/0402/1%/1/16W', '33.10002.0F1'],
       ['', '', '', '', '', 'no such part', '77.00000.000']]


def write_xlsx(path, sheets):
    wb = openpyxl.Workbook()
    wb.remove(wb.active)
    for name, rows in sheets:
        ws = wb.create_sheet(name)
        for row in rows:
            ws.append(row)
        if name == '工作表1':
            # formula cells: Value of the 0.1uF row (with a cached value, as Excel saves it; see cache_formula)
            # and of the 10K row (no cached value, as files written by other programs have)
            col = VAR_HEADER.index('Val') + 1
            ws.cell(row=len(VAR_TITLE) + 1 + 4, column=col).value = '=CONCATENATE("0.1","uF")'
            ws.cell(row=len(VAR_TITLE) + 1 + 6, column=col).value = '="10"&"K"'
    wb.properties.created = wb.properties.modified = __import__('datetime').datetime(2026, 1, 1)
    wb.save(path)
    cache_formula(path, 'CONCATENATE(&quot;0.1&quot;,&quot;uF&quot;)', '0.1uF')


def cache_formula(path, formula, value):
    """openpyxl saves formulas without a result; give one formula its cached value like Excel does."""
    import zipfile
    with zipfile.ZipFile(path) as z:
        items = [(i, z.read(i.filename)) for i in z.infolist()]
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        for info, data in items:
            if info.filename.startswith('xl/worksheets/'):
                text = data.decode('utf-8')
                for q in (formula, formula.replace('&quot;', '"')):
                    text = text.replace(f'><f>{q}</f><v></v>', f' t="str"><f>{q}</f><v>{value}</v>')
                data = text.encode('utf-8')
            z.writestr(info, data)


def write_xls(path, sheets):
    wb = xlwt.Workbook(encoding='utf-8')
    for name, rows in sheets:
        ws = wb.add_sheet(name)
        for r, row in enumerate(rows):
            for c, v in enumerate(row):
                if v != '':
                    ws.write(r, c, v)
    wb.save(path)


def esc(v):
    return str(v).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def write_html(path, sheets):
    """An "Excel" file that is an HTML table (what some systems export as .xls)."""
    out = ['<html><head><meta charset="utf-8"></head><body>']
    for _, rows in sheets:
        out.append('<table>')
        for row in rows:
            out.append('<tr>' + ''.join(f'<td>{esc(v)}</td>' for v in row) + '</tr>')
        out.append('</table>')
    out.append('</body></html>')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(out))


def write_xml2003(path, sheets):
    """Excel 2003 XML Spreadsheet saved as .xls."""
    out = ['<?xml version="1.0" encoding="UTF-8"?>', '<?mso-application progid="Excel.Sheet"?>',
           '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">']
    for name, rows in sheets:
        out.append(f'<Worksheet ss:Name="{esc(name)}"><Table>')
        for row in rows:
            cells = []
            for c, v in enumerate(row, 1):
                if v == '':
                    continue
                kind = 'Number' if isinstance(v, (int, float)) else 'String'
                cells.append(f'<Cell ss:Index="{c}"><Data ss:Type="{kind}">{esc(v)}</Data></Cell>')
            out.append('<Row>' + ''.join(cells) + '</Row>')
        out.append('</Table></Worksheet>')
    out.append('</Workbook>')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(out))


def main(only=None):
    basic = [('Sheet1', TITLE + [STD_HEADER] + table(STD_HEADER))]
    variants = [('Notes', [['This sheet is not the BOM'], ['Qty', 'note']]),
                ('工作表1', VAR_TITLE + [VAR_HEADER] + table(VAR_HEADER, VAR_MAP)),
                ('RSI_BOM', OLD_RSI),
                ('Sheet2', REF)]
    checks = [('Sheet1', [CHECK_HEADER] + CHECK_ROWS)]
    checks_old = [('BOM', [['BOM rev A'], []] + [OLD_HEADER] + OLD_ROWS)]
    for name, write, sheets in [('basic.xlsx', write_xlsx, basic), ('basic.xls', write_xls, basic),
                                ('variants.xlsx', write_xlsx, variants), ('variants.xls', write_xls, variants),
                                ('html-table.xls', write_html, basic), ('xml2003.xls', write_xml2003, variants),
                                ('checks.xlsx', write_xlsx, checks), ('checks-old.xls', write_xls, checks_old)]:
        if not only or name in only:
            write(os.path.join(HERE, name), sheets)


if __name__ == '__main__':
    import sys
    main(sys.argv[1:])
