# Module 5: Detection Engineering and Threat Hunting

**Prerequisites:** Modules 2–4 (triage, network analysis, incident response) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 3–4 hours

Here is a ghost story from real SOC life, lightly dressed up. A team wrote a rule to catch failed logins. It looked fine. It *tested* fine — on the engineer's sample, which said `Failed password for admin`. Months later an attacker ran a campaign against a different server whose log source capitalized differently: `FAILED PASSWORD for root`. The rule matched neither, because the pattern was written case-sensitively against a field that no longer said what it used to. The attack proceeded. The rule sat there, green, silent, confident, and useless. It never fired — not because the attack was clever, but because the rule matched the wrong field in the wrong case while everyone assumed someone else was checking.

Nobody had touched the rule in eight months. Nobody had fed it a fresh sample since the day it shipped. That is not a failure of intelligence; it is a failure of *engineering*. This module is about the discipline that prevents that story: treating detections as code — versioned, tested, reviewed, and retired on purpose — and, when rules inevitably miss things, hunting for threats with hypotheses instead of waiting for alerts.

## What Is Detection Engineering?

Detection engineering is the practice of designing, building, testing, and maintaining the rules and analytics that turn raw telemetry into alerts. The "engineering" half of the name is the load-bearing one: rules are software. They have bugs, they rot, they need reviews and regression tests, and they benefit from the same habits developers use — version control, code review, and automated testing.

> [!JARGON] **detection-as-code** — managing detection rules like source code: stored in a repository, changed through review, tested against known samples before deployment, and tracked with versions so any alert can be traced back to the exact rule text that produced it.

Start with the anatomy of a rule. The de facto shared language for this is Sigma — a plain-YAML rule format that dozens of products can translate — so we will describe its parts in plain words, then map each part onto the JSON your kit actually executes.

> [!TOOLBOX] **Sigma** — an open source standard (MIT-licensed) for describing detection rules in a product-neutral YAML format, with converters that compile one rule into queries for many SIEM products. Learning its anatomy transfers directly to every SIEM you will ever use.

Its sibling covers the file side of detection, and you will meet it the first time a hunt produces a suspicious binary worth describing.

> [!TOOLBOX] **YARA** — a free, open source (Apache-licensed) pattern-matching language for describing malware by textual or binary traits — strings, byte sequences, file structure — and a scanner that finds matching files. Where Sigma describes *log lines*, YARA describes *files*; the two together cover both halves of detection content.

![Figure 5.1 — Anatomy of a detection rule: identity (id, name), intent (description, severity), targeting (logsource, field, pattern), behavior (threshold, window, grouping), and meaning (tactic, techniqueId), with the recommendation as the alert's call to action. (Illustrative.)](figures/fig-5-1-rule-anatomy.png)

### Rule anatomy, in plain words, then in kit JSON

A Sigma-style rule carries roughly seven ideas. Here they are, paired with how the kit's `DetectionRule` expresses each:

| Sigma-style idea | What it means | In the kit's `DetectionRule` |
| --- | --- | --- |
| `id` | A stable identifier so alerts, tickets, and history can reference "this exact rule" | `id` (short uppercase strings like `SSH-BRUTE-001`) |
| `title` / `description` | What the rule catches and why it exists | `name` and `description` |
| `level` | How loud to scream when it fires | `severity`: `low`, `medium`, `high`, `critical` |
| `logsource` | Which log stream the rule expects | Implicit in your pipeline: which parser you feed it — `parseAuthLog`, `parseWindowsEvents`, `parseNetworkEvents` |
| `detection` / selection | The actual condition: which fields must contain what | `field` (which column to test; default `raw`) plus `pattern` (a regular expression) and optional `patternFlags` |
| `timeframe` + count | Fire only after N matches inside a time window | `threshold: { count, windowSeconds, groupBy }` — omit it and any single match fires |
| `tags` | The MITRE ATT&CK mapping that gives the alert meaning | `tactic` and `techniqueId` |
| `falsepositives` | Honest notes on what else this rule catches | `recommendation` (telling the responder how to check) plus your tuning documentation |

One structural difference matters: Sigma lets you combine multiple selections with boolean conditions, while the kit's rule tests a single pattern against a single field. That is a feature at learning scale. When a detection needs AND logic, you write the regex to express it in one pattern; when it needs OR, you write two rules or one pattern with alternation. Either way the logic lives in reviewable text you can test.

### Tuning: thresholds and allowlists

A raw pattern is a hypothesis; tuning makes it operational. Two instruments do most of the work:

**Thresholds** convert "this string appeared" into "this happened enough to matter." One failed login is Tuesday. Eight failed logins from one address inside ten minutes is a campaign. The threshold carries that domain knowledge.

**Allowlists** (a documented list of known-good values — scanner IPs, patch-management accounts, maintenance windows — that a rule explicitly exempts) keep truth from drowning in noise. The critical rule for allowlists: every entry needs a *reason* recorded next to it. "Scanner 10.22.4.9 — the vulnerability scanner, ticket CHG-1132" ages well. "That scanner IP" ages into a mystery that nobody dares remove.

## Why Rules Decay and Hunting Persists

Every rule is a bet about the future: that logs will keep looking like this, that attackers will keep behaving like that, that the field names will stay the same. All three bets fail on long enough timelines. Encoders change, log sources get upgraded and renamed, a new application floods a channel with benign events, and vendors refactor field names in a minor release. Detection teams call the result **rule decay**: rules that still run but no longer see. Decay is silent — the rule produces no error, just no alerts, which looks exactly like a peaceful network.

The second reason: rules can only catch what someone anticipated. Novel behavior — a new tool, an unusual protocol choice, an attacker using your own admin tooling against you — sails past every signature until someone writes one. Hunting exists to close that gap.

> [!JARGON] **threat hunting** — starting from a hypothesis ("if an attacker were doing X, I would see Y in my data") and searching telemetry for Y *without waiting for an alert*. Successful hunts graduate into new rules; failed hunts still pay by documenting that the technique was searched for and not found.

> [!JARGON] **hypothesis** — a falsifiable, specific claim about attacker behavior in your environment. "Something bad is happening" is a feeling; "a process named like a VNC helper running from a user-writable directory would appear in Sysmon Event ID 1" is a hypothesis you can actually test.

Hunters commonly describe three depths of search, and one framework worth knowing by reputation: a widely taught approach called PEAK, which frames a hunt as Prepare (choose the hypothesis and data), Execute (search at the right depth), Analyze (decide what you saw), and Knowledge (write it down, feed rules and playbooks). The depths, in plain words:

| Depth | What you actually do | Cost | Typical yield |
| --- | --- | --- | --- |
| Crawl | Broad, cheap, automated sweeps across all data — dashboards and aggregations ("top new binaries run this month") | Minutes, mostly machine time | Rare gems, mostly reassurance |
| Walk | A guided hypothesis with moderate depth: pull the relevant events, eyeball patterns, chase two or three threads | Hours | The daily bread of a hunting program |
| Run | Deep, expert, targeted pursuit of one specific technique with bespoke queries | Days | Low frequency, high value |

Crawl is what you build dashboards for. Run is what senior hunters do. Walk is what you, as a junior analyst building the muscle, should practice weekly — and the kit's scripting style in this book is exactly walk-shaped.

> [!KEY] **Key Concept — Rules are the memory; hunting is the curiosity.** A detection rule is a hypothesis that graduated into automation. Hunting is how new hypotheses are born. A SOC with only rules goes blind to novelty; a SOC with only hunting has no memory. You are training both.

## When to Build, Buy, or Tune

Nobody writes every rule from scratch, and nobody should. The honest decision table:

| Situation | Best move | Why |
| --- | --- | --- |
| A technique everyone faces (brute force, web shells, ransomware staging) | **Buy/borrow**: adopt community rule sets (Sigma repositories, vendor content) | Thousands of eyes have tuned these; do not re-derive them |
| Your stack's specific quirks (that one appliance's log format, your golden images) | **Build**: a small number of precise, home-grown rules | Nobody else sees your environment's exact normal |
| A rule that fires but nobody acts on it | **Tune or retire**: add thresholds/allowlists, or delete it | An untuned rule is negative value — it trains analysts to ignore alerts |
| A threat report about an active campaign | **Build fast, then refine**: pattern first, threshold later | Speed matters during a campaign; precision comes in review |

The build-versus-buy trap is the reverse of what beginners expect: the risk is not that bought rules are bad — the risk is that they arrive *untuned for your environment* and their noise quietly trains your team to stop reading alerts. Any rule you adopt goes through the same review checklist as one you wrote.

Applied to this book's running examples, the decision table looks like this. Brute force (T1110.001): buy or borrow the base rule, then tune the threshold to your directory's lockout policy — if accounts lock at five failures, an 8-in-600-seconds threshold is already too late. New service installation (T1569.002): build, because the *right* threshold depends entirely on how often your software teams legitimately install services, which only your baseline knows. Backdoored remote-access tooling (the Module 5 simulation): build fast during a campaign, with the intention of refining the pattern in review. Your estate's golden images: build, always — no external ruleset knows what your servers are allowed to run.

## How to Write, Test, and Ship a Rule

Here is the full lifecycle, with runnable code at every step. The scenario: a threat report describes attackers installing persistence via new Windows services, and you decide the SOC needs its own rule for it.

> [!KEY] **Key Concept — Every rule is a hypothesis wearing a regex.** The pattern is the smallest part of a rule. The hypothesis ("attackers installing services from writable directories are doing persistence, and we want one look at each") determines everything else: which field, which threshold, which severity, which recommendation. Write the hypothesis sentence first; if you cannot, you are not ready to write the pattern.

### Step 1: from threat report to rule

You extract the *behavior* — a new service installation (Windows Event ID 7045, logged by the Service Control Manager) — and write it as a kit rule in version-controlled JSON:

```json
[
  {
    "id": "WIN-SVC-7045-001",
    "name": "New service installation (Event 7045)",
    "description": "A new Windows service was installed. Attackers abuse service creation for persistence and remote execution; administrators do it for software rollouts. Every hit needs a human check against the software inventory.",
    "severity": "medium",
    "tactic": "Persistence",
    "techniqueId": "T1569.002",
    "field": "EventID",
    "pattern": "^7045$",
    "patternFlags": "i",
    "recommendation": "Read the service name and binary path from the same event. Known software and standard paths: close as expected. Unknown binary under a user-writable directory: raise to high, hash the binary, and open a case."
  },
  {
    "id": "SSH-BRUTE-001",
    "name": "SSH credential brute force",
    "description": "Eight or more failed SSH password attempts from one source IP within ten minutes. A burst with no success is still worth recording; a success after the burst is a compromise.",
    "severity": "high",
    "tactic": "Credential Access",
    "techniqueId": "T1110.001",
    "field": "raw",
    "pattern": "Failed password for",
    "patternFlags": "i",
    "threshold": { "count": 8, "windowSeconds": 600, "groupBy": "src_ip" },
    "recommendation": "Check whether any later attempt from this source succeeded. If yes, treat as compromise, not noise, and hand to the IR process."
  }
]
```

Look at what each field *does*, because this is the anatomy from the What section made concrete. The 7045 rule has **no threshold**: any single new service installation is inherently worth one look, so one match fires. The brute-force rule has a threshold — it only fires after 8 matching events grouped by `src_ip` within 600 seconds — because one failed login must not page anyone. Note the field choices too: `EventID` targets a precise, normalized column, while `raw` targets the whole line where no better column exists. Precise fields are always preferable when the parser provides them.

### Step 2: load with validation — bad rules die at the door

`loadRules` refuses malformed rules and *tells you why*. Make failure loud in your pipeline:

```ts
import { loadRules, parseWindowsEvents, runDetections, attack } from 'sentinel-triage-kit';
import { readFileSync } from 'node:fs';

// 1. Load rules with validation — bad rules must die here, not in production
let rules;
try {
  rules = loadRules(readFileSync('rules/monitoring-rules.json', 'utf-8'));
  console.log(`Loaded ${rules.length} valid rules`);
} catch (err) {
  console.error(`Rule validation failed: ${(err as Error).message}`);
  process.exit(1);
}

// 2. Prove the ATT&CK mapping resolves before the rule ever ships
const mapped = attack('T1110.001');
if (mapped === undefined) {
  console.error('T1110.001 did not resolve — fix the techniqueId before merging');
  process.exit(1);
}
console.log(`Mapping check: ${mapped.name} — ${mapped.tactic} — ${mapped.url}`);

// 3. Show what a broken rule looks like, on purpose, so the error message is familiar
const broken = JSON.stringify([
  {
    id: 'BROKEN-001',
    name: 'Missing pattern',
    description: 'This rule has no pattern, so loadRules must refuse it.',
    severity: 'high',
    tactic: 'Execution',
    techniqueId: 'T1059',
  },
]);
try {
  loadRules(broken);
  console.log('Wait — a rule with no pattern loaded? That is a kit bug worth reporting.');
} catch (err) {
  console.error(`As expected, loadRules rejected it: ${(err as Error).message}`);
}

// 4. Run detections over Windows event telemetry
const events = parseWindowsEvents(
  readFileSync('samples/unit42-sysmon.jsonl', 'utf-8'),
  'hr-laptop-07 sysmon export',
);
const findings = runDetections(events, rules);
for (const f of findings) {
  console.log(`[${f.severity}] ${f.name} — ${f.count} event(s), technique ${f.techniqueId}`);
  console.log(`   exemplar: ${f.exemplar.slice(0, 100)}`);
}
```

Two habits in that snippet are career-grade. First, the `attack()` check: a `techniqueId` is just a string until you prove it resolves to a real technique — a typo like `T1110.oo1` would otherwise live silently in your ruleset for a year. Second, the deliberate broken rule: run it once, *read* the validation error, and you will recognize it instantly the day a colleague's commit breaks the build.

### Step 3: test against golden samples

> [!JARGON] **golden sample** — a small, permanently kept set of labeled events where the right answer is already known: "this file must produce exactly these findings." Rules run against golden samples on every change, so a decay or a regression fails loudly instead of silently.

```ts
import { loadRules, parseWindowsEvents, runDetections } from 'sentinel-triage-kit';
import { readFileSync } from 'node:fs';

const rules = loadRules(readFileSync('rules/vnc-backdoor.json', 'utf-8'));
const events = parseWindowsEvents(
  readFileSync('samples/unit42-sysmon.jsonl', 'utf-8'),
  'golden sample — expected: one WIN-VNC-BACKDOOR-001 finding',
);

const findings = runDetections(events, rules);
const hit = findings.find((f) => f.ruleId === 'WIN-VNC-BACKDOOR-001');

if (hit === undefined) {
  console.error('GOLDEN SAMPLE FAILED — the VNC rule did not fire on the sample it was built for');
  process.exit(1);
}
if (hit.severity !== 'critical' || hit.techniqueId !== 'T1204.002') {
  console.error('GOLDEN SAMPLE FAILED — fired, but severity or technique mapping drifted');
  process.exit(1);
}
console.log(`Golden sample passed: ${hit.name} fired with ${hit.count} event(s)`);
```

The second check in that snippet — severity and technique drift — catches a subtle failure mode: the rule still fires, but someone changed the mapping and now the alert lands in the wrong queue with the wrong playbook attached.

### Step 4: budget the false positives

> [!JARGON] **false positive** — an alert that fires on benign activity. The opposite (missed malicious activity) is a **false negative**. Every rule has some of both; engineering means choosing which one you can afford and measuring it.

A **false-positive budget** turns that choice into arithmetic. If your team can genuinely process about 120 alerts a day with care, and a rule fires 150 times a day with 95 percent of them benign, that rule is not "mostly right" — it is consuming your entire budget and training analysts to skim. Track, per rule, its daily fire count and its confirmed-benign percentage, and treat any rule above roughly 20 percent benign as *in tuning*, not in production. The budget is also why the 7045 rule above is `medium`: new service installations happen legitimately in every estate, so the rule is built to be looked at, not to panic anyone.

### Step 5: the rule review checklist

Before any rule merges, a reviewer walks this list:

1. Does the description say what the rule catches *and why that matters*?
2. Is the pattern anchored where it should be (`^`, `$`), and does it avoid runaway wildcards?
3. Is the field the most precise column the parser provides, or a shortcut to `raw`?
4. If a threshold exists, is `groupBy` the right identity (source IP? account? host)?
5. Does `attack(techniqueId)` resolve, and does the tactic match the technique?
6. Has the rule run against a golden sample, in CI, in this commit?
7. Is there a documented false-positive estimate from a real replay window?
8. Does the recommendation name the *next physical action* for the responder?
9. Is there an allowlist entry pending, and does each entry carry a reason and a review date?
10. Is there a retirement plan — a date or condition after which someone re-evaluates this rule?

Question 10 is the one everyone skips. Put a review date in the rule's description; future-you will be grateful.

One last habit completes the engineering picture: write rule changes like code changes. Every edit lands as a commit whose message says what changed and why ("raise brute-force threshold 5→8: directory lockout fires at 5, we were only seeing lockout noise"), and every merge is reviewed by someone who did not write the pattern. Six months later, when an auditor asks why a rule loosened, the answer is a commit hash instead of a shrug — which is the whole promise of detection-as-code.

> [!PITFALL] **Pitfall Trap — Overfitting to one sample.** A rule written to match one captured event — full command line, exact paths, exact spelling — will score a perfect hit rate on that sample and a zero hit rate on the very next campaign, which will differ in one meaningless character. Write the pattern at the level of *behavior* (the binary name, the directory trait, the flag combination), test on the golden sample, then deliberately mutate the sample — rename, re-path, re-case — and check the rule still fires.

> [!PITFALL] **Pitfall Trap — Unbounded patterns.** A regex like `.*failed.*password.*` feels flexible and behaves catastrophically: unanchored `.*` makes the engine retry matches across every position of every line, and nested quantifiers can explode into minutes of CPU per event — an accidental denial-of-service against your own SIEM. Anchor both ends where possible, prefer narrow character classes (`[A-Za-z0-9_-]+`) over `.*`, bound repetitions (`.{0,40}`), and test patterns against your largest real file before shipping, watching the runtime.

:::deep-dive
**Why nested quantifiers explode.** A regular-expression engine tries match positions left to right. With a pattern like `(a+)+b` against a long string of `a`s, every starting position multiplies with every way of partitioning the `a`-runs into groups — the work grows exponentially, a phenomenon with a name: catastrophic backtracking. You do not need the theory; you need the three habits that prevent it. Anchor (`^`), bound (`.{0,40}` instead of `.*`), and narrow (`[0-9a-f]{64}` for a hash rather than `\S+`). If a pattern must be loose, gate it behind a threshold so the engine pays the cost only on lines worth paying for.
:::

> [!CARTOON] **Cartoon — The Rule That Cried Wolf, Then Retired Quietly.** A smoke alarm taped over a toaster fires constantly until someone yanks its battery; in the corner, a real fire starts unnoticed. Caption lesson: an untuned rule does not just waste attention — it actively teaches your team to ignore the class of alert it belongs to.
>
> ![Cartoon — The Rule That Cried Wolf, Then Retired Quietly.](figures/cartoon-5-rule-breaks.png)

## Four Misconceptions About Detection Rules

1. **"More rules means more security."** Rule count measures effort, not coverage. Forty tuned rules with honest thresholds beat four hundred noisy ones, because analysts still have finite attention.
2. **"A rule that never fires is fine."** A rule that never fires is *unverified* — you do not know whether your network is quiet or your pattern is broken. Only golden samples and periodic replays can tell those apart.
3. **"Hunting is a senior-only activity."** The crawl-walk-run ladder exists precisely so juniors can start at crawl with dashboards and simple scripted sweeps — like the ones in Module 3.
4. **"Buying a rules feed means detection is done."** Adopted content still needs your baseline, your allowlists, and your review checklist — every one of its rules, on arrival.

## Your Practice Path

1. Pick one technique from Appendix A and write its rule from scratch: JSON, golden sample, `attack()` check, review checklist — all ten questions.
2. Replay a full sample file through `runDetections` and hand-compute one threshold case (which 8 events grouped by which key fired first) to build intuition for windowing.
3. Adopt one community rule (Sigma format), translate it to the kit schema, and document every tuning decision you had to make — the translation friction is the lesson.
4. Schedule a monthly "decay check": re-run every golden sample, and re-run one real replay file per rule.

:::simulation
**Goal:** author and validate a rule for `samples/unit42-sysmon.jsonl` — a backdoored remote-access pattern in the style of a documented VNC campaign, with the fully synthetic binary name `uvnc_helper.exe`.

The sample is *sample data*: JSON Lines of Sysmon-style Windows events, each with `EventID` and `Channel` plus normalized lowercase fields (`image`, `parent_image`, `command_line`, `query`, `destination_ip`). The behavior to catch: a remote-access helper executing from a user-writable directory (user execution of a malicious file, T1204.002), then spawning system commands through a shell.

1. Save this rule set as `rules/vnc-backdoor.json`:

```json
[
  {
    "id": "WIN-VNC-BACKDOOR-001",
    "name": "VNC helper executable outside Program Files",
    "description": "A remote-access binary named uvnc_helper.exe running from a user-writable directory. Mimics legitimate UltraVNC helper naming; matches the backdoored remote-access-tool delivery pattern (user execution, T1204.002).",
    "severity": "critical",
    "tactic": "Execution",
    "techniqueId": "T1204.002",
    "field": "image",
    "pattern": "uvnc_helper\\.exe",
    "patternFlags": "i",
    "recommendation": "Isolate the host, hash the binary, and collect the full process tree: parent image, command line, plus Sysmon Event ID 22 DNS queries and Event ID 3 network connections made by the same process."
  },
  {
    "id": "WIN-VNC-BACKDOOR-002",
    "name": "Shell spawned by the VNC helper process",
    "description": "A command interpreter (cmd.exe or powershell.exe) whose parent is uvnc_helper.exe — the backdoor driving system commands through a remote-access process.",
    "severity": "high",
    "tactic": "Execution",
    "techniqueId": "T1059",
    "field": "parent_image",
    "pattern": "uvnc_helper\\.exe",
    "patternFlags": "i",
    "recommendation": "Capture the child command line from Event ID 1 and timeline it against DNS and network events from the same process."
  }
]
```

2. Load and verify, exactly as the module taught:

```ts
import { loadRules, attack } from 'sentinel-triage-kit';
import { readFileSync } from 'node:fs';

const rules = loadRules(readFileSync('rules/vnc-backdoor.json', 'utf-8'));
console.log(`Loaded ${rules.length} rules`);
for (const r of rules) {
  const m = attack(r.techniqueId);
  console.log(`${r.id} -> ${m ? `${m.name} (${m.tactic})` : 'UNMAPPED — fix before shipping'}`);
}
```

3. Run the golden-sample snippet from Step 3 of the How section. Both rules should fire on the sample's process tree; `WIN-VNC-BACKDOOR-001` must fire with severity `critical`.
4. Overfit check — mutate the sample: copy one process-create line into a scratch file, change the path from a user directory to `C:\Program Files\` and the name to `uvnc_helper_x2.exe`, and reason about which mutation *should* still fire (the name trait) and which should not (the directory trait), then verify against the real output.
5. Close by writing the two-line hunt note: the hypothesis you started from, and whether the data confirmed it. If it did, congratulations — you have written your first graduated rule.
:::
