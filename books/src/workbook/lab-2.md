# Lab 2 — The Phish That Passed Every Check

**Prerequisites:** Labs 0–1 complete (`triage-mechanic` badge) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 60–75 minutes

## Lab 2.1 Overview

**Objective.** Analyze a phishing email whose SPF, DKIM, and DMARC checks all *pass* — and learn why that is exactly what a competent phish looks like. You will parse the message with `parseEmail`, extract indicators with `extractIocs`, explain the authentication-versus-brand gap in your own words, and produce a verdict memo whose reasons each point at evidence.

**Badge line.** Requires the `triage-mechanic` badge. Earns the `phish-forensics` badge.

**Estimated time.** 60–75 minutes.

> [!JARGON] **SPF** — Sender Policy Framework. A DNS record that lists which mail servers may send for a domain. Receiving servers check whether the *sending server* is authorized — by the sending domain, not by any brand shown to the human.
> [!JARGON] **DKIM** — DomainKeys Identified Mail. A cryptographic signature over message content, keyed to a domain. It proves the message was not altered in transit and really came from the signing domain.
> [!JARGON] **DMARC** — a policy layer that checks alignment between the domains SPF/DKIM validated and the domain shown in the human-visible `From:` header, and tells receivers what to do on failure.

> [!JARGON] **Envelope versus header** — the envelope (`Return-Path`, `mail from`) is the addressing used between mail servers during delivery; the header (`From:` with its display name) is what the human reads. Phishing lives in the gap: the envelope can be perfectly honest about `phishexample.net` while the header dresses itself as a household brand.

The sample, `samples/phishing-netflix.eml`, is *sample data*: a synthetic streaming-brand lure built entirely from fictional infrastructure (`phishexample.net`, `account-verify.phishexample.net`). No real party, no real brand — but structurally identical to the phish you will meet on the job, and structurally identical is what this lab teaches.

![Figure W2.1 — Email authentication flow.](figures/fig-2-1-email-auth-flow.png)

## Environment

- **Environment A (portal sandbox):** open the Workbench; the `.eml` is preloaded under `samples/`.
- **Environment B (local):** from `app/`, run snippets with `npx tsx lab2.ts`. CLI one-liners appear per task (`node dist/cli.js email --input samples/phishing-netflix.eml`).
- **Environment C (home lab):** as B. Wireshark's stretch goal looks at DNS rather than mail, so no extra server needed — just keep the evidence folder discipline.

Handle the file like evidence even though it is synthetic: read it, never click anything in it, and quote rather than retype indicators (retyping is how `phishexample.net` becomes `phishexampl.net` in a blocklist).

## Tasks

### Task 1 — Read the headers with your eyes first

```bash
head -30 samples/phishing-netflix.eml
```

You are looking for five header families: `From` (display name plus address), `Reply-To`, `Return-Path`, `Authentication-Results`, and `Received` hops. Save an excerpt into your evidence notes and annotate four observations in plain language. One of them should already trouble you — the display name promises one brand while the domain under the address belongs to nobody famous.

### Task 2 — Parse the email with `parseEmail`

```ts
import { readFileSync } from 'node:fs';
import { parseEmail } from './src/index';

const raw = readFileSync('samples/phishing-netflix.eml', 'utf8');
const a = parseEmail(raw);
console.log(JSON.stringify(a, null, 2));
```

Capture the full JSON. Walk it top to bottom: sender, display name, authentication trio, `spfDomain`, attachments, then `verdict` and `reasons`. Two fields deserve a sticky note on your monitor: `spf: 'pass'` and `spfDomain: 'phishexample.net'`. Those two fields *together* are the whole lesson of this lab. Also note the attachment: filename, MIME type, and the `sha256` the kit computed.

### Task 3 — Extract the indicators

```ts
import { readFileSync } from 'node:fs';
import { extractIocs } from './src/index';

const raw = readFileSync('samples/phishing-netflix.eml', 'utf8');
const iocs = extractIocs(raw);
for (const i of iocs) {
  console.log(`${i.kind.padEnd(6)} ${i.value}`);
}
```

You should see four indicators: two domains, one URL, one hash. Save the list verbatim — these exact strings feed the containment memo in Task 6. Cross-check with the CLI: `node dist/cli.js ioc --input samples/phishing-netflix.eml` should agree.

Notice what the IOC list does *not* contain: no IP addresses. That is a property of this lure, not a limitation of the tool. A purely credential-harvesting phish leaves no connection from your network — the harm happens when a *user's* credentials leave toward the attacker's site. It is one reason mail-gateway telemetry matters more than netflow for this class of incident, and why the mailbox search in Task 6 outranks any firewall rule.

:::deep-dive
Why the double-extension attachment matters even when it is inert: `secure-login.png.bin` pairs a comforting image extension with a generic binary MIME type, so a hurried reviewer sees "a picture" while mail security and the operating system see an unknown blob. Static analysis (file magic, hash lookup) is the cheap first pass; the analyst question is never "is the attachment dangerous?" but "what is the *sender's* story worth?" — and here the story is already falsified by the display-name and `Reply-To` mismatches.
:::

> [!JARGON] **IOC** — Indicator of Compromise. A concrete, machine-matchable artifact tied to malicious activity: an IP, domain, URL, or file hash. IOCs are how one analyst's discovery becomes every analyst's blocklist entry.

### Task 4 — Explain the SPF-pass-but-brand-fake phenomenon

In `evidence/lab2-auth-gap.md`, answer in at most 200 words: *if SPF, DKIM, and DMARC all say pass, what did they actually vouch for?* Use the flow in Figure W2.1: the checks authenticate the *sending infrastructure and its domain* — `phishexample.net` — and `phishexample.net` is perfectly entitled to publish SPF records for its own servers. The attacker bought or configured the domain, so its mail is legitimately signed by its own keys. Nothing in SPF, DKIM, or DMARC knows that the display name says a famous streaming brand, that the `Reply-To` points to a different mailbox, or that the login button leads to a lookalike host. Those are *human-context* observations, which is why the kit encodes them in `verdict` and `reasons` rather than in the auth fields.

> [!KEY] **Key Concept — Pass is not legit.** Authentication answers "is this mail really from the domain it claims to send for?" It never answers "is that domain the brand it pretends to be?" A phisher who controls a domain passes every check by construction. The gap between `authentication: pass` and `brand: fake` is exactly where email forensics lives.

### Task 5 — Build the verdict memo with reasons

Write `evidence/lab2-verdict-memo.md` using this template. Every reason must cite a specific header, field, or extracted IOC — no vibes, no adjectives without anchors.

```log
VERDICT MEMO — phishing-netflix.eml (sample data)
Analyst: <your name>            Date: 2026-03-14
Disposition: malicious / suspicious / benign
Authentication: SPF <pass> · DKIM <pass> · DMARC <pass> (all on <domain>)

Reasons (each cites evidence):
1. <display-name vs authenticated-domain mismatch, quote both>
2. <Reply-To behavior, quote the address>
3. <link target vs brand, quote the URL>
4. <attachment masquerade, quote filename + MIME>
5. <social-engineering language, quote the phrase>

Recommended actions: <blocklist entries from Task 3, mailbox purge, user check>
Confidence: high / medium / low — one sentence of justification.
```

If your memo has fewer than four reasons, you have not finished looking. The `parseEmail` output alone surfaces at least four distinct anchors.

### Task 6 — Containment on paper

Finish the memo with actions in priority order, each mapped to an IOC: which domain to block at the mail gateway, which URL to add to web filtering, which hash to submit to your malware-tracking process, and which mailbox search to run ("everyone who received mail from `billing@phishexample.net` in the last 72 hours"). Keep it to five bullets — containment lists that nobody reads are containment lists that never execute.

## Evidence Checklist

- [ ] `evidence/lab2-headers.md` — the annotated 30-line header excerpt from Task 1
- [ ] Console output of Task 2 (full `EmailHeaderAnalysis` JSON)
- [ ] Console output of Task 3 (four IOCs) plus CLI cross-check
- [ ] `evidence/lab2-auth-gap.md` — your ≤200-word authentication-versus-brand explanation
- [ ] `evidence/lab2-verdict-memo.md` — completed memo with five evidence-cited reasons
- [ ] Screenshot description of the parseEmail output showing `spfDomain` and the attachment hash together

## Pitfall Trap

> [!PITFALL] **Pitfall Trap — The Green Checkmarks.** A student parsed the email, saw `spf: pass, dkim: pass, dmarc: pass`, and wrote "authentication passes, so this is at most suspicious — likely benign marketing mail with an aggressive tone." The mistake is treating the auth trio as a *reputation score* rather than what it is: a set of cryptographic statements about one specific domain. Read the JSON again: every pass is bound to `spfDomain: phishexample.net`. The brand in the display name is not a party to any of those signatures. The student's second error followed from the first: because the verdict felt soft, the containment section said "monitor only." The URL (`account-verify.phishexample.net`) and the double-extension attachment (`secure-login.png.bin`, generic `application/octet-stream` MIME) were already sitting in the output — hard anchors that justify `malicious` regardless of how the auth trio scores. When your verdict and your evidence disagree, the verdict loses.

## Stretch Goals

- :::deep-dive
  Draft the SPF record and DMARC policy the attacker would need for this campaign to pass (as a `dns`-style comment block in your evidence notes), then write 100 words on what a *defender's* DMARC `p=reject` on the real brand would and would not have prevented here.
  :::
- Author a `DetectionRule` whose `pattern` matches `header.d=phishexample.net` in raw mail logs and run it over a paste of the eml's `Authentication-Results` line using `runDetections`. This is your first cross-module rule — Lab 5 makes it official.
- Environment C: on any VM, use `dig txt phishexample.net` and observe what comes back (likely nothing — the domain is synthetic); write one paragraph contrasting synthetic lab IOCs with live OSINT, and why blocklists from labs must never be published.

## Rubric

| Criterion | Beginning | Proficient | Exemplary |
|---|---|---|---|
| Technical accuracy | Calls the mail "benign" because auth passed | Verdict `malicious` with `spfDomain` gap correctly explained | Explains why DMARC alignment also passes on the attacker's own domain |
| Method discipline | Parsed but never opened raw headers | Header reading before parsing; every task in order | Retyped zero IOCs; all strings copied verbatim and cross-checked with CLI |
| Communication | Memo reasons are adjectives ("looks fishy") | Five reasons, each citing a header/field/IOC | Memo reads to a non-technical manager without a single unexplained acronym |
| Judgment and safety | "Monitor only" containment | Blocklist + mailbox search mapped to IOCs | Adds do-not-publish note for synthetic IOCs and a 72-hour hunt window |
