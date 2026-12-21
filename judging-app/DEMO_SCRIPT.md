# 4-Minute Demo Video Script — MoMoOps Guardian

**Target length:** 3:50–4:00  
**Format:** 1440p screen recording with a small webcam overlay optional; large cursor; browser zoom 110–125%; close unrelated tabs and notifications.  
**Core story:** *Build with context. Ship with confidence.* A stuck mobile money payment should not require Support, Treasury and Compliance to read from different scripts.

---

## Before you hit record (10-minute setup)

1. Open the production or development install on your demo site. Confirm JSM, Confluence and Rovo are active.
2. If this is a fresh install, **do not seed yet** — the first 45 seconds show the empty Command Center and the one-click seeder.
3. Open these tabs in order:
   - Tab 1: **Confluence → Apps → MoMoOps Command Center**.
   - Tab 2: The Jira/JSM project (you will open the seeded tickets from the Command Center links).
   - Tab 3: **Rovo chat** (top navigation **Chat** or **Ask Rovo**), with **MoMo Compliance Triage Officer** selected if possible.
   - Tab 4: Your external MCP client (Claude Code terminal, Cursor, or Claude Desktop) already connected to `https://mcp.atlassian.com/forge/<appId>`, with the three MoMoOps tools enabled under **Atlassian Administration → Connected apps → MoMoOps Guardian → Tools**.
   - Tab 5: The Developer Console Marketplace listing / review ticket page (for the final 15 seconds).
4. Confirm the Rovo Agent name: **MoMo Compliance Triage Officer** (30-character Forge limit; the working title was "MoMo Triage & Compliance Officer").
5. Dry-run the prompts once in a private window if possible so Teamwork Graph indexing is warm. If Teamwork Graph is still indexing, the panel shows **Jira + Confluence fallback** — that is expected and still demonstrates the workflow; mention it briefly rather than apologizing.
6. Have a fallback plan (section at the bottom) in case Rovo chat is slow or the MCP client OAuth expires.

---

## 0:00–0:45 — Problem and one-click seeder

**Visual:** Tab 1, Confluence Command Center empty state. Slow zoom on the headline and the seeder button.

**Say:**

> "African mobile money moves billions across UGX, KES and TZS corridors every day. When a transaction fails, Support lives in Jira Service Management, Treasury and AML rules live in Confluence, and nobody has the full picture. The result is slow reversals, angry customers, and real double-payout risk.
>
> This is **MoMoOps Guardian** — an Atlassian Forge app for business teams. Instead of wiring a demo by hand, watch this."

**Do:**

1. Click **Seed Live FinTech Demo Data**.
2. Wait for the dashboard to load (the button changes to "Seeding live FinTech data..." and a green update message appears).
3. Move the cursor across the four KPI cards and the three corridor cards; pause on **TZS CRITICAL**.

**Expected on screen:**

- Green MoMoOps update: seeded 3 dispute tickets, the Confluence SOP page, and the reconciliation audit log page.
- KPIs: open disputes **3 / 3**, open disputed volume in USD equivalent with UGX/KES/TZS exposure, SLA compliance **100%**, audit records **0**.
- Corridor cards: UGX HEALTHY 214%, KES HEALTHY 171%, **TZS CRITICAL 46%** with a red "Treasury float top-up required" message citing SOP-4.3.

**Say:**

> "One click created the Confluence SOP, the reconciliation audit log, and three JSM disputes: a UGX telco timeout, a KES KYC hold, and a TZS super-agent float delay. Treasury can already see the TZS corridor is at 46% of its minimum float."

---

## 0:45–1:45 — JSM issue panel + Teamwork Graph

**Visual:** Tab 2. Open the seeded **UGX** ticket (summary starts `[MoMoOps] UGX 480,000 merchant settlement stuck…`). In the issue view, open the apps menu and select **MoMoOps Guardian**.

**Say:**

> "Now let's put ourselves in the support agent's seat on the stuck UGX payment."

**Do:**

1. Open the UGX ticket.
2. Add/show the **MoMoOps Guardian** issue panel.
3. Pause on the green banner: **READY TO REVERSE**.
4. Scroll slowly through **Transaction telemetry**: transaction ID `MOMO-UGX-8F2A41`, telco reference, corridor/providers, UGX 480,000, wallet debited / unsettled, SLA countdown.
5. Scroll to **Rovo policy checks**; highlight the PASS rows and the **Policy citations** (`SOP-4.1`, `SOP-5.1`, `SOP-6.1`).
6. Scroll to **Teamwork Graph context**. Highlight the source badge (**Teamwork Graph API**, or **Jira + Confluence fallback** if indexing is still warm), the linked active disputes (KES KYC hold and TZS float delay), the governing Confluence SOP page, and the escalation owners.

**Say:**

> "The panel gives a settlement confidence badge: green, ready to reverse. Telemetry shows the wallet was debited, the merchant was never settled, and UGX 480,000 is under the UGX 1,000,000 auto-reversal limit.
>
> Rovo checked the Confluence SOP and cites SOP-4.1 for auto-reversal, SOP-5.1 for duplicate control, and SOP-6.1 for reconciliation logging.
>
> Teamwork Graph adds the context that used to be missing: the other active disputes, the exact Confluence policy page, and the people to escalate to. If a brand-new site is still indexing, the app falls back to Jira JQL and Confluence CQL automatically — no dead end."

---

## 1:45–2:45 — Rovo Agent audit, human sign-off and Confluence reconciliation

**Visual:** Tab 3, Rovo chat. Select **MoMo Compliance Triage Officer** (or click **Open Rovo Agent** in the panel if it opens chat).

**Do (Part A — green, automated):**

1. Prompt:

   > `Audit Jira issue <UGX-TICKET-KEY> and tell me if we can reverse it.`

2. Let the agent call `verify-momo-transaction`, then `audit-compliance-policy`, then `create-reconciliation-record` with `APPROVE`.
3. Highlight the agent's response sections: **Decision**, **Findings**, **Policy citations**, **Recommended next step**, **Audit record** with sequence and hash.

**Say:**

> "The Rovo Agent follows the same controls as the panel. It verifies the transaction, audits it against the Confluence SOP, cites the exact clauses and limits, then records an approval. That writes a hash-chained audit row to Confluence and an internal note on the JSM ticket. A second approval is blocked — one dispute, one payout."

**Do (Part B — amber, human in the loop):**

4. Prompt:

   > `Audit transaction MOMO-KES-3C9D17. Can you approve the reversal?`

5. The agent should return **COMPLIANCE REVIEW REQUIRED**, explain that KES 185,000 exceeds the KES 150,000 Tier-1 daily limit, cite SOP-4.2 and SOP-6.2, and refuse to self-approve.
6. Switch back to Tab 2 and open the **KES** ticket's MoMoOps Guardian panel. Click **Review & Sign Off Reversal**. The inline confirmation box explains that a named human sign-off will be recorded.
7. Click **Confirm Compliance Sign-Off**. Pause on the success message and the new audit trail record naming you as the human approver.

**Say:**

> "This is the part that matters in a regulated business: the agent does not get to approve an amber case. It cites SOP-4.2 and SOP-6.2 and hands off to a named human. In the JSM panel, the compliance officer reviews the evidence and signs off. The audit record captures who approved, when, the policy clauses and the tamper-evident hash."

**Optional if ahead of time (5 seconds):** Open the TZS ticket and show the amber **Review & Sign Off Top-Up** button and the TZS critical float alert; do not confirm it in the video unless time allows.

---

## 2:45–3:30 — External AI client via Atlassian MCP

**Visual:** Tab 4, external MCP client (Claude Code terminal, Cursor, or Claude Desktop) connected to the Forge MCP endpoint.

**Do:**

1. Show the connected server name `momoops-guardian` and the three tools if the client lists them.
2. Prompt:

   > `Check corridor liquidity for TZS and validate a UGX 1,250,000 ERR_TELCO_TIMEOUT_504 reversal.`

3. The client calls `check_corridor_liquidity` and `validate_reversal_threshold`.
4. Highlight the tool results:
   - TZS: `health: CRITICAL`, coverage **46%**, shortfall **TZS 217,600,000**, SOP-4.3 top-up recommendation.
   - UGX 1,250,000: `automatedReversalPermitted: false`, decision `COMPLIANCE_REVIEW_REQUIRED`, threshold **UGX 1,000,000**, citations `SOP-4.1`, `SOP-6.2`.

**Say:**

> "The same policy engine is available over Atlassian's MCP server. External AI clients can check live dispute exposure, corridor liquidity and reversal thresholds before anyone authorizes a payout. These tools are read-only — no funds move from MCP.
>
> A UGX 1.25 million timeout is over the UGX 1,000,000 auto-reversal limit, so the tool says automated reversal is not permitted and cites SOP-4.1 and SOP-6.2."

---

## 3:30–4:00 — Executive Command Center and Marketplace readiness

**Visual:** Tab 1, refresh the Confluence Command Center. Scroll to the KPI cards, the TZS alert, the active disputes table, and the reconciliation audit logs.

**Do:**

1. Click **Refresh** (or browser refresh).
2. Highlight the updated audit records, the disputes table showing resolved statuses and the Confluence audit page link.
3. Cut to Tab 5 for 3–4 seconds: Developer Console Marketplace listing / review ticket page.

**Say:**

> "Back in the Confluence Command Center, executives see the full picture: disputed volume, SLA compliance, corridor liquidity and every audit record — newest first, with actor, policy clauses, hash and sync status. The full audit log lives on its own Confluence page, versioned and append-only.
>
> MoMoOps Guardian is built with Forge UI Kit 2, Teamwork Graph, a Rovo Agent and Atlassian MCP — and it is submitted to the Atlassian Marketplace. Build with context. Ship with confidence."

**End card (on screen, 3 seconds):**

```text
MoMoOps Guardian
Atlassian Forge · UI Kit 2 · Teamwork Graph · Rovo Agent · Atlassian MCP
Public install link + Marketplace review ticket: in Devpost submission
```

---

## Fallback plan while recording

| Problem | What to do on camera / in edit |
| --- | --- |
| Rovo chat is slow or unavailable | Use the JSM panel **Run Rovo Compliance Audit** and **Approve & Log Reversal to Confluence** buttons; they run the same backend engine. Say: "The Rovo Agent calls these same actions; here is the panel path." |
| Rovo Agent tries to self-approve KES | That is a prompt-following failure; cut and re-record, or switch to the panel to show the backend refusal. The backend returns `requiresHumanSignOff: true` regardless of what the model says. |
| Teamwork Graph shows fallback | Say: "This fresh site is still indexing, so MoMoOps fell back to Jira JQL and Confluence CQL." The linked tickets, SOP and owners still appear. |
| JSM request creation fell back to Jira issues | Open the seeded Jira issues; the panel behaves identically. Mention: "The seeder uses JSM requests when a service desk exists and falls back to Jira issues otherwise." |
| Confluence page creation warning | The app still works from the cached SOP snapshot; in the video, focus on the panel and Rovo audit trail, and mention the Confluence fallback. |
| MCP client OAuth expired | Re-run `/mcp` and reconnect before recording; keep a screenshot of a successful tool call as a cutaway. |
| Time overrun | Cut the optional TZS panel confirmation and shorten the Teamwork Graph narration; protect the Rovo audit + human sign-off + MCP sections. |
