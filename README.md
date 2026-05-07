<h1 align="center">AI Versioning Audit MCP</h1>

<p align="center">
  <b>One URL. Any LLM. Find out if your AI feature is actually reproducible.</b>
</p>

<p align="center">
  <a href="https://ai-versioning-audit-mcp.levitin.workers.dev"><img alt="Live" src="https://img.shields.io/badge/live-ai--versioning--audit--mcp.levitin.workers.dev-00C7B7?style=flat-square"></a>
  <img alt="MCP" src="https://img.shields.io/badge/MCP-Streamable_HTTP-7C3AED?style=flat-square">
  <img alt="Cloudflare" src="https://img.shields.io/badge/Cloudflare-Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-blue?style=flat-square">
</p>

---

## What this is

A remote **Model Context Protocol** server that turns your favorite LLM — Claude, ChatGPT, or Gemini — into an **AI Integration Lead** that audits whether your project can actually reproduce production from six months ago.

Add the URL to your MCP-aware client. Run `start_versioning_audit`. Your LLM walks the repo and produces a structured audit covering four domains:

> **Prompt versioning · Model pinning · Schema migrations · Dataset versioning**

Then it tests the contract that actually matters:

- Can you roll back any prompt to a known-good state in under 5 minutes?
- Will today's request and yesterday's request produce comparable outputs?
- Can you re-run last quarter's evals and get the same numbers?

If any answer is "no," the corresponding domain has a real fail — not just a tooling gap.

The server itself runs no LLM. It delivers a battle-tested skill + reference into whatever LLM you're already paying for. Free to use, free to host, identical behavior across all three vendors.

---

## Quick install

> **Endpoint** — `https://ai-versioning-audit-mcp.levitin.workers.dev/mcp`

<details open>
<summary><b>Claude Desktop</b></summary>

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "ai-versioning-audit": {
      "url": "https://ai-versioning-audit-mcp.levitin.workers.dev/mcp"
    }
  }
}
```

Restart Claude Desktop. The `start_versioning_audit` tool and `versioning-audit` prompt will appear.
</details>

<details>
<summary><b>Claude.ai (web)</b></summary>

Settings → **Connectors** → **Add custom connector** → paste:

```
https://ai-versioning-audit-mcp.levitin.workers.dev/mcp
```
</details>

<details>
<summary><b>ChatGPT</b> (Pro / Team / Enterprise)</summary>

Settings → **Connectors** → **Custom MCP** → paste the URL above.
</details>

<details>
<summary><b>OpenAI Responses API</b></summary>

```ts
const response = await openai.responses.create({
  model: "gpt-4.1",
  tools: [{
    type: "mcp",
    server_label: "ai-versioning-audit",
    server_url: "https://ai-versioning-audit-mcp.levitin.workers.dev/mcp",
  }],
  input: "Audit my project's versioning discipline.",
});
```
</details>

<details>
<summary><b>Gemini CLI</b></summary>

`~/.gemini/settings.json`:

```json
{
  "mcpServers": {
    "ai-versioning-audit": {
      "httpUrl": "https://ai-versioning-audit-mcp.levitin.workers.dev/mcp"
    }
  }
}
```
</details>

---

## How to use it

After install, in any conversation with your LLM:

```
You: audit my project's versioning discipline
LLM: [calls start_versioning_audit, then walks your repo]
```

That's it. The model handles the rest: scoping where prompts/models/schemas/datasets live, classifying findings as PASS / FAIL / GAP / INACCESSIBLE, and producing a verdict — **REPRODUCIBLE**, **PARTIALLY REPRODUCIBLE**, or **NOT REPRODUCIBLE**.

For a focused review on one domain:

```
You: just audit how we pin models
LLM: [calls get_discipline_domain("model-pinning")]
```

---

## What the audit looks like

```markdown
# AI Versioning Discipline Audit
## Project: invoice-classifier
## Date: 2026-05-07
## Scope: src/ai (prompts), src/llm (model calls), schemas/, evals/

## Verdict
PARTIALLY REPRODUCIBLE — the team can roll back code but not prompts or
the model. Production six months ago is not recoverable as a behavior,
only as a checkout.

## Hard Fails
### F1. Model uses moving alias
- What I found: src/llm/client.ts:23 calls
  `anthropic.messages.create({ model: 'claude-sonnet-4-latest' })`.
- Why it matters: same code, different model behavior over time.
  Last quarter's evals are not comparable to this week's.
- Fix: pin to an explicit version (e.g. claude-sonnet-4-5-20250929).
  Add deprecation-watch automation.

### F2. Prompts not versioned
- What I found: prompts live in code as template literals across
  12 files in src/ai/. No PromptLayer, Langfuse, or git tag policy.
- Why it matters: rolling back a prompt requires `git blame` plus
  intuition. No 5-minute revert path.
- Fix: extract to src/ai/prompts/ as named files. Tag releases.
  Document rollback procedure.

## Reproducibility test
- Can the team reproduce last week's production behavior? — **No**, F1+F2.
- Can the team roll back any prompt in <5 minutes? — **No**, F2.
- Can the team re-run last quarter's evals? — **Partial**, dataset is
  versioned (eval/v3.csv) but model is not.

## What I'd install
- LiteLLM proxy at src/llm/. Routes all 14 model calls through one
  pinning point. Cheapest fix, biggest reproducibility win.
- Move prompts into src/ai/prompts/*.txt. Tag releases. Skip Langfuse
  for now — not enough prompts to justify it.
...
```

The full audit format is defined by the [skill](content/SKILL_versioning_audit.md).

---

## What gets checked

The reference covers four domains. Highlights:

| Domain | What this catches |
|---|---|
| **Prompt versioning** | Prompts in Notion, no rollback procedure, untested rollback, "the prompt I sent last week" not recoverable |
| **Model pinning** | `latest` aliases, no deprecation watch, model upgrades silently changing output, no eval gating on model change |
| **Schema migrations** | Output shape changes without consumer updates, optional fields treated as required, no migration path |
| **Dataset versioning** | Eval set in a notebook, golden set silently mutated, can't re-run quarterly evals reproducibly |

The full reference — including specific tools recommended for each domain and the minimum-viable-setup — is at [content/AI_VERSIONING_DISCIPLINE.md](content/AI_VERSIONING_DISCIPLINE.md).

---

## How it works

```
┌────────────────┐      MCP      ┌──────────────────┐      reads      ┌──────────────┐
│  Your LLM      │ ───────────►  │  This server     │                 │  Your repo   │
│  (Claude /     │  start_audit  │  (Cloudflare     │                 │  (filesystem │
│   ChatGPT /    │ ◄───────────  │   Worker)        │                 │   tools used │
│   Gemini)      │   skill +     │                  │                 │   by your    │
└────────────────┘   discipline  └──────────────────┘                 │   LLM)       │
       │                                                              └──────┬───────┘
       │                       walks code, tests reproducibility             │
       └──────────────────────────────────────────────────────────────────► │
                              produces audit report
```

**Passive design.** The server returns text; the LLM does the audit. This is deliberate:

- **Free.** No LLM costs on the server side. Cloudflare Workers free tier covers it.
- **Private.** Your code never leaves your machine. The server only sees the audit's `start` call.
- **Portable.** Works the same in Claude, ChatGPT, and Gemini — no vendor-specific glue.

---

## What the server exposes

| Type | Name | Description |
|---|---|---|
| Tool | `start_versioning_audit` | Begin the audit. Returns the skill + discipline reference + a directive to scope the project first. Optional args: `project_hint`, `depth` (`quick` or `full`). |
| Tool | `get_discipline_domain` | Fetch one domain by id (`prompt-versioning`, `model-pinning`, `schema-migrations`, `dataset-versioning`, `minimum-viable-setup`). |
| Prompt | `versioning-audit` | Same as the tool; surfaces in clients that show prompts (Claude Desktop, Claude.ai). |
| Resource | `skill://ai-versioning-audit` | The audit skill as an attachable markdown resource. |
| Resource | `discipline://ai-versioning` | The discipline reference as an attachable markdown resource. |

---

## Privacy

- **No authentication.** Public read-only endpoint.
- **No tracking.** No analytics, no per-user logs, no data collection.
- **No code uploads.** The server only sees that an audit started, not what's being audited.
- **Cloudflare's standard logs** apply (request IPs, timing) — typical for any Workers deployment.

If you'd rather not send any signal to this server, fork and host your own copy in 5 minutes.

---

## Run your own copy

```bash
git clone git@github.com:teionarr/ai-versioning-audit-mcp.git
cd ai-versioning-audit-mcp
npm install
npx wrangler login
npm run deploy
```

Free Cloudflare account is enough. After first deploy you'll have your own `https://ai-versioning-audit-mcp.<your-subdomain>.workers.dev`.

To bind a custom domain (`versioning.example.com`), the zone must be on Cloudflare DNS — uncomment the `routes` block in `wrangler.toml`.

---

## Local development

```bash
npm install
npm run dev          # boots wrangler on :8787
```

Test the protocol with the [MCP Inspector](https://github.com/modelcontextprotocol/inspector):

```bash
npx @modelcontextprotocol/inspector
```

Point it at `http://localhost:8787/mcp`. List tools, prompts, and resources. Call `start_versioning_audit` and confirm the kit returns.

---

## Project layout

```
ai-versioning-audit-mcp/
├── src/
│   ├── index.ts             # Worker entry: tools, prompt, resources, landing
│   ├── kit.ts               # Builds the audit kit (skill + reference + begin block)
│   ├── content.ts           # Generated string constants — do not edit
│   └── discipline-index.ts  # Domain parser for get_discipline_domain
├── content/
│   ├── SKILL_versioning_audit.md
│   └── AI_VERSIONING_DISCIPLINE.md
├── scripts/
│   └── sync-content.mjs     # Regenerates src/content.ts from content/*.md
├── wrangler.toml
└── package.json
```

To edit the audit content, change the markdown in `content/`, then `npm run sync-content`.

---

## Sibling project

This is one of two AI audit MCPs. The other:

> **AI Security Review MCP** — pre-launch security audit for AI features.
> [github.com/teionarr/ai-security-review-mcp](https://github.com/teionarr/ai-security-review-mcp)
> URL: `https://ai-security-review-mcp.levitin.workers.dev/mcp`

Install both. They're complementary: security review tells you whether it's safe to ship; versioning audit tells you whether you can roll back when it isn't.

---

## Why this exists

Versioning is the silent killer of AI features. The team ships, the model gets deprecated, the prompt gets a "small tweak," the eval set gets cleaned up — and six months later nobody can answer "why did this output change?" because production is no longer reproducible.

This audit forces the question. Read the discipline, fork it, hold it against your own project.

---

## License

MIT. The skill and discipline content is original work by [@teionarr](https://github.com/teionarr).

If this saves you a real incident, [say hi](https://github.com/teionarr/ai-versioning-audit-mcp/issues).
