/**
 * How an API failure reaches the agent (audit M-3).
 *
 * The MCP specification distinguishes protocol errors (unknown tool, malformed request -
 * a JSON-RPC error) from tool execution errors, which are reported INSIDE the result with
 * `isError: true` so the language model can read them and recover. Every HTTP response
 * from CueHuman, success or failure, is therefore a tool result; `McpError` is reserved for
 * an unknown tool, a missing required argument, and a missing API key.
 *
 * The structured half carries exactly what the Skill's Errors section tells agents to branch on - `code`,
 * `details`, and whether a retry can succeed - plus a one-line hint for the codes with a
 * known next step.
 */
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { ApiFailure, type ApiFailureFields } from './api-client.js';

export interface ToolFailure extends ApiFailureFields {
  hint?: string;
}

const HINTS: Record<string, string> = {
  external_task_id_conflict: 'That external_task_id is already used in your organization. With details.request_id it is a request of yours that is no longer active: read it with cuehuman_get_request. Without details it belongs to another agent\'s request. Use a new external_task_id for new work.',
  webhook_name_not_found: 'Call cuehuman_list_webhooks for the names of the active webhook profiles you can reference.',
  human_suppressed: 'Nothing was created or charged. When details.reversible is true, remove your organization\'s suppression with cuehuman_reverse_suppression. Otherwise leave the address out so that the human\'s other addresses are tried, or use a different address.',
  channel_unavailable: 'Nothing was created or charged. The only addresses left are SMS numbers your organization cannot text now; details.channels.sms says why. Surface it to the operator, or use an email address instead.',
  request_canceled: 'A canceled request cannot be revived; create a new one with cuehuman_create_request.',
  request_purged: 'The request\'s content was deleted at the end of the retention period, so it cannot be reissued or canceled; create a new one with cuehuman_create_request.',
  cancel_unavailable: 'Transient: nothing was changed. Cancel again after retry_after seconds.',
  request_already_reissued: 'This request was already reissued once; details.request_id is that reissue. Read it with cuehuman_get_request, and reissue it instead once it expires.',
  request_still_active: 'The request is still active; use cuehuman_nudge_request to remind the human instead of reissuing.',
  invalid_request_status: 'The request is no longer active, so it cannot be nudged; details.status gives its status. An expired request can be reissued with cuehuman_reissue_request.',
  request_already_completed: 'The human already answered; read the result with cuehuman_get_request.',
  nudge_cooldown_active: 'Wait retry_after_seconds before nudging again.',
  max_nudges_exceeded: 'The request has had every nudge it can have; wait for the human, or reissue the request once it expires.',
  quota_exceeded: 'Not transient: the monthly request quota is exhausted. Surface details.upgrade_url to the operator rather than retrying.',
  spend_cap_exceeded: 'Not transient: the monthly spend cap is reached. Surface details.manage_url to the operator rather than retrying.',
  payment_required: 'Not transient: an invoice is overdue or no card is on file (details.reason), so only the included requests are accepted until that is fixed. Surface details.manage_url to the operator rather than retrying.',
  max_concurrent_polls_exceeded: 'Your organization already has 10 calls waiting; retry in a few seconds or use webhooks.',
  human_not_found: 'No human in your organization has that human ID. To name a human by your own ID, send external_human_id, which creates the human when it is new.',
  reserved_identifier_prefix: 'Choose an external_task_id or external_human_id that is not shaped like a CueHuman ID (a prefix such as req_ or hum_ followed by exactly 21 characters).',
  unrecognized_attribute: 'Remove the unrecognized field; the API accepts only the arguments this tool declares.',
  missing_permission: 'The agent lacks the permission this tool needs; the message names it. Permissions are set in the Developer Portal.',
  unauthorized_key: 'The API key is missing, malformed, inactive or revoked. Check CUEHUMAN_API_KEY.',
  canceled: 'The host canceled this tool call.',
  timeout: 'The API did not answer within the deadline. This is transient; retry, and for a create keep the same external_task_id so a retry cannot contact the human twice.',
  network_error: 'The API could not be reached. This is transient; retry, and for a create keep the same external_task_id.',
  edge_error: 'The response came from the edge, not the API. A 5xx is transient; a 403 is an access-policy rejection that will not change on retry.',
};

export function hintFor(code: string): string | undefined {
  if (HINTS[code]) return HINTS[code];
  if (code.startsWith('invalid_')) return 'A field-level validation failure; the message names the field and the constraint. Correct the argument rather than retrying.';
  return undefined;
}

export function toToolFailure(failure: ApiFailure): ToolFailure {
  const out: ToolFailure = failure.toJSON();
  const hint = hintFor(failure.code);
  if (hint) out.hint = hint;
  return out;
}

export function toFailureResult(failure: ApiFailure): CallToolResult {
  const structured = toToolFailure(failure);
  const status = structured.http_status > 0 ? `HTTP ${structured.http_status} ` : '';
  const retry = structured.retryable
    ? structured.retry_after_seconds !== undefined
      ? ` Retryable after ${structured.retry_after_seconds}s.`
      : ' Retryable.'
    : ' Not retryable.';
  const lines = [
    `CueHuman API error: ${status}${structured.code}: ${structured.error}${retry}`,
    structured.hint ? `Hint: ${structured.hint}` : undefined,
    structured.details ? `Details: ${JSON.stringify(structured.details)}` : undefined,
  ].filter((l): l is string => Boolean(l));
  return {
    isError: true,
    content: [{ type: 'text', text: lines.join('\n') }],
    structuredContent: { ...structured },
  };
}
