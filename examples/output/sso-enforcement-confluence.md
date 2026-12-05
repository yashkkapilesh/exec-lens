# 322 words down to 3 lines

_exec-lens read of `sso-enforcement-confluence.html`: SSO enforcement for Enterprise workspaces_

The exec brief keeps 75 of 322 words (4x shorter). Sales gets 9 of 10 answers; legal gets 4 clauses to check, 1 of them high.

## Exec brief

- **What.** We propose letting Enterprise admins enforce single sign-on for every member of a workspace, so nobody can log in with a password once SSO is switched on. _(¶4, line 7)_
- **Why.** Security reviews are the top blocker in Enterprise deals: 17 of the 40 deals lost in 2026 cited missing SSO enforcement, worth about $2.9M in annual contract value. _(¶4, line 7)_
- **Ask.** We ask for approval to start the build in January and a decision on the grace period by 10 December. _(¶4, line 7)_

322 words (1 min 21 s) down to 75 words (19 s), 4x shorter.

## Sales FAQ

| Question | Answer | Source |
|---|---|---|
| What is it, in one line? | We propose letting Enterprise admins enforce single sign-on for every member of a workspace, so nobody can log in with a password once SSO is switched on. | ¶4 |
| Who is it for? | **Not in the source.** |  |
| What problem does it solve? | Today admins can connect Okta or Azure AD, but members can still sign in with a password. | ¶6 |
| What changes for customers? | Admins can turn on enforcement from the security settings page. | ¶8 |
| When is it available? | Beta for 15 design partners on 13 January, general availability on 24 February 2027. | ¶19 |
| How much does it cost? | Business customers who want it must upgrade; we will not sell it as a separate add-on. | ¶13 |
| Does it work with the tools customers already use? | It works with Okta, Azure AD, Google Workspace and any SAML 2.0 provider. | ¶15 |
| What results can customers expect? | We expect to win back at least 25% of security-blocked deals and to reduce password reset tickets from Enterprise customers by 40% within two quarters. | ¶17 |
| What does it not do yet? | SCIM provisioning is out of scope for this release. | ¶15 |
| Is customer data safe? | Security reviews are the top blocker in Enterprise deals: 17 of the 40 deals lost in 2026 cited missing SSO enforcement, worth about $2.9M in annual contract value. | ¶4 |

## Legal and risk

| Severity | Category | Clause | Source |
|---|---|---|---|
| High | Commitments | We will guarantee 99.95% uptime for SSO login and offer service credits if we miss it. | ¶21 |
| Medium | Claims and promises | We will keep one break-glass owner account that can always sign in with a password and recovery codes. | ¶21 |
| Low | Commitments | Members without an SSO identity are signed out within 24 hours and told how to get access. | ¶9 |
| Low | Security | Support staff can impersonate an admin to fix a misconfigured provider. | ¶21 |

**Questions legal will ask**

- **Commitments:** Is this a contractual commitment (SLA, credits, refunds), and who signed off on it?
- **Claims and promises:** Can we prove this claim, and is it worded so it cannot be read as a guarantee?
- **Security:** Has security reviewed how this is stored, accessed and logged?

---
Generated locally by [exec-lens](https://github.com/yashkkapilesh/exec-lens). Part of the PM tools family.
