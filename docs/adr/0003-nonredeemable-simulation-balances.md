# Keep the first release strictly simulation-only

The future production value model is revised by [ADR 0007](0007-test-and-purchased-chapitas.md). The current QA release remains simulated; this historical decision does not describe the newly agreed future cash product.

The user accepted a first release with free, non-purchasable and nonredeemable test balances, no real deposits or payouts, no cash-equivalent prizes and no later conversion of test balances into real bolívares. Apply this boundary to both staging and the initial production release, so that testing and public practice do not create player-fund liabilities while the financial workflow and future cash-launch requirements remain under development. Introducing real money requires a separate activation decision and cannot be achieved by converting existing test balances.
