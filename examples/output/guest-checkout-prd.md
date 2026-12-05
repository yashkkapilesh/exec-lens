# 673 words down to 3 lines

_exec-lens read of `guest-checkout-prd.md`: Guest checkout for web shoppers_

The exec brief keeps 60 of 673 words (11x shorter). Sales gets 10 of 10 answers; legal gets 11 clauses to check, 4 of them high.

## Exec brief

- **What.** We will launch guest checkout to all web shoppers on 3 March 2027, so first-time buyers can pay without creating an account. _(¶4, line 7)_
- **Why.** Reduce checkout abandonment at the account step from 31% to 18% within 60 days of launch. _(¶9, line 17)_
- **Ask.** We are asking the leadership team to approve two extra engineers for Q1 and a decision on marketing consent by 15 December. _(¶4, line 7)_

673 words (2 min 50 s) down to 60 words (15 s), 11x shorter.

## Sales FAQ

| Question | Answer | Source |
|---|---|---|
| What is it, in one line? | We will launch guest checkout to all web shoppers on 3 March 2027, so first-time buyers can pay without creating an account. | ¶4 |
| Who is it for? | Guest checkout is designed for first-time shoppers on the web store who want to buy once without committing to an account. | ¶14 |
| What problem does it solve? | Shoppers tell us in interviews that they "just want to buy the thing" and that being forced to sign up feels like a trap. | ¶6 |
| What changes for customers? | Shoppers can choose "Continue as guest" on the first checkout step. | ¶16 |
| When is it available? | We ship behind a feature flag to 10% of web traffic on 3 February, then to 50% on 17 February, and to all web shoppers on 3 March 2027. | ¶25 |
| How much does it cost? | Guest checkout is included in every plan at no extra charge. | ¶20 |
| Does it work with the tools customers already use? | Guest checkout integrates with Stripe for card payments and with our existing Apple Pay and Google Pay buttons. | ¶18 |
| What results can customers expect? | Reduce checkout abandonment at the account step from 31% to 18% within 60 days of launch. | ¶9 |
| What does it not do yet? | We will not support split payments or gift cards for guests in phase 1. | ¶28 |
| Is customer data safe? | Card numbers are never stored by us; Stripe tokenizes them. | ¶23 |

## Legal and risk

| Severity | Category | Clause | Source |
|---|---|---|---|
| High | Security | If the fraud partner is down, orders will fall back to manual review within 4 business hours, which we will state as a guaranteed response time on the help page. | ¶31 |
| High | Personal data | The marketing newsletter checkbox will be pre-ticked for guests, the same as for account sign-ups today. | ¶22 |
| High | Security | Guest order data will be shared with our fraud-scoring partner to check every transaction automatically. | ¶22 |
| High | Claims and promises | The confirmation page will promise that guest checkout is always secure and fully compliant with PCI DSS. | ¶23 |
| Medium | AI and automation | We will automatically decline orders above $1,500 from guests without human review. | ¶31 |
| Medium | Personal data | We will store guest email addresses and delivery addresses for 24 months so shoppers can track orders and request returns. | ¶22 |
| Low | Security | Card numbers are never stored by us; Stripe tokenizes them. | ¶23 |
| Low | Security | Keep fraud and chargeback rates at or below today's 0.4%. | ¶12 |
| Low | Personal data | They enter an email address, a delivery address and a card, and pay in three steps instead of five. | ¶16 |
| Low | Personal data | Guest orders appear in the order history if the shopper later creates an account with the same email address. | ¶17 |
| Low | Security | Fraud could rise because guests have no account history. | ¶31 |

**Questions legal will ask**

- **Security:** Has security reviewed how this is stored, accessed and logged?
- **Personal data:** What personal data is collected, on what legal basis, how long is it kept and who can see it?
- **Claims and promises:** Can we prove this claim, and is it worded so it cannot be read as a guarantee?
- **AI and automation:** Is customer content used to train or prompt a model, and can customers opt out?

---
Generated locally by [exec-lens](https://github.com/yashkkapilesh/exec-lens). Part of the PM tools family.
