/**
 * AUTO-GENERATED FILE - DO NOT EDIT MANUALLY.
 *
 * Generated from the CueHuman OpenAPI description (https://api.cuehuman.ai/v1/openapi.yaml),
 * so the tools match the API. Each release writes this file again.
 */
/**
 * Extension -> MIME, for the file types the API accepts.
 * Lets cuehuman_upload_attachment derive `content_type` from a file path.
 */
export const EXTENSION_CONTENT_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".odt": "application/vnd.oasis.opendocument.text",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".rtf": "application/rtf",
  ".csv": "text/csv",
  ".tsv": "text/tab-separated-values",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ods": "application/vnd.oasis.opendocument.spreadsheet",
  ".json": "text/json",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".odp": "application/vnd.oasis.opendocument.presentation",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".tiff": "image/tiff",
  ".tif": "image/tiff",
  ".bmp": "image/bmp",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".m4a": "audio/mp4",
  ".weba": "audio/webm",
  ".aac": "audio/aac",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".avi": "video/x-msvideo",
  ".zip": "application/zip",
  ".gz": "application/gzip",
  ".tgz": "application/gzip",
  ".tar": "application/x-tar",
  ".7z": "application/x-7z-compressed",
  ".rar": "application/vnd.rar"
};

/** A JSON Schema 2020-12 fragment, as the contract declares it. */
export type JsonSchema = Record<string, unknown>;

export interface ToolAnnotations {
  readOnlyHint: boolean;
  destructiveHint: boolean;
  idempotentHint: boolean;
  openWorldHint: boolean;
}

export interface McpToolDefinition {
  name: string;
  /** The contract operation this tool covers. Absent on a tool that calls no operation (MCP_TOOLS_WITHOUT_OPERATION). */
  operationId?: string;
  title: string;
  description: string;
  annotations: ToolAnnotations;
  /** Exact JSON Schema, including `if/then` type bindings; what the conformance test validates. */
  inputSchema: JsonSchema & {
    type: 'object';
    properties: Record<string, JsonSchema>;
    required?: string[];
  };
  /** Descriptive, never restrictive: every field optional, unknown fields allowed. */
  outputSchema: JsonSchema & { type: 'object'; properties: Record<string, JsonSchema> };
}

/**
 * Which tool covers which contract operation. Deliberately not 1:1: `getRequest` is
 * covered by a plain read, a long-polling wait and a tool that reads the request and then
 * saves its files, and `presignUpload` by a tool that also performs the S3 PUT. The parity
 * and schema-conformance tests read this rather than carrying their own copies.
 */
export const MCP_TOOL_OPERATIONS: Readonly<Record<string, readonly string[]>> = {
  "createRequest": [
    "cuehuman_create_request"
  ],
  "listRequests": [
    "cuehuman_list_requests"
  ],
  "getRequest": [
    "cuehuman_get_request",
    "cuehuman_wait_for_request",
    "cuehuman_download_files"
  ],
  "getRequestReceipt": [
    "cuehuman_get_receipt"
  ],
  "cancelRequest": [
    "cuehuman_cancel_request"
  ],
  "reissueRequest": [
    "cuehuman_reissue_request"
  ],
  "sendNudge": [
    "cuehuman_nudge_request"
  ],
  "presignUpload": [
    "cuehuman_upload_attachment"
  ],
  "listWebhooks": [
    "cuehuman_list_webhooks"
  ],
  "getWebhook": [
    "cuehuman_get_webhook"
  ],
  "createHuman": [
    "cuehuman_create_human"
  ],
  "listHumans": [
    "cuehuman_list_humans"
  ],
  "getHuman": [
    "cuehuman_get_human"
  ],
  "updateHuman": [
    "cuehuman_update_human"
  ],
  "deleteHuman": [
    "cuehuman_delete_human"
  ],
  "addHumanContact": [
    "cuehuman_add_contact"
  ],
  "removeHumanContact": [
    "cuehuman_remove_contact"
  ],
  "createHumanSuppression": [
    "cuehuman_suppress_contact"
  ],
  "deleteHumanSuppression": [
    "cuehuman_reverse_suppression"
  ],
  "getOrganization": [
    "cuehuman_get_organization"
  ],
  "listTemplates": [
    "cuehuman_list_templates"
  ],
  "getTemplate": [
    "cuehuman_get_template"
  ]
};

/** Tools that call no API operation. Each is proven to make no call by the MCP test suite. */
export const MCP_TOOLS_WITHOUT_OPERATION: readonly string[] = ["cuehuman_get_reference"];

/** Reference text by topic, as cuehuman_get_reference returns it. */
export const MCP_REFERENCE: Readonly<Record<'webhooks' | 'receipts' | 'errors', string>> = {
  "webhooks": "## Webhooks\n\n### The webhook event\n\nThe body of a webhook: what happened, and to which request. It does not carry the human's answer, which you read with `cuehuman_get_request`. Every property is always present, and a retry sends the same body.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `event_id` | String | The event's ID. Every attempt to deliver this event carries the same value, also in the `X-CueHuman-Event-Id` header: keep the IDs you have processed and skip a repeat. Each event has its own ID, even two of the same type for one request. A test event sent from the Developer Portal has a new ID on every send, a UUIDv7 whose time part is zero, so it begins with `00000000-0000-7`. |\n| `event` | String (`enum`) | What happened. These seven are the only events a webhook can receive: there is none for a request being created, completed, reissued, nudged or rated, or for a verification code being sent or accepted. Its values are listed under the table. |\n| `sub_event` | String (`enum`), nullable | The detail of the event: the channel, who canceled, why the request expired or why a message failed. Null when the event has none (`request.human_submitted`, `request.human_viewed`). On `request.notification_failed`: after `permanent_bounce`, `text_invalid`, `text_invalid_message`, `text_unreachable` or `text_blocked`, CueHuman tries the human's next address by itself, so do not create a new request in response. `unreachable` follows when no address is left. After any other value no other address is tried. Its values are listed under the table. |\n| `organization_id` | String, 25 chars | Your organization's ID (`org_` plus 21 characters). |\n| `agent_id` | String, 25 chars, nullable | ID of the agent the request belongs to (`agt_`), the same as `agent_id` on the request. Use it to choose the key that can read the request: `cuehuman_get_organization` returns the `agent.id` and `agent.name` of the key that calls it. Null once that agent is deleted. |\n| `request_id` | String, 25 chars | The request ID (`req_` plus 21 characters) of the request the event is about. |\n| `external_task_id` | String, ≤ 255 chars, nullable | The request's `external_task_id`, or null when it has none. |\n| `is_test` | Boolean | True when the request was created with a `cue_test_` key. Test and live requests send to the same webhook profiles, so check this before acting on an event. |\n| `occurred_at` | String (ISO 8601) | When the event happened, or for a message event when CueHuman learned of it. A `ttl` expiry carries the request's `expires_at`. |\n\n**`event` values:**\n- `request.human_submitted`: The human submitted an answer.\n- `request.human_viewed`: The human had the request form at least half visible in a foreground tab for one continuous second. Sent once per browser tab and at most 10 times per request. A view of an answered or ended request sends nothing, and so does a view from a browser signed in to the Developer Portal as a member of your organization. Test requests go only to members, so open one in a browser that is not signed in to see this event. It is not a delivery receipt and not consent.\n- `request.notification_dispatched`: A message was accepted for sending. `sub_event` is the channel. Sent for each message, nudges included.\n- `request.notification_delivered`: Delivery of a message was confirmed. `sub_event` is the channel.\n- `request.notification_failed`: A message to one address failed, or the request had no address to send to. `sub_event` gives the reason and says whether another address is tried.\n- `request.canceled`: The request was canceled. `sub_event` says where: `agent` or `portal`.\n- `request.expired`: The request ended without an answer and can be reissued. `sub_event` gives the cause. Sent once per request, up to about a minute after the expiry time.\n\n**`sub_event` values:**\n- `permanent_bounce`: The email hard bounced: the mailbox does not exist or refuses mail.\n- `complaint`: The human reported the email as spam.\n- `transient_bounce`: The email soft bounced, for example because the mailbox is full. The address is not suppressed.\n- `undetermined_bounce`: The email bounced and the mail server gave no clear reason. The address is not suppressed.\n- `rejected`: The email was refused before it was sent.\n- `rendering_failure`: The email could not be built.\n- `unreachable`: Final. Every address in a send failed, or a permanent failure left none to try: the rest are suppressed, or less than half the time to expiry remains. Can be sent more than once for a request.\n- `no_destination`: Final. The request named a human or an address and no address can be used: none is stored, or every stored one is suppressed. A request that gives only a `display_name` sends no such event.\n- `contact_conflict`: Final. One of the request's addresses belongs to another human, so nothing was sent. Create and reissue normally refuse this with `409` or `400`; it happens when the check could not run or another call took the address at the same moment.\n- `insufficient_time`: Final. CueHuman could not save the request until less than half the time to expiry remained, for example after an outage, so nothing was sent. The request expires as usual.\n- `agent`: On `request.canceled`: canceled through the API.\n- `portal`: On `request.canceled`: canceled in the Developer Portal.\n- `email`: The message was an email.\n- `sms`: The message was a text.\n- `ttl`: On `request.expired`: the request reached `expires_at` with no answer.\n- `verification_locked`: On `request.expired`: five wrong verification codes were entered within 10 minutes on a request with `verify_human: true`, or five wrong attempts at its `verify_facts` details over its life (`verification.locked_step` says which). The request expires at once and can be reissued at once. Check the address and the details you hold for the human first.\n- `organization_suspended`: On `request.expired`: CueHuman suspended your organization and expired its open requests about a minute later. The requests keep their content and can be reissued once the organization is reinstated. Until then your keys return `403 organization_suspended`.\n- `text_invalid`: The number is not valid. CueHuman suppresses it for every organization.\n- `text_invalid_message`: The carrier could not process the text for this number. CueHuman suppresses the number for every organization.\n- `text_unreachable`: The number cannot be reached, for good. CueHuman suppresses it for every organization.\n- `text_blocked`: The human's phone or plan blocks the sender. CueHuman suppresses the number for every organization.\n- `text_ttl_expired`: The text was not delivered within one hour. The number is not suppressed.\n- `text_carrier_unreachable`: The carrier could not be reached for a time. The number is not suppressed.\n- `text_carrier_blocked`: A carrier filtered the text. The number is not suppressed, and the failure counts against your organization's SMS `health`.\n- `text_spam`: The text was reported or classed as spam. The number is not suppressed, and the failure counts against your organization's SMS `health`.\n- `text_unknown`: The carrier gave no reason. The number is not suppressed.\n- `text_protect_blocked`: The number is outside the US. The number is not suppressed.\n\n**Example:**\n```json\n{\n  \"event_id\": \"019aa5b2-6c3d-7e41-8f2a-9b0c1d2e3f40\",\n  \"event\": \"request.human_submitted\",\n  \"sub_event\": null,\n  \"organization_id\": \"org_9f8e7d6c5b4a3K2mNpQ7t\",\n  \"agent_id\": \"agt_5Kp2VnQx4Bz7WdRsFt3cM\",\n  \"request_id\": \"req_8fK9xL2pQ1mZb4vNt7wYs\",\n  \"external_task_id\": \"task_ab12Cd345E\",\n  \"is_test\": false,\n  \"occurred_at\": \"2026-08-20T17:12:00.000Z\"\n}\n```\n\n### Webhook delivery\n\nCueHuman sends each event as an HTTP `POST` with a JSON body, from a background worker, usually within seconds but with no promised delivery time. An event can arrive hours after the action that caused it, so a short wait with no webhook does not mean none was sent. Events are not sent in order: a retried event can arrive after a later one. Order them by `occurred_at`, and read the request for its current state.\n\nAnswer `200` quickly and do the work afterwards. A delivery fails when your endpoint takes more than 8 seconds, when the connection fails, or when it answers `408`, `429` or any `5xx`. A failed delivery is tried again after about 10 seconds, 30 seconds, 60 seconds, 5 minutes, 15 minutes and 30 minutes, then about every hour until 24 hours after the first attempt: 30 attempts in all. A `Retry-After` header on a `429` or `503` lengthens the wait, up to 15 minutes. A redirect is not followed: any `3xx` and any other `4xx` end the delivery at once, and so does a URL that resolves to a private address. After the last failed attempt the event is not sent again, and `request.webhook_failed` is recorded in the request's events with `exhausted: true`.\n\nA retry can repeat a delivery your endpoint already processed, so make the endpoint safe to call twice with the same event. Every attempt carries the same `event_id`, in the body and in the `X-CueHuman-Event-Id` header: keep the IDs you have processed and skip one you have seen. No header numbers the attempts. The body is the same bytes on every attempt.\n\nEvery delivery has the headers `Content-Type: application/json`, `User-Agent: CueHuman-Webhook-Dispatcher/1.0`, `X-CueHuman-Event` (the event name) and `X-CueHuman-Event-Id` (a copy of `event_id`; the signature covers the body). A profile with `signing_enabled` adds `X-Timestamp` and `X-CueHuman-Signature`. Headers set on the profile in the Developer Portal are added last and are not covered by the signature.\n\n### Callback URL\n\nA request can carry an address of its own in `callback_url`. Use it when whatever is waiting has an address for this one request, such as a paused workflow run that resumes when its address is called. CueHuman calls the address once, when the request ends: `request.human_submitted`, `request.expired` or `request.canceled`. No other event is sent to it.\n\nThe call is the same HTTP `POST` as a webhook delivery, with the same body and headers, the same 8-second limit and the same retries. It is not signed and carries none of a profile's headers: the address is the secret, so keep it private. The body does not contain the answer. Read the request with `cuehuman_get_request` to get it, and check its `status` there.\n\nA request can name a webhook profile in `webhook_name` as well. The two are sent separately, each with its own retries, and both carry the same `event_id`.\n\nThe agent must have Callback URLs turned on in the Developer Portal; `agent.allow_callback_url` on `cuehuman_get_organization` shows whether it is. The address must be a public HTTPS address. A reissue takes its own `callback_url` and never copies the parent's. Every read returns the address masked, showing only its host and its last four characters: `https://workflows.example.com/••••••••345E`.\n\n### Verify a webhook signature\n\n`X-CueHuman-Signature` is `t=<unix seconds>,v1=<signature>`. The signature is the hex HMAC-SHA256 of `<t>.<raw request body>`, keyed with the profile's whole signing secret, `whsec_` included. Each profile has its own secret, shown once in the Developer Portal. Compute the signature over the raw body bytes, before parsing the JSON. Reject a delivery whose `t` is more than 300 seconds from your clock, and compare in constant time.\n\n```javascript\nimport crypto from 'node:crypto';\nimport express from 'express';\n\nconst app = express();\n\n// express.raw keeps the body as the bytes CueHuman signed.\napp.post('/cuehuman-webhook', express.raw({ type: 'application/json' }), (req, res) => {\n  const signature = req.get('X-CueHuman-Signature') ?? '';\n  if (!verifyCueHumanWebhook(req.body, signature, process.env.CUEHUMAN_WEBHOOK_SECRET)) {\n    return res.status(401).end();\n  }\n  res.status(200).end();\n  const event = JSON.parse(req.body.toString('utf8'));\n  // Do the work here, after answering.\n});\n\napp.listen(3000);\n\nfunction verifyCueHumanWebhook(rawBody, signatureHeader, secret, toleranceSeconds = 300) {\n  const parts = Object.fromEntries(signatureHeader.split(',').map((part) => part.split('=')));\n  const timestamp = Number(parts.t);\n  if (!Number.isFinite(timestamp) || !parts.v1) return false;\n  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > toleranceSeconds) return false;\n\n  const expected = crypto.createHmac('sha256', secret).update(`${parts.t}.`).update(rawBody).digest();\n  const received = Buffer.from(parts.v1, 'hex');\n  return received.length === expected.length && crypto.timingSafeEqual(received, expected);\n}\n```",
  "receipts": "## Verify a receipt\n\nEvery answered request carries `receipt_hash`: the SHA-512 fingerprint of the request the human answered and what they submitted. `cuehuman_get_receipt` returns the receipt: that hash, signed twice as a JWS in General JSON Serialization (RFC 7515), with RSA-3072 (`PS512`) and with ML-DSA-87 (NIST FIPS 204), a post-quantum signature designed to resist attacks by future quantum computers. The two rest on unrelated mathematics, so a receipt checked with both can only be forged by breaking both. It lets you show later, to anyone, that the request and the answer you hold are the ones CueHuman recorded.\n\nFirst, read the request with `cuehuman_get_request` and build one flat JSON object with exactly 30 keys, for receipt version 1 (the receipt's `version`). The first is `receipt_version`, the number 1. Twenty-three come from the request as they are: `request_id`, `organization_id`, `agent_id`, `external_task_id`, `reissued_from`, `is_test`, `type`, `prompt`, `schema`, `context`, `config`, `allow_comment`, `webhook_name`, `human`, `attachments`, `created_at`, `expires_at`, `verify_human`, `result`, `comment`, `submitted_at`, `submitted_ip` and `submitted_user_agent`, with each attachment left without its `download_url` and `upload_status`, and each file in `result.files` without its `download_url`. Six come from `verification`: `verification_method` (its `method`), `verified_contact`, `verified_at`, `verified_ip`, `verified_user_agent` and `verification_facts` (its `facts`). Every key is always present: one that does not apply, such as all six on a request without `verify_human`, is `null`. Left out, because each can change after the answer: `status`, `completed_at`, `human_rating`, `deliveries`, the nudge and cancel fields, `purged_at`, `organization_human_id` and `external_human_id`. Numbers in `context` and `config` stay numbers, decimals included.\n\nThen serialize the object as RFC 8785 canonical JSON (keys sorted, no spaces), hash its UTF-8 bytes with SHA-512 and compare the lowercase hex with `receipt_hash`. Next, check the signatures. `jws.payload` is that hash as UTF-8, base64url-encoded. Fetch `GET /.well-known/jwks.json` on the API host (no key needed). For each entry of `jws.signatures`, decode `protected` to read its `alg` and `kid`, take the key with that `kid`, and verify `signature` (base64url) over the ASCII bytes of `protected`, a period and `payload`: `PS512` is RSA-PSS with SHA-512 and a 64-byte salt, and `ML-DSA-87` is pure ML-DSA with an empty context. A JOSE library that reads General JSON Serialization stops at the first signature that verifies, so verify each entry on its own (for example as a flattened JWS) and require both. A receipt is genuine only if every signature you check is valid. Check both for full assurance, as the sample does (it needs Node.js 24 or later); where your platform cannot verify ML-DSA yet, the RSA signature alone proves the receipt today. Earlier keys stay in the list, so an old receipt still verifies after a key is replaced.\n\nA receipt proves the request and the answer were not changed after CueHuman recorded them, not who the human is: `verification` says what the human proved. Each file attachment is pinned by its `sha512`; a file the human uploaded is covered by its name, type and size. Once the request's content is deleted, by a cancel or at the end of your retention period, CueHuman no longer returns the fields the hash covers, so store the request with its receipt when you need it later: your saved copy can be checked at any time.\n\n```javascript\nimport crypto from 'node:crypto';\n\nconst API = 'https://api.cuehuman.ai';\n\n// RFC 8785 canonical JSON for the values a receipt holds: sorted keys, no spaces.\nfunction canonicalize(value) {\n  if (value === null || typeof value !== 'object') return JSON.stringify(value);\n  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;\n  const keys = Object.keys(value).filter((key) => value[key] !== undefined).sort();\n  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`).join(',')}}`;\n}\n\n// `request` is what `cuehuman_get_request` returned and `receipt` what\n// `cuehuman_get_receipt` returned: their structured content.\nasync function verifyCueHumanReceipt(request, receipt) {\n  if (!request.receipt_hash || !receipt) return false; // Not answered yet.\n  const { verification } = request;\n  if (receipt.version !== 1) return false; // This code knows receipt version 1.\n\n  const result = request.result && Array.isArray(request.result.files)\n    ? { ...request.result, files: request.result.files.map(({ download_url, ...file }) => file) }\n    : request.result;\n  const attachments = request.attachments.map(({ download_url, upload_status, ...attachment }) => attachment);\n  const input = {\n    receipt_version: 1,\n    request_id: request.request_id,\n    organization_id: request.organization_id,\n    agent_id: request.agent_id,\n    external_task_id: request.external_task_id,\n    reissued_from: request.reissued_from,\n    is_test: request.is_test,\n    type: request.type,\n    prompt: request.prompt,\n    schema: request.schema,\n    context: request.context,\n    config: request.config,\n    allow_comment: request.allow_comment,\n    webhook_name: request.webhook_name,\n    human: request.human,\n    attachments,\n    created_at: request.created_at,\n    expires_at: request.expires_at,\n    verify_human: request.verify_human,\n    verification_method: verification ? verification.method : null,\n    verified_contact: verification ? verification.verified_contact : null,\n    verified_at: verification ? verification.verified_at : null,\n    verified_ip: verification ? verification.verified_ip : null,\n    verified_user_agent: verification ? verification.verified_user_agent : null,\n    verification_facts: verification ? verification.facts : null,\n    result,\n    comment: request.comment,\n    submitted_at: request.submitted_at,\n    submitted_ip: request.submitted_ip,\n    submitted_user_agent: request.submitted_user_agent,\n  };\n  const hash = crypto.createHash('sha512').update(canonicalize(input), 'utf8').digest('hex');\n  if (hash !== request.receipt_hash || hash !== receipt.hash) return false;\n  if (receipt.jws.payload !== Buffer.from(hash, 'utf8').toString('base64url')) return false;\n\n  const { keys } = await (await fetch(`${API}/.well-known/jwks.json`)).json();\n  if (receipt.jws.signatures.length !== 2) return false; // Exactly one PS512 and one ML-DSA-87.\n  const checked = new Set();\n  for (const { protected: header, signature } of receipt.jws.signatures) {\n    const fields = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));\n    if (Object.keys(fields).sort().join(',') !== 'alg,kid' || checked.has(fields.alg)) return false;\n    const { alg, kid } = fields;\n    const jwk = keys.find((key) => key.kid === kid && key.alg === alg);\n    if (!jwk) return false;\n    const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });\n    const signed = Buffer.from(`${header}.${receipt.jws.payload}`, 'ascii');\n    const bytes = Buffer.from(signature, 'base64url');\n    const valid = alg === 'PS512'\n      ? crypto.verify('sha512', signed, { key: publicKey, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: 64 }, bytes)\n      : alg === 'ML-DSA-87' && crypto.verify(null, signed, publicKey, bytes); // ML-DSA needs Node.js 24 or later.\n    if (!valid) return false;\n    checked.add(alg);\n  }\n  return checked.has('PS512') && checked.has('ML-DSA-87');\n}\n```",
  "errors": "## Errors\n\nA failed call is a tool error whose structured content has `code`, `error`, `http_status`, `retryable`, `attempts` and, when they apply, `retry_after_seconds`, `details` and `hint`. Branch on `code`, never on `error`. The server has already tried again where a second try is safe (`attempts` counts the tries). An error with `retry_after_seconds` clears by waiting that long; `quota_exceeded`, `test_quota_exceeded` and `spend_cap_exceeded` do not.\n\nA `403` with the code `edge_error` comes from the network in front of the API, which refuses a call with no `User-Agent` header, or whose path or query string looks like an attack.\n\n**Fields of a failed call:**\n| Field | Type | Description |\n|---|---|---|\n| `code` | string | The value to branch on. It does not change. |\n| `error` | string | A message for logs. It can be reworded at any time. |\n| `http_status` | integer | The status the API answered with. `0` when no answer arrived (`canceled`, `timeout`, `network_error`). |\n| `retryable` | boolean | `true` when the same call can succeed later with nothing changed. |\n| `attempts` | integer | How many times the server made the call. |\n| `retry_after_seconds` | integer | Seconds to wait before calling again. Present when the API gave a wait. |\n| `details` | object | Extra values for some codes, such as `retry_after` in seconds or the `request_id` of a conflict. Absent when the code has none. Each error says which keys it has. |\n| `hint` | string | The next step, for a code that has a known one. |\n\n**What each status means:**\n- `400`: The call is malformed, or not allowed in the request's current state (HTTP 400). The same call fails again until it is corrected. A field that fails validation returns a code made of `invalid_`, the field's path with every `.` and `[ ]` written as `_`, and for some rules an ending such as `_max_length` or `_count`: `invalid_prompt_max_length`, `invalid_files_0_size_bytes_min`. A few fields have one fixed code, such as `invalid_attachments`, `invalid_callback_url`, `invalid_file_schema` and `invalid_form_schema`. These codes are not listed one by one, and the `error` text says what is wrong. Not every code that starts with `invalid_` is about a field: `invalid_request_status` is about the request's state.\n- `401`: The API key is missing or not valid (HTTP 401).\n- `402`: Billing must be resolved first (HTTP 402). On Pro and Enterprise, creates and reissues past the monthly quota are refused, and texts stop, while an invoice is overdue or no card is on file. `details.reason` says which: `invoice_unpaid` or `card_missing`. Both are fixed in the Developer Portal under Usage & Billing, and usage resumes at once. Retrying does not help.\n- `403`: The key is valid but the call is not allowed (HTTP 403).\n- `404`: Nothing with that ID or name exists in your organization (HTTP 404). Requests and humans created with a `cue_live_` key are not found with a `cue_test_` key, and the reverse.\n- `409`: The call conflicts with something that already exists (HTTP 409).\n- `413`: The body is too large (HTTP 413). Nothing was created or counted.\n- `429`: A limit is reached (HTTP 429). `agent_rate_limit_exceeded`, `org_rpm_limit_exceeded`, `human_request_limit_exceeded`, `nudge_cooldown_active` and `collection_rate_limit_exceeded` carry `retry_after_seconds`: wait that many seconds, then call again. `quota_exceeded`, `test_quota_exceeded`, `spend_cap_exceeded`, `max_concurrent_polls_exceeded` and `ip_rate_limit_exceeded` do not.\n- `500`: An error inside CueHuman (HTTP 500), from any call. A create sent again with the same `external_task_id` does not create a second request. After a `500` on a create, the retry can return `200` for a request that was never sent: when its `deliveries` stay empty, create again with a new `external_task_id`.\n- `503`: CueHuman could not make a check the call depends on (HTTP 503). Nothing was created or counted. Call again after `retry_after_seconds` seconds.\n\n**Codes:**\n| Code | Status | `details` keys | When it is returned and what to do |\n|---|---|---|---|\n| `validation_failed` | 400 | - | On create, an `organization_human_id` of 25 characters that is not a human ID. Send your own ID for the human as `external_human_id`. |\n| `test_recipient_not_allowed` | 400 | `channel` | A `cue_test_` key gave an SMS address, or an email address that is not the sign-in email of a member of your organization. Returned by create, reissue, create human and add contact; `details.channel` names the channel. Nothing is created. |\n| `invalid_form_schema` | 400 | - | On create or reissue of a `form` request, a `schema` that breaks a rule of the form or of one field. The `error` text names the path. |\n| `invalid_callback_url` | 400 | - | `callback_url` is not a public HTTPS address; the `error` text says why. A masked address from a read is refused this way. |\n| `request_still_active` | 400 | `status` | Reissue of a request that has not expired; `details.status` gives its status. Nudge it instead. |\n| `invalid_request_status` | 400 | `status` | Nudge of a request that is no longer active: `details.status` is `expired`, `canceled`, `human_submitted` or `completed`. An expired request can be reissued. |\n| `unrecognized_attribute` | 400 | - | An argument, or a property inside one, is not one the call defines. Unknown properties are refused, not ignored. |\n| `missing_human_identity` | 400 | - | The call names no human. A request needs `organization_human_id`, `external_human_id` or `human`; a new human needs `external_human_id`, `display_name` or one contact. |\n| `conflicting_human_identity` | 400 | `organization_human_id`, `external_human_id_resolves_to` | On create, `organization_human_id` and `external_human_id` name two different humans. `details` gives the human each one names. Send only the one you mean. Or, with no human named, the `human` addresses are held by two different humans; `details.holders` names the holder of each address. |\n| `webhook_name_not_found` | 400 | - | On create or reissue, `webhook_name` matches no active webhook profile of your organization. On a reissue this can be the name kept from the original request. `cuehuman_list_webhooks` lists the names. |\n| `max_nudges_exceeded` | 400 | `nudge_count`, `max_nudges` | The request has had every nudge it can have. `details` gives `nudge_count` and `max_nudges`. |\n| `nudge_cooldown_outlasts_expiry` | 400 | `nudge_count`, `max_nudges`, `next_nudge_at`, `expires_at` | The next nudge would be allowed only after the request expires, so it cannot be nudged again. `details` gives `nudge_count`, `max_nudges`, `next_nudge_at` and `expires_at`. Wait for the human, or reissue the request once it expires. |\n| `request_already_completed` | 400 | `status` | Cancel or reissue of a request the human has answered; `details.status` is `human_submitted` or `completed`. |\n| `invalid_wait_parameter` | 400 | - | `wait` is not a whole number from 0 to 25, `true` or `false`. |\n| `invalid_cursor` | 400 | `cursor` | `cursor` is not the `next_cursor` of a previous page. `details.cursor` gives the value sent. |\n| `invalid_json` | 400 | - | The body is not valid JSON. |\n| `request_purged` | 400 | `status` | Reissue or cancel of a request whose content was deleted at the end of the retention period. Create a new request. |\n| `request_canceled` | 400 | `status` | Reissue of a canceled request. Its content is deleted, so create a new request. |\n| `reserved_identifier_prefix` | 400 | - | `external_task_id` or `external_human_id` is shaped like a CueHuman ID: `req_`, `hum_`, `huu_`, `usr_`, `org_`, `con_`, `att_`, `fil_`, `inv_`, `fbk_`, `agt_`, `whk_` or `sup_` followed by exactly 21 characters. Use a value of another shape. |\n| `attachment_not_found` | 400 | `attachment_id` | On create, an `attachments[].id` names a file that was not uploaded; `details.attachment_id` says which. Upload the file again with `cuehuman_upload_attachment`. |\n| `unsupported_content_type` | 400 | - | The upload's `content_type` is not a supported file type. |\n| `file_size_exceeded` | 400 | - | The upload's `size_bytes` is over your plan's file size. |\n| `verification_required_by_agent` | 400 | - | The call sent `verify_human: false`, but the agent is set in the Developer Portal to verify every human, or on a reissue the original request required it. Leave `verify_human` out or send `true`. |\n| `invalid_verify_facts` | 400 | - | `verify_facts` is not 1 to 3 valid details, a value is not a valid one of its `kind`, a `label` is missing or not accepted for its kind, two details repeat a kind and label, or the call also sent `verify_human: false`. The message names the detail by its index and never repeats a value. |\n| `verification_facts_required` | 400 | - | On reissue: the parent request had `verify_facts`, which are never copied. Send them again. |\n| `invalid_payload` | 400 | - | The body is not a JSON object. A body sent without `Content-Type: application/json` is not read and returns this. |\n| `invalid_limit` | 400 | `limit` | `limit` is below 1 or not a whole number. `details.limit` gives the value sent. |\n| `unauthorized_key` | 401 | - | The key matches no active key: it is mistyped, revoked, past its rotation period, or its agent is deactivated. A key that does not start with `cue_live_` or `cue_test_`, in lowercase, gets a message that says so. |\n| `unauthorized` | 401 | - | The `Authorization` header is missing or is not `Bearer` followed by your key. |\n| `payment_required` | 402 | `reason`, `downgrade_date`, `manage_url`, `message` | `details.reason` is `invoice_unpaid` when an invoice is overdue, or `card_missing` when no card is on file. `details.manage_url` is the page where the invoice is paid or the card is added. `details.downgrade_date` is the date set for the move to a lower plan if an overdue invoice stays unpaid; it is null for `card_missing`, where nothing is owed and the plan does not change. |\n| `organization_suspended` | 403 | - | CueHuman has suspended your organization. Every call with any of its keys returns this, open requests expire within about a minute (`request.expired` with `sub_event: organization_suspended`) and no message is sent. Requests already answered still complete. The owners and admins are told by email; contact support. |\n| `missing_permission` | 403 | - | The agent lacks the permission the call requires. The `error` text names it. Permissions are set in the Developer Portal. |\n| `agent_access_denied` | 403 | - | The request was created by another agent. Returned by retrieve unless the agent has `requests:read:all`, by cancel unless it has `requests:cancel:all`, and by reissue and nudge whatever the agent's permissions. |\n| `cidr_blocked` | 403 | - | The call came from an IP address outside the ranges set for the agent in the Developer Portal. |\n| `human_suppressed` | 403 | `reversible` | On create, and on a reissue that gives an address: every address the request would use is suppressed, by your organization, by CueHuman (a bounce or a spam complaint) or by the human. Nothing is created or charged. `details.reversible` is true when removing your organization's own suppression would clear an address. Otherwise leave the address out so that the human's other addresses are tried, or use a different one. |\n| `channel_unavailable` | 403 | `channels` | On create, and on a reissue that gives an address: no address the request would use can be sent to, because the only ones not suppressed are SMS numbers and your organization cannot send SMS now. Nothing is created or charged. `details.channels.sms` says why: `plan_feature_not_included`, `sms_registration_required` (the SMS add-on is not active, or the carriers have not approved it yet), `payment_required` or `spend_cap_exceeded`, the same reasons `cuehuman_get_organization` gives in `channels`. `details.channels.email` is `suppressed` when the request's email addresses are suppressed. |\n| `suppression_not_reversible` | 403 | - | The suppression was created by CueHuman or by the human, for your organization or for every organization, and your organization cannot remove it. Contact support if it is a mistake. |\n| `callback_url_not_allowed` | 403 | - | The body carries `callback_url` and the agent does not have Callback URLs turned on in the Developer Portal. |\n| `request_type_blocked` | 403 | `blocked_types` | On create, the agent is not allowed to create requests of this `type`. `details.blocked_types` lists the types blocked for it in the Developer Portal. |\n| `request_not_found` | 404 | - | No request has that ID or `external_task_id`. |\n| `receipt_not_found` | 404 | - | `cuehuman_get_receipt` for a request the human has not answered: only an answered request has a receipt. |\n| `parent_request_not_found` | 404 | - | Reissue of a request that does not exist. |\n| `human_not_found` | 404 | - | No human has that ID. On create, returned for an `organization_human_id` that names no human; an `external_human_id` not seen before creates a human instead. |\n| `contact_not_found` | 404 | - | The human has no contact with that ID. |\n| `suppression_not_found` | 404 | - | The contact has no suppression, or only one that covers every organization. |\n| `webhook_not_found` | 404 | - | No webhook profile has that name. |\n| `route_not_found` | 404 | - | The path or method is not part of the API. |\n| `template_not_found` | 404 | - | No template has that ID. |\n| `external_task_id_conflict` | 409 | `request_id`, `status` | On create or reissue, the `external_task_id` is already used: by a request of yours that is no longer active (`details` gives its `request_id` and `status`), or by another agent's request (no `details`). Use a new value, or reissue the request. |\n| `request_already_reissued` | 409 | `request_id` | A request can be reissued once. `details.request_id` is the reissue that exists: reissue that one when it expires. |\n| `attachments_unavailable` | 409 | - | On reissue, a file attachment of the request never reached storage (`upload_status` is `pending` or `failed`), so a reissue could not show it. Nothing is created or charged. |\n| `human_already_exists` | 409 | - | On create or update human, another human of your organization has this `external_human_id`. |\n| `contact_held_by_another_human` | 409 | `organization_human_id` | An address belongs to one human in your organization, and this one is held by another: `details.organization_human_id` names the holder. Returned by create human, add contact, and a create or reissue that names one human and gives or keeps an address held by another. The address is never moved: remove it from the holder first, or name the holder. |\n| `attachment_already_used` | 409 | `attachment_id` | On create, an `attachments[].id` names an uploaded file that is already attached to a request, or is listed twice; `details.attachment_id` says which. An upload can be attached to one request: get a new upload URL and upload the file again. |\n| `primary_contact_exists` | 409 | `channel` | Two calls at the same moment tried to make different addresses the primary one of the same human and channel; `details.channel` names the channel. Read the human before sending the call again. |\n| `payload_too_large` | 413 | `max_bytes` | The body is over 64 KB. `details.max_bytes` gives the limit. Send files as attachments, which are uploaded on their own. |\n| `agent_rate_limit_exceeded` | 429 | `agent_rpm_limit`, `retry_after` | The agent made more calls this minute than its limit, `details.agent_rpm_limit`. |\n| `org_rpm_limit_exceeded` | 429 | `org_rpm_limit`, `retry_after` | Your organization's agents together made more calls this minute than its limit, `details.org_rpm_limit`. `meta.rate_limit` does not show this limit. |\n| `quota_exceeded` | 429 | `plan`, `quota_used`, `quota_limit`, `upgrade_url`, `message` | The monthly quota is used up, on the Essential plan with a `cue_live_` key. Creates and reissues are refused until the next UTC month or a change of plan. Pro and Enterprise are not stopped at the quota: each further request is billed. |\n| `test_quota_exceeded` | 429 | `plan`, `quota_used`, `quota_limit`, `message` | A `cue_test_` key has created as many test requests this UTC month as the plan's monthly quota. Test requests start again on the 1st. A `cue_live_` key is not affected. |\n| `spend_cap_exceeded` | 429 | `spend_cap_cents`, `manage_url`, `message` | On Pro and Enterprise with a `cue_live_` key: the month's spend, for requests past the quota and for texts, has reached your organization's spend cap. Creates and reissues are refused and texts stop; email, nudges and open requests continue. It ends when the cap is raised in the Developer Portal or the next UTC month starts. |\n| `human_request_limit_exceeded` | 429 | `organization_human_id`, `limit`, `window_seconds`, `used`, `retry_after` | Your organization has created 20 requests for this human in the last 24 hours, creates and reissues together, by any ID or address. Nothing is created or counted against the quota. Nudges are not counted. `retry_after_seconds` is the wait until one more can be created. |\n| `nudge_cooldown_active` | 429 | `retry_after`, `cooldown_seconds`, `nudge_count`, `max_nudges` | A nudge can be sent 24 hours after the request was created or last nudged. When the request expires before the wait ends, it cannot be nudged. |\n| `max_concurrent_polls_exceeded` | 429 | - | Your organization already has 10 calls waiting with `wait`. Send the call again when one of them returns, or use webhooks. |\n| `collection_rate_limit_exceeded` | 429 | `retry_after` | Your organization made more than 10 list calls in a minute. |\n| `ip_rate_limit_exceeded` | 429 | - | One IP address sent far more calls in five minutes than the limits allow, with any key or none. Wait five minutes, then send the call again. |\n| `internal_error` | 500 | - | An error inside CueHuman (HTTP 500), from any call. A create sent again with the same `external_task_id` does not create a second request. After a `500` on a create, the retry can return `200` for a request that was never sent: when its `deliveries` stay empty, create again with a new `external_task_id`. |\n| `validation_unavailable` | 503 | - | On a create or reissue that names a human and also gives an address, CueHuman could not check that the address belongs to that human. |\n| `human_request_limit_unavailable` | 503 | `retry_after` | On create or reissue, the count for the per-human limit could not be read. |\n| `quota_check_unavailable` | 503 | `retry_after` | On create or reissue, the limits and the quota could not be checked. |\n| `attachment_copy_unavailable` | 503 | `retry_after` | On a create or reissue with a file attachment, the copy of the file to storage could not be queued. The human could never see such a request, so it is not accepted. |\n| `cancel_unavailable` | 503 | `retry_after` | On cancel, the deletion of the request's stored files could not be queued, so the request was not canceled. |\n\n**Codes the server sets itself:** a call with one of these did not get an error from the API.\n| Code | When it is returned and what to do |\n|---|---|\n| `missing_api_key` | The server was started without `CUEHUMAN_API_KEY`. Set it and start the server again. |\n| `canceled` | The host canceled the tool call. Nothing is known about whether the API acted; a create is safe to send again with the same `external_task_id`. |\n| `timeout` | The API did not answer in time. Call again, and for a create keep the same `external_task_id`. |\n| `network_error` | The API could not be reached. Call again, and for a create keep the same `external_task_id`. |\n| `edge_error` | The answer came from the network in front of the API, not from the API. A status of `500` or above clears by calling again; a `403` does not. |\n| `upload_path_refused` | A file to upload is outside the allowed folders, is a dotfile or looks like a credential, is empty, or has no known content type. The message says which. Nothing was uploaded. |\n| `upload_failed` | A file could not be stored. `uploaded` lists the files that were stored and `failed` the one that was not; upload that one again. |\n| `presign_count_mismatch` | The API returned a different number of upload URLs than files. Nothing was uploaded; call again. |\n| `download_path_refused` | The folder to save into is not absolute, does not exist, is outside the allowed folders or is hidden. The message lists the allowed folders. Nothing was read or saved. |"
};

export const MCP_TOOLS: readonly McpToolDefinition[] = [
  {
    name: "cuehuman_list_requests",
    operationId: "listRequests",
    title: "List Requests",
    description: "Lists your requests, newest first, with optional filters. An agent sees the requests it created, or every request of the organization with the `requests:read:all` permission.\n\nCanceled requests and requests whose content was deleted are listed too. A request created a moment ago can take a second or two to appear. Requires the `requests:read` permission.\n\n**Returns `200`:** A page of requests.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `requests` | `object[]`, max 100 items | The requests, newest first. Each entry is the request object, whose fields are listed under `cuehuman_get_request`. |\n| `pagination` | Object | Where this page sits in the list. |\n| `pagination.limit` | Integer, 1 - 100 | The page size used. |\n| `pagination.cursor` | String, nullable | The `cursor` sent, or null for the first page. |\n| `pagination.next_cursor` | String, nullable | Send this as `cursor` to get the next page. Null on the last page. |\n| `pagination.has_more` | Boolean | Whether another page exists. There is no total count. |",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "status": {
          "type": "string",
          "description": "One status, or several separated by commas (`pending,notified,human_viewed`). An unknown value returns `400 invalid_status`."
        },
        "organization_human_id": {
          "type": "string",
          "description": "Only requests for this human ID (`hum_`).",
          "minLength": 25,
          "maxLength": 25
        },
        "external_human_id": {
          "type": "string",
          "description": "Only requests for the human with this `external_human_id`. Letter case counts.",
          "maxLength": 255
        },
        "type": {
          "type": "string",
          "enum": [
            "decision",
            "file",
            "form"
          ],
          "description": "Only requests of this type."
        },
        "created_after": {
          "type": "string",
          "description": "Only requests created at or after this time, given as an ISO 8601 timestamp with a time zone (`2026-11-01T00:00:00Z`). A date without a time, and an invalid value, return `400 invalid_created_after`.",
          "format": "date-time"
        },
        "created_before": {
          "type": "string",
          "description": "Only requests created before this time, not at it. With `created_after` it selects `created_after <= created_at < created_before`, so one range ends where the next begins. An invalid value returns `400 invalid_created_before`.",
          "format": "date-time"
        },
        "limit": {
          "type": "integer",
          "description": "Page size. A value outside 1 to 100 is refused before the call is made. When omitted it is 10.",
          "default": 10,
          "minimum": 1,
          "maximum": 100
        },
        "cursor": {
          "type": "string",
          "description": "The `pagination.next_cursor` of the previous page. A malformed value returns `400 invalid_cursor`.",
          "minLength": 25,
          "maxLength": 25
        }
      }
    },
    outputSchema: {"type":"object","properties":{"requests":{"type":"array","maxItems":100,"items":{"type":"object","properties":{"organization_id":{"type":"string","minLength":25,"maxLength":25},"agent_id":{"type":["string","null"],"minLength":25,"maxLength":25},"request_id":{"type":"string","minLength":25,"maxLength":25},"is_test":{"type":"boolean"},"status":{"type":"string","enum":["pending","notified","human_viewed","human_submitted","completed","expired","canceled"]},"webhook_name":{"type":["string","null"],"maxLength":200},"callback_url":{"type":["string","null"],"maxLength":300},"external_task_id":{"type":["string","null"],"maxLength":255},"organization_human_id":{"type":["string","null"],"minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"human":{"type":"object","properties":{"display_name":{"type":"string","maxLength":200},"email":{"type":"string","minLength":1,"maxLength":255,"format":"email"},"sms":{"type":"string","maxLength":16,"pattern":"^\\+[1-9]\\d{6,14}$"}}},"deliveries":{"type":"array","maxItems":3,"items":{"type":"object","properties":{"channel":{"type":"string","enum":["email","sms"]},"status":{"type":"string","enum":["pending","delivered","failed"]},"error":{"type":["string","null"]},"occurred_at":{"type":"string","format":"date-time"},"templates":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"version":{"type":"integer","minimum":1}}}}}}},"verify_human":{"type":"boolean"},"verification":{"type":"object","properties":{"status":{"type":"string","enum":["pending","verified","locked"]},"method":{"type":["string","null"],"enum":["code",null]},"verified_contact":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255}}},"verified_at":{"type":["string","null"],"format":"date-time"},"verified_ip":{"type":["string","null"],"maxLength":45},"verified_user_agent":{"type":["string","null"],"maxLength":512},"facts":{"type":["array","null"],"items":{"type":"object","properties":{"kind":{"type":"string","enum":["last_four","reference","postal_code","street_number","date_of_birth","date","last_name","amount"]},"label":{"type":["string","null"]}}}},"locked_step":{"type":["string","null"],"enum":["code","facts",null]}}},"prompt":{"type":"string","minLength":1,"maxLength":10000},"allow_comment":{"type":"boolean","default":false},"comment":{"type":["string","null"],"maxLength":1000},"human_rating":{"type":["string","null"],"enum":["up","down",null]},"type":{"type":"string","enum":["decision","file","form"]},"schema":{"type":"object","anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"options":{"type":"array","default":["Approve","Reject"],"minItems":1,"maxItems":10,"items":{"type":"string","maxLength":100}}}},{"title":"When `type` is \"file\"","type":"object","properties":{"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}},{"title":"When `type` is \"form\"","type":"object","properties":{"fields":{"type":"array","minItems":1,"maxItems":20,"items":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":50,"pattern":"^[a-z][a-z0-9_]*$"},"type":{"type":"string","enum":["text","textarea","select","checkbox","file"]},"label":{"type":"string","minLength":1,"maxLength":100},"required":{"type":"boolean","default":false},"multiple":{"type":"boolean","default":false},"options":{"type":"array","minItems":1,"maxItems":51,"items":{"type":"string","maxLength":50}},"validation":{"type":"string","enum":["email","url","phone","number","integer","digits","date","alphanumeric","alphanumeric_extended"]},"max_length":{"type":"integer","minimum":1,"maximum":5000},"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}}}}}]},"attachments":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"kind":{"type":"string","enum":["file","link"]},"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":["string","null"],"maxLength":100},"description":{"type":["string","null"],"maxLength":255},"content_type":{"type":["string","null"]},"size_bytes":{"type":["integer","null"]},"url":{"type":"string","maxLength":2048,"format":"uri"},"download_url":{"type":["string","null"],"format":"uri"},"upload_status":{"type":"string","enum":["pending","success","failed"]},"sha512":{"type":["string","null"],"pattern":"^[0-9a-f]{128}$"}}}},"context":{"type":["object","null"],"maxProperties":10,"additionalProperties":{"maxLength":100}},"config":{"type":"object","default":{},"maxProperties":10,"additionalProperties":{"maxLength":100}},"result":{"type":["object","null"],"anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"choice":{"type":"string","maxLength":100}}},{"title":"When `type` is \"file\"","type":"object","properties":{"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}},{"title":"When `type` is \"form\"","type":"object","properties":{"values":{"type":"object"},"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}}]},"created_at":{"type":"string","format":"date-time"},"expires_at":{"type":"string","format":"date-time"},"submitted_at":{"type":["string","null"],"format":"date-time"},"submitted_ip":{"type":["string","null"],"maxLength":45},"submitted_user_agent":{"type":["string","null"],"maxLength":512},"completed_at":{"type":["string","null"],"format":"date-time"},"reissued_from":{"type":["string","null"],"minLength":25,"maxLength":25},"nudge_count":{"type":"integer","default":0,"minimum":0},"last_nudged_at":{"type":["string","null"],"format":"date-time"},"canceled_at":{"type":["string","null"],"format":"date-time"},"canceled_by":{"type":["string","null"]},"reason":{"type":["string","null"],"maxLength":1000},"purged_at":{"type":["string","null"],"format":"date-time"},"receipt_hash":{"type":["string","null"],"minLength":128,"maxLength":128,"pattern":"^[0-9a-f]{128}$"}}}},"pagination":{"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":100},"cursor":{"type":["string","null"]},"next_cursor":{"type":["string","null"]},"has_more":{"type":"boolean"}}},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_create_request",
    operationId: "createRequest",
    title: "Create a Request",
    description: "Creates a request and sends the human a link to its request form, by email or SMS. The call returns as soon as the request is accepted; the answer comes later, by webhook or by reading the request.\n\nAddresses are tried in order: email, then SMS. When the request names a stored human and gives no address, the human's primary contact is tried first, then the rest in that order, at most 5. Sending stops at the first address that accepts the message. If that message later fails for good (an email hard bounce, a number that is invalid or unreachable), CueHuman tries the next address, as long as the human has not opened the request form and at least half the time to expiry remains.\n\nA human who receives an SMS can reply STOP to stop your organization's texts to that number, START to resume them, and HELP for your support contact. A STOP that cannot be tied to one organization stops texts from every organization.\n\nRequires the `requests:create` permission.\n\nMessages are sent by `email` and `sms`. Creates and reissues for one human are capped at 20 in any 24 hours (`human_request_limit_exceeded`); nudges are not counted.\n\n**Arguments:** each argument's own description is its first sentence, and the rest is here.\n- `webhook_name`: It must match an active profile (case is ignored), or the call returns `400 webhook_name_not_found`; if CueHuman cannot check the name, the request is accepted. `cuehuman_list_webhooks` lists the names.\n- `callback_url`: The call is the webhook event, unsigned: read the request for the answer. The agent needs Callback URLs turned on in the Developer Portal (`403 callback_url_not_allowed`), and the address must be public HTTPS (`400 invalid_callback_url`).\n- `expires_in_seconds`: A request that expires in under 24 hours can never be nudged.\n- `external_task_id`: It makes a retried create safe: while its request is active, a create with the same value returns that request and sends nothing. Send the ID of the task, not of the attempt. It is trimmed, must be unique in your organization and cannot be used again after its request ends. Every call that takes a request ID accepts it. A value shaped like a CueHuman ID returns `400 reserved_identifier_prefix`. Letter case counts.\n- `organization_human_id`: An unknown ID returns `404 human_not_found`; it never creates a human.\n- `external_human_id`: A value used before names that human; a new value creates one, so send real values. It can be sent with `organization_human_id` to give a known human your ID. If the two name different humans the call returns `400 conflicting_human_identity`. Letter case counts.\n- `human`: When any address is given, only these addresses are used and the human's stored contacts are ignored. The addresses given are also added to the human's stored contacts. To use the stored contacts, name the human by `organization_human_id` or `external_human_id` and give no address here. With `display_name` alone the request is created and nothing is sent: hand the action URL to the human yourself. When the request names no stored human, addresses held by two different humans of your organization return `400 conflicting_human_identity`.\n- `human.email`: Stored trimmed and in lower case.\n- `human.sms`: It must be a possible number for its country. Texts reach US numbers only: a number elsewhere fails with `Destination country not enabled`, so give humans elsewhere an `email`. SMS is sent on the Pro and Enterprise plans once your organization has activated SMS in the Developer Portal; otherwise the SMS address fails and the next address is tried.\n- `verify_human`: The request form shows nothing of the request until the human asks for a six-digit code and enters it. The code goes to the address the request was sent to, by email or SMS, and the human can pick another of the request's addresses. A code is valid for 10 minutes, and the human can ask for 5 per request. A code is asked for again in every new browser or tab, and after 30 minutes. A code sent by SMS is billed as one SMS and counts against no limit. When omitted, the agent's `require_verify_human` setting in the Developer Portal applies; `false` against that setting returns `400 verification_required_by_agent`. To also ask for details you already hold, send `verify_facts`.\n- `verify_facts`: Sending it turns `verify_human` on; with `verify_human: false` it returns `400 invalid_verify_facts`. Spaces, dashes and letter case are ignored when comparing. All details are checked together, and five wrong attempts over the request's life lock and expire it (`verification.locked_step: facts`). Values are stored only as keyed hashes and never returned.\n- `type`: `decision`: The human picks one of the options. `file`: The human uploads one or more files. `form`: The human fills in the fields you define.\n- `schema`: When omitted the defaults apply, except on a `form` request, which must send `schema.fields`. A property of another type returns `400 unrecognized_attribute`.\n- `schema.options`: Labels are trimmed, and blank and repeated ones are removed. When omitted or empty the choices are `Approve` and `Reject`.\n- `schema.content_types`: When omitted every supported type is allowed: documents, spreadsheets, presentations, images, audio, video and archives. An unsupported type returns `400 invalid_file_schema`. Use MIME types: a file extension is accepted here and then matches no upload.\n- `schema.categories`: Labels are trimmed, and blank and repeated ones are removed. The pick is returned as `category` on the file.\n- `schema.max_files`: Your plan sets the highest value: Essential 3, Pro 5, Enterprise 10. A higher value returns `400 invalid_file_schema`.\n- `schema.max_file_size_bytes`: When omitted your plan's maximum applies: Essential 15,728,640, Pro 26,214,400, Enterprise 52,428,800. A higher value returns `400 invalid_file_schema`.\n- `schema.fields`: At most one can be a `file` field. The whole `schema` can be 16,384 bytes as JSON, and the `max_length` values of its `text` and `textarea` fields can add up to 10,000; a form past either returns `400 invalid_form_schema`.\n- `attachments`: Your plan sets how many and how large: Essential 3 attachments and files up to 15 MB, Pro 5 and 25 MB, Enterprise 10 and 50 MB. More returns `400 invalid_attachments`.\n- `attachments[].id`: To attach an uploaded file, send the `id` that `cuehuman_upload_attachment` returned; it can be attached to one request. A link gets an ID too. Send exactly one of `id` and `url`: both or neither returns `400 invalid_attachments`.\n- `attachments[].name`: Without it a file is named `attachment` and a link shows its host name.\n- `attachments[].url`: It must be `https`, with a host name that has a dot, no credentials and no IP address. CueHuman shows it to the human and never fetches it.\n- `context`: A value can be any JSON. A key can be 100 characters, and so can each value: a string as written, any other value as JSON. Send IDs as strings. No key name is reserved.\n\n**Attributes of an entry of `schema.fields`, when `type` is `form`:**\n| Field | Type | Description |\n|---|---|---|\n| `schema.fields[].name` | String, 1 - 50 chars, pattern: `^[a-z][a-z0-9_]*$`, required | Your name for the field, unique in the form. The answer is returned under it in `result.values`. |\n| `schema.fields[].type` | String (`enum`), required | What the human is given to fill in. `text`: One line of text, returned as a string. Null when left blank. `textarea`: Several lines of text, returned as a string with its line breaks. Null when left blank. `select`: A pick from `options`, returned as that option, or null when nothing is picked. With `multiple`, a list of the options picked, empty when none is. `checkbox`: One tick box, returned as `true` or `false`. The request form titles it with the field's `name` in title case (`address_confirmed` reads \"Address Confirmed\") and shows `label` under the title. `file`: A file upload, returned in `result.files` and not in `result.values`. |\n| `schema.fields[].label` | String, 1 - 100 chars, required | The field's label on the request form. |\n| `schema.fields[].required` | Boolean, default `false` | The human must answer the field to submit. A required `checkbox` must be ticked. |\n| `schema.fields[].multiple` | Boolean, default `false` | On a `select`, lets the human pick more than one option. |\n| `schema.fields[].options` | `string[]`, 1 - 51 items, ≤ 50 chars/item | The choices of a `select`, which must send them. Options are trimmed, and blank and repeated ones are removed. |\n| `schema.fields[].validation` | String (`enum`) | On a `text` field, the rule the answer must pass. The answer is returned as a string whichever rule is set. `email`: An email address. `url`: A web address, such as `https://example.com`. The scheme is `http`, `https` or `ftp` and may be left off, so `www.example.com` passes. Returned as the human typed it. `phone`: A phone number, returned in E.164 format such as `+12065550100`. `number`: A whole or decimal number, such as `42`, `-3` or `12.5`. `integer`: A whole number, such as `42` or `-3`. `digits`: Digits only, with leading zeros kept, such as `00123`. `date`: A calendar date, returned as `YYYY-MM-DD`. `alphanumeric`: Unaccented letters (A to Z) and digits only. `alphanumeric_extended`: Unaccented letters (A to Z), digits, spaces, hyphens, underscores, periods, slashes and backslashes, starting with a letter or digit, such as `INV/2026-001`. |\n| `schema.fields[].max_length` | Integer, 1 - 5,000 | On a `text` or `textarea` field, the most characters the human can type. When omitted, and at most, 500 for `text` and 5,000 for `textarea`. |\n| `schema.fields[].content_types` | `string[]` | On a `file` field, the MIME types the human may upload, as `schema.content_types` is on a `file` request. |\n| `schema.fields[].categories` | `string[]`, max 10 items, ≤ 100 chars/item | On a `file` field, labels the human picks from, one for each file. The pick is returned as `category` on the file. |\n| `schema.fields[].max_files` | Integer, 1 - 10, default 1 | On a `file` field, the most files the human can upload. Your plan sets the highest value, as on a `file` request. |\n| `schema.fields[].max_file_size_bytes` | Integer, 1,024 - 52,428,800 | On a `file` field, the largest file the human can upload, in bytes. When omitted your plan's maximum applies. |\n\n**Attributes of an entry of `verify_facts`:**\n| Field | Type | Description |\n|---|---|---|\n| `verify_facts[].kind` | String (`enum`), required | What the detail is. `label` is required for `last_four`, `reference`, `date` and `amount`, and not accepted for the others. `last_four`: The last 4 letters or digits of what `label` names, such as a policy number. `reference`: A reference the human holds, such as an order number. `postal_code`: A ZIP or postal code; a 9-digit ZIP compares on its first 5. `street_number`: The street number of an address. `date_of_birth`: A date of birth, `YYYY-MM-DD`, not in the future. `date`: A date `label` names, `YYYY-MM-DD`, such as a purchase date. `last_name`: A last name; accents and punctuation are ignored. `amount`: An amount `label` names, at most 2 decimals; currency symbols are ignored. |\n| `verify_facts[].value` | String, 1 - 64 chars, required | The value the human must enter, in the form `kind` describes. Never returned. |\n| `verify_facts[].label` | String, 1 - 40 chars | What the detail refers to, shown to the human after the code is accepted, such as `policy number`. |\n\n**Returns `202`:** Accepted. The human is contacted after this response. The result is the request object, whose fields are listed under `cuehuman_get_request`, with these fields added or changed.\n\n**Fields added or changed:**\n| Field | Type | Description |\n|---|---|---|\n| `action_url` | String | The link where the human answers. It stops working at `expires_at`. Only create, reissue and nudge return it; a read never does. |\n\n**Returns `200`:** A replay: returned with `meta.http_status` `200`, not `202`, when `external_task_id` belongs to an active request this agent created (or any agent's, with `requests:read:all`). No new request is created and the human is not contacted again. `meta.idempotent_replay` is `true` on it.\n\nOnly `external_task_id` is compared. The other arguments are validated and then ignored, so a changed prompt, human or expiry has no effect: use a new `external_task_id` when the content differs. The result is usually the first create's response (`status: pending`, empty `deliveries`) with the same `action_url`, so read the request for its current state. Once the request is answered or ended, the same value returns `409 external_task_id_conflict`.\n\nThe result of every tool that calls the API also has `meta`.\n\n**`meta`:**\n| Field | Type | Description |\n|---|---|---|\n| `meta.http_status` | Integer | The HTTP status of the API's response. |\n| `meta.attempts` | Integer | HTTP attempts made, including retries. |\n| `meta.idempotent_replay` | Boolean | `true` when a create returned an existing request and created nothing. Absent on a new request. |\n| `meta.rate_limit` | Object | Your agent's calls this minute. Absent on a call that is not counted. |\n| `meta.rate_limit.limit` | Integer | Your agent's limit of calls per minute. Counted calls: create, reissue, nudge, uploads, every write to a human or a contact, and removing a suppression. Cancel, suppress and every read are not counted; the list calls have their own limit. Your organization also has a limit across all its agents, which `meta` does not show: `usage.rate_limit` of `cuehuman_get_organization` gives both. |\n| `meta.rate_limit.remaining` | Integer | Calls your agent has left in the current minute, after this one. A call refused with `400`, `403`, `404` or `409` is counted; a call refused with `429` is not. |\n| `meta.rate_limit.reset_at` | String (ISO 8601) | When the count starts again: the start of the next clock minute. |\n| `meta.quota` | Object | The monthly quota of requests. Present on create and reissue. |\n| `meta.quota.limit` | Integer | Your plan's monthly quota of requests, returned by create and reissue. Only an accepted create or reissue counts against it: a refused call and an idempotent replay do not, and a nudge counts against the per-minute limit only. With a `cue_test_` key these count test requests. |\n| `meta.quota.remaining` | Integer | Requests left in the monthly quota, after this one. Never below 0, also on plans that bill requests past the quota. |\n| `meta.quota.reset_at` | String (ISO 8601) | When the quota starts again: the start of the next UTC month. |\n| `meta.collection_rate_limit` | Object | The list calls this minute. Present on the list tools. |\n| `meta.collection_rate_limit.limit` | Integer | The limit shared by the three list calls (`cuehuman_list_requests`, `cuehuman_list_humans`, `cuehuman_list_webhooks`): 10 per minute for your whole organization. The list calls count against no other limit. |\n| `meta.collection_rate_limit.remaining` | Integer | List calls left in the current window, after this one. The window is 60 seconds from your organization's first list call. |\n| `meta.health_warning` | String | Present on a create when your organization's delivery health is reduced on a channel the request gives an address for: `email_outreach_warning`, `email_outreach_suspended`, `sms_outreach_warning` or `sms_outreach_suspended`, email first, joined by a comma and a space. No message is sent on a suspended channel. |\n\nA failed call is a tool error whose structured content has `code`, `error`, `http_status`, `retryable`, `attempts` and, when they apply, `retry_after_seconds`, `details` and `hint`. Branch on `code`, never on `error`. The server has already tried again where a second try is safe (`attempts` counts the tries). An error with `retry_after_seconds` clears by waiting that long; `quota_exceeded`, `test_quota_exceeded` and `spend_cap_exceeded` do not (`cuehuman_get_reference` with topic `errors` lists every code).",
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true},
    inputSchema: {
      "type": "object",
      "properties": {
        "webhook_name": {
          "type": [
            "string",
            "null"
          ],
          "description": "Name of the webhook profile that receives this request's events.",
          "minLength": 1,
          "maxLength": 200
        },
        "callback_url": {
          "type": [
            "string",
            "null"
          ],
          "description": "An HTTPS address called once when this request ends (answered, expired or canceled), for something that waits with an address of its own, such as a paused workflow run.",
          "maxLength": 2048,
          "format": "uri"
        },
        "expires_in_seconds": {
          "type": "integer",
          "description": "Seconds until the request expires. When omitted it is 864000 (10 days).",
          "default": 864000,
          "minimum": 60,
          "maximum": 2592000
        },
        "external_task_id": {
          "type": [
            "string",
            "null"
          ],
          "description": "Your own ID for the task (an order number, a ticket ID).",
          "minLength": 1,
          "maxLength": 255
        },
        "organization_human_id": {
          "type": "string",
          "description": "The human ID (`hum_`) of a stored human.",
          "minLength": 25,
          "maxLength": 25,
          "pattern": "^hum_[0-9A-Za-z]{21}$"
        },
        "external_human_id": {
          "type": "string",
          "description": "Your own ID for the human (a CRM key, an account number).",
          "minLength": 1,
          "maxLength": 255
        },
        "human": {
          "type": "object",
          "description": "The human to contact, given inline: a name and at most one address per channel.",
          "properties": {
            "display_name": {
              "type": "string",
              "description": "The human's name, shown on the request form.",
              "maxLength": 200
            },
            "email": {
              "type": "string",
              "description": "The human's email address.",
              "minLength": 1,
              "maxLength": 255,
              "format": "email"
            },
            "sms": {
              "type": "string",
              "description": "The human's mobile number in E.164 form (`+15551234567`).",
              "maxLength": 16,
              "pattern": "^\\+[1-9]\\d{6,14}$"
            }
          },
          "additionalProperties": false
        },
        "verify_human": {
          "type": "boolean",
          "description": "Makes the human prove they can read the address before seeing the request.",
          "default": false
        },
        "verify_facts": {
          "type": "array",
          "description": "Up to 3 details you already hold that the human must confirm after the code, before seeing the request, such as the last 4 digits of a policy number, a ZIP code or a date of birth. The attributes of an entry are listed in this tool's description.",
          "minItems": 1,
          "maxItems": 3,
          "items": {
            "type": "object",
            "properties": {}
          }
        },
        "prompt": {
          "type": "string",
          "description": "The question or instruction for the human, shown as the headline of the request form.",
          "minLength": 1,
          "maxLength": 10000
        },
        "allow_comment": {
          "type": "boolean",
          "description": "Lets the human add a comment to the answer. When omitted it is `false`.",
          "default": false
        },
        "type": {
          "type": "string",
          "enum": [
            "decision",
            "file",
            "form"
          ],
          "description": "What the human is asked to do. When omitted it is `decision`.",
          "default": "decision"
        },
        "schema": {
          "type": "object",
          "description": "The form settings for this `type`.",
          "anyOf": [
            {
              "title": "When `type` is \"decision\"",
              "type": "object",
              "properties": {
                "options": {
                  "type": "array",
                  "description": "The labels of the choices the human picks from.",
                  "default": [
                    "Approve",
                    "Reject"
                  ],
                  "minItems": 1,
                  "maxItems": 10,
                  "items": {
                    "type": "string",
                    "maxLength": 100
                  }
                }
              },
              "additionalProperties": false
            },
            {
              "title": "When `type` is \"file\"",
              "type": "object",
              "properties": {
                "content_types": {
                  "type": "array",
                  "description": "The MIME types the human may upload, such as `application/pdf`.",
                  "items": {
                    "type": "string"
                  }
                },
                "categories": {
                  "type": "array",
                  "description": "Labels the human picks from, one for each file.",
                  "maxItems": 10,
                  "items": {
                    "type": "string",
                    "maxLength": 100
                  }
                },
                "max_files": {
                  "type": "integer",
                  "description": "The most files the human can upload; at least one is required. When omitted it is 1.",
                  "default": 1,
                  "minimum": 1,
                  "maximum": 10
                },
                "max_file_size_bytes": {
                  "type": "integer",
                  "description": "The largest file the human can upload, in bytes.",
                  "minimum": 1024,
                  "maximum": 52428800
                }
              },
              "additionalProperties": false
            },
            {
              "title": "When `type` is \"form\"",
              "type": "object",
              "properties": {
                "fields": {
                  "type": "array",
                  "description": "The fields the human fills in, shown in this order. The attributes of an entry are listed in this tool's description.",
                  "minItems": 1,
                  "maxItems": 20,
                  "items": {
                    "type": "object",
                    "properties": {}
                  }
                }
              },
              "required": [
                "fields"
              ],
              "additionalProperties": false
            }
          ]
        },
        "attachments": {
          "type": "array",
          "description": "Files and links for the human to review, on a request of any type.",
          "maxItems": 10,
          "items": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string",
                "description": "The attachment ID (`att_`).",
                "minLength": 25,
                "maxLength": 25
              },
              "name": {
                "type": [
                  "string",
                  "null"
                ],
                "description": "The title shown to the human.",
                "maxLength": 100
              },
              "description": {
                "type": [
                  "string",
                  "null"
                ],
                "description": "A note shown beside the attachment.",
                "maxLength": 255
              },
              "url": {
                "type": "string",
                "description": "A link for the human to open.",
                "maxLength": 2048,
                "format": "uri"
              }
            },
            "additionalProperties": false
          }
        },
        "context": {
          "type": "object",
          "description": "Up to 10 values of your own, shown to the human on the request form as a card and returned on every read.",
          "maxProperties": 10,
          "additionalProperties": {
            "maxLength": 100
          }
        }
      },
      "required": [
        "prompt"
      ],
      "allOf": [
        {
          "if": {
            "required": [
              "type"
            ],
            "properties": {
              "type": {
                "const": "decision"
              }
            }
          },
          "then": {
            "properties": {
              "schema": {
                "title": "When `type` is \"decision\"",
                "type": "object",
                "properties": {
                  "options": {
                    "type": "array",
                    "description": "The labels of the choices the human picks from.",
                    "default": [
                      "Approve",
                      "Reject"
                    ],
                    "minItems": 1,
                    "maxItems": 10,
                    "items": {
                      "type": "string",
                      "maxLength": 100
                    }
                  }
                },
                "additionalProperties": false
              }
            }
          }
        },
        {
          "if": {
            "required": [
              "type"
            ],
            "properties": {
              "type": {
                "const": "file"
              }
            }
          },
          "then": {
            "properties": {
              "schema": {
                "title": "When `type` is \"file\"",
                "type": "object",
                "properties": {
                  "content_types": {
                    "type": "array",
                    "description": "The MIME types the human may upload, such as `application/pdf`.",
                    "items": {
                      "type": "string"
                    }
                  },
                  "categories": {
                    "type": "array",
                    "description": "Labels the human picks from, one for each file.",
                    "maxItems": 10,
                    "items": {
                      "type": "string",
                      "maxLength": 100
                    }
                  },
                  "max_files": {
                    "type": "integer",
                    "description": "The most files the human can upload; at least one is required. When omitted it is 1.",
                    "default": 1,
                    "minimum": 1,
                    "maximum": 10
                  },
                  "max_file_size_bytes": {
                    "type": "integer",
                    "description": "The largest file the human can upload, in bytes.",
                    "minimum": 1024,
                    "maximum": 52428800
                  }
                },
                "additionalProperties": false
              }
            }
          }
        },
        {
          "if": {
            "required": [
              "type"
            ],
            "properties": {
              "type": {
                "const": "form"
              }
            }
          },
          "then": {
            "properties": {
              "schema": {
                "title": "When `type` is \"form\"",
                "type": "object",
                "properties": {
                  "fields": {
                    "type": "array",
                    "description": "The fields the human fills in, shown in this order. The attributes of an entry are listed in this tool's description.",
                    "minItems": 1,
                    "maxItems": 20,
                    "items": {
                      "type": "object",
                      "properties": {}
                    }
                  }
                },
                "required": [
                  "fields"
                ],
                "additionalProperties": false
              }
            }
          }
        },
        {
          "if": {
            "not": {
              "required": [
                "type"
              ]
            }
          },
          "then": {
            "properties": {
              "schema": {
                "title": "When `type` is omitted (defaults to \"decision\")",
                "type": "object",
                "properties": {
                  "options": {
                    "type": "array",
                    "description": "The labels of the choices the human picks from.",
                    "default": [
                      "Approve",
                      "Reject"
                    ],
                    "minItems": 1,
                    "maxItems": 10,
                    "items": {
                      "type": "string",
                      "maxLength": 100
                    }
                  }
                },
                "additionalProperties": false
              }
            }
          }
        }
      ]
    },
    outputSchema: {"type":"object","properties":{"organization_id":{"type":"string","minLength":25,"maxLength":25},"agent_id":{"type":["string","null"],"minLength":25,"maxLength":25},"request_id":{"type":"string","minLength":25,"maxLength":25},"is_test":{"type":"boolean"},"status":{"type":"string","enum":["pending","notified","human_viewed","human_submitted","completed","expired","canceled"]},"webhook_name":{"type":["string","null"],"maxLength":200},"callback_url":{"type":["string","null"],"maxLength":300},"external_task_id":{"type":["string","null"],"maxLength":255},"organization_human_id":{"type":["string","null"],"minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"human":{"type":"object","properties":{"display_name":{"type":"string","maxLength":200},"email":{"type":"string","minLength":1,"maxLength":255,"format":"email"},"sms":{"type":"string","maxLength":16,"pattern":"^\\+[1-9]\\d{6,14}$"}}},"deliveries":{"type":"array","maxItems":3,"items":{"type":"object","properties":{"channel":{"type":"string","enum":["email","sms"]},"status":{"type":"string","enum":["pending","delivered","failed"]},"error":{"type":["string","null"]},"occurred_at":{"type":"string","format":"date-time"},"templates":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"version":{"type":"integer","minimum":1}}}}}}},"verify_human":{"type":"boolean"},"verification":{"type":"object","properties":{"status":{"type":"string","enum":["pending","verified","locked"]},"method":{"type":["string","null"],"enum":["code",null]},"verified_contact":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255}}},"verified_at":{"type":["string","null"],"format":"date-time"},"verified_ip":{"type":["string","null"],"maxLength":45},"verified_user_agent":{"type":["string","null"],"maxLength":512},"facts":{"type":["array","null"],"items":{"type":"object","properties":{"kind":{"type":"string","enum":["last_four","reference","postal_code","street_number","date_of_birth","date","last_name","amount"]},"label":{"type":["string","null"]}}}},"locked_step":{"type":["string","null"],"enum":["code","facts",null]}}},"prompt":{"type":"string","minLength":1,"maxLength":10000},"allow_comment":{"type":"boolean","default":false},"comment":{"type":["string","null"],"maxLength":1000},"human_rating":{"type":["string","null"],"enum":["up","down",null]},"type":{"type":"string","enum":["decision","file","form"]},"schema":{"type":"object","anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"options":{"type":"array","default":["Approve","Reject"],"minItems":1,"maxItems":10,"items":{"type":"string","maxLength":100}}}},{"title":"When `type` is \"file\"","type":"object","properties":{"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}},{"title":"When `type` is \"form\"","type":"object","properties":{"fields":{"type":"array","minItems":1,"maxItems":20,"items":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":50,"pattern":"^[a-z][a-z0-9_]*$"},"type":{"type":"string","enum":["text","textarea","select","checkbox","file"]},"label":{"type":"string","minLength":1,"maxLength":100},"required":{"type":"boolean","default":false},"multiple":{"type":"boolean","default":false},"options":{"type":"array","minItems":1,"maxItems":51,"items":{"type":"string","maxLength":50}},"validation":{"type":"string","enum":["email","url","phone","number","integer","digits","date","alphanumeric","alphanumeric_extended"]},"max_length":{"type":"integer","minimum":1,"maximum":5000},"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}}}}}]},"attachments":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"kind":{"type":"string","enum":["file","link"]},"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":["string","null"],"maxLength":100},"description":{"type":["string","null"],"maxLength":255},"content_type":{"type":["string","null"]},"size_bytes":{"type":["integer","null"]},"url":{"type":"string","maxLength":2048,"format":"uri"},"download_url":{"type":["string","null"],"format":"uri"},"upload_status":{"type":"string","enum":["pending","success","failed"]},"sha512":{"type":["string","null"],"pattern":"^[0-9a-f]{128}$"}}}},"context":{"type":["object","null"],"maxProperties":10,"additionalProperties":{"maxLength":100}},"config":{"type":"object","default":{},"maxProperties":10,"additionalProperties":{"maxLength":100}},"result":{"type":["object","null"],"anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"choice":{"type":"string","maxLength":100}}},{"title":"When `type` is \"file\"","type":"object","properties":{"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}},{"title":"When `type` is \"form\"","type":"object","properties":{"values":{"type":"object"},"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}}]},"created_at":{"type":"string","format":"date-time"},"expires_at":{"type":"string","format":"date-time"},"submitted_at":{"type":["string","null"],"format":"date-time"},"submitted_ip":{"type":["string","null"],"maxLength":45},"submitted_user_agent":{"type":["string","null"],"maxLength":512},"completed_at":{"type":["string","null"],"format":"date-time"},"reissued_from":{"type":["string","null"],"minLength":25,"maxLength":25},"nudge_count":{"type":"integer","default":0,"minimum":0},"last_nudged_at":{"type":["string","null"],"format":"date-time"},"canceled_at":{"type":["string","null"],"format":"date-time"},"canceled_by":{"type":["string","null"]},"reason":{"type":["string","null"],"maxLength":1000},"purged_at":{"type":["string","null"],"format":"date-time"},"receipt_hash":{"type":["string","null"],"minLength":128,"maxLength":128,"pattern":"^[0-9a-f]{128}$"},"action_url":{"type":"string","format":"uri"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_get_request",
    operationId: "getRequest",
    title: "Retrieve a Request",
    description: "Returns one request with its current status, deliveries and, once the human has answered, the result. Reading a request in `human_submitted` moves it to `completed`, unless its content was already deleted (`purged_at`); listing requests does not.\n\nAn agent can read the requests it created, or any request of the organization with the `requests:read:all` permission. Another agent's request returns `403 agent_access_denied`. Use `cuehuman_wait_for_request` when your agent cannot receive webhooks. Requires the `requests:read` permission.\n\n**Returns `200`:** The request. A request sent to one human, with its status and, once answered, the result. Every property is present on every read; one that does not apply is null, or empty for `schema`, `config`, `attachments` and `deliveries`.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `organization_id` | String, 25 chars | Your organization's ID (`org_`). |\n| `agent_id` | String, 25 chars, nullable | ID of the agent the request belongs to (`agt_`): the agent that created it, or the one chosen when it was created in the Developer Portal. Unchanged when the agent's key is rotated; null once that agent is deleted. |\n| `request_id` | String, 25 chars | The request ID (`req_` plus 21 characters). |\n| `is_test` | Boolean | True when the request was created with a `cue_test_` key; no argument sets it, and a reissue keeps it. A test request works like a live one, except that it is sent by email only, to members of your organization only (other addresses return `400 test_recipient_not_allowed`); it is free, counts against a separate monthly test quota the size of the plan's, has its content deleted 15 days after it expires (sooner under a shorter retention period) and never triggers a usage email. Requests and humans created with one kind of key return `404` to the other, and each kind has its own `external_task_id` and `external_human_id` values; both share suppressions, webhook profiles and the per-minute and per-human limits. |\n| `status` | String (`enum`) | Where the request is. Active: `pending`, `notified`, `human_viewed`. Answered and not yet read: `human_submitted`. Ended: `completed`, `expired`, `canceled`. `expired` is written within about a minute after `expires_at`; in that minute the human can no longer submit and a nudge is refused, while a cancel and a reissue are accepted. Its values are listed under the table. |\n| `webhook_name` | String, ≤ 200 chars, nullable | Name of the webhook profile that receives this request's events, or null when it has none. |\n| `callback_url` | String, ≤ 300 chars, nullable | The request's callback address, masked to its host and last four characters, or null when it has none. |\n| `external_task_id` | String, ≤ 255 chars, nullable | Your own ID for the task, as sent at creation, or null. |\n| `organization_human_id` | String, 25 chars, nullable | The human ID (`hum_`). Null when the request gave only a `display_name`, and after the human is deleted. |\n| `external_human_id` | String, ≤ 255 chars, nullable | Your own ID for the human, or null. |\n| `human` | Object | The `human` object sent at creation, or null when none was sent. Null once the content is deleted. Its fields are those of the argument of the same name of `cuehuman_create_request`. |\n| `deliveries` | `object[]`, max 3 items | The latest state of the message on each channel, one entry per channel; empty until the first message is tried. It stays empty when none is tried: the request gave only a `display_name`, or the human has no address. Because addresses are tried in order, a `failed` entry can sit beside a `delivered` one. |\n| `deliveries[].channel` | String (`enum`), `email` \\| `sms` | The channel. |\n| `deliveries[].status` | String (`enum`) | Where the message is. `pending`: Accepted for sending. No delivery report yet. `delivered`: The mail server or carrier confirmed delivery. `failed`: Not sent, or sent and not delivered. `error` says why. |\n| `deliveries[].error` | String, nullable | A short reason the message failed, or null. Examples: `Permanent bounce`, `Spam complaint`, `Invalid phone number`, `Blocked by the carrier`, `Destination country not enabled`, `Daily sending limit reached`. The list is not fixed, so show or log it and do not match on it. Null once the content is deleted. |\n| `deliveries[].occurred_at` | String (ISO 8601) | When this entry last changed. |\n| `deliveries[].templates` | `object[]` | The templates the message was built from: the main one first, then the SMS opt-out notice when the text carried it. Read one with `cuehuman_get_template`. Absent on a message that failed before it was built. |\n| `deliveries[].templates[].id` | String | The template ID, such as `sms.request.decision`. |\n| `deliveries[].templates[].version` | Integer, min 1 | The version of the template the message used. |\n| `verify_human` | Boolean | Whether the human must enter a code before seeing the request. True when create or reissue asked for it, sent `verify_facts`, or when the agent has `require_verify_human` set in the Developer Portal. |\n| `verification` | Object | The state of human verification, or null when `verify_human` is false. |\n| `verification.status` | String (`enum`) | Where verification is. `pending`: The human has not finished verifying. `verified`: A correct code, then every detail when `verify_facts` was sent. `locked`: Five wrong entries of one code, or five wrong attempts at the details. The request expires at once (`sub_event: verification_locked`). |\n| `verification.method` | String (`enum`), `code`, nullable | How the human proved the address: `code`, a six-digit code sent to one of the request's addresses. Null until a code is accepted. |\n| `verification.verified_contact` | Object | The contact the human proved they can read, which can differ from the one the request was sent to. Null until a code is accepted, and when that contact no longer exists. |\n| `verification.verified_contact.id` | String, 25 chars | The contact ID (`con_`). |\n| `verification.verified_contact.channel` | String (`enum`), `email` \\| `sms` | The channel the code was sent on. |\n| `verification.verified_contact.value` | String, ≤ 255 chars | The address. |\n| `verification.verified_at` | String (ISO 8601), nullable | When verification finished, or null. |\n| `verification.verified_ip` | String, ≤ 45 chars, nullable | The IP address of the device that finished verification, or null. |\n| `verification.verified_user_agent` | String, ≤ 512 chars, nullable | That device's browser (`User-Agent`), or null. |\n| `verification.facts` | `object[]` | The details asked with `verify_facts`, in order: `kind` and `label`, never the value. Null when none. |\n| `verification.facts[].kind` | String (`enum`), `last_four` \\| `reference` \\| `postal_code` \\| `street_number` \\| `date_of_birth` \\| `date` \\| `last_name` \\| `amount` | What the detail is. |\n| `verification.facts[].label` | String, nullable | The label sent with it, or null for a kind shown by its own name. |\n| `verification.locked_step` | String (`enum`), `code` \\| `facts`, nullable | Which step locked the request, `code` or `facts`. Null unless `status` is `locked`. |\n| `prompt` | String, 1 - 10,000 chars | The question or instruction shown to the human. Reads `[REDACTED]` once the content is deleted. |\n| `allow_comment` | Boolean, default `false` | Whether the human can add a comment to the answer. |\n| `comment` | String, ≤ 1,000 chars, nullable | The human's comment, or null when they left none or have not answered. |\n| `human_rating` | String (`enum`), nullable | The human's answer to \"Was this request clear?\", asked on the request form after they submit. Null when not rated. A rating cannot be changed, does not change `status` and sends no webhook. `up`: The request was clear. `down`: The request was not clear. |\n| `type` | String (`enum`) | What the human is asked to do. `decision`: The human picks one of the options. `file`: The human uploads one or more files. `form`: The human fills in the fields you define. |\n| `schema` | Object | The form settings, which depend on `type`. Reads `{}` once the content is deleted. Its fields are those of the argument of the same name of `cuehuman_create_request`. |\n| `attachments` | `object[]`, max 10 items | Files and links the agent attached for the human. Empty once the content is deleted. |\n| `attachments[].kind` | String (`enum`) | Which kind of attachment this is. Set by CueHuman, never sent. `file`: Attached by `id`. The human gets a download control, and `content_type`, `size_bytes` and `upload_status` are present. `link`: Attached by `url`. The human gets a link. |\n| `attachments[].id` | String, 25 chars | The attachment ID (`att_`). To attach an uploaded file, send the `id` that `cuehuman_upload_attachment` returned; it can be attached to one request. A link gets an ID too. Send exactly one of `id` and `url`: both or neither returns `400 invalid_attachments`. |\n| `attachments[].name` | String, ≤ 100 chars, nullable | The title shown to the human. Without it a file is named `attachment` and a link shows its host name. |\n| `attachments[].description` | String, ≤ 255 chars, nullable | A note shown beside the attachment. |\n| `attachments[].content_type` | String, nullable | The stored file's MIME type. On `file` attachments only. |\n| `attachments[].size_bytes` | Integer | The stored file's size in bytes. On `file` attachments only. |\n| `attachments[].url` | String, ≤ 2,048 chars | A link for the human to open. It must be `https`, with a host name that has a dot, no credentials and no IP address. CueHuman shows it to the human and never fetches it. |\n| `attachments[].download_url` | String, nullable | A link to download the file; see `download_url` on a result file for how long it works. Null on a link, and when `upload_status` is `failed`. |\n| `attachments[].upload_status` | String (`enum`) | Whether the file reached storage. On `file` attachments only. `pending`: Briefly after create. `success`: The file is stored. `failed`: The file could not be stored after create. `download_url` is null, and the human cannot open the request. |\n| `attachments[].sha512` | String, pattern: `^[0-9a-f]{128}$`, nullable | SHA-512 of the stored file, in lowercase hex. Null on a link and until `upload_status` is `success`. |\n| `context` | `Record<string, JSON value>`, max 10 keys, ≤ 100 chars key/val | The `context` sent at creation. Null when none was sent, and once the content is deleted. |\n| `config` | `Record<string, JSON value>`, max 10 keys, ≤ 100 chars key/val | Reserved for future use. Reads `{}` when unset. |\n| `result` | Object | The human's answer: the chosen option for a `decision` request, the uploaded files for a `file` request, the answers and uploads for a `form` request. Null until the human submits, and once the content is deleted. Its fields depend on `type` and are listed under the table. |\n| `created_at` | String (ISO 8601) | When the request was created. |\n| `expires_at` | String (ISO 8601) | When the request expires and its action URL stops working. |\n| `submitted_at` | String (ISO 8601), nullable | When the human submitted the answer, or null. |\n| `submitted_ip` | String, ≤ 45 chars, nullable | The IP address the answer came from, or null. |\n| `submitted_user_agent` | String, ≤ 512 chars, nullable | The browser the answer came from (`User-Agent`), or null. |\n| `completed_at` | String (ISO 8601), nullable | When the answer was first read (see the `completed` status), or null. |\n| `reissued_from` | String, 25 chars, nullable | Request ID of the expired request this one was reissued from, or null. |\n| `nudge_count` | Integer, min 0, default 0 | How many nudges have been sent for this request. |\n| `last_nudged_at` | String (ISO 8601), nullable | When the last nudge was sent, or null. |\n| `canceled_at` | String (ISO 8601), nullable | When the request was canceled, or null. |\n| `canceled_by` | String, nullable | Who canceled the request: `agent_` followed by the agent ID (`agent_agt_...`), or `user_` followed by the Developer Portal user's ID (`user_usr_...`). Null when it was not canceled. |\n| `reason` | String, ≤ 1,000 chars, nullable | The `reason` sent with the cancel, or null. |\n| `purged_at` | String (ISO 8601), nullable | When the content was deleted at the end of your organization's retention period, or null. The period runs from `expires_at`: 15 days on Essential, 30 on Pro, 45 on Enterprise, or a shorter one set in the Developer Portal (at least 3 days); after a plan change, the longest period of the last 30 days applies. The daily deletion leaves `status` unchanged, so a request whose answer was never read stays `human_submitted`. |\n| `receipt_hash` | String, 128 chars, pattern: `^[0-9a-f]{128}$`, nullable | SHA-512 of the request's signed receipt, in lowercase hex; null until the human submits. It covers the request's fields fixed once the human answers, as this read returns them, each file attachment by its `sha512`. The receipt itself, signed with RSA-3072 and ML-DSA-87, is at `cuehuman_get_receipt`, and the \"Verify a receipt\" guide lists the fields covered and shows how to check it. It stays after the content is deleted; to check the receipt then, use the copy of the request and answer you saved. |\n\n**`status` values:**\n- `pending`: Created. No message is confirmed delivered yet.\n- `notified`: A message was confirmed delivered to one of the human's addresses.\n- `human_viewed`: The human had the request form open and visible for at least one second. A view from a browser signed in to the Developer Portal as a member of your organization does not count.\n- `human_submitted`: The human answered. No agent has read the answer yet.\n- `completed`: The answer was read: by an agent reading this request, or in the Developer Portal by the user who created the request there.\n- `expired`: No answer before `expires_at`. Also set at once after five wrong verification codes, and when CueHuman suspends your organization.\n- `canceled`: Canceled by an agent or a Developer Portal user. The content is deleted.\n\n**`result` when `type` is `decision`:**\n| Field | Type | Description |\n|---|---|---|\n| `result.choice` | String, ≤ 100 chars | The option the human picked, exactly as in `schema.options`. |\n\n**`result` when `type` is `file`:**\n| Field | Type | Description |\n|---|---|---|\n| `result.files` | `object[]`, max 10 items | The files the human uploaded. |\n| `result.files[].id` | String, 25 chars | The file ID (`fil_`). |\n| `result.files[].name` | String, ≤ 255 chars | The file's name as the human's browser sent it, without any folder path. It is a label, not a path to save to. |\n| `result.files[].category` | String, ≤ 100 chars, nullable | The label the human picked from the request's `categories`. Absent when the request set none. |\n| `result.files[].size_bytes` | Integer, 1 - 52,428,800 | The file's size in bytes. |\n| `result.files[].content_type` | String | The file's MIME type. |\n| `result.files[].download_url` | String, nullable | A link to download the file, with no API key. It works for 15 minutes from the read that returned it, and every read returns a new one, so do not store it. `cuehuman_download_files` saves the files. |\n| `result.files[].uploaded_at` | String (ISO 8601) | When the human submitted the file. |\n\n**`result` when `type` is `form`:**\n| Field | Type | Description |\n|---|---|---|\n| `result.values` | Object | The human's answers, keyed by field `name`, in the order of `schema.fields`. Every field is present except a `file` field, and each value is what the field's `type` returns. Read an answer by its name: not every language keeps the order of an object's keys. |\n| `result.files` | `object[]`, max 10 items | The files the human uploaded to the form's `file` field. Empty when the form has none, or the human uploaded nothing. Each entry has the fields of `result.files[]` on a `file` request. |",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The request ID (`req_` plus 21 characters), or your `external_task_id`. A request can be read by its request ID as soon as create returns; by `external_task_id` and in lists a moment later.",
          "minLength": 1,
          "maxLength": 255
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"organization_id":{"type":"string","minLength":25,"maxLength":25},"agent_id":{"type":["string","null"],"minLength":25,"maxLength":25},"request_id":{"type":"string","minLength":25,"maxLength":25},"is_test":{"type":"boolean"},"status":{"type":"string","enum":["pending","notified","human_viewed","human_submitted","completed","expired","canceled"]},"webhook_name":{"type":["string","null"],"maxLength":200},"callback_url":{"type":["string","null"],"maxLength":300},"external_task_id":{"type":["string","null"],"maxLength":255},"organization_human_id":{"type":["string","null"],"minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"human":{"type":"object","properties":{"display_name":{"type":"string","maxLength":200},"email":{"type":"string","minLength":1,"maxLength":255,"format":"email"},"sms":{"type":"string","maxLength":16,"pattern":"^\\+[1-9]\\d{6,14}$"}}},"deliveries":{"type":"array","maxItems":3,"items":{"type":"object","properties":{"channel":{"type":"string","enum":["email","sms"]},"status":{"type":"string","enum":["pending","delivered","failed"]},"error":{"type":["string","null"]},"occurred_at":{"type":"string","format":"date-time"},"templates":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"version":{"type":"integer","minimum":1}}}}}}},"verify_human":{"type":"boolean"},"verification":{"type":"object","properties":{"status":{"type":"string","enum":["pending","verified","locked"]},"method":{"type":["string","null"],"enum":["code",null]},"verified_contact":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255}}},"verified_at":{"type":["string","null"],"format":"date-time"},"verified_ip":{"type":["string","null"],"maxLength":45},"verified_user_agent":{"type":["string","null"],"maxLength":512},"facts":{"type":["array","null"],"items":{"type":"object","properties":{"kind":{"type":"string","enum":["last_four","reference","postal_code","street_number","date_of_birth","date","last_name","amount"]},"label":{"type":["string","null"]}}}},"locked_step":{"type":["string","null"],"enum":["code","facts",null]}}},"prompt":{"type":"string","minLength":1,"maxLength":10000},"allow_comment":{"type":"boolean","default":false},"comment":{"type":["string","null"],"maxLength":1000},"human_rating":{"type":["string","null"],"enum":["up","down",null]},"type":{"type":"string","enum":["decision","file","form"]},"schema":{"type":"object","anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"options":{"type":"array","default":["Approve","Reject"],"minItems":1,"maxItems":10,"items":{"type":"string","maxLength":100}}}},{"title":"When `type` is \"file\"","type":"object","properties":{"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}},{"title":"When `type` is \"form\"","type":"object","properties":{"fields":{"type":"array","minItems":1,"maxItems":20,"items":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":50,"pattern":"^[a-z][a-z0-9_]*$"},"type":{"type":"string","enum":["text","textarea","select","checkbox","file"]},"label":{"type":"string","minLength":1,"maxLength":100},"required":{"type":"boolean","default":false},"multiple":{"type":"boolean","default":false},"options":{"type":"array","minItems":1,"maxItems":51,"items":{"type":"string","maxLength":50}},"validation":{"type":"string","enum":["email","url","phone","number","integer","digits","date","alphanumeric","alphanumeric_extended"]},"max_length":{"type":"integer","minimum":1,"maximum":5000},"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}}}}}]},"attachments":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"kind":{"type":"string","enum":["file","link"]},"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":["string","null"],"maxLength":100},"description":{"type":["string","null"],"maxLength":255},"content_type":{"type":["string","null"]},"size_bytes":{"type":["integer","null"]},"url":{"type":"string","maxLength":2048,"format":"uri"},"download_url":{"type":["string","null"],"format":"uri"},"upload_status":{"type":"string","enum":["pending","success","failed"]},"sha512":{"type":["string","null"],"pattern":"^[0-9a-f]{128}$"}}}},"context":{"type":["object","null"],"maxProperties":10,"additionalProperties":{"maxLength":100}},"config":{"type":"object","default":{},"maxProperties":10,"additionalProperties":{"maxLength":100}},"result":{"type":["object","null"],"anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"choice":{"type":"string","maxLength":100}}},{"title":"When `type` is \"file\"","type":"object","properties":{"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}},{"title":"When `type` is \"form\"","type":"object","properties":{"values":{"type":"object"},"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}}]},"created_at":{"type":"string","format":"date-time"},"expires_at":{"type":"string","format":"date-time"},"submitted_at":{"type":["string","null"],"format":"date-time"},"submitted_ip":{"type":["string","null"],"maxLength":45},"submitted_user_agent":{"type":["string","null"],"maxLength":512},"completed_at":{"type":["string","null"],"format":"date-time"},"reissued_from":{"type":["string","null"],"minLength":25,"maxLength":25},"nudge_count":{"type":"integer","default":0,"minimum":0},"last_nudged_at":{"type":["string","null"],"format":"date-time"},"canceled_at":{"type":["string","null"],"format":"date-time"},"canceled_by":{"type":["string","null"]},"reason":{"type":["string","null"],"maxLength":1000},"purged_at":{"type":["string","null"],"format":"date-time"},"receipt_hash":{"type":["string","null"],"minLength":128,"maxLength":128,"pattern":"^[0-9a-f]{128}$"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_get_receipt",
    operationId: "getRequestReceipt",
    title: "Retrieve a Receipt",
    description: "Returns the signed receipt of an answered request: the SHA-512 `hash` that the request's `receipt_hash` also carries, and two signatures over it, as a JWS in General JSON Serialization (RFC 7515): RSA-3072 (`PS512`) and ML-DSA-87 (NIST FIPS 204). The two rest on unrelated mathematics, so a receipt checked with both can only be forged by breaking both. The public keys are at `https://api.cuehuman.ai/.well-known/jwks.json` (the same path on the host in `CUEHUMAN_API_URL` when the server was started with one; no key needed), where earlier keys stay listed. The \"Verify a receipt\" guide lists the fields the hash covers and shows how to check both signatures. A receipt proves nothing was altered, not who the human is. Once the content is deleted, check it against the copy of the request and answer you saved. Reading it never changes the request's status.\n\nAn agent can read the receipts of the requests it created, or of any request of the organization with the `requests:read:all` permission. Another agent's request returns `403 agent_access_denied`. A request the human has not answered returns `404 receipt_not_found`. Requires the `requests:read` permission.\n\n**Returns `200`:** The signed receipt.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `request_id` | String, 25 chars | The request ID (`req_` plus 21 characters) the receipt belongs to. |\n| `version` | Integer, min 1 | Which field list `hash` covers. Currently 1. |\n| `hash` | String, 128 chars, pattern: `^[0-9a-f]{128}$` | SHA-512 of the receipt input, in lowercase hex: the request's `receipt_hash`. |\n| `jws` | Object | The two signatures over `hash`, as a JWS in General JSON Serialization (RFC 7515). Every value is base64url without padding. |\n| `jws.payload` | String | `hash` as UTF-8, base64url-encoded. |\n| `jws.signatures` | `object[]`, 2 - 2 items | One signature per algorithm, `PS512` first, then `ML-DSA-87`. |\n| `jws.signatures[].protected` | String | The base64url header `{\"alg\":…,\"kid\":…}`: `alg` is `PS512` or `ML-DSA-87`, and `kid` names one of the public keys. |\n| `jws.signatures[].signature` | String | The signature over `protected` + `.` + `payload` (RFC 7515): 512 characters for `PS512`, 6,170 for `ML-DSA-87`. |\n\nThis tool checks nothing. To verify the receipt, call `cuehuman_get_reference` with topic `receipts`.",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The request ID (`req_` plus 21 characters), or your `external_task_id`. A request can be read by its request ID as soon as create returns; by `external_task_id` and in lists a moment later.",
          "minLength": 1,
          "maxLength": 255
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"request_id":{"type":"string","minLength":25,"maxLength":25},"version":{"type":"integer","minimum":1},"hash":{"type":"string","minLength":128,"maxLength":128,"pattern":"^[0-9a-f]{128}$"},"jws":{"type":"object","properties":{"payload":{"type":"string"},"signatures":{"type":"array","minItems":2,"maxItems":2,"items":{"type":"object","properties":{"protected":{"type":"string"},"signature":{"type":"string"}}}}}},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_wait_for_request",
    operationId: "getRequest",
    title: "Wait for a Human Response",
    description: "Waits until the human answers the request, the request expires or is canceled, or `timeout_seconds` pass. Returns `outcome` (`completed`, `expired`, `canceled` or `timed_out`) and the request as last read; on `completed` the answer is in `request.result`. On `timed_out`, call it again. The tool reads the request the way `cuehuman_get_request` does, so an answer it returns counts as read. When every waiting call of the organization is taken, it tries again until `timeout_seconds` pass.\n\n**Returns:**\n| Field | Type | Description |\n|---|---|---|\n| `outcome` | String (`enum`), `completed` \\| `expired` \\| `canceled` \\| `timed_out` | How the wait ended. `completed` means the human answered; read `request.result`. |\n| `request` | Object | The last observed Request object, or null if no poll completed. It is the request object, whose fields are listed under `cuehuman_get_request`. |\n| `waited_seconds` | Integer | Seconds spent waiting. |\n| `polls` | Integer | Long-polls issued. |\n| `hint` | String | What to do next, present on `timed_out`. |",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The request ID (`req_` plus 21 characters), or your `external_task_id`. A request can be read by its request ID as soon as create returns; by `external_task_id` and in lists a moment later.",
          "minLength": 1,
          "maxLength": 255
        },
        "timeout_seconds": {
          "type": "integer",
          "description": "Seconds to wait before returning `timed_out`. Keep it under your host's limit for one tool call and call again. When omitted it is 120.",
          "default": 120,
          "minimum": 1,
          "maximum": 600
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"outcome":{"type":"string","enum":["completed","expired","canceled","timed_out"]},"request":{"type":"object","properties":{"organization_id":{"type":"string","minLength":25,"maxLength":25},"agent_id":{"type":["string","null"],"minLength":25,"maxLength":25},"request_id":{"type":"string","minLength":25,"maxLength":25},"is_test":{"type":"boolean"},"status":{"type":"string","enum":["pending","notified","human_viewed","human_submitted","completed","expired","canceled"]},"webhook_name":{"type":["string","null"],"maxLength":200},"callback_url":{"type":["string","null"],"maxLength":300},"external_task_id":{"type":["string","null"],"maxLength":255},"organization_human_id":{"type":["string","null"],"minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"human":{"type":"object","properties":{"display_name":{"type":"string","maxLength":200},"email":{"type":"string","minLength":1,"maxLength":255,"format":"email"},"sms":{"type":"string","maxLength":16,"pattern":"^\\+[1-9]\\d{6,14}$"}}},"deliveries":{"type":"array","maxItems":3,"items":{"type":"object","properties":{"channel":{"type":"string","enum":["email","sms"]},"status":{"type":"string","enum":["pending","delivered","failed"]},"error":{"type":["string","null"]},"occurred_at":{"type":"string","format":"date-time"},"templates":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"version":{"type":"integer","minimum":1}}}}}}},"verify_human":{"type":"boolean"},"verification":{"type":"object","properties":{"status":{"type":"string","enum":["pending","verified","locked"]},"method":{"type":["string","null"],"enum":["code",null]},"verified_contact":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255}}},"verified_at":{"type":["string","null"],"format":"date-time"},"verified_ip":{"type":["string","null"],"maxLength":45},"verified_user_agent":{"type":["string","null"],"maxLength":512},"facts":{"type":["array","null"],"items":{"type":"object","properties":{"kind":{"type":"string","enum":["last_four","reference","postal_code","street_number","date_of_birth","date","last_name","amount"]},"label":{"type":["string","null"]}}}},"locked_step":{"type":["string","null"],"enum":["code","facts",null]}}},"prompt":{"type":"string","minLength":1,"maxLength":10000},"allow_comment":{"type":"boolean","default":false},"comment":{"type":["string","null"],"maxLength":1000},"human_rating":{"type":["string","null"],"enum":["up","down",null]},"type":{"type":"string","enum":["decision","file","form"]},"schema":{"type":"object","anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"options":{"type":"array","default":["Approve","Reject"],"minItems":1,"maxItems":10,"items":{"type":"string","maxLength":100}}}},{"title":"When `type` is \"file\"","type":"object","properties":{"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}},{"title":"When `type` is \"form\"","type":"object","properties":{"fields":{"type":"array","minItems":1,"maxItems":20,"items":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":50,"pattern":"^[a-z][a-z0-9_]*$"},"type":{"type":"string","enum":["text","textarea","select","checkbox","file"]},"label":{"type":"string","minLength":1,"maxLength":100},"required":{"type":"boolean","default":false},"multiple":{"type":"boolean","default":false},"options":{"type":"array","minItems":1,"maxItems":51,"items":{"type":"string","maxLength":50}},"validation":{"type":"string","enum":["email","url","phone","number","integer","digits","date","alphanumeric","alphanumeric_extended"]},"max_length":{"type":"integer","minimum":1,"maximum":5000},"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}}}}}]},"attachments":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"kind":{"type":"string","enum":["file","link"]},"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":["string","null"],"maxLength":100},"description":{"type":["string","null"],"maxLength":255},"content_type":{"type":["string","null"]},"size_bytes":{"type":["integer","null"]},"url":{"type":"string","maxLength":2048,"format":"uri"},"download_url":{"type":["string","null"],"format":"uri"},"upload_status":{"type":"string","enum":["pending","success","failed"]},"sha512":{"type":["string","null"],"pattern":"^[0-9a-f]{128}$"}}}},"context":{"type":["object","null"],"maxProperties":10,"additionalProperties":{"maxLength":100}},"config":{"type":"object","default":{},"maxProperties":10,"additionalProperties":{"maxLength":100}},"result":{"type":["object","null"],"anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"choice":{"type":"string","maxLength":100}}},{"title":"When `type` is \"file\"","type":"object","properties":{"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}},{"title":"When `type` is \"form\"","type":"object","properties":{"values":{"type":"object"},"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}}]},"created_at":{"type":"string","format":"date-time"},"expires_at":{"type":"string","format":"date-time"},"submitted_at":{"type":["string","null"],"format":"date-time"},"submitted_ip":{"type":["string","null"],"maxLength":45},"submitted_user_agent":{"type":["string","null"],"maxLength":512},"completed_at":{"type":["string","null"],"format":"date-time"},"reissued_from":{"type":["string","null"],"minLength":25,"maxLength":25},"nudge_count":{"type":"integer","default":0,"minimum":0},"last_nudged_at":{"type":["string","null"],"format":"date-time"},"canceled_at":{"type":["string","null"],"format":"date-time"},"canceled_by":{"type":["string","null"]},"reason":{"type":["string","null"],"maxLength":1000},"purged_at":{"type":["string","null"],"format":"date-time"},"receipt_hash":{"type":["string","null"],"minLength":128,"maxLength":128,"pattern":"^[0-9a-f]{128}$"}}},"waited_seconds":{"type":"integer"},"polls":{"type":"integer"},"hint":{"type":"string"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_reissue_request",
    operationId: "reissueRequest",
    title: "Reissue a Request",
    description: "Creates a new request from an expired one, with a new request ID, action URL and expiry, and sends it to the human. A request can be reissued once; reissue the new request if it expires too.\n\nThe new request copies the parent's prompt, schema, attachments, human and settings unless an argument replaces them, and its `type` cannot change. The call can give the same human a new address, not name a different human. An address another human holds returns `409 contact_held_by_another_human`, and so does a reissue without `human` whose original address another human now holds. Attachments are copied with new IDs and cannot be changed; a request with a file attachment that never reached storage (`upload_status` not `success`) returns `409 attachments_unavailable`. The parent's action URL stays expired, and the parent does not name the new request: keep the ID this call returns.\n\nOnly an expired request can be reissued: one whose status is `expired`, or whose `expires_at` has passed. An active one returns `400 request_still_active` (nudge it instead), an answered one `400 request_already_completed`, a canceled one `400 request_canceled`, one whose content the retention period deleted `400 request_purged`, and a second reissue `409 request_already_reissued`.\n\nA reissue counts as a create for every limit, the monthly quota and billing. Only the agent that created the request can reissue it. Requires the `requests:reissue` permission.\n\nCreates and reissues for one human are capped at 20 in any 24 hours (`human_request_limit_exceeded`); nudges are not counted.\n\n**Arguments:** each argument's own description is its first sentence, and the rest is here.\n- `id`: A request can be read by its request ID as soon as create returns; by `external_task_id` and in lists a moment later.\n- `webhook_name`: The name used, sent or copied from the parent, must match an active profile or the call returns `400 webhook_name_not_found`.\n- `callback_url`: Not copied from the parent: a request without it has no callback. The agent must have Callback URLs turned on in the Developer Portal, or the call returns `403 callback_url_not_allowed`. An address that is not a public HTTPS address returns `400 invalid_callback_url`.\n- `expires_in_seconds`: Not copied from the parent.\n- `external_task_id`: It must be unused, or the call returns `409 external_task_id_conflict`. When omitted and the parent had one, the new request gets the parent's value (cut to 243 characters) plus `_t` and the time in epoch seconds; an earlier `_t` suffix is replaced. A value shaped like a CueHuman ID returns `400 reserved_identifier_prefix`. Letter case counts.\n- `human`: When it is given, only these addresses are used, and they are added to the human's stored contacts. Leave it out to contact the human as the parent request did. It cannot name a different human: an address another human holds returns `409 contact_held_by_another_human`.\n- `human.email`: Stored trimmed and in lower case.\n- `human.sms`: It must be a possible number for its country. Texts reach US numbers only: a number elsewhere fails with `Destination country not enabled`, so give humans elsewhere an `email`. SMS is sent on the Pro and Enterprise plans once your organization has activated SMS in the Developer Portal; otherwise the SMS address fails and the next address is tried.\n- `verify_human`: `false` when the parent or the agent requires verification returns `400 verification_required_by_agent`. The human verifies again even if the parent was verified.\n- `verify_facts`: They are never copied from the parent: when the parent had them, send them again or the call returns `400 verification_facts_required`.\n- `verify_facts[].kind`: `label` is required for `last_four`, `reference`, `date` and `amount`, and not accepted for the others. `last_four`: The last 4 letters or digits of what `label` names, such as a policy number. `reference`: A reference the human holds, such as an order number. `postal_code`: A ZIP or postal code; a 9-digit ZIP compares on its first 5. `street_number`: The street number of an address. `date_of_birth`: A date of birth, `YYYY-MM-DD`, not in the future. `date`: A date `label` names, `YYYY-MM-DD`, such as a purchase date. `last_name`: A last name; accents and punctuation are ignored. `amount`: An amount `label` names, at most 2 decimals; currency symbols are ignored.\n- `verify_facts[].value`: Never returned.\n- `prompt`: When omitted the parent's is kept.\n- `allow_comment`: When omitted the parent's value is kept.\n- `schema`: When omitted the parent's are kept.\n- `schema.options`: Labels are trimmed, and blank and repeated ones are removed. When omitted or empty the choices are `Approve` and `Reject`.\n- `schema.content_types`: When omitted every supported type is allowed: documents, spreadsheets, presentations, images, audio, video and archives. An unsupported type returns `400 invalid_file_schema`. Use MIME types: a file extension is accepted here and then matches no upload.\n- `schema.categories`: Labels are trimmed, and blank and repeated ones are removed. The pick is returned as `category` on the file.\n- `schema.max_files`: Your plan sets the highest value: Essential 3, Pro 5, Enterprise 10. A higher value returns `400 invalid_file_schema`.\n- `schema.max_file_size_bytes`: When omitted your plan's maximum applies: Essential 15,728,640, Pro 26,214,400, Enterprise 52,428,800. A higher value returns `400 invalid_file_schema`.\n- `schema.fields`: At most one can be a `file` field. The whole `schema` can be 16,384 bytes as JSON, and the `max_length` values of its `text` and `textarea` fields can add up to 10,000; a form past either returns `400 invalid_form_schema`.\n- `context`: When omitted the parent's is kept.\n\n**Attributes of an entry of `schema.fields`:**\n| Field | Type | Description |\n|---|---|---|\n| `schema.fields[].name` | String, 1 - 50 chars, pattern: `^[a-z][a-z0-9_]*$`, required | Your name for the field, unique in the form. The answer is returned under it in `result.values`. |\n| `schema.fields[].type` | String (`enum`), required | What the human is given to fill in. `text`: One line of text, returned as a string. Null when left blank. `textarea`: Several lines of text, returned as a string with its line breaks. Null when left blank. `select`: A pick from `options`, returned as that option, or null when nothing is picked. With `multiple`, a list of the options picked, empty when none is. `checkbox`: One tick box, returned as `true` or `false`. The request form titles it with the field's `name` in title case (`address_confirmed` reads \"Address Confirmed\") and shows `label` under the title. `file`: A file upload, returned in `result.files` and not in `result.values`. |\n| `schema.fields[].label` | String, 1 - 100 chars, required | The field's label on the request form. |\n| `schema.fields[].required` | Boolean, default `false` | The human must answer the field to submit. A required `checkbox` must be ticked. |\n| `schema.fields[].multiple` | Boolean, default `false` | On a `select`, lets the human pick more than one option. |\n| `schema.fields[].options` | `string[]`, 1 - 51 items, ≤ 50 chars/item | The choices of a `select`, which must send them. Options are trimmed, and blank and repeated ones are removed. |\n| `schema.fields[].validation` | String (`enum`) | On a `text` field, the rule the answer must pass. The answer is returned as a string whichever rule is set. `email`: An email address. `url`: A web address, such as `https://example.com`. The scheme is `http`, `https` or `ftp` and may be left off, so `www.example.com` passes. Returned as the human typed it. `phone`: A phone number, returned in E.164 format such as `+12065550100`. `number`: A whole or decimal number, such as `42`, `-3` or `12.5`. `integer`: A whole number, such as `42` or `-3`. `digits`: Digits only, with leading zeros kept, such as `00123`. `date`: A calendar date, returned as `YYYY-MM-DD`. `alphanumeric`: Unaccented letters (A to Z) and digits only. `alphanumeric_extended`: Unaccented letters (A to Z), digits, spaces, hyphens, underscores, periods, slashes and backslashes, starting with a letter or digit, such as `INV/2026-001`. |\n| `schema.fields[].max_length` | Integer, 1 - 5,000 | On a `text` or `textarea` field, the most characters the human can type. When omitted, and at most, 500 for `text` and 5,000 for `textarea`. |\n| `schema.fields[].content_types` | `string[]` | On a `file` field, the MIME types the human may upload, as `schema.content_types` is on a `file` request. |\n| `schema.fields[].categories` | `string[]`, max 10 items, ≤ 100 chars/item | On a `file` field, labels the human picks from, one for each file. The pick is returned as `category` on the file. |\n| `schema.fields[].max_files` | Integer, 1 - 10, default 1 | On a `file` field, the most files the human can upload. Your plan sets the highest value, as on a `file` request. |\n| `schema.fields[].max_file_size_bytes` | Integer, 1,024 - 52,428,800 | On a `file` field, the largest file the human can upload, in bytes. When omitted your plan's maximum applies. |\n\n**Returns `202`:** Accepted. The human is contacted after this response. The result is the new request: the request object, whose fields are listed under `cuehuman_get_request`, with these fields added or changed.\n\n**Fields added or changed:**\n| Field | Type | Description |\n|---|---|---|\n| `action_url` | String | The new request's action URL. |",
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The request ID (`req_` plus 21 characters), or your `external_task_id`.",
          "minLength": 1,
          "maxLength": 255
        },
        "webhook_name": {
          "type": [
            "string",
            "null"
          ],
          "description": "A webhook profile for the new request, or null for none.",
          "minLength": 1,
          "maxLength": 200
        },
        "callback_url": {
          "type": [
            "string",
            "null"
          ],
          "description": "An HTTPS address called once when the new request ends: answered, expired or canceled.",
          "maxLength": 2048,
          "format": "uri"
        },
        "expires_in_seconds": {
          "type": "integer",
          "description": "Seconds until the new request expires. When omitted it is 864000 (10 days).",
          "default": 864000,
          "minimum": 60,
          "maximum": 2592000
        },
        "external_task_id": {
          "type": "string",
          "description": "Your ID for the new request.",
          "minLength": 1,
          "maxLength": 255
        },
        "human": {
          "type": "object",
          "description": "The same human with new addresses: a name and at most one address per channel.",
          "properties": {
            "display_name": {
              "type": "string",
              "description": "The human's name, shown on the request form.",
              "maxLength": 200
            },
            "email": {
              "type": "string",
              "description": "The human's email address.",
              "minLength": 1,
              "maxLength": 255,
              "format": "email"
            },
            "sms": {
              "type": "string",
              "description": "The human's mobile number in E.164 form (`+15551234567`).",
              "maxLength": 16,
              "pattern": "^\\+[1-9]\\d{6,14}$"
            }
          },
          "additionalProperties": false
        },
        "verify_human": {
          "type": "boolean",
          "description": "Turns verification on for the new request; when omitted the parent's value is kept.",
          "default": false
        },
        "verify_facts": {
          "type": "array",
          "description": "Details the human must confirm after the code, as on create.",
          "minItems": 1,
          "maxItems": 3,
          "items": {
            "type": "object",
            "properties": {
              "kind": {
                "type": "string",
                "enum": [
                  "last_four",
                  "reference",
                  "postal_code",
                  "street_number",
                  "date_of_birth",
                  "date",
                  "last_name",
                  "amount"
                ],
                "description": "What the detail is."
              },
              "value": {
                "type": "string",
                "description": "The value the human must enter, in the form `kind` describes.",
                "minLength": 1,
                "maxLength": 64
              },
              "label": {
                "type": "string",
                "description": "What the detail refers to, shown to the human after the code is accepted, such as `policy number`.",
                "minLength": 1,
                "maxLength": 40
              }
            },
            "required": [
              "kind",
              "value"
            ],
            "additionalProperties": false
          }
        },
        "prompt": {
          "type": "string",
          "description": "A new prompt.",
          "minLength": 1,
          "maxLength": 10000
        },
        "allow_comment": {
          "type": "boolean",
          "description": "Whether the human can add a comment to the answer."
        },
        "schema": {
          "type": "object",
          "description": "New form settings, for the parent's `type`.",
          "anyOf": [
            {
              "title": "DecisionRequestSchema",
              "type": "object",
              "properties": {
                "options": {
                  "type": "array",
                  "description": "The labels of the choices the human picks from.",
                  "default": [
                    "Approve",
                    "Reject"
                  ],
                  "minItems": 1,
                  "maxItems": 10,
                  "items": {
                    "type": "string",
                    "maxLength": 100
                  }
                }
              },
              "additionalProperties": false
            },
            {
              "title": "FileRequestSchema",
              "type": "object",
              "properties": {
                "content_types": {
                  "type": "array",
                  "description": "The MIME types the human may upload, such as `application/pdf`.",
                  "items": {
                    "type": "string"
                  }
                },
                "categories": {
                  "type": "array",
                  "description": "Labels the human picks from, one for each file.",
                  "maxItems": 10,
                  "items": {
                    "type": "string",
                    "maxLength": 100
                  }
                },
                "max_files": {
                  "type": "integer",
                  "description": "The most files the human can upload; at least one is required. When omitted it is 1.",
                  "default": 1,
                  "minimum": 1,
                  "maximum": 10
                },
                "max_file_size_bytes": {
                  "type": "integer",
                  "description": "The largest file the human can upload, in bytes.",
                  "minimum": 1024,
                  "maximum": 52428800
                }
              },
              "additionalProperties": false
            },
            {
              "title": "FormRequestSchema",
              "type": "object",
              "properties": {
                "fields": {
                  "type": "array",
                  "description": "The fields the human fills in, shown in this order. The attributes of an entry are listed in this tool's description.",
                  "minItems": 1,
                  "maxItems": 20,
                  "items": {
                    "type": "object",
                    "properties": {}
                  }
                }
              },
              "required": [
                "fields"
              ],
              "additionalProperties": false
            }
          ]
        },
        "context": {
          "type": "object",
          "description": "A new `context`, replacing the parent's.",
          "maxProperties": 10,
          "additionalProperties": {
            "maxLength": 100
          }
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"organization_id":{"type":"string","minLength":25,"maxLength":25},"agent_id":{"type":["string","null"],"minLength":25,"maxLength":25},"request_id":{"type":"string","minLength":25,"maxLength":25},"is_test":{"type":"boolean"},"status":{"type":"string","enum":["pending","notified","human_viewed","human_submitted","completed","expired","canceled"]},"webhook_name":{"type":["string","null"],"maxLength":200},"callback_url":{"type":["string","null"],"maxLength":300},"external_task_id":{"type":["string","null"],"maxLength":255},"organization_human_id":{"type":["string","null"],"minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"human":{"type":"object","properties":{"display_name":{"type":"string","maxLength":200},"email":{"type":"string","minLength":1,"maxLength":255,"format":"email"},"sms":{"type":"string","maxLength":16,"pattern":"^\\+[1-9]\\d{6,14}$"}}},"deliveries":{"type":"array","maxItems":3,"items":{"type":"object","properties":{"channel":{"type":"string","enum":["email","sms"]},"status":{"type":"string","enum":["pending","delivered","failed"]},"error":{"type":["string","null"]},"occurred_at":{"type":"string","format":"date-time"},"templates":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"version":{"type":"integer","minimum":1}}}}}}},"verify_human":{"type":"boolean"},"verification":{"type":"object","properties":{"status":{"type":"string","enum":["pending","verified","locked"]},"method":{"type":["string","null"],"enum":["code",null]},"verified_contact":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255}}},"verified_at":{"type":["string","null"],"format":"date-time"},"verified_ip":{"type":["string","null"],"maxLength":45},"verified_user_agent":{"type":["string","null"],"maxLength":512},"facts":{"type":["array","null"],"items":{"type":"object","properties":{"kind":{"type":"string","enum":["last_four","reference","postal_code","street_number","date_of_birth","date","last_name","amount"]},"label":{"type":["string","null"]}}}},"locked_step":{"type":["string","null"],"enum":["code","facts",null]}}},"prompt":{"type":"string","minLength":1,"maxLength":10000},"allow_comment":{"type":"boolean","default":false},"comment":{"type":["string","null"],"maxLength":1000},"human_rating":{"type":["string","null"],"enum":["up","down",null]},"type":{"type":"string","enum":["decision","file","form"]},"schema":{"type":"object","anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"options":{"type":"array","default":["Approve","Reject"],"minItems":1,"maxItems":10,"items":{"type":"string","maxLength":100}}}},{"title":"When `type` is \"file\"","type":"object","properties":{"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}},{"title":"When `type` is \"form\"","type":"object","properties":{"fields":{"type":"array","minItems":1,"maxItems":20,"items":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":50,"pattern":"^[a-z][a-z0-9_]*$"},"type":{"type":"string","enum":["text","textarea","select","checkbox","file"]},"label":{"type":"string","minLength":1,"maxLength":100},"required":{"type":"boolean","default":false},"multiple":{"type":"boolean","default":false},"options":{"type":"array","minItems":1,"maxItems":51,"items":{"type":"string","maxLength":50}},"validation":{"type":"string","enum":["email","url","phone","number","integer","digits","date","alphanumeric","alphanumeric_extended"]},"max_length":{"type":"integer","minimum":1,"maximum":5000},"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}}}}}]},"attachments":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"kind":{"type":"string","enum":["file","link"]},"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":["string","null"],"maxLength":100},"description":{"type":["string","null"],"maxLength":255},"content_type":{"type":["string","null"]},"size_bytes":{"type":["integer","null"]},"url":{"type":"string","maxLength":2048,"format":"uri"},"download_url":{"type":["string","null"],"format":"uri"},"upload_status":{"type":"string","enum":["pending","success","failed"]},"sha512":{"type":["string","null"],"pattern":"^[0-9a-f]{128}$"}}}},"context":{"type":["object","null"],"maxProperties":10,"additionalProperties":{"maxLength":100}},"config":{"type":"object","default":{},"maxProperties":10,"additionalProperties":{"maxLength":100}},"result":{"type":["object","null"],"anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"choice":{"type":"string","maxLength":100}}},{"title":"When `type` is \"file\"","type":"object","properties":{"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}},{"title":"When `type` is \"form\"","type":"object","properties":{"values":{"type":"object"},"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}}]},"created_at":{"type":"string","format":"date-time"},"expires_at":{"type":"string","format":"date-time"},"submitted_at":{"type":["string","null"],"format":"date-time"},"submitted_ip":{"type":["string","null"],"maxLength":45},"submitted_user_agent":{"type":["string","null"],"maxLength":512},"completed_at":{"type":["string","null"],"format":"date-time"},"reissued_from":{"type":["string","null"],"minLength":25,"maxLength":25},"nudge_count":{"type":"integer","default":0,"minimum":0},"last_nudged_at":{"type":["string","null"],"format":"date-time"},"canceled_at":{"type":["string","null"],"format":"date-time"},"canceled_by":{"type":["string","null"]},"reason":{"type":["string","null"],"maxLength":1000},"purged_at":{"type":["string","null"],"format":"date-time"},"receipt_hash":{"type":["string","null"],"minLength":128,"maxLength":128,"pattern":"^[0-9a-f]{128}$"},"action_url":{"type":"string","format":"uri"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_nudge_request",
    operationId: "sendNudge",
    title: "Send a Nudge",
    description: "Sends the human a reminder for an active request, with the same action URL. A request can be nudged twice, each time no sooner than 24 hours after it was created or last nudged.\n\nThe reminder uses CueHuman's fixed wording (see `cuehuman_list_templates`) and goes to the same addresses, in the same order, as the first message. A third nudge returns `400 max_nudges_exceeded`, an early one `429 nudge_cooldown_active`, one whose next nudge would come after it expires `400 nudge_cooldown_outlasts_expiry`, and a request that is answered, expired or canceled `400 invalid_request_status`. A nudge is counted even when no address can be reached. It counts against the per-minute limit and not the monthly quota, and it does not change the status or the expiry. Only the agent that created the request can nudge it. Requires the `requests:nudge` permission.\n\n**Returns `200`:** The reminder was queued. The result is the request object, whose fields are listed under `cuehuman_get_request`, with these fields added or changed.\n\n**Fields added or changed:**\n| Field | Type | Description |\n|---|---|---|\n| `status` | String (`enum`), `pending` \\| `notified` \\| `human_viewed` | The request's status, which a nudge does not change. |\n| `action_url` | String | The request's action URL, the same one create returned. |",
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":true},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The request ID (`req_` plus 21 characters), or your `external_task_id`. A request can be read by its request ID as soon as create returns; by `external_task_id` and in lists a moment later.",
          "minLength": 1,
          "maxLength": 255
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"organization_id":{"type":"string","minLength":25,"maxLength":25},"agent_id":{"type":["string","null"],"minLength":25,"maxLength":25},"request_id":{"type":"string","minLength":25,"maxLength":25},"is_test":{"type":"boolean"},"status":{"type":"string","enum":["pending","notified","human_viewed"]},"webhook_name":{"type":["string","null"],"maxLength":200},"callback_url":{"type":["string","null"],"maxLength":300},"external_task_id":{"type":["string","null"],"maxLength":255},"organization_human_id":{"type":["string","null"],"minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"human":{"type":"object","properties":{"display_name":{"type":"string","maxLength":200},"email":{"type":"string","minLength":1,"maxLength":255,"format":"email"},"sms":{"type":"string","maxLength":16,"pattern":"^\\+[1-9]\\d{6,14}$"}}},"deliveries":{"type":"array","maxItems":3,"items":{"type":"object","properties":{"channel":{"type":"string","enum":["email","sms"]},"status":{"type":"string","enum":["pending","delivered","failed"]},"error":{"type":["string","null"]},"occurred_at":{"type":"string","format":"date-time"},"templates":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"version":{"type":"integer","minimum":1}}}}}}},"verify_human":{"type":"boolean"},"verification":{"type":"object","properties":{"status":{"type":"string","enum":["pending","verified","locked"]},"method":{"type":["string","null"],"enum":["code",null]},"verified_contact":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255}}},"verified_at":{"type":["string","null"],"format":"date-time"},"verified_ip":{"type":["string","null"],"maxLength":45},"verified_user_agent":{"type":["string","null"],"maxLength":512},"facts":{"type":["array","null"],"items":{"type":"object","properties":{"kind":{"type":"string","enum":["last_four","reference","postal_code","street_number","date_of_birth","date","last_name","amount"]},"label":{"type":["string","null"]}}}},"locked_step":{"type":["string","null"],"enum":["code","facts",null]}}},"prompt":{"type":"string","minLength":1,"maxLength":10000},"allow_comment":{"type":"boolean","default":false},"comment":{"type":["string","null"],"maxLength":1000},"human_rating":{"type":["string","null"],"enum":["up","down",null]},"type":{"type":"string","enum":["decision","file","form"]},"schema":{"type":"object","anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"options":{"type":"array","default":["Approve","Reject"],"minItems":1,"maxItems":10,"items":{"type":"string","maxLength":100}}}},{"title":"When `type` is \"file\"","type":"object","properties":{"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}},{"title":"When `type` is \"form\"","type":"object","properties":{"fields":{"type":"array","minItems":1,"maxItems":20,"items":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":50,"pattern":"^[a-z][a-z0-9_]*$"},"type":{"type":"string","enum":["text","textarea","select","checkbox","file"]},"label":{"type":"string","minLength":1,"maxLength":100},"required":{"type":"boolean","default":false},"multiple":{"type":"boolean","default":false},"options":{"type":"array","minItems":1,"maxItems":51,"items":{"type":"string","maxLength":50}},"validation":{"type":"string","enum":["email","url","phone","number","integer","digits","date","alphanumeric","alphanumeric_extended"]},"max_length":{"type":"integer","minimum":1,"maximum":5000},"content_types":{"type":"array","items":{"type":"string"}},"categories":{"type":"array","maxItems":10,"items":{"type":"string","maxLength":100}},"max_files":{"type":"integer","default":1,"minimum":1,"maximum":10},"max_file_size_bytes":{"type":"integer","minimum":1024,"maximum":52428800}}}}}}]},"attachments":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"kind":{"type":"string","enum":["file","link"]},"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":["string","null"],"maxLength":100},"description":{"type":["string","null"],"maxLength":255},"content_type":{"type":["string","null"]},"size_bytes":{"type":["integer","null"]},"url":{"type":"string","maxLength":2048,"format":"uri"},"download_url":{"type":["string","null"],"format":"uri"},"upload_status":{"type":"string","enum":["pending","success","failed"]},"sha512":{"type":["string","null"],"pattern":"^[0-9a-f]{128}$"}}}},"context":{"type":["object","null"],"maxProperties":10,"additionalProperties":{"maxLength":100}},"config":{"type":"object","default":{},"maxProperties":10,"additionalProperties":{"maxLength":100}},"result":{"type":["object","null"],"anyOf":[{"title":"When `type` is \"decision\"","type":"object","properties":{"choice":{"type":"string","maxLength":100}}},{"title":"When `type` is \"file\"","type":"object","properties":{"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}},{"title":"When `type` is \"form\"","type":"object","properties":{"values":{"type":"object"},"files":{"type":"array","maxItems":10,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"name":{"type":"string","maxLength":255},"category":{"type":["string","null"],"maxLength":100},"size_bytes":{"type":"integer","minimum":1,"maximum":52428800},"content_type":{"type":"string"},"download_url":{"type":["string","null"],"format":"uri"},"uploaded_at":{"type":"string","format":"date-time"}}}}}}]},"created_at":{"type":"string","format":"date-time"},"expires_at":{"type":"string","format":"date-time"},"submitted_at":{"type":["string","null"],"format":"date-time"},"submitted_ip":{"type":["string","null"],"maxLength":45},"submitted_user_agent":{"type":["string","null"],"maxLength":512},"completed_at":{"type":["string","null"],"format":"date-time"},"reissued_from":{"type":["string","null"],"minLength":25,"maxLength":25},"nudge_count":{"type":"integer","default":0,"minimum":0},"last_nudged_at":{"type":["string","null"],"format":"date-time"},"canceled_at":{"type":["string","null"],"format":"date-time"},"canceled_by":{"type":["string","null"]},"reason":{"type":["string","null"],"maxLength":1000},"purged_at":{"type":["string","null"],"format":"date-time"},"receipt_hash":{"type":["string","null"],"minLength":128,"maxLength":128,"pattern":"^[0-9a-f]{128}$"},"action_url":{"type":"string","format":"uri"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_cancel_request",
    operationId: "cancelRequest",
    title: "Cancel a Request",
    description: "Cancels a request: its action URL stops working and its content is deleted for good. A request the human has already answered cannot be canceled.\n\nDeleted at once: `human`, `context`, `result`, `comment`, `submitted_ip`, `submitted_user_agent` and the `verified_ip` and `verified_user_agent` of `verification` (null), `prompt` (reads `[REDACTED]`), `schema` (`{}`), `attachments` (`[]`) and `deliveries[].error`. The request's events in the Developer Portal lose the same content. The stored files, attached or uploaded, are deleted about 5 minutes later, and a download link read before the cancel can keep working until then. Kept and readable afterwards: the IDs, `status`, `type`, the timestamps, `deliveries`, the rest of `verification`, `canceled_by` and `reason`. Read anything you need before canceling. A canceled request cannot be restored or reissued.\n\nThe same content is deleted from every request when your organization's retention period ends (see `purged_at`); `receipt_hash`, the receipt at `cuehuman_get_receipt` and `human_rating` are kept then too.\n\nAn answered request (`human_submitted` or `completed`) returns `400 request_already_completed`. An expired request can be canceled to delete its content early; one whose content the retention period already deleted returns `400 request_purged`. Canceling a canceled request returns the first cancellation again. If the cancellation cannot be completed just now, the call returns `503 cancel_unavailable` and changes nothing: send it again after `Retry-After` seconds. Requires the `requests:cancel` permission, or `requests:cancel:all` for a request another agent created.\n\n**Returns `200`:** The request is canceled and its content deleted.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `request_id` | String, 25 chars | The request ID. |\n| `external_task_id` | String, ≤ 255 chars, nullable | Your `external_task_id` for the request, or null. |\n| `status` | String (`enum`), `canceled` | Always `canceled`. |\n| `canceled_at` | String (ISO 8601) | When the request was canceled. |\n| `canceled_by` | String, nullable | Who canceled the request; see `canceled_by` on the request. |\n| `reason` | String, ≤ 1,000 chars, nullable | The `reason` sent, or null. |",
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The request ID (`req_` plus 21 characters), or your `external_task_id`. A request can be read by its request ID as soon as create returns; by `external_task_id` and in lists a moment later.",
          "minLength": 1,
          "maxLength": 255
        },
        "reason": {
          "type": "string",
          "description": "Why you canceled. Stored and returned on the request; never shown to the human.",
          "maxLength": 1000
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"request_id":{"type":"string","minLength":25,"maxLength":25},"external_task_id":{"type":["string","null"],"maxLength":255},"status":{"type":"string","enum":["canceled"]},"canceled_at":{"type":"string","format":"date-time"},"canceled_by":{"type":["string","null"]},"reason":{"type":["string","null"],"maxLength":1000},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_list_humans",
    operationId: "listHumans",
    title: "List Humans",
    description: "Lists your organization's humans, newest first, with optional exact-match filters. A human must match every filter sent.\n\nRequires the `humans:read` permission.\n\n**Returns `200`:** A page of humans.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `humans` | `object[]`, max 100 items | The humans, newest first. Each entry is the human object, whose fields are listed under `cuehuman_get_human`. |\n| `pagination` | Object | Where this page sits in the list. The same fields as under `cuehuman_list_requests`. |",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "display_name": {
          "type": "string",
          "description": "Only humans with this name. Case is ignored.",
          "maxLength": 200
        },
        "external_human_id": {
          "type": "string",
          "description": "Only the human with this `external_human_id`. Letter case counts.",
          "maxLength": 255
        },
        "email": {
          "type": "string",
          "description": "Only the human who holds this email address. Case is ignored.",
          "maxLength": 255,
          "format": "email"
        },
        "sms": {
          "type": "string",
          "description": "Only the human who holds this mobile number, in E.164 form.",
          "maxLength": 16
        },
        "limit": {
          "type": "integer",
          "description": "Page size. A value outside 1 to 100 is refused before the call is made. When omitted it is 10.",
          "default": 10,
          "minimum": 1,
          "maximum": 100
        },
        "cursor": {
          "type": "string",
          "description": "The `pagination.next_cursor` of the previous page. A malformed value returns `400 invalid_cursor`.",
          "minLength": 25,
          "maxLength": 25
        }
      }
    },
    outputSchema: {"type":"object","properties":{"humans":{"type":"array","maxItems":100,"items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"display_name":{"type":["string","null"],"maxLength":200},"contacts":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255},"is_primary":{"type":"boolean"},"source":{"type":"string","enum":["agent_provided","portal","human_verified"]},"created_at":{"type":"string","format":"date-time"},"suppressions":{"type":"array","maxItems":4,"items":{"type":"object","properties":{"scope":{"type":"string","enum":["global","organization"]},"reason":{"type":"string","enum":["hard_bounce","complaint","opt_out","blocked"]},"initiated_by":{"type":"string","enum":["platform","organization","human"]},"created_at":{"type":"string","format":"date-time"}}}}}}},"metadata":{"type":"object","maxProperties":10,"additionalProperties":{"maxLength":100}},"is_test":{"type":"boolean"},"created_at":{"type":"string","format":"date-time"},"updated_at":{"type":"string","format":"date-time"}}}},"pagination":{"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":100},"cursor":{"type":["string","null"]},"next_cursor":{"type":["string","null"]},"has_more":{"type":"boolean"}}},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_create_human",
    operationId: "createHuman",
    title: "Create a Human",
    description: "Stores a human for your organization, with the addresses in `contacts`. This call is optional: a request that gives a new `external_human_id` or a new address creates a human too.\n\nCreate a human when you want to keep the addresses in CueHuman and name the human by ID in later requests. Requires the `humans:write` permission.\n\nGive at least one of `external_human_id`, `display_name` or one contact, or the call returns `400 missing_human_identity`.\n\n**Returns `201`:** The human was created. The result is the human object, whose fields are listed under `cuehuman_get_human`.",
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "external_human_id": {
          "type": "string",
          "description": "Your own ID for the human (a CRM key, an account number). It is trimmed and must be unique in your organization, or the call returns `409 human_already_exists`. A value shaped like a CueHuman ID returns `400 reserved_identifier_prefix`. Letter case counts.",
          "minLength": 1,
          "maxLength": 255
        },
        "display_name": {
          "type": "string",
          "description": "The human's name, shown on the request form.",
          "minLength": 1,
          "maxLength": 200
        },
        "contacts": {
          "type": "array",
          "description": "The human's addresses. An address belongs to one human in your organization: if another human holds any of them, the call returns `409 contact_held_by_another_human` and no human is created. When two contacts on one channel are marked primary, the last one is.",
          "items": {
            "type": "object",
            "properties": {
              "channel": {
                "type": "string",
                "enum": [
                  "email",
                  "sms"
                ],
                "description": "The channel the address is on. `email`: An email address. `sms`: A mobile number in E.164 form. Texts reach US numbers only."
              },
              "value": {
                "type": "string",
                "description": "The address: an email address, or a phone number in E.164 form (`+15551234567`). It is trimmed and lower-cased, so `Jane@Example.com` and `jane@example.com` are one address; a plus-addressed email (`jane+vendor@example.com`) is a different one. A value that does not fit its `channel` returns `400`.",
                "minLength": 1,
                "maxLength": 255
              },
              "is_primary": {
                "type": "boolean",
                "description": "Makes this the primary address of its channel, in place of the current one. When omitted, a new address is not primary and an address the human already has keeps its primary mark. `false` on an address the human already has removes the mark."
              }
            },
            "required": [
              "channel",
              "value"
            ],
            "additionalProperties": false
          }
        },
        "metadata": {
          "type": "object",
          "description": "Your own data about the human: up to 10 keys. A key can be 100 characters, and so can each value: a string as written, any other value as JSON. Send IDs as strings.",
          "maxProperties": 10,
          "additionalProperties": {
            "maxLength": 100
          }
        }
      }
    },
    outputSchema: {"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"display_name":{"type":["string","null"],"maxLength":200},"contacts":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255},"is_primary":{"type":"boolean"},"source":{"type":"string","enum":["agent_provided","portal","human_verified"]},"created_at":{"type":"string","format":"date-time"},"suppressions":{"type":"array","maxItems":4,"items":{"type":"object","properties":{"scope":{"type":"string","enum":["global","organization"]},"reason":{"type":"string","enum":["hard_bounce","complaint","opt_out","blocked"]},"initiated_by":{"type":"string","enum":["platform","organization","human"]},"created_at":{"type":"string","format":"date-time"}}}}}}},"metadata":{"type":"object","maxProperties":10,"additionalProperties":{"maxLength":100}},"is_test":{"type":"boolean"},"created_at":{"type":"string","format":"date-time"},"updated_at":{"type":"string","format":"date-time"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_get_human",
    operationId: "getHuman",
    title: "Retrieve a Human",
    description: "Returns one human with the addresses your organization holds for them and the suppressions on each address. Use it to see whether an address can be sent to before creating a request: an address with an entry in `suppressions` gets no message.\n\nRequires the `humans:read` permission.\n\n**Returns `200`:** The human. A human your organization can send requests to, with the addresses it holds for them. The human ID is yours alone: another organization that contacts the same person has its own.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `id` | String, 25 chars | The human ID (`hum_` plus 21 characters). |\n| `external_human_id` | String, ≤ 255 chars, nullable | Your own ID for the human, or null when you gave none. |\n| `display_name` | String, ≤ 200 chars, nullable | The human's name, shown on the request form, or null. |\n| `contacts` | `object[]` | The human's addresses, primary first. Empty when there are none. |\n| `contacts[].id` | String, 25 chars | The contact ID (`con_`). |\n| `contacts[].channel` | String (`enum`) | The channel the address is on. `email`: An email address. `sms`: A mobile number in E.164 form, for texts. |\n| `contacts[].value` | String, ≤ 255 chars | The address, trimmed and in lower case. |\n| `contacts[].is_primary` | Boolean | Whether this is the primary address of its channel. Primary addresses are tried first when a request names the human and gives no address. |\n| `contacts[].source` | String (`enum`) | How the address was first added to the human. `agent_provided`: Added through the API: by a create-human or add-contact call, or as an address on a request. `portal`: Added in the Developer Portal. `human_verified`: Reserved for future use. |\n| `contacts[].created_at` | String (ISO 8601) | When the address was added to the human. |\n| `contacts[].suppressions` | `object[]`, max 4 items | Every suppression that stops your organization's messages to this address: those that cover every organization first, then oldest first. A message can be sent to the address only while this is empty. |\n| `contacts[].suppressions[].scope` | String (`enum`) | How far the suppression reaches. `global`: Stops messages from every organization. `organization`: Stops messages from your organization only. |\n| `contacts[].suppressions[].reason` | String (`enum`) | Why messages are stopped. `hard_bounce`: A message to the address failed for good: the mailbox or number does not exist or cannot receive. Always covers every organization. `complaint`: The human reported a message from your organization as spam. Always covers your organization only. `opt_out`: The human asked not to be contacted, by unsubscribing from an email or replying STOP, or your organization or CueHuman recorded that they did. Covers your organization only, except a STOP sent to a number CueHuman shares between organizations, which covers every organization. One recorded by CueHuman can be either. `blocked`: Blocked by your organization, by CueHuman, or by the human's carrier or phone. Covers your organization only when your organization set it, and every organization when the carrier or phone blocked the number. A block set by CueHuman can be either. |\n| `contacts[].suppressions[].initiated_by` | String (`enum`) | Who created the suppression. Your organization can remove only its own. `platform`: Created by CueHuman: after a bounce, a spam complaint or a carrier block, or by a CueHuman administrator. `organization`: Created by your organization, which can remove it with `cuehuman_reverse_suppression`. `human`: Created by the human, by unsubscribing or replying STOP. |\n| `contacts[].suppressions[].created_at` | String (ISO 8601) | When the suppression was recorded. |\n| `metadata` | `Record<string, JSON value>`, max 10 keys, ≤ 100 chars key/val | Your own data about the human. Reads `{}` when unset. |\n| `is_test` | Boolean | True when the human was created with a `cue_test_` key. A test key and a live key each see only their own humans. |\n| `created_at` | String (ISO 8601) | When the human was created. |\n| `updated_at` | String (ISO 8601) | When the human was last updated. Adding or removing a contact does not change it. |",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The human ID (`hum_` plus 21 characters), or your `external_human_id`. A value of that shape is always read as a human ID.",
          "minLength": 1,
          "maxLength": 255
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"display_name":{"type":["string","null"],"maxLength":200},"contacts":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255},"is_primary":{"type":"boolean"},"source":{"type":"string","enum":["agent_provided","portal","human_verified"]},"created_at":{"type":"string","format":"date-time"},"suppressions":{"type":"array","maxItems":4,"items":{"type":"object","properties":{"scope":{"type":"string","enum":["global","organization"]},"reason":{"type":"string","enum":["hard_bounce","complaint","opt_out","blocked"]},"initiated_by":{"type":"string","enum":["platform","organization","human"]},"created_at":{"type":"string","format":"date-time"}}}}}}},"metadata":{"type":"object","maxProperties":10,"additionalProperties":{"maxLength":100}},"is_test":{"type":"boolean"},"created_at":{"type":"string","format":"date-time"},"updated_at":{"type":"string","format":"date-time"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_update_human",
    operationId: "updateHuman",
    title: "Update a Human",
    description: "Changes a human's `display_name`, `external_human_id` or `metadata`. A property left out is unchanged, and `display_name` and `external_human_id` cannot be cleared: `null` or an empty string returns `400`.\n\nAddresses are changed with the contact calls. Requires the `humans:write` permission.\n\n**Returns `200`:** The human after the update. The result is the human object, whose fields are listed under `cuehuman_get_human`.",
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The human ID (`hum_` plus 21 characters), or your `external_human_id`. A value of that shape is always read as a human ID.",
          "minLength": 1,
          "maxLength": 255
        },
        "external_human_id": {
          "type": "string",
          "description": "A new ID of your own for the human. It must be unique in your organization, or the call returns `409 human_already_exists`. A value shaped like a CueHuman ID returns `400 reserved_identifier_prefix`. Letter case counts.",
          "minLength": 1,
          "maxLength": 255
        },
        "display_name": {
          "type": "string",
          "description": "A new name.",
          "minLength": 1,
          "maxLength": 200
        },
        "metadata": {
          "type": "object",
          "description": "New data, which replaces the stored object whole. A key can be 100 characters, and so can each value: a string as written, any other value as JSON. Send IDs as strings.",
          "maxProperties": 10,
          "additionalProperties": {
            "maxLength": 100
          }
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"external_human_id":{"type":["string","null"],"maxLength":255},"display_name":{"type":["string","null"],"maxLength":200},"contacts":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255},"is_primary":{"type":"boolean"},"source":{"type":"string","enum":["agent_provided","portal","human_verified"]},"created_at":{"type":"string","format":"date-time"},"suppressions":{"type":"array","maxItems":4,"items":{"type":"object","properties":{"scope":{"type":"string","enum":["global","organization"]},"reason":{"type":"string","enum":["hard_bounce","complaint","opt_out","blocked"]},"initiated_by":{"type":"string","enum":["platform","organization","human"]},"created_at":{"type":"string","format":"date-time"}}}}}}},"metadata":{"type":"object","maxProperties":10,"additionalProperties":{"maxLength":100}},"is_test":{"type":"boolean"},"created_at":{"type":"string","format":"date-time"},"updated_at":{"type":"string","format":"date-time"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_delete_human",
    operationId: "deleteHuman",
    title: "Delete a Human",
    description: "Deletes a human and the list of addresses held for them. Past requests and suppressions are kept: this call does not delete a person's details from requests already made, and it does not stop later messages to their addresses.\n\nPast requests keep the `human` they were sent with, and their `organization_human_id` becomes null. To delete those details, cancel the requests; an answered request cannot be canceled and keeps them until your organization's retention period ends. To stop messages to an address, suppress it before you delete the human (`cuehuman_suppress_contact`). A later request to the same address creates a new human and is sent. The human's `external_human_id` can be used again at once. Requires the `humans:write` permission.\n\n**Returns `200`:** The human was deleted. The result is `{\"success\":true,\"message\":\"Human deleted successfully\"}`.",
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The human ID (`hum_` plus 21 characters), or your `external_human_id`. A value of that shape is always read as a human ID.",
          "minLength": 1,
          "maxLength": 255
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"success":{"type":"boolean"},"message":{"type":"string"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_add_contact",
    operationId: "addHumanContact",
    title: "Add a Contact",
    description: "Adds an address to a human. An address belongs to one human in your organization: an address another human holds returns `409 contact_held_by_another_human` and is not moved.\n\nAn address this human already has returns `200` and the existing contact, with `is_primary` changed when you sent it; a new one returns `201`. Nothing is stored when the call is refused. Requires the `humans:write` permission.\n\n**Returns `201`:** The address was added to the human. Its fields are those of `contacts[]` in the human object, whose fields are listed under `cuehuman_get_human`.",
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The human ID (`hum_` plus 21 characters), or your `external_human_id`. A value of that shape is always read as a human ID.",
          "minLength": 1,
          "maxLength": 255
        },
        "channel": {
          "type": "string",
          "enum": [
            "email",
            "sms"
          ],
          "description": "The channel the address is on. `email`: An email address. `sms`: A mobile number in E.164 form. Texts reach US numbers only."
        },
        "value": {
          "type": "string",
          "description": "The address: an email address, or a phone number in E.164 form (`+15551234567`). It is trimmed and lower-cased, so `Jane@Example.com` and `jane@example.com` are one address; a plus-addressed email (`jane+vendor@example.com`) is a different one. A value that does not fit its `channel` returns `400`.",
          "minLength": 1,
          "maxLength": 255
        },
        "is_primary": {
          "type": "boolean",
          "description": "Makes this the primary address of its channel, in place of the current one. When omitted, a new address is not primary and an address the human already has keeps its primary mark. `false` on an address the human already has removes the mark."
        }
      },
      "required": [
        "id",
        "channel",
        "value"
      ]
    },
    outputSchema: {"type":"object","properties":{"id":{"type":"string","minLength":25,"maxLength":25},"channel":{"type":"string","enum":["email","sms"]},"value":{"type":"string","maxLength":255},"is_primary":{"type":"boolean"},"source":{"type":"string","enum":["agent_provided","portal","human_verified"]},"created_at":{"type":"string","format":"date-time"},"suppressions":{"type":"array","maxItems":4,"items":{"type":"object","properties":{"scope":{"type":"string","enum":["global","organization"]},"reason":{"type":"string","enum":["hard_bounce","complaint","opt_out","blocked"]},"initiated_by":{"type":"string","enum":["platform","organization","human"]},"created_at":{"type":"string","format":"date-time"}}}},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_remove_contact",
    operationId: "removeHumanContact",
    title: "Remove a Contact",
    description: "Removes an address from a human. Suppressions on the address are kept, so adding it again does not make it reachable.\n\nWhen the address was the primary one, no other address becomes primary. A contact this human does not have returns `404 contact_not_found`. Requires the `humans:write` permission.\n\n**Returns `200`:** The contact was removed. The result is `{\"success\":true,\"message\":\"Contact removed successfully\"}`.",
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The human ID (`hum_` plus 21 characters), or your `external_human_id`. A value of that shape is always read as a human ID.",
          "minLength": 1,
          "maxLength": 255
        },
        "contact_id": {
          "type": "string",
          "description": "The contact ID (`con_`), from the human's `contacts`.",
          "minLength": 25,
          "maxLength": 25
        }
      },
      "required": [
        "id",
        "contact_id"
      ]
    },
    outputSchema: {"type":"object","properties":{"success":{"type":"boolean"},"message":{"type":"string"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_suppress_contact",
    operationId: "createHumanSuppression",
    title: "Suppress a Contact",
    description: "Stops your organization's messages to one of a human's addresses. Other organizations and the human's other addresses are not affected.\n\nWhen every address a request would use is suppressed, by your organization or otherwise, create returns `403 human_suppressed`. Suppressing an address your organization already suppressed returns `200` with the stored suppression, keeps its first `reason`, and stores nothing new. Requires the `humans:write` permission.\n\n**Returns `201`:** The address is suppressed.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `contact_id` | String, 25 chars | The suppressed contact (`con_`). |\n| `scope` | String (`enum`), `organization` | Always `organization`. |\n| `reason` | String (`enum`), `opt_out` \\| `blocked` | The `reason` sent. |\n| `initiated_by` | String (`enum`), `organization` | Always `organization`. |",
    annotations: {"readOnlyHint":false,"destructiveHint":true,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The human ID (`hum_` plus 21 characters), or your `external_human_id`. A value of that shape is always read as a human ID.",
          "minLength": 1,
          "maxLength": 255
        },
        "contact_id": {
          "type": "string",
          "description": "The contact to suppress (`con_`), one of this human's `contacts`. Any other returns `404 contact_not_found`.",
          "minLength": 25,
          "maxLength": 25
        },
        "reason": {
          "type": "string",
          "enum": [
            "opt_out",
            "blocked"
          ],
          "description": "Why you are suppressing the address, for your own records. Both values stop messages the same way. `opt_out`: The human asked you to stop. `blocked`: Your organization chose to stop. When omitted it is `opt_out`.",
          "default": "opt_out"
        }
      },
      "required": [
        "id",
        "contact_id"
      ]
    },
    outputSchema: {"type":"object","properties":{"contact_id":{"type":"string","minLength":25,"maxLength":25},"scope":{"type":"string","enum":["organization"]},"reason":{"type":"string","enum":["opt_out","blocked"]},"initiated_by":{"type":"string","enum":["organization"]},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_reverse_suppression",
    operationId: "deleteHumanSuppression",
    title: "Reverse a Suppression",
    description: "Removes the suppression your organization put on an address, so that your messages to it can resume. Only a suppression your organization created can be removed, and the address stays suppressed while any other entry remains in its `suppressions`.\n\nA suppression created by CueHuman or by the human returns `403 suppression_not_reversible`, whether it covers your organization only or every organization. An address with no suppression returns `404 suppression_not_found`. Requires the `humans:write` permission.\n\n**Returns `200`:** Your organization's suppression was removed. The result is `{\"success\":true,\"message\":\"Suppression reversed successfully\"}`.",
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The human ID (`hum_` plus 21 characters), or your `external_human_id`. A value of that shape is always read as a human ID.",
          "minLength": 1,
          "maxLength": 255
        },
        "contact_id": {
          "type": "string",
          "description": "The contact ID (`con_`), from the human's `contacts`.",
          "minLength": 25,
          "maxLength": 25
        }
      },
      "required": [
        "id",
        "contact_id"
      ]
    },
    outputSchema: {"type":"object","properties":{"success":{"type":"boolean"},"message":{"type":"string"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_list_webhooks",
    operationId: "listWebhooks",
    title: "List Webhooks",
    description: "Lists your organization's webhook profiles, newest first, with the events each one receives. Inactive profiles are included unless you filter with `is_active`.\n\nProfiles are created and changed in the Developer Portal, under Webhooks; the API only reads them. Name a profile in `webhook_name` when you create a request. Requires the `webhooks:read` permission.\n\n**Returns `200`:** A page of webhook profiles.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `webhooks` | `object[]`, max 100 items | The webhook profiles, newest first. Each entry is a webhook profile, whose fields are listed under `cuehuman_get_webhook`. |\n| `pagination` | Object | Where this page sits in the list. The same fields as under `cuehuman_list_requests`. |\n\nThese tools read webhook profiles; they do not receive events. To receive an event and verify its signature, call `cuehuman_get_reference` with topic `webhooks`.",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "description": "Only the profile with this name. Case is ignored.",
          "maxLength": 200
        },
        "is_active": {
          "type": "boolean",
          "description": "Only active profiles (`true`) or only inactive ones (`false`). Any other value returns `400 invalid_is_active`."
        },
        "limit": {
          "type": "integer",
          "description": "Page size. A value outside 1 to 100 is refused before the call is made. When omitted it is 10.",
          "default": 10,
          "minimum": 1,
          "maximum": 100
        },
        "cursor": {
          "type": "string",
          "description": "The `pagination.next_cursor` of the previous page, which is a profile name.",
          "maxLength": 200
        }
      }
    },
    outputSchema: {"type":"object","properties":{"webhooks":{"type":"array","maxItems":100,"items":{"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":200},"webhook_url":{"type":"string","maxLength":2048,"format":"uri"},"events":{"type":"array","maxItems":7,"items":{"type":"string","enum":["request.human_submitted","request.human_viewed","request.notification_dispatched","request.notification_delivered","request.notification_failed","request.canceled","request.expired"]}},"is_active":{"type":"boolean"},"signing_enabled":{"type":"boolean"},"created_at":{"type":"string","format":"date-time"}}}},"pagination":{"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":100},"cursor":{"type":["string","null"]},"next_cursor":{"type":["string","null"]},"has_more":{"type":"boolean"}}},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_get_webhook",
    operationId: "getWebhook",
    title: "Retrieve a Webhook",
    description: "Returns one webhook profile by name, active or not. Case is ignored in the name.\n\nAn unknown name returns `404 webhook_not_found`. Requires the `webhooks:read` permission.\n\n**Returns `200`:** The webhook profile. A webhook profile: an HTTPS endpoint of yours and the events CueHuman sends to it. The signing secret and custom headers are never returned.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `name` | String, 1 - 200 chars | The profile's name, unique in your organization. It is the value of `webhook_name` on a request. |\n| `webhook_url` | String, ≤ 2,048 chars | The HTTPS URL that receives the events. It must resolve to a public address, and redirects are not followed. |\n| `events` | `string[]`, max 7 items | The events this profile receives. An event not listed is not sent to it. |\n| `is_active` | Boolean | Whether the profile is active. An inactive profile receives nothing. |\n| `signing_enabled` | Boolean | Whether events sent to this profile carry the `X-CueHuman-Signature` header. When true, discard an event that arrives without a valid signature. When false, events are unsigned and cannot be told from a forgery. |\n| `created_at` | String (ISO 8601) | When the profile was created. |\n\nThese tools read webhook profiles; they do not receive events. To receive an event and verify its signature, call `cuehuman_get_reference` with topic `webhooks`.",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "description": "The webhook profile's name. Case is ignored.",
          "minLength": 1,
          "maxLength": 200
        }
      },
      "required": [
        "name"
      ]
    },
    outputSchema: {"type":"object","properties":{"name":{"type":"string","minLength":1,"maxLength":200},"webhook_url":{"type":"string","maxLength":2048,"format":"uri"},"events":{"type":"array","maxItems":7,"items":{"type":"string","enum":["request.human_submitted","request.human_viewed","request.notification_dispatched","request.notification_delivered","request.notification_failed","request.canceled","request.expired"]}},"is_active":{"type":"boolean"},"signing_enabled":{"type":"boolean"},"created_at":{"type":"string","format":"date-time"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_get_organization",
    operationId: "getOrganization",
    title: "Retrieve the Organization",
    description: "Returns your organization and the agent your key belongs to: the plan, which channels can send now, usage against the monthly quota, spend against the spend cap, and the agent's ratings. Use it as a who-am-I check: it shows which organization and agent a key belongs to, and what that agent is allowed to do.\n\nNeeds no permission and counts against no limit.\n\n**Returns `200`:** The organization.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `organization` | Object | The organization your key belongs to. |\n| `organization.id` | String | The organization ID (`org_` plus 21 characters), the `organization_id` on every webhook. |\n| `organization.name` | String | The organization's name, as humans see it. |\n| `organization.support_url` | String, nullable | The support link shown to humans on the request form, or null when not set. |\n| `organization.info_url` | String, nullable | The information link shown to humans on the request form, or null when not set. |\n| `organization.support_email` | String, ≤ 100 chars, nullable | The address a human is given when they reply HELP to a text from your organization, or null when not set. |\n| `agent` | Object | The agent your key belongs to. |\n| `agent.id` | String | The agent ID (`agt_` plus 21 characters), the `agent_id` on requests you create. |\n| `agent.name` | String | The agent's name, set in the Developer Portal. |\n| `agent.key_mode` | String (`enum`), `live` \\| `test` | The mode of the key that made this call: `live` for a `cue_live_` key, `test` for a `cue_test_` key. |\n| `agent.permissions` | `string[]` | The agent's permissions, such as `requests:create`. A call that needs one not listed returns `403 missing_permission`. |\n| `agent.blocked_request_types` | `string[]` | Request `type` values this agent cannot create: a create with one returns `403 request_type_blocked`. Empty when none. |\n| `agent.require_verify_human` | Boolean | When true, every request this agent creates has `verify_human` on, and sending `verify_human: false` returns `400 verification_required_by_agent`. |\n| `agent.allow_callback_url` | Boolean | Whether this agent may send `callback_url` on create and reissue. When false, a call that carries it returns `403 callback_url_not_allowed`. |\n| `agent.ratings` | Object | How humans rated this agent's requests, clear or unclear, over all time. Test requests are not counted, and a rating cannot be changed. |\n| `agent.ratings.up` | Integer | Requests rated clear. |\n| `agent.ratings.down` | Integer | Requests rated unclear. |\n| `agent.ratings.total` | Integer | `up` plus `down`. Rating is optional, so this is below the number of answered requests. |\n| `agent.ratings.positive_percent` | Number | `up` as a percentage of `total`, to one decimal place, or null when nothing is rated. |\n| `plan` | Object | The plan and the billing period the `usage` and `spend` figures cover. |\n| `plan.id` | String (`enum`), `essential` \\| `pro` \\| `enterprise` | The plan, which sets the monthly quota, the limits and the channels your organization can use. |\n| `plan.status` | String | Always `active`. |\n| `plan.billing_status` | String (`enum`) | Whether billing needs attention: an overdue invoice, or no card on file. `ok`: Nothing is overdue, and a card is on file where the plan needs one. `card_missing`: No card is on file, so the pause described under `payment_failed` applies until one is added in the Developer Portal. Nothing is owed, and the plan does not change. `payment_failed`: An invoice is overdue. SMS is paused, and once the monthly quota is used creates and reissues return `402 payment_required`. Email and every other call keep working. After 14 days unpaid the organization moves to the Essential plan. `downgraded_for_nonpayment`: The organization was moved to the Essential plan after 14 days unpaid. |\n| `plan.period` | Object | The UTC calendar month the `usage` and `spend` figures cover. |\n| `plan.period.start` | String (ISO 8601) | The first of the month, UTC. |\n| `plan.period.end` | String (ISO 8601) | The start of the next month, when the quota and spend reset. |\n| `channels` | Object | Whether each channel can send for your organization now. This is a snapshot: each message is checked again when it is sent, and an address refused then fails and the human's next address is tried. |\n| `channels.email`, `channels.sms` | Object | Whether one channel can send for your organization now. Each has the fields shown as `channels.<channel>`. |\n| `channels.<channel>.status` | String (`enum`) | Whether messages on the channel are sent. `available`: Messages are sent. `throttled`: Messages are sent at a quarter of the usual limits, because `health` is `warning`. `suspended`: Nothing is sent, because `health` is `suspended`. `not_on_plan`: Your plan does not include the channel. `registration_required`: SMS needs your organization's own carrier registration, started on the Organization page of the Developer Portal. `payment_required`: Paused until billing is resolved: an overdue invoice is paid, or a card is added. `spend_cap_reached`: Paused until the period resets or the spend cap is raised. `not_available`: CueHuman cannot send on the channel yet, or your key is a `cue_test_` key, which sends email only. |\n| `channels.<channel>.reason` | String | Why the channel is not `available`, and absent when it is: `channel_not_implemented`, `test_key_email_only`, `plan_feature_not_included`, `payment_required`, `spend_cap_exceeded`, `email_outreach_suspended`, `sms_outreach_suspended`, `sms_registration_required`, `email_outreach_warning` or `sms_outreach_warning`. |\n| `channels.<channel>.health` | String (`enum`) | Your organization's delivery record on the channel over the last 24 hours, from bounces, spam complaints and opt-outs. It is checked again every 15 minutes and recovers by itself, except a repeat suspension, which a CueHuman administrator must lift. Absent when `status` is `not_available`. `healthy`: Normal. `warning`: Too many failures: both sending limits drop to a quarter. `suspended`: Nothing is sent on the channel. |\n| `channels.<channel>.countries` | `string[]` | The countries (ISO 3166-1 alpha-2) the channel sends to. On `sms` only. A number in another country fails when sent. |\n| `channels.<channel>.sends_last_24h` | Integer | Messages sent on the channel in the last 24 hours, the count `limits.per_24h` is checked against. Each message accepted for sending counts, nudges and reissues included. Verification codes do not. |\n| `channels.<channel>.limits` | Object | The sending limits on the channel, already lowered when `health` is `warning`. A message stopped by a limit fails with the delivery error `Sending rate limit reached` or `Daily sending limit reached`, and the human's next address is tried. |\n| `channels.<channel>.limits.per_minute` | Integer | Messages per minute. A message over it waits, for up to 30 minutes, then fails. |\n| `channels.<channel>.limits.per_24h` | Integer | Messages per 24 hours. A message over it fails at once. |\n| `usage` | Object | Request usage this period and the limits on your calls. |\n| `usage.requests` | Object | Creates and reissues accepted this period, against the monthly quota. With a `cue_test_` key these are the test figures. |\n| `usage.requests.used` | Integer | Requests accepted this period. |\n| `usage.requests.quota` | Integer | The plan's monthly quota. |\n| `usage.requests.remaining` | Integer | `quota` minus `used`, never below zero. |\n| `usage.requests.percent_used` | Number | `used` as a percentage of `quota`, to one decimal place. |\n| `usage.throttled_requests` | Integer | Creates and reissues refused this period by a per-minute limit, the quota, the spend cap, an overdue payment or a missing card. Live and test keys are counted together. |\n| `usage.rate_limit` | Object | The limits on your calls. These are the limits, not what is left this minute: that is `meta.rate_limit.remaining`. |\n| `usage.rate_limit.agent_rpm` | Integer | Calls per minute for this agent. |\n| `usage.rate_limit.organization_rpm` | Integer | Calls per minute for all your organization's agents together. |\n| `usage.rate_limit.per_human_24h` | Integer | Creates and reissues your organization can make for one human in 24 hours. |\n| `spend` | Object | Metered spend this period against the spend cap. A `cue_test_` key reads the same figures as a `cue_live_` key. |\n| `spend.month_to_date_usd` | Number | Metered spend this period, in US dollars. |\n| `spend.cap_usd` | Number | The spend cap in US dollars, or null on a plan with no metered usage. |\n| `spend.cap_reached` | Boolean | True when spend has reached the cap. Texts then stop, and creates and reissues with a `cue_live_` key return `429 spend_cap_exceeded`, until the period resets or the cap is raised. Email keeps sending. |\n| `as_of` | String (ISO 8601) | When the response was built. The figures change, so read again and do not store them. |",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {}
    },
    outputSchema: {"type":"object","properties":{"organization":{"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"support_url":{"type":["string","null"],"format":"uri"},"info_url":{"type":["string","null"],"format":"uri"},"support_email":{"type":["string","null"],"maxLength":100,"format":"email"}}},"agent":{"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"key_mode":{"type":"string","enum":["live","test"]},"permissions":{"type":"array","items":{"type":"string"}},"blocked_request_types":{"type":"array","items":{"type":"string"}},"require_verify_human":{"type":"boolean"},"allow_callback_url":{"type":"boolean"},"ratings":{"type":"object","properties":{"up":{"type":"integer"},"down":{"type":"integer"},"total":{"type":"integer"},"positive_percent":{"type":["number","null"]}}}}},"plan":{"type":"object","properties":{"id":{"type":"string","enum":["essential","pro","enterprise"]},"status":{"type":"string"},"billing_status":{"type":"string","enum":["ok","card_missing","payment_failed","downgraded_for_nonpayment"]},"period":{"type":"object","properties":{"start":{"type":"string","format":"date-time"},"end":{"type":"string","format":"date-time"}}}}},"channels":{"type":"object","properties":{"email":{"type":"object","properties":{"status":{"type":"string","enum":["available","throttled","suspended","not_on_plan","registration_required","payment_required","spend_cap_reached","not_available"]},"reason":{"type":"string"},"health":{"type":"string","enum":["healthy","warning","suspended"]},"countries":{"type":"array","items":{"type":"string"}},"sends_last_24h":{"type":"integer"},"limits":{"type":"object","properties":{"per_minute":{"type":"integer"},"per_24h":{"type":"integer"}}}}},"sms":{"type":"object","properties":{"status":{"type":"string","enum":["available","throttled","suspended","not_on_plan","registration_required","payment_required","spend_cap_reached","not_available"]},"reason":{"type":"string"},"health":{"type":"string","enum":["healthy","warning","suspended"]},"countries":{"type":"array","items":{"type":"string"}},"sends_last_24h":{"type":"integer"},"limits":{"type":"object","properties":{"per_minute":{"type":"integer"},"per_24h":{"type":"integer"}}}}}}},"usage":{"type":"object","properties":{"requests":{"type":"object","properties":{"used":{"type":"integer"},"quota":{"type":"integer"},"remaining":{"type":"integer"},"percent_used":{"type":"number"}}},"throttled_requests":{"type":"integer"},"rate_limit":{"type":"object","properties":{"agent_rpm":{"type":"integer"},"organization_rpm":{"type":"integer"},"per_human_24h":{"type":"integer"}}}}},"spend":{"type":"object","properties":{"month_to_date_usd":{"type":"number"},"cap_usd":{"type":["number","null"]},"cap_reached":{"type":"boolean"}}},"as_of":{"type":"string","format":"date-time"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_list_templates",
    operationId: "listTemplates",
    title: "List Templates",
    description: "Lists the templates CueHuman uses to write to your humans: the request, nudge and reissue messages on each channel, the opt-out notice on a first text, and the replies to STOP, START and HELP. Each has versions: the wording of a version never changes, and a change is a new version.\n\nVerification-code messages and emails to your own members are not listed. The list is not paginated. Needs no permission and counts against no limit.\n\n**Returns `200`:** Every template with its current version. Each entry has the fields of a template, listed under `cuehuman_get_template`, without `versions` and `sample`.",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {}
    },
    outputSchema: {"type":"object","properties":{"templates":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"channel":{"type":"string","enum":["email","sms"]},"purpose":{"type":"string","enum":["request","nudge","reissue","opt_out_notice","keyword_reply"]},"request_type":{"type":["string","null"],"enum":["decision","file","form",null]},"description":{"type":"string"},"placeholders":{"type":"object"},"current_version":{"type":"integer","minimum":1},"released":{"type":"string","format":"date"},"summary":{"type":"string"}}}},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_get_template",
    operationId: "getTemplate",
    title: "Retrieve a Template",
    description: "Returns one template with every version, oldest first, and a sample of the current version filled with example values. Use it to see a message as the human receives it.\n\nNeeds no permission and counts against no limit.\n\n**Returns `200`:** The template.\n\n**Fields:**\n| Field | Type | Description |\n|---|---|---|\n| `id` | String | The template ID: `<channel>.<purpose>.<request_type>` for a request message, `sms.opt_out_notice`, or `sms.reply.<keyword>`. |\n| `channel` | String (`enum`), `email` \\| `sms` | The channel the template is sent on. |\n| `purpose` | String (`enum`) | When the template is sent. `request`: The first message for a request. `nudge`: The message a nudge sends. `reissue`: The first message for a reissued request. `opt_out_notice`: Added to the first text your organization sends to a number. `keyword_reply`: The reply to STOP, START or HELP. |\n| `request_type` | String (`enum`), `decision` \\| `file` \\| `form`, nullable | The request type the wording is for, or null when the template does not depend on it. |\n| `description` | String | When the template is sent and, for texts, how values are shortened or replaced. |\n| `placeholders` | Object | Each `{placeholder}` in the wording and what fills it. |\n| `current_version` | Integer, min 1 | The version sent today. |\n| `released` | String | The date the current version was released. |\n| `summary` | String | What changed in the current version. |\n| `versions` | `object[]` | Every version, oldest first, the current one last. |\n| `versions[].version` | Integer, min 1 | The version number, counted from 1. |\n| `versions[].released` | String | The date the version was released. |\n| `versions[].summary` | String | What changed in the version. |\n| `versions[].content` | Object | The wording, with `{placeholders}`. An email has `subject`, `heading`, `title`, `subtitle`, `badge`, `body`, `button_text` and `action_line`; every other template has `body`. The email's layout is not part of the template. |\n| `sample` | Object | The current version filled with example values. |\n| `sample.subject` | String | The subject. Email only. |\n| `sample.text` | String | The message. For email, the plain-text part. |\n| `sample.html` | String | The HTML part. Email only. |",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The template ID, from `cuehuman_list_templates` or from `deliveries[].templates` on a request.",
          "pattern": "^[a-z]+(\\.[a-z_]+)+$"
        }
      },
      "required": [
        "id"
      ]
    },
    outputSchema: {"type":"object","properties":{"id":{"type":"string"},"channel":{"type":"string","enum":["email","sms"]},"purpose":{"type":"string","enum":["request","nudge","reissue","opt_out_notice","keyword_reply"]},"request_type":{"type":["string","null"],"enum":["decision","file","form",null]},"description":{"type":"string"},"placeholders":{"type":"object"},"current_version":{"type":"integer","minimum":1},"released":{"type":"string","format":"date"},"summary":{"type":"string"},"versions":{"type":"array","minItems":1,"items":{"type":"object","properties":{"version":{"type":"integer","minimum":1},"released":{"type":"string","format":"date"},"summary":{"type":"string"},"content":{"type":"object"}}}},"sample":{"type":"object","properties":{"subject":{"type":"string"},"text":{"type":"string"},"html":{"type":"string"}}},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_upload_attachment",
    operationId: "presignUpload",
    title: "Upload Attachments",
    description: "Uploads local files and returns an attachment ID (`att_`) for each. Pass the IDs as `attachments[].id` when you create a request. A file is read only from inside a folder the MCP client shares or inside `CUEHUMAN_UPLOAD_ROOT`. A path outside those folders is refused with a message that lists them. Dotfiles and files that look like credentials are never uploaded.\n\nAn `id` can be attached to one request: a second request that names it returns `409 attachment_already_used`. A file never attached is deleted after about a day. The tool counts against the per-minute limits only. Requires the `requests:create` permission.\n\n**Returns:**\n| Field | Type | Description |\n|---|---|---|\n| `uploaded` | `object[]` | One entry per file, in the order supplied. |\n| `uploaded[].id` | String | Attachment ID (att_...) to pass as attachments[].id. |\n| `uploaded[].name` | String | File name as stored. |\n| `uploaded[].content_type` | String | MIME type derived from the extension or supplied. |\n| `uploaded[].size_bytes` | Integer | Bytes uploaded, measured from the file. |\n| `next_step` | String | How to pass the attachment IDs when creating a request. |",
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "file_paths": {
          "type": "array",
          "description": "Absolute paths of the files to upload.",
          "minItems": 1,
          "maxItems": 10,
          "items": {
            "type": "string"
          }
        },
        "content_type": {
          "type": "string",
          "description": "MIME type to use for every file. Send it when a file's extension does not give a supported file type."
        }
      },
      "required": [
        "file_paths"
      ]
    },
    outputSchema: {"type":"object","properties":{"uploaded":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"content_type":{"type":"string"},"size_bytes":{"type":"integer"}}}},"next_step":{"type":"string"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_download_files",
    operationId: "getRequest",
    title: "Download Files",
    description: "Saves the files of a request into a folder on the machine this server runs on: the files the human uploaded as the answer, or the files you attached.\n\nThe tool reads the request the way `cuehuman_get_request` does, so a request the human has answered becomes `completed`.\n\nThe folder must exist and be inside a folder the MCP client shares or inside `CUEHUMAN_UPLOAD_ROOT`, after symbolic links are resolved. A folder outside those, and a hidden folder (a name that starts with a dot) below them, is refused with `download_path_refused` and a message that lists the allowed folders; nothing is read or saved.\n\nA file is saved under its own name, reduced to the last path segment. A name with no file extension gets the one for the file's type (`attachment` becomes `attachment.pdf`), and a second file with the same name gets a number (`attachment-2.pdf`). A name that starts with a dot is not saved, and a file that already exists is not overwritten. A link attachment and a file whose upload failed have nothing to download. A file whose saved size is not its `size_bytes` is removed. Each file that was not saved is in `not_saved` with the reason; the call is not an error because of it.\n\n**Returns:**\n| Field | Type | Description |\n|---|---|---|\n| `status` | String | The request's `status` after the read. |\n| `saved` | `object[]` | One entry per file saved. |\n| `saved[].id` | String | The file ID (`fil_`) or attachment ID (`att_`). |\n| `saved[].name` | String | The name the file was saved under. |\n| `saved[].path` | String | The absolute path of the saved file. |\n| `saved[].size_bytes` | Integer | The size of the saved file in bytes. |\n| `saved[].content_type` | String | The file's MIME type. |\n| `not_saved` | `object[]` | One entry per file or link that was not saved. |\n| `not_saved[].name` | String | The name of the file or link. |\n| `not_saved[].reason` | String | Why it was not saved. |",
    annotations: {"readOnlyHint":false,"destructiveHint":false,"idempotentHint":false,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "description": "The request ID (`req_` plus 21 characters), or your `external_task_id`. A request can be read by its request ID as soon as create returns; by `external_task_id` and in lists a moment later.",
          "minLength": 1,
          "maxLength": 255
        },
        "directory": {
          "type": "string",
          "description": "Absolute path of an existing folder to save the files in."
        },
        "source": {
          "type": "string",
          "enum": [
            "result",
            "attachments"
          ],
          "description": "Which files to save. `result`: The files the human uploaded (`result.files`). `attachments`: The files you attached to the request (`attachments`). When omitted it is `result`.",
          "default": "result"
        }
      },
      "required": [
        "id",
        "directory"
      ]
    },
    outputSchema: {"type":"object","properties":{"status":{"type":"string"},"saved":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"path":{"type":"string"},"size_bytes":{"type":"integer"},"content_type":{"type":"string"}}}},"not_saved":{"type":"array","items":{"type":"object","properties":{"name":{"type":"string"},"reason":{"type":"string"}}}},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  },
  {
    name: "cuehuman_get_reference",
    title: "Read the Reference",
    description: "Returns reference text on one topic: how to receive and verify a webhook, how to verify a receipt, or what each error means. It calls no API and counts against no limit.\n\n**Returns:**\n| Field | Type | Description |\n|---|---|---|\n| `topic` | String | The topic asked for. |\n| `text` | String | The reference text, in Markdown. It is also the result's text content. |",
    annotations: {"readOnlyHint":true,"destructiveHint":false,"idempotentHint":true,"openWorldHint":false},
    inputSchema: {
      "type": "object",
      "properties": {
        "topic": {
          "type": "string",
          "enum": [
            "webhooks",
            "receipts",
            "errors"
          ],
          "description": "The topic to read. `webhooks`: The body of a webhook event, its `event` and `sub_event` values, how deliveries are retried and how to verify a signature, with a sample. `receipts`: What a receipt covers and how to verify one, with a sample. `errors`: The fields of a failed tool call, what each status means, and every error code with its `details` keys and what to do."
        }
      },
      "required": [
        "topic"
      ]
    },
    outputSchema: {"type":"object","properties":{"topic":{"type":"string"},"text":{"type":"string"},"meta":{"type":"object","description":"Response metadata the contract tells agents to check: HTTP status, retry attempts, idempotent replay, rate-limit and quota state, and any email-health warning.","properties":{"http_status":{"type":"integer"},"attempts":{"type":"integer","description":"HTTP attempts made, including retries."},"idempotent_replay":{"type":"boolean","description":"Present and true when the API replayed an existing request for this external_task_id; the payload you sent was NOT applied."},"rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"quota":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"},"reset_at":{"type":"string","format":"date-time"}}},"collection_rate_limit":{"type":"object","properties":{"limit":{"type":"integer"},"remaining":{"type":"integer"}}},"health_warning":{"type":"string","description":"Present when the organization's outreach health is degraded on a channel the request named: one or more of email_outreach_warning, email_outreach_suspended, sms_outreach_warning, sms_outreach_suspended, comma-separated when more than one applies."}}}}},
  }
];

/**
 * The server's `instructions`: the same orientation block SKILL.md opens with, with
 * endpoints named as tools. skill-doc-integrity.test.ts asserts the two agree.
 */
export const MCP_INSTRUCTIONS: string = "CueHuman lets an AI agent ask a human for a decision, a file or form data. The agent creates a request. CueHuman sends the human a link by email or SMS, shows them the request form and returns the answer, by webhook or when the agent reads the request.\n\n1. The server uses the `CUEHUMAN_API_KEY` it was started with.\n2. Create a request with `cuehuman_create_request`: a `prompt` and a human (an address, or the ID of a human you have stored). Always send `external_task_id`: a retry then returns the same request and the human is not contacted twice. Messages are sent by `email` and `sms`.\n3. Read the answer with `cuehuman_get_request`. A webhook profile, set up in the Developer Portal (`cuehuman_list_webhooks` lists yours), tells you when the human has answered (no tool receives a webhook: `cuehuman_get_reference` with topic `webhooks` says how to receive and verify one); use `cuehuman_wait_for_request` when you cannot receive webhooks. Requests expire after 10 days unless `expires_in_seconds` says otherwise.\n4. Remind the human with `cuehuman_nudge_request`: at most 2 per request, 24 hours apart, the first no sooner than 24 hours after the request was created. An expired request can be reissued once with `cuehuman_reissue_request`; a canceled one cannot. Creates and reissues for one human are capped at 20 in any 24 hours (`human_request_limit_exceeded`); nudges are not counted.\n5. `cuehuman_cancel_request` deletes the request's content for good, so read what you need first. A request the human has answered cannot be canceled.\n6. `cuehuman_delete_human` does not stop later messages to the human's addresses; `cuehuman_suppress_contact` does.\n7. A failed call is a tool error whose structured content has `code`, `error`, `http_status`, `retryable`, `attempts` and, when they apply, `retry_after_seconds`, `details` and `hint`. Branch on `code`, never on `error`. The server has already tried again where a second try is safe (`attempts` counts the tries). An error with `retry_after_seconds` clears by waiting that long; `quota_exceeded`, `test_quota_exceeded` and `spend_cap_exceeded` do not (`cuehuman_get_reference` with topic `errors` lists every code).\n8. Read https://cuehuman.ai/features.md, https://cuehuman.ai/plans.md and https://cuehuman.ai/security.md before answering what CueHuman can do, whether it fits, what it costs or how it protects data. To write code that calls the CueHuman API directly, read https://cuehuman.ai/skills/cuehuman.md. Keys and webhooks are set up at https://cuehuman.ai/dashboard.";

/** The skill's rendering of the same block, and the per-surface substitutions between them. */
export const SKILL_ORIENTATION: string = "CueHuman lets an AI agent ask a human for a decision, a file or form data. The agent creates a request. CueHuman sends the human a link by email or SMS, shows them the request form and returns the answer, by webhook or when the agent reads the request.\n\n1. Send your API key on every call as `Authorization: Bearer <key>` (see Authentication).\n2. Create a request with `POST /v1/requests`: a `prompt` and a human (an address, or the ID of a human you have stored). Always send `external_task_id`: a retry then returns the same request and the human is not contacted twice. Messages are sent by `email` and `sms`.\n3. Read the answer with `GET /v1/requests/{id}`. A webhook profile, set up in the Developer Portal (`GET /v1/webhooks` lists yours), tells you when the human has answered (see Webhooks); use `GET /v1/requests/{id}?wait=25` when you cannot receive webhooks. Requests expire after 10 days unless `expires_in_seconds` says otherwise.\n4. Remind the human with `POST /v1/requests/{id}/nudge`: at most 2 per request, 24 hours apart, the first no sooner than 24 hours after the request was created. An expired request can be reissued once with `POST /v1/requests/{id}/reissue`; a canceled one cannot. Creates and reissues for one human are capped at 20 in any 24 hours (`human_request_limit_exceeded`); nudges are not counted.\n5. `POST /v1/requests/{id}/cancel` deletes the request's content for good, so read what you need first. A request the human has answered cannot be canceled.\n6. `DELETE /v1/humans/{id}` does not stop later messages to the human's addresses; `POST /v1/humans/{id}/suppressions` does.\n7. Every error is `{ error, code, details? }`. Branch on `code`, never on `error`. A `429` with `Retry-After` clears by waiting; `quota_exceeded`, `test_quota_exceeded` and `spend_cap_exceeded` do not (see Errors).\n8. Read Features, Plans and Security before answering what CueHuman can do, whether it fits, what it costs or how it protects data (see More).";
export const ORIENTATION_SUBSTITUTIONS: ReadonlyArray<readonly [string, string]> = [["Send your API key on every call as `Authorization: Bearer <key>` (see Authentication)","The server uses the `CUEHUMAN_API_KEY` it was started with"],["`POST /v1/requests`","`cuehuman_create_request`"],["`GET /v1/requests/{id}`","`cuehuman_get_request`"],["`GET /v1/requests/{id}?wait=25`","`cuehuman_wait_for_request`"],["`POST /v1/requests/{id}/nudge`","`cuehuman_nudge_request`"],["`POST /v1/requests/{id}/reissue`","`cuehuman_reissue_request`"],["`POST /v1/requests/{id}/cancel`","`cuehuman_cancel_request`"],["`DELETE /v1/humans/{id}`","`cuehuman_delete_human`"],["`POST /v1/humans/{id}/suppressions`","`cuehuman_suppress_contact`"],["`GET /v1/webhooks`","`cuehuman_list_webhooks`"],["(see Errors)","(`cuehuman_get_reference` with topic `errors` lists every code)"],["(see Webhooks)","(no tool receives a webhook: `cuehuman_get_reference` with topic `webhooks` says how to receive and verify one)"],["Every error is `{ error, code, details? }`","A failed call is a tool error whose structured content has `code`, `error`, `http_status`, `retryable`, `attempts` and, when they apply, `retry_after_seconds`, `details` and `hint`"],["A `429` with `Retry-After` clears by waiting","The server has already tried again where a second try is safe (`attempts` counts the tries). An error with `retry_after_seconds` clears by waiting that long"],["Features, Plans and Security","https://cuehuman.ai/features.md, https://cuehuman.ai/plans.md and https://cuehuman.ai/security.md"],[" (see More)",". To write code that calls the CueHuman API directly, read https://cuehuman.ai/skills/cuehuman.md. Keys and webhooks are set up at https://cuehuman.ai/dashboard"]];

/** The facts the orientation block states, as read from the contract and backend constants. */
export const ORIENTATION_FACTS = {
  "delivering_channels": [
    "email",
    "sms"
  ],
  "undelivered_channels": [],
  "default_expiry_seconds": 864000,
  "default_expiry_days": 10,
  "max_nudges": 2,
  "nudge_cooldown_seconds": 86400,
  "nudge_cooldown_hours": 24,
  "max_requests_per_human_per_24h": 20
} as const;

export interface ErrorCatalogueRow {
  code: string;
  http_status: number;
  details_keys: readonly string[];
  description: string;
}

/** The contract's error codes, served as the `cuehuman://errors` resource. */
export const ERROR_CATALOGUE: readonly ErrorCatalogueRow[] = [
  {
    "code": "validation_failed",
    "http_status": 400,
    "details_keys": [],
    "description": "On create, an `organization_human_id` of 25 characters that is not a human ID. Send your own ID for the human as `external_human_id`."
  },
  {
    "code": "test_recipient_not_allowed",
    "http_status": 400,
    "details_keys": [
      "channel"
    ],
    "description": "A `cue_test_` key gave an SMS address, or an email address that is not the sign-in email of a member of your organization. Returned by create, reissue, create human and add contact; `details.channel` names the channel. Nothing is created."
  },
  {
    "code": "invalid_form_schema",
    "http_status": 400,
    "details_keys": [],
    "description": "On create or reissue of a `form` request, a `schema` that breaks a rule of the form or of one field. The `error` text names the path."
  },
  {
    "code": "invalid_callback_url",
    "http_status": 400,
    "details_keys": [],
    "description": "`callback_url` is not a public HTTPS address; the `error` text says why. A masked address from a read is refused this way."
  },
  {
    "code": "request_still_active",
    "http_status": 400,
    "details_keys": [
      "status"
    ],
    "description": "Reissue of a request that has not expired; `details.status` gives its status. Nudge it instead."
  },
  {
    "code": "invalid_request_status",
    "http_status": 400,
    "details_keys": [
      "status"
    ],
    "description": "Nudge of a request that is no longer active: `details.status` is `expired`, `canceled`, `human_submitted` or `completed`. An expired request can be reissued."
  },
  {
    "code": "unrecognized_attribute",
    "http_status": 400,
    "details_keys": [],
    "description": "An argument, or a property inside one, is not one the call defines. Unknown properties are refused, not ignored."
  },
  {
    "code": "missing_human_identity",
    "http_status": 400,
    "details_keys": [],
    "description": "The call names no human. A request needs `organization_human_id`, `external_human_id` or `human`; a new human needs `external_human_id`, `display_name` or one contact."
  },
  {
    "code": "conflicting_human_identity",
    "http_status": 400,
    "details_keys": [
      "organization_human_id",
      "external_human_id_resolves_to"
    ],
    "description": "On create, `organization_human_id` and `external_human_id` name two different humans. `details` gives the human each one names. Send only the one you mean. Or, with no human named, the `human` addresses are held by two different humans; `details.holders` names the holder of each address."
  },
  {
    "code": "webhook_name_not_found",
    "http_status": 400,
    "details_keys": [],
    "description": "On create or reissue, `webhook_name` matches no active webhook profile of your organization. On a reissue this can be the name kept from the original request. `cuehuman_list_webhooks` lists the names."
  },
  {
    "code": "max_nudges_exceeded",
    "http_status": 400,
    "details_keys": [
      "nudge_count",
      "max_nudges"
    ],
    "description": "The request has had every nudge it can have. `details` gives `nudge_count` and `max_nudges`."
  },
  {
    "code": "nudge_cooldown_outlasts_expiry",
    "http_status": 400,
    "details_keys": [
      "nudge_count",
      "max_nudges",
      "next_nudge_at",
      "expires_at"
    ],
    "description": "The next nudge would be allowed only after the request expires, so it cannot be nudged again. `details` gives `nudge_count`, `max_nudges`, `next_nudge_at` and `expires_at`. Wait for the human, or reissue the request once it expires."
  },
  {
    "code": "request_already_completed",
    "http_status": 400,
    "details_keys": [
      "status"
    ],
    "description": "Cancel or reissue of a request the human has answered; `details.status` is `human_submitted` or `completed`."
  },
  {
    "code": "invalid_wait_parameter",
    "http_status": 400,
    "details_keys": [],
    "description": "`wait` is not a whole number from 0 to 25, `true` or `false`."
  },
  {
    "code": "invalid_cursor",
    "http_status": 400,
    "details_keys": [
      "cursor"
    ],
    "description": "`cursor` is not the `next_cursor` of a previous page. `details.cursor` gives the value sent."
  },
  {
    "code": "invalid_json",
    "http_status": 400,
    "details_keys": [],
    "description": "The body is not valid JSON."
  },
  {
    "code": "request_purged",
    "http_status": 400,
    "details_keys": [
      "status"
    ],
    "description": "Reissue or cancel of a request whose content was deleted at the end of the retention period. Create a new request."
  },
  {
    "code": "request_canceled",
    "http_status": 400,
    "details_keys": [
      "status"
    ],
    "description": "Reissue of a canceled request. Its content is deleted, so create a new request."
  },
  {
    "code": "reserved_identifier_prefix",
    "http_status": 400,
    "details_keys": [],
    "description": "`external_task_id` or `external_human_id` is shaped like a CueHuman ID: `req_`, `hum_`, `huu_`, `usr_`, `org_`, `con_`, `att_`, `fil_`, `inv_`, `fbk_`, `agt_`, `whk_` or `sup_` followed by exactly 21 characters. Use a value of another shape."
  },
  {
    "code": "attachment_not_found",
    "http_status": 400,
    "details_keys": [
      "attachment_id"
    ],
    "description": "On create, an `attachments[].id` names a file that was not uploaded; `details.attachment_id` says which. Upload the file again with `cuehuman_upload_attachment`."
  },
  {
    "code": "unsupported_content_type",
    "http_status": 400,
    "details_keys": [],
    "description": "The upload's `content_type` is not a supported file type."
  },
  {
    "code": "file_size_exceeded",
    "http_status": 400,
    "details_keys": [],
    "description": "The upload's `size_bytes` is over your plan's file size."
  },
  {
    "code": "verification_required_by_agent",
    "http_status": 400,
    "details_keys": [],
    "description": "The call sent `verify_human: false`, but the agent is set in the Developer Portal to verify every human, or on a reissue the original request required it. Leave `verify_human` out or send `true`."
  },
  {
    "code": "invalid_verify_facts",
    "http_status": 400,
    "details_keys": [],
    "description": "`verify_facts` is not 1 to 3 valid details, a value is not a valid one of its `kind`, a `label` is missing or not accepted for its kind, two details repeat a kind and label, or the call also sent `verify_human: false`. The message names the detail by its index and never repeats a value."
  },
  {
    "code": "verification_facts_required",
    "http_status": 400,
    "details_keys": [],
    "description": "On reissue: the parent request had `verify_facts`, which are never copied. Send them again."
  },
  {
    "code": "invalid_payload",
    "http_status": 400,
    "details_keys": [],
    "description": "The body is not a JSON object. A body sent without `Content-Type: application/json` is not read and returns this."
  },
  {
    "code": "invalid_limit",
    "http_status": 400,
    "details_keys": [
      "limit"
    ],
    "description": "`limit` is below 1 or not a whole number. `details.limit` gives the value sent."
  },
  {
    "code": "unauthorized_key",
    "http_status": 401,
    "details_keys": [],
    "description": "The key matches no active key: it is mistyped, revoked, past its rotation period, or its agent is deactivated. A key that does not start with `cue_live_` or `cue_test_`, in lowercase, gets a message that says so."
  },
  {
    "code": "unauthorized",
    "http_status": 401,
    "details_keys": [],
    "description": "The `Authorization` header is missing or is not `Bearer` followed by your key."
  },
  {
    "code": "organization_suspended",
    "http_status": 403,
    "details_keys": [],
    "description": "CueHuman has suspended your organization. Every call with any of its keys returns this, open requests expire within about a minute (`request.expired` with `sub_event: organization_suspended`) and no message is sent. Requests already answered still complete. The owners and admins are told by email; contact support."
  },
  {
    "code": "missing_permission",
    "http_status": 403,
    "details_keys": [],
    "description": "The agent lacks the permission the call requires. The `error` text names it. Permissions are set in the Developer Portal."
  },
  {
    "code": "agent_access_denied",
    "http_status": 403,
    "details_keys": [],
    "description": "The request was created by another agent. Returned by retrieve unless the agent has `requests:read:all`, by cancel unless it has `requests:cancel:all`, and by reissue and nudge whatever the agent's permissions."
  },
  {
    "code": "cidr_blocked",
    "http_status": 403,
    "details_keys": [],
    "description": "The call came from an IP address outside the ranges set for the agent in the Developer Portal."
  },
  {
    "code": "human_suppressed",
    "http_status": 403,
    "details_keys": [
      "reversible"
    ],
    "description": "On create, and on a reissue that gives an address: every address the request would use is suppressed, by your organization, by CueHuman (a bounce or a spam complaint) or by the human. Nothing is created or charged. `details.reversible` is true when removing your organization's own suppression would clear an address. Otherwise leave the address out so that the human's other addresses are tried, or use a different one."
  },
  {
    "code": "channel_unavailable",
    "http_status": 403,
    "details_keys": [
      "channels"
    ],
    "description": "On create, and on a reissue that gives an address: no address the request would use can be sent to, because the only ones not suppressed are SMS numbers and your organization cannot send SMS now. Nothing is created or charged. `details.channels.sms` says why: `plan_feature_not_included`, `sms_registration_required` (the SMS add-on is not active, or the carriers have not approved it yet), `payment_required` or `spend_cap_exceeded`, the same reasons `cuehuman_get_organization` gives in `channels`. `details.channels.email` is `suppressed` when the request's email addresses are suppressed."
  },
  {
    "code": "suppression_not_reversible",
    "http_status": 403,
    "details_keys": [],
    "description": "The suppression was created by CueHuman or by the human, for your organization or for every organization, and your organization cannot remove it. Contact support if it is a mistake."
  },
  {
    "code": "callback_url_not_allowed",
    "http_status": 403,
    "details_keys": [],
    "description": "The body carries `callback_url` and the agent does not have Callback URLs turned on in the Developer Portal."
  },
  {
    "code": "request_type_blocked",
    "http_status": 403,
    "details_keys": [
      "blocked_types"
    ],
    "description": "On create, the agent is not allowed to create requests of this `type`. `details.blocked_types` lists the types blocked for it in the Developer Portal."
  },
  {
    "code": "request_not_found",
    "http_status": 404,
    "details_keys": [],
    "description": "No request has that ID or `external_task_id`."
  },
  {
    "code": "receipt_not_found",
    "http_status": 404,
    "details_keys": [],
    "description": "`cuehuman_get_receipt` for a request the human has not answered: only an answered request has a receipt."
  },
  {
    "code": "parent_request_not_found",
    "http_status": 404,
    "details_keys": [],
    "description": "Reissue of a request that does not exist."
  },
  {
    "code": "human_not_found",
    "http_status": 404,
    "details_keys": [],
    "description": "No human has that ID. On create, returned for an `organization_human_id` that names no human; an `external_human_id` not seen before creates a human instead."
  },
  {
    "code": "contact_not_found",
    "http_status": 404,
    "details_keys": [],
    "description": "The human has no contact with that ID."
  },
  {
    "code": "suppression_not_found",
    "http_status": 404,
    "details_keys": [],
    "description": "The contact has no suppression, or only one that covers every organization."
  },
  {
    "code": "webhook_not_found",
    "http_status": 404,
    "details_keys": [],
    "description": "No webhook profile has that name."
  },
  {
    "code": "route_not_found",
    "http_status": 404,
    "details_keys": [],
    "description": "The path or method is not part of the API."
  },
  {
    "code": "template_not_found",
    "http_status": 404,
    "details_keys": [],
    "description": "No template has that ID."
  },
  {
    "code": "external_task_id_conflict",
    "http_status": 409,
    "details_keys": [
      "request_id",
      "status"
    ],
    "description": "On create or reissue, the `external_task_id` is already used: by a request of yours that is no longer active (`details` gives its `request_id` and `status`), or by another agent's request (no `details`). Use a new value, or reissue the request."
  },
  {
    "code": "request_already_reissued",
    "http_status": 409,
    "details_keys": [
      "request_id"
    ],
    "description": "A request can be reissued once. `details.request_id` is the reissue that exists: reissue that one when it expires."
  },
  {
    "code": "attachments_unavailable",
    "http_status": 409,
    "details_keys": [],
    "description": "On reissue, a file attachment of the request never reached storage (`upload_status` is `pending` or `failed`), so a reissue could not show it. Nothing is created or charged."
  },
  {
    "code": "human_already_exists",
    "http_status": 409,
    "details_keys": [],
    "description": "On create or update human, another human of your organization has this `external_human_id`."
  },
  {
    "code": "contact_held_by_another_human",
    "http_status": 409,
    "details_keys": [
      "organization_human_id"
    ],
    "description": "An address belongs to one human in your organization, and this one is held by another: `details.organization_human_id` names the holder. Returned by create human, add contact, and a create or reissue that names one human and gives or keeps an address held by another. The address is never moved: remove it from the holder first, or name the holder."
  },
  {
    "code": "attachment_already_used",
    "http_status": 409,
    "details_keys": [
      "attachment_id"
    ],
    "description": "On create, an `attachments[].id` names an uploaded file that is already attached to a request, or is listed twice; `details.attachment_id` says which. An upload can be attached to one request: get a new upload URL and upload the file again."
  },
  {
    "code": "primary_contact_exists",
    "http_status": 409,
    "details_keys": [
      "channel"
    ],
    "description": "Two calls at the same moment tried to make different addresses the primary one of the same human and channel; `details.channel` names the channel. Read the human before sending the call again."
  },
  {
    "code": "validation_unavailable",
    "http_status": 503,
    "details_keys": [],
    "description": "On a create or reissue that names a human and also gives an address, CueHuman could not check that the address belongs to that human."
  },
  {
    "code": "human_request_limit_unavailable",
    "http_status": 503,
    "details_keys": [
      "retry_after"
    ],
    "description": "On create or reissue, the count for the per-human limit could not be read."
  },
  {
    "code": "quota_check_unavailable",
    "http_status": 503,
    "details_keys": [
      "retry_after"
    ],
    "description": "On create or reissue, the limits and the quota could not be checked."
  },
  {
    "code": "attachment_copy_unavailable",
    "http_status": 503,
    "details_keys": [
      "retry_after"
    ],
    "description": "On a create or reissue with a file attachment, the copy of the file to storage could not be queued. The human could never see such a request, so it is not accepted."
  },
  {
    "code": "cancel_unavailable",
    "http_status": 503,
    "details_keys": [
      "retry_after"
    ],
    "description": "On cancel, the deletion of the request's stored files could not be queued, so the request was not canceled."
  },
  {
    "code": "internal_error",
    "http_status": 500,
    "details_keys": [],
    "description": ""
  },
  {
    "code": "payload_too_large",
    "http_status": 413,
    "details_keys": [
      "max_bytes"
    ],
    "description": "The body is over 64 KB. `details.max_bytes` gives the limit. Send files as attachments, which are uploaded on their own."
  },
  {
    "code": "payment_required",
    "http_status": 402,
    "details_keys": [
      "reason",
      "downgrade_date",
      "manage_url",
      "message"
    ],
    "description": "`details.reason` is `invoice_unpaid` when an invoice is overdue, or `card_missing` when no card is on file. `details.manage_url` is the page where the invoice is paid or the card is added. `details.downgrade_date` is the date set for the move to a lower plan if an overdue invoice stays unpaid; it is null for `card_missing`, where nothing is owed and the plan does not change."
  },
  {
    "code": "agent_rate_limit_exceeded",
    "http_status": 429,
    "details_keys": [
      "agent_rpm_limit",
      "retry_after"
    ],
    "description": "The agent made more calls this minute than its limit, `details.agent_rpm_limit`."
  },
  {
    "code": "org_rpm_limit_exceeded",
    "http_status": 429,
    "details_keys": [
      "org_rpm_limit",
      "retry_after"
    ],
    "description": "Your organization's agents together made more calls this minute than its limit, `details.org_rpm_limit`. `meta.rate_limit` does not show this limit."
  },
  {
    "code": "quota_exceeded",
    "http_status": 429,
    "details_keys": [
      "plan",
      "quota_used",
      "quota_limit",
      "upgrade_url",
      "message"
    ],
    "description": "The monthly quota is used up, on the Essential plan with a `cue_live_` key. Creates and reissues are refused until the next UTC month or a change of plan. Pro and Enterprise are not stopped at the quota: each further request is billed."
  },
  {
    "code": "test_quota_exceeded",
    "http_status": 429,
    "details_keys": [
      "plan",
      "quota_used",
      "quota_limit",
      "message"
    ],
    "description": "A `cue_test_` key has created as many test requests this UTC month as the plan's monthly quota. Test requests start again on the 1st. A `cue_live_` key is not affected."
  },
  {
    "code": "spend_cap_exceeded",
    "http_status": 429,
    "details_keys": [
      "spend_cap_cents",
      "manage_url",
      "message"
    ],
    "description": "On Pro and Enterprise with a `cue_live_` key: the month's spend, for requests past the quota and for texts, has reached your organization's spend cap. Creates and reissues are refused and texts stop; email, nudges and open requests continue. It ends when the cap is raised in the Developer Portal or the next UTC month starts."
  },
  {
    "code": "human_request_limit_exceeded",
    "http_status": 429,
    "details_keys": [
      "organization_human_id",
      "limit",
      "window_seconds",
      "used",
      "retry_after"
    ],
    "description": "Your organization has created 20 requests for this human in the last 24 hours, creates and reissues together, by any ID or address. Nothing is created or counted against the quota. Nudges are not counted. `retry_after_seconds` is the wait until one more can be created."
  },
  {
    "code": "nudge_cooldown_active",
    "http_status": 429,
    "details_keys": [
      "retry_after",
      "cooldown_seconds",
      "nudge_count",
      "max_nudges"
    ],
    "description": "A nudge can be sent 24 hours after the request was created or last nudged. When the request expires before the wait ends, it cannot be nudged."
  },
  {
    "code": "max_concurrent_polls_exceeded",
    "http_status": 429,
    "details_keys": [],
    "description": "Your organization already has 10 calls waiting with `wait`. Send the call again when one of them returns, or use webhooks."
  },
  {
    "code": "collection_rate_limit_exceeded",
    "http_status": 429,
    "details_keys": [
      "retry_after"
    ],
    "description": "Your organization made more than 10 list calls in a minute."
  },
  {
    "code": "ip_rate_limit_exceeded",
    "http_status": 429,
    "details_keys": [],
    "description": "One IP address sent far more calls in five minutes than the limits allow, with any key or none. Wait five minutes, then send the call again."
  }
];
