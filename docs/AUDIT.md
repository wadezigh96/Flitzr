# Flitzr audit trail — 20–21 December 2026

This document records the audit performed on Flitzr on 20–21 December
2026, what was found, what was fixed, and what is honestly still open.
It is a record of our own review of our own code, not a third-party
audit or certification.

## Scope

- Forge app code (`src/`, `manifest.yml`), panel, Rovo agent actions,
  and MCP tools.
- Public claims: README, docs, landing page, and Devpost submission
  text, checked against what the deployed app actually does.
- Judge path: install, panel check, Rovo agent check, MCP tools.

## Findings and fixes

| # | Finding | Fix | Status |
| --- | --- | --- | --- |
| 1 | Docs said limits/history/panel were "not yet deployed" although v3.0.0 was live | Docs corrected to the live state | Fixed 20 Dec |
| 2 | "Read-only" claim was wrong: evaluating writes decision history | Claim corrected everywhere it appeared | Fixed 20 Dec |
| 3 | `set-limits` could be called by anyone who can chat the agent, with no upper bound and confirmation only after the fact | Each limit capped at USD 1,000,000; agent must state current and new values and get explicit confirmation **before** changing; issue/document content cannot authorize a change | Fixed 20 Dec, deployed to Forge production |
| 4 | Corrupted or partial stored limits could fail open | Fail closed to the USD 25 / USD 100 demo defaults | Fixed 20 Dec |
| 5 | Floating-point money output could show values like `0.30000000000000004` | Amounts rounded to cents | Fixed 20 Dec |
| 6 | Landing page still said limits were fixed/hard-coded and called the app a prototype, contradicting configurable live limits | Landing rewritten: configurable per installation, cap and confirmation stated | Fixed 21 Dec |
| 7 | README still said "prototype"; docs still cited an old test count | Wording removed; differentiation table and known limitations added; counts synchronized | Fixed 21 Dec |
| 8 | Demo video footage could show inputs that did not match the narration | Re-recorded/retimed; frames verified against the spoken amounts | Fixed 21 Dec |

## Verification

- Automated tests: **46/46 pass** (policy, storage, handlers, panel
  resolvers, and differentiation tests). The differentiation tests
  lock in: cumulative daily budget catching split small spends,
  remaining-budget reporting, configurable limits changing decisions,
  an MCP surface of exactly `evaluate` / `get-limits` / `list-recent`
  with **no set-limits tool**, and the Rovo confirmation + cap rules.
- Judge cases verified live in Jira: USD 20 proposed with USD 30 spent
  → Allow (USD 50 projected); USD 30 with USD 20 spent → Needs
  approval; USD 80 with USD 30 spent → Blocked (USD 110 projected,
  over the USD 100 daily limit). The Rovo agent returned the same
  decisions and stated the USD 1,000,000 cap, confirming the hardened
  build is the deployed one.
- Manifest: `rovo:agent` with four actions, `rovo:mcp` with three
  read/evaluate tools, Jira issue panel, single scope `storage:app`.
- No secrets in the repository; limits and history live in Forge
  storage, scoped per installation.

## Known limitations (stated, not hidden)

- `set-limits` has **no admin-role check yet**. Mitigations in place:
  USD 1,000,000 cap per limit and explicit human confirmation before
  any change. An admin check needs a new scope and a major version;
  it is on the roadmap, not claimed as done.
- `dailySpentUsd` is **user-reported**: the person or agent states how
  much was spent today and Flitzr evaluates against that confirmed
  value. Flitzr does not read verified spend from a finance system
  yet, and it never invents the number.
- History keeps the most recent 20 evaluations per installation.
- The panel icon is still the Atlassian example icon; replacing it
  requires a Forge redeploy, deferred rather than rushed.
- No real-world traction is claimed. Any worked example in the docs
  is labeled illustrative.

## Differentiation from similar concepts

Spend-approval gates inside Jira are a concept more than one team can
reach independently. Flitzr's specific design choices are:

1. **Cumulative daily budget** — every check reports spent, projected,
   and remaining based on caller-reported daily spend, so with honest
   reporting splitting a large spend into small ones does not bypass
   the daily limit.
2. **Three doors, one decision** — Jira panel, Rovo agent, and MCP
   tools call the same deterministic handlers and cannot disagree.
3. **Agents cannot raise their own limits** — MCP exposes no
   set-limits tool; changing limits requires a human confirmation
   through the Rovo agent, under a hard cap.
4. **Configurable per installation, honest by default** — demo
   defaults are labeled as defaults, and limitations above are
   published rather than discovered.

## What this audit is not

This is a self-audit by the builder. It is not a third-party security
audit, penetration test, or compliance certification, and Flitzr
remains evaluation-only: it never moves money.
