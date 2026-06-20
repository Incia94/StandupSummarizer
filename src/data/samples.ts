export interface SampleTranscript {
  id: string;
  title: string;
  category: string;
  icon: string;
  description: string;
  text: string;
}

export const SAMPLE_TRANSCRIPTS: SampleTranscript[] = [
  {
    id: 'database-migration-blocker',
    title: 'Cross-Team Migration Blocked',
    category: 'Blockers & Technical Risks',
    icon: 'Database',
    description: 'A database scaling project blocked by access credentials and cross-team dependencies.',
    text: `[9:05 AM] @sarah_backend: Morning everyone! Quick update on the PostgreSQL migration to v16. I completed the local staging validation and everything looks clean. Queries are about 15% faster.
[9:06 AM] @sarah_backend: However, I am blocked on running the dry-run scaling tests on the staging database. I don't have the Cloud Console IAM permissions to spin up the scaling replicas. I requested the db-admin role from the Platform infra team yesterday but haven't heard back. Appreciate if someone can ping them on Slack, otherwise we're stuck here.
[9:10 AM] @tim_infra: @sarah_backend I saw your ticket but AWS/GCP admin privileges are locked down right now due to the security audit. Alex (Platform Lead) is the only one who can sign off on temporary staging elevation.
[9:12 AM] @alex_platform_lead: Hey team, yes, I can look at this but I am fully booked in the security review until 3 PM today. If it's critical we might have to wait, or someone needs to escalate so I can step out.
[9:15 AM] @dave_frontend: On the frontend, I started the onboarding UI redesign (under Project Genesis). I have built the main components and state selectors, but I'm waiting for the finalized API schemas from Sarah's backend branch to connect the API.
[9:17 AM] @sarah_backend: @dave_frontend I can't merge the schema branch until I run the scaling check. If I merge now, there's a risk we'll have to refactor if staging reveals any bottleneck in the schema.
[9:20 AM] @dave_frontend: Got it. So I'm essentially pending on your branch. I'll focus on unit tests and CSS polish for the dynamic sliders in the meantime.
[9:25 AM] @jenny_qa: I completed testing for the hotfix released last night (v2.4.1) for the payment page input lag. It is running smoothly, we verified on 5 different device viewports. All green there! But I cannot start testing the Genesis onboarding flow until Dave finishes integrating the API.
[9:30 AM] @sarah_backend: Thanks Jenny. So for standup snapshot: Sarah: staging block (DB scaling), Dave: pending on Sarah, Jenny: pending on Dave. Infra: Alex pending security audit. Overall, Project Genesis schedule is slipping. We might miss the Thursday release if we don't get the DB replication settings approved soon.`
  },
  {
    id: 'outage-resolution',
    title: 'Live Outage & Hotfix Resolution',
    category: 'Incidents & Releases',
    icon: 'ShieldAlert',
    description: 'An incident channel log detailing a live memory leak on the API Gateway, resolved within the hour.',
    text: `[11:15 AM] [ALARM] Datadog_Alert: API Gateway memory usage exceeded 92% in cluster-prod-02. Latency spiked to 2.4s.
[11:16 AM] @richard_ops: Investigating the memory alert. I'm seeing a massive spike in concurrent connection count on the /api/v2/events polling endpoint. It looks like the clients aren't closing socket connections properly.
[11:18 AM] @kumar_backend: Oh! I pushed a change to the events subscription handler in the v3.2.0 deployment at 10:45 AM. It was supposed to optimize DB index lookups, but looking at my code... Oh no, I missed releasing the connection client in the error block! Every failed request leaks a connection.
[11:20 AM] @richard_ops: Latency is now 4s. Customers are getting 504 Gateway Timeouts. I'm declaring a SEV-1 incident. Initiating bridge.
[11:22 AM] @marta_em: I am on. Kumar, can we rollback v3.2.0 immediately?
[11:24 AM] @richard_ops: Rolling back cluster-prod-02 to v3.1.9 now. Standby...
[11:28 AM] @richard_ops: Rollback complete. Memory usage has stabilized at 54% and latency returned to normal (85ms). Outage resolved, duration: 13 minutes. Total impacted users estimate: 850.
[11:32 AM] @kumar_backend: Live incident is over but I am writing the hotfix v3.2.1 right now to fix the connection release leak in the error catch block. I'll add a strict test verifying resource disposal.
[11:45 AM] @kumar_backend: Hotfix coded and validated locally! Code review link: PR #1824. @marta_em can you assign someone for an immediate review?
[11:48 AM] @sarah_backend: I am on the PR now. Code looks perfect, the finally block correctly disposes of client sockets. Merged!
[12:05 PM] @richard_ops: Deployed v3.2.1 to production. Monitoring metrics closely. Memory is stable at 46%, socket count is flat, latency is super crisp. All green.
[12:15 PM] @marta_em: Amazing work team! Quick resolution. Kumar, please set up a draft Post-Mortem in our Notion directory today so we can review tomorrow. We need to prevent leakage by default in our connection pool library linting.`
  },
  {
    id: 'decision-required-thread',
    title: 'Architecture & Freeze Conflict',
    category: 'Product Decisions',
    icon: 'GitPullRequest',
    description: 'A heated discussion about choosing between Stripe Checkout and Custom Elements, colliding with a code freeze.',
    text: `[2:00 PM] @carla_architect: Team, we need to finalize the architectural choice for the new subscription billing flow. We have two options:
Option A: Redirect clients to Stripe Checkout. Extremely fast to implement (2 days), but zero brand customization and we can't do custom checkout up-sells.
Option B: Stripe Elements custom UI. Full visual flexibility, but takes 10+ days of engineering and custom webhook security rules.
[2:03 PM] @sam_pm: We really need to upsell other addon services directly in the checkout form. Marketing is insisting on it. So Option B is preferred from a product standpoint.
[2:05 PM] @steve_dev: As the lead engineer for this, let me be clear: our next release code freeze starts next Thursday. If we go with Option B (Elements), there is zero chance we make the freeze. I would need to work over the weekend and even then, we'll have minimal time for QA.
[2:07 PM] @steve_dev: Furthermore, our React 19 upgrade is scheduled for next Monday, which might have package conflicts with older Elements wrappers if we are not careful.
[2:10 PM] @carla_architect: Steve is right. React 19 package dependency issues are a risk. However, maybe the Manager can request a freeze exception for this item, or we delay the billing launch by a sprint.
[2:12 PM] @sam_pm: Delaying is expensive. We promised stakeholders the subscription launch by EOFY.
[2:15 PM] @steve_dev: I am blocking progress on this component until we get a clear decision from the manager: do we cut scope to Option A (Stripe Checkout) to hit the freeze safety date, or do we delay the deployment/request a freeze exception for Option B?
[2:18 PM] @carla_architect: Also, we need PM / Lead approval on the React 19 upgrade schedule. If the upgrade breaks our package tree, subscription development will halt. We need a fallback plan.`
  },
  {
    id: 'standard-quiet-standup',
    title: 'Routine Sync (All Systems Green)',
    category: 'Routine Updates',
    icon: 'Smile',
    description: 'A typical day of high-velocity output, smooth testing, and no major blockers across two concurrent projects.',
    text: `[8:30 AM] @alice_eng: Standup Update - Project Helios:
- Done: Finished custom analytics dashboards and PDF report generation.
- In Progress: Polishing line charts to handle empty search states.
- Next: Integration tests with the reporting API.
- Blockers: None!

[8:45 AM] @bob_eng: Updates - Project Helios & Apollo:
- Helios: Peer-reviewed Alice's PR for dashboard charts. It looks very clean.
- Apollo: Refactored the core search indexing cache. Search cold-start queries are down from 900ms to under 120ms.
- Next: Rolling cache deployment to dev environment for stress monitoring.
- Blockers: Waiting for server keys to test third-party geolocation lookup, but not a blocker for today as I am mocking coordinates.

[9:00 AM] @frank_qa: Apollo QA Update:
- Verified the search pagination patch from yesterday. Tests passed fully.
- Today: Writing automated integration tests for Apollo caching system.
- Next: Reviewing test plans with Alice.
- Blockers: None.

[9:15 AM] @elena_devops: DevOps updates:
- Migrated Prometheus monitoring to the central cluster.
- Completed weekly security dependency sweep. Upgraded minor version pin on Express.
- All staging envs are fully synced and healthy. No incidents.`
  }
];
