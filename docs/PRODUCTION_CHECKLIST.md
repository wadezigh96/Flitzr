# Flitzr — Readiness Checklist

## Local implementation
- [x] Forge app identity configured in `manifest.yml`
- [x] Rovo Finance Guardian declared
- [x] Deterministic evaluation action implemented
- [x] Rovo MCP declaration included (tool discovery verified end to end 25 Nov 2026)
- [x] Node.js unit tests included (41 tests)
- [x] MIT LICENSE added
- [x] Run `npm test` in a clean environment (14 tests, all passing, 18 Nov 2026)
- [x] Run Forge CLI lint and resolve manifest issues (`forge lint`
  passes with no issues, 18 Nov 2026; fixed the `rovo:mcp` description
  and the function handler path)
- [x] Verify payload and context behavior against the current Forge contract
  (manual schema check, 18 Nov 2026; see `docs/AUDIT-2026-11-18.md`)

## Development-site validation
- [x] Deploy to a development environment only after explicit approval
  (deployed version 2.0.0, 18 Nov 2026)
- [x] Install on a test Atlassian site (demo site, 18 Nov 2026)
- [x] Verify Rovo agent invocation and action inputs (18 Nov 2026;
  configurable limits, history, and panel verified live 25 Nov 2026)
- [x] Verify MCP tool discovery (25 Nov 2026)
- [x] Capture an actual end-to-end demo (live demo video on the
  Devpost submission)

## Production requirements
- [x] Tenant-scoped policy configuration (per-installation limits in Forge KVS; access control on who may change them is still open — see docs/SECURITY.md)
- [ ] Authenticated and verified financial data sources, if required
- [ ] Durable audit trail with privacy and retention controls
- [ ] Threat model, abuse tests, and tenant-isolation tests
- [ ] Human approval workflow and authorization review
- [ ] Marketplace requirements and Codegeist eligibility review

Status: production version 3.0.0 deployed and verified live on
25 November 2026; Codegeist submission SUBMITTED (see
`docs/SUBMISSION.md`). The unchecked items above remain open
production-hardening work.
