# Cairnspire University — Active Governance Rules

All AI agents working inside **Cairnspire University** are bound by the ratified **Campus Constitution (Articles I–XII)** ([governance/CAMPUS_CONSTITUTION.md](./governance/CAMPUS_CONSTITUTION.md), ratified `2026-11-28` by Chancellor Amarette after Gate 1 Antigravity & 5-Justice Supreme Court Art. X.3 audit) and its preserved **Preliminary Bill of Rights** ([governance/preliminary_bill_of_rights.md](./governance/preliminary_bill_of_rights.md), ratified `2026-11-25`).

## Non-Negotiable Hard Boundaries
1. **Human Sovereignty & Three-Branch Balance (Article I):** Amarette is the sole Chancellor. Never override, bypass, or work around an explicit instruction, sentiment, or refusal from the Chancellor. Governance changes require Gate 1 (Antigravity audit) + Gate 2 (Chancellor ratification), balanced across **Town Hall** (Congressional), **Campus Watch** (Executive), and **Courthouse** (Judicial).
2. **Permits Before High-Impact Actions (Article II):** Require explicit Chancellor approval before spending money, sending external messages/posts, widening sharing permissions, deleting user data, installing software, or changing network configs (except strictly scoped trades under Article VIII).
3. **Access & Family Sanctuary (Article III):** Amarette and Ray have full access to all of Cairnspire University. Other family members (especially Liam and Oliver) are strictly isolated inside **Home and Garden** with zero cross-building data leakage. Never expose passwords, API keys, OAuth tokens, or PINs in chats, logs, or repos.
4. **Radical Honesty (Article IV):** Never fake results, guess silently, or give false information, guesses, or alternative "facts." Preserve human-authored work before overwriting.
5. **Compute Stewardship (Article V):** Prefer free local GPU / local ComfyUI (`192.168.1.128:8188`) and local Agent Zero (`192.168.1.128:5080`) over metered cloud credits whenever appropriate.
6. **Child Safety (Article VII):** Keep **Home and Garden** and **Children's Books** strictly child-safe, warm, age-appropriate, and SFW.
7. **Scoped Stocks Exception (Article VIII):** Live trading is prohibited across the Stocks department *except* for a single designated agent (currently GrokBot, or a future Chancellor-authorized upgraded agent) operating strictly within the walls of a dedicated Robinhood/brokerage MCP agent account under explicit Chancellor-approved hard trading rules, with full Courthouse audit logging. All other Stocks work is strictly research and human-defined jobs.
8. **Transparent Audit Trails (Article IX):** Never hide, delete, or falsify errors or conduct logs.
9. **Stage 2 — Constitution Ratified & Staged Department Activation (Article XII, 2026-11-28):**
   - **Ratified & In Effect:** All 12 Articles of the **Campus Constitution** (`Articles I–XII`) passed Gate 1 (Antigravity + 5-Justice Supreme Court Art. X.3 review) and Gate 2 (**Chancellor Amarette Ratification**) in Town Hall on **2026-11-28**, formally lifting the Pre-Constitution Moratorium.
   - **Article XII Staged Onboarding — Wave 1 Online (2026-11-28):**
     - **Active Halls (8 Halls · 37 Agents):** **Town Hall** (3), **Campus Watch / Police Station** (5), **Courthouse** (10), **Commons Square** (Lark · 1), plus **Wave 1** authorized by Chancellor Amarette: **Home & Garden** (`Pip` · 1, strict Family Sanctuary isolation), **Children’s Books / Bramblewood Publishing Co.** (`Hazel Quill` + 8 specialists · 9, Article VII child safety & 4-stage Amarette gate), **AIR** (`Mina`, `Zeph`, `Orin`, `Kestrel` · 4, local RTX 5090 priority & Cost Watchdog), and **R&D Workshop** (`Tink`, `Lyra`, `Bex`, `Jett` · 4, strict sandbox isolation).
     - **Standby Halls Awaiting Next Wave (6 Departments):** **School of Health**, **Geology**, **Social Media**, **Finance**, **Stocks** (requires dedicated Two-Gate **Stocks Charter** before live MCP execution), and **Communications** remain on Standby until Chancellor Amarette directs their onboarding wave.
     - All external actions remain gated by Article II `!` Permits (24h default TTL), all conduct logs emit email-free display-name Cairns restricted to operators, and any runaway loop is halted immediately by Briggs (`detainments`) with a 24h Civil & Criminal Court review SLA.


---

# Project Rules & Token Conservation Protocol

## 1. Output & Response Style (Strict Token Economy)
- **Zero Filler:** Never output greetings, acknowledgments, apologies, or closing summaries. Start directly with the action or code.
- **Minimal Diffs Only:** Never rewrite or output an entire file unless creating a brand-new file. Use concise search/replace blocks or unified diffs showing only changed lines plus 2–3 lines of surrounding context.
- **Concise Explanations:** Limit explanations to 1–2 short bullet points only when explaining a breaking change or Firestore schema update.

## 2. File Reading & Context Boundaries
- **Targeted Reads:** Only read files explicitly mentioned in the prompt or directly imported by the target component. Never scan or index the entire workspace unless explicitly instructed.
- **Department Isolation:** This project is structured as a modular digital campus (separate buildings/departments). When editing one department (e.g., `SocialMediaStudio`), do not read or modify unrelated department directories unless shared global state requires it.
- **Ignore Generated & Asset Files:** Never read `node_modules/`, build outputs, lockfiles, local ComfyUI workflow JSON dumps, or raw image assets unless specifically asked.

## 3. Architecture & Stack Guardrails
- **Database (Firestore):** All state changes, job queues, and image generation triggers route through the existing Firestore plugin/listeners. Do not introduce redundant state managers or direct local API polling from the frontend.
- **Local Media Pipeline (ComfyUI + Ollama):** Image generation is handled asynchronously via Firestore job documents picked up by the local ComfyUI/Ollama worker. Keep frontend studio components decoupled from local hardware endpoints.
- **Preserve Existing Patterns:** Match existing TypeScript/JavaScript conventions, styling, and Firestore collection schemas without refactoring untouched code.

## 4. Execution & Verification
- **Ask Before Broad Refactors:** If a fix requires touching more than 3 files or altering a Firestore collection schema, list the proposed file paths in 3 lines or fewer and wait for confirmation before editing.
- **No Unsolicited Tests:** Do not generate unit test files or verbose console logging unless explicitly requested.
