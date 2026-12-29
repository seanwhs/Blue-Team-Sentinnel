#!/usr/bin/env python3
"""
Blue Team Sentinel — book & guide builder (markdown → styled DOCX).
SPDX-License-Identifier: CC-BY-SA-4.0 (documents); builder itself MIT.

Usage:
  python3 scripts/build/build_books.py main    # books/src/main/*.md  → books/main-book.docx
  python3 scripts/build/build_books.py workbook
  python3 scripts/build/build_books.py trainer
  python3 scripts/build/build_books.py student

Fonts: DejaVu Sans (body/heads) + DejaVu Sans Mono (code) — FOSS everywhere.
Body is 12pt; running header/footer carry the "Draft Edition" label.
"""
import sys
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[2]
FIGDIR = ROOT / "books" / "src" / "main" / "figures"

INK = RGBColor(0x0B, 0x12, 0x20)
BLUE = RGBColor(0x1D, 0x4E, 0xD8)
ACCENT = RGBColor(0x08, 0x91, 0xA2)
AMBER = RGBColor(0x92, 0x6A, 0x0A)
RED = RGBColor(0xB4, 0x23, 0x18)
GREEN = RGBColor(0x04, 0x78, 0x56)
PURPLE = RGBColor(0x69, 0x41, 0xC8)
GRAY = RGBColor(0x54, 0x64, 0x82)

CALLOUT_STYLE = {
    "KEY": ("Key Concept", BLUE, "EDF3FF"),
    "PITFALL": ("Pitfall Trap", RED, "FDECEC"),
    "JARGON": ("Jargon Buster", ACCENT, "E6F7F9"),
    "TOOLBOX": ("Toolbox", GREEN, "E8F5EF"),
    "CARTOON": ("Cartoon Break", AMBER, "FFF7E0"),
}


def shade(cell, hex_color: str) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:fill"), hex_color)
    tcPr.append(shd)


def set_cell_margins(cell, pct: int = 120) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    mar = OxmlElement("w:tcMar")
    for side in ("top", "start", "bottom", "end"):
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(pct))
        node.set(qn("w:type"), "dxa")
        mar.append(node)
    tcPr.append(mar)


def add_runs(par, text: str, base_size: int = 12, mono_size: int = 10) -> None:
    """Inline markdown → runs: **bold**, `code`, *italic*."""
    import re

    pattern = re.compile(r"(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)")
    pos = 0
    for m in pattern.finditer(text):
        if m.start() > pos:
            par.add_run(text[pos:m.start()])
        tok = m.group(0)
        if tok.startswith("**"):
            r = par.add_run(tok[2:-2])
            r.bold = True
        elif tok.startswith("`"):
            r = par.add_run(tok[1:-1])
            r.font.name = "DejaVu Sans Mono"
            r.font.size = Pt(mono_size)
        else:
            r = par.add_run(tok[1:-1])
            r.italic = True
        pos = m.end()
    if pos < len(text):
        par.add_run(text[pos:])


class BookBuilder:
    def __init__(self, title: str, subtitle: str, out_path: Path):
        self.title = title
        self.subtitle = subtitle
        self.out_path = out_path
        doc = Document()
        self.doc = doc
        self._setup_styles()
        self._setup_page()
        self.figures_used = 0

    # ---------- setup ----------
    def _setup_styles(self) -> None:
        st = self.doc.styles
        normal = st["Normal"]
        normal.font.name = "DejaVu Sans"
        normal.font.size = Pt(12)
        normal.paragraph_format.space_after = Pt(8)
        normal.paragraph_format.line_spacing = 1.15
        rpr = normal.element.get_or_add_rPr()
        rfonts = rpr.get_or_add_rFonts()
        rfonts.set(qn("w:eastAsia"), "DejaVu Sans")

        for name, size, color, before, after in [
            ("Heading 1", 22, BLUE, 18, 10),
            ("Heading 2", 16, INK, 14, 8),
            ("Heading 3", 13, ACCENT, 10, 6),
            ("Heading 4", 12, GRAY, 8, 4),
        ]:
            h = st[name]
            h.font.name = "DejaVu Sans"
            h.font.size = Pt(size)
            h.font.color.rgb = color
            h.font.bold = True
            h.paragraph_format.space_before = Pt(before)
            h.paragraph_format.space_after = Pt(after)
            h.element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:eastAsia"), "DejaVu Sans")

        code = st.add_style("CodeBlock", 1)
        code.font.name = "DejaVu Sans Mono"
        code.font.size = Pt(9.5)
        code.paragraph_format.space_after = Pt(0)
        code.paragraph_format.line_spacing = 1.0

        caption = st.add_style("FigCaption", 1)
        caption.font.name = "DejaVu Sans"
        caption.font.size = Pt(9.5)
        caption.font.italic = True
        caption.font.color.rgb = GRAY
        caption.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER

    def _setup_page(self) -> None:
        sec = self.doc.sections[0]
        sec.page_width, sec.page_height = Inches(8.27), Inches(11.69)  # A4
        sec.left_margin = sec.right_margin = Inches(1.0)
        sec.top_margin, sec.bottom_margin = Inches(0.9), Inches(0.9)

        header = sec.header
        hp = header.paragraphs[0]
        hp.text = "Blue Team Sentinel — DRAFT EDITION"
        hp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        hp.style.font.size = Pt(9)
        for r in hp.runs:
            r.font.size = Pt(9)
            r.font.color.rgb = GRAY

        footer = sec.footer
        fp = footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = fp.add_run("Draft Edition · Page ")
        run.font.size = Pt(9)
        run.font.color.rgb = GRAY
        fld = OxmlElement("w:fldSimple")
        fld.set(qn("w:instr"), "PAGE")
        fp._p.append(fld)

    # ---------- building blocks ----------
    def cover(self, module_list: list[tuple[str, str]]) -> None:
        d = self.doc
        for _ in range(5):
            d.add_paragraph()
        p = d.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run("DRAFT EDITION")
        r.font.size = Pt(14)
        r.font.color.rgb = AMBER
        r.bold = True

        t = d.add_paragraph()
        t.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = t.add_run(self.title)
        r.font.size = Pt(34)
        r.font.bold = True
        r.font.color.rgb = INK

        s = d.add_paragraph()
        s.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = s.add_run(self.subtitle)
        r.font.size = Pt(15)
        r.font.color.rgb = GRAY

        d.add_paragraph()
        for name, meta in module_list:
            q = d.add_paragraph()
            q.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = q.add_run(f"{name}  ·  {meta}")
            r.font.size = Pt(10.5)
            r.font.color.rgb = GRAY

        for _ in range(3):
            d.add_paragraph()
        bio = d.add_paragraph()
        bio.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = bio.add_run(
            "Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical "
            "Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity "
            "operations, designing secure, AI-augmented systems for high-stakes environments."
        )
        r.font.size = Pt(10.5)
        r.font.color.rgb = GRAY
        lic = d.add_paragraph()
        lic.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = lic.add_run("Code: MIT · Documents & figures: CC BY-SA 4.0 · All tooling FOSS · Sample data is synthetic")
        r.font.size = Pt(9)
        r.font.color.rgb = GRAY
        d.add_paragraph().add_run().add_break(WD_BREAK.PAGE)

    def toc(self, entries: list[tuple[int, str]]) -> None:
        d = self.doc
        h = d.add_paragraph("Contents", style="Heading 1")
        for level, text in entries:
            p = d.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.3 * (level - 1))
            p.paragraph_format.space_after = Pt(4)
            r = p.add_run(text)
            r.font.size = Pt(11 if level == 1 else 10.5)
            r.bold = level == 1
            if level == 1:
                r.font.color.rgb = INK

    def heading(self, level: int, text: str) -> None:
        self.doc.add_heading(text, level=level)

    def para(self, text: str) -> None:
        p = self.doc.add_paragraph()
        add_runs(p, text)

    def bullet(self, text: str, ordered: bool = False) -> None:
        p = self.doc.add_paragraph(style="List Number" if ordered else "List Bullet")
        add_runs(p, text)

    def code(self, lang: str, code_text: str) -> None:
        table = self.doc.add_table(rows=1, cols=1)
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = table.cell(0, 0)
        shade(cell, "F3F6FB")
        set_cell_margins(cell, 160)
        cell.text = ""
        first = True
        for line in code_text.split("\n"):
            p = cell.paragraphs[0] if first else cell.add_paragraph()
            first = False
            p.style = self.doc.styles["CodeBlock"]
            r = p.add_run(line if line else " ")
            r.font.name = "DejaVu Sans Mono"
            r.font.size = Pt(9.5)
        self.doc.add_paragraph().paragraph_format.space_after = Pt(2)

    def callout(self, tag: str, body: str) -> None:
        label, color, bg = CALLOUT_STYLE.get(tag, ("Note", GRAY, "F3F6FB"))
        table = self.doc.add_table(rows=1, cols=1)
        cell = table.cell(0, 0)
        shade(cell, bg)
        set_cell_margins(cell, 160)
        head = cell.paragraphs[0]
        r = head.add_run(f"{label}")
        r.bold = True
        r.font.size = Pt(10)
        r.font.color.rgb = color
        p = cell.add_paragraph()
        add_runs(p, body, base_size=10.5)
        self.doc.add_paragraph().paragraph_format.space_after = Pt(2)

    def block_label(self, label: str, color: RGBColor, body_md: str) -> None:
        table = self.doc.add_table(rows=1, cols=1)
        cell = table.cell(0, 0)
        shade(cell, "F7F3FF")
        set_cell_margins(cell, 160)
        head = cell.paragraphs[0]
        r = head.add_run(label)
        r.bold = True
        r.font.size = Pt(10)
        r.font.color.rgb = color
        for line in body_md.strip().split("\n"):
            p = cell.add_paragraph()
            add_runs(p, line, base_size=10.5)
        self.doc.add_paragraph().paragraph_format.space_after = Pt(2)

    def figure(self, caption: str, filename: str) -> None:
        path = FIGDIR / Path(filename).name
        if not path.exists():
            raise FileNotFoundError(f"figure missing: {filename}")
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run()
        run.add_picture(str(path), width=Inches(5.6))
        cap = self.doc.add_paragraph(caption, style="FigCaption")
        cap.paragraph_format.space_after = Pt(10)
        self.figures_used += 1

    def table(self, header: list[str], rows: list[list[str]]) -> None:
        t = self.doc.add_table(rows=1 + len(rows), cols=len(header))
        t.style = "Table Grid"
        for j, htxt in enumerate(header):
            c = t.cell(0, j)
            shade(c, "DFE9FF")
            p = c.paragraphs[0]
            r = p.add_run(htxt.replace("**", ""))
            r.bold = True
            r.font.size = Pt(10)
        for i, row in enumerate(rows):
            for j, val in enumerate(row):
                if j >= len(header):
                    break
                c = t.cell(i + 1, j)
                p = c.paragraphs[0]
                add_runs(p, val, base_size=10)
        self.doc.add_paragraph().paragraph_format.space_after = Pt(2)

    def page_break(self) -> None:
        self.doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)

    def save(self) -> Path:
        self.out_path.parent.mkdir(parents=True, exist_ok=True)
        self.doc.save(self.out_path)
        return self.out_path


# ---------------- markdown renderer ----------------
def render_md(builder: BookBuilder, md_path: Path, first_heading_level: int = 1) -> list[tuple[int, str]]:
    """Render one markdown file; returns TOC entries [ (level, title), ... ]."""
    toc_entries: list[tuple[int, str]] = []
    lines = md_path.read_text(encoding="utf-8").split("\n")
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        # fenced blocks
        if stripped.startswith("```"):
            lang = stripped[3:].strip()
            buf = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                buf.append(lines[i])
                i += 1
            builder.code(lang, "\n".join(buf))
            i += 1
            continue

        # rigor fences → labeled boxes
        if stripped in (":::deep-dive", ":::simulation"):
            label = "Deep Dive (formal)" if "deep" in stripped else "Simulation Guidance"
            buf = []
            i += 1
            while i < len(lines) and lines[i].strip() != ":::":
                buf.append(lines[i])
                i += 1
            builder.block_label(label, PURPLE, "\n".join(buf))
            i += 1
            continue

        # headings
        if stripped.startswith("#"):
            level = len(stripped) - len(stripped.lstrip("#"))
            text = stripped[level:].strip()
            render_level = max(1, level + first_heading_level - 1)
            if render_level <= 4:
                builder.heading(render_level, text)
                toc_entries.append((render_level, text))
            i += 1
            continue

        # callouts
        import re

        m = re.match(r"^>\s*\[!(KEY|PITFALL|JARGON|TOOLBOX|CARTOON)\]\s*(.*)$", stripped)
        if m:
            tag, body = m.group(1), m.group(2)
            i += 1
            while i < len(lines) and lines[i].startswith(">"):
                body += "\n" + lines[i].lstrip(">").strip()
                i += 1
            builder.callout(tag, body.strip())
            continue

        # figures
        fm = re.match(r"^!\[(.*?)\]\((.*?)\)", stripped)
        if fm:
            builder.figure(fm.group(1), fm.group(2))
            i += 1
            continue

        # tables
        if stripped.startswith("|") and i + 1 < len(lines) and re.match(r"^\|[\s:|-]+\|$", lines[i + 1].strip()):
            header = [c.strip() for c in stripped.strip("|").split("|")]
            rows = []
            i += 2
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            builder.table(header, rows)
            continue

        # lists
        if re.match(r"^\s*[-*]\s+\[.\]\s+", line) or stripped.startswith("- [ ]") or stripped.startswith("- [x]"):
            # evidence checklist → bullets with ☐
            content = re.sub(r"^\s*[-*]\s+\[.\]\s+", "☐ ", line.rstrip())
            p = builder.doc.add_paragraph()
            add_runs(p, content)
            i += 1
            continue
        if re.match(r"^\s*[-*]\s+", line):
            builder.bullet(re.sub(r"^\s*[-*]\s+", "", line.rstrip()))
            i += 1
            continue
        if re.match(r"^\s*\d+\.\s+", line):
            # keep the literal source number (Word auto-numbering restarts are unreliable)
            m_num = re.match(r"^\s*(\d+)\.\s+(.*)$", line.rstrip())
            p = builder.doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.35)
            p.paragraph_format.first_line_indent = Inches(-0.35)
            r = p.add_run(f"{m_num.group(1)}.  ")
            r.bold = True
            add_runs(p, m_num.group(2))
            i += 1
            continue

        if not stripped:
            i += 1
            continue

        # metadata line (**Prerequisites:** ...) → muted
        if stripped.startswith("**Prerequisites:") or stripped.startswith("**Platform"):
            p = builder.doc.add_paragraph()
            r = p.add_run(stripped)
            r.font.size = Pt(10)
            r.font.color.rgb = GRAY
            r.italic = True
            i += 1
            continue

        builder.para(stripped)
        i += 1

    return toc_entries


def chapter_title(md_path: Path) -> str:
    for line in md_path.read_text(encoding="utf-8").split("\n"):
        if line.startswith("# "):
            return line[2:].strip()
    return md_path.stem


def build(kind: str) -> Path:
    main_dir = ROOT / "books" / "src" / "main"
    wb_dir = ROOT / "books" / "src" / "workbook"
    tr_dir = ROOT / "training" / "src"

    if kind == "main":
        files = sorted(main_dir.glob("*.md"))
        builder = BookBuilder(
            "Blue Team Sentinel",
            "SOC Operations & AI-Augmented Defense — Full-Length Course Book",
            ROOT / "books" / "main-book.docx",
        )
        module_list = [(chapter_title(f), f"{sum(len(l.split()) for l in f.read_text().splitlines())} words") for f in files]
        builder.cover(module_list)
    elif kind == "workbook":
        files = sorted(wb_dir.glob("*.md"))
        builder = BookBuilder(
            "Blue Team Sentinel — Companion Workbook",
            "Hands-On Labs, Worksheets, Rubrics & Complete Worked Answer Key",
            ROOT / "books" / "companion-workbook.docx",
        )
        module_list = [(chapter_title(f), "") for f in files]
        builder.cover(module_list)
    elif kind == "trainer":
        files = [tr_dir / "trainer-guide.md"]
        builder = BookBuilder(
            "Blue Team Sentinel — Trainer Guide",
            "Facilitation, Timetables, Demo Scripts & Assessment Calibration",
            ROOT / "training" / "trainer-guide.docx",
        )
        builder.cover([(chapter_title(files[0]), "")])
    elif kind == "student":
        files = [tr_dir / "student-guide.md"]
        builder = BookBuilder(
            "Blue Team Sentinel — Student Guide",
            "Preparation, Module Summaries, Checkpoints & Action Plan",
            ROOT / "training" / "student-guide.docx",
        )
        builder.cover([(chapter_title(files[0]), "")])
    else:
        raise SystemExit(f"unknown kind {kind}")

    all_entries: list[tuple[int, str]] = []
    for idx, f in enumerate(files):
        entries = render_md(builder, f)
        all_entries.extend(entries)
        if idx < len(files) - 1:
            builder.page_break()

    # re-assemble: cover(1) + toc after — simplest: toc at end of cover page section
    # We rebuild: instead of inserting mid-document, we generated cover already;
    # append TOC now (before content is not possible without two-pass; acceptable:
    # place a compact TOC at the END? No — rebuild properly:
    # python-docx can't easily reorder; instead we generated cover then content.
    # For a proper TOC position we do a two-pass build below.
    return builder.out_path


def build_two_pass(kind: str) -> Path:
    """Pass 1: collect TOC entries; Pass 2: cover → toc → content."""
    main_dir = ROOT / "books" / "src" / "main"
    wb_dir = ROOT / "books" / "src" / "workbook"
    tr_dir = ROOT / "training" / "src"
    cfg = {
        "main": (sorted(main_dir.glob("*.md")), "Blue Team Sentinel",
                 "SOC Operations & AI-Augmented Defense — Full-Length Course Book",
                 ROOT / "books" / "main-book.docx"),
        "workbook": (sorted(wb_dir.glob("*.md")), "Blue Team Sentinel — Companion Workbook",
                     "Hands-On Labs, Worksheets, Rubrics & Complete Worked Answer Key",
                     ROOT / "books" / "companion-workbook.docx"),
        "trainer": ([tr_dir / "trainer-guide.md"], "Blue Team Sentinel — Trainer Guide",
                    "Facilitation, Timetables, Demo Scripts & Assessment Calibration",
                    ROOT / "training" / "trainer-guide.docx"),
        "student": ([tr_dir / "student-guide.md"], "Blue Team Sentinel — Student Guide",
                    "Preparation, Module Summaries, Checkpoints & Action Plan",
                    ROOT / "training" / "student-guide.docx"),
    }[kind]
    files, title, subtitle, out = cfg

    # pass 1 — collect toc entries
    collector = BookBuilder(title, subtitle, ROOT / "scripts" / "build" / "_tmp_pass1.docx")
    entries: list[tuple[int, str]] = []
    for f in files:
        entries.extend(render_md(collector, f))
    entries = [(l, t) for (l, t) in entries if l <= 2][:400]

    # pass 2 — real build
    builder = BookBuilder(title, subtitle, out)
    words = sum(len(f.read_text().split()) for f in files)
    builder.cover([(f"Modules & appendices", f"{len(files)} parts · {words:,} words")] if kind == "main" else [(f"{len(files)} parts", f"{words:,} words")])
    builder.toc(entries)
    for idx, f in enumerate(files):
        render_md(builder, f)
        if idx < len(files) - 1:
            builder.page_break()
    path = builder.save()
    (ROOT / "scripts" / "build" / "_tmp_pass1.docx").unlink(missing_ok=True)
    print(f"{out.name}: {words:,} words, {builder.figures_used} figures")
    return path


if __name__ == "__main__":
    kind = sys.argv[1] if len(sys.argv) > 1 else "main"
    print(build_two_pass(kind))
