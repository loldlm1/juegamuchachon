# Distinguish test chapitas from future purchased chapitas

The owner selected chapitas as the game-credit unit, with two decimal places and a one-for-one Bs reference: future production chapitas are purchased with real bolívares and redeemable back into bolívares. This revises ADR 0003's future production model; staging uses only free, nonredeemable test chapitas that can never become real-value credits.

The current QA change set exercises simulated transactions. Real funding/payout integration and production activation require separately agreed work. Account terms are accepted once at registration as recorded in ADR 0008; no new transaction-time adult declaration or terms checkbox is selected. Removing simulation wording follows actual cash functionality, not merely a production environment flag; the mock payment adapter must never be presented as taking or returning real funds. This product decision does not establish legal eligibility for the separate cash launch.
