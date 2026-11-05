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

## Ticket #72 — future-game catalog destinations

| Family | State / trigger | Visible feedback and safe next action | #72 evidence |
| --- | --- | --- | --- |
| Future concept/catalog | Available or partial catalog | Two distinct covers/title treatments; “En proyecto”, disabled “Aún no disponible”, enabled “Ver propuesta”. | Browser navigation and five viewport captures. |
| Future concept/detail | Open card, direct `#corredera` / `#pinta-la-zona`, browser back/forward | Named focusable heading, genre, same cover, explicit unavailable status and illustrative-proposal caveat. Return to games or “Ver Culebreo” information. | Both direct routes, history and next action exercised. |
| Future concept/permission | Signed out, confirmed or unverified synthetic account | Proposal remains browsable/unavailable regardless of account; no fake login, notification or registration action. | All three account fixtures exercised. |
| Future concept/unavailable | Catalog reviewer chooses unavailable | Both remain in project; detail next action explicitly says Culebreo also unavailable. Information link remains honest. | Browser exercised, no mode action added. |
| Future concept/empty | Catalog reviewer chooses empty | Existing empty message/recovery restores the catalog and proposal links. | Browser exercised; no new network state. |
| Future concept/long | Reviewer text checkbox | Longer genre-specific proposals wrap within the same card/detail hierarchy. | Five target viewport captures; no horizontal overflow. |
| Future concept/assets | Large1120px and small640px exports, title vectors | Text-free opaque masters/export crops with visible faces, separate exact title layers. | Local decode/network checks, proof sheet, actual rendered review. |

The #65 deferred future-game row is historical. #72 delivers these bounded catalog concepts, not either game. Dedicated future-game loading/error/success/registration states do not apply: opening a proposal is immediate in-document information, with no download operation, submission, queue or match. Existing catalog empty/error/fixed-loading/recovery states remain unchanged. Shared shell/account/game tests retain their own scope; full-game/device acceptance remains outstanding.
