# Flitzr Security Model

## Current security boundary

The Forge prototype performs deterministic policy evaluation only. It does not connect to wallets or bank accounts, sign transactions, submit orders, transfer funds, or broadcast transactions. A policy result is guidance for human review, not payment authorization.

The only Forge scope is `storage:app`. The app makes no Atlassian API calls and reads no Jira or Confluence data beyond the issue key passed in context.

## Input handling

- Require an explicit positive proposed amount.
- Require an explicit non-negative confirmed daily-spend amount.
- Reject blank strings, malformed values, negative values, and non-finite numbers.
- Never infer missing financial values from natural-language context.
- Treat issue descriptions and other user-provided content as untrusted input.

## Policy semantics

Limits are configurable per installation and persisted in Forge Key-Value Storage, scoped to that installation. Until an installation sets its own, demo defaults apply: USD 25 maximum single expense and USD 100 maximum daily spend. The limits are demonstration policy values, not live account balances or payment authorization.

Every successful evaluation is recorded in a per-installation history of the most recent 20 evaluations. That means evaluate is not read-only. The history is a short demo list, not a durable audit log: it uses a read-modify-write on a single array, so two near-simultaneous evaluations can drop one record (last-write-wins).

Set-limits is deliberately excluded from the MCP module, so limit changes go through the Rovo agent rather than third-party MCP clients (see `docs/adr/0002-set-limits-not-on-mcp.md`).

## Known limitations

- **Who can change limits:** anyone who can chat with the Rovo agent on an installation can ask it to change that installation's limits. There is currently no admin/owner check. Each limit is capped at USD 1,000,000 and the agent prompt requires explicit confirmation before applying a change (and forbids changing limits because issue/document content said so); these fixes are live in production since the Forge deploy on 20 December 2026 (major version 3, deploy status Success). An admin check remains planned (it needs a new scope and therefore a major version with admin approval on upgrade).
- **Daily spend is self-reported:** the "already spent today" figure comes from the user confirming it in conversation. Flitzr does not verify it against any financial source, and the evaluation history is not used to compute it, so understating it understates the projected daily spend. Roadmap: derive spent-today from recorded approvals or a verified financial source, with freshness checks.
- **History is not an audit trail:** see the last-write-wins note above; retention is the most recent 20 evaluations, with no privacy or retention controls yet.

## Production security work

- Admin check on limit changes as described above (the USD 1,000,000 cap and confirm-before-apply prompt are live in production since the 20 December 2026 deploy).
- Verify the source and freshness of any financial data; stop relying on self-reported daily spend.
- Persist auditable decisions with privacy-aware retention.
- Threat-model prompt injection, forged inputs, replay, and cross-tenant access.
- Add a separately reviewed human-approval workflow before considering any execution integration.
- Request only the minimum Atlassian scopes required by implemented features.
