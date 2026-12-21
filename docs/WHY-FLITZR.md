# Why Flitzr is different

Many tools can say yes or no to one payment. Flitzr answers a harder
question inside Jira: **does this spend still fit today's budget, and
who has to approve it?** Four design choices make that concrete.

## 1. A cumulative daily budget, not a per-request gate

Flitzr reports projected daily spend and remaining budget on every
check, based on the daily spend confirmed in the conversation
(`dailySpentUsd` is caller-reported; Flitzr does not accumulate actual
spend itself yet — see `docs/SECURITY.md`). With honest reporting,
splitting one large spend into many small ones does not help: five
USD 20 spends fit the USD 100 demo day, the sixth is blocked. This is
locked in by
`test/differentiation.test.js` ("cumulative daily budget catches split
small spends").

## 2. Three doors, one decision

The same deterministic check is reachable from the Jira issue panel,
the Flitzr Finance Guardian Rovo agent, and MCP tools
(`evaluate`, `get-limits`, `list-recent`). Panel, agent, and external
AI clients cannot disagree, because they call the same handlers.

## 3. Agents cannot raise their own limits

There is deliberately **no MCP tool to change limits**. An AI agent can
evaluate a spend and read the limits and history, but raising a limit
requires a person talking to the Rovo agent (there is no admin check
on set-limits yet — see `docs/SECURITY.md`), who must state the current
and new values and get explicit confirmation first. Limits are capped
at USD 1,000,000 each, and corrupted stored limits fall back safely to
the USD 25 / USD 100 demo defaults instead of failing open.

## 4. Configurable per installation, honest by default

Each installation sets its own single and daily limits; the USD 25 /
USD 100 values are only demo defaults. Flitzr evaluates only — it never
moves money, signs, or submits anything — and its known limitations
(user-reported daily spend, no admin check on set-limits yet) are
stated in `docs/SECURITY.md` instead of hidden.

## Judge path (60 seconds)

1. Panel: USD 20 proposed, USD 30 spent → Allow, USD 50 projected.
2. Panel: USD 30 proposed, USD 20 spent → Needs approval.
3. Panel: USD 80 proposed, USD 30 spent → Blocked, USD 110 projected.
4. Rovo agent: ask for current limits, then try to change them —
   it states old and new values and waits for confirmation.
5. MCP: evaluate and read tools exist; no set-limits tool exists.
