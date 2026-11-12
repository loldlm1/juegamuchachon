# Culebreo: adult-tone visual brief

Status: accepted as research-stage documentation and low-fidelity layout direction in [Q10](culebreo-reference-discussion.md#research-stage-acceptance), 2026-11-05. The selected audience is adults 18+ interested in Venezuelan competitive skill gaming. This brief follows the [settled discussion](culebreo-reference-discussion.md), including [Q9](culebreo-reference-discussion.md#resolved-ranking-clarification), and the [bounded reference study](../research/culebreo-gusania.md). Production artwork, exact UI implementation and the Culebreo 1.0.0 release remain later work; this acceptance changes no application or canonical identity assets.

## Direction and retained identity

Make the game, player decisions and next action prominent. Use direct, confident Spanish, fewer diminutives and less decorative mascot repetition. Warmth can come from local phrasing and recognizable identity; an adult audience does not require aggressive characters, casino imagery or financial spectacle.

The accepted [design 0.1.0 baseline](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/GUIDELINES.md) remains the reference. Retain Montserrat, the navy surfaces, yellow primary action, readable white text and blue/cyan/violet game expression. Consume the existing [token roles](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/tokens.css); this brief introduces no replacement palette. Use stronger spacing and type hierarchy rather than extra glow, badges or nested cards. Yellow should identify the main action, not make every gain look like a jackpot.

| Role | Existing approved reference | Proposed use in this direction |
| --- | --- | --- |
| Platform recognition | [Wordmark](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/exports/wordmark.svg), [compact mark](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/exports/compact-mark.svg) | Familiar header identity; compact mark only where space requires it. |
| Platform character | [Controller mascot](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/exports/mascot-small.webp) | Optional small supporting placement, away from the main decision and financial summaries. Reduced prominence does not revoke its approval or request a new variant. |
| Culebreo recognition | [Cover](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/exports/culebreo-cover.webp), [smaller cover](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/exports/culebreo-cover-small.webp) | Potential game-information artwork, with the face preserved and text on a stable dark area. It remains an illustration, not gameplay evidence or the new background. |
| Existing game-art vocabulary | [Focused head](https://github.com/loldlm1/juegamuchachon/blob/7bd5c19e764f20cd776d961c61205f072c708513/design/identity/exports/culebreo-head-focused.webp), [relaxed head](https://github.com/loldlm1/juegamuchachon/blob/7bd5c19e764f20cd776d961c61205f072c708513/design/identity/exports/culebreo-head-relaxed.webp), [elements](https://github.com/loldlm1/juegamuchachon/blob/7bd5c19e764f20cd776d961c61205f072c708513/design/identity/exports/culebreo-elements.svg) | Reference for later presentation review. Their current approval creates no new arena, mechanic, cosmetic collection or animation. |

Per-asset scope comes from [assets.json](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/assets.json), with source/export relationships in [provenance](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/PROVENANCE.md). The bundled owner boards remain references rather than approved product artwork. Existing physical-device and art-performance acceptance gaps remain open. The [review entry](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/review.html), [ranking specimen](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/ranking.html) and [copy/state inventories](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/COPY.md) / [STATES.md](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/STATES.md) are comparison material; the proposals below do not silently revise them.

## Reading order and financial meaning

1. Identify Culebreo and explain the next action: inspect rooms and their conditions, or practice.
2. Show the selected game and period before its public net-gain list. Keep the participation summary beside that list on desktop and immediately before it on mobile.
3. Place confirmed-payment information in a separate supporting section. It must not act as the headline, a gain total or a promise of future earnings.

The proposed ranking defaults to **Culebreo · Esta semana**, with **Hoy** and **Histórico** alternatives. Show the actual date range, Caracas time and data freshness. Weeks start on Monday; settled results count by match finishing date. Historical means the available eligible history, with its start and cutoff stated. A future platform-wide view needs its own explicit **Todos los juegos** label. These are future presentation choices; the current application retains its existing global daily/weekly ranking behavior.

For every account, sum **all eligible settled prizes minus entries**, including losing matches, within the same selected game and period. The public list contains only accounts with a strictly positive total, ordered by that total. Zero and negative totals are excluded from the public list, not from the calculation. Preserve existing shared-rank treatment for ties. The list can show only a subset of leaders; its row count never supplies the participation denominator.

The benefit summary is **X positive-net accounts out of Y all eligible participating accounts**, counting each account once. Y includes accounts at zero and at a loss. It uses the same scope, period, eligibility and data cutoff as the list. It describes accounts with settled competitive results, not verified unique people or a chance of future profit. Práctica, deposits, withdrawals, released reservations and annulment refunds do not create game gains. Pending settlement does not yet count. The [glossary](../../GLOSSARY.md) preserves the distinctions among premio, beneficio neto and retiro pagado.

## Desktop sketch

Proposed reading order at the existing 1280×800 review size. Brackets, letters, X/Y and amount/date fields are annotations or placeholders, not live data. All interface wording below is proposed Spanish. The page may scroll; the sketch does not promise that every section fits above the fold.

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ [A] Juegamuchachón                    Juegos   Ranking   Entrar           │
├──────────────────────────────────────────────────────────────────────────┤
│ Chapitas de prueba · Simulación sin valor monetario ni canje               │
│                                                                          │
│ [B] CULEBREO                                                             │
│ Afina tus reflejos. Compite con criterio.                                 │
│ Revisa las condiciones de una sala antes de reservar.                     │
│ [ Ver salas para jugar ]   [ Practicar ]                                  │
│ La práctica requiere iniciar sesión. Sin entrada ni premios.              │
│                                                                          │
│ ┌──────────────────────────────────────────────────────────────────────┐ │
│ │ [C] Espacio reservado para el futuro fondo propio de Culebreo.         │ │
│ │     Diseño y forma de reproducción pendientes.                       │ │
│ └──────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│ [D] Ganancias netas del juego                                             │
│ Culebreo     [ Esta semana ✓ ] [ Hoy ] [ Histórico ]                       │
│ [Inicio–fin del período] · Hora de Caracas                                │
│ Actualizado [fecha y hora] · Solo partidas liquidadas                      │
│                                                                          │
│ [E] Participación en el período                                          │
│ X de Y cuentas participantes acumulan ganancia neta.                      │
│ Incluye a todas las cuentas con resultados liquidados del período.        │
│                                                                          │
│ [F] Lista pública · Solo netos positivos                                  │
│ Puesto     Cuenta                          Ganancia neta                  │
│ [n.º]      [Nombre público]                +[importe]                     │
│                                           chapitas de prueba             │
│ [n.º]      [Nombre público]                +[importe]                     │
│                                           chapitas de prueba             │
│ Premios menos entradas; también se cuentan las partidas con pérdidas.     │
│ [ Cómo se calcula ]                                                      │
│                                                                          │
│ [G] Retiros pagados en Bs                                                 │
│ No disponible: esta versión no realiza retiros en dinero real.            │
│ Los retiros simulados no son pagos en Bs.                                 │
└──────────────────────────────────────────────────────────────────────────┘
```

- **A:** retain the shared platform shell and existing access meaning. “Entrar” opens account access; it does not enter a match. Signed-in states can use the existing account treatment.
- **B:** the yellow primary action reviews rooms; it does not skip conditions or commit an entrada. Practice is a quieter secondary action with its sign-in/no-financial-effects explanation. Email confirmation remains required for competitive access. “18+” is audience direction, not an implemented eligibility check or an extra registration declaration.
- **C:** a deliberately empty, abstract reservation of space. No arena composition, scene, motion, asset crop or background design is specified. The owner selected eventual original gameplay backgrounds for every game; each design and the local-simulation-versus-original-footage decision remain deferred. The location and size shown here are provisional. A later design must preserve foreground readability and static/reduced-motion alternatives; current canonical static decoration guidance remains unchanged.
- **D–F:** one visual group keeps the game, period, benefit denominator and positive public list together. Use ordinary numbered rows and aligned amounts, without podium characters, coins or celebratory payment animation. Supporting text explains that the house commission is already reflected in the prize and is not subtracted again; this game-net measure does not claim future take-home profit after payment-provider costs.
- **G:** a separate supporting region shows the truthful simulation boundary. In a later real-money scope, its heading would remain “Retiros pagados en Bs”, followed by the amount actually delivered, count of confirmed paid withdrawals, its own date range and freshness. Requested/approved/test withdrawals are excluded. That future accounting and public-detail/privacy design are unresolved; no payment feed or withdrawal identities are proposed here.

## Mobile sketch

Proposed single-column order for 390×844, with the same content retained at 320/375px. The abstract background reservation is compact and follows the actions; it does not push the next action behind an assumed full-screen scene.

```text
┌───────────────────────────────────┐
│ [A] Juegamuchachón       Entrar    │
│ Juegos              Ranking       │
├───────────────────────────────────┤
│ Chapitas de prueba                │
│ Simulación sin valor monetario    │
│ ni canje.                         │
│                                   │
│ [B] CULEBREO                      │
│ Afina tus reflejos.               │
│ Compite con criterio.             │
│ [ Ver salas para jugar ]          │
│ [ Practicar ]                     │
│ Inicia sesión para practicar.     │
│ Sin entrada ni premios.           │
│                                   │
│ [C] Espacio reservado para el     │
│ futuro fondo propio de Culebreo.  │
│ Diseño pendiente.                │
│                                   │
│ [D] Ganancias netas del juego     │
│ Culebreo                          │
│ [ Esta semana ✓ ]                 │
│ [ Hoy ]  [ Histórico ]            │
│ [Inicio–fin] · Hora de Caracas    │
│ Actualizado [fecha y hora]        │
│ Solo partidas liquidadas.         │
│                                   │
│ [E] Participación en el período   │
│ X de Y cuentas participantes      │
│ acumulan ganancia neta.           │
│ Todas las cuentas con resultados │
│ liquidados del período cuentan.   │
│                                   │
│ [F] Lista pública                │
│ Solo netos positivos              │
│ [n.º] [Nombre público que puede   │
│        ocupar varias líneas]      │
│ Ganancia neta: +[importe]         │
│ chapitas de prueba                │
│ ───────────────────────────────── │
│ [n.º] [Nombre público]           │
│ Ganancia neta: +[importe]         │
│ chapitas de prueba                │
│ [ Cómo se calcula ]              │
│                                   │
│ [G] Retiros pagados en Bs         │
│ No disponible: esta versión no    │
│ realiza retiros en dinero real.  │
└───────────────────────────────────┘
```

Rows become labeled blocks while retaining their position/name/amount relationship; units and explanations wrap rather than disappearing. Preserve the complete numeric value and public name without horizontal page scrolling. A small viewport can scroll vertically. Do not turn the benefit denominator or payment explanation into a hover-only tooltip. At 844×390, prioritize readable content and scrolling over a forced arena-sized hero. Controls retain the canonical minimum 44×44px target and visible focus; selected periods use text/shape as well as color. Use the existing contrast targets and stable navy text surfaces. Text wireframes do not establish rendered contrast, fit or device acceptance.

## Proposed voice

| Context | Proposed Spanish | Intended effect |
| --- | --- | --- |
| Game introduction | “Afina tus reflejos. Compite con criterio.” | Skill and judgment lead, without an earnings promise. |
| Room action | “Ver salas para jugar” | Preserve the inspection and saved-conditions step. |
| Practice action | “Practicar” | Direct wording, with existing solo/bot and sign-in boundaries explained. |
| Net explanation | “Premios menos entradas; también se cuentan las partidas con pérdidas.” | Make the public positive filter compatible with truthful net accounting. |
| Benefit explanation | “X de Y cuentas participantes acumulan ganancia neta en este período.” | Visible denominator and account-level meaning, without treating the figure as odds. |
| Supporting disclosure | “Recibir un premio no garantiza recuperar la entrada ni obtener ganancia neta.” | Distinguish an award from a positive result. |

These are editorial proposals for this review, not replacements in canonical copy. Keep Venezuelan character without requiring slang, childish diminutives or repeated mascot speech. Avoid “gana seguro”, guaranteed income, casino motifs, fabricated activity counters and urgency tied to profit. Competition continues to use finite matches, locked rosters, retained conditions and the existing bote/payout policy; no cash-out or new monetary pickup is implied.

## Data and recovery states

Each section reports its own state. A successful ranking query does not establish payment delivery. If list/count queries cannot represent the same complete cohort and cutoff, the benefit summary must say it is unavailable rather than deriving Y from visible rows.

| Situation | Proposed Spanish feedback | Review intention |
| --- | --- | --- |
| Ranking loading | “Cargando resultados liquidados…” | No invented rows, counts or zero balance. Preserve scope/period labels. |
| No eligible settled participants | “Todavía no hay partidas liquidadas en este período.” | Show no ranking or profitability fraction; do not present 0/0 as a percentage. |
| Participants exist, none has positive net | “Ninguna cuenta acumula ganancia neta positiva en este período.” / “0 de Y cuentas participantes acumulan ganancia neta.” | An empty public list can coexist with a nonzero denominator. Do not invite players to recover losses. |
| Ranking/count unavailable | “No pudimos consultar estos resultados.” / “Volver a intentar” | Unknown is not zero; retry only consults data. Keep unrelated page sections usable. |
| Partial or stale data | “Los datos no están completos.” / “Última consulta completa: [fecha y hora].” | Label any retained complete snapshot. Do not combine fresh rows with an older denominator or calculate a benefit summary from an incomplete cohort. |
| Late settlement or correction | “Los resultados se actualizaron con partidas liquidadas o correcciones.” | Refresh list and summary together at a stated cutoff. A past period may change; no fabricated live counter. |
| Current test context | “Chapitas de prueba · Simulación sin valor monetario ni canje.” | Persistent near results, with units beside amounts. No Bs conversion or future redemption promise. |
| Future verified real payments: zero | “No hay retiros pagados confirmados en este período.” | Use only after a complete authoritative query; distinct from query error, test mode or unavailable real payments. |
| Future verified real payments: error | “No pudimos consultar los retiros pagados.” / “Volver a intentar” | Never replace an error with “0 Bs pagados” or include approvals as completed delivery. |

For arithmetic review only: three synthetic accounts have results `+100 −90 = +10`, `+60 −10 = +50`, and `+30 −40 = −10` chapitas de prueba. The public order is +50, then +10; the benefit summary is **2 de 3 cuentas**, even though only two rows are public. This example is not project activity. Signed-in access to a nonpositive personal result, if later proposed, requires a truthful separate context; the public filter must not relabel that result as zero or erase it from settlement records.

## Review boundary

The review can assess the adult tone, recognizable identity, action order, financial distinctions and responsive reading order from this document. It cannot approve unseen artwork or establish usability/performance results. Future work must separately consider each game's original background design and its rendering approach. No artwork/backend handoff, application or canonical identity edits, new image, engine, dependency, ticket, implementation specification, commit, PR, release or deployment is part of this brief.
