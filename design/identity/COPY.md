# Canonical Spanish copy inventory

Status: the initial catalog copy retains its exact #65 approval on 2026-11-05. The assembled local Spanish copy, artwork and mockups were subsequently owner accepted as the initial frontend design **0.1.0** on the same date; physical/full-target and art-performance acceptance remain pending. Agent documentation is English; all player-facing proposed text is Spanish. Source pointers below refer to the unchanged application at the original review baseline `5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. This record proposes later integration wording; it does not change application labels or routes. [ADR 0008](../../docs/adr/0008-registration-verification-and-consent.md) remains authoritative for verification and one terms acceptance.

The following first table preserves the **historical0.1 catalog** editorial decisions; exact [initial source](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/index.html) retains the accepted punctuation. Current0.2 catalog wording is below.

| ID / context | Current source / current text | Historical0.1 catalog wording | Preserved meaning |
| --- | --- | --- | --- |
| catalog.title | `lib/juegamuchachon_web/controllers/page_html/home.html.heex:5`: “Catálogo de juegos” | “¿A qué jugamos?” | A catalog invitation, with games directly below it. |
| catalog.welcome | Same file, line 6: “Descubre nuestros juegos y sus modalidades.” | “Una partidita, un buen reto y ganas de pasarla bien.” | A brief warm welcome, not a claim about supported modes or unlimited games. |
| catalog.support | Same file, lines 67–70: technical candidate/arena paragraphs | “Muévete con maña, recoge comida y encuentra tu espacio en la arena.” | Brief game discovery copy; detailed room/release conditions are not removed from their future destination. |
| game.identity | Same file, lines 64–70: current Serpientes candidate display | “Culebreo” | Selected display concept in this package only; no runtime identifier, release or route rename. |
| catalog.open | No corresponding separate information action; existing cards directly launch a mode | “Ver juego” | Opens local game information, does not enter a match. |
| game.competition | Same file, lines 72–76: “Entrar a competición” | “Ver salas para jugar” | Starts room selection. Player must review its conditions before entering; no immediate match or prize promised. |
| game.competition.help | `lib/juegamuchachon_web/live/rooms_live.ex:268`: choose a room and review conditions | “Elige una sala y revisa sus condiciones antes de entrar.” | Preserves the room/conditions boundary. No invented entry value, duration, payout or player count in catalog copy. |
| game.practice | `lib/juegamuchachon_web/controllers/page_html/home.html.heex:78`: Práctica mode | “A practicar” | Browser-local solo practice, not competitive admission. |
| game.practice.help | Same file, line 70; `components/game_components.ex:117`: local bots, no entry/prizes/balance changes; `router.ex:110–115` and `page_controller.ex:43–50`: sign-in required | “A tu ritmo” with local-bot explanation and sign-in boundary | Signed-in practice needs no email confirmation and has no entrada/prizes/balance/ranking effects. Anonymous visitors may browse, then sign in to practice. This specimen does not implement a game. |
| account.signed-out | `lib/juegamuchachon_web/components/layouts.ex:38`: “Iniciar sesión” | “Entrar” | Account access label. Practice requires sign-in; competition and room access require confirmed email. No real login or automatic account action occurs. |
| account.signed-in | Same file, signed-in navigation | Synthetic player name, with accessible “Perfil de …” | Compact navigation may ellipsize; full name is accessible and visibly wraps in profile information. No real profile, balance or logout is performed. |
| account.unverified | `lib/juegamuchachon_web/controllers/page_html/home.html.heex:12`: “Puedes explorar y practicar. Verifica tu correo para competir y usar saldo.” | “Confirma tu correo para competir. Mientras tanto, puedes explorar y practicar.” | Browsing/practice remain available to an unverified signed-in player; confirmation needed for room access, competition and financial actions. No resend mail is sent from the catalog. |
| account.permission | `lib/juegamuchachon_web/controllers/page_controller.ex:67`: “Verifica tu correo antes de competir.” and `router.ex:90–96`: confirmed room access | “Confirma tu correo para competir y ver salas” | Does not silently verify, log in, expire verification or add an adult declaration. |
| catalog.future | `lib/juegamuchachon_web/controllers/page_html/home.html.heex:92`: “Estamos preparando este juego. Aún no está disponible.” | “En proyecto” + “Aún no disponible” | Corredera/Pinta la Zona are future unavailable concepts; no release date or playable mechanics promised. |
| catalog.unavailable | Same file, lines 58–62 and 82: modes closed for new access | “No disponible por ahora” | Clear temporary unavailability, both mode actions disabled in this fixture; no fake reconnect/reservation rule implied. |
| catalog.empty | No corresponding visible empty catalog specimen | “Todavía no hay juegos por aquí” / “Ver todos los juegos” | Explains synthetic empty content and gives an immediate local recovery action. |
| catalog.error | No corresponding visible catalog error specimen | “No pudimos mostrar los juegos” / “Volver a intentar” | Explicit synthetic error, recoverable inside the bundle without network or external effects. |
| catalog.loading | No corresponding visible fixed loading specimen | “Buscando tu próxima partida…” / “Mostrar catálogo” | Explicit fixed synthetic loading example; does not imply an active network request. |
| catalog.partial | No corresponding catalog feedback specimen | “Puedes explorar Culebreo. Las próximas propuestas siguen en proyecto.” | Available game and future unavailable concepts coexist without promising implementation. |
| catalog.success | No corresponding catalog recovery specimen | “Listo, ya puedes volver a explorar los juegos.” | Local fixture recovery only, no account/game/financial success implied. |
| catalog.long | Existing long candidate description, lines 67–70 | “Una partidita para estirar los reflejos” plus extended synthetic descriptive text | Stress specimen, no gameplay parameter or reward promise. |
| catalog.return | No separate current game-information navigation | “Volver a juegos” / “Volver al juego” | Stable return action from detail/dialog. |

The initial0.1 catalog at the exact link above is the source for that historical punctuation; the maintained main catalog now uses the0.2 wording below. This table records the traceable editorial decision; the family sections below record the delivered context/current/proposed/meaning decisions. Their actual local pages are linked from the reviewer index and included in the accepted design 0.1.0 baseline; physical-target and art-performance acceptance remain separate.

## #87 — rooms, conditions and named lobby

Current selected A proposals are rendered in [rooms.html](rooms.html), using synthetic public names and chapitas only. [#87 evidence](../../docs/work/spec83/issue-87.md) supersedes the current #67 composition; its exact [historical accepted source](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/rooms.html) remains identifiable. The existing source is the meaning reference, not an instruction to alter its behavior.

| Context | Current source / meaning | Proposed Spanish | Preserved boundary |
| --- | --- | --- | --- |
| Room entry | `rooms_live.ex:320–329`, list occupancy and conditions link | “Escoge tu sala” / “Ver condiciones” | Selecting or reviewing an offer does not reserve a place or entrada. |
| Offer | `rooms_live.ex:331–361`, terms before admission | “Condiciones de esta sala” / “Primero revisa, después reserva” | Entry, commission, duration, participant bounds, start and connection rules are visible before reserving; the offer's conditions are retained. |
| Saved gameplay rules before reservation | `GameComponents.instructions/1`, `SnakeSteeringProfile` and its saved boost/contact/comeback conditions | “Cómo se juega esta partida” | Readable scoring/growth, wider turns, boost cost, collisions, retained mass and protected reappearance are inspectable before reserving. Points are not chapitas; no new acknowledgement or mechanic. |
| Saved offer while holding a place | Same saved start/connection paragraphs as the offered conditions | “Ver condiciones guardadas” | The native disclosure preserves 180-second/full/all-ready start terms, 30-second first connection and last-tab release terms without resetting the hold or Listo. Gameplay rules remain separately readable. |
| Reservation | `rooms_live.ex:411–427`; `Rooms.reserve/3` | “Reservar 100 chapitas y mi plaza” | Separately explains available-to-reserved movement and authorization to commit once when the match begins. No commission at reservation. |
| Balances | `rooms_live.ex:305–309`; `Rooms.reserve/release/start_locked` | “Disponibles” / “Reservadas” / “Entrada comprometida: 100 chapitas.” | 500/0 before, 400/100 held, 400/0 after start, 500/0 after pre-start release. Committed entrada is outside the available/reserved amounts; it is not credited as a prize. |
| Availability | Current full/status checks | “Llena · 4 de 4” / “No admite nuevas reservas” | Conditions remain reviewable, but reservation is disabled and another-room navigation is available. |
| Waiting | `rooms_live.ex:364–385` | “Tu plaza está reservada” / “Falta otra persona conectada…” | One connected example participant is below the minimum of two; Listo does not start it alone. |
| Ready/countdown | `Rooms.reconcile_active_locked/2:798–847`, connected minimum and saved deadline | “Nos estamos preparando” / “Inicio en 02:35” / “Listo puede adelantar el inicio; no autoriza otro cobro.” | Fixed review moment; starts at minimum connected, early if full/all ready; new arrivals do not extend, dropping below minimum resets; ready is not required at deadline. |
| Disconnect/rejoin | `rooms_live.ex:352–355,387–400` | “La partida ya comenzó” / “Volver a mi partida” | Competitive time continues, entry remains committed, roster has no replacements, rejoin has no second entry. Rejoin opens the local connecting specimen in #68; no new entry. |
| Pre-start exit | `rooms_live.ex:430–437`; `Rooms.release/6` | “Salir y liberar reserva” / “Reserva liberada” | Returns the held 100 to available without commission; distinct from refunding a committed entry or receiving a prize. |
| Pre-start cancellation | `rooms_live.ex:301–303`; `Rooms.cancel_waiting_locked/1` | “La sala fue cancelada” / “Cancelada antes del inicio” | Explicit pre-start cause and released reservation. No unsupported post-start cancellation control is offered. |
| Annulling a started match | Glossary / existing room explanation | “Si una partida ya iniciada se anula, se devuelve la entrada comprometida completa, sin comisión.” | Supporting explanation only; there is no participant annul/refund action in this slice. |
| Loading/empty/error | Bounded synthetic review fixtures | “Buscando sala para ti…” / “Todavía no hay salas” / “No pudimos mostrar las salas” | Fixed loading is labeled; local recovery is available. No unseen request is claimed. |
| Partial/recovered list | Bounded synthetic review fixtures | “Solo pudimos mostrar parte de las salas…” / “Lista de ejemplo recuperada.” | Known visible offer remains usable; reviewer can consult another complete fixture. |
| Public rows | Required waiting-read delta; existing started-match `Games.public_roster/1` is separate | “Quiénes están en la sala” / “Arepita · Tú” / “● Conectado · — Sin marcar Listo” | Public usernames only; readiness is independent of connection. Initial badge is decorative, not an avatar feature or identifier. |
| Unconfirmed lobby | Proposed read presentation, fixed reviewer fixture | “Última vista confirmada” / “Volver a consultar sala” | Old names/counts/amounts are labeled; no release/commit/new hold is inferred from failed read. Technical freshness/contract lives in reviewer documentation. |
| Last connection lost before start | `Rooms.reconcile_active_locked/2:798–810` | “Tu reserva se liberó” / “Sin reserva · antes del inicio” |500/0; no guaranteed waiting-seat rejoin entitlement. Started reconnect remains separate. |
| Reservation error | Representative unsuccessful reservation, no hold | “No se completó la reserva…” | Explicitly no place/chapitas held in this fixture, with retry; it does not represent an ambiguous real network timeout as success. |

Exact prize examples use the existing adaptive schedule at entrada100 and commission 15%: two players 120/50 plus 30 commission; three 121/86/48 plus 45; four 122/98/75/45 plus 60. Empty places never fund prizes. Tie and net-benefit explanations retain existing meaning. Account gating in the catalog stays in effect: confirmed example accounts reach room review; signed-out/unverified examples retain the truthful access dialog and browsing/Práctica access rules.

## #66 — Práctica/game-art copy

| ID / context | Current source / meaning | Proposed wording | Preserved meaning |
| --- | --- | --- | --- |
| practice.invite | `page_html/home.html.heex:78`, signed-in practice route | “A practicar” → “Explorar práctica” in the review dialog | Sign-in required; email confirmation not required. Sample link is local, no real session. |
| practice.instructions | `components/game_components.ex` practice instructions; ADR0004 | “Agárrale el truco” / “A solas con un bot, en tu navegador.” | Browser-local solo practice, no competitive room or human opponent implied. |
| practice.no-effects | Same component and glossary Práctica | “Sin entrada, premios ni cambios en tus chapitas o ranking.” | No admission, balance, reward or ranking operation. |
| practice.points | `games/snake.ex` natural food value1; glossary puntuación | “Recoge comida natural: cada una suma un punto de masa ganada. Crecer aumenta tu cuerpo.” | Points/earned mass are not chapitas or prizes. No invented exact length formula. |
| practice.collision-food | `games/snake_comeback.ex` collision food derived from lost earned mass | “Comida de colisión · valor indicado” / diamond with exact number | Collision food is distinct from natural food and represents mass, not a monetary pickup. |
| practice.boost | `games/snake.ex:325–345` prepaid earned-mass boost | “Mantén Impulso … consume masa ganada, nunca chapitas.” | Current acceleration cost consumes earned score/mass; no free collectible power. |
| practice.protection | `games/snake_comeback.ex` temporary protection; `snake.ex:199–201` suppresses boost | “Reaparición protegida: no hay impulso durante la protección.” | Current temporary return state, not a purchasable/collectible shield. No new duration or collision behavior. |
| practice.controls | `assets/js/snake/preferences.ts`, `controls.ts` | Mouse/left-right arrows; Space or main mouse button for Impulso; touch joystick and held Impulso; “Lado de la palanca” / “Altura de Impulso” | Existing control arrangements. Sample buttons show feedback only; no simulation or stored preferences. |
| practice.menu | Existing practice controls/menu | “Tu rato de práctica” / “Volver a la escena” / “Empezar de cero” | A local practice menu, without implying competitive pause semantics. |
| practice.completed | Existing practice local terminal flow | “¡Buena vuelta!” / “248 puntos” / “Tus chapitas y tu ranking siguen igual.” | Synthetic nonmonetary result; no premio or balance credit. |
| practice.reset | Existing local restart action | “Volver a practicar” / “Empezamos de cero.” | Reset local practice presentation, no new partida/entrada. |
| practice.error | Existing bounded local practice failure seam | “La práctica tropezó” / “Volver a intentar” | Clear local error and restart; no account/balance operations claimed. |
| practice.access | `router.ex:110–115`, `page_controller.ex:43–50`; ADR0008 | “Entra para practicar” / “Tu correo puede seguir sin confirmar.” | Signed out must sign in; unverified signed-in practice allowed. No mail or auth operation in the mockup. |
| practice.density | Art-only extension, no application copy change | “Lámina de arte concurrida; no representa la capacidad ni cambia Práctica a solas con un bot.” |12-participant stress specimen does not create multiplayer practice or new capacity. |
| practice.future | Original neon board pictured imán/rayo/corona | “Ideas de la referencia · a futuro” / “No son objetos disponibles.” | Concepts only, no powers/mechanics/skin ownership. |

## #93 — current future-game concepts

The original #72 meanings are retained in the revised A static family; its [exact0.1 source](https://github.com/loldlm1/juegamuchachon/blob/37b79f005547bb4852176cfb1f9a0a2ffeb03d07/design/identity/COPY.md#ticket-72--future-game-concepts) and approval remain historical. Current cover/title review is delegated agent review; these player-facing labels establish no availability or mechanics.

| ID / context | Current source / text | Proposed wording | Preserved meaning |
| --- | --- | --- | --- |
| future.corredera.summary | #65 provisional named card: “La próxima carrera todavía se está cocinando.” | “Una propuesta con ganas de carrera. Todavía estamos dándole forma.” | Obstacle-race proposal only; no playable release, course, movement or ability promised. |
| future.pinta.summary | #65 provisional named card: “Una nueva forma de dejar tu huella. Más adelante.” | “Una propuesta para darle color al encuentro. Por ahora, sigue en proyecto.” | Territory-capture proposal only; no map, tools or mechanics promised. |
| future.open | #65 had disabled unavailable cards only | “Ver propuesta” / accessible “Ver propuesta de Corredera” or “Ver propuesta de Pinta la Zona” | Opens concept information locally, never starts/queues/signs up for a game. |
| future.status | #65 “En proyecto” and “Aún no disponible” | Same card status; detail: “Aún no disponible. Esta propuesta todavía se está preparando.” | Unavailability persists across account, catalog and route states. Icon plus text avoids color-only meaning. |
| future.art.failure | Native illustration/title delivery error, not a game load or service outage | “No pudimos cargar esta ilustración. La propuesta sigue en proyecto.” plus native text heading if title art fails | Status, proposal name and Culebreo navigation remain available; no simulated game or operation. |
| future.art.help | No final future-art context in #65 | “Esta es una ilustración de la propuesta. Los detalles del juego quedan por definir.” | Cover characters and shapes are conceptual identity, not approved gameplay/avatar/map choices. |
| future.next | No future concept destination in #65 | “Mientras esta idea toma forma, puedes conocer Culebreo y sus opciones.” / “Ver Culebreo” | Existing available game information is the warm next step; does not start play or reserve an entrada. |
| future.next.unavailable | Synthetic catalog-unavailable fixture | “Culebreo tampoco está disponible por ahora. Puedes conocerlo y volver más adelante.” | Does not claim playability when the current fixture says no games are available. |
| future.long | Reviewer-only text stress, no current application counterpart | “La estamos pensando con calma; por ahora puedes conocer su ilustración y volver a los juegos disponibles.” after the genre-specific proposal sentence | Longer wrapping stress without added rules, date, capacity or reward. |

Exact titles/accents remain **Juegamuchachón**, **Corredera** and **Pinta la Zona**. These expressions do not rename runtime identifiers/releases or change either proposal's mechanics. The full exact copy is in the local HTML/JavaScript specimen; the table records meaning and editorial traceability.

## #88 — selected A competition, connection and end transition

Current [competition.html](competition.html) uses fixed synthetic moments and the ONE current kit. The original #68 [copy/source](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/COPY.md#68--competition-connection-and-end-transition) and [evidence](../../docs/work/spec64/issue-68.md) retain their historical design0.1 scope. Exact inspected revisions, fields/units/freshness, support/deltas and later scenarios are in [the handoff](competition-integration.md).

| Key | Existing source / current meaning | Visible copy | Preserved meaning |
| --- | --- | --- | --- |
| competition.connecting | `snake/index.ts` / `transport.ts`, authenticated fixed participant | “Volviendo a tu partida” / “Tu plaza ya pertenece a esta partida.” | Return to same match without another entrada; local active button never admits anyone. |
| competition.active | Validated authoritative snapshot fields | “TIEMPO RESTANTE” / “MASA GANADA · PUNTOS” / “2 participantes” / “Muestra fija” |02:14/248 are one fixed sample; points are earned mass, never chapitas. No live clock/result claim. |
| competition.reconnecting | Existing transport recovery | “Se perdió la conexión” / “Conservamos la última vista…” | Time continues; no automatic refund, bot replacement or repeated entry. Retry returns to connecting. |
| competition.recovered | Newly accepted same-match state, represented by an explicit local action | “Conexión recuperada · muestra fija” / “misma partida, mismos 2 participantes y una sola entrada” |02:06/256 is another independent fixed instant, never elapsed local waiting or measured transport. |
| competition.menu | Existing opposite-side preferences and menu | “Tu partida sigue” / “El tiempo de la partida continúa mientras revisas el menú.” | No pause. Placement is unsaved here; real pointer/left-right keys/held boost/touch help keeps its current meaning. |
| competition.effects | Existing enabled/authoritative boosting/protected fields; shared presentation model | “Impulso · gasta masa” / “Reaparición protegida” / “Sin impulso disponible” | Paid/empty/disabled are explicit fixture facts. Holding alone never promises acceleration; protection suppresses trail. Exact preactivation credit reason remains a conditional read addition or wording choice. |
| competition.freshness | Retained snapshot uncertainty | “Última vista” / “Última señal” / “Datos parciales” | Connecting/reconnecting/error/partial never call retained effects current. No synthetic RTT/FPS, fresh rank or result. |
| competition.input | Bounded synthetic button hold/release | “Controles de muestra · escena fija” / “Prueba los controles…” | Hold/release/cancel/blur/menu/connection reset visible request; selected snapshot effect is independent. Joystick arrow feedback never moves the snake or changes real input policy. |
| competition.error | Unavailable-view fixture | “No pudimos recuperar la vista” / “Reintentar conexión” | Last points/time/effect retained; no server pause or refund guarantee. Same match retry/rooms remain usable. |
| competition.ended | Finite clock is distinct from saved outcome/settlement | “El tiempo llegó a cero” / “Resultado por confirmar” / “Ver estado del resultado” |00:00/312 has no confirmed rank/prize/save. Link opens independently later synthetic saved-result/pending receipt. |
| competition.dismiss | Native dialog context | Escape / “Volver a la escena” | Dismiss only the panel, return menu focus and preserve state/last snapshot. No reset/retry/settlement through Escape. |
| competition.crowded | Separate reviewer-only art plate | “REVISIÓN DE ARTE · FUERA DE LA PARTIDA” / “No modifica la partida de 2 participantes” |12 figures/70natural/10collision is composition stress only, no new capacity, roster member or admission. |

## #73 / #94 — reviewer-only rendering copy

| Context | Wording | Preserved boundary |
| --- | --- | --- |
| Entry | “Abrir laboratorio de dibujo” / “REVISIÓN LOCAL · SOLO ARTE” | Reviewer tool outside player controls; no playable game. |
| Baseline | “Geometría actual aproximada · detalle reducido” | Approximation with lower detail, never unchanged whole-game or quality-equivalent baseline. |
| Matched pair | “Arte actual · trazos repetidos” / “Arte actual · detalle en caché” | Same visual source/detail; cache filtering can differ at edges. |
| Actions | “Ejecutar comparación” / “Detener y conservar” / “Guardar resultados JSON” | Explicit local sampling, bounded buffer and intentional export. No automatic gameplay or telemetry. |
| Metrics | “CPU”, “Intervalo rAF”, “Dibujos/s” with on-page definitions | CPU call duration and callback cadence, not finished GPU presentation or network/input latency. |
| Current sources | “Protocolo actual, vista previa y evidencia” / “Revisar vista previa real en catálogo y detalle” | Current measurement guide and actual movable SVG; separate Canvas submission versus preview callback/GPU costs. |
| Targets | “Dispositivos pendientes” | Physical SM-T725 Chrome and unidentified phone require their own observations. |

## #89 — current result receipt and long-form reading

Rendered sources: [results.html](results.html), [ranking.html](ranking.html) and [results.js](results.js). These are synthetic specimens; the running application and its terms are unchanged.

| Context | Current source / meaning | Proposed Spanish | Preserved boundary |
| --- | --- | --- | --- |
| Own result | `match_result_live.ex`, saved outcome and entrada/premio/net receipt | “Cada chapita, clara” / “Tus puntos” / “Tu puesto” / “Entrada comprometida” / “Premio” / “Beneficio neto” | Own points and chapitas are separate values. Per-value test units; a positive prize is not necessarily profit. Entry is not charged again while reading. |
| Positive / zero / negative | Glossary, `net_minor = prize - entry_minor` | “Beneficio neto positivo” / “Sin beneficio ni pérdida” / “Pérdida neta” | Signed exact hundredths plus explicit words; no profit styling for a positive prize below the entry. |
| Partial recovery | Glossary “Recuperación parcial de la entrada” | “Recuperaste parte de lo aportado” | A loss reduced by a prize is distinct from a full interruption refund. |
| Tie | `SnakeAdaptiveProfile.distribution/7` / `SnakeProfile.ranked/1` | “empate” / “Los empates comparten solo los premios de los puestos ocupados” | 1,2,2,4; only occupied awards split. Remainder hundredths follow saved participant order. |
| Pending | `MatchResultLive.status/1`, `pending_settlement` | “Liquidación pendiente” / “Por confirmar” | No credited prize, net or settlement time is invented; consulting does not initiate settlement. |
| Review | This fixture is a valid saved outcome with settlement requiring review | “Resultado en revisión” / “No hay una liquidación confirmada” | Saved points remain known; prize/net unconfirmed. A recovery error without valid saved result must not invent final points. |
| Full interruption refund | ADR0005 / `Recovery.refund/1`, `refund_minor=entry`, `net_minor=0`, fee0 | “Entrada devuelta completa” / “Sin ganancia por la devolución” | Full entry restored without commission, no prize, partial match not resumed. Distinct refund line; neutral zero net. |
| Ranking | Current global backend prior art; selected standalone contract now in #92 below | “Ranking de ganancias” / “Aquí cuenta la diferencia” | Complete signed aggregation, positive public list, full-population participation and separate own result. |
| Period | Selected #92 contract below; backend retains global daily/weekly bounds | “Hoy” / “Esta semana” / “Histórico” | Culebreo / week default, Caracas/Monday and finish-date attribution; exact range and available history start/cutoff. |
| Receipt empty / loading / error / unavailable | Bounded receipt specimens | “Todavía no hay partidas liquidadas” / “Cargando la muestra…” / “No pudimos mostrar los datos” / “Estos datos no están disponibles” | Fixed loading, no unseen request or outcome. Show/recover action returns the same synthetic state. |
| Receipt partial / recovered | Bounded receipt specimens | “Vista parcial” / “Muestra completa recuperada” | Missing rows are explicitly disclosed; a recovered view is not a completed financial operation. |
| Long-form | Shared data/type pattern; explanatory source/glossary text | “Leer las cuentas con calma” / “Leer el ranking con calma” | Readable explanations, no new terms policy or acceptance checkbox. ADR0008 single registration consent retained. |

Exact punctuation lives in the maintained sources. [#89 evidence](../../docs/work/spec83/issue-89.md) and [source handoff](results-integration.md) supersede the receipt presentation; [#69 evidence](../../docs/work/spec64/issue-69.md) retains original exact fixture arithmetic/history. “Ver Culebreo”, rooms and the Culebreo ranking are real local destinations. No new asset, financial policy or direct owner approval is claimed.
## #90 — selected A account access, confirmation and recovery

Current [account.html](account.html) is the calm selected A revision under [owner delegation](../../docs/work/spec83/owner-direction.md). [ADR 0008](../../docs/adr/0008-registration-verification-and-consent.md) and the unchanged source govern policy; the [source-backed handoff](account-integration.md) distinguishes support, required bindings and later validation. [#90 evidence](../../docs/work/spec83/issue-90.md) records current checks. [#70 evidence](../../docs/work/spec64/issue-70.md) remains historical. All outcomes identify the local sample; no account or mail event occurs.

| Context | Current source / wording | Proposed wording | Meaning preserved |
| --- | --- | --- | --- |
| Login | `live/user_live/login.ex`: “Iniciar sesión” / “Usuario o correo” | “Entra a tu cuenta” / “Tus datos de acceso” / “Entrar” | Identifier/password login. Confirmation is not a login prerequisite; settings sensitive changes need recent access. Login does not send mail. Legacy login does not acquire a new12-character minimum. |
| Login error | `user_session_controller.ex`: “Usuario o contraseña inválidos” | “Usuario o contraseña inválidos. Revisa tus datos e intenta de nuevo.” | Generic response, retained identifier, no account enumeration. |
| Identifier versus email length | `Accounts.get_user_by_identifier/1`, `UserSessionController.create/2` versus `User.validate_email/2` and installed Ecto length validation | Identifier error: “Escribe tu usuario o correo de hasta 160 bytes UTF-8”; email error retains “hasta 160 caracteres” | Login/lookup has a 160-byte ceiling; registration/email-change has a 160-grapheme ceiling. New-password graphemes/bytes are also distinct. The local sample does not silently replace either policy with UTF-16 units. |
| Registration | `registration.ex`: “Crear cuenta” and simulated-chapita notice | “Crea tu cuenta” / “Tu nombre y acceso” / “Crear cuenta” | Free simulated nonredeemable chapitas, no financial promise. Sample confirmation explicitly states no account was created. |
| Public username | `accounts/user.ex:username_changeset/2`, registration/username HTML | “De 3 a 20 letras de la A a la Z, números o guiones bajos. Será público y no se podrá cambiar.” | ASCII letters/digits/underscore only,3–20, immutable once set. Long accented stress labels are layout fixtures, never newly valid usernames. No availability service is simulated. |
| Password | `accounts/user.ex:validate_password/2` | “De 12 a 72 caracteres y hasta 72 bytes UTF-8” with multibyte explanation | Grapheme length, byte ceiling, NUL exclusion and matching confirmation. No mandatory uppercase/digit/symbol policy. |
| Consent | `registration.ex`, `User.terms_version/0`, ADR0008 | “Acepto los términos” / “Leer términos de uso” | One checkbox, current version2026-11-02, no adult declaration/identity disclaimer. No repeat consent in settings/verification/recovery/username. Dialog paraphrases existing terms without new policy. |
| Registration delivery failure | `registration.ex:save` | “La cuenta se creó, pero no pudimos confirmar el envío del correo. Puedes iniciar sesión con tu contraseña…” (marked as sample) | Creation and mail delivery differ. Wait at least one minute before resend; mail failure never permits unconfirmed competition. |
| Verification request | `email_verification_html.ex:status`, controller `resend` | “Confirma tu correo” / “Reenviar verificación” / “Si la cuenta necesita verificación, puedes recibir un enlace de 7 días…” | Generic public response. Deliberate resend only; one-minute/hour/day limits; prior valid link survives failure. No real inbox delivery claimed. |
| Verification link | `email_verification_html.ex:confirm` | “Confirma el correo de la cuenta que solicitó este enlace” / “Confirmar correo” | Explicit confirmation in the account's password-authenticated browser where applicable. Link alone neither signs in nor resets password. Invalid/expired/used link differs from already-verified status. |
| Unverified | ADR0008, router and verification HTML | “Puedes iniciar sesión, explorar y practicar aunque tu correo siga sin confirmar…” | Existing competition/room/financial gating remains. A link expiry or mail outage never expires existing verification. |
| Recovery | `password_reset_html.ex:new`, controller `request` | “Recupera tu acceso” / “Enviar instrucciones” / “Si la cuenta tiene un correo verificado…” | Previously verified address only; generic response,15-minute single-use link, deliberate request and persistent limits. Passwordless old account first verifies, then requests recovery. |
| Reset/expiry | `password_reset_html.ex:edit`, controller `update` | “Cambia tu contraseña” / “Guardar contraseña” / “Solicitar otro enlace” | Invalid/expired/used/wrong-session link cannot reset. Success closes old sessions and returns to login. No MFA removal or verification implied. |
| Settings | `live/user_live/settings.ex`, `Accounts.update_user_email/2` | “Tu cuenta” / “Cambiar correo” / “Confirmar nuevo correo” / “Confirmar mi acceso” | Existing email stays until explicit link confirmation with recent access, then the confirmed destination has verified proof. Password change differs from recovery. Username remains immutable. |
| Accepted terms | `User.declarations_complete?/1`, `declarations_changeset/2`, ADR0008 | “Términos que aceptaste” / “Versión actual de referencia…” | Actually accepted version/date are separate from latest2026-11-02. Synthetic earlier metadata does not claim a published historical document or trigger repeated consent. |
| Incomplete username | `username_html.ex:edit` | “Elige tu nombre público” / “Guardar nombre” | Complete public name before competition, immutable thereafter; no new consent/age gate. |
| Verification access | `email_verification_controller.ex:79–86`, `Accounts.verification_account_access/2` | “Inicia sesión en la cuenta de este correo y vuelve a confirmar el enlace. No se ha consumido.” | Wrong-account/old access cannot consume proof. Local state grants no login or verified fixture. |
| Email-change expiry | `settings.ex:115–143`, `UserToken:11,133–149` | “El enlace de cambio de correo es inválido, caducó o ya fue usado. Dura 7 días. Conservas tu correo actual.” | Distinct from password-reset expiry and verified-address expiry. A deliberate new request is available. |
| Connected next steps | Registration redirect/login flash and existing practice/confirmed routes | “Iniciar sesión con contraseña” / “Ver cuenta de muestra” / “Explorar práctica de muestra” / “Confirmar correo para competir” | Retain entered fictitious identifier between forms, never copy a password or place inputs in URLs. Fixture links grant no session or mailbox proof. |
| Error/process | Changesets/disable-with labels | “Revisa los campos indicados para continuar” / “Creando cuenta…” / “Solicitando…” | Visible ! plus text, associated field errors and retained input. Submitting is a fixed sample, not an active request/timer. |
## #91 — current chapitas and activity

Current [chapitas.html](chapitas.html) and [source contract](chapitas-integration.md) preserve #71's finance meanings in the selected-A utility. [Exact historical #71 source](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/chapitas.html) retains its original approval; no direct owner approval of this unseen revision is claimed.

| Key | Source meaning | Current Spanish proposal | Constraint |
| --- | --- | --- | --- |
| wallet.title/policy | WalletLive/test-chapita glossary/ADR0007 | “Tus chapitas, bien claras” / “Gratis, simuladas y sin valor monetario.” | No purchase, redemption, real withdrawal or later conversion. Unnecessary simulated Bs reference omitted without changing source policy. |
| wallet.available/reserved | Wallet available/reserved fields and request holds | “Disponibles” / “Reservadas” / “apartadas para una entrada” | Entry before start is not committed entry; withdrawal hold is identified separately. |
| wallet.incoming | Payments incoming_capacity_minor | “capacidad apartada… no es saldo disponible ni una reserva de entrada” | Pending recharge credits nothing and counts toward total capacity. |
| wallet.request | Whole positive recharge; exact cents withdrawal | “Recarga simulada gratis” / “Retiro simulado” / “Solicitar…” | Fictitious entered text; preserve max/capacity/available bounds and correctable values. |
| wallet.invalid | Money/WalletForm amount validation | “Revisa el importe…” / “Prueba con un importe menor.” | Associated error and field focus, no rounding or truncating into another valid amount. |
| wallet.pending | Payments pending/uncertain | “Solicitud recibida en esta muestra.” | Request is not completion/delivery. Waiting/consulting does not repeat or settle. |
| wallet.completed/failed | Distinct authoritative operation outcomes | “Recarga simulada completada…” / “Retiro simulado completado…” / “su reserva se liberó” | Completed simulation is no cash payout; failure credits nothing or releases only this withdrawal hold. |
| wallet.scope/read | Own wallet + latest100 operations | “Solo tu cuenta” / “últimos 100 movimientos” / “6 movimientos de esta muestra” | Slice completeness is not full account history. Units are test chapitas, not game points or real Bs. |
| wallet.unknown | No confirmed read | “Sin confirmar” / “Sin confirmar no significa cero.” | Missing data is not a zero/new account. |
| wallet.partial/stale | Required retained-read presentation | “Último saldo confirmado” / “Los movimientos están desactualizados.” | Same-owner original timestamp; no summing visible rows or currentness promise. |
| wallet.empty | Explicit known new wallet | “Todavía no hay movimientos.” / “Ver ejemplo con movimientos” |0/0 is known complete only here; normal refresh keeps empty. Example action explicitly changes fixture. |
| wallet.loading/error/recovered | Query meaning, independent from operation status | “Buscando tus movimientos…” / “El error de consulta no confirma ni repite una operación.” / “Ya puedes revisar…” | Fixed sample/no actual request; recovery keeps pending request pending. |
| wallet.access/next | Router confirmed financial gate | “Primero, entra a tu cuenta” / “confirma tu correo” / “Explorar práctica” / “Ver mi ranking” | Actual local links, fixture preserved; no authentication or verification. |
| wallet.real | No provider/cash launch | “Las recargas y los retiros de dinero real no están disponibles.” | No Bs balance, paid withdrawal or provider/cost/privacy promise. |
| wallet.reset | Separate demonstration reset | “Preparar otra muestra” | Retains amount input; not cancellation or automatic reissue. |

Verified settings still reach confirmed chapitas, unverified settings/access reach the verification specimen and signed-out access reaches login. Reviewer outcomes remain outside ordinary player choices.

## #74 — assembled navigation and reviewer copy

| Context | Previous local context | Proposed Spanish | Preserved meaning |
| --- | --- | --- | --- |
| Signed-out practice/rooms gate | Truthful explanation with only return/close | “Explorar acceso” | Opens the actual local login specimen; no automatic login, practice or competitive access. |
| Unverified rooms gate | Confirmation explanation with only return | “Confirmar correo” | Opens the actual unverified confirmation specimen; no verification, mail or room admission. Unverified Práctica stays available. |
| Direct practice gate | Catalog return only | “Explorar acceso” plus “Volver al juego” | Sign-in next step without enabling the sample scene or requiring email confirmation for practice. |
| Reviewer entry | Per-family reviewer controls | “Revisar paquete visual” / “Una mirada al paquete completo” | Reviewer-only index for six journeys, three shared masters, proofs and lab. No player feature or operation. |
| Review status | Separate ticket acceptance records | “Qué está aprobado y qué falta revisar” | Preserves exact #65/#66 approvals and records assembled design 0.1.0 acceptance, including #72 and later local compositions; art-performance and unavailable/unspecified physical-target acceptance remain pending. |

Financial pending/review states are real domain meanings illustrated with synthetic data, not unfinished implementation destinations. Consultation never confirms settlement or repeats an operation. Exact reviewer paragraphs live in [review.html](review.html); current source meanings and earlier editorial evidence above remain applicable.

## Ticket #84 — selected seed copy

The [main selected-A catalog](index.html) supplies the current0.2.0 catalog copy; the former seed now routes there. The owner chose Ilustración viva at PR #96/head `7f1cc5b` (source `803aebe`); see [selection evidence](../../docs/work/spec83/selection-84.md). The accepted 0.1.0 inventory above retains its scope.

| Meaning | Selected Spanish | Boundary |
| --- | --- | --- |
| Returning-player hierarchy | “Tu próxima jugada.” / “Entra a la arena. Lee el espacio. Juega con intención.” | Catalog/game choice; no instant-play or profit promise. |
| Direct actions | “Ver salas” / “Practicar” / secondary “Ver juego” | Existing sign-in/confirmation gates and real local specimen destinations; conditions before reservation. |
| Current effects/food | “Impulso: consume masa ganada, nunca chapitas.” / “Reaparición protegida: no hay impulso durante la protección.” / exact collision-food 12/5 | Presentation fixture, no pickups, score mutation or gameplay simulation. |
| Reviewer status | “A · Ilustración viva elegida por el propietario.” / reviewed source identifiers / expanded work still in review | Records the actual choice; no unseen refinement or final package acceptance. |
| Old B link | “El tratamiento B · Formas claras se retiró tras la elección del propietario. Este enlace muestra A · Ilustración viva.” | Presentation fallback only; no rejected renderer or new account permission. |

## #92 — complete Culebreo ranking and read lifecycle

[ranking.html](ranking.html) consumes [ranking-model.mjs](ranking-model.mjs), [ranking-view.mjs](ranking-view.mjs) and the explicit [local fixture reader](ranking-fixtures.mjs). [Ticket evidence and backend delta](../../docs/work/spec83/issue-92.md) distinguish executed prototype behavior from source observations and proposed integration.

| Context | Spanish meaning/action | Preserved boundary |
| --- | --- | --- |
| Scope/default | “Culebreo”, “Esta semana”; “Hoy”, “Histórico” | Every list/count/own result uses the same game, period, test cohort, eligibility and cutoff. Available history begins12Oct2026 in the fixture, not an invented lifetime. |
| Participation | “X de Y” / “Cuentas con beneficio positivo” | X counts strictly positive account totals; Y counts all eligible accounts once, including losses/zero, independent of ten visible rows. Neither people nor odds. |
| Own result | “Pérdida neta acumulada”, “Sin beneficio ni pérdida”, “Fuera de los diez primeros” | Negative/zero have no positive-list position. No result and signed-out are separate from zero. |
| Loading/refresh | “Actualizar ranking”, “Última lectura completa” | Entry, changed period or deliberate refresh only; no polling. Review-only read counts describe local promises, never backend cost. |
| Failed/incomplete read | “Resumen no disponible” / “Volver a intentar” | Unknown is not zero. Only an older complete snapshot of this same selection may remain, labeled with its original time. |
| Correction | “Una partida liquidada más tarde o una corrección puede cambiar un período anterior” | Finish date remains authoritative; reading cannot settle, refund or award money. |
| Units | “Chapitas de prueba gratuitas y simuladas, sin valor monetario ni canje. No son Bs reales.” | Exact signed hundredths; premio already reflects commission. No conversion or new financial policy. |

## Ticket 85 · selected-A Culebreo practice and concepts

Owned by #85. Current [practice](practice.html), [joined proof/concepts](culebreo-kit.html) and [source contract](culebreo-kit.md) supersede the old separate-head/flat-body description for this family; earlier acceptance history remains unchanged.

| Surface/state | Current Spanish copy / meaning |
| --- | --- |
| Current character | “Las cabezas y el cuerpo comparten nuca recta, brillo contenido y acabado azul, cian y violeta.” Shared center/heading; decorative widths never become contact. |
| Natural/collision | “Natural · +1”; “Colisión · valor indicado”. Exact12/5 labels in sparse plate; mass never chapitas. |
| Paid availability | “Tramo pagado con masa”; “Sin masa ni crédito”; “Perfil sin impulso”. The displayed1/250ms is this inspected profile example, never a global cost. |
| Held but unpaid | “Sin masa pagada ni crédito disponible: pulsar no activa la estela.” |
| Profile disabled | “Este perfil no permite impulso. Pulsar no activa la estela.” |
| Protected | “Reaparición protegida: no hay impulso durante la protección. Señal de muestra.” |
| Bounded controls | “Muestra fija: los controles enseñan señales, sin mover una serpiente ni sumar puntos.” Current keyboard/pointer/touch instructions remain explicit. |
| Access/local meaning | Sign in to practice; unverified accounts allowed; solo+bot, local, no entrada/prize/balance/ranking effect. |
| Future sheet | “No están disponibles.” Original magnet/bolt/crown/possible stellar finish, no pickups, powers, ownership, buying or complete inventory. |

New raster/vector candidates were reviewed by the coordinating agent under owner delegation; this wording does not claim direct owner approval or application/performance acceptance.


## #86 — maintained selected catalog and expanded information

| Context | Current proposed Spanish | Meaning / source |
| --- | --- | --- |
| Invitation | “Tu próxima jugada.” / “Entra a la arena. Encuentra tu espacio.” | Mature skill-focused discovery; game and direct actions lead. |
| Main actions | “Ver salas para jugar” / “Practicar” / “Ver juego” | Inspect room conditions before reservation; signed-in solo practice permits unverified email; fuller information is separate. |
| Game description | “Recoge comida, encuentra tu espacio y decide cuándo usar el impulso.” | Existing food/earned-mass boost; no reward/ability promise. |
| Artwork | “Vista previa de juego” / “Escena local de muestra. No es una partida en directo.” | Synthetic noninteractive local scene, never observed players. |
| Motion | “Pausar vista previa” / “Reanudar vista previa” / “Usar imagen fija” / “Animación desactivada” | Deliberate choice survives view and visibility changes. Reduced motion defaults static. |
| Failure | “No pudimos mostrar la vista previa. La imagen fija y las acciones siguen disponibles.” / “Reintentar vista previa” | “Preparando vista previa” / “Vista previa no disponible” are disabled controls while loading/failed. Loading/drawing failure leaves truthful actions and fallback; no match or financial implication. |
| Expanded information | “Práctica a tu ritmo” / “Competencia por salas” / “Cada impulso cuenta” | Current sign-in/confirmation, saved conditions, earned-mass cost and protection meanings; see the source-backed [handoff](catalog-preview.md). |
| Ranking | “Ranking de Culebreo” / “Ver ranking de Culebreo” | Real local selected-game ranking destination; #95 embeds the completed #92 read/view into this section. No synthetic numbers are added here. |

Historical0.1 labels are preserved as history, not guidance to reintroduce diminutives. The current welcome/description long fixture stresses natural wrapping without inventing parameters.
