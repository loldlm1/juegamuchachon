# Shared family/state inventory

This is a canonical seed for specification 64. Only the catalog and its bounded local information actions are implemented by #65. State values use synthetic fixtures, never deployed accounts or live game/financial data. Later tickets extend these rows with their actual evidence; “deferred” does not mean validated.

| Family | State / trigger | Visible feedback and safe next action | #65 coverage |
| --- | --- | --- | --- |
| Catalog | Signed out, default | Welcoming catalog and account access; inspect Culebreo. Practice information explains that the real practice route requires sign-in. | Implemented; final browser evidence below the ticket record. |
| Catalog/navigation | Signed in, reviewer selection | Synthetic player name and local account information. Does not create a session or balance. | Implemented, including long-name stress. |
| Catalog/permission | Unverified, reviewer selection | Persistent textual confirmation notice. Browse and practice remain enabled; competition information explains confirmation boundary. | Implemented, preserves ADR 0008. |
| Catalog/content | Available/partial, default or reviewer selection | Culebreo information available; Corredera and Pinta la Zona show “En proyecto” and disabled unavailable actions; partial mode adds an explanatory notice. | Implemented, no final future-game cover claimed. |
| Catalog/content | Empty, reviewer selection | Specific empty message and local “Ver todos los juegos” recovery. | Implemented. |
| Catalog/content | Error, reviewer selection | Specific failure message and local “Volver a intentar” recovery. | Implemented; no server/network error implied. |
| Catalog/content | Unavailable, reviewer selection | Culebreo unavailable label, room and practice actions disabled; future concepts remain unavailable. | Implemented; does not simulate current participant rejoin. |
| Catalog/content | Long labels/text, reviewer checkbox | Descriptions/actions wrap. The compact header ellipsizes the synthetic long username with its complete accessible name; profile information visibly displays the full wrapping name. | Implemented. |
| Catalog/loading | Fixed loading, reviewer selection | Explicit fixed synthetic loading message and “Mostrar catálogo” recovery. No active request, artificial delay or indefinite spinner is implied. | Implemented. |
| Catalog/success | Return or local recovery | Restored game catalog/detail and clear next action. No real account/game transaction success is shown. | Implemented through navigation/recovery. |
| Catalog/detail | Open Culebreo and return | Cover/title/short description with separate “Ver salas para jugar” and “A practicar”; dialogs explain truthful next action and preserve account access rules. | Implemented, bounded information only. |
| Catalog/dialog | Open/close/Escape | Native modal, accessible title, visible close/return; focus restoration. | Implemented, browser exercised. |
| Catalog/motion | Reduced-motion preference | Nonessential decorative animation disabled; no state meaning depends on motion. | Implemented and inspected. |
| Platform assets | Large/small/light/dark | Same controller master at different sizes; outlined wordmark and compact mark at actual navigation/favicon sizes. | Proof sheet and screenshots. |
| Culebreo gameplay/Práctica | Instructions, active, finish/reset, collisions/boost/protection | Deferred to #66; no extra mechanics implied by neon cover. | Not implemented here. |
| Rooms/lobby | Conditions, reserve/wait, ready/countdown, rejoin | Deferred to #67; catalog stops before real selection/reservation. | Not implemented here. |
| Competition | Connect/run/reconnect/end | Deferred to #68. | Not implemented here. |
| Results/rankings | Outcome/leaderboards | Deferred to #69. | Not implemented here. |
| Account | Registration, single terms, login, verification/resend, password recovery | Deferred to #70. Catalog state illustrates ADR 0008 access semantics only. | Not implemented here. |
| Chapitas/activity | Balances/history/recharge/withdrawal | Deferred to #71, within existing financial boundaries. | Not implemented here. |
| Future games | Corredera/Pinta la Zona final concepts | Deferred to #72; named unavailable entries only in #65. | Not implemented here. |
| Render lab | Matched workloads/cost measurements | Deferred to #73; compressed file sizes are not frame-time evidence. | Not implemented here. |
| Handoff/identity skill | Portable routing and full acceptance | Deferred to #74 after relevant approvals. | Not implemented here. |

No deployment, mail delivery, real account verification, chapita mutation, playable arena or new mechanics are executed by the review controls. No expiry or repeated terms prompts are invented. The same single terms decision remains in force; a separate adult declaration is absent by design.

## #67 — room/lobby extension

Implemented by [rooms.html](rooms.html); [ticket evidence](../../docs/work/spec64/issue-67.md). The #65 rows above describe its original slice, not the current completion of every later family.

| Family/state | Trigger and visible feedback | Supported next action / limitation |
| --- | --- | --- |
| Room list: available/full/unavailable | Three independent offers; textual occupancy/status plus seat diagram and condition action. | Read each offer; reserve only the available one. Full and unavailable offers explain why, with return to the list. |
| Before reservation | “Ver condiciones” | Terms, readable saved gameplay rules and prize schedule precede the separate reservation action;500 available/0 reserved unchanged. Native rules disclosure creates no extra consent step. |
| Reserved/waiting | Local reservation example succeeds |400 available/100 reserved; one connected participant; mark/unmark Listo or release. |
| Ready/countdown | Reviewer picks fixed countdown moment |Two connected participants, 02:35 remaining, own Listo toggle; other participant remains not-ready, so own toggle alone does not start. No timer/server/runtime is invented. |
| Started/rejoin | Reviewer picks independent started moment |400 available/0 reserved;100 committed once. No exit/release control; rejoin opens the clearly pending competition specimen and explains continuing time. |
| Cancelled/released | Reviewer picks pre-start cancellation, or participant exits before start |500/0 and explicit cause/success;release without commission, no prize/refund claim. Find another room. |
| Empty/loading/error | Reviewer selects list fixture |Specific explanation and local consult/show/retry control; fixed loading explicitly has no active request. |
| Partial/success | Partial choice or local recovery |One known offer remains; textual partial feedback; recovered state has an explicit success notice. |
| Reservation failure | Reviewer selects known unsuccessful outcome then reserves |Error alert,500/0 unchanged;retry after selecting successful independent outcome. |
| Long content / narrow / landscape | Reviewer checkbox and viewport |Room and participant names wrap, terms/table stay within page width; native disclosure keeps long payout details readable. |
| Keyboard/dialog | Skip link; condition/ready/action controls; rejoin dialog |Focus moves to new heading; visible control focus; native dialog supports Escape and restores trigger focus. |
| Assets/motion/errors | Local bundle loads and reduced motion |Accepted cover/mascot/wordmark/font reused; inline editable seat SVG and numbered participant badges; no request writes, external assets or decorative animation. |

No automatic network progress, server timing, persistence, actual login, reservation, game launch or balance operation is provided. Independent reviewer controls reset only their synthetic fixture. Post-start annulment/refund is explained but not simulated as a participant action; it belongs to actual platform outcomes, not a convenient lobby transition. Full competition destination remains pending #68.

## #66 — Practice family

| State / trigger | Visible feedback and next action | Evidence boundary |
| --- | --- | --- |
| Catalog signed out / A practicar | Existing sign-in explanation; no practice-sample link. | Browser-local fixture, no authentication. |
| Catalog signed in or unverified / A practicar | Existing explanation plus “Explorar práctica” link. | Allowlisted synthetic account parameter only; unverified practice allowed. |
| Direct practice without an accepted fixture | “Entra para practicar”; menu/state actions disabled, return to catalog. Reviewer can choose synthetic account. | A URL never establishes a real session. |
| Initial instructions | Native modal opens at its visible heading: local solo+bot, growth/food/points/boost and protection explanations; “Ver la escena”. | Long content scrolls within short windows. Escape dismisses the panel to the fixed scene and focuses the menu; it does not reset or retry. Catalog return remains available. |
| Active, default sparse | Owner-follow crop, compact points/HUD, body/food/identity legend and touch controls; textual control response. | Fixed synthetic art, not a playable engine. |
| Menu | Native modal with left/right joystick, upper/lower opposite-side boost, scene/reset/catalog. Escape dismisses the panel and restores menu focus, retaining any completed/error status. | Preferences do not persist or touch application controls. |
| Crowded/long-name art review | 12 participants, 70 natural,10 collision; name wraps, patterns/numbers, documented density. | Explicit art-only stress sheet; Práctica remains owner+one bot. |
| Boost/protection review | Mutually exclusive trails/pressed state or dashed protection ring; text explains earned-mass cost or boost suppression. | Existing effects only; no pickups/new mechanics. |
| Completed | “¡Buena vuelta!”,248 synthetic points, unchanged chapitas/ranking; “Volver a practicar”. | No result submission or wallet/ranking write. |
| Reset |0 displayed points, normal effect, instructions or active state according to chosen return. | Resets local presentation only. |
| Local error / retry | “La práctica tropezó”; no balance/ranking effects; retry returns to instructions. | Fixed error fixture, no deliberate worker crash or false network request. |

The browser suite checks actual navigation/state feedback, labels/focus, rendered long-content fit, touch arrangements, local assets/fonts/GET-only effects, reduced motion and rendered contrast at 390×844,844×390,1280×800,320×812 and375×812. See [ticket evidence](../../docs/work/spec64/issue-66.md) for actual results, measured coverage and separate device review. The owner approved the initial #66 sample against corrected `7bd5c19`; the execution record is the current approval source.

Escape dismisses presentation panels without reset/retry. Completed/error labels and the displayed score/effect remain until a deliberate reset/retry (or explicit reviewer state selection); the menu and catalog exit stay usable. The keyboard check also follows the skip link to the actual main element.

## #69 — receipt, ranking and shared data family

| Family/state | Visible feedback | Next action / boundary |
| --- | --- | --- |
| Settled positive | Entry100, prize122, net+22; complete400/60/340 pot/fee/pool; full standings | Rooms, ranking, explanatory prose. Source schedule; no real settlement. |
| Settled partial recovery | Entry100, prize98, net−2; “Pérdida neta” | Same paths; prize below entry is not profit or interruption refund. |
| Tied match places | 1,2,2,4 and86.50 prizes for occupied second/third places | Explains173/2, exact hundredths and saved remainder order. |
| Zero net | Independent allowed2-person,0%-fee offer; tied first places each receive100 | Zero profit/loss; retained conditions distinguish this from the15% four-person offer. |
| Pending / review | Separate labels, unconfirmed prize/net and no settled standings | Consult retains pending and announces it; no fake successful settlement. |
| Full interruption refund | Refund100, no prize, zero net, no commission; no settled standings | Rooms or explanation; no participant annul action, partial match does not resume. |
| Daily / weekly ranking | Fixed Caracas dates5Nov/2–8Nov2026;1,2,2,4 tied places; settled net totals | Native period buttons keep focus; ranking is not a balance or gross-prize list. |
| Own position | Explicit synthetic player at12 outside top ten | Empty period instead says no settled matches; no invented place. |
| Data loading / error / unavailable | Specific heading/status and bounded recovery | Reopens same synthetic state; no network request or financial result is claimed. |
| Data empty | Empty-period explanation, no ranking rows; own empty position retained | Explore games or restore complete fixture. Empty receipt hides invented results. |
| Data partial / success | Missing rows disclosed; recovery confirms only completed display | Restore complete sample with focus on its status; pending stays pending. |
| Long content / prose | Source-valid large financial example, wrapping names and explanatory paragraphs | Keyboard disclosure and vertical reading; no new terms/consent policy. |

All states use local assets and are independently reviewable without competition, application, database, accounts or balance mutations. The [#69 record](../../docs/work/spec64/issue-69.md) distinguishes browser assertions, actual screenshot inspection and remaining target evidence.
