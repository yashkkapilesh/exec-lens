# Guest checkout for web shoppers

Owner: Checkout squad. Status: in review. Last updated 2 December 2026.

## Summary

We will launch guest checkout to all web shoppers on 3 March 2027, so first-time buyers can pay without creating an account. Today 31% of first-time shoppers abandon checkout at the account wall, which costs us an estimated $4.2M in annual revenue. We are asking the leadership team to approve two extra engineers for Q1 and a decision on marketing consent by 15 December.

## Problem

Every shopper must create an account before paying. In the last quarter, 48,000 sessions reached the account step and 14,900 of them left without buying. Support receives about 300 tickets a month from shoppers who forgot the password they created for a single order. Shoppers tell us in interviews that they "just want to buy the thing" and that being forced to sign up feels like a trap.

Competitors already offer this. Most of the stores our shoppers compare us with let them pay as a guest, and some of them highlight it on the product page.

## Goals

- Reduce checkout abandonment at the account step from 31% to 18% within 60 days of launch.
- Increase first-order conversion by 9% for new web shoppers.
- Cut password reset tickets from first-time buyers by half.
- Keep fraud and chargeback rates at or below today's 0.4%.

## Who it is for

Guest checkout is designed for first-time shoppers on the web store who want to buy once without committing to an account. Returning customers with saved cards keep the current signed-in flow. Business accounts are not affected.

## Solution

Shoppers can choose "Continue as guest" on the first checkout step. They enter an email address, a delivery address and a card, and pay in three steps instead of five. After the order, we offer to turn the guest order into an account with one click, using the details they already typed.

Guest orders appear in the order history if the shopper later creates an account with the same email address. Order tracking for guests works through a link in the confirmation email.

Guest checkout integrates with Stripe for card payments and with our existing Apple Pay and Google Pay buttons. Shopify-hosted storefronts are not supported in this release.

## Pricing

Guest checkout is included in every plan at no extra charge. There is no change to delivery fees or to the minimum order value.

## Data and privacy

We will store guest email addresses and delivery addresses for 24 months so shoppers can track orders and request returns. The marketing newsletter checkbox will be pre-ticked for guests, the same as for account sign-ups today. Guest order data will be shared with our fraud-scoring partner to check every transaction automatically.

Card numbers are never stored by us; Stripe tokenizes them. The confirmation page will promise that guest checkout is always secure and fully compliant with PCI DSS.

## Rollout

We ship behind a feature flag to 10% of web traffic on 3 February, then to 50% on 17 February, and to all web shoppers on 3 March 2027. If abandonment does not improve by at least 5 points in the 10% cohort, we stop and review before widening the rollout.

## Non-goals

- Guest checkout on the iOS and Android apps is out of scope for this release.
- We will not support split payments or gift cards for guests in phase 1.
- Loyalty points are not earned on guest orders.

## Risks

Fraud could rise because guests have no account history. We will automatically decline orders above $1,500 from guests without human review. Customer service agents will be able to view full guest order details, including the delivery address, to answer questions. If the fraud partner is down, orders will fall back to manual review within 4 business hours, which we will state as a guaranteed response time on the help page.

## Open questions

- Should the newsletter checkbox stay pre-ticked in the EU?
- Do we need a separate retention period for guests who never return?
- Who owns the help page copy about response times?
