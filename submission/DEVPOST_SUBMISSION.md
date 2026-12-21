# Devpost submission — MoMoOps Guardian (paste-ready)

> Copy each block into the matching Devpost field. Everything is final, including the
> published demo video: **https://www.youtube.com/watch?v=ceaHpUWXSiA**
> (thumbnail: `docs/youtube-thumbnail.png`).
> Devpost itself is behind a login + Cloudflare check, so the form has to be
> submitted from your browser — this file is the copy to paste from.

**Public GitHub repository:** https://github.com/mimimoneydev/momoops-guardian

---

## Project name

MoMoOps Guardian

## Elevator pitch (one line)

**MoMoOps Guardian turns a stuck mobile-money payment into one controlled, auditable decision — deterministic policy, named human sign-off and a hash-chained audit trail, inside Jira Service Management and Confluence.**

## Tagline

Build with context. Ship with confidence.

## Category

Apps for Business Teams

I'm submitting into **Apps for Business Teams**. MoMoOps Guardian is for the people who actually have to deal with a failed mobile-money payment: support agents in Jira Service Management, treasury staff watching corridor float, and compliance officers reading the SOP in Confluence. None of them needs another dashboard to look at. They need the ticket, the policy clause and the context in front of them at the moment they have to decide.

The category description says "give business teams the context to act decisively" — that's exactly what the panel does. It puts the confidence badge, transaction telemetry, SOP citations and Teamwork Graph context on the issue, and it puts KPIs, corridor health and the audit log on a Confluence page for the people running the business.

I did consider Apps for Specialized Industries, because mobile money is a finance domain with its own rules. But the app is used across teams inside a fintech — support, finance, legal and compliance — rather than by one kind of specialist, and it's built around the context those teams share. That's why I picked this track.

## Why this track (Apps for Business Teams)

I chose Apps for Business Teams because a stuck mobile-money payment is a business process problem, not a coding problem. Support has the ticket, treasury has the float numbers, and compliance has the SOP and the KYC rules. Each team can see its own piece, but nobody sees the whole thing at the moment they need to decide whether it's safe to refund someone.

That's the situation the app is built for. The JSM panel gives a support agent the transaction telemetry, the policy clause and the confidence badge without leaving the issue. The Command Center gives treasury the corridor health and the top-up alert. Compliance gets named human sign-off and a versioned audit trail. All of it lives in Jira and Confluence, which is where those teams already work.

I could have gone into Specialized Industries because mobile money is a finance domain. I decided against it because the value here isn't niche domain knowledge — it's giving three different business teams the same context at the same time. The Business Teams description mentions finance, support and legal, and those are exactly the people using this app.

## Bonus prizes to select

I'm going with **Best app with Atlassian MCP**.

I thought about all four. The Rovo agent is the part I'm proudest of, and the Marketplace listing is submitted with a review ticket, but those are crowded categories — Rovo is the headline theme of this hackathon and plenty of teams will have an agent, and a lot of entrants will have a listing. MCP is newer, and I think fewer projects will have a server that actually works from an outside client.

Mine does. I exposed three read-only tools through the `rovo:mcp` module — queue status, reversal threshold and corridor liquidity — and connected Claude Code and an MCP CLI client to `https://mcp.atlassian.com/forge/<appId>` with OAuth. I captured the `tools/list` response and the actual JSON for TZS liquidity (CRITICAL, 46%, shortfall TZS 217,600,000) and a UGX 1,250,000 timeout that comes back as not permitted for automated reversal. It's in the demo video too, at 02:41.

The tools are safe for judges to try: they're all GET actions, so nobody can accidentally move money while testing. And they call the same policy engine as the panel, so the answers match what the app shows. That's a bonus entry that's easy to verify and hard to mistake for a stub.

(One submission can win at most one category prize + one bonus prize.)

## Marketplace listing (supporting evidence)

Submitted for listing on 19 Dec 2026 — **pending Atlassian approval**:

- Listing: https://marketplace.atlassian.com/apps/1628761179
- Marketplace review ticket: https://ecosystem.atlassian.net/browse/ECOHELP-200146
- Version 4.0.0 (build 4000000), PUBLIC · **Paid via Atlassian** · EULA: Bonterms Standard End User Agreement
- Listed app ID: `ari:cloud:ecosystem::app/677b4e94-bfb7-4fa6-a07d-d79824284765`
- A separate unlicensed copy (`momoops-guardian-demo`) was registered for judging so the installation link below stays valid.

## Bonus Prize URL

https://github.com/mimimoneydev/momoops-guardian/blob/main/code/src/mcp/mcpServer.ts

That's the MCP server implementation for the three read-only tools. The external client test is in `submission/screenshots/12-mcp-external-client.png` and in the demo video at 02:41–03:13. The Marketplace review ticket (https://ecosystem.atlassian.net/browse/ECOHELP-200146) is separate supporting evidence of the submitted listing, not the selected bonus.

## Best Marketplace published app Bonus Prize URL (supporting evidence)

https://ecosystem.atlassian.net/browse/ECOHELP-200146

That's the Atlassian Marketplace review ticket for MoMoOps Guardian, submitted on 19 Dec 2026. The listing itself is at https://marketplace.atlassian.com/apps/1628761179, but it's still pending approval and only visible to vendor contacts and Marketplace admins, so the ticket is the reliable proof of submission right now.

## Installation link for judges

```text
https://developer.atlassian.com/console/install/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9?signature=AYABeKT7ShVnvaQsduP%2Bqd3q8voAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBUv7C5lTxxQ%2B%2B8ojJdh0azQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDHeYgt6uQO3Mu3QXSQIBEIA7lh1aQGhYK3yAp6mistVdrad1b8kCQ0rmoTgQYf9saGAY7Z1sj8JiNCzDsof0iclj7jy7Ss2hKcfsNpgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEHzcHs7LlPoVD0jwyseVWJAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMT%2BPxz6pcSArw6mE7AgEQgDupgr4T%2Fs9SK7TnOKF9cqLG8nwU3AtSzykkZDeHJMooKrkZQXzyvURrrp%2FbWMYErw7IrMB2vub6zVxGOAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAdVtdmMO7478FpM7QMl5lfYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAydfRA6Tn%2Be29U%2BEdYCARCAOyhSfk%2BmOsO9vC%2FNiZD7aMlYU66Q83BVJBP1eU1Kn7QoaVi9ALjgeJpdHHR1%2BzGsyYNkz71V5xysShSmAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIYfWRUMn3wEY3daFdJfCIb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLo1OIpKjqQKCJ0PEkT6F6VjlOjdLSF8Gps5aFZxnZf7boNE1uO6jOd%2B5G5Vap9EnKl0gF2x0hal4jEAtbpDjW7dAY%3D&product=jira&product=confluence
```

This link installs the unlicensed judging build **`momoops-guardian-demo`** onto your own Atlassian site. It installs into **Jira (required)** and **Confluence (optional — enables the SOP page, the reconciliation audit log and the Command Center)**. Sign in as a site admin, open the link, choose your site, review the scopes and click Install.

Prefer not to install? The preinstalled demo site is already seeded:
**https://one-atlas-t3o3e.atlassian.net/wiki/apps/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9/358453f9-5ae0-40d1-a93f-a2ed0671d017/momo-ops-command-center**

## Source code (GitHub)

```text
https://github.com/mimimoneydev/momoops-guardian
```

Public repository with the Forge app source (`code/`), the unlicensed judging twin (`judging-app/`), the README with architecture and data-flow diagrams, 14 live screenshots, the 3:52 demo video (transcript + subtitles) and the Devpost/YouTube thumbnails.

## App ID (Developer Console)

The app the judges install is `momoops-guardian-demo`, and its app ID is `ari:cloud:ecosystem::app/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9`. I found it in the Developer Console at developer.atlassian.com/console/myapps → MoMoOps Guardian demo → Overview; it's also the first `id:` line in `judging-app/manifest.yml`. That's the ID that matches the installation link above, so it's the one to use for testing.

I submitted a separate licensed build to the Marketplace as well. Its ID is `ari:cloud:ecosystem::app/677b4e94-bfb7-4fa6-a07d-d79824284765` (the first `id:` in `code/manifest.yml`). Atlassian disables installation-link sharing once a licensed app is submitted, so judges should install the unlicensed copy. The listing itself is at https://marketplace.atlassian.com/apps/1628761179.

## Public YouTube video

https://www.youtube.com/watch?v=ceaHpUWXSiA

## Built with

Atlassian Forge, UI Kit 2 (`@forge/react`), TypeScript, React 18, Node.js 22, `@forge/api`, `@forge/kvs`, `@forge/resolver`, `@forge/bridge`, Rovo Agent (`rovo:agent`), Atlassian MCP (`rovo:mcp`), Teamwork Graph (curated GraphQL + Jira JQL / Confluence CQL fallback), Jira Service Management REST API, Jira REST API, Confluence REST API, SHA-256 hash-chained audit log, HTML/CSS diagrams, ffmpeg + edge-tts (demo video).

## Inspiration

I started this with a question I kept hearing from support teams: a customer pays into mobile money, the merchant never gets the money, and nobody can say for sure whether it's safe to refund. In Uganda, Kenya and Tanzania the ticket sits in Jira Service Management. The corridor limits and KYC rules live in a Confluence page. Treasury has the float numbers somewhere else. Everyone has a piece of the answer, and the customer is still waiting.

When I read the Codegeist theme — Build with context. Ship with confidence — I realised the context was already there. It was just spread across three tools. What I wanted was one screen that says: here's the transaction, here's the rule, here's who has to sign off. And I did not want an AI that quietly approves refunds. In a business that moves real money, that would be the wrong kind of clever.

## What it does

MoMoOps Guardian is a Forge app with two surfaces. In a Jira or JSM issue, the MoMoOps Guardian panel shows a confidence badge — green, amber or red — plus the transaction telemetry: amount, telco reference, whether the wallet was debited, whether the merchant was settled, SLA countdown. Under that it runs Rovo policy checks against the Confluence SOP and quotes the exact clause for each one. SOP-4.1 for a telco timeout under the limit, SOP-4.2 and SOP-6.2 for a KYC Tier-1 hold, SOP-5.1 for a settled duplicate. Teamwork Graph adds the related disputes, the policy page and the people to escalate to.

The green path is one click: run the audit, then approve and log the reversal. It writes an audit row and a Jira note, and the approve button turns into "Reversal Already Logged" — a second approval is refused. One dispute, one payout. Amber is deliberately not one click: a named compliance officer or treasury approver has to confirm in the panel.

The Confluence Command Center is the other half. It shows open disputes, disputed volume, SLA compliance, corridor float health — TZS is at 46% in the demo, which triggers a Treasury top-up alert — and the hash-chained reconciliation log. I also exposed three read-only tools through Atlassian MCP so Claude Code or Cursor can check corridor liquidity or test a reversal threshold before anyone tries to approve anything.

## How we built it

It's a Forge app end to end. The two frontends are UI Kit 2 screens written in TSX — issue-panel.tsx and command-center.tsx — and they talk to five resolver handlers. Everything interesting lives in momoEngine.ts: the idempotent seeder, the deterministic assessment, the approval flow and the SHA-256 hash chain. I kept that engine free of UI concerns so the panel, the Command Center, the Rovo actions and the MCP tools all call the same code.

There are six Rovo actions behind the MoMo Compliance Triage Officer and three tools behind rovo:mcp. I added a server-side policy re-check inside create-reconciliation-record rather than trusting what the agent or an external client asks for. The agent can audit and escalate; it cannot approve an amber case or pay a duplicate.

The seeder creates the SOP, the audit page and three disputes in one click. I ran the whole thing against a real Jira and Confluence site, including Rovo chat and an external MCP client with OAuth, and recorded the demo there rather than against a mock. That's why the ticket keys and hash prefixes in the video are real ones.

## Challenges we ran into

The multi-app setup was the first headache. I wanted Jira Service Management and Confluence in one app, which means Jira is required and Confluence is optional. Atlassian currently allows that only as a paid listing on a single site, and once I enabled licensing and submitted the listing, the Developer Console switched off installation-link sharing. I got around it by registering a separate unlicensed copy for the judges. It's the same code with its own storage, which also means the demo data on the two builds is different. I should have worked that out before submission; I lost a day to it.

Teamwork Graph was the second. A fresh site takes a while to index, and the scopes are per object type now rather than the old read:graph:jira style. I made graph enrichment optional and kept a Jira JQL plus Confluence CQL fallback behind it, so the panel still shows linked tickets and the SOP when the graph is empty.

The manifest had its own small traps: the module key is action, not rovo:action; the agent name is capped at 30 characters, which is why it's called MoMo Compliance Triage Officer; and app.rovo metadata is coming in January 2027 but the CLI I'm on still rejects it. I also had to stop the agent from being talked into approving an amber case. That one needed a server-side check. A line in the prompt wasn't enough.

## Accomplishments that we're proud of

The bit I like most is that the guardrails hold when the agent is involved. I asked the MoMo Compliance Triage Officer to approve a KES 185,000 KYC hold in the live chat. It cited SOP-4.2 and SOP-6.2, said a named human had to sign off, and wrote an audit record with the hash. I then did the sign-off myself in the JSM panel. That's the behaviour I set out to build.

I got the same engine working over MCP with an external client too: TZS came back as CRITICAL at 46% coverage with a 217.6 million shilling shortfall, and a UGX 1.25 million timeout was correctly refused for automated reversal. Getting the panel, the graph, the agent, the audit log and the MCP tools to agree on one decision took most of the work.

Submitting the Marketplace listing and recording the whole thing on a real site were the two things I wanted to walk away with. The listing is at 1628761179 and the review ticket is ECOHELP-200146.

## What we learned

Policy checks belong on the server. I knew that going in, but building the agent made it real: a language model is very good at sounding confident about a number it didn't check. The backend re-checks every assessment now, and the MCP tools are read-only for the same reason.

I also learned to treat Atlassian's distribution rules as part of the design, not paperwork at the end. The paid-listing requirement, the single-site limit and the install-link restriction all changed what I shipped.

One more thing: fallback paths are worth the extra code. Graph indexing, a missing Confluence connection, a declined scope — any of those could have killed the demo. With the JQL/CQL and cached-SOP fallbacks, the app just tells you which source it used and keeps going.

## What's next for MoMoOps Guardian

First, the Personal Data Reporting API. The listing says the app stores personal data because audit records keep the approver's name, so that needs to be in place before the Marketplace review asks for it. I'd rather do that than let it block approval.

After that I want corridor limits and providers to be editable from a settings page instead of living in a TypeScript module. More corridors would be next — Airtel Money and Tigo Pesa adapters, then maybe a SACCO corridor — followed by payout integrations that still have to go through the same create-reconciliation-record guardrails. I'd also like the graph to assign the named approver automatically instead of just showing who to escalate to.

## Experience building with Forge

What worked well was how quickly the core idea turned into something I could actually test. UI Kit 2 gave me two real surfaces — the JSM panel and the Confluence Command Center — without building a frontend from scratch. I put the policy logic in plain TypeScript functions and let five resolvers call them, so the same engine served the panel, the Rovo actions and the MCP tools. `@forge/kvs` was straightforward for seed state and the hash chain, and `api.asUser()` meant I didn't have to invent a permissions model: whatever the signed-in user could see, the app could see. Deploy and install went smoothly once the app was registered — Jira first, Confluence connected on the same site.

The frustrating bits were mostly at the edges. The Rovo module names caught me out: the manifest key is `action`, not `rovo:action`. The agent name had to be trimmed to 30 characters. I hit an `app.rovo` warning that the CLI I'm on still rejects, even though the docs say it becomes required next year. Teamwork Graph scopes are per object type now, and a fresh site needs time to index, so I ended up building a JQL/CQL fallback. The biggest surprise was the installation link — once I enabled licensing and submitted the listing, the Developer Console switched off link sharing. I fixed it by registering a separate unlicensed copy for the judges, but I wish I'd known that on day one.

What I'd improve is the documentation around Rovo/MCP metadata and the install-link rules. The CLI and the docs don't quite agree on `app.rovo`, and the distribution restriction sits in a different section from the Rovo guides. A local KVS emulator would have helped too; I wrote a small in-memory harness to test the audit logic before deploying.

## How it meets the main technology requirement

MoMoOps Guardian is built as an Atlassian Forge app. There's no separate backend or hosted service — the app code runs on Forge functions, the data lives in Forge KVS, and both user interfaces are UI Kit 2 screens running inside Atlassian products.

Here's what each product does in the project:

- **Jira Service Management** is the main surface. The MoMoOps Guardian issue panel sits on a dispute ticket and shows the confidence badge, transaction telemetry, policy checks, graph context and the action buttons. I used the JSM request APIs to create the three seeded disputes and to post internal notes on them.
- **Jira** is the required app for the install. The panel works on ordinary Jira issues too, and the Jira REST API supplies issue details, status, labels and comments. The duplicate-payout test is a normal Jira ticket.
- **Confluence** holds the policy and the evidence. The one-click seeder creates the *East Africa Mobile Money Reversal & AML SOP 2026* page and the reconciliation audit log page. The Command Center is a Confluence global page, and I append audit rows through the Confluence API so the log is versioned as well as hash-chained in Forge storage.
- **Teamwork Graph** supplies the context around a dispute — related tickets, the governing policy page and the escalation owners. I query it through curated GraphQL. When a new site hasn't indexed yet, or the graph scopes aren't granted, the app falls back to Jira JQL and Confluence CQL and shows which source it used.
- **Rovo** is the **MoMo Compliance Triage Officer** (`rovo:agent`). It runs six `action` modules — verify transaction, audit against the SOP, create a reconciliation record, queue status, threshold check, corridor liquidity. It audits, cites clauses and escalates amber cases, but it can't approve them. The panel also opens Rovo chat with a pre-filled prompt.
- **Atlassian MCP** (`rovo:mcp`) exposes three of those actions as read-only tools at the Forge-hosted endpoint. I connected an external MCP client with OAuth to check corridor liquidity and validate reversal thresholds.
- **UI Kit 2** (`@forge/react`) renders the issue panel and Command Center, and **Forge KVS** stores the seed state, policy snapshot, transactions and the hash-chained audit records.

I didn't use Bitbucket — the app has no code-repository integration. Every Atlassian API call runs with `api.asUser()`, so product permissions apply and no external service or data store is involved.

## Testing instructions or credentials the judges need

There are no credentials to enter and no accounts to create. The demo data is generated by one click, and everything runs inside your own Atlassian site.

1. **Install the app.** Open this link while signed in as a site admin: https://developer.atlassian.com/console/install/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9?signature=AYABeKT7ShVnvaQsduP%2Bqd3q8voAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBUv7C5lTxxQ%2B%2B8ojJdh0azQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDHeYgt6uQO3Mu3QXSQIBEIA7lh1aQGhYK3yAp6mistVdrad1b8kCQ0rmoTgQYf9saGAY7Z1sj8JiNCzDsof0iclj7jy7Ss2hKcfsNpgAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEHzcHs7LlPoVD0jwyseVWJAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMT%2BPxz6pcSArw6mE7AgEQgDupgr4T%2Fs9SK7TnOKF9cqLG8nwU3AtSzykkZDeHJMooKrkZQXzyvURrrp%2FbWMYErw7IrMB2vub6zVxGOAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAdVtdmMO7478FpM7QMl5lfYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAydfRA6Tn%2Be29U%2BEdYCARCAOyhSfk%2BmOsO9vC%2FNiZD7aMlYU66Q83BVJBP1eU1Kn7QoaVi9ALjgeJpdHHR1%2BzGsyYNkz71V5xysShSmAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIYfWRUMn3wEY3daFdJfCIb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLo1OIpKjqQKCJ0PEkT6F6VjlOjdLSF8Gps5aFZxnZf7boNE1uO6jOd%2B5G5Vap9EnKl0gF2x0hal4jEAtbpDjW7dAY%3D&product=jira&product=confluence Choose your site, review the scopes and click Install. Jira is required; Confluence is optional but needed for the SOP page, the reconciliation audit log and the Command Center. I installed both on my demo site.

2. **Permissions.** Approve the Jira/JSM and Confluence scopes during install. The three Teamwork Graph scopes need an organization admin. If your organization won't grant them, the app notices and falls back to Jira JQL and Confluence CQL — the only visible change is a "Jira + Confluence fallback" badge in the panel. Rovo needs to be active on the site for the agent test.

3. **Seed the demo.** Go to **Confluence → Apps → MoMoOps Command Center** and click **Seed Live FinTech Demo Data**. That creates the SOP page, the audit log page and three disputes. It's idempotent, so clicking it again won't duplicate anything. If you'd rather not install at all, the app is already running on my preinstalled demo site: https://one-atlas-t3o3e.atlassian.net/wiki/apps/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9/358453f9-5ae0-40d1-a93f-a2ed0671d017/momo-ops-command-center

4. **Green path.** Open the UGX ticket and add the **MoMoOps Guardian** panel from the Apps menu. The banner should read **READY TO REVERSE**, with telemetry and Rovo checks citing SOP-4.1 / SOP-5.1 / SOP-6.1. Click **Run Rovo Compliance Audit**, then **Approve & Log Reversal to Confluence**. An audit row, a Confluence row and a Jira note appear, and the approve button changes to **Reversal Already Logged** — a second approval is refused.

5. **Amber paths.** On the KES ticket, click **Review & Sign Off Reversal → Confirm Compliance Sign-Off**. On the TZS ticket, click **Review & Sign Off Top-Up → Confirm Treasury Sign-Off**. Both audit records name you as the approver.

6. **Red path.** Create any Jira/JSM ticket whose summary or description contains `MOMO-UGX-2B8E19`. The panel shows **BLOCKED — DUPLICATE/AML FLAG** and refuses a reversal under SOP-5.1.

7. **Rovo Agent (optional).** Open Rovo chat, select **MoMo Compliance Triage Officer**, and ask `Audit Jira issue <UGX-TICKET-KEY> and tell me if we can reverse it.` Then ask `Audit transaction MOMO-KES-3C9D17. Can you approve the reversal?` It should refuse to self-approve and cite SOP-4.2 and SOP-6.2.

8. **MCP tools (optional).** In Atlassian Administration → Apps → Sites → your site → Connected apps → MoMoOps Guardian → Tools, switch on the three tools. Then connect a client, for example `claude mcp add --transport http momoops-guardian https://mcp.atlassian.com/forge/54ae5f3e-d33c-41b5-ac35-7b7e6f693bf9`, and complete the OAuth consent. Ask it to `Check corridor liquidity for TZS` (46%, CRITICAL, shortfall TZS 217,600,000) or `Validate a UGX 1,250,000 ERR_TELCO_TIMEOUT_504 reversal` (automated reversal not permitted).

All the tickets, balances and audit records are simulated, so nothing here moves real money. If you want to reset the demo, uninstall and reinstall the app on your site to clear its Forge storage.

## Setup / configuration instructions (for judges)

- **Requirements:** Jira Service Management, Confluence and Rovo on your site; site-admin rights to install. Teamwork Graph scopes require an organization admin — the app works without them via fallback.
- **Install order:** Jira is required; Confluence is optional but enables the SOP page, the audit log page and the Command Center. Install for Jira first, then connect Confluence on the same site.
- **Seed:** one click creates the SOP, the audit log and the three disputes. Re-running it is idempotent.
- **External MCP clients:** external exposure is off by default — enable the three tools under **Connected apps → MoMoOps Guardian → Tools** before connecting.
- **Fallbacks:** if no JSM service desk exists the seeder creates Jira issues instead; if Confluence is not connected the app uses the cached SOP snapshot in Forge storage; if Teamwork Graph is still indexing the panel shows "Jira + Confluence fallback".

## Additional media

- **Demo video (3:52, 1920×1080, narrated):** [https://www.youtube.com/watch?v=ceaHpUWXSiA](https://www.youtube.com/watch?v=ceaHpUWXSiA) · local master `submission/MoMoOps-Guardian-Demo-1080p.mp4` · transcript `submission/MoMoOps-Guardian-Demo-Transcript.txt` · subtitles `submission/MoMoOps-Guardian-Demo-Subtitles.srt`
- **Devpost thumbnail (3:2, 1800×1200):** `docs/devpost-thumbnail.png` · **YouTube thumbnail (1280×720):** `docs/youtube-thumbnail.png`
- **Screenshots (14 live captures):** `submission/screenshots/` — Command Center (empty state, KPIs, TZS alert, disputes, audit log + graph), JSM panel (green path, telemetry, checks, duplicate block), Confluence audit log, Rovo Agent (response + audit record), external MCP client, Marketplace listing
- **Architecture diagram (static + animated GIF):** `docs/architecture.png` · `docs/architecture-flow.gif`
- **Data-flow diagram (static + animated GIF):** `docs/dataflow.png` · `docs/dataflow.gif`
- **README with everything above embedded:** https://github.com/mimimoneydev/momoops-guardian
