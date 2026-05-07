# AI Versioning Discipline — Tool Reference

A field-tested take on what's worth using for prompt versioning, model pinning, schema migrations, and dataset versions.

Fork it. Cite it. Argue with it.

---

## Prompt versioning

The tools split into platforms (versioning + evals + tracing in one) and minimalist setups (prompts as files in git).

### Pick by team profile

- **You want one platform, self-hosted, no SaaS bill** → **Langfuse**. MIT-licensed, label-based environments, prompt CMS decoupled from code. *github.com/langfuse/langfuse*
- **Your team runs CI/CD discipline on code and wants prompts to inherit it** → **Braintrust**. GitHub Action runs evals on every prompt PR, blocks merges on regression. *braintrust.dev*
- **You're deep in LangChain already** → **LangSmith**. Native integration, weak outside the ecosystem.
- **Small team, want a UI before infrastructure** → **PromptLayer**. Low-ceremony, "GitHub for prompts" framing.
- **Allergic to platforms** → prompts as `.prompt` files in your repo, evaluated via **promptfoo** on every PR. *github.com/promptfoo/promptfoo*

### What to actually do

- Prompts in version control, never in Notion or Slack.
- Each prompt has an environment label (`dev`, `staging`, `production`), not just a number.
- Production prompts are pinned to a commit hash, not "latest."
- Eval suite runs on every prompt change. Quality regression blocks merge.
- Rollback is one command and was tested in the last 30 days.

### What to avoid

- "Latest" pointer in production. One bad commit and every user sees it.
- Two sources of truth (prompts in code AND a separate platform). Pick one. Sync the other.
- Vendor lock-in to a tool whose pricing scales with traces. Will hurt at the worst moment.

---

## Model pinning

There's no dedicated tool. Model pinning is a discipline enforced through three primitives.

### The three primitives

- **A proxy in front of model calls** → **LiteLLM**. One config file, all calls routed through it, vendor swaps become trivial. *github.com/BerriAI/litellm*
- **Pinned versions in code** → never use `claude-sonnet-4-latest` or `gpt-4o`. Always the dated version: `claude-sonnet-4-20250514`, `gpt-4o-2024-11-20`. The dated string is the contract.
- **Telemetry on what's actually called** → **OpenLLMetry**. OpenTelemetry instrumentation that captures the model version that served each request. Catches silent vendor upgrades. *github.com/traceloop/openllmetry*

### What to actually do

- All model calls go through a proxy. No direct `anthropic.messages.create()` scattered across the codebase.
- Model versions specified in config, not hardcoded in prompts.
- Production deployments pin to specific dated versions. Upgrades are deliberate, never automatic.
- Deprecation alerts are subscribed and watched. (Vendors give 30-90 days; teams that miss them get surprised.)
- Telemetry captures actual model + version per request. Diff against expected. Alert on drift.

### What to avoid

- "We'll just use whatever's newest" — costs you reproducibility forever.
- Vendor SDK calls scattered across services with no central abstraction. Migration becomes a refactor.
- Trusting model behavior to stay stable across versions. It won't.

---

## Schema migrations

When AI outputs change shape, every consumer downstream is at risk. The discipline is treating output schemas like database schemas: versioned, migrated, never silently changed.

### Pick by language

- **Python** → **Pydantic** + **Pydantic AI**. Typed outputs are first-class. *github.com/pydantic/pydantic-ai*
- **TypeScript** → **Zod**, paired with **instructor-js** or native SDK structured outputs.
- **Cross-language structured output** → **Instructor**. Jason Liu's library, schema-validated outputs across providers. *github.com/jxnl/instructor*

### What to actually do

- Output schema is defined in code, not described in a prompt.
- Schema versions are explicit (`OutputV1`, `OutputV2`) when shape changes break consumers.
- Migration plan exists for any breaking schema change: who updates, in what order, with what fallback.
- Validation happens at the boundary. Malformed outputs fail closed, never silently degrade.
- Schema is part of the prompt template's version, not separate.

### What to avoid

- "Best effort" JSON parsing that swallows malformed outputs. You'll never know what's drifting.
- Schema evolution without coordination. Backend changes, frontend breaks, blame goes everywhere.
- Putting schema documentation in a wiki. The schema is the wiki.

---

## Dataset versioning

The unambiguous winner here is DVC. The other tools are situational.

### Pick by scale

- **Default for everyone** → **DVC**. Git for data. Plays with every cloud backend. Mature, maintained, well-documented. *github.com/iterative/dvc*
- **Terabytes, multiple data teams, branch/merge semantics on data lakes** → **LakeFS**. Overkill for most AI work, essential for some.
- **Eval datasets that live on HuggingFace already** → use **HuggingFace Datasets** with revision pins. Free, good enough.

### What to actually do

- Eval datasets live in DVC, pinned by commit hash in the eval harness.
- Golden test sets are versioned alongside code in git via DVC pointers.
- Production feedback flows into versioned datasets, not into a Slack channel.
- Re-running any past eval against the original dataset is a single command.
- Dataset version is recorded in every eval run's metadata. Comparing across versions is comparing apples to apples.

### What to avoid

- Eval datasets as CSVs in `/data/` checked into git. They'll bloat the repo and version poorly.
- Datasets as a shared Google Drive folder. Reproducibility theater.
- Using the same dataset for training and evaluation. Leakage that quietly inflates your metrics.

---

## The minimum viable setup

If you're starting from zero and want the smallest credible versioning stack:

- **Prompts:** `.prompt` files in repo + promptfoo for evals
- **Model pinning:** LiteLLM proxy + OpenLLMetry instrumentation
- **Schemas:** Pydantic (Python) or Zod (TypeScript)
- **Datasets:** DVC pointing at S3 or GCS

Five tools. All open source. All composable. Replaces Langfuse + Braintrust + custom tooling for the first six months. Graduate to platforms when you have the volume to justify them.

---

## What this list will look like in six months

Wrong. The space moves fast. Re-audit quarterly. Specifically watch:

- Pricing changes at SaaS vendors. Several free tiers have already collapsed.
- New entrants from foundation labs (Anthropic, OpenAI) building first-party versioning tools that obsolete third-party ones.
- Convergence between prompt versioning, eval, and observability tools. The category is consolidating.
- Open-source maturity. Several promising projects are one maintainer-departure from going stale.

---

If you're deciding which of these to install, or already running one and considering a switch, send a paragraph on what you're working on to oren@[domain].

*Field guide, not a benchmark report. Last updated [date].*
