import { McpAgent } from "agents/mcp";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { buildAuditKit } from "./kit.js";
import { SKILL_TEXT, DISCIPLINE_TEXT } from "./content.js";
import { getDomain, knownDomainIds } from "./discipline-index.js";

const SERVER_NAME = "ai-versioning-audit";
const SERVER_VERSION = "1.0.0";

export class VersioningAuditMCP extends McpAgent {
  server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  async init() {
    this.server.registerTool(
      "start_versioning_audit",
      {
        title: "Start AI versioning audit",
        description:
          "Begin an AI versioning-discipline audit on the user's current project. " +
          "Returns the AI Integration Lead skill instructions plus the four-domain " +
          "discipline reference, with a directive to scope the project (where prompts, " +
          "models, schemas, datasets live) using your own filesystem/repo tools before " +
          "producing findings. The audit ends with a verdict — REPRODUCIBLE, " +
          "PARTIALLY REPRODUCIBLE, or NOT REPRODUCIBLE — and a three-question " +
          "reproducibility test.",
        inputSchema: {
          project_hint: z
            .string()
            .max(500)
            .optional()
            .describe(
              "Optional one-line note about what the project is (e.g. 'Python " +
                "FastAPI app calling OpenAI + Pinecone'). Helps anchor the audit."
            ),
          depth: z
            .enum(["quick", "full"])
            .optional()
            .describe(
              "'full' (default) runs the full audit format. 'quick' returns " +
                "verdict + hard fails + reproducibility test only."
            ),
        },
      },
      async ({ project_hint, depth }) => ({
        content: [
          {
            type: "text",
            text: buildAuditKit({ projectHint: project_hint, depth }),
          },
        ],
      })
    );

    this.server.registerTool(
      "get_discipline_domain",
      {
        title: "Get versioning discipline domain",
        description:
          "Return one domain from the AI Versioning Discipline reference. Use " +
          "this when you want to fetch one slice at a time during a long audit " +
          "instead of loading the whole reference into context.",
        inputSchema: {
          domain: z
            .string()
            .describe(
              "Domain id. Examples: 'prompt-versioning', 'model-pinning', " +
                "'schema-migrations', 'dataset-versioning', 'minimum-viable-setup'."
            ),
        },
      },
      async ({ domain }) => {
        const body = getDomain(domain);
        if (!body) {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text:
                  `Unknown domain '${domain}'. ` +
                  `Known domains: ${knownDomainIds().join(", ")}`,
              },
            ],
          };
        }
        return { content: [{ type: "text", text: body }] };
      }
    );

    this.server.registerPrompt(
      "versioning-audit",
      {
        title: "AI versioning audit",
        description:
          "Run an AI Integration Lead versioning-discipline audit on the current " +
          "project. Loads the skill + discipline reference and starts at Step 1 (scope).",
        argsSchema: {
          project_hint: z.string().max(500).optional(),
          depth: z.enum(["quick", "full"]).optional(),
        },
      },
      ({ project_hint, depth }) => ({
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: buildAuditKit({ projectHint: project_hint, depth }),
            },
          },
        ],
      })
    );

    this.server.registerResource(
      "skill",
      "skill://ai-versioning-audit",
      {
        title: "AI versioning audit skill",
        description:
          "The audit skill: identity, four-step procedure (scope, walk domains, " +
          "test the contract, produce report), output format, behavior rules.",
        mimeType: "text/markdown",
      },
      async (uri) => ({
        contents: [
          {
            uri: uri.href,
            mimeType: "text/markdown",
            text: SKILL_TEXT,
          },
        ],
      })
    );

    this.server.registerResource(
      "discipline",
      "discipline://ai-versioning",
      {
        title: "AI Versioning Discipline reference",
        description:
          "Tool reference for prompt versioning, model pinning, schema migrations, " +
          "and dataset versioning. Includes minimum-viable-setup recommendations.",
        mimeType: "text/markdown",
      },
      async (uri) => ({
        contents: [
          {
            uri: uri.href,
            mimeType: "text/markdown",
            text: DISCIPLINE_TEXT,
          },
        ],
      })
    );
  }
}

const LANDING_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>AI Versioning Audit MCP</title>
  <style>
    :root { color-scheme: light dark; }
    body { font: 16px/1.6 -apple-system, system-ui, sans-serif; max-width: 640px; margin: 4rem auto; padding: 0 1.5rem; }
    code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    pre { background: #f4f4f4; padding: 1rem; border-radius: 6px; overflow-x: auto; }
    @media (prefers-color-scheme: dark) { pre { background: #1a1a1a; } }
    h1 { margin-bottom: 0.25rem; }
    .sub { color: #666; margin-top: 0; }
    .endpoints { margin-top: 2rem; }
    .endpoint { font-family: ui-monospace, monospace; font-size: 0.95rem; }
  </style>
</head>
<body>
  <h1>AI Versioning Audit MCP</h1>
  <p class="sub">A remote MCP server that runs the AI Integration Lead versioning-discipline audit through your own LLM.</p>

  <p>Add this server to Claude, ChatGPT, or Gemini and run <code>start_versioning_audit</code> on any AI project. Your client LLM walks the repo, audits prompt versioning, model pinning, schema migrations, and dataset versioning — then tells you whether you can actually reproduce production from six months ago.</p>

  <h2>Endpoints</h2>
  <ul class="endpoints">
    <li class="endpoint">Streamable HTTP: <code>/mcp</code></li>
    <li class="endpoint">SSE (legacy): <code>/sse</code></li>
  </ul>

  <h2>Add to Claude Desktop</h2>
  <pre>{
  "mcpServers": {
    "ai-versioning-audit": {
      "url": "https://ai-versioning-audit-mcp.levitin.workers.dev/mcp"
    }
  }
}</pre>

  <p>See the README on GitHub for ChatGPT and Gemini CLI install snippets.</p>
</body>
</html>`;

type Env = Record<string, unknown>;

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/sse" || url.pathname === "/sse/message") {
      return VersioningAuditMCP.serveSSE("/sse").fetch(request, env, ctx);
    }

    if (url.pathname === "/mcp") {
      return VersioningAuditMCP.serve("/mcp").fetch(request, env, ctx);
    }

    if (url.pathname === "/healthz") {
      return new Response("ok", {
        status: 200,
        headers: { "content-type": "text/plain" },
      });
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(LANDING_HTML, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=300",
        },
      });
    }

    return new Response("Not found", { status: 404 });
  },
};
