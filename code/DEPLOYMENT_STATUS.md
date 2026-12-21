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

## Installation link — separate unlicensed judging app (ACTIVE)

Because the Marketplace-listed app can no longer use installation-link sharing, a **separate unlicensed copy** was registered and installed for judges:

- Judging app: `momoops-guardian-demo` — app ID `ari:cloud:ecosystem::app/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9` (Threadline developer space)
- Source folder: `../judging-app/` (copy of `code/` with the `licensing` block removed and the new app ID; deployed to production 2026-12-19 07:30 UTC)
- Installed on `one-atlas-t3o3e.atlassian.net` for Jira (required) + Confluence (connected); distribution: **Sharing with anyone**
- **Installation link (share with judges / Devpost):**
  https://developer.atlassian.com/console/install/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9?signature=AYABeKT7ShVnvaQsduP%2Bqd3q8voAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBUv7C5lTxxQ%2B%2B8ojJdh0azQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDHeYgt6uQO3Mu3QXSQIBEIA7lh1aQGhYK3yAp6mistVdrad1b8kCQ0rmoTgQYf9saGAY7Z1sj8JiNCzDsof0iclj7jy7Ss2hKcfsNpgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEHzcHs7LlPoVD0jwyseVWJAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMT%2BPxz6pcSArw6mE7AgEQgDupgr4T%2Fs9SK7TnOKF9cqLG8nwU3AtSzykkZDeHJMooKrkZQXzyvURrrp%2FbWMYErw7IrMB2vub6zVxGOAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAdVtdmMO7478FpM7QMl5lfYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAydfRA6Tn%2Be29U%2BEdYCARCAOyhSfk%2BmOsO9vC%2FNiZD7aMlYU66Q83BVJBP1eU1Kn7QoaVi9ALjgeJpdHHR1%2BzGsyYNkz71V5xysShSmAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIYfWRUMn3wEY3daFdJfCIb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLo1OIpKjqQKCJ0PEkT6F6VjlOjdLSF8Gps5aFZxnZf7boNE1uO6jOd%2B5G5Vap9EnKl0gF2x0hal4jEAtbpDjW7dAY%3D&product=jira&product=confluence
- Judging-app Command Center (fresh install, empty state — click *Seed Live FinTech Demo Data* to create the SOP, audit log and 3 tickets):
  https://one-atlas-t3o3e.atlassian.net/wiki/apps/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9/358453f9-5ae0-40d1-a93f-a2ed0671d017/momo-ops-command-center

Note: the original Marketplace-listed app (`677b4e94-…`, v4 with licensing) still shows the same Developer Console restriction — its installation link stays disabled. The judging app is unlicensed and independent (its own Forge storage; the demo data on the original app does not carry over).

## Public repository & submission assets (2026-12-21)

- GitHub repository (public): https://github.com/mimimoneydev/momoops-guardian — README, LICENSE, `docs/`, `code/`, `judging-app/`, `submission/`
- GitHub social preview: set from `docs/social-preview.png` (1280×640; served via repository-images.githubusercontent.com as `twitter:image`, card `summary_large_image`)
- Devpost thumbnail (3:2, 1800×1200): `docs/devpost-thumbnail.png` · YouTube thumbnail (1280×720): `docs/youtube-thumbnail.png`
- Devpost paste-ready submission copy: `submission/DEVPOST_SUBMISSION.md`
- Demo video (published): **https://www.youtube.com/watch?v=ceaHpUWXSiA** · local master `submission/MoMoOps-Guardian-Demo-1080p.mp4` (3:52, transcript + subtitles alongside)
