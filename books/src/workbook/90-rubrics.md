# Assessment Rubrics

**Prerequisites:** used alongside all labs · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 15 minutes to learn, applied across every lab

Every lab in this workbook is graded on the same four criteria, at the same three levels. This file is the single source of truth for what each level means, how facilitators should grade, and what "passing" means. Learners: read it once now, return to it after each self-grade. When your self-grade and your evidence folder disagree, the folder wins.

## The Four Criteria

### 1. Technical accuracy

Did the numbers, names, and conclusions come out right — and does the learner understand *why*?

- **Beginning.** Results are wrong or misread: counts that do not match the evidence, verdicts that contradict the artifacts, technique mappings guessed and never verified. The work exists, but its facts do not survive comparison with the answer key.
- **Proficient.** All expected outputs match the key within tolerance (identical counts, timestamps, and ids; verdicts match with evidence). Small slips are self-caught and corrected in the evidence notes.
- **Exemplary.** Everything Proficient requires, plus the learner explains *why* the correct answer is correct — the mechanism, not just the value — and anticipates the near-miss answers (the averaged beacon, the green-checkmark phish) without being asked.

### 2. Method discipline

Was the work done in a reproducible, ordered, evidence-first way?

- **Beginning.** Tasks were skimmed or reordered; raw evidence was never inspected before tooling; artifacts are missing, misnamed, or were produced by copying the answer key.
- **Proficient.** Tasks executed in order; every requested artifact exists in `evidence/` with the prescribed name; raw logs/files were eyeballed before code ran; outputs were captured verbatim rather than paraphrased.
- **Exemplary.** All of Proficient, plus reproducibility touches: cross-checks against the CLI, an explicit attempt-before-key log per the honor rule, and written notes on wrong first guesses — showing the discipline survived contact with confusion.

### 3. Communication

Could a colleague — technical or not — act on what the learner wrote?

- **Beginning.** Notes are fragments, adjective-only verdicts ("looks fishy"), or acronym soup a teammate would have to decode. Summaries bury the action.
- **Proficient.** Every written artifact is self-contained: findings carry ids, timestamps, and counts; verdict memos cite evidence per reason; executive summaries survive skimming by a non-technical reader.
- **Exemplary.** Writing is shift-handover grade: plain-language story up front, exact strings copy-paste clean, tradeoffs and open questions stated rather than hidden, and zero unexplained acronyms.

### 4. Judgment and safety

Did the learner weigh consequences, protect evidence, and refuse tempting wrong actions?

- **Beginning.** Reflex responses: block everything in the IOC list, reimage first and ask questions never, verdicts without containment or containment without verdicts.
- **Proficient.** Containment options carry costs; victim assets are distinguished from attacker assets; synthetic lab IOCs are treated as non-publishable; AI advice is verified before it reaches a ticket.
- **Exemplary.** Judgment is *priced*: rejected options are named with reasons, escalation triggers are specific observables, and the learner articulates where automation helps and where a human must own the decision.

## Grading Guidance for Facilitators

Grade from the `evidence/` folder alone, before any conversation. This mirrors real assessment, resists charm, and catches exactly the skill the workbook teaches: producing inspectable work. Suggested process:

1. **Checklist sweep (pass/fail per artifact).** Every item in the lab's Evidence Checklist either exists with plausible content or it does not. A missing artifact caps Method discipline at Beginning for that lab.
2. **Spot-check three numbers.** Pick three expected values from the answer key (a count, a timestamp, a ratio) and verify them in the learner's captured output. Wrong spot-checks pull Technical accuracy down one level; right ones confirm it.
3. **Read one artifact end-to-end.** Choose the lab's centerpiece (report, memo, or ticket) and read it as a shift lead would. Communication is graded here, not across the whole folder.
4. **Interview on one decision.** Ask one "why" question — why that containment set, why that threshold, why that verdict. The answer upgrades or caps Judgment and safety. A learner who says "the AI told me" or "the report said so" without connecting it to evidence is Beginning on judgment, whatever the artifacts look like.

Facilitators should resist grading *speed*. The time budgets in the guide are scaffolding, not gates. What separates levels is correctness, traceability, clarity, and judgment — the four things this workbook can actually certify.

## Pass Thresholds

- A lab is **passed** when the learner scores **Proficient or better on at least three of the four criteria** (and nothing prevents the fourth from sitting at Beginning — one weak area is human; patch it before the next lab using the answer key's remediation notes).
- The **workbook as a whole** is passed when all seven labs pass individually *and* Lab 4 (the incident ticket) and Lab 6 (the trust boundary) reach Proficient on Judgment and safety specifically — those two are the labs where weak judgment does real-world damage.
- An **Exemplary overall** rating requires Exemplary on at least two criteria across three or more labs, with no criterion below Proficient anywhere in the workbook.

> [!KEY] **Key Concept — Rubrics grade the work, remediation fixes the learner.** A Beginning score is not a verdict on a person; it is a to-do list. Each lab's answer-key section ends with remediation lines keyed to the four criteria — assign the matching one, require the learner to redo only the affected tasks, and re-grade the new artifacts. That loop, not the score, is the assessment.

## Remediation Map (quick reference)

| Weak criterion | Fastest fix |
|---|---|
| Technical accuracy | Redo the specific tasks whose outputs mismatched; write the "why" sentence for each corrected value |
| Method discipline | Re-run one lab strictly in order with the checklist open; log each artifact as it is saved |
| Communication | Rewrite the weakest memo for a named non-technical reader; ban acronyms without jargon boxes |
| Judgment and safety | Add one rejected-option and one decision-trigger to every memo; re-grade Lab 4 and Lab 6 first |
