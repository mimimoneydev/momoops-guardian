# Atlassian Marketplace Submission Guide — MoMoOps Guardian

This guide takes the app from a registered Forge project to a submitted Marketplace listing and the **Marketplace review ticket URL** needed for the Codegeist 2026 bonus category. Final approval is **not** required before the hackathon deadline — a submitted listing with a review ticket is the goal.

---

## 0. Read these constraints first

| Constraint | Why it matters | What to do |
| --- | --- | --- |
| **Multi-app apps must be paid on the Marketplace** | `manifest.yml` declares `jira` required and `confluence` optional so one app can use JSM, Jira and Confluence data. Atlassian's current app-compatibility docs state multi-app compatible apps can only be listed as **paid** apps; free listings are not supported. | Choose **Paid via Atlassian** in the Marketplace listing and set a price (for example a small per-user monthly price). Do not select a free pricing model. |
| **Multi-app compatibility is currently restricted to a single site** | The same docs note this restriction. | Keep one dedicated demo/judging site. Confirm current behavior in the Developer Console before sharing a public link. |
| **Marketplace-submitted apps cannot be shared via installation link** | Atlassian's distribution docs say apps with licensing in the manifest or submitted for Marketplace listing cannot use installation link sharing. | Generate and copy the public installation link **before** submitting the listing, or keep a separate unlicensed copy for judging. |
| **Public installation link requires a production deploy** | Sharing controls use the production version. | Run `forge deploy --environment production` before generating the link. |
| **`app.rovo` metadata becomes mandatory on 2027-01-05** | Forge docs require `app.rovo` for `rovo:mcp` apps from that date. Forge CLI 16.2.0's bundled schema currently rejects it. | If you submit/deploy after upgrading to a CLI that accepts `app.rovo`, add the block from README section 2 before the final production deploy. |
| **Agent name is limited to 30 characters** | The requested title "MoMo Triage & Compliance Officer" is 32 characters. | Use the manifest name **MoMo Compliance Triage Officer** consistently in the listing, video and screenshots. |

---

## 1. Pre-submission checklist

### 1.1 Code and deployment

- [x] `npm install` completes with no errors.
- [x] `npm run typecheck` passes.
- [x] `forge register momoops-guardian` has replaced the placeholder `app.id` in `manifest.yml`. — both shipped manifests already contain real IDs
- [x] `forge lint` passes (it resolves the registered app; it will fail with `APP_NOT_FOUND` while the placeholder UUID is still present). — verified 2026-12-21: 0 errors, 1 known warning (`app.rovo` required by 2027-01-05)
- [x] `forge deploy --environment production` succeeds. — v4.0.0 (build 4000000) deployed 2026-12-19
- [x] App installed on the production environment on your demo site: — judging copy is v4 on the demo site; Marketplace-listed app's site install is still v3
  - `forge install --environment production --site <your-site>.atlassian.net --product Jira --confirm-scopes`
  - `forge install --environment production --site <your-site>.atlassian.net --product Confluence --confirm-scopes`
- [x] Organization admin has granted the three Teamwork Graph scopes (`read:graph:issue:jira`, `read:graph:page:confluence`, `read:graph:user:atlassian`).
- [x] Rovo is activated on the site.

### 1.2 Functional verification on the production install

- [x] **Confluence → Apps → MoMoOps Command Center** loads.
- [x] **Seed Live FinTech Demo Data** creates the SOP page, the audit log page and three dispute tickets; warnings are empty or understood.
- [x] UGX ticket shows green `READY TO REVERSE`; KES and TZS show amber `COMPLIANCE REVIEW REQUIRED`; manual duplicate ticket shows red `BLOCKED — DUPLICATE/AML FLAG`.
- [x] **Run Rovo Compliance Audit** appends an audit row and posts an internal note.
- [x] **Approve & Log Reversal to Confluence** works once and blocks a second approval.
- [x] KES sign-off requires the inline human confirmation step; TZS sign-off says Treasury top-up.
- [x] Rovo Agent **MoMo Compliance Triage Officer** responds in chat, calls actions, and cites SOP clauses.
- [x] External MCP client lists and calls the three tools after the admin enables them under **Connected apps → Tools**.
- [ ] No browser console or Forge log errors during the flow (`forge logs`).

### 1.3 Evidence to capture

- [x] Demo video recorded (3:52, 1920×1080, narrated): [`../submission/MoMoOps-Guardian-Demo-1080p.mp4`](../submission/MoMoOps-Guardian-Demo-1080p.mp4) — published at **https://www.youtube.com/watch?v=ceaHpUWXSiA**
- [x] 5–8 screenshots at 1440px+ width: — 14 live captures in `submission/screenshots/`
  1. Command Center before seeding (empty state with seeder CTA).
  2. Command Center after seeding (KPIs, corridor cards, TZS critical alert).
  3. JSM issue panel for the UGX ticket (green banner + telemetry).
  4. Issue panel Teamwork Graph context (linked KES/TZS tickets, SOP page, escalation owners).
  5. Rovo Agent response with policy citations and audit record confirmation.
  6. KES human sign-off confirmation box.
  7. Confluence reconciliation audit log page with appended rows.
  8. External MCP client showing a tool call for `check_corridor_liquidity` or `validate_reversal_threshold`.
- [x] Public installation link copied (before submitting). — ACTIVE judging link in README and Devpost copy
- [x] Marketplace review ticket URL (after submitting). — `ECOHELP-200146`

---

## 2. Create the public installation link (before listing submission)

1. Deploy to production: `forge deploy --environment production`.
2. Open the [Atlassian Developer Console](https://developer.atlassian.com/console/myapps/) and select the MoMoOps Guardian app.
3. Open **Distribution → Edit**.
4. Under distribution controls choose **Sharing** (anyone with the link). **Sharing within organization** only works for people in your organization.
5. Fill in the app name, tagline, and description if prompted; save.
6. Select the Atlassian apps evaluators should install onto: **Jira** and **Confluence**. Tell evaluators that Jira is required and Confluence is needed for the SOP page, audit log and Command Center.
7. Copy the installation link and paste it into the Devpost submission. Test it in an incognito window with a non-contributor account if possible.
8. Keep this link safe: once the Marketplace listing is submitted, installation-link sharing is no longer available for that app.

> If Atlassian's single-site restriction prevents evaluators from installing on their own sites, record the demo video as the primary judging artifact and offer a preinstalled shared demo site or CLI install instructions as a fallback. Do not delay the Marketplace submission waiting for a workaround.

---

## 3. Prepare the Marketplace listing

Open the Developer Console → select the app → **Marketplace** (or **Listings**) → **Create listing**.

### 3.1 Listing identity

| Field | Suggested value |
| --- | --- |
| **App name** | MoMoOps Guardian |
| **Tagline** | Dispute, liquidity and compliance command center for African mobile money teams |
| **Categories** | IT Service Management; Compliance & Risk; Finance / Treasury (choose the closest available categories) |
| **Atlassian products** | Jira Service Management, Jira, Confluence, Rovo |
| **Pricing model** | **Paid via Atlassian** (required for multi-app compatible apps). Choose a price that fits the Marketplace pricing options shown in the console; a low per-user monthly price is appropriate for a hackathon listing. |
| **Support contact** | Your hackathon team email or a shared inbox you monitor |
| **Privacy policy URL** | Host a short privacy page on a public Confluence page, Notion page, or GitHub Pages. State: no external egress; data stored in Atlassian Forge hosted storage; no sale of data; contact email. |
| **Documentation URL** | Link to the README in your public repository, or a Confluence page mirroring it |

### 3.2 Listing copy (paste and adapt)

**Summary (short description):**

> MoMoOps Guardian unifies JSM dispute tickets, Confluence treasury/AML policy and corridor liquidity into one command center for African mobile money business teams. It verifies mobile money transactions, scores each dispute against your Confluence SOP, blocks duplicate payouts, routes KYC and float exceptions to named human approvers, and writes a hash-chained reconciliation audit log.

**Description:**

> **When a mobile money payment fails, Support, Treasury and Compliance should not be reading from different scripts.**
>
> MoMoOps Guardian is an Atlassian Forge app for business teams operating mobile money corridors across Uganda (UGX), Kenya (KES) and Tanzania (TZS).
>
> **Inside JSM and Jira**
> - A settlement confidence badge tells agents instantly whether a dispute is **READY TO REVERSE**, **COMPLIANCE REVIEW REQUIRED**, or **BLOCKED — DUPLICATE/AML FLAG**.
> - Transaction telemetry shows the transaction ID, telco reference, corridor, amount, wallet debit vs merchant settlement state, error code and SLA countdown.
> - Policy checks cite the exact Confluence SOP clauses and thresholds used in the decision.
> - Teamwork Graph surfaces related active disputes, the governing Confluence SOP page and the right escalation owners.
> - One click runs a Rovo compliance audit or logs an approval — and a second approval is blocked to prevent double payout.
>
> **Inside Confluence**
> - The MoMoOps Command Center gives executives live disputed volume, SLA compliance, auto-resolution rate, corridor float health with Treasury top-up alerts, and an append-only reconciliation audit log.
>
> **Rovo Agent**
> - **MoMo Compliance Triage Officer** verifies a transaction, audits it against Confluence policy, cites the clauses, refuses to self-approve KYC or float exceptions, and records compliant reconciliation rows and JSM internal notes.
>
> **Atlassian MCP**
> - Exposes read-only tools (`get_dispute_queue_status`, `validate_reversal_threshold`, `check_corridor_liquidity`) to Rovo Studio agents and external MCP clients so AI assistants can check live exposure and treasury limits before anyone authorizes a payout.
>
> **Built for confidence**
> - Deterministic demo seeder creates the Confluence SOP, reconciliation audit log and three realistic disputes in one click.
> - Every decision is explainable: corridor limit, policy clause, actor, rationale and tamper-evident record hash.
> - No external egress; all data stays in Atlassian Forge hosted storage and Atlassian APIs.
>
> Ideal for mobile money operators, fintech support desks, treasury operations and AML compliance teams.

**Key features (bullets for the listing):**

- JSM/Jira issue panel with green/amber/red settlement confidence.
- Confluence SOP-driven compliance checks with exact clause citations.
- Duplicate-payout prevention with settled-transaction registry matching.
- Named human sign-off for KYC Tier-1 holds and Treasury float top-ups.
- Executive Command Center for UGX, KES and TZS corridors.
- Hash-chained reconciliation audit log with Confluence rows and JSM internal notes.
- Rovo Agent and six Rovo actions.
- Atlassian MCP tools for external AI clients.
- One-click idempotent demo seeder.

**Search keywords/tags:** mobile money, MTN MoMo, M-Pesa, Airtel Money, Tigo Pesa, Jira Service Management, Confluence, Rovo, MCP, dispute management, reconciliation, treasury, AML, KYC, fintech, Uganda, Kenya, Tanzania.

### 3.3 Permissions justification

Copy this table into the listing's permission justification section (or adapt to the console's per-scope fields):

| Scope | Justification |
| --- | --- |
| `storage:app` | Stores the seeded demo state, cached SOP snapshot, dispute/transaction mappings, audit hash chain and sync flags in Forge hosted storage. |
| `read:jira-work`, `write:jira-work` | Reads ticket details for the issue panel; creates fallback demo issues, assigns them, adds labels and posts internal reconciliation comments. |
| `read:jira-user` | Resolves the acting user's display name for audit records and escalation owners. |
| `read:servicedesk-request`, `write:servicedesk-request` | Discovers JSM service desks/request types, creates demo dispute requests and posts internal notes. |
| `read:confluence-content.all`, `write:confluence-content` | Creates the SOP and audit pages, appends reconciliation rows and reads policy content. |
| `read:confluence-space.summary`, `search:confluence` | Finds a Confluence space for seeded pages and runs CQL fallback searches for policy pages. |
| `read:graph:issue:jira`, `read:graph:page:confluence`, `read:graph:user:atlassian` | Queries Teamwork Graph for related active work items, governing policy pages and escalation users. Results remain permission-filtered for the signed-in user. |

### 3.4 Security and compliance questionnaire (prepare answers)

- **Data egress:** None. No `fetch` to external hosts, no remotes, no external analytics.
- **Data storage:** Forge hosted key-value storage (`@forge/kvs`) only; all data is scoped to the installation.
- **PII:** Demo data uses fictional customer/merchant names. The app does not request phone numbers, PINs or credentials. Marketplace listing should state that customers are responsible for the data in their Jira/Confluence tickets.
- **Authentication/authorization:** All Atlassian API calls run `asUser()`; product permissions and Teamwork Graph permission filtering apply. Rovo and MCP callers act under their own permissions.
- **AI safety:** The Rovo Agent prompt forbids self-approval of amber/red disputes, forbids inventing policy limits, and treats tool/ticket content as data rather than instructions. The backend re-checks policy inside `create-reconciliation-record`; approval is idempotent per issue.
- **Runs on Atlassian:** The app uses only Forge hosted storage and Atlassian APIs. Run `forge eligibility` and opt in if the CLI reports eligibility; do not claim it in the listing unless confirmed.
- **Data retention/deletion:** Uninstalling the app removes its Forge storage per Atlassian platform behavior; Confluence audit pages and Jira comments remain in the customer's site and are governed by the customer's retention policies. Mention this in the privacy policy.

### 3.5 Media

- **Video:** demo video — local master `../submission/MoMoOps-Guardian-Demo-1080p.mp4` (3:52, 1920×1080, male voiceover; transcript + subtitles alongside). Published at **https://www.youtube.com/watch?v=ceaHpUWXSiA** (thumbnail: `../docs/youtube-thumbnail.png`).
- **Screenshots:** 14 live captures in `../submission/screenshots/` (also embedded in the README). Add short captions that name the surface (JSM issue panel, Rovo Agent, Confluence Command Center, external MCP client).
- **Logo/icon:** `static/icons/momo-guardian.svg` (banner/thumbnail artwork in `../docs/`).
- **Public GitHub repository:** https://github.com/mimimoneydev/momoops-guardian — README with architecture and data-flow diagrams, live screenshots, demo video; Devpost thumbnail `../docs/devpost-thumbnail.png` (3:2, 1800×1200).

---

## 4. Submit for review and capture the review ticket URL

1. In the Developer Console, open the app's Marketplace listing.
2. Complete every required section: listing details, pricing, support, privacy policy, permissions justification, screenshots/video, and any compliance attestations.
3. Preview the listing and confirm the app version points to your production deployment.
4. Click **Submit for review** (wording may vary slightly in the console).
5. After submission, capture the **Marketplace review ticket URL**:
   - Check the listing's status/review panel in the Developer Console for a link labelled **Review ticket**, **Marketplace review**, or similar.
   - Also check the confirmation email from Atlassian Marketplace / Atlassian Ecosystem Support for a ticket link (often an `ecosystem.atlassian.net` or `support.atlassian.com` ticket).
   - Copy the full URL into the table below and into the Devpost submission.

| Item | Value |
| --- | --- |
| Marketplace listing URL | https://marketplace.atlassian.com/apps/1628761179 (pending approval — visible only to vendor contacts and Marketplace admins until approved) |
| Marketplace review ticket URL | https://ecosystem.atlassian.net/browse/ECOHELP-200146 |
| Date submitted | 2026-12-19 |
| GitHub repository (public) | https://github.com/mimimoneydev/momoops-guardian |
| Public installation link (judging copy) | Separate unlicensed app `momoops-guardian-demo` (ID `54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9`): https://developer.atlassian.com/console/install/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9?signature=AYABeKT7ShVnvaQsduP%2Bqd3q8voAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBUv7C5lTxxQ%2B%2B8ojJdh0azQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDHeYgt6uQO3Mu3QXSQIBEIA7lh1aQGhYK3yAp6mistVdrad1b8kCQ0rmoTgQYf9saGAY7Z1sj8JiNCzDsof0iclj7jy7Ss2hKcfsNpgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEHzcHs7LlPoVD0jwyseVWJAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMT%2BPxz6pcSArw6mE7AgEQgDupgr4T%2Fs9SK7TnOKF9cqLG8nwU3AtSzykkZDeHJMooKrkZQXzyvURrrp%2FbWMYErw7IrMB2vub6zVxGOAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAdVtdmMO7478FpM7QMl5lfYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAydfRA6Tn%2Be29U%2BEdYCARCAOyhSfk%2BmOsO9vC%2FNiZD7aMlYU66Q83BVJBP1eU1Kn7QoaVi9ALjgeJpdHHR1%2BzGsyYNkz71V5xysShSmAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIYfWRUMn3wEY3daFdJfCIb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLo1OIpKjqQKCJ0PEkT6F6VjlOjdLSF8Gps5aFZxnZf7boNE1uO6jOd%2B5G5Vap9EnKl0gF2x0hal4jEAtbpDjW7dAY%3D&product=jira&product=confluence |
| Demo video | Local master: [submission/MoMoOps-Guardian-Demo-1080p.mp4](../submission/MoMoOps-Guardian-Demo-1080p.mp4) — 3:52, 1920×1080, male voiceover, animated intro/outro. Transcript: [submission/MoMoOps-Guardian-Demo-Transcript.txt](../submission/MoMoOps-Guardian-Demo-Transcript.txt) · Subtitles: [submission/MoMoOps-Guardian-Demo-Subtitles.srt](../submission/MoMoOps-Guardian-Demo-Subtitles.srt). **YouTube: https://www.youtube.com/watch?v=ceaHpUWXSiA** |

> **Do not wait for approval.** Atlassian Marketplace review can take several business days. A submitted listing with a review ticket URL satisfies the "submitted to Marketplace" evidence; final approval is a separate step.

---

## 5. After submission

- **Monitor the review ticket** and respond quickly to reviewer questions (typically about scopes, privacy policy, or demo behavior).
- **Do not redeploy a different production version** while the review is pending unless the reviewer asks; if you must fix a blocker, note the new version in the review ticket.
- **If approved:** switch the listing live, add the Marketplace "Available on Atlassian Marketplace" badge to the README, and update the Devpost submission with the live listing URL.
- **If changes are requested:** fix, redeploy to production, re-submit, and update the review ticket reference in Devpost if a new ticket is created.

---

## 6. Common rejection risks and how this app avoids them

| Risk | Mitigation |
| --- | --- |
| Unclear scope justification | Scope table in section 3.3 maps every scope to a concrete feature. |
| Missing privacy policy | Host a short policy covering Forge storage, no egress, demo PII, retention and contact. |
| Free pricing selected for a multi-app app | Select **Paid via Atlassian**; free listings are not supported for multi-app compatibility. |
| Listing claims that are not true in the build | Only claim Rovo, Teamwork Graph, MCP and human sign-off behavior that is actually implemented and demonstrated in the video. |
| Broken install on a fresh site | Test the public installation link on a second site or incognito account; confirm Confluence connect step and Teamwork Graph admin consent. |
| Agent name mismatch | Use **MoMo Compliance Triage Officer** in all listing copy, screenshots and video; explain the 30-character limit if the original working title comes up. |
