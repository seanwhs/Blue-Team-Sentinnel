# Module 2: Phishing and Email Forensics

**Prerequisites:** `module-0-foundations` · `module-1-triage-basics` · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 5–6 hours

Tuesday, 09:15, Meridian Parcel. Two reports land in the SOC mailbox ninety seconds apart, all of it synthetic *sample data* for our fictional company. The first comes from an analyst in finance: an email that looks exactly like a billing notice from "StreamFlix" — a global streaming brand — telling her the card on file was declined and her membership dies in 24 hours unless she updates payment details on a linked page. She did not click. The second comes from HR: a recruiter offering a "USD 150,000 remote contracts role" with an onboarding form attached. Two completely different lures, aimed at two completely different departments.

Here is the part that makes this a SOC story and not two support tickets. When the analyst on duty extracts the sending domains from both emails, they are **the same domain**: `phishexample.net` — a domain registered eleven days ago, with nothing in it but the infrastructure to be someone else. Different lure, different department, same attacker. Treating these as isolated one-offs would have missed the correlation that makes them worth blocking as a single campaign — and that is precisely the skill this module builds: reading an email the way a forensic examiner reads it, extracting the facts a gateway filter never sees, and writing the verdict that gets the campaign blocked.

## What Is Inside a Suspicious Email?

An email is a letter in an envelope with an unusually honest paper trail. To analyze one, you need to know its three layers: the headers, the authentication verdicts, and the body with its attachments.

### The Header Trio: From, Return-Path, Reply-To

Three header fields describe "who sent this," and they answer three different questions — the gap between them is where spoofing lives:

- **`From:`** — what the *recipient sees* as the sender, including the display name. This is pure decoration: anyone can write `From: "StreamFlix Billing" <support@anything.they.like>` because the display name is not verified by anything.
- **`Return-Path:`** (also called the envelope sender or bounce address) — where undeliverable mail would be returned. It is set by the *sending mail server*, not by the email client, so it reflects the machine that actually pushed the message into the mail system. This is the address that SPF (below) actually checks.
- **`Reply-To:`** — where your reply goes *if the sender chose to override it*. A message can claim to come from one brand and collect your reply at a completely different mailbox. Phishers love this: even a cautious user who clicks "reply" and squints at the address may be replying straight to the attacker.

The honest summary: `From` is what the attacker wants you to believe, `Return-Path` is what the infrastructure says, and `Reply-To` is where your trust is actually redirected. When those three disagree, you have a finding before you even read the body.

### Authentication Results: SPF, DKIM, and DMARC

Because spoofing is trivial, the email world built three verification mechanisms. They get explained in jargon; here is the plain version.

> [!JARGON] **SPF (Sender Policy Framework)** — a DNS record a domain publishes listing which mail servers are *allowed* to send mail claiming to be from it. Receiving servers check whether the message's actual sending server (the one behind the Return-Path) is on that list. Result: pass, fail, softfail (suspicious but not certain), or none (the domain publishes no policy at all).

> [!JARGON] **DKIM (DomainKeys Identified Mail)** — a cryptographic signature added by the sending server, like a wax seal: the receiving server looks up the sender domain's public key and verifies the message was not altered in transit and really came from a server holding that domain's key. Result: pass, fail, or none.

> [!JARGON] **DMARC (Domain-based Message Authentication, Reporting, and Conformance)** — the policy layer on top: the *visible From:* domain declares what receivers should do when SPF and DKIM fail — nothing, quarantine, or reject — and asks for reports. DMARC is the check that ties the pretty display domain to the verified infrastructure.

These three produce a verdict line every modern mailbox system stamps onto the message: the `Authentication-Results:` header. Reading it is one of your core triage moves.

> [!KEY] **Key Concept — Auth-pass does not mean brand-real.** This is the single most valuable insight in email forensics, so read it twice: **SPF, DKIM, and DMARC verify that the *sending domain* configured its infrastructure correctly — they say nothing about whether the sender is the brand it claims to be.** An attacker who owns `phishexample.net` can pass SPF for `phishexample.net` all day long, because they legitimately control that domain. The check that would catch them — DMARC alignment with the *impersonated* brand's domain — fails instead, which is exactly what you look for. "spf=pass" appearing in a header is not evidence of legitimacy; it is evidence that *someone* owns the domain that passed. The display name is the claim; the authenticated domain is the fact. Never confuse the two.

### MIME: How Bodies and Attachments Are Packed

> [!JARGON] **MIME (Multipurpose Internet Mail Extensions)** — the packaging standard that lets email carry more than plain ASCII text: HTML bodies, attachments, alternative formats, and multiple character sets. A MIME email is a sequence of labeled parts stitched together by a `boundary` string, each part declaring what it is (`Content-Type`) and how it was encoded (`Content-Transfer-Encoding`).

Two MIME facts do most forensic work. First, **an email can look different to different readers**: the HTML part may show a lovely branded button while the plain-text part quietly says something else — attackers show security tools a harmless plain-text part and humans a malicious HTML part (or vice versa). Always read *both*. Second, **attachments are just encoded blocks** — base64 text that decodes back into a file. They are never "opened" by your analysis tools; they are extracted, hashed, and examined as inert objects.

![Figure 2.1 — The email authentication flow: the sending server's DNS records (SPF, DKIM, DMARC) are checked by the receiving gateway, which stamps Authentication-Results onto the delivered message.](figures/fig-2-1-email-auth-flow.png)

### A Compact Annotated Sample

Here is a complete, synthetic `.eml` showing the anatomy in one glance — fictional brand "StreamFlix," fictional recipient domain, attacker-owned `phishexample.net`:

```eml
Delivered-To: j.tan@meridianparcel.example
Received: from mail.phishexample.net (unknown [203.0.113.77])
    by mx.meridianparcel.example with ESMTPS id 4Kx9p2qW
    for <j.tan@meridianparcel.example>; Sat, 14 Mar 2026 08:47:12 +0000
Authentication-Results: mx.meridianparcel.example;
    spf=pass smtp.mailfrom=phishexample.net;
    dkim=none;
    dmarc=fail (p=quarantine) header.from=streamflix-accounts.net
From: "StreamFlix Billing" <support@phishexample.net>
Reply-To: billing-support@phishexample.net
Return-Path: <bounce@phishexample.net>
To: j.tan@meridianparcel.example
Subject: Payment declined - update your billing details within 24 hours
Date: Sat, 14 Mar 2026 08:47:10 +0000
MIME-Version: 1.0
Content-Type: multipart/mixed; boundary="====mix2026===="

--====mix2026====
Content-Type: text/plain; charset=utf-8

Your payment method was declined. Update your card to keep your
membership active.

--====mix2026====
Content-Type: text/html; charset=utf-8
Content-Transfer-Encoding: quoted-printable

<html><body><p>Hi Jenny,</p><p>Your StreamFlix payment method was
declined. Update your card within 24 hours:</p>
<p><a href=3D"https://secure-login.phishexample.net/renew?u=3Djtan">
Update payment method</a></p><p>The StreamFlix Team</p></body></html>

--====mix2026====
Content-Type: application/pdf; name="invoice-88412.pdf"
Content-Transfer-Encoding: base64
Content-Disposition: attachment; filename="invoice-88412.pdf"

JVBERi0xLjQKJcOkw7zDtsOfCjEgMCBvYmoKPDwvVHlwZS9DYXRhbG9nL1BhZ2Vz
IDIgMCBSPj4KZW5kb2JqCg==
--====mix2026====--
```

Walk it as an examiner would:

- **Line 2, `Received:`** — the first hop into the recipient's infrastructure came from IP `203.0.113.77` claiming to be `mail.phishexample.net`. Every `Received:` header is appended top-down as the message travels, so the *bottom-most* one is closest to the true origin.
- **`Authentication-Results:`** — the story of this whole chapter in three lines: `spf=pass` for `phishexample.net` (the attacker owns that domain and configured it correctly — the pass proves *their* setup, not the brand), `dkim=none` (no signature at all), and `dmarc=fail` for the impersonated domain `streamflix-accounts.net` — the branding claim does not align with the verified infrastructure.
- **`From:`** — display name "StreamFlix Billing" over an address at `phishexample.net`. Claim versus fact, one line apart.
- **`Reply-To:`** — replies would go to `billing-support@phishexample.net`, still attacker-controlled; the mismatch to check is *between the domains*, not just the address.
- **Two body parts** — the plain-text part is bland and link-free; the HTML part carries the malicious link (the `=3D` is quoted-printable encoding for `=` — CyberChef unwraps it in one click).
- **Attachment** — an "invoice" PDF that decodes from base64 into a file; the data block is synthetic sample data for this book.

## Why Phishing Still Tops the Charts

If attackers had to choose one weapon, they would keep email, and the crime statistics agree with them. Industry breach analyses — Verizon's annual Data Breach Investigations Report has reported it for years — consistently rank phishing among the leading ways attackers get initial access into organizations (Verizon DBIR, various years). The reason is economics: a phishing campaign costs almost nothing, scales to millions of targets, and needs no vulnerability in your systems — only a moment of trust in a human being.

The highest-value variant is **BEC**.

> [!JARGON] **BEC (Business Email Compromise)** — impersonation fraud against an organization's business processes: a fake invoice from a "supplier," an "urgent gift-card purchase" from the "CEO," a payroll diversion from "HR." No malware is required — the payload is a lie — which is why BEC consistently accounts for billions of US dollars in reported annual losses in FBI IC3 crime reports, year after year.

Notice what BEC means for you as an analyst: some of the most expensive emails you will triage contain no link and no attachment. The evidence is entirely in the headers and the story. That is why this module teaches header forensics before payload analysis — the headers rarely lie, and humans often do.

> [!KEY] **Key Concept — The gateway catches most, so you are the last control.** Mail gateways filter the overwhelming majority of phishing before delivery, which is exactly why the tiny fraction that lands is dangerous: it is the selected residue — the lure the filters did not recognize. When a user reports an email that reached a mailbox, your default assumption should be that it is at least interesting, and the analysis is yours, with no filter to blame. The human is the final control layer, not the redundant one.

## When Do You Analyze Email? Gateway View versus Mailbox View

Email analysis happens at two different observation points, and knowing which one you are standing at changes what you can see and do:

- **The gateway view** (pre-delivery, on the mail security server): you see mail *in flight* — full envelope metadata, authentication verdicts, attachments, and the recipient list, often in bulk. You can act broadly: block a sender domain, quarantine a whole campaign, retro-purge a message from every mailbox that received it. This is the SOC's mail admin superpower.
- **The mailbox view** (post-delivery, what the user received): you see the message as the human saw it — rendered, clicked or not — plus mailbox rules and user reports. You act narrowly per message until you correlate.

Triage hooks worth knowing: a **user report button** (the best phish detector ever built — use it), **gateway quarantine digests** users ignore at their peril, and **SIEM alerts** when someone *does* click a link and the proxy logs the visit. When two reports arrive — as in our scenario — the mailbox view's job is to discover that they share a sender, and the gateway view's job is to nuke that sender everywhere.

## How to Dissect a Suspect Email

### Rule Zero: Handle It Safely

Before any tool runs, the handling rules — these are not optional, and Module 2's labs are graded on them:

1. **Move the `.eml` file to an isolated VM** — a disposable virtual machine with no shared clipboard, no shared folders, and a clean snapshot taken beforehand.
2. **Never click links in the original environment.** Opening the message in your own mail client, on your own machine, is how analysts become incident reports.
3. **Do not open attachments with their normal application.** A PDF belongs in a static analysis tool, not a PDF reader; a document belongs in `oletools`, not Word.
4. **Disconnect the VM's network** when you do not specifically need lookups, and re-snapshot after every suspect email.
5. **Preserve before you purge** — keep the original `.eml` with full headers before anything is deleted or quarantined; once the gateway purges a message, evidence that was never exported is evidence that no longer exists.

### Parsing with the Toolkit

The `parseEmail` function turns a raw `.eml` into a typed verdict object, and `extractIocs` pulls the indicators out for blocking and correlation. Complete, runnable snippet against the book's bundled sample:

```ts
import { readFileSync } from 'node:fs';
import { parseEmail, extractIocs } from 'sentinel-triage-kit';

const raw = readFileSync('samples/phishing-netflix.eml', 'utf8');

// 1. Header-level verdict: who claimed what, what actually authenticated.
const a = parseEmail(raw);
console.log(`Display name : ${a.displayName}`);
console.log(`From         : ${a.from}`);
console.log(`Return-Path  : ${a.returnPath}`);
console.log(`Reply-To     : ${a.replyTo ?? '(not set)'}`);
console.log(`SPF          : ${a.spf}${a.spfDomain ? ` (authenticated domain: ${a.spfDomain})` : ''}`);
console.log(`DKIM         : ${a.dkim}`);
console.log(`DMARC        : ${a.dmarc}`);
console.log(`Attachments  : ${a.attachments.length}`);
for (const att of a.attachments) {
  console.log(`  - ${att.filename} (${att.mime})${att.sha256 ? ` sha256=${att.sha256}` : ''}`);
}
console.log(`Verdict      : ${a.verdict}`);
for (const reason of a.reasons) {
  console.log(`  - ${reason}`);
}

// 2. Indicator extraction for blocking and campaign correlation.
const iocs = extractIocs(raw);
console.log(`IOCs (${iocs.length}):`);
for (const ioc of iocs) {
  console.log(`  [${ioc.kind}] ${ioc.value}`);
}
```

Run against the bundled sample, the analysis object reads like a verdict card (*illustrative output for the synthetic sample — run it and compare*): display name impersonating a streaming brand; `from` at the attacker's domain; `spf: 'pass'` with `spfDomain: 'phishexample.net'` — the pass belongs to the attacker's own infrastructure; `dkim: 'none'`; `dmarc: 'fail'` for the impersonated brand's domain; a `Reply-To` pointing back into the attacker's domain; and a `verdict` of `'malicious'` whose `reasons` array spells out the logic — display-name impersonation, authentication misalignment between the brand domain and the verified sender domain, and a reply path inside the suspicious domain. The `reasons` list is the skeleton of your case note: read it, verify each reason in the raw headers, and add what the code cannot see (context like "finance department targeted on billing day").

> [!KEY] **Key Concept — Let the machine propose, then prove it yourself.** `parseEmail` gives you a verdict and reasons, but a professional case note cites raw evidence: the exact `Authentication-Results` line, the exact `From`/`Reply-To` pair, the exact URL. Verdicts you cannot trace back to the raw message are opinions, and opinions do not survive a manager's "show me."

### Extracting and Hashing the Evidence

`extractIocs` returns a deduplicated list of indicators — IPs, domains, URLs, hashes — each with a `kind` and an optional `context` note. Those go straight into the gateway block list and the case record. For attachments, extract the raw file inside the isolated VM and hash it, so the sample can be referenced, shared, and looked up without re-sending the email:

```bash
# Inside the isolated VM, attachment extracted to the working directory:
file invoice-88412.pdf
sha256sum invoice-88412.pdf
```

The SHA-256 hash is the attachment's fingerprint — identical across every recipient of the campaign, which is how two lures from two departments become one confirmed campaign when they share a sender domain *and* an attachment hash. (The sample above carries only a tiny synthetic PDF fragment; real attachments get static analysis next, which is where the toolbox below comes in.)

### The Toolbox

> [!TOOLBOX] **oletools** — a free, open-source suite of Python tools for dissecting Microsoft Office documents (`olevba` extracts and analyzes macros; `oleid` gives a quick risk triage). When a phishing email carries a Word or Excel attachment, this is your first stop: it reads the macro source without ever executing it, and flags the API calls macro malware lives on. Note: run it in the isolated VM — it parses untrusted files, and untrusted files belong on disposable machines.

> [!TOOLBOX] **CyberChef** — the open-source (Apache 2.0) decoder workbench from Module 1, promoted here to a first-class email tool: quoted-printable unwrapping (`=3D` becomes `=`), base64 decoding of attachment blobs, URL decoding of redirect chains, and extraction of every domain with one regex recipe. The link in our sample's HTML part is unreadable until CyberChef touches it — then it confesses everything.

### Reply, Forward, and the Sideways Door

Three small habits about how people *interact* with suspect mail round out the forensic picture, because the damage often happens after delivery, in the buttons users press:

- **Never reply to probe a phish.** "Hi, is this legit?" feels safe, but it does two favors for the attacker: it routes your message to the `Reply-To` address they control, and it confirms a real human reads that mailbox — which upgrades you from "sprayed address" to "verified target" in their tracking sheet. Your reply is reconnaissance *for* them.
- **Forward as attachment, not inline.** When a user sends a suspect email to the SOC, an inline forward rewrites the headers — the message arrives wrapped in a new envelope from your own domain, and the original `Authentication-Results` and `Received` chain may be stripped or buried. The right reflex is "forward as attachment" (or submit via the report button), which ships the untouched original so `parseEmail` sees the attacker's headers, not the forwarder's.
- **Watch the sideways door.** Phishers also work *inside* threads: an attacker who has compromised one mailbox sometimes replies to an old, legitimate conversation, so the message inherits genuine history and a trusted context. A familiar thread with one new, slightly "off" participant or one new link is a classic BEC move — headers from real people, payload from the attacker.

Notice the pattern across all three: every one is a header-level fact (`Reply-To`, message format, thread participants) dressed up as a user-interface habit. That is the promise of this module in miniature — once you read headers fluently, even the workflow choices around an email become security decisions.

### Escalation and Takedown

Once your verdict is "malicious," the work moves from analysis to action, in this order:

1. **Submit the case** with the full header analysis, verdict, and IOC list — not just "user reported phish."
2. **Gateway actions:** block the sender domain and IP, then retroactively search and purge the message from all mailboxes that received it (both lures, all departments — remember, one campaign).
3. **Hunt for clicks:** check proxy and DNS logs for anyone who visited the phishexample.net link. A click changes the case from "phishing blocked" to "possible credential compromise," which changes the SLA (Module 1's table).
4. **External reporting:** notify the impersonated brand's abuse/security contact (they run active takedown programs), report the domain to its registrar's abuse channel, and file with your national CERT — readers in Singapore would use SingCERT; most regions have an equivalent.
5. **User follow-up:** thank the reporters by name. Reporting rates go up when reports are acknowledged, and reporting rates are a security control you influence directly.

One privacy note worth a habit: mailbox data can contain personal information (Singapore readers: PDPA-regulated). Scope what you collect to what the investigation needs, and quote the minimal excerpt in case notes.

> [!PITFALL] **Pitfall Trap — Trusting the display name.** The display name is a string the sender typed; it has the evidentiary weight of a name tag at a costume party. "StreamFlix Billing," "Microsoft Security," "HR — Internal," even your CEO's name — all free to type, none verified. The habit that saves you: for every email, mentally replace the display name with the actual domain in the `From`/`Return-Path` address, and ask whether *that* domain has any business writing to you. An email "from StreamFlix" sent by `phishexample.net` is from phishexample.net, full stop. Analysts who internalize this one reflex stop a remarkable fraction of BEC before it starts.

> [!PITFALL] **Pitfall Trap — Detonating links on your production machine.** "I'll just check where the link goes" — clicked in the analyst's own browser, on the corporate network, logged into their real work accounts — is a self-inflicted incident with a long, sad case report. URL investigation happens in the isolated VM, or better, through *passive* means first: the URL's domain can be judged from headers and reputation lookups without ever loading the page, and if a detonation is genuinely needed, it happens in a disposable browser environment made for that purpose. The link has no feelings; do not feel obliged to give it your home IP address and your logged-in sessions.

![Cartoon — The Phish Hook.](figures/cartoon-2-phish-hook.png)

> [!CARTOON] **Cartoon — The Phish Hook.** A fish labeled "L1 Analyst" eyes a worm labeled "spf=pass" on a hook labeled "URGENT — Your Account" — while beneath the waterline, the rest of the hook reads "phishexample.net." The lesson is the module's key insight drawn in ink: authentication can pass for the attacker's domain, so read the whole hook before you bite.

## Simulation: Two Lures, One Campaign — End-to-End

You will now work the book's bundled scenario end to end: `samples/phishing-netflix.eml`, the synthetic streaming-brand billing lure from our story (fictionalized brand, synthetic domains, sample-data artifacts throughout). The goal is not just to run the tools but to produce the artifact your role exists to produce: a **verdict with a rationale**.

**Step 1 — Safe setup.** Boot the isolated VM, revert to the clean snapshot, copy in the `.eml`, and work offline. Confirm you are on the VM before anything else; the file never opens in a real mail client.

**Step 2 — Header verdict.** Run the CLI for the fast pass:

```bash
node dist/cli.js email --input samples/phishing-netflix.eml
```

Then the code pass, so the analysis is reproducible and extensible — this is the complete script, importing `parseEmail` and `extractIocs` from the toolkit:

```ts
import { readFileSync } from 'node:fs';
import { parseEmail, extractIocs } from 'sentinel-triage-kit';

const raw = readFileSync('samples/phishing-netflix.eml', 'utf8');
const a = parseEmail(raw);
console.log(`Verdict: ${a.verdict}`);
for (const reason of a.reasons) console.log(` - ${reason}`);
console.log(`SPF ${a.spf} for ${a.spfDomain ?? 'n/a'} | DKIM ${a.dkim} | DMARC ${a.dmarc}`);
console.log(`From "${a.displayName}" <${a.from}> | Reply-To: ${a.replyTo ?? 'none'} | Return-Path: ${a.returnPath}`);
for (const ioc of extractIocs(raw)) console.log(`[${ioc.kind}] ${ioc.value}`);
```

**Step 3 — Payload pass.** Extract the attachment (if the sample run shows one), hash it with `sha256sum`, and put any URLs through CyberChef's URL-decode to expose the redirect chain — in the VM, with the network disconnected, reading rather than browsing.

**Step 4 — Correlate.** Compare the IOC list against the second lure in our story (the fake job offer from HR): same sending domain `phishexample.net`, same brand-impersonation pattern in the display name, different pretext. Two unrelated "one-off spam emails" are now one campaign with a target list.

**Step 5 — Write the verdict rationale.** Here is a model answer for the billing lure — the structure matters more than the exact words, and your workbook rubric grades the structure:

> **Verdict: malicious — credential-harvesting phishing (campaign, not one-off).**
> **Identity:** Display name "StreamFlix Billing" impersonates a global streaming brand, while the actual sending address and Reply-To resolve to the attacker-controlled domain `phishexample.net` (registered [N] days ago per sample metadata). This is display-name impersonation: the claim and the infrastructure disagree.
> **Authentication:** `Authentication-Results` shows `spf=pass` for `phishexample.net` — which authenticates only the attacker's own domain configuration and carries no weight toward the brand claim — with `dkim=none` and `dmarc=fail` for the impersonated domain. Auth-pass does not mean brand-real; the misalignment between the verified domain and the displayed brand is itself a finding.
> **Payload:** The HTML body embeds a link to a credential-update page on the attacker's domain, wrapped in urgency ("within 24 hours") — the classic pressure pattern that aims the victim past their own skepticism. The attachment is an "invoice" PDF for static review (hash recorded; macro/document analysis pending if a fuller sample is obtained).
> **Correlation:** The sender domain matches the fake job-offer email reported by HR the same morning — two lures, one campaign, targeted at two departments.
> **Recommended actions:** block `phishexample.net` and the sending IP at the gateway; purge both messages from all mailboxes; hunt proxy/DNS logs for visits to the renewal URL; notify the impersonated brand's abuse contact, the registrar, and the national CERT; acknowledge both reporters by name.

Notice every claim in that rationale points at raw evidence, the one unverifiable claim ("brand is real?") is deliberately never made, and the actions are ordered from stop-the-bleeding to long-term intel. That is a junior analyst writing like a professional — and it is exactly the deliverable the workbook lab for this module asks you to reproduce on a second sample, unassisted.

From here the attacker stops mailing you and starts talking over the wire: Module 3 picks up the packet trail, where Wireshark and Zeek show you what this campaign's infrastructure does once someone clicks.
