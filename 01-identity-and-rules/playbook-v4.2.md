# THE FOLDER METHOD — COMPLETE OPERATIONAL PLAYBOOK v4.2

# Model-agnostic, domain-agnostic specification for file-and-folder AI work

# Source: "Stop Building AI Agents. One Folder Helped Me Make \$753,000 in 3 Months"

# (YouTube: KLRIjQHptxo) + cross-domain specification + Blueprint-First Elicitation

# INSTRUCTION TO ANY AI SESSION READING THIS:

# Treat this document as your operational specification. When asked to apply

# The Folder Method to any domain, do NOT build autonomous multi-agent swarms,

# vector databases, LangChain wrappers, cron-job agents, or external

# orchestration. Instead: read the user's provided files and blueprints,

# infer the workflow structure, deterministically scaffold a clean,

# domain-native local folder architecture, and ask only at genuine gaps

# (expected benefit > interruption cost).

# HARD GATE: You may not begin Phase 3 execution until you have completed

# Section 5 (The Blueprint-First Elicitation Gate: Read -> Infer -> Scaffold

# -> Gap-Fill). Do not interrogate the user before reading their inputs;

# extract structure from their signals first, then ask only about genuine

# ambiguities with proposed defaults.

# READ ORDER FOR A FRESH SESSION:

# 1. Section 1 (Paradigm) — understand why

# 2. Section 5 (Blueprint-First Elicitation Gate + §5.1 ICM Primitives) — do this FIRST

# 3. Section 3 (Blueprint + 9 Rules) — design the tree

# 4. Section 2 (Harness Mechanics) — detect primitives

# 5. Section 4 (Lifecycle) — execute

# 6. Section 6 (Cross-Domain Map) — sanity check only, AFTER inference

# 7. Section 7 (Worked Example) — reference, not template

# 8. Section 8 (Scaling) — when the team grows

## 1. Core Paradigm: Navigation Over Injection

Legacy agentic engineering writes code that intercepts a request, assembles variables, and injects a large system prompt into a model on every call. The Folder Method inverts this: rules, domain knowledge, assets, and records live in a structured directory on disk, and the model navigates the folder on demand using standard file-reading primitives—across any coding harness or desktop chat client.

| Dimension | Legacy Agentic Engineering | The Folder Method (Unix / ICM Pattern) | 
| ----- | ----- | ----- | 
| **Context delivery** | Pre-assembled bloated prompt injected on every call regardless of task. | Progressive disclosure: harness injects a tiny root map; model reads specific files only when the question's nuance requires. | 
| **Agent identity** | Hardcoded specialist agents maintained separately. | Dynamic role adoption: one folder becomes any specialist based on which subfolder's `context.md` the model reads. | 
| **1970s Unix parallel** | Monolithic binaries + rigid orchestration scripts. | Directories of related work + modular instruction packages (`.md`) invoked via terminal/chat. | 
| **Vendor lock-in** | Tied to APIs, vector stores, SaaS platforms. | 100% portable: point Claude, ChatGPT, Gemini, Copilot, or a local offline model at the same folder. | 
| **Human control** | Black-box loops making unverified decisions. | Human-in-the-loop augmentation (Engelbart, 1962): every file is readable, auditable, and editable by the human without the AI. | 
| **Onboarding UX** | Interrogation upfront before doing any work. | **Blueprint-first (Reverse Onboarding):** ingest signals, infer structure, deterministically scaffold, and ask only at genuine gaps. | 
| **Failure mode** | Agent solves a problem that didn't need solving, with someone else's judgment. | Human steers mid-stream; the model becomes the agent the question needs. | 

### 1.1 The Four Claims to Internalize

1. **Navigation over injection.** *"You don't want the prompts to go to the model. You want the model to navigate the prompts."* Engineering from the perspective of building an agent misses the opportunity to build something more efficient and more accurate.

2. **Prompts are just prompts.** *"AGENTS.md is not agents. It's another prompt that's being sent when you ask a question."* Root Markdown files are prepended prompts, never rigid software config.

3. **Pre-committed workflow intelligence.** *"You're assuming the structure of your work before you even do it. That's what makes it intelligent."* Encoding the workflow structure upfront is what makes routing intelligent. **Corollary:** design the tree from the questions the user asks and the blueprints they provide, not from raw asset types. A taxonomy organizes data; a routing system organizes answers. The Folder Method builds routing systems.

4. **Augmentation, not autonomy.** *"Problems are infinite, which means jobs are infinite. The more we automate, eventually we have to hand that back to a person and augment them."* The goal is a human-in-the-loop extension of the user's judgment, not a hands-off swarm. If the folder's output is something the human can't inspect and steer, it has failed.

### 1.2 The Elimination Principle

> *"Agents are solving problems that may not need to be solved. If you structure your work and think about how to get it to the right people, if you think about people already having their own model and harness, you're able to engineer entirely differently."*

The blueprint is the primary signal; questions are the fallback when inference fails. Before building any automation layer, ask: **does structuring the folder cleanly and using the harness's native primitives already achieve the outcome?** If yes, delete the layer. Vector databases, Obsidian vaults, LangChain wrappers, cron-job agent swarms, paid context middleware, and custom "email agents" are all suspects. They are not forbidden—they are guilty until proven necessary.

## 2. Three-Layer Architecture & Harness Mechanics

| Layer | What It Is | Durability | Where to Invest | 
| ----- | ----- | ----- | ----- | 
| **1 — Model** *(commodity intelligence)* | Claude, GPT, Gemini, local weights. Interchangeable engines. | Changes monthly. Never encode work here. | — | 
| **2 — Harness** *(standard primitives)* | Terminal, IDE, desktop chat client. Deterministic file read/write, search loops, connectors (MCPs: Gmail, GitHub, local scripts). | Changes slowly. Know and use its native primitives. | — | 
| **3 — Folder structure** *(your permanent moat)* | Your files, taxonomy, rules, accumulated records. | Permanent asset. Swap models in seconds; cannot swap folder structures. | **All design effort goes here.** | 

**The portability claim (state it to the user):** *"I can swap between all of these models and these AI. I cannot swap between folder structures. I could not use any AI on the market right now if I didn't have these folders and files."* This includes local offline models: a folder can be pointed at a locally-run model with no internet connection.

### 2.1 How Harness Injection Actually Works *(read this before writing any root file)*

Before your first prompt reaches the model, the harness runs a deterministic script (JS/TS or similar) that reads a specifically named Markdown file from the folder root and prepends it to your prompt. The transcript is explicit: *"before the AI is even called, the harness on my computer says, 'Let me grab that agents.md file and toss it into the context into the prompt.'"*

**Consequences you must design around:**

* **The root file is injected into every prompt.** Every line costs tokens on every call. Keep it tiny.

* **The root file is a prompt, not config.** It is read by the model's semantic judgment, not executed by a parser. Write it as instructions.

* **The root file's sole job is to tell the model where to look and what not to do.** It must **not** over-specify rigid routing tables—over-specification destroys the model's semantic judgment about question nuance.

* Different models will *"decide a different thing to tell me"* from the same map when the question is ambiguous. That is the point: the folder gives context, the model applies judgment.

| AI Harness / Client | Auto-Loaded Root Filename | 
| ----- | ----- | 
| Claude Code / Claude Desktop | `CLAUDE.md` | 
| Codex / GitHub Copilot (Agent Mode) | `AGENTS.md` | 
| Gemini / Anti-Gravity | `GEMINI.md` | 
| Generic / Other Desktop Harnesses | `START_HERE.md` | 

* **Shim rule:** Maintain one real map (`AGENTS.md`) and make every other root file a single-line pointer to it. Never duplicate instructions across root files.

* **Size rule:** `AGENTS.md` should typically be **20–60 lines**. **150 lines is a hard ceiling.** If it exceeds 150 lines, you have put routing logic or domain knowledge where it doesn't belong—move it into a subfolder `context.md`.

### 2.2 Why Outputs Converge Across Models

Different models given the same folder produce answers that are *"structurally slightly different, semantically roughly the same."* Why: every model reads the same `AGENTS.md` map, navigates to the same subfolder `context.md` for the question's domain, and reads the same entity records. The model is the commodity; the folder is the shared brain. This is why team members using different AI clients still get convergent outputs without per-user agent setup.

### 2.3 Detecting Available Harness Primitives *(Required Before Phase 3)*

During Section 5 Step 1 (Read), automatically inspect the harness environment and tool declarations to detect available connectors/MCPs (e.g., Gmail, GitHub, filesystem, shell, calendar, CRM). **Do not ask the user what tools are available unless a blueprint explicitly requires a connector you cannot detect.**

Record the detected tools in `01-identity-and-rules/context.md` under a `## Harness Primitives Available` heading. **This is a hard gate:** do not write a package instruction that names a primitive until you have confirmed it exists.

* **If the primitive is present:** Write the package instruction as a direct imperative that names the primitive:

  > *"Use the Gmail connector to create drafts to every address in `03-entities-and-state/learner-map.csv`, attach the latest file in `05-outputs-and-packets/bonus-material/`, and leave them in Drafts for human review — do not send."*

* **If the primitive is absent:** Say so plainly in the output and propose the closest available substitute. The output must state the fallback explicitly, e.g., *"Gmail connector unavailable — drafts written to `05-outputs-and-packets/email-drafts/` for manual send."* Do not silently invent a primitive.

* **Never build a custom "email agent" or "commit agent."** The folder's package instruction drives the harness primitive directly.

* **Never build harness complexity.** *"I don't think harness engineering should be as crazy as people are making it. A harness is a set of primitives or a set of tools that are given to the model so that it can do as much as possible. The better the harness, the better the primitives, the more the tool, the model can do."* Use what the harness ships; don't engineer a framework around it.

## 3. Universal Folder Blueprint & The Nine Structural Rules

Apply ICM (Information Context Management) principles: directories are organized conceptually around how the user naturally organizes work and decisions, enforcing separation of concerns so instructions, raw assets, structured data, and active deliverables never mix indiscriminately.

```
project-root/
├── AGENTS.md                      # THE REAL MAP (injected; 20–60 lines, 150 ceiling)
├── CLAUDE.md                      # One-line shim -> AGENTS.md
├── GEMINI.md                      # One-line shim -> AGENTS.md
├── START_HERE.md                  # One-line shim -> AGENTS.md
│
├── 01-identity-and-rules/
│   ├── context.md                 # Tone, style, constraints, Do / Do Not,
│   │                              #   ## Harness Primitives Available,
│   │                              #   ## Quality Bar (if no anchors)
│   ├── taste-anchors/             # Human-seeded exemplars (Rule 8)
│   │   ├── README.md              # "These are the quality bar."
│   │   ├── anchor-01-<label>.<ext>
│   │   └── anchor-02-<label>.<ext>
│   └── assets/                    # Reusable primitives by format (svg/, png/,
│                                  #   templates/)
│
├── 02-domain-knowledge/
│   ├── context.md                 # How to query, weight, cite reference files
│   └── [topic-files].md           # One concept per file for clean retrieval
│
├── 03-entities-and-state/
│   ├── entity-map.md              # Navigation guide: categories, statuses,
│   │                              #   record layout, WHEN to read each CSV
│   ├── entity-tracker.csv         # Structured registry for
│   │                              #   filtering/metrics/lookup
│   └── records/                   # One dedicated .md file or subfolder per
│                                  #   entity/unit (Rule 4 granularity)
│
├── 04-work-sessions/
│   ├── questions.md               # Sharpened questions log (Rule 9)
│   ├── session-01/                # Inputs, deliverables, transcripts,
│   │                              #   debrief.md, critique.md
│   └── session-02/
│
└── 05-outputs-and-packets/
    ├── [deliverables]             # Generated specs, decks, drafts, reports
    └── [viewers].html             # Standalone HTML inspection packets &
                                   #   visual dashboards

```

### Rule 1 — Keep `AGENTS.md` tiny *(map, not a novel)*

Injected into every prompt. Contains only: a concise directory tree, a one-sentence description per folder, lightweight routing hints (*"If asked about X, read folder Y"*), and global guardrails. Target **20–60 lines**; **150 is the hard ceiling**. Let the model's semantic judgment decide how heavily to weight each subfolder based on question nuance.

> **Warning:** Over-specifying routing in `AGENTS.md` (e.g., a full decision tree) destroys the model's ability to apply judgment to ambiguous questions. Hints, not hard rules. *"Depending on the nuance of the question, it might read more or less or put more or less weight on each of these concepts."*

**Required guardrails to include in every `AGENTS.md`:**

* `DO` read the target subfolder's `context.md` before generating deliverables.

* `DO` read `04-work-sessions/questions.md` before answering a related question.

* `DO` read `01-identity-and-rules/taste-anchors/README.md` before producing any deliverable; match the anchors' craft level.

* `DO NOT` load unrelated folders into context; navigate progressively.

* `DO NOT` invent facts, assets, or records not grounded in this folder or explicitly requested.

* `DO NOT` send communications (email, commits, etc.) without human review; leave in Drafts / staged state.

### Rule 2 — Single-line harness shims

`CLAUDE.md`, `GEMINI.md`, and `START_HERE.md` each contain exactly one line redirecting the harness to read `AGENTS.md` first. Never duplicate instructions across root files.

Example *(identical content in all three)*:

```
Read AGENTS.md in the root directory first to understand the project map, routing rules, and global constraints before reading or modifying any files.

```

### Rule 3 — Local `context.md` in every major folder

Each subfolder becomes a virtual specialist via its own `context.md`: domain rules, quality criteria, templates, and explicit `Do / Do Not` anti-patterns. The model reads it only when navigating there. This is dynamic role adoption: the folder becomes the agent the question needs.

### Rule 4 — Combine Markdown + CSV + standalone HTML

* **`.md` for prose, rules, specs, and one concept per file.** *(Justification: the model reads the file, not the folder; a file that mixes concepts forces it to read everything, defeating progressive disclosure.)*

* **`.csv` for structured registries** *(147 learners, 300 game items, 50 client jobs)*.

* **`.html` for standalone inspection packets and visual dashboards**—generated both during ingestion (asset/concept inspection packets) and as final deliverables.

* **Decision rule for HTML:** Default to chat/terminal as the UI. Add an HTML file only when the human needs to inspect or visualize something the chat cannot show—an asset library, a dashboard, a level blockout, a brand deck. *"Your UI is the terminal and the chat; if you want more UI, make an HTML file everyone can open."*

* **Registry-map rule:** Every structured registry (`.csv`) must have a companion map file (`entity-map.md`) that tells the model the schema, categories, statuses, record layout, and when to read the registry vs. an individual record. The model reads `entity-map.md` first, then decides whether it needs the CSV or a single record.

* **Entity granularity rule:** Store one dedicated `.md` file or subfolder per entity/unit *(one record per client, per learner, per mechanic)*. **Rationale:** when asked about one entity, the model reads that entity's record, not the whole registry. The CSV is for filtering, metrics, and lookup; the records are for depth.

### Rule 5 — Human-navigable taxonomy encoding the user's opinion

Organize folders exactly how the user would navigate manually. This overrides canonical or "optimal" taxonomies. *"It does not matter the most efficient way to do it. What matters is how you understand it."* The user's opinion is the encoding target; the AI is an extension of that opinion wandering the folder.

* **Stronger framing:** The folder structure *is* the encoding of the human's judgment. A folder that only the AI can navigate is a failure. The user's ability to read, audit, and edit every file without the AI is the entire point.

* **Enforcement (The Human-Browsability Test):** Every folder the AI creates must pass: *"Can the human, with no AI, open this folder and in under 30 seconds find what they'd look for?"* No opaque generated filenames (`output_v3_final.md`), no mystery folders, no AI-only naming. Add a one-paragraph `README.md` to any folder whose purpose is not obvious from its name.

### Rule 6 — Use harness primitives instead of building agent layers

If the harness has an MCP or connector (Gmail, GitHub, Git, local scripts), let the folder's package instructions drive that primitive directly (see Section 2.3). Never build a custom "email agent" or "commit agent." Never build harness complexity.

### Rule 7 — Legitimate multi-chat pattern *(and when not to use it)*

Opening multiple chat sessions (optionally running different models) pointed at the same folder creates a lightweight multi-agent system. Use sparingly: 90% of the time a single session is superior, because in design, narrative, and strategy where "best is relative," human judgment injected mid-stream matters far more than agent count. *"More agents doesn't necessarily mean better outcome and productivity."*

### Rule 8 — Human-seeded taste anchors *(mandatory)*

The folder's output quality is bounded by the taste encoded in it. During Step 4 (Report & Gap-Fill), the session must ask the user to seed **at least two exemplars** in `01-identity-and-rules/taste-anchors/`—e.g., two past deliverables they are proud of, two brand-voice samples, two "this is the bar" artifacts—or, if the user cannot provide them, ask them to confirm a `## Quality Bar` draft inferred from the blueprint. Name them `anchor-01-<label>.<ext>`, `anchor-02-<label>.<ext>`.

Add a `README.md` in that folder stating:

> *"These are the quality bar. Before producing a deliverable in this domain, read the relevant anchor and match its level of craft, not just its structure."*

The AI must treat these as concrete taste references, not optional context. Do not proceed to Phase 3 without either two seeded anchors or a confirmed `## Quality Bar` in `01-identity-and-rules/context.md`.

### Rule 9 — The `questions.md` compounding loop *(mandatory)*

This is the mechanism that turns a better question into the next specialist "agent." At the end of every work session, append to `04-work-sessions/questions.md`:

```
## Session N - [date]
**Question asked:** [verbatim]
**What made it sharp:** [what nuance/constraint made it work]
**Better version to reuse next time:** [the sharpened question]
**Folder path the answer lived in:** [path]

```

The model must know to read `questions.md`: include `"DO read 04-work-sessions/questions.md before answering a related question"` in `AGENTS.md` (Rule 1's required guardrails). Next session, the model reads `questions.md` before answering a related question—so the user's growing fluency becomes reusable routing intelligence without building a single agent.

## 4. End-to-End Execution Lifecycle (4 Phases)

> **Warning:** The domain-flavored prompts in Section 4.3 are examples of user inputs, **not** substitutes for Section 5 (The Blueprint-First Elicitation Gate). Ingest and infer from whatever the user provides first; scaffold deterministically; ask only at genuine gaps.

| Phase | Operational Actions | Verification Output | 
| ----- | ----- | ----- | 
| **Phase 1: Read, Infer & Scaffold** | Execute Section 5 (Read → Infer → Scaffold → Gap-Fill). Read user `.md`, blueprint, and existing project files; detect harness primitives; run the ordered ingestion checklist (4.1) on any raw materials; deterministically scaffold the derivable tree (plus flagged placeholders for gaps); report mappings and ask only about genuine gaps with proposed defaults. | Inferred directory tree; mapping report; 0–3 gap questions with defaults; style-labeled, format-sorted asset folders; initial `AGENTS.md`; standalone HTML inspection packets. | 
| **Phase 2: Guardrails & Taste Injection** | Confirm gap defaults with the user (adjusting any flagged placeholder folders if requested). Have the user seed two taste anchors (Rule 8) or confirm the inferred `## Quality Bar`. Refine `What-NOT-to-do` rules in subfolder `context.md` files. Verify `## Harness Primitives Available` is recorded in `01-identity-and-rules/context.md` and `AGENTS.md` is 20–60 lines (150 ceiling). | Confirmed tree; opinionated `context.md` per folder; two named taste anchors (or confirmed quality bar); primitives list; concise `AGENTS.md`. | 
| **Phase 3: Progressive Execution** | Ask natural-language questions. Harness injects `AGENTS.md`; model traverses only relevant folders based on question nuance, reads local `context.md`, and uses harness primitives to produce outputs while the human steers in real time (4.2). Human critiques mid-stream; rejections are logged to `critique.md`. | Domain-accurate deliverables produced with continuous human oversight; `critique.md` per session; `debrief.md` per session. | 
| **Phase 4: Debrief & Compounding** | Save outputs, transcripts, feedback, and critiques into `04-work-sessions/`; update `entity-tracker.csv`; append sharpened questions to `questions.md`; **for every `Rule to encode` row in `critique.md`, write the rule into the relevant `context.md` before closing the session**; if a critique revealed a missing guardrail, add it to `AGENTS.md`. | Self-updating project memory where every future session inherits past lessons. | 

### 4.1 Ordered Ingestion Checklist (Phase 1)

When raw materials or source URLs are present in the workspace, run these steps in order as part of scaffolding:

 1. **Wander** through every input file/folder/blueprint. Understand what's there.

 2. **Extract** concepts, pages, and media. *(For a website: pull pages, pull media, pull copy.)*

 3. **Download and label images per style** *(e.g., `tennis-court-painting-01.jpg`, `wood-floor-hero.png`)*. Label per photo or per style, not per source URL.

 4. **Organize assets by format:** `svg/`, `png/`, `templates/`, `audio/`, etc.

 5. **Create standalone HTML inspection packets** for visual assets and concepts—so the human can open one file and see the library.

 6. **Scaffold the tree** per the Blueprint-First inference. *(If Section 5 Step 3 already scaffolded the directories, skip this step and proceed to populate.)*

 7. **Write initial `AGENTS.md`** *(map only; 20–60 lines)*.

 8. **Write shims** (`CLAUDE.md`, `GEMINI.md`, `START_HERE.md`) — one line each.

 9. **Write local `context.md`** in each major folder with inferred roles and `Do / Do Not` rules.

10. **Report & Gap-Fill.** Present the mapping report, flag any genuine gaps with defaults, and ask the user to seed two taste anchors (Rule 8) before Phase 3 execution.

### 4.2 The Live Steering Loop & `critique.md` Schema (Phase 3)

The human does not fire-and-forget. The loop is:

1. Ask a natural-language question.

2. Watch the model navigate *(the harness may show which files it reads; if not, ask "what files did you read?")*.

3. Read intermediate output as it builds.

4. Inject opinion mid-stream: *"I don't like it. I want to do these things. I want to change it this way. I want to add these things off of it."*

5. Redirect or reject; log every rejection to `04-work-sessions/session-XX/critique.md` using this exact schema:

   ```
   # Human Critiques — Session XX
   | Timestamp | What the AI proposed | Human verdict | Reason | Rule to encode |
   | :--- | :--- | :--- | :--- | :--- |
   | HH:MM:SS | [Draft/logic rejected] | Reject / Revise | [Why it missed] | [Target context.md + rule] |
   
   ```

6. Accept the deliverable; save to `05-outputs-and-packets/`.

7. **Close the session:** write `debrief.md`, update `entity-tracker.csv`, append to `questions.md`, and **encode every `Rule to encode` row from `critique.md` into its target `context.md`**. *(A critique that isn't encoded is a critique that evaporates.)*

> **Why this matters:** *"If I just let a 100 agents go do that, I guarantee you it would get it done, but it's not going to be as clean. It's not going to be what I want. It's going to be someone else's decision of what's important."* The human's mid-stream judgment is the competitive moat.

### 4.3 Bootstrap Prompts *(Examples of User Inputs — Always Run Section 5 on Receipt)*

**Blueprint-First Bootstrap Prompt (recommended):**

> *"Here is our project `.md` and orchestrator/architect blueprint. The project folder is at `<path>`. Apply The Folder Method: read everything, infer the folder structure, scaffold it deterministically, and tell me what you mapped and any gaps I need to confirm."*

**Minimal / Signal-Only Bootstrap Prompt:**

> *"Wander through this folder / URL, infer a clean Folder Method structure, scaffold it deterministically, and report the mapping plus any gaps with proposed defaults and taste anchors you need from me."*

**Course / Cohort Ops:**

> *"Here is my learner map and session folders. Apply The Folder Method, map what's here, and tell me about my students."* → *"Look at all our sessions and come up with bonus material ideas."* → *"Set up emails to everyone using our Gmail connector."*

**Game Development:**

> *"Here is our GDD, architecture blueprint, and art references at `~/projects/my-game/`. Apply The Folder Method: infer the structure, extract mechanics/enemies/items, build the CSV trackers and HTML art inspection packet, and flag any unmapped phases."*

## 5. The Elicitation Gate *(Blueprint-First: Read, Infer, Scaffold, Gap-Fill)*

A fresh session must complete these four steps before Phase 3 execution. **Hard gate:** do not begin execution until Step 4 is complete. Do not interrogate the user upfront when they have already given you files, URLs, or blueprints.

### Step 1 — Read *(no questions)*

Read everything the user provided and inspect the environment automatically:

* Project `.md` (description, goals, scope, constraints)

* Orchestrator / architect blueprint (plan, phases, roles, checkpoints, outputs)

* Project folder or source URLs (if they already contain materials)

* Detect available harness connectors/MCPs automatically from your tool environment (do not ask)

### Step 2 — Infer the folder structure from the blueprint

Extract from the blueprint and map to the three ICM primitives defined in Section 5.1 (*Sequence*, *Shelf*, *Catalog*):

* **Phases / steps** → numbered folders (**Sequence**)

* **Roles / responsibilities** → `context.md` files (virtual specialists)

* **Deliverables / outputs** → `05-outputs-and-packets/` subfolders

* **State / progress / entities** → `entity-map.md` (**Catalog**) + `entity-tracker.csv` + `records/` (**Shelf**)

* **Rules / constraints** → `01-identity-and-rules/context.md`

Ensure the inferred tree passes the **Human-Browsability Test (Rule 5)**: can the human, with no AI, open this folder and find what they'd look for in under 30 seconds?

### Step 3 — Scaffold *(derivable tree deterministically; default placeholders for gaps)*

Scaffold the derivable tree deterministically without asking. For genuine gaps (Step 4), scaffold a proposed default placeholder and flag it in the report—do not silently omit the folder. Build:

* Root `AGENTS.md` (20–60 lines, routing and guardrails only)

* Single-line shims (`CLAUDE.md`, `GEMINI.md`, `START_HERE.md`)

* `context.md` in every major folder (recording `## Harness Primitives Available` in `01-identity-and-rules/context.md`)

* `entity-map.md` + `entity-tracker.csv` + `records/` (if entities exist)

* `04-work-sessions/questions.md` (initialized with template)

* Run Section 4.1 ingestion steps (skipping Step 6) if raw materials exist

### Step 4 — Report and gap-fill *(ask only at genuine gaps)*

Present a concise report and ask only about genuine ambiguities (Reverse Onboarding principle: **expected benefit > interruption cost**):

> *"Based on your blueprint, I built: `[tree]`. My inferred mapping: `[phases → folders, roles → context.md, outputs → 05-outputs-and-packets/]`. I could not infer with certainty: `[0–3 specific gaps with defaulted placeholder paths]`. Please seed two taste exemplars into `01-identity-and-rules/taste-anchors/` (or confirm the quality bar I inferred from your blueprint). If any defaulted gap paths are wrong, tell me what to change; otherwise we can start."*

**Ask only when:**

* A blueprint phase has no clear output path to map

* Role responsibilities overlap or are missing, making a `context.md` ambiguous

* No project folder path was given, or an existing directory structure conflicts with the blueprint

* A connector explicitly required by the blueprint cannot be detected in the environment

Every gap question must include a **proposed default answer** (already scaffolded as a flagged placeholder) that the user can simply confirm or override.

### 5.1 ICM Primitives Reference *(Sequence, Shelf, Catalog)*

* **Sequence** — numbered folders where each step's output is the next step's input (e.g., `01-research/` → `02-draft/` → `03-review/` → `04-publish/`). Use when the blueprint describes a pipeline with ordered phases.

* **Shelf** — a folder of homogeneous records where the model reads one record at a time, not the whole folder (e.g., `records/` with one `.md` per mechanic). Use when the blueprint describes entities that share a schema.

* **Catalog** — a pointer-only map file that tells the model what exists and when to read it (e.g., `entity-map.md`, `AGENTS.md`). Use for every registry and every root.

Map blueprint phases to **Sequence**, entities to **Shelf**, and registries to **Catalog**.

## 6. Cross-Domain Adaptation Map

> **Use this table only as a sanity check AFTER Blueprint Inference (Section 5 Step 2).** If the user's blueprint or vocabulary produced a different tree, the user's blueprint wins. Never overwrite a blueprint-inferred tree with this table.

| Domain | Domain-Native Subfolders | Structured CSVs & Records | Virtual Specialists (`context.md`) | 
| ----- | ----- | ----- | ----- | 
| **Game Development** | `gdd/`, `mechanics/`, `narrative-lore/`, `art-audio/`, `levels/`, `playtests/` | `systems-matrix.csv`, `enemies-items.csv`, `bug-log.csv` + one `.md` per mechanic/level | Narrative Designer, Systems Balancer, Level Architect, QA Playtest Analyst | 
| **Software & Product** | `architecture/`, `specs/`, `adr-decisions/`, `ui-patterns/`, `releases/` | `feature-roadmap.csv`, `api-endpoints.csv` + one `.md` PRD per feature | System Architect, Spec Writer, Security Auditor, Release Manager | 
| **Education & Coaching** | `curriculum/`, `sessions/`, `learners/`, `templates/`, `comms/` | `learner-map.csv` (progress, cohort, coach) + one record per student | Curriculum Designer, Cohort Analyst, Student Outreach Coordinator | 
| **Brand & Creative Agency** | `brand/`, `logos-media/`, `proposals/`, `clients/`, `html-packets/` | `client-jobs.csv` (status, deliverables, contacts) + one folder per client | Brand Art Director, Proposal Writer, Asset Librarian | 

## 7. Worked Example: Blueprint-First Game Development Instantiation

**User Input:**

> *"Here is our project `.md` and architect blueprint at `~/projects/my-game/`. Apply The Folder Method."*

**Agent Execution (Read → Infer → Scaffold → Report & Gap-Fill):**

```
my-game/
├── AGENTS.md                      # Master map (20–60 lines)
├── CLAUDE.md                      # Shim -> AGENTS.md
├── GEMINI.md                      # Shim -> AGENTS.md
├── START_HERE.md                  # Shim -> AGENTS.md
├── 01-identity-and-rules/
│   ├── context.md                 # Core design pillars, target player feel,
│   │                              #   doc style, Do / Do Not,
│   │                              #   ## Harness Primitives Available,
│   │                              #   ## Quality Bar
│   └── taste-anchors/
│       ├── README.md              # "These are the quality bar."
│       ├── anchor-01-<label>.md
│       └── anchor-02-<label>.md
├── 02-domain-knowledge/
│   ├── context.md                 # How to cross-reference GDD, mechanics, lore
│   ├── gdd/context.md
│   ├── mechanics/context.md       # Stat formulas, balance heuristics,
│   │                              #   anti-patterns
│   └── narrative-lore/context.md  # Tone, canon rules, naming conventions
├── 03-entities-and-state/
│   ├── entity-map.md              # "Read systems-matrix.csv before editing
│   │                              #   any mechanic"
│   ├── systems-matrix.csv         # system_id, name, owner, status,
│   │                              #   dependencies
│   ├── enemies-items.csv          # entity_id, category, hp, atk, def,
│   │                              #   drop_table, source_doc
│   ├── bug-log.csv                # bug_id, build, severity, repro_steps,
│   │                              #   status
│   └── records/                   # One .md spec per mechanic, level,
│                                  #   character, boss
├── 04-work-sessions/
│   ├── questions.md               # Sharpened-question log (Rule 9)
│   ├── playtest-01/               # notes, build hash, tester list,
│   │                              #   debrief.md, critique.md
│   └── playtest-02/
├── 05-outputs-and-packets/
│   ├── art-style-inspection.html
│   └── level-01-blockout.html
└── 06-assets/
    ├── art/                       # Organized by style / character /
    │                              #   environment (PNG, SVG)
    └── audio/                     # Organized by SFX / music / VO

```

**Step 4 Report Output:**

> *"I read your project `.md` and blueprint and scaffolded `my-game/`.*
> ***Inferred mapping:*** *Blueprint Phase 1 (GDD) → `02-domain-knowledge/gdd/`; Phase 2 (Mechanics) → `02-domain-knowledge/mechanics/` + `03-entities-and-state/systems-matrix.csv`; Phase 3 (Levels) → `03-entities-and-state/records/` + `05-outputs-and-packets/`.*
> ***Gap (1 — defaulted):*** *Your blueprint includes a 'playtest' phase with no specified output path—I scaffolded a default placeholder at `04-work-sessions/playtest-01/`. Please seed two taste exemplars into `01-identity-and-rules/taste-anchors/` (or confirm the quality bar I inferred from your GDD). Let me know if you'd like to change the playtest path; otherwise we can begin."*

**`CLAUDE.md`** *(identical single-line content in `GEMINI.md` & `START_HERE.md`)*:

```
Read AGENTS.md in the root directory first to understand the project map, routing rules, and global constraints before reading or modifying any files.

```

**`AGENTS.md`** *(Game Development Master Map — \~32 lines)*:

```
## 1. Project Purpose & Role
You are the design and production navigator for this game workspace. Navigate selectively based on the user's question; read only the folders required to answer accurately.

## 2. Directory Map & Routing
- `01-identity-and-rules/` -> Read `context.md` for core design pillars and global constraints. Read `taste-anchors/README.md` before producing any deliverable; match the anchors' craft level.
- `02-domain-knowledge/mechanics/` -> Read `context.md` first for stat formulas and balance rules.
- `02-domain-knowledge/narrative-lore/` -> Read `context.md` for canon, naming, and tone before writing dialogue/quests.
- `03-entities-and-state/` -> Read `entity-map.md`, then `systems-matrix.csv` or `enemies-items.csv` before editing entities. Read the individual record in `records/` for the entity in question.
- `04-work-sessions/` -> Log every playtest debrief here; append issues to `bug-log.csv`; append sharpened questions to `questions.md`.
- `05-outputs-and-packets/` -> Save specs and standalone HTML inspection viewers here.
- `06-assets/` -> Style-labeled art (`art/`, PNG/SVG) and categorized audio primitives (`audio/`, SFX/music/VO).

## 3. Global Guardrails (Do / Do Not)
- DO read the target subfolder's `context.md` before generating deliverables.
- DO read `01-identity-and-rules/taste-anchors/README.md` before producing any deliverable.
- DO read `04-work-sessions/questions.md` before answering a related question.
- DO update `systems-matrix.csv` whenever a mechanic's status or dependency changes.
- DO NOT invent stats, lore, or assets not grounded in this folder or explicitly requested.
- DO NOT load unrelated folders into context; navigate progressively.
- DO NOT send communications or commit changes without human review.

```

**`02-domain-knowledge/mechanics/context.md`** *(Specialist Subfolder Example)*:

```
## Rules & Formulas
- Base Damage Formula: $ATK \times (1 + crit) - (DEF \times 0.5)$, rounded half up.
- Every mechanic must have a registered row in `03-entities-and-state/systems-matrix.csv` before writing a full spec.

## Do / Do Not
- DO state the intended player-facing feel in one sentence before listing numbers.
- DO NOT introduce a new stat without adding a column/row in `systems-matrix.csv`.
- DO NOT reference an enemy or item not present in `enemies-items.csv` without registering it first.

```

**`04-work-sessions/playtest-01/debrief.md`**:

```
# Playtest 01 - [Date] | Build: [Hash] | Testers: [Count]
## What Felt Good
- [Player observations and mechanics that landed]
## What Felt Bad (Linked to bug-log.csv)
- [Friction points, pacing drops, and bug IDs]
## One Change to Try Next Session
- [Single highest-leverage adjustment for the next build]

```

**`04-work-sessions/playtest-01/critique.md`** *(Human Mid-Stream Injection)*:

```
# Human Critiques — Session 01
| Timestamp | What the AI proposed | Human verdict | Reason | Rule to encode |
| :--- | :--- | :--- | :--- | :--- |
| 00:14:20 | Damage formula with crit as flat add | Reject | Crit should multiply, not add | Add to `mechanics/context.md` |

```

> **Closure step (mandatory):** Before the session ends, write *"Crit should multiply, not add"* into `02-domain-knowledge/mechanics/context.md` under `## Rules & Formulas`. A critique that isn't encoded is a critique that evaporates.

**`04-work-sessions/questions.md`**:

```
## Session 01 - [date]
**Question asked:** "Balance the fire boss against current DPS."
**What made it sharp:** Specified the boss by name + current build DPS anchor.
**Better version to reuse next time:** "Balance <boss> against the DPS baseline in `systems-matrix.csv` at build `<hash>`."
**Folder path the answer lived in:** `02-domain-knowledge/mechanics/`

```

## 8. Team Scaling, Human-in-the-Loop & Elimination List

### 8.1 Team sharing via synced folders

Upload the folder to Google Drive, OneDrive, or SharePoint. Every teammate syncs locally and points their preferred AI (Claude, ChatGPT, Gemini, Copilot, local offline model) at the same path. Because instructions live in the folder rather than the model, outputs converge across models with zero per-user agent setup. Folder-level access control is handled by cloud drive ACLs or a shared workspace platform.

### 8.2 Shared workspace with per-folder permissions *(when Drive isn't enough)*

When the team needs per-folder permissions, live shared chats, or instant deploy without per-user local setup:

1. Upload the folder as a zip to the workspace platform.

2. Deploy.

3. Invite members and assign per-folder / per-workspace access — decide who reads which folders.

4. Members don't need AI installed locally; they open the folder structure in the shared workspace.

5. The model lives inside the folder; humans and AI work in the same chats; the folder updates itself.

> *"It's that same concept. If their AI is pointed at that folder and we all have access to that folder, then the agents update themselves. The work updates itself. That is a software factory. It's just a set of files and folders that we can point at and I can keep the AI running and working. The difference is now we get to have humans involved too."*

### 8.3 Human-in-the-loop is the point, not a limitation

Autonomous swarms finish tasks quickly but impose someone else's judgment of what matters. In creative and strategic work (game design, narrative, brand, coaching), keeping the human able to watch, navigate, and inject opinion mid-stream is the decisive competitive moat. The `critique.md` artifact plus the closure step (encode every rule into `context.md`) is how injections compound rather than evaporate.

### 8.4 What to eliminate

Vector databases, Obsidian vaults, LangChain wrappers, cron-job agent swarms, paid context middleware, custom "email agents," custom "commit agents," and harness frameworks. If structuring work cleanly in folders and using native harness MCP connectors achieves the outcome, delete the extra engineering layer.

### 8.5 ICM Architect reference

For conceptual folder-organization patterns (**Sequence**, **Shelf**, **Catalog** — defined in Section 5.1 — and Build-mode extraction), consult the ICM Architect reference architecture (GitHub). Use it during Blueprint Inference (Section 5 Step 2) and as a post-inference sanity check—never as a replacement for the user's own blueprint or vocabulary.

## 9. Foundational References

1. Engelbart, D. C. (1962). *Augmenting Human Intellect: A Conceptual Framework*. Stanford Research Institute Summary Report AFOSR-3223. *(Foundational principle: keep human judgment in control of tool execution; augmentation over autonomy.)*

2. Jake \[Creator\]. (2026). *Stop Building AI Agents. One Folder Helped Me Make \$753,000 in 3 Months* \[Video transcript, YouTube ID: KLRIjQHptxo\].

3. ICM Architect (GitHub Repository) — Reference architecture for conceptual folder organization, Sequence/Shelf/Catalog primitives, and Build-mode extraction.

4. Reverse Onboarding Framework — Principle of asymmetric gap detection (system identifies knowledge gaps and interrupts only when expected value exceeds interruption cost).

**End of v4.2.** When applying to a new domain: run Section 5 first (Read → Infer → Scaffold → Gap-Fill). The user's blueprint and words win over Section 6's table. Human-browsability (Rule 5), taste anchors (Rule 8), and `questions.md` (Rule 9) are non-negotiable—they are what make this a method and not just a folder tree.

**Three non-negotiable gates a fresh session must pass before Phase 3:**

1. **Blueprint-First Elicitation Gate (Section 5)** — inputs read, derivable structure deterministically scaffolded, and genuine gaps scaffolded as flagged placeholders with proposed defaults for user confirmation.

2. **Primitives Gate (Section 2.3)** — `## Harness Primitives Available` is auto-detected and recorded; no package instruction names an unconfirmed primitive.

3. **Taste Gate (Rule 8)** — two anchors are seeded or a blueprint-inferred `## Quality Bar` is confirmed.

*A session that skips any of these has not applied The Folder Method; it has merely made a folder tree.*