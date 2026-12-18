# @cuehuman/mcp

<!-- generated:intro:start -->
With one API call to CueHuman, your agents can request approvals, files, or data from humans (your customers, vendors, or teammates) via email or SMS. The human responds on a branded page with your name and logo, and your agent receives a verified, signed payload.
<!-- generated:intro:end -->

This is the MCP server for [CueHuman](https://cuehuman.ai). It gives any MCP host those calls as tools: ask a human, wait for the answer, and manage the humans your organization holds.

## Before you start

- Node.js 20 or later.
- An agent's API key from the Developer Portal. Each agent has two. Start with the `cue_test_` key: its requests are sent by email, to members of your organization only, and are free. The `cue_live_` key reaches any human.
- Email works on every plan. SMS is an add-on on the Pro and Enterprise plans, for US numbers, and needs your organization's carrier registration, which CueHuman handles. See [Plans](https://cuehuman.ai/plans).

## Install

The server runs over standard I/O. The host starts it with `npx -y @cuehuman/mcp` and passes the key in `CUEHUMAN_API_KEY`.

### Claude Code

```bash
claude mcp add --env CUEHUMAN_API_KEY="cue_test_..." --transport stdio cuehuman -- npx -y @cuehuman/mcp
```

### Claude Desktop, Cursor, Gemini CLI, Antigravity and Cline

These hosts read the same JSON, each from its own file.

```json
{
  "mcpServers": {
    "cuehuman": {
      "command": "npx",
      "args": ["-y", "@cuehuman/mcp"],
      "env": {
        "CUEHUMAN_API_KEY": "cue_test_..."
      }
    }
  }
}
```

| Host | File |
|---|---|
| Claude Desktop | `claude_desktop_config.json`, opened from Settings > Developer > Edit Config. Quit Claude Desktop and open it again afterwards. |
| Cursor | `.cursor/mcp.json` in the project, or `~/.cursor/mcp.json` |
| Gemini CLI | `.gemini/settings.json` in the project, or `~/.gemini/settings.json` |
| Antigravity | `.agents/mcp_config.json` in the workspace, or `~/.gemini/config/mcp_config.json` |
| Cline | `cline_mcp_settings.json`, opened from the MCP Servers panel: Configure, then Configure MCP Servers |

### VS Code

Add the server to `~/.copilot/mcp-config.json`:

```json
{
  "mcpServers": {
    "cuehuman": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@cuehuman/mcp"],
      "env": {
        "CUEHUMAN_API_KEY": "cue_test_..."
      },
      "tools": ["*"]
    }
  }
}
```

### Codex

Add the server to `~/.codex/config.toml`. Codex ends a tool call after 60 seconds unless `tool_timeout_sec` says otherwise, and `cuehuman_wait_for_request` waits up to 600.

```toml
[mcp_servers.cuehuman]
command = "npx"
args = ["-y", "@cuehuman/mcp"]
tool_timeout_sec = 600

[mcp_servers.cuehuman.env]
CUEHUMAN_API_KEY = "cue_test_..."
```

### opencode

```bash
opencode mcp add cuehuman --env CUEHUMAN_API_KEY="cue_test_..." -- npx -y @cuehuman/mcp
```

### Zed

Add the server to your Zed settings file:

```json
{
  "context_servers": {
    "cuehuman": {
      "command": "npx",
      "args": ["-y", "@cuehuman/mcp"],
      "env": {
        "CUEHUMAN_API_KEY": "cue_test_..."
      }
    }
  }
}
```

## Check that it worked

| Host | The server is running when |
|---|---|
| Claude Code | `claude mcp list` shows `cuehuman` as connected |
| Claude Desktop | a new chat lists `cuehuman` under Connectors in the + menu |
| Cursor | Cursor Settings lists `cuehuman` and its tools under MCP |
| Gemini CLI | `gemini mcp list` shows `cuehuman` |
| Antigravity | `/mcp` lists `cuehuman` |
| Cline | the MCP Servers panel lists `cuehuman` |
| VS Code | MCP: List Servers, from the Command Palette, lists `cuehuman` |
| Codex | `codex mcp list` shows `cuehuman` |
| opencode | `opencode mcp list` shows `cuehuman` |
| Zed | Settings > AI > MCP Servers shows `cuehuman` with a green dot |

## A first call

Ask the agent to read your CueHuman organization. It calls `cuehuman_get_organization`, and the answer names your organization and its plan.

Then ask it to send you a decision and wait, with your own address in place of the example: "Ask me at jane@example.com whether to deploy, and wait for my answer." It calls `cuehuman_create_request`, then `cuehuman_wait_for_request`. Answer from the link in the email, and the agent reads your answer.

## Troubleshooting

- **Every call fails with "CUEHUMAN_API_KEY environment variable is not set".** The host started the server without the key. Put the key in the host's configuration for the server, not in your shell, and start the host again.
- **`cuehuman_upload_attachment` refuses every file, or `cuehuman_download_files` refuses every folder.** The server reads files from, and saves files in, only the folders the host declares as its roots. A host that declares none needs `CUEHUMAN_UPLOAD_ROOT`.

## Configuration

| Variable | Required | Description |
|---|---|---|
| `CUEHUMAN_API_KEY` | Yes | The agent's API key, `cue_test_...` or `cue_live_...`. |
| `CUEHUMAN_API_URL` | No | The API's base URL, `https://api.cuehuman.ai` when not set. It must use `https`. |
| `CUEHUMAN_UPLOAD_ROOT` | No | A folder, or several separated by colons, that `cuehuman_upload_attachment` may read files from and `cuehuman_download_files` may save files in. Used only when the host declares no roots. Symbolic links are resolved before a path is checked. A file whose name starts with a dot or that looks like a credential, such as `*.key`, `*.pem`, an SSH key or anything under `.ssh` or `.aws`, is never uploaded from any folder. A file is never saved in a hidden folder, under a name that starts with a dot, or over a file that exists. |

## Tools

Each tool carries MCP annotations (read-only, destructive, open-world, idempotent), so that a host can decide what runs without asking. Each result has `structuredContent` with a `meta` block: the HTTP status, the retries made, whether a create returned an existing request, and the limits and quota left. A failed call returns an `isError` result with the API's `code` and `details`, whether sending it again can succeed, and a hint.

<!-- generated:tools:start -->
| Tool | Title | What it does | Arguments | Hints |
|---|---|---|---|---|
| `cuehuman_list_requests` | List Requests | Lists your requests, newest first, with optional filters. | `status`, `organization_human_id`, `external_human_id`, `type`, `created_after`, `created_before`, `limit`, `cursor` | read-only |
| `cuehuman_create_request` | Create a Request | Creates a request and sends the human a link to its request form, by email or SMS. | `webhook_name`, `callback_url`, `expires_in_seconds`, `external_task_id`, `organization_human_id`, `external_human_id`, `human`, `verify_human`, `verify_facts`, `prompt`, `allow_comment`, `type`, `schema`, `attachments`, `context` | contacts a human |
| `cuehuman_get_request` | Retrieve a Request | Returns one request with its current status, deliveries and, once the human has answered, the result. | `id` | read-only |
| `cuehuman_get_receipt` | Retrieve a Receipt | Returns the signed receipt of an answered request: the SHA-512 `hash` that the request's `receipt_hash` also carries, and two signatures over it, as a JWS in General JSON Serialization (RFC 7515): RSA-3072 (`PS512`) and ML-DSA-87 (NIST FIPS 204). | `id` | read-only |
| `cuehuman_wait_for_request` | Wait for a Human Response | Waits until the human answers the request, the request expires or is canceled, or `timeout_seconds` pass. | `id`, `timeout_seconds` | read-only |
| `cuehuman_reissue_request` | Reissue a Request | Creates a new request from an expired one, with a new request ID, action URL and expiry, and sends it to the human. | `id`, `webhook_name`, `callback_url`, `expires_in_seconds`, `external_task_id`, `human`, `verify_human`, `verify_facts`, `prompt`, `allow_comment`, `schema`, `context` | contacts a human |
| `cuehuman_nudge_request` | Send a Nudge | Sends the human a reminder for an active request, with the same action URL. | `id` | contacts a human |
| `cuehuman_cancel_request` | Cancel a Request | Cancels a request: its action URL stops working and its content is deleted for good. | `id`, `reason` | destructive |
| `cuehuman_list_humans` | List Humans | Lists your organization's humans, newest first, with optional exact-match filters. | `display_name`, `external_human_id`, `email`, `sms`, `limit`, `cursor` | read-only |
| `cuehuman_create_human` | Create a Human | Stores a human for your organization, with the addresses in `contacts`. | `external_human_id`, `display_name`, `contacts`, `metadata` | write |
| `cuehuman_get_human` | Retrieve a Human | Returns one human with the addresses your organization holds for them and the suppressions on each address. | `id` | read-only |
| `cuehuman_update_human` | Update a Human | Changes a human's `display_name`, `external_human_id` or `metadata`. | `id`, `external_human_id`, `display_name`, `metadata` | write |
| `cuehuman_delete_human` | Delete a Human | Deletes a human and the list of addresses held for them. | `id` | destructive |
| `cuehuman_add_contact` | Add a Contact | Adds an address to a human. | `id`, `channel`, `value`, `is_primary` | write |
| `cuehuman_remove_contact` | Remove a Contact | Removes an address from a human. | `id`, `contact_id` | destructive |
| `cuehuman_suppress_contact` | Suppress a Contact | Stops your organization's messages to one of a human's addresses. | `id`, `contact_id`, `reason` | destructive |
| `cuehuman_reverse_suppression` | Reverse a Suppression | Removes the suppression your organization put on an address, so that your messages to it can resume. | `id`, `contact_id` | write |
| `cuehuman_list_webhooks` | List Webhooks | Lists your organization's webhook profiles, newest first, with the events each one receives. | `name`, `is_active`, `limit`, `cursor` | read-only |
| `cuehuman_get_webhook` | Retrieve a Webhook | Returns one webhook profile by name, active or not. | `name` | read-only |
| `cuehuman_get_organization` | Retrieve the Organization | Returns your organization and the agent your key belongs to: the plan, which channels can send now, usage against the monthly quota, spend against the spend cap, and the agent's ratings. |  | read-only |
| `cuehuman_list_templates` | List Templates | Lists the templates CueHuman uses to write to your humans: the request, nudge and reissue messages on each channel, the opt-out notice on a first text, and the replies to STOP, START and HELP. |  | read-only |
| `cuehuman_get_template` | Retrieve a Template | Returns one template with every version, oldest first, and a sample of the current version filled with example values. | `id` | read-only |
| `cuehuman_upload_attachment` | Upload Attachments | Uploads local files and returns an attachment ID (`att_`) for each. | `file_paths`, `content_type` | write |
| `cuehuman_download_files` | Download Files | Saves the files of a request into a folder on the machine this server runs on: the files the human uploaded as the answer, or the files you attached. | `id`, `directory`, `source` | write |
| `cuehuman_get_reference` | Read the Reference | Returns reference text on one topic: how to receive and verify a webhook, how to verify a receipt, or what each error means. | `topic` | read-only |
<!-- generated:tools:end -->

## Run from source

```bash
git clone https://github.com/cuehuman/mcp-server.git
cd mcp-server
npm ci
npm test    # builds, then runs test/*.test.ts against the built server
# entrypoint: dist/index.js
```

To call the tools by hand:

```bash
CUEHUMAN_API_KEY="cue_test_..." \
  npx @modelcontextprotocol/inspector node dist/index.js
```

The files in `src/generated` are written from the [CueHuman OpenAPI description](https://api.cuehuman.ai/v1/openapi.yaml), so the tools match the API. Do not edit them by hand.

## Source, issues and releases

- **Source.** [cuehuman/mcp-server](https://github.com/cuehuman/mcp-server) is published from CueHuman's main codebase, one commit for each release.
- **Issues.** Report a bug or ask for a feature in [Issues](https://github.com/cuehuman/mcp-server/issues). For a security problem, write to security@cuehuman.ai instead.
- **Pull requests.** A pull request is welcome as a proposal. We apply an accepted change in the main codebase and it arrives here with the next release; merging it here would be overwritten by that release.
- **Releases.** Each release is on npm as [`@cuehuman/mcp`](https://www.npmjs.com/package/@cuehuman/mcp), built from this repository with provenance, and in the MCP Registry as `ai.cuehuman/mcp`.

## License

Apache-2.0. See [LICENSE](./LICENSE).
