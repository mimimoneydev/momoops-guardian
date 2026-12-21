# MoMoOps Guardian — live deployment status (2026-12-19)

- App ID: `ari:cloud:ecosystem::app/677b4e94-bfb7-4fa6-a07d-d79824284765` (developer space: Threadline)
- Site: https://one-atlas-t3o3e.atlassian.net (Jira + Confluence installed, production environment)
- Production deployment: **version 4.0.0 (build 4000000)**, deployed 2026-12-19 06:34:55 UTC with `app.licensing.enabled: true` (required for the paid-via-Atlassian Marketplace listing). The site installation is still on **version 3** and Forge lists it as `Outdated app`; the installed v3 still loads and works.
- Confluence SOP page: https://one-atlas-t3o3e.atlassian.net/wiki/spaces/EO/pages/4161537/East+Africa+Mobile+Money+Reversal+AML+SOP+2026
- Confluence audit log page: https://one-atlas-t3o3e.atlassian.net/wiki/spaces/EO/pages/4030466/MoMoOps+Reconciliation+Audit+Log+2026
- Seeded dispute tickets: CLSD-6 (UGX, READY TO REVERSE), CLSD-7 (KES, amber), CLSD-8 (TZS, amber), CLSD-9 (duplicate MOMO-UGX-2B8E19, BLOCKED)
- Audit records written: #1 Rovo audit (CLSD-6), #2 REVERSAL_APPROVED (CLSD-6), #3 Compliance sign-off (CLSD-7), #4 Treasury sign-off (CLSD-8), #5 REVERSAL_REJECTED (CLSD-9, written by the live Rovo Agent chat test, hash prefix `4eddcc26`)

## Atlassian Marketplace listing (submitted 2026-12-19)

- Listing ID: `1628761179` — https://marketplace.atlassian.com/apps/1628761179 (pending Atlassian approval; only vendor contacts and Marketplace admins can view the page until approved)
- Marketplace review ticket: https://ecosystem.atlassian.net/browse/ECOHELP-200146
- Version submitted: **4.0.0** (build 4000000), PUBLIC, release summary "Initial release: JSM panel, Confluence command center, Rovo agent, MCP tools"
- Payment model: **Paid via Atlassian** (pricing saved: 50% of Jira price tiers; up to 10 users flat USD 48.5/month, 1–100 users USD 4.85/user/month)
- License: Commercial; EULA: Bonterms Standard End User Agreement; app version supported: Yes
- Categories: IT support and service, Security and compliance; Keywords: Artificial Intelligence, Audit, Compliance, IT Support
- App stores personal data: **Yes** (audit records store the approver's display name; requires the Personal Data Reporting API before/at Marketplace review — not yet implemented)
- Privacy & Security questionnaire: submitted 2026-12-19 07:07 UTC, pending approval
- Documentation page: https://telegra.ph/MoMoOps-Guardian--Documentation-12-19
- Policy / support pages: https://telegra.ph/MoMoOps-Guardian--Privacy-Policy-12-19 , https://telegra.ph/MoMoOps-Guardian--Support-12-19 , https://telegra.ph/MoMoOps-Guardian--Terms-of-Service-12-19

## Installation link (DISABLED)

Once licensing was enabled and the app was submitted to the Marketplace, the Developer Console disabled installation-link sharing:

> "Editing is restricted — This method is not available for apps currently listed on Marketplace." / "No link available. Your app can only be installed from Marketplace, share the app listing instead."

The previously captured link (`https://developer.atlassian.com/console/install/677b4e94-bfb7-4fa6-a07d-d79824284765?signature=...`) no longer works. Atlassian's guidance is to copy the app code and register a **separate unlicensed app** for installation-link sharing. Until such a judging copy exists, use the preinstalled demo site and the demo video as the primary judging artifacts.

## Evidence captured 2026-12-19 (in `../submission/`)

- `submission/screenshots/01-command-center.png` … `04-command-center-audit-log.png` — Confluence Command Center (KPIs, corridors incl. TZS CRITICAL 46%, disputes table, audit log / Teamwork Graph fallback)
- `submission/screenshots/05-jira-panel-ugx.png` … `07-jira-panel-ugx-graph.png` — CLSD-6 panel: green READY TO REVERSE, telemetry, Rovo policy checks + SOP-4.1/5.1/6.1 citations, audit record #2
- `submission/screenshots/08-jira-panel-duplicate-blocked.png` — CLSD-9 red BLOCKED — DUPLICATE/AML FLAG
- `submission/screenshots/09-confluence-audit-log.png` — Confluence reconciliation audit log page with appended rows
- `submission/screenshots/10-rovo-agent-response.png`, `11-rovo-agent-audit-record.png` — live Rovo Agent (MoMo Compliance Triage Officer) response to "Audit Jira issue CLSD-9 and tell me if we can reverse it." Decision BLOCKED, SOP-5.1/SOP-6.1 citations, audit record #5
- `submission/screenshots/12-mcp-external-client.png` — Atlassian MCP external client test (OAuth 2.1 via MCP CLI Proxy). `tools/list` returned 3 tools; `check_corridor_liquidity(TZS)` → CRITICAL 46%, shortfall TZS 217,600,000; `validate_reversal_threshold(UGX 1,250,000, ERR_TELCO_TIMEOUT_504)` → `automatedReversalPermitted: false`, `COMPLIANCE_REVIEW_REQUIRED`, SOP-4.1/5.1/6.2/6.1; `get_dispute_queue_status` → 0 open disputes
- `submission/screenshots/13-marketplace-listing-submitted.png` — Marketplace manage page: "pending approval by Atlassian"
- `submission/evidence/mcp/*.json` — raw MCP JSON-RPC responses
- MCP tools were enabled in Atlassian Administration → Apps → Sites → one-atlas-t3o3e → Connected apps → MoMoOps Guardian → Tools ("Expose tools to MCP-compatible apps: Enabled").

## Still pending

- 4-minute demo video (not recorded; script in `DEMO_SCRIPT.md`)
- Devpost submission (https://codegeist2026.devpost.com/ — deadline 22 Dec 2026 23:00 GMT+3; requires Devpost login)
- Optional: separate unlicensed Forge app for installation-link sharing (judging copy); current app's install link is disabled
- Optional: implement Atlassian Personal Data Reporting API (declared "App stores personal data: Yes")
- Optional: upgrade the demo-site installation from v3 to v4 (`forge install --upgrade ...`)
