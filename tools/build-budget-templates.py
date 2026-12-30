"""Builds the two budget templates offered on the "50% + 1 leu" page.

    pip install xlsxwriter
    python tools/build-budget-templates.py

Writes site/50-plus-1-leu/buget-50-plus-1-leu.xlsx, then prints tools/budget-sheet.html to a PDF
next to it with Chrome. Pass the path to Chrome as the first argument if it isn't found.
"""

import functools
import http.server
import shutil
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

import xlsxwriter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "50-plus-1-leu"
MONTHS = ["ian", "feb", "mar", "apr", "mai", "iun", "iul", "aug", "sep", "oct", "nov", "dec"]

# Label and example amount. Only the salary is a real figure: the INS average the page also uses.
INCOME = [("Salariu net", 5688), ("Alte venituri", 0)]
SPENDING = [
    ("Chirie sau rată", 1500), ("Întreținere și facturi", 450), ("Mâncare", 1300), ("Transport", 300),
    ("Sănătate", 100), ("Cumpărături", 250), ("Distracție", 250), ("Vacanțe", 200), ("Altele", 150),
    ("", None), ("", None), ("", None),
]

INK, SOFT, RED, YELLOW, LINE = "#1D232B", "#4A5563", "#C4201A", "#FFF6CC", "#AEBCCB"
LEI, PCT, TIMES = '#,##0;-#,##0;"-"', "0%", "0.0"


def build_xlsx(path):
    book = xlsxwriter.Workbook(str(path))
    book.set_properties({"title": "Buget 50% + 1 leu", "author": "abcfinanciar.ro", "company": ""})

    def style(**extra):
        return book.add_format({"font_name": "Arial", "font_size": 11, "font_color": INK, "valign": "vcenter", **extra})

    title = style(bold=True, font_size=18)
    soft = style(font_color=SOFT, text_wrap=True, valign="top")
    head = style(bold=True, font_color=RED, bottom=2, bottom_color=INK)
    head_right = style(bold=True, font_color=RED, bottom=2, bottom_color=INK, align="right")
    label = style()
    entry = style(num_format=LEI, bg_color=YELLOW, border=1, border_color=LINE, font_color="#0000FF")
    entry_label = style(bg_color=YELLOW, border=1, border_color=LINE, font_color="#0000FF")

    def result(fmt=LEI, **extra):
        return style(num_format=fmt, align="right", **extra)

    total_label, total = style(bold=True, top=1), result(bold=True, top=1)
    amount_rule = {
        "validate": "decimal", "criteria": ">=", "value": 0, "error_title": "Doar numere",
        "error_message": "Scrie suma ca număr, fără „lei”.",
    }

    # The plan for one month
    plan = book.add_worksheet("Plan")
    plan.hide_gridlines(2)
    plan.set_column("A:A", 42, label)
    plan.set_column("B:C", 16, label)
    plan.write("A1", "50% + 1 leu: planul pe o lună", title)
    plan.set_row(0, 30)
    plan.merge_range("A2:C2", "Completează celulele galbene. Restul se calculează singur. "
                     "Poți schimba și numele cheltuielilor.", soft)
    plan.set_row(1, 32)

    def header(row, text):
        plan.write(f"A{row}", text, head)
        plan.write(f"B{row}", "planul tău", head_right)
        plan.write(f"C{row}", "exemplu", head_right)

    def both(row, text, formula, values, text_fmt, cell_fmt):
        """The same formula under your plan and under the example, with its value stored for previewers."""
        plan.write(f"A{row}", text, text_fmt)
        for col, value in zip("BC", values):
            plan.write_formula(f"{col}{row}", formula.replace("#", col), cell_fmt, value)

    example = result(font_color=SOFT)
    header(4, "Ce intră")
    for row, (text, value) in enumerate(INCOME, 5):
        plan.write(f"A{row}", text, label)
        plan.write_blank(f"B{row}", None, entry)
        plan.write_number(f"C{row}", value, example)
    earned = sum(v for _, v in INCOME)
    both(7, "Total care intră", "=SUM(#5:#6)", (0, earned), total_label, total)

    header(9, "Ce iese")
    for row, (text, value) in enumerate(SPENDING, 10):
        plan.write(f"A{row}", text, entry_label)
        plan.write_blank(f"B{row}", None, entry)
        if value is not None:
            plan.write_number(f"C{row}", value, example)
    spent = sum(v or 0 for _, v in SPENDING)
    both(22, "Total care iese", "=SUM(#10:#21)", (0, spent), total_label, total)
    plan.data_validation("B5:B6", amount_rule)
    plan.data_validation("B10:B21", amount_rule)

    saved, line = earned - spent, earned / 2 + 1
    header(24, "Ce rămâne")
    both(25, "Pui deoparte", "=#7-#22", (0, saved), label, result(bold=True))
    both(26, "Cât din ce intră", '=IF(#7>0,#25/#7,"")', ("", saved / earned), label, result(PCT))
    both(27, "Pragul: 50% + 1 leu", '=IF(#7>0,#7/2+1,"")', ("", line), label, result())
    both(28, "Mai ai până la prag", '=IF(#7>0,MAX(0,#27-#25),"")', ("", max(0, line - saved)), label, result())
    both(29, "Luni de trai cumpărate cu o lună de muncă", '=IF(#22>0,MAX(0,#25/#22),"")', ("", saved / spent),
         label, result(TIMES))
    both(30, "Unde ești", '=IF(#7>0,IF(#25<0,"pe minus",IF(#25>=#27,"peste prag","sub prag")),"")',
         ("", "sub prag"), label, result(bold=True, font_color=RED))
    plan.merge_range("A32:C32", "Exemplul: 5.688 lei e salariul mediu net din august 2026 (INS). "
                     "Celelalte cifre sunt inventate.", soft)
    plan.set_row(31, 32)
    plan.merge_range("A33:C33", "Fără dobândă, investiții sau inflație. abcfinanciar.ro", soft)
    plan.set_portrait()
    plan.set_paper(9)
    plan.fit_to_pages(1, 1)
    plan.set_selection("B5")

    # What really happened, month by month
    year = book.add_worksheet("Anul")
    year.hide_gridlines(2)
    year.set_column("A:A", 30, label)
    year.set_column("B:M", 9, label)
    year.set_column("N:P", 11, label)
    year.write("A1", "Anul, lună de lună", title)
    year.set_row(0, 30)
    year.merge_range("A2:P2", "La sfârșit de lună, scrie în galben cât a fost. Numele cheltuielilor vin din foaia Plan.", soft)
    year.write("A4", "", head)
    for col, month in enumerate(MONTHS, 1):
        year.write(3, col, month, head_right)
    for col, text in zip("NOP", ("total", "pe lună", "plan")):
        year.write(f"{col}4", text, head_right)

    year.write("A5", "Total care intră", label)
    for row, (text, _) in enumerate(SPENDING, 6):
        year.write_formula(f"A{row}", f'=IF(Plan!A{row + 4}="","",Plan!A{row + 4})', label, text)
    for row in range(5, 18):
        for col in range(1, 13):
            year.write_blank(row - 1, col, None, entry)
        year.write_formula(f"N{row}", f"=SUM(B{row}:M{row})", result(), 0)
        year.write_formula(f"O{row}", f'=IF(COUNT($B$18:$M$18)>0,N{row}/COUNT($B$18:$M$18),"")', result(), "")
        year.write_formula(f"P{row}", f"=Plan!B{7 if row == 5 else row + 4}", result(font_color="#008000"), 0)
    year.data_validation("B5:M17", amount_rule)

    rows = [
        (18, "Total care iese", '=IF(COUNT(#5:#17)=0,"",SUM(#6:#17))', LEI,
         "=SUM(N6:N17)", '=IF(COUNT($B$18:$M$18)>0,N18/COUNT($B$18:$M$18),"")', "=Plan!B22"),
        (19, "Pui deoparte", '=IF(#18="","",#5-#18)', LEI, "=N5-N18", '=IF(O18="","",O5-O18)', "=Plan!B25"),
        (20, "Cât din ce intră", '=IF(#18="","",IF(#5>0,#19/#5,""))', PCT,
         '=IF(N5>0,N19/N5,"")', '=IF(N5>0,N19/N5,"")', "=Plan!B26"),
        (21, "Luni de trai cumpărate", '=IF(#18="","",IF(#18>0,MAX(0,#19/#18),""))', TIMES,
         '=IF(N18>0,MAX(0,N19/O18),"")', '=IF(N18>0,MAX(0,N19/N18),"")', "=Plan!B29"),
        (22, "Peste 50% + 1 leu?", '=IF(#18="","",IF(AND(#5>0,#19>=#5/2+1),"da","nu"))', LEI,
         '=IF(COUNT($B$18:$M$18)>0,COUNTIF(B22:M22,"da"),"")', None, None),
    ]
    for row, text, monthly, fmt, in_total, per_month, in_plan in rows:
        first = row == 18
        cell = total if first else result(fmt, bold=row in (19, 22))
        year.write(f"A{row}", text, total_label if first else label)
        for col in "BCDEFGHIJKLM":
            year.write_formula(f"{col}{row}", monthly.replace("#", col), cell, "")
        year.write_formula(f"N{row}", in_total, cell, 0 if row in (18, 19) else "")
        if per_month:
            year.write_formula(f"O{row}", per_month, cell, "")
        if in_plan:
            green = result(fmt, font_color="#008000", **({"top": 1, "bold": True} if first else {}))
            year.write_formula(f"P{row}", in_plan, green, 0 if row in (18, 19) else "")
    year.merge_range("A24:P24", "Ultimul rând, la total: în câte luni ai trecut de prag. "
                     "„Pe lună” e media lunilor completate.", soft)
    year.freeze_panes(4, 1)
    year.set_landscape()
    year.set_paper(9)
    year.fit_to_pages(1, 1)
    year.set_selection("B5")
    book.close()


def find_chrome():
    if len(sys.argv) > 1:
        return sys.argv[1]
    for name in ("google-chrome", "chromium", "chrome", "msedge"):
        if shutil.which(name):
            return shutil.which(name)
    for path in (
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
        "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ):
        if Path(path).exists():
            return path
    raise SystemExit("Chrome not found: pass its path as the first argument.")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def build_pdf(path):
    """Served over http, because browsers block fonts loaded from file:// pages."""
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
            subprocess.run([
                find_chrome(), "--headless", "--disable-gpu", "--no-first-run", f"--user-data-dir={profile}",
                "--no-pdf-header-footer", "--virtual-time-budget=5000", f"--print-to-pdf={path}",
                f"http://127.0.0.1:{server.server_port}/tools/budget-sheet.html",
            ], check=True, timeout=50, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        server.shutdown()


if __name__ == "__main__":
    for name, build in (("buget-50-plus-1-leu.xlsx", build_xlsx), ("buget-50-plus-1-leu.pdf", build_pdf)):
        build(OUT / name)
        print(f"{name}: {(OUT / name).stat().st_size} bytes")
