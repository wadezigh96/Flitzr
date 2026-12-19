# Set-limits stays off MCP

The new actions include set-limits, which writes. We expose only the read-only actions (evaluate, get-limits, list-recent) through the MCP module; set-limits is available to the Rovo agent only.

Correction (20 Dec 2026): evaluate is not strictly read-only — it
records each successful evaluation in the history. The decision stands:
the policy-changing write (set-limits) stays off MCP.

MCP tools can be invoked by third-party agents outside Atlassian's UI, so a write tool there widens the surface for accidental or malicious limit changes. A human talking to Rovo can still change limits deliberately.
