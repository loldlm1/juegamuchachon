# Shared family/state inventory

Current **design 0.2.0 candidate**, A · Ilustración viva. Six journeys and three utility masters expose bounded synthetic states; they do not represent deployed accounts or live game/financial data. [INTEGRATION.md](INTEGRATION.md) routes to current component/source/field/recovery contracts; [#95 evidence](../../docs/work/spec83/issue-95.md) and [all 140 stories](../../docs/work/spec83/story-acceptance-95.md) record assembled verification and delegated local review. [Historical 0.1 states/approval](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/STATES.md) remain historical. Physical SM-T725/phone, actual-size/touch and art-performance remain pending; Opera art/preview is revise/pending.

| Family | State / trigger | Visible feedback and safe next action | Current local delivery |
| --- | --- | --- | --- |
| Catalog | Signed out, default | Welcoming catalog and account access; inspect Culebreo. Practice information explains that the real practice route requires sign-in. | Implemented; final browser evidence below the ticket record. |
| Catalog/navigation | Signed in, reviewer selection | Synthetic player name and local account information. Does not create a session or balance. | Implemented, including long-name stress. |
| Catalog/permission | Unverified, reviewer selection | Persistent textual confirmation notice. Browse and practice remain enabled; competition information explains confirmation boundary. | Implemented, preserves ADR 0008. |
| Catalog/content | Available/partial, default or reviewer selection | Culebreo information available; Corredera and Pinta la Zona show “En proyecto” and disabled unavailable actions; partial mode adds an explanatory notice. | Implemented; current #93 covers/titles are agent-reviewed under owner delegation. Original #72/design 0.1.0 approval remains historical. |
| Catalog/content | Empty, reviewer selection | Specific empty message and local “Ver todos los juegos” recovery. | Implemented. |
| Catalog/content | Error, reviewer selection | Specific failure message and local “Volver a intentar” recovery. | Implemented; no server/network error implied. |
| Catalog/content | Unavailable, reviewer selection | Culebreo unavailable label, room and practice actions disabled; future concepts remain unavailable. | Implemented; does not simulate current participant rejoin. |
| Catalog/content | Long labels/text, reviewer checkbox | Descriptions/actions wrap. The compact header ellipsizes the synthetic long username with its complete accessible name; profile information visibly displays the full wrapping name. | Implemented. |
| Catalog/loading | Fixed loading, reviewer selection | Explicit fixed synthetic loading message and “Mostrar catálogo” recovery. No active request, artificial delay or indefinite spinner is implied. | Implemented. |
| Catalog/success | Return or local recovery | Restored game catalog/detail and clear next action. No real account/game transaction success is shown. | Implemented through navigation/recovery. |
| Catalog/detail | Open Culebreo and return | One shared preview/fallback, description and complete selected-game ranking with separate “Ver salas para jugar” and “Practicar”; dialogs explain truthful next action and preserve account access rules. | Implemented; confirmed room/practice actions and gated account next steps connect actual local specimens. |
| Catalog/dialog | Open/close/Escape | Native modal, accessible title, visible close/return; focus restoration. | Implemented, browser exercised. |
| Catalog/motion | Reduced-motion preference | Nonessential decorative animation disabled; no state meaning depends on motion. | Implemented and inspected. |
| Platform assets | Large/small/light/dark | Same controller master at different sizes; outlined wordmark and compact mark at actual navigation/favicon sizes. | Proof sheet and screenshots. |
| Culebreo gameplay/Práctica | Instructions, active, finish/reset, existing boost/protection signals | [practice.html](practice.html?account=unverified), detailed #85 states below. | Local checks pass; revised composition reviewed under delegation. Fixed scene, no game engine. |
| Rooms/lobby | Selection/conditions, reserve/wait, ready/countdown, rejoin | [rooms.html](rooms.html), detailed #87 states below. | Local checks pass; synthetic actions only. |
| Competition | Connect/run/reconnect/end | [competition.html](competition.html), detailed #88 states below. | Local checks pass; later pending receipt connected. |
| Results/rankings | Outcome/leaderboards/data/prose | [results.html](results.html), [ranking.html](ranking.html), detailed #89/#92 states below. | Local checks pass; pending remains pending. |
| Account | Registration, single terms, login, verification/resend, recovery/settings/name | [account.html](account.html), detailed #90 states below. | Local checks pass; ADR0008 and actual local gate links retained. |
| Chapitas/activity | Balances/history/recharge/withdrawal | [chapitas.html](chapitas.html), detailed #91 states below. | Local checks pass; exact synthetic amounts/outcomes, no operations. |
| Future games | Corredera/Pinta la Zona proposed identities | [future-catalog-proof.html](future-catalog-proof.html), detailed #93 states below. | Local checks pass; current revised artwork is agent-reviewed under owner delegation, both games unavailable. Original #72/design 0.1.0 approval remains historical. |
| Render lab | Matched workloads/cost measurements | [render-lab.html](render-lab.html), current [protocol](render-measurements.md) and detailed states below. | Chromium/Opera local observations retained; art-performance/physical acceptance pending. |
| Handoff/identity skill | Assembled navigation and portable routing | [review.html](review.html), [repository skill](../../.agents/skills/juegamuchachon-identity/SKILL.md), [#95 evidence](../../docs/work/spec83/issue-95.md). | Current assembly/relocation/routing evidence is revision-linked; delegated review and pending physical/Opera/art-performance judgments remain separate. |

No deployment, mail delivery, real account verification, chapita mutation, playable arena or new mechanics are executed by the review controls. No expiry or repeated terms prompts are invented. The same single terms decision remains in force; a separate adult declaration is absent by design.

## #86 — one local catalog/detail preview

The maintained main catalog and expanded Culebreo view move the same figure; future or unavailable-content views suspend drawing. Current states are preparing (approved cover/actions), running, explicit paused, static choice/reduced motion, temporary suspended, drawing/preparation error with fallback/retry, and disposed. [The lifecycle table](catalog-preview.md#one-scene-and-lifecycle) is canonical. Pause survives navigation/visibility changes; reduced motion defaults static; error recovery preserves all room/practice/info actions and deliberate choices. No audio, workers, live feed, input, scores, funds or participation are created. Resize/orientation and repeated history entry release prior drawing/observation. Existing signed-out/unverified/confirmed and catalog state fixtures remain available; their selectors never establish authentication.

Static future concepts, chapitas, account, results and ranking remain truthful existing local destinations. `#detail-ranking` contains the actual shared #92 ranking/read lifecycle assembled under #95, using the same synthetic account identity as the header. Existing account gates and conditions-before-reservation remain unchanged.

Ticket94 uses the same lab lifecycle with current shared cylindrical art; real catalog/detail preview lifecycle remains owned by86. The finite current collector retains complete Chromium attempts, failed headless scheduling smoke and failed headed-art attempts, plus a separate successful plain diagnostic. Failure is never relabeled as zero-cost success. Actual result/source/physical-target limits: [evidence](../../docs/work/spec83/issue-94.md).


## #85 — current Culebreo practice family

Owned by #85; current source [kit contract](culebreo-kit.md), [practice](practice.html), [joined/concept plate](culebreo-kit.html). Original #66 source/approval stays at the exact historical snapshot linked above.

| Trigger | Observable state / boundary |
| --- | --- |
| Signed-out/invalid account fixture | Sign-in gate, disabled practice/menu controls, real local access link; query values never authorize an account. |
| Signed-in, confirmed or unverified | Instructions with correct local solo+bot meaning; unverified note; open active scene. |
| Active/menu | Own-follow crop, native bands/diamond and rival points/number, current food values, bounded keyboard/pointer/touch feedback; opposite control placement and safe areas. |
| Held+paid+enabled | Actual shown boost trail and mass cost; held input separate from acceleration. |
| Held+no paid credit or disabled profile | Held button can stay pressed; no trail, useful reason. |
| Protected reappearance | Relaxed own face, dashed ring/shield, no boost trail regardless of input. |
| Complete/error → Escape/menu | Terminal status and score preserved until explicit reset; menu focus returns correctly. |
| Reset/retry | Zero score, no effect, no paid mass/credit; instructions or fresh active specimen; no financial/ranking change. |
| Sparse/crowded/long labels |2/12 participants are art plates; actual practice remains two. Long owner name grows upward with ≥4px head/protection clearance. |
| Joined art proof |32 cases: both expressions/patterns/scales/backgrounds, straight/tight curves and0/45/±90°; shared declared head-center/tangent, no contact inference from alpha. |
| Future concept sheet | Original SVG magnet/bolt/crown/possible cosmetic; explicitly unavailable and independent from current effects. |

Agent review under delegated owner direction accepts the revised artwork direction. Physical target, real runtime geometry/input/authentication and matched-art performance remain separate unperformed evidence.



Initial instructions focus the native dialog heading; long content scrolls in short windows. Escape dismisses without reset/retry and returns menu focus. Completed/error score and effect remain until deliberate reset/retry or reviewer moment selection. The menu retains opposite control arrangements without saving preferences; the skip link reaches main. Local signed-out gates offer the actual login specimen.


## #87 — selected A room/lobby extension

Current implementation: [rooms.html](rooms.html), [fixed presentation seam](rooms-model.mjs) and [#87 evidence](../../docs/work/spec83/issue-87.md). Replaces the #67 composition, retained at [its exact historical baseline](https://github.com/loldlm1/juegamuchachon/tree/7397594a8fcfbec40fad067218653678ead8c799/design/identity). Selected A reviewed under owner delegation; no direct owner review of unseen revised art is claimed.

| Family/state | Trigger and visible feedback | Supported next action / limitation |
| --- | --- | --- |
| Room list: available/full/unavailable | Three independent offers; textual occupancy/status plus seat diagram and condition action. | Read each offer; reserve only the available one. Full and unavailable offers explain why, with return to the list. |
| Before reservation | “Ver condiciones” | Terms, readable saved gameplay rules and prize schedule precede the separate reservation action;500 available/0 reserved unchanged. Native rules disclosure creates no extra consent step. |
| Reserved/waiting | Local reservation example succeeds |400 available/100 reserved; one connected participant; mark/unmark Listo or release. Native saved-conditions and gameplay disclosures reuse offered text without leaving the lobby or changing the hold/readiness. |
| Ready/countdown | Reviewer picks fixed countdown moment |Two connected participants, 02:35 remaining, own Listo toggle; other participant remains not-ready, so own toggle alone does not start. No timer/server/runtime is invented. |
| Started/rejoin | Reviewer picks independent started moment |400 available/0 reserved;100 committed once. No exit/release control; rejoin opens the #88 connecting specimen and explains continuing time. |
| Cancelled/released | Reviewer picks pre-start cancellation, or participant exits before start |500/0 and explicit cause/success;release without commission, no prize/refund claim. Find another room. |
| Last connection lost before start | Reviewer selects independent released-connection moment |500/0; explicit last-connection cause, no waiting-seat return entitlement. Find another room. |
| Lobby loading/partial/stale/error | Independent reviewer reading choice after a waiting/countdown/started moment |Last confirmed names/counts/amounts remain labeled; ready/release/rejoin unavailable until local retry restores confirmation; no money changes. Fixed loading has no request/timer. |
| Public rows/counts | Waiting1, countdown2, started frozen2 |Public name + Tú + text connection/readiness; own Listo only changes own readiness/count; a person silhouette indicates occupancy, with ✓ reserved for Listo. Started unused seats are crossed, never offered as replacements. Started Guayoyo can be disconnected while remaining in the frozen roster. |
| Empty/loading/error | Reviewer selects list fixture |Specific explanation and local consult/show/retry control; fixed loading explicitly has no active request. |
| Partial/success | Partial choice or local recovery |One known offer remains; textual partial feedback; recovered state has an explicit success notice. |
| Reservation failure | Reviewer selects known unsuccessful outcome then reserves |Error alert,500/0 unchanged;retry after selecting successful independent outcome. |
| Long content / narrow / landscape | Reviewer checkbox and viewport |Room and participant names wrap, terms/table stay within page width; native disclosure keeps long payout details readable. |
| Keyboard/navigation | Skip link; condition/ready/action controls; competitive rejoin | Focus moves to new heading; visible control focus; rejoin navigates to the local competitive page. |
| Assets/motion/errors | Local bundle loads and reduced motion |Accepted cover/mascot/wordmark/font reused; inline editable open/occupied/closed seat SVG and initial participant badges; no request writes, external assets or decorative animation. |

No automatic network progress, server timing, persistence, actual login, reservation, game launch or balance operation is provided. Independent reviewer controls reset only their synthetic fixture. Post-start annulment/refund is explained but not simulated as a participant action; it belongs to actual platform outcomes, not a convenient lobby transition. The current local competitive destination now replaces the original pending dialog.


## #88 — selected A competitive family

Current [competition](competition.html), [source-backed handoff](competition-integration.md) and [evidence](../../docs/work/spec83/issue-88.md) replace the owned presentation. The original #68 [state inventory](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/STATES.md#68--competitive-family) and [checks](../../docs/work/spec64/issue-68.md) remain historical.

| State / trigger | Feedback and supported next action | Boundary |
| --- | --- | --- |
| Connecting / entry or retry | Native heading focus; last fixed view/last signal; input disabled; select active or rooms. | Started two-person roster, same match and single entrada. No actual transport or admission. |
| Active / explicit review action |02:14/248, compact clock/mass HUD, own-follow ONE kit, own bands/diamond, rival dots/number and exact food shapes/values. | Fixed sample, no timer/simulation/live activity/RTT/FPS. |
| Menu / button | Continuing-time copy, current unsaved opposite control placements and input help; return/Escape. | Menu resets local held request but never pauses competition or clears selected last-view art. |
| Reconnecting / review selection | Uncertain last points/time/effect, continuing time and no automatic refund/replacement; retry connecting or choose recovered sample. | Controls reset/disabled; frozen roster/entry unchanged. |
| Partial / review selection | “Datos parciales · última vista”, “Última señal” and explicit local-only input feedback. | Not a newly accepted partial protocol or fresh current snapshot; no invented missing participant. |
| Error / review selection | Unavailable heading, retained last snapshot, same-match retry/recovered example or rooms. | No cancellation/refund/new-match operation. |
| Recovered / explicit local action |02:06/256 and same match/two participants/one entrada; controls usable. | Independent chosen fixed moment, no measured reconnect or automatic progress. |
| End / review selection |00:00/312 and unconfirmed-result context; later pending receipt link/rooms. | Clock does not prove save_outcome, positions, prize or settlement. Receipt is another explicitly later fixed example. |
| Escape / any dialog | Return menu focus; connection/end state persists. | Only panel closes, no retry/reset/financial result. |
| Effects / fixed selector plus held button | Shared paid/empty/disabled/protected mapping; no boost from empty/disabled or protection; release/cancel/lost capture/blur/hidden/resize/pagehide/menu/state clears held request. | Input request and selected synthetic snapshot effect differ. Last-known signals remain labeled under uncertainty. Exact own credit availability is not an existing snapshot field. |
| Crowded / separate reviewer checkbox | Clearly separate art region,12figures/70natural/10collision from same kit. | Actual stage remains2; no late admission, practice roster or capacity claim. |
| Long names / five sizes | Upward wrapping with≥4px clearance;44px controls, visible focus, native heading/Escape/return and opposing touch placements. | Emulation only; required physical devices/performance remain pending. |
| Empty/account/funds | No empty arena for an already-started participant; existing gated upstream navigation retained. | No authentication, storage, workers, sockets, money/result/ranking operations. |


## #89 — current receipt and shared data family

| Family/state | Visible feedback | Next action / boundary |
| --- | --- | --- |
| Settled positive | Own60 mass points/position1 distinct from entry100, prize122, net+22;400/60/340 pot/fee/pool; full standings | Culebreo details, rooms, ranking, prose. Source schedule; no real settlement. |
| Settled partial recovery | Entry100, prize98, net−2; “Pérdida neta” | Same paths; prize below entry is not profit or interruption refund. |
| Tied match places | 1,2,2,4 and86.50 prizes for occupied second/third places | Explains173/2, exact hundredths and saved remainder order. |
| Zero net | Independent allowed2-person,0%-fee offer; tied first places each receive100 | Zero profit/loss; retained conditions distinguish this from the15% four-person offer. |
| Pending / settlement review | Valid saved60 points/position1; separate labels, unconfirmed prize/net/fee/pool and no settled standings | Consult retains the same fixture and announces it. Later recovery-review without valid outcome keeps points unknown instead. |
| Full interruption refund | No final points/rank; refund100, no prize, zero net, no commission; no settled standings | Rooms or explanation; no participant annul action, partial match does not resume. |
| Ranking | Superseded by the maintained #92 family below | Historical #69 evidence remains tied to its original revision. |
| Own result | Complete current positive/zero/loss/no-result behavior is in #92 below | No nonpositive winners-list rank. |
| Receipt loading / error / unavailable | Specific heading/status and bounded recovery | Reopens same synthetic state; no network request or financial result is claimed. |
| Receipt empty | No invented receipt/result | Explore games or restore complete fixture. Ranking empty populations are in #92 below. |
| Receipt partial / success | Missing rows disclosed; recovery confirms only completed display | Restore complete sample with focus on its status; pending stays pending. |
| Long content / prose | Source-valid large financial example, wrapping names and explanatory paragraphs | Keyboard disclosure and vertical reading; no new terms/consent policy. |

All states use unchanged local assets and are independently reviewable without competition, application, database, accounts or balance mutations. [#89 evidence](../../docs/work/spec83/issue-89.md) records the current presentation/finality checks and remaining target gaps; [#69](../../docs/work/spec64/issue-69.md) preserves original arithmetic evidence. The competition's pending URL opens an explicitly later independent saved-result sample, never a clock-triggered award.


## #90 — selected A account family

[account.html](account.html) supplies seven calm selected A local families with one shared shell/form/notice treatment and a restrained existing mascot; [browser target](../../test/e2e/identity_account.spec.ts) exercises their behavior. [Current evidence](../../docs/work/spec83/issue-90.md) and [source-backed handoff](account-integration.md) supersede the historical [#70 composition/evidence](../../docs/work/spec64/issue-70.md). Query values are allowlisted fixture selectors, never authentication. No storage, account, mail or deployed service is used.

“Validar campos” validates retained inputs from either the reviewer control or a direct `state=invalid` URL. Valid data returns to ready without a false summary; invalid data receives indicated associated errors. Initial invalid specimens therefore never claim fields need attention without identifying those fields. Login/lookup identifiers use the source's 160 UTF-8-byte ceiling; registration/email changes retain their distinct 160-grapheme limit. Confirming an email change updates the sample's verified destination. An ordinary failed settings submission validates only its own form; the explicit reviewer validation example may inspect all forms. Reviewer controls are collapsed outside player content. Connected in-document links retain fixture/long selectors and useful fictitious identifiers without putting input values in URLs or copying passwords. Back returns to the retained form, with heading focus. Successful local name completion appears in the sample account facts; it changes no real public name.

| Family | Applicable variants | Behavior / boundary |
| --- | --- | --- |
| Catalog account | Signed-out entry; verified/unverified profile; long name | Full-name native dialog retained; actual access/settings links added. Practice/rooms/future-game paths remain. |
| Login | Ready, invalid, fixed submitting, generic failure, confirmed sample | Retains identifier. No verification prerequisite or mail action. Confirmation sample creates no session. |
| Registration | Ready, invalid, fixed submitting, requested sample, delivery failure | One terms checkbox.3–20 ASCII username; new password12–72 graphemes/max72bytes/NUL excluded. Email@, no whitespace/comma/semicolon/NUL, max160. No availability/registration API. |
| Verification/resend | Ready/public request, invalid, fixed submitting, generic requested, failure, expired/invalid/used, valid-link confirmation, wrong-account/recent-access required, confirmed sample | Seven-day single-use meaning; deliberate resend and prior-link preservation. Confirmation never signs in/resets. Verified status survives link expiry/mail outage. Unverified browsing/Práctica remain. |
| Recovery | Ready, invalid, fixed submitting, generic request, failure | Previously verified address only.15-minute single-use link, generic response, one-minute/hour/day sending limits. No inbox/account discovery. |
| Reset | Ready, invalid/mismatch, fixed submitting, expired/invalid/used/wrong-session, saved sample | New password rules. Old sessions close; normal login next; any existing second factor remains active. Expired view hides form/offers recovery. |
| Settings | Current immutable name/email, verified/unverified, older accepted terms, errors, fixed submitting, email pending/confirm, password saved, delivery failure, expired change link, recent-access required | Seven-day change link; existing eligible-account page admission uses10-minute access and mutations use20minutes. Unverified settings is a synthetic fixture; real integration retains the eligibility/verification gate. Old email stays until explicit confirmation. Actual accepted metadata differs from latest; no repeat consent. Long name/email stress wraps. |
| Incomplete username | Ready, invalid, fixed submitting, saved sample | Only name is completed; no consent/adult checkbox. Long stress labels remain invalid as new names. |
| Terms dialog | Open, heading focus, keyboard/Escape, touch close | Scrollable native modal in short landscape; focus returns to trigger. Existing terms paraphrased, no new policy. |

Empty lists, live sessions, true mail/availability, real verification/reset tokens, MFA and request timing are outside this seam. Five sizes and touch contexts supply local layout evidence, not physical-device acceptance. No state depends on motion or color alone.


## #91 — current chapitas/activity extension

[chapitas.html](chapitas.html) keeps exact #71 base383,33 available/100 reserved:500−100+83,33−100, gameplay net−16,67. Long fixture is90.000.000.000−100+99,99−100 =89.999.999.899,99 available/100 reserved, net−0,01. A failed10recarga contributes nothing. Unknown account query fails signed out. [Source/fields/read contract](chapitas-integration.md) separates existing support from future completeness binding; [historical #71 acceptance](../../docs/work/spec64/issue-71.md) remains identifiable.

| State / trigger | Feedback and recovery | Boundary |
| --- | --- | --- |
| Confirmed/default | Separate available/reserved summary; rooms, recarga/activity/ranking links;6 newest-first synthetic rows | Owner/unit scope and fixed06/11/2026,10:30 Caracas timestamp; no current-server-read claim. |
| Signed out / unverified | Hide wallet/forms; actual login/verification destination plus fixture-preserving practice and public ranking | Existing confirmation gate, no local authentication or bypass. |
| Invalid/insufficient/capacity | Associated alert, retained text, invalid field focus and correction | Whole positive recharge; cents withdrawal; exact max and available/reserved/incoming capacity. |
| Submitted/pending | Focus request heading; ◷ Pendiente; blocked second submit; no automatic transition | Recharge credits nothing, incoming capacity separate; withdrawal available→reserved. |
| Completed / failed | ✓ Completada or ! Fallida, exact distinct credit/hold removal/release | Independent reviewer outcomes, not player/provider controls. No “Retiro pagado”, Bs delivery, prize or profit. |
| Reset | Retain both values/focus source input, restore synthetic base | Explicit example reset, no real cancellation/retry. |
| Empty/new wallet | Known0/0; no list; ordinary refresh stays empty; “Ver ejemplo con movimientos” selects populated sample | No initial credit/grant promise or zero inferred from failed read. |
| Loading / error / unavailable | Balances “Sin confirmar”; unknown count; fixed message and local recovery | Unknown is not zero. No actual query/spinner/retry mutation; chosen request remains pending. |
| Partial |3of6 rows; last-confirmed balance/time; missing rows explicit; recover same request | No account-wide history promise or recalculation from visible rows. |
| Stale |6older rows; last-confirmed balance/time and explicit outdated message; consult sample | Retained same-owner fixture, no currentness/completeness claim or request completion. |
| Recovered | Six-row sample/confirmed synthetic timestamp, request outcome preserved, activity heading focus | Read recovery is independent of financial finality. |
| Long amounts/Spanish | Exact final cents stay unbroken; wrapping units/names, stacked rows/forms | Existing max and alternate consistent history, no new financial policy. |
| Real payments unavailable | Plain unavailable region, no cash action or real balance | Provider/provenance/cost/privacy/launch deferred. |

Account/long/new-wallet population switches reset requests; activity read switches preserve them. Local static controls never store/transmit input or call a wallet/provider/mail/API. Current application's last100 cap is explicit; no cursor/complete-history contract is invented. [#91 evidence](../../docs/work/spec83/issue-91.md) records actual browser checks and remaining physical/target limits.


## #92 — ranking, complete participation and own result

The selected A family is [ranking.html](ranking.html); reviewer scenario/response/own selectors are explicitly synthetic and separate from player controls. Changing a reviewer selector alone performs no read. Loading a scenario starts a fresh local population while retaining the selected period. No account or financial operation occurs.

| Trigger/state | Visible result | Next action / contract |
| --- | --- | --- |
| Entry | Culebreo / Esta semana; complete12/14 population, ten positive leaders, own loss | Hoy / Esta semana / Histórico; each changes only the local selection. |
| Complete A/B/C/D | B+50 then A+10;2 de4; C−10 or D0 preserved personally | Every positive and negative constituent result is aggregated first. |
| Own positive / outside top / loss / zero / absent / signed-out | Exact signed amount, truthful position or explicit no-result/access text | Positive own A at12 remains visible outside ten. Nonpositive own has no public position. |
| Empty population / nonpositive population |0 de0 versus0 de2, different explanatory text | No invented ranked rows or own zero. |
| Loading | Current selection is busy; same-scope prior data labeled anterior if available | Refresh disabled until completion; period controls remain usable. Repeated selected-period action performs no extra read. |
| Complete / recovered | One complete list/count/own/cutoff bundle with last-success time | Manual refresh only; idle time and name-only rendering do not poll. |
| Error / partial / unknown / wrong cohort | Same-scope older complete data stays explicitly anterior; otherwise “Resumen no disponible” | Retry preserves chosen period. Partial current payload never supplies Y or a fabricated zero. |
| Deferred A→B→A | Old A and B completions cannot replace latest A | Monotonic request token plus scope, controlled promises and local-only read counts. |
| Late settlement/correction | Weekly four-account example becomes3 de4 while Hoy remains2 de4 | Finished Monday, settled Thursday: no read-driven settlement; explain possible historical changes. |
| Ties / large / long names | Shared positions and exact1.650.000.000,00; names wrap at all five viewports | Local Montserrat/marks/mascot, keyboard/44px touch/focus, explicit units; no new artwork. |

Actual RED/GREEN, native model coverage, browser/V8 observations and remaining backend/physical-device limits: [#92 evidence](../../docs/work/spec83/issue-92.md).


## #93 — current future-game catalog destinations

Current artwork and title composition replace the #72 presentation in place. The [original state inventory](https://github.com/loldlm1/juegamuchachon/blob/37b79f005547bb4852176cfb1f9a0a2ffeb03d07/design/identity/STATES.md#ticket-72--future-game-catalog-destinations) remains historical; no future game becomes playable. See [#93 evidence](../../docs/work/spec83/issue-93.md) and [source-backed handoff](future-concepts-integration.md).

| Family | State / trigger | Visible feedback and safe next action | Local check boundary |
| --- | --- | --- | --- |
| Future concept/catalog | Available or partial catalog | Two distinct covers/title treatments; “En proyecto”, disabled “Aún no disponible”, enabled “Ver propuesta”. | Browser navigation and five viewport captures. |
| Future concept/detail | Open card, direct `#corredera` / `#pinta-la-zona`, browser back/forward | Named focusable heading, genre, same cover, explicit unavailable status and illustrative-proposal caveat. Return to games or “Ver Culebreo” information. | Both direct routes, history and next action exercised. |
| Future concept/permission | Signed out, confirmed or unverified synthetic account | Proposal remains browsable/unavailable regardless of account; no fake login, notification or registration action. | All three account fixtures exercised. |
| Future concept/unavailable | Catalog reviewer chooses unavailable | Both remain in project; detail next action explicitly says Culebreo also unavailable. Information link remains honest. | Browser exercised, no mode action added. |
| Future concept/empty | Catalog reviewer chooses empty | Existing empty message/recovery restores the catalog and proposal links. | Browser exercised; no new network state. |
| Future concept/long | Reviewer text checkbox | Longer genre-specific proposals wrap within the same card/detail hierarchy. | Five target viewport captures; no horizontal overflow. |
| Future concept/assets | Large1120px and small640px exports, title vectors | Text-free opaque masters/export crops with visible faces, separate exact title layers. | Local decode/network checks, proof sheet, actual rendered review. |

#93 delivers bounded static catalog concepts, not either game. Image delivery failure shows “No pudimos cargar esta ilustración. La propuesta sigue en proyecto.” and hides the failed cover; failed detail title art reveals its native text heading. Successful delivery restores artwork. Names, unavailable state and navigation remain usable. Dedicated future-game loading/error/success/registration states do not apply: opening a proposal is immediate in-document information, with no download operation, submission, queue or match. Existing catalog empty/error/fixed-loading/recovery states remain unchanged. Shared shell/account/game tests retain their own scope; full-game/device acceptance remains outstanding.


## #73 / #94 — rendering lab states

| Trigger/state | Visible feedback and next action | Boundary |
| --- | --- | --- |
| Initial loading | “Preparando recursos locales…”; run disabled | Actual local font/head/SVG preparation; no network service. |
| Ready/no attempts | Quiet fixed scene, workload/backing/quality labels, pending judgment; run | No decorative motion or fabricated timing. |
| Density/treatment selection | Same seed/counts and pose; explicit reduced/matched quality label | Sparse2/12/2 and crowded12/70/10 art-only fixtures. |
| Running | Current density/treatment/repeat status; stop enabled, setup locked |30warmup+90measured frames,3repeats, rotated order, bounded18attempts. |
| Interrupted/partial | Retained completed/partial rows and reason; export or rerun | Reviewer stop, hidden page or changed surface cancels; no successful zero-fill. |
| Failed attempt | Retained reason/samples; remaining bounded protocol or export |8s deadline or drawing exception is not discarded. |
| Complete |18attempts, distributions and cautious judgment; export/rerun | Local observations only; no automatic target-performance approval. |
| Resource error | Specific preparation error, reload to retry | Run stays unavailable; no fake success. |

Permission/account state is inapplicable: this review page has no account or external operation. Actual hardware/browser targets and new-game mechanics remain outside this scene.


## Integrated account/chapita transitions

Verified settings (including the older-terms metadata fixture) reach the confirmed chapita specimen. Unverified settings and chapita gates reach the actual verification view with the unverified fixture retained; signed-out gates reach login. Explicit confirmed new-email selection updates the local settings link with the verified destination. These are local sample transitions, with no authentication or financial authorization. Ranking and the competition-to-pending-receipt route remain unchanged.


## #95 — assembled access and reviewer navigation

Signed-out catalog practice/room dialogs offer the actual local login specimen. The unverified room dialog offers the actual unverified confirmation view. Switching contexts clears the previous action, preserving one relevant next step; signed-in/unverified practice still leads to its own scene. The direct signed-out practice gate offers login while its scene remains hidden. These fixture links never grant permission.

The reviewer index connects all six journeys and account/chapita/ranking masters, proofs and lab. Conditions/lobby retain their explicit local offer/reservation steps. Real pending-settlement or pending-request semantics remain separate from implementation status; neither consultation nor navigation advances a financial outcome. See [#95 evidence](../../docs/work/spec83/issue-95.md) for assembled browser/relocation checks, delegated local review and retained target limits.


## Ticket #84 — selected treatment seed

The [historical selected seed](https://github.com/loldlm1/juegamuchachon/tree/cb4f2df57a242ba0d8d31c2623e8958b8cfd4779/design/identity/treatments) presented selected A with catalog/info navigation, access fixtures and art proofs. Its current route now opens the maintained main catalog; joined art/effect/anchor checks live in the kit and Práctica. Its existing gate destinations and natural/valued-collision-food meanings are preserved. Protection hides boost trails; those selectors were reviewer fixtures, never game controls. `treatment=clean` shows A with an explicit B-retirement notice. Unknown/missing treatment values show A without that notice. No storage, worker, game socket, account or financial operation occurs.

The owner selected the actual direction at PR #96/head `7f1cc5b`, source `803aebe`; [selection evidence](../../docs/work/spec83/selection-84.md) and the [source record](treatments/README.md) preserve exact scope, original comparison and inherited physical/performance gaps. Requested neck/halo refinement belongs to #85; expanded families and the complete design 0.2.0 package retain their separate acceptance status.

## Spec132 T02 — scoped standalone discovery

| Family | State / trigger | Visible behavior |
| --- | --- | --- |
| Candidate discovery | Patio / Umbral, reviewer-only selection | Authored local roles, type, native marks/sketches and four directed rasters; both remain proposals pending T06. No account/session/service result is implied. |
| Future Culebreo | Catalog → detail → return/direct/history | Whole static3:2 illustration, “En proyecto”, explicit practice/room unavailability, disabled unavailable action and real focused return. No Canvas/Pixi Culebreo mount, waitlist, notification or fake play action. |
| Artwork | Real loading/ready/error; reviewer fixed loading/failure | Stable native title/frame/status/description/actions survive missing art. Disposal removes owned listeners and image loads; successful local reload restores art without granting availability. |
| Existing Rebulú | Entry/start/restart/end/exit or late startup/animation | Existing T01 local mechanics/lifecycle remain; temporary inherited functional dark roles and inverse mark avoid accidental light-page piece recolouring. Reviewer selection is disabled while mounted; exit restores the selected discovery system. Candidate game art follows at T03. |
| Responsive/focus/motion | Narrow/landscape/desktop, keyboard/touch emulation/reduced motion | Natural vertical scrolling, readable wrapping,44px controls, visible focus and static alternatives. In-page skip anchors retain the mounted view; navigation disposes first and focuses the meaningful destination/return action. |

## Spec132 T05 — bounded account, financial and admin states

The [connected standalone slice](standalone/README.md#t05-utility-and-administrator-comparison) adds login ready/associated invalid/first-invalid focus/local pending/generic failure, distinct recovery and generic local response with focused heading. Reviewer-fixed pending explicitly has no active request; route/candidate disposal rejects obsolete completion and clears passwords. Financial reads show confirmed/unknown/known-zero/long alternatives: unknown has no receipt and retries the same known sample, zero remains zero, and the loss sign/cents survive narrow layouts. Administration uses equivalent labelled native list/description rows, fixed counts, wrapped private `.invalid` addresses, long exact amounts and absent-wallet labels; no operational action exists. Both themes return to their own discovery entry and preserve native skip-anchor/ordered hash navigation. These checks confer no real access, mail, financial finality or target acceptance.
