#!/usr/bin/env python3
"""
Blue Team Sentinel — workshop slide deck builder (PPTX with speaker notes + lab cues).
SPDX-License-Identifier: CC-BY-SA-4.0 (deck content); builder MIT.
Run: python3 scripts/build/build_slides.py
"""
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[2]

INK = RGBColor(0x0B, 0x12, 0x20)
PAPER = RGBColor(0x0E, 0x18, 0x30)
BLUE = RGBColor(0x3B, 0x82, 0xF6)
CYAN = RGBColor(0x22, 0xD3, 0xEE)
AMBER = RGBColor(0xFB, 0xBF, 0x24)
WHITE = RGBColor(0xE7, 0xEE, 0xFC)
MUT = RGBColor(0x8A, 0xA2, 0xCC)
RED = RGBColor(0xF8, 0x71, 0x71)
GREEN = RGBColor(0x34, 0xD3, 0x99)

prs = Presentation()
prs.slide_width = Inches(13.33)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def slide(title, bullets=None, note="", lab_cue=None, kicker=None, accent=BLUE):
    s = prs.slides.add_slide(BLANK)
    bg = s.background
    bg.fill.solid()
    bg.fill.fore_color.rgb = PAPER

    if kicker:
        k = s.shapes.add_textbox(Inches(0.6), Inches(0.35), Inches(12), Inches(0.4))
        p = k.text_frame.paragraphs[0]
        r = p.add_run(); r.text = kicker.upper()
        r.font.size = Pt(13); r.font.bold = True; r.font.color.rgb = accent; r.font.name = "DejaVu Sans"

    t = s.shapes.add_textbox(Inches(0.6), Inches(0.75), Inches(12.1), Inches(1.1))
    p = t.text_frame.paragraphs[0]
    r = p.add_run(); r.text = title
    r.font.size = Pt(33); r.font.bold = True; r.font.color.rgb = WHITE; r.font.name = "DejaVu Sans"

    if bullets:
        b = s.shapes.add_textbox(Inches(0.8), Inches(2.0), Inches(11.7), Inches(4.6))
        tf = b.text_frame
        tf.word_wrap = True
        for i, (txt, lvl) in enumerate(bullets):
            para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            para.level = lvl
            r = para.add_run(); r.text = ("• " if lvl == 0 else "– ") + txt
            r.font.size = Pt(20 if lvl == 0 else 16)
            r.font.color.rgb = WHITE if lvl == 0 else MUT
            r.font.name = "DejaVu Sans"
            para.space_after = Pt(10)

    if lab_cue:
        lb = s.shapes.add_textbox(Inches(0.8), Inches(6.55), Inches(11.7), Inches(0.6))
        p = lb.text_frame.paragraphs[0]
        r = p.add_run(); r.text = f"🧪 LAB CUE — {lab_cue}"
        r.font.size = Pt(14); r.font.bold = True; r.font.color.rgb = GREEN; r.font.name = "DejaVu Sans"

    if note:
        s.notes_slide.notes_text_frame.text = note
    return s


def stat_slide(title, big, caption, note, accent=CYAN):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = PAPER
    t = s.shapes.add_textbox(Inches(0.6), Inches(2.4), Inches(12.1), Inches(1.6))
    p = t.text_frame.paragraphs[0]
    r = p.add_run(); r.text = big
    r.font.size = Pt(72); r.font.bold = True; r.font.color.rgb = accent; r.font.name = "DejaVu Sans"
    c = s.shapes.add_textbox(Inches(0.6), Inches(4.2), Inches(12.1), Inches(1.2))
    p = c.text_frame.paragraphs[0]
    r = p.add_run(); r.text = caption
    r.font.size = Pt(20); r.font.color.rgb = MUT; r.font.name = "DejaVu Sans"
    k = s.shapes.add_textbox(Inches(0.6), Inches(0.5), Inches(12), Inches(0.8))
    p = k.text_frame.paragraphs[0]
    r = p.add_run(); r.text = title
    r.font.size = Pt(24); r.font.bold = True; r.font.color.rgb = WHITE; r.font.name = "DejaVu Sans"
    s.notes_slide.notes_text_frame.text = note
    return s


# ---------------- Day 1 ----------------
slide("Welcome to Blue Team Sentinel", [
    ("A hands-on course: SOC operations with an AI-augmented triage toolkit", 0),
    ("Everything FOSS — Wazuh, Wireshark, Sigma ideas, and the sentinel-triage-kit app you build", 0),
    ("Draft Edition — complete content, actively refined", 1),
    ("You will build, break, tune, and defend — not just watch", 0),
], note="Welcome the class. Set the tone: this is a building course. Everyone leaves with a working triage toolkit, six finished labs, and a portfolio narrative. Point out the portal (reader, live demo, game). Housekeeping: sample data only, sandbox rules.",
      kicker="Day 1 · 09:00", lab_cue="none — introductions & environment check (Student Guide prep checklist)")

slide("Who is in the room", [
    ("Career switchers, sysadmins, developers, students — all welcome", 0),
    ("No security experience required; curiosity is the only prerequisite", 0),
    ("Singapore / regulated-industry angle: model governance and data-handling discipline", 1),
], note="Quick round of introductions (name + one thing they want to defend). Calibrate examples to the room: more developers → deeper into the TypeScript kit; more IT ops → deeper into SIEM/home-lab parallels.")

slide("About the author", [
    ("Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer, ACTA-certified Technical Trainer (Singapore)", 0),
    ("Works at the intersection of agentic AI engineering and cybersecurity operations", 0),
    ("Trains engineers and technical leaders to move AI pilots to resilient production", 0),
], note="30 seconds. Connect your training philosophy to their goals: Four-Question Framework as a thinking pattern, Pitfall Traps as rehearsal for real mistakes.")

stat_slide("Why this course exists", "4.8M", "unfilled cybersecurity roles worldwide (ISC2, 2025) — and triage is where every SOC wins or drowns",
           "Cite loosely: ISC2 2025 workforce study. Bridge to the day's promise: by 17:00 you will have triaged a real-style brute-force incident end to end.")

slide("The Four-Question Framework", [
    ("What is it? — define the thing plainly", 0),
    ("Why does it matter? — attacker economics, dwell time, cost", 0),
    ("When do I use it? — the workflow moment it belongs to", 0),
    ("How do I do it? — the exact steps and tools", 0),
], note="This is the course's spine — every module, every interview answer. Ask the class to apply it to something they know (e.g., DNS). 5 minutes.",
      kicker="Pedagogy", lab_cue="Workbook Guide — read before Lab 0")

slide("Course map — 7 modules", [
    ("M0 Foundations: blue teaming, kill chain, ATT&CK, the critical ports", 0),
    ("M1 Alert triage & log analysis", 0),
    ("M2 Phishing & email forensics", 0),
    ("M3 Network traffic analysis", 0),
    ("M4 Incident response & case management", 0),
    ("M5 Detection engineering & threat hunting", 0),
    ("M6 AI-augmented SOC operations — the capstone", 0),
], note="One breath per module. Emphasize the through-line: one synthetic storyline (brute force → web shell → beaconing → AI-assisted handover) threads M0 to M6.",
      kicker="Overview")

slide("The 6-project portfolio path", [
    ("Project 1 — Home-lab alert monitoring & triage", 1),
    ("Project 2 — Phishing & BEC forensics lab", 1),
    ("Projects 3-6 — IR sim, ransomware/memory, hunting, detection engineering", 1),
    ("This course compresses the same progression into the triage-kit pipeline", 0),
    ("Two or three portfolio projects are enough to start applying", 0),
], note="Reference the 6-project model from the community roadmaps (in your own words). Point at the tutorial series as the buildable version of projects 1-2.",
      kicker="Career framing")

slide("The reference app: sentinel-triage-kit", [
    ("parseAuthLog · parseWindowsEvents · parseNetworkEvents · parseEmail", 1),
    ("DetectionRule → runDetections (threshold sliding windows)", 1),
    ("triage() → TriageReport → renderMarkdownReport()", 1),
    ("HeuristicAdvisor / RemoteAdvisor — AI drafts, human signs", 1),
], note="Open the live demo on the portal. Load the SSH brute-force sample live. Show the CLI too if the room is developer-heavy.",
      lab_cue="Lab 1 (module 1) — triage brutus-auth.log after Module 1")

slide("M0: What is blue teaming?", [
    ("Defend the network against realistic adversaries — detect, respond, recover, learn", 0),
    ("SOC tiers: L1 triage → L2 investigation → L3 hunting; CTI & detection engineering orbit", 1),
    ("Blue + red + purple: the loop only works when both sides learn", 1),
], note="Use the crash-course framing in your own words: defending, sysadminning, hunting all at once. Land the point: blue teaming is a practice, not a product.",
      kicker="Module 0 · 09:45", lab_cue="Lab 0 — ATT&CK mapping drill (run right after this module)")

slide("M0: The kill chain & ATT&CK", [
    ("Kill chain: recon → weaponize → deliver → exploit → install → C2 → actions on objectives", 1),
    ("ATT&CK gives a shared language: tactics (the WHY) vs techniques (the HOW)", 0),
    ("T1110.001 password guessing is the storyline's opener", 1),
    ("Ports table: 22 SSH, 53 DNS, 80/443 web, 445 SMB, 3389 RDP — memorize", 1),
], note="Whiteboard the mini-grid for the brute-force → web-shell storyline. Drill: shout a port, class answers protocol + abuse pattern. 10 minutes.",
      lab_cue="Lab 0 tasks 1-3")

slide("M1: Alert triage & log analysis", [
    ("auth.log anatomy: time · host · process[pid] · message", 1),
    ("Windows events: 4624/4625 logons, 7045 services, Sysmon EID 1/3/13", 1),
    ("Threshold math: 8 failures / 600s / grouped by source IP", 0),
    ("The funnel: 3,214 events → 86 detections → 4 findings", 0),
], note="Live-demo parseAuthLog on the sample, then the threshold sliders. Misconception watch: 'more alerts = more security' — actually the opposite.",
      kicker="Module 1 · 11:00", lab_cue="Lab 1 — tune the threshold, capture the report")

slide("M1: Pitfalls — thresholds and timezones", [
    ("A threshold set to 2/10min cries wolf 2,914 times before lunch", 1),
    ("Allowlist known-noisy sources (scanners), re-test on golden samples", 1),
    ("Normalize to UTC — a UTC+8 server next to a UTC-5 one breaks correlation", 0),
], note="Tell the threshold cartoon story. Ask: what benign systems in YOUR environment generate failed logons by design? (scanners, mistyped service accounts).",
      lab_cue="Lab 1 stretch goal")

slide("M2: Phishing & email forensics", [
    ("Headers tell the truth: From vs Return-Path vs Reply-To", 0),
    ("THE key concept: SPF/DKIM/DMARC passing proves the SENDER'S domain is configured — not that the brand is real", 0),
    ("Verdict logic: DMARC fail, Reply-To diversion, disguised octet-stream attachments", 1),
    ("Safe handling: isolated VM, no clicks, hash everything", 1),
], note="Live-demo parseEmail on phishing-netflix.eml: spf=pass + brand display name + Reply-To divergence → malicious. This is the module's 'aha'.",
      kicker="Module 2 · 13:30", lab_cue="Lab 2 — write the verdict memo")

slide("Day 1 wrap & Day 2 preview", [
    ("Done: M0-M2 + Labs 0-2 — you can triage, map to ATT&CK, and dissect a phish", 0),
    ("Tomorrow: network telemetry, IR case management, detection rules, and the AI advisor", 0),
    ("Homework: finish Lab 2 evidence checklist; skim Module 3", 1),
], note="Recap by asking three learners to answer one Four-Question each about triage/phishing. Preview day 2 with the exfil storyline (the 'quiet backup server').",
      kicker="17:00", lab_cue="checkpoint: submit Lab 0-2 evidence packs")

# ---------------- Day 2 ----------------
slide("Day 2 kickoff — the quiet backup server", [
    ("A DLP flag: 2.4 MB outbound every 60 seconds, all night", 0),
    ("Nobody scheduled anything. Today we hunt.", 0),
], note="Tell the Telly-inspired story cold. Ask the room to hypothesize (backup job? C2? exfil?) — collect answers on the board and revisit after M3.",
      kicker="Day 2 · 09:00", lab_cue="none — hypothesis drill")

slide("M3: Network traffic analysis", [
    ("Flows: the five-tuple — src, sport, dst, dport, proto", 1),
    ("Scans: 25+ connections in 120s from one source (T1046)", 1),
    ("Beacons: regular intervals + constant sizes; exfil: outbound asymmetry", 1),
    ("Encrypted ≠ invisible: timing and sizes remain", 0),
], note="Demo parseNetworkEvents + the two network rules on webshell-portscan.jsonl and telly-exfil.jsonl. Return to the morning hypotheses and resolve them.",
      kicker="Module 3 · 09:20", lab_cue="Lab 3 — hunt the beacon, compute asymmetry")

slide("M4: Incident response & case management", [
    ("Lifecycle: prepare → detect/analyze → contain → eradicate → recover → learn", 1),
    ("Containment tradeoff: isolate the network, NOT reboot (memory dies)", 0),
    ("Case record: UTC-stamped notes, hashed evidence, saved queries", 1),
    ("Reports: exec summary first — impact, status, decisions needed", 1),
], note="The reboot pitfall is the exam classic — tell the 3 a.m. story. Demo renderMarkdownReport as the handover artifact.",
      kicker="Module 4 · 11:00", lab_cue="Lab 4 — combined triage + incident ticket")

slide("M5: Detection engineering & hunting", [
    ("Detection-as-code: rules are versioned, tested, reviewed", 0),
    ("Rule anatomy: id · severity · tactic · techniqueId · pattern · threshold", 1),
    ("Golden samples: fires on the attack AND stays quiet on benign noise", 0),
    ("Hunting = hypothesis first: 'backdoored VNC phones home' → query → rule", 1),
], note="Show loadRules() rejecting a broken regex — fail loudly beats failing silently. Overfitting pitfall: a rule that matches ONE sample matches nothing real.",
      kicker="Module 5 · 13:00", lab_cue="Lab 5 — author two rules, run against sysmon sample")

slide("M6: AI-augmented SOC", [
    ("Where AI helps: summaries, first drafts, correlation hints, semantic search", 1),
    ("Where it must not: final containment authority, unvalidated IOCs, legal calls", 0),
    ("Architecture: pipeline → advisor (schema-validated JSON) → analyst signs", 1),
    ("Fallbacks: remote fails → heuristic advisor answers — availability first", 1),
], note="Demo the fallback: kill the endpoint, watch adviseWithFallback route to heuristics. Data-protection rules: no production PII into public chatbots — ever.",
      kicker="Module 6 · 14:30", lab_cue="Lab 6 — red-team the AI advice")

slide("Capstone & assessment", [
    ("Run the full pipeline over both network samples + auth log", 1),
    ("Produce the handover report + incident ticket + AI draft review", 1),
    ("Score with the rubric: technical accuracy, method discipline, communication, judgment", 1),
    ("Pass = Proficient on 3 of 4 criteria", 1),
], note="Run capstone as a 45-minute supervised block. Calibrate scoring with the rubric doc; sample calibrations are in the Trainer Guide §6.",
      kicker="15:30", lab_cue="Capstone — combined investigation & handover")

slide("Where you go next", [
    ("30/60/90-day plan in the Student Guide — portfolio, resume bullets, FOSS contributions", 1),
    ("Home lab next steps: Wazuh, Sysmon baseline, Volatility 3", 1),
    ("Contribute: a Sigma rule, a lab write-up, a kit improvement (PRs welcome)", 1),
    ("The loop: detect → triage → respond → learn — keep rotating it", 0),
], note="Close with the AI-teammate cartoon: it drafts at 3 a.m., you still sign the verdict. Collect feedback; point at the portal for everything they saw today.",
      kicker="16:45", lab_cue="none — course feedback & certificates")

out = ROOT / "training" / "slide-deck.pptx"
out.parent.mkdir(parents=True, exist_ok=True)
prs.save(out)
print(f"saved {out} with {len(prs.slides._sldIdLst)} slides")
