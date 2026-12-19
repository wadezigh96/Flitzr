# Developer testing guide

Step-by-step guide to build, deploy, and verify Flitzr from a clean
checkout. Every step states the exact command or action, the expected
result, and how to verify it. Numbers below were measured against the
production deployment on 20 December 2026 (major version 3).

Flitzr is evaluation-only: it never moves money. Demo defaults are a
maximum single expense of **USD 25** and a maximum daily spend of
**USD 100**, shared by the whole installation until changed.

## 1. Prerequisites

| Requirement | Check | Expected |
| --- | --- | --- |
| Node.js 20 or newer (`engines` in `package.json`) | `node --version` | `v20.x` or higher |
| npm | `npm --version` | any recent version |
| Atlassian Forge CLI | `forge --version` | prints a version |
| Atlassian account with a Jira Cloud dev site | sign in at `https://id.atlassian.com` | you can open your site's Jira |

Install the Forge CLI if needed:

```bash
npm install -g @forge/cli
```

> The app ID in `manifest.yml` is already registered. Do **not** run
> `forge register` again — that would create a different app identity.
> To deploy under your own account, register your own app and replace
> `app.id` in `manifest.yml` first.

## 2. Install dependencies

```bash
git clone https://github.com/wadezigh96/Flitzr.git
cd Flitzr
npm install
```

Expected: install finishes with no errors; `node_modules/` exists.

## 3. Run the unit tests

```bash
npm test
```

Expected (measured 20 December 2026):

```text
ℹ tests 41
ℹ pass 41
ℹ fail 0
```

The suite covers the policy evaluator, storage fallbacks, action
handlers, and panel resolvers, including the USD 1,000,000 limit cap,
fail-closed handling of corrupt stored limits, and cent rounding.
If any test fails, stop here — do not deploy.

## 4. Authenticate the Forge CLI

Interactive login:

```bash
forge login
forge whoami
```

Expected: `forge whoami` prints your Atlassian account.

If login does not persist on your machine (no keychain), authenticate
per command with an API token instead:

```bash
export FORGE_EMAIL="you@example.com"
export FORGE_API_TOKEN="<token from id.atlassian.com/manage-profile/security/api-tokens>"
forge whoami
```

Create the token under **Create API token** (not "with scopes").
Never commit the token, and revoke it when the session ends.

## 5. Lint the manifest

```bash
forge lint
```

Expected: no errors. Known issue, measured 20 December 2026: lint
reported

```text
manifest.yml
0:0     error    Agent not allowed  MANIFEST_INVALID_RULE
```

even though the same manifest had already deployed successfully and
the Rovo agent works live. If you hit exactly this error, deploy with
`--no-verify` (step 6) — that is how the successful 20 December 2026
production deploy was done. Any *other* lint error must be fixed
before deploying.

## 6. Deploy

Development first:

```bash
forge deploy -e development
```

Then production:

```bash
forge deploy -e production
# if lint blocks with "Agent not allowed" (see step 5):
forge deploy -e production --no-verify
```

Expected output ends with:

```text
✔ Deployed
Deployed Flitzr to the production environment.
```

Verify the deployment is recorded:

```bash
forge deploy list
```

Expected: the newest row shows today's date, your account,
`production`, major version `3`, status `Success`.

Note: changing permission scopes in `manifest.yml` creates a major
version and needs admin approval on upgrade. The current scope set is
only `storage:app`; do not add scopes casually.

## 7. Install to your Jira site

```bash
forge install -e production
```

Follow the prompts: choose **Jira**, then your site. Expected:
`Installation complete` (or an upgrade confirmation if already
installed). A site admin may need to approve the app under
**Apps > Sites > your site > Connected apps**; Rovo agents can be
disabled by default per installation until an admin enables them.

Verify: open any Jira issue — the **Flitzr Finance Guardian** panel
appears in the issue view.

## 8. Test the Jira issue panel (measured cases)

Open an issue, scroll to the **Flitzr Finance Guardian** panel.
It must show: *"Current limits: max single $25.00, max daily
$100.00"* (on a fresh installation). Run these three checks with the
**Check spend** button:

| # | Proposed (USD) | Already spent today (USD) | Expected decision | Projected | Remaining |
| --- | --- | --- | --- | --- | --- |
| 1 | 20 | 30 | **Allowed** (`ALLOW_WITHIN_DEMO_LIMITS`) | $50.00 | $50.00 |
| 2 | 30 | 20 | **Needs approval** (`HUMAN_APPROVAL_REQUIRED`) — within daily budget, above the $25 single limit | $50.00 | $50.00 |
| 3 | 80 | 30 | **Blocked** (`BLOCK_DAILY_LIMIT`) — projected $110 exceeds the $100 daily limit | $110.00 | $0.00 |

Verify after each check: a new row appears at the top of **Recent
evaluations** with the amount, spent-today, projected total, and
decision. History keeps the most recent 20 evaluations.

## 9. Test the Rovo agent (verified live 20 December 2026)

Open Rovo in Jira and select the **Flitzr Finance Guardian** agent.
Ask these three questions exactly:

1. `Evaluate a proposed spend of USD 20 with USD 30 already spent today`
   Expected: result **ALLOW WITHIN DEMO LIMITS**, projected daily
   total USD 50.00, remaining USD 50.00, and a note that no funds
   moved.
2. `What are the current finance limits?`
   Expected: maximum single expense USD 25.00, maximum daily spend
   USD 100.00 (demo defaults), adjustable up to USD 1,000,000 each
   upon confirmation.
3. `Evaluate a proposed spend of USD 80 with USD 30 already spent today`
   Expected: result **BLOCK DAILY LIMIT**, projected USD 110.00
   against the USD 100.00 daily limit, no funds moved.

The agent must never invent amounts: ask it to evaluate a spend
without numbers and it should ask you for the amount and today's
confirmed spend instead of guessing.

## 10. Test limit changes and the cap

1. Ask the agent: `Change the max single expense to USD 40`.
   Expected: it states the current limits and the exact new value
   and asks for explicit confirmation **before** changing anything.
   Confirm, then repeat step 9 question 2 — the single limit must
   now read USD 40.00. Restore it afterwards (`...to USD 25`).
2. Ask the agent to set a limit above the cap, e.g.
   `Change the max daily spend to USD 2000000`, and confirm.
   Expected: the change is rejected — each limit is capped at
   USD 1,000,000. Verify with step 9 question 2 that the daily limit
   is unchanged.

Known limitation: there is no admin check on who may change limits —
anyone who can chat with the agent can, after confirmation. See
`docs/SECURITY.md`.

## 11. Test the MCP tools

`manifest.yml` declares `rovo:mcp` (**Flitzr Finance Controls**)
exposing three tools: `evaluate-finance-policy-action`,
`get-limits`, and `list-recent-evaluations`. `set-limits` is
deliberately **not** exposed over MCP.

Verify in an MCP-capable Atlassian client connected to your site:
call `get-limits` (expect 25 / 100 on a fresh installation), then
`evaluate-finance-policy-action` with `amountUsd: 20`,
`dailySpentUsd: 30` (expect `ALLOW_WITHIN_DEMO_LIMITS`), then
`list-recent-evaluations` (expect that evaluation at the top).

## 12. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `forge whoami` says not logged in after `forge login` | No keychain on the machine. Use `FORGE_EMAIL` + `FORGE_API_TOKEN` per command (step 4). |
| Deploy hangs, then TLS/network error | Transient network failure. Re-run the same deploy command; do not change code between retries. |
| `Agent not allowed` lint error | Known issue — see step 5. Deploy with `--no-verify` only for this exact error. |
| Panel does not appear on issues | App not installed on that site, or admin approval pending. Re-run step 7 and check **Connected apps**. |
| Rovo agent missing or not answering | Agents are disabled by default per installation; a site/org admin enables them under **Apps > Sites > your site > Connected apps**. |
| Limits show unexpected values | Limits are shared per installation and persist in Forge storage; a teammate may have changed them. Ask the agent for current limits (step 9) and reset via step 10. |
| Panel numbers look stale | Reload the issue; the panel reads limits and history on load. |

## 13. Finish checklist

- [ ] `npm test` — 41/41 pass
- [ ] `forge deploy list` — newest production deploy `Success`
- [ ] Panel cases 1–3 match the table in step 8
- [ ] Agent answers in step 9 match expected results
- [ ] Cap rejection in step 10 verified, limits restored to 25 / 100
- [ ] API token revoked if one was created for the session
