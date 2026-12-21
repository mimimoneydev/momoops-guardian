# MoMoOps Guardian — judging build deployment status (updated 2026-12-21)

This folder (`judging-app/`) is the **unlicensed judging copy** used for the public installation link. It is independent of the Marketplace-listed app (`code/`, ID `ari:cloud:ecosystem::app/677b4e94-bfb7-4fa6-a07d-d79824284765`) and has its own Forge storage.

- Judging app: `momoops-guardian-demo` — app ID `ari:cloud:ecosystem::app/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9`
- Site: https://one-atlas-t3o3e.atlassian.net — Jira (required) + Confluence (connected), production environment
- Production deployment: **v4.0.0 (build 4000000)**, deployed 2026-12-19 07:30 UTC; distribution: **Sharing with anyone**
- Installed version: **v4.0.0** (current). The Marketplace-listed app's demo-site installation is still v3 ("Outdated app"); that is a separate build.

## Installation link — ACTIVE

**[https://developer.atlassian.com/console/install/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9?signature=AYABeKT7ShVnvaQsduP%2Bqd3q8voAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBUv7C5lTxxQ%2B%2B8ojJdh0azQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDHeYgt6uQO3Mu3QXSQIBEIA7lh1aQGhYK3yAp6mistVdrad1b8kCQ0rmoTgQYf9saGAY7Z1sj8JiNCzDsof0iclj7jy7Ss2hKcfsNpgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEHzcHs7LlPoVD0jwyseVWJAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMT%2BPxz6pcSArw6mE7AgEQgDupgr4T%2Fs9SK7TnOKF9cqLG8nwU3AtSzykkZDeHJMooKrkZQXzyvURrrp%2FbWMYErw7IrMB2vub6zVxGOAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAdVtdmMO7478FpM7QMl5lfYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAydfRA6Tn%2Be29U%2BEdYCARCAOyhSfk%2BmOsO9vC%2FNiZD7aMlYU66Q83BVJBP1eU1Kn7QoaVi9ALjgeJpdHHR1%2BzGsyYNkz71V5xysShSmAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIYfWRUMn3wEY3daFdJfCIb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLo1OIpKjqQKCJ0PEkT6F6VjlOjdLSF8Gps5aFZxnZf7boNE1uO6jOd%2B5G5Vap9EnKl0gF2x0hal4jEAtbpDjW7dAY%3D&product=jira&product=confluence](https://developer.atlassian.com/console/install/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9?signature=AYABeKT7ShVnvaQsduP%2Bqd3q8voAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBUv7C5lTxxQ%2B%2B8ojJdh0azQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDHeYgt6uQO3Mu3QXSQIBEIA7lh1aQGhYK3yAp6mistVdrad1b8kCQ0rmoTgQYf9saGAY7Z1sj8JiNCzDsof0iclj7jy7Ss2hKcfsNpgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEHzcHs7LlPoVD0jwyseVWJAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMT%2BPxz6pcSArw6mE7AgEQgDupgr4T%2Fs9SK7TnOKF9cqLG8nwU3AtSzykkZDeHJMooKrkZQXzyvURrrp%2FbWMYErw7IrMB2vub6zVxGOAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAdVtdmMO7478FpM7QMl5lfYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAydfRA6Tn%2Be29U%2BEdYCARCAOyhSfk%2BmOsO9vC%2FNiZD7aMlYU66Q83BVJBP1eU1Kn7QoaVi9ALjgeJpdHHR1%2BzGsyYNkz71V5xysShSmAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIYfWRUMn3wEY3daFdJfCIb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLo1OIpKjqQKCJ0PEkT6F6VjlOjdLSF8Gps5aFZxnZf7boNE1uO6jOd%2B5G5Vap9EnKl0gF2x0hal4jEAtbpDjW7dAY%3D&product=jira&product=confluence)**

Installs into **Jira + Confluence**. Sign in as a site admin, choose your site, approve the scopes. Teamwork Graph scopes need an organization admin; if declined, the app falls back to Jira JQL + Confluence CQL.

Preinstalled demo site (already installed and seeded): **[https://one-atlas-t3o3e.atlassian.net/wiki/apps/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9/358453f9-5ae0-40d1-a93f-a2ed0671d017/momo-ops-command-center](https://one-atlas-t3o3e.atlassian.net/wiki/apps/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9/358453f9-5ae0-40d1-a93f-a2ed0671d017/momo-ops-command-center)**

## Seeded demo data (judging app)

One click **Seed Live FinTech Demo Data** in the Command Center creates:

- Confluence SOP page *East Africa Mobile Money Reversal & AML SOP 2026* (`EO/4161537`)
- Confluence page *MoMoOps Reconciliation Audit Log 2026 — Judging Demo* (`EO/4096040`)
- Three JSM disputes: `CLSD-13` (UGX, green READY TO REVERSE), `CLSD-14` (KES, amber KYC hold), `CLSD-15` (TZS, amber Treasury top-up)
- Settled-transaction registry entry `MOMO-UGX-2B8E19` for the duplicate-payout block

Verified live: green / amber / red flows, human sign-offs, second-approval block, Rovo Agent audit + refusal, external MCP tools, and the refreshed Command Center (0 open disputes, 4 audit records).

## Marketplace listing (separate, licensed build)

- Listing `1628761179` — https://marketplace.atlassian.com/apps/1628761179 — **pending Atlassian approval**; review ticket https://ecosystem.atlassian.net/browse/ECOHELP-200146
- Version 4.0.0, PUBLIC, **Paid via Atlassian**, EULA: Bonterms Standard End User Agreement
- Privacy & Security questionnaire submitted 2026-12-19, pending approval
- That build has licensing enabled, so its own installation link is disabled — use the judging copy above for evaluation.

## Evidence & assets (2026-12-19 → 21)

- 14 live screenshots: `submission/screenshots/`
- Demo video (3:52, public): **https://www.youtube.com/watch?v=ceaHpUWXSiA** · transcript + subtitles in `submission/`
- Raw MCP JSON-RPC responses: `submission/evidence/mcp/`
- Devpost paste-ready submission copy: `submission/DEVPOST_SUBMISSION.md`
- Public GitHub repository: https://github.com/mimimoneydev/momoops-guardian
- Artwork: `docs/devpost-thumbnail.png` (3:2), `docs/youtube-thumbnail.png` (16:9), `docs/social-preview.png` (GitHub social preview set)

## Still pending

- **Devpost submission** — deadline 22 Dec 2026 23:00 GMT+3; requires Devpost login (paste-ready copy exists).
- **Atlassian Marketplace approval** of listing `1628761179` and the privacy questionnaire (Atlassian-side).
- **Atlassian Personal Data Reporting API** — app declares "stores personal data: Yes" (approver display names); needs code + redeploy, deferred until after review.
- **Optional:** upgrade the Marketplace-listed app's demo-site installation from v3 to v4.
