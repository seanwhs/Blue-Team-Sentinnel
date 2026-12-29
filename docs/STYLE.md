# Blue Team Sentinel — Content Style Contract (all writers MUST follow)

## Voice & audience
- Dummies-friendly, warm, direct. Second person ("you"). Short sentences. Humor allowed, never at the reader's expense.
- Define every term of art at first use with a `[!JARGON]` box.
- Audience: working adults and career switchers (no IT degree assumed), targeting junior SOC analyst work. Singapore / regulated-industry context may appear in examples (MAS TRM-style caution, PDPA) but content is globally applicable.
- Fresh original prose. NEVER copy or lightly edit text from the reference repos or the Blue Team Books PDFs. Facts and standard frameworks (MITRE ATT&CK, NIST SP 800-61, Kill Chain) may be described in your own words; they are attribute-safe frameworks, not copyrightable expression you should reproduce.

## Four-Question Framework
Every module/chapter MUST contain, in order, after a short scene-setting intro: `## What Is ...?`, `## Why ...?`, `## When ...?`, `## How ...?` (the H2 titles must literally start with "What ", "Why ", "When ", "How "). Additional H2 sections may follow after the four.

## Rigor levels
- Wrap optional-deeper material in labeled fences:
  - `:::deep-dive` ... `:::` for formal/analytical depth
  - `:::simulation` ... `:::` for hands-on simulation guidance
- Applied (default) content is the body text.

## Callout boxes (blockquote syntax, exactly these tags)
- `> [!KEY] **Key Concept — Title.** body`
- `> [!PITFALL] **Pitfall Trap — Title.** body`
- `> [!JARGON] **term** — definition`
- `> [!TOOLBOX] **Tool name** — what it is, FOSS licensing note if relevant`
- `> [!CARTOON] **Cartoon — Title.** one-to-two-sentence caption describing the joke/lesson`

## Figures
Reference ONLY the exact filenames issued in your brief, syntax:
`![Figure N.M — Caption.](figures/<file>.png)`
Mark any invented data as *sample data* / *illustrative modeling parameters* in the caption.

## Code, commands, logs
- Fenced blocks with language tags: `ts`, `bash`, `json`, `log`, `eml`, `yaml`.
- All TypeScript snippets MUST use the exact public API in `docs/APP_CONTRACT.md` (same names, same signatures). Never invent method names.
- Every snippet must be complete and runnable in context (no `...` elisions, no `// TODO`).

## Editorial bans
- No `TODO`, `TBD`, "placeholder", "stub", "lorem", "to be written".
- No changelogs, no prompt meta-commentary, no "new in 2026" novelty claims.
- No truncated code. No unexplained acronyms after first use.
- Date/figure hygiene: if you cite a statistic, attribute it inline ("(ISC2 2025 workforce study)") and prefer ranges over false precision.

## Structural conventions
- One file per chapter/lab as assigned. File starts with `# <Chapter title>`.
- Chapter metadata line right after the H1: `**Prerequisites:** ... · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** ...`
- Tables: GFM pipe tables. Lists: `-` bullets, numbered for procedures.
- H3 for subsections, H4 rarely.
- Emphasis: **bold** for key terms, `code` for identifiers/commands.

## Word targets
- Main book module: ≥ 3,800 words each (front matter ≥ 2,200; appendices ≥ 3,000).
- Workbook lab: ≥ 1,600 words each (guide ≥ 1,200; rubrics ≥ 800; answer key ≥ 3,500 total).
- Count your words before finishing; expand with worked examples, misconceptions, and remediation if short.

## Grounding sources (read-only, under /tmp/extract/)
- soc-roadmap-2026-27-main/…/SOC-Analyst-Roadmap.md, 2026-Automation-First-Roadmap.md (6-project progression, automation-first stance)
- Blue-Team-Roadmap-main/…/README.md (10-phase skills)
- Blueteam-Crash-Course-master/…/Chapter0..6 (foundations pedagogy)
- blue-team-labs-main/…/*.md (Brutus SSH brute force, Meerkat/Telly PCAP, Web Shell port scan, Unit42 Sysmon, Malware Compromise) — use as *scenario inspiration*, rewritten fresh with synthetic IOCs
- cybersecurity-portfolio-main/…/*/README.md (phishing header forensics patterns, RAT/infostealer case patterns)
- ai-soc-assistant-main/…/README.md (alert pipeline architecture, AI analyzer with validated structured output)
- Blue Team Books PDFs — concept grounding ONLY, zero text reuse.
