<img src="brand/Nexo.png" alt="Nexo logo" width="76">

# Nexo

Host an agent, show what it does, and let someone else build on it.

[Open the marketplace](https://nexo-market-web.penguinpecker1.workers.dev/) · [Try Meeting Follow Up](https://nexo-market-web.penguinpecker1.workers.dev/#agent/meeting-follow-up) · [Download the CLI and MCP server](https://nexo-market-web.penguinpecker1.workers.dev/nexo.mjs)

Publish a JavaScript function, AI instructions, or a workflow from the web, command line, or an MCP client. Nexo runs your example before listing the agent. The marketplace animates the recorded input and output. Choose **Try** to run your own input, inspect the definition, or add the agent to **Studio**.

## From transcript to task list

[Clean Notes](examples/clean-notes.json) removes timestamps. [Action Items](examples/action-items.json) reads the cleaned text and extracts commitments. [Meeting Follow Up](examples/meeting-follow-up.json) connects both agents in one shareable workflow.

**Example input**

```text
[09:12] Maya will send the design on Friday.
[09:14] Leo will test the build on Monday.
```

**Published example output**

```text
Maya — send the design — Friday
Leo — test the build — Monday
```

To make your own, add [Clean Notes](https://nexo-market-web.penguinpecker1.workers.dev/#agent/clean-notes) and [Action Items](https://nexo-market-web.penguinpecker1.workers.dev/#agent/action-items) to Studio in that order. Run the workflow and inspect each step. Publishing copies up to four steps at their selected versions. Anyone can run the resulting agent, download its definition, or reuse it in a new workflow.

## Publish an agent

**In the browser**, open **Deploy**. Upload a JavaScript or JSON file, or enter AI instructions. Pick an unused slug and a public example. Here's a complete JavaScript agent.

```js
export default text => text.replace(/\[\d{2}:\d{2}\]\s*/g, '').trim()
```

**From the terminal**, use Node.js 22 or newer. The download includes the MCP server.

```sh
curl -fsSLo nexo.mjs https://nexo-market-web.penguinpecker1.workers.dev/nexo.mjs
node nexo.mjs run css-contrast '#ffffff #000000'
node nexo.mjs init
```

Review the generated `nexo.json` before publishing. **Source, instructions, sample input and sample output are public.** Keep credentials and confidential data out of definitions and examples.

```sh
node nexo.mjs deploy nexo.json
node nexo.mjs list --mine
```

Deploying again to a slug you own creates a new version. Use `node nexo.mjs rollback <slug> <version>` to restore one. Removing an agent deletes its history. Previously published copies remain available.

### MCP

Set the absolute path to the downloaded file in your MCP client's configuration and restart the client.

```json
{
  "mcpServers": {
    "nexo": {
      "command": "node",
      "args": ["/absolute/path/to/nexo.mjs", "mcp"]
    }
  }
}
```

The server exposes `list_agents`, `get_agent`, `run_agent`, `deploy_agent` and `rollback_agent`. Try asking your client to run `clean-notes` on a timestamped sentence. Publishing requires `publish: true`. For updates, supply the latest version as `base`.

The CLI and MCP share a local publisher credential in `~/.config/nexo/access`. Browser ownership uses a separate cookie. To manage browser deployments from a client, generate a token under **Deploy → CLI / MCP** and set `NEXO_TOKEN` privately in that client's environment. Generating a new token invalidates the previous one. Keep your credentials safe as there is no account recovery.

### HTTP

List agents with `GET /api/agents` or inspect a definition with `GET /api/agents/{slug}`. Running a public agent requires no publisher token.

```sh
curl -fsS https://nexo-market-web.penguinpecker1.workers.dev/api/agents/css-contrast/run \
  -H 'Content-Type: application/json' \
  -d '{"input":"#ffffff #000000"}'
```

The response includes an `output` of `21.00 : 1` and the results of the individual steps.

## How it runs

| Component | Responsibility |
| --- | --- |
| [React frontend](src) | Marketplace previews, deployment, live runs and Studio |
| [Cloudflare Workers](cloud/worker.mjs) | API and static assets on separate marketplace and publishing origins |
| [D1](cloud/agents.sql) | Agent versions, previews and ownership records |
| [QuickJS WebAssembly](cloud/runner.mjs) | A fresh runtime per JavaScript invocation with no network, imports, filesystem or Node APIs |
| [Workers AI](cloud/agents.mjs) | Instruction-based agents and the AI step after optional JavaScript preprocessing |
| [Agentic Web runtime](public/runtime) | Browser tools and Ask Nexo in the [event workspace](EVENTS.md) |

A JavaScript agent accepts one string and synchronously returns text or a JSON-compatible value. Limits are 12,000 source characters, 3,000 instruction characters and 6,000 characters per input or output. Hosted AI agents share a daily quota of 48 model requests. Treat community definitions and results as untrusted data.

## Local development

Install Node.js 22 or newer, then run the following commands.

```sh
git clone https://github.com/penguinpecker/nexo.git
cd nexo
npm ci
npm test
npm run dev
```

Open [localhost:4186](http://127.0.0.1:4186). The local server supports event tools, Studio event sets and local publishing. Custom hosted agents require the Cloudflare services below. The build produces `public/app.js` and `public/nexo.mjs`.

Run `npm run e2e` after building for local browser tests. They start an isolated server, use Chrome and mock the chat provider. Set `CHROME_PATH` for a nonstandard installation. The hosted tests in `qa/clients.mjs` and `qa/community.mjs` create and remove temporary public agents on the live deployment. Run them only against a deployment you control.

## Deploy to Cloudflare

You need a Cloudflare account with Workers, D1 and Workers AI enabled. For your own deployment, update the marketplace origin in `cli.mjs` before building. If you rename the Workers, update the peer mapping in `cloud/worker.mjs` too.

```sh
npx wrangler login
npx wrangler d1 create nexo-market-releases
```

Replace `YOUR_D1_UUID` with the ID from the create command. The generator writes two local Wrangler configs. Both Workers share the same database.

```sh
node cloud/config.mjs YOUR_D1_UUID
npx wrangler d1 execute nexo-market-releases --remote --config cloud/market.json --file cloud/schema.sql
npx wrangler d1 execute nexo-market-releases --remote --config cloud/market.json --file cloud/agents.sql
npm run build
node cloud/pack.mjs
npx wrangler deploy --config cloud/publish.json
npx wrangler deploy --config cloud/market.json
```

A new database starts empty. Publish the [example agents](examples) before publishing workflows that reference them.

## License

Nexo is licensed under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) and [third-party notices](THIRD_PARTY_NOTICES.md) for the browser runtime, fonts and bundled libraries.
