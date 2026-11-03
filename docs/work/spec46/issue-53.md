# Simultaneous head/body contacts (#53 / T07)

Implements [ticket #53](https://github.com/loldlm1/juegamuchachon/issues/53)
under [spec #46](../../specs/snake-primitive.md). Original review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`; this worker starts at accepted
`04a321264b586733092ca9cd2435b6cc1b6bdcfe` (#51/#52 prerequisites). The independent
game release remains **0.1.0**. New explicit `snake-contact-rules-v1` /
`snake-contact-v1` contracts add swept contacts; historical duel, adaptive boost
and boundary comeback contracts retain their readers, mechanics and payouts.
Accepted #57 at `c972b4371f2b1dec6f16ed7459b768a4e714a573` is merged at
`e1047ef`. Current future offers now explicitly select
`snake-configured-contact-rules-v1` / `snake-configured-contact-v1` with saved
30–300-second duration. Configured boost and configured comeback remain exact
supported readers. The current owner form and shared admission helper retain
#57's row1 aggregate gate, child limits and lock order. The coordinator alone
owns shared GitHub state and acceptance. No target merge,
release, deployment, SMTP or money activation is authorized here.

ECC TDD is the sole implementation cycle, replacing delegated Matt TDD; no extra
checkpoint series was selected. Initial actual RED (`/tmp/jm53-public-red.log`)
executes all three authenticated public 2/3/12-player journeys and fails on the
missing `Rooms.open_snake_contact_room/1`. Supplemental geometry RED executes
all eight original targets and fails on missing contact profile/geometry
(`/tmp/jm53-geometry-red.log`). The new browser reader first rejects a genuine
contact-shaped snapshot (`/tmp/jm53-client-red.log`), then the same target passes
(`/tmp/jm53-client-green.log`). Test setup corrections and interrupted work are
not presented as behavior RED or passing evidence.

Contact resolution uses one atomic **50ms authoritative update**. Every motion
trajectory and prepaid boost deduction is computed first. Continuous geometry
within that update selects one simultaneous collision set; boundary and hostile
head/body contacts are unioned before any retention, drops, return or food
pickup. Resolution time is the common tick endpoint. Actors colliding within the
same update remain hazards for other actors in that update, and each loses at
most once. This intentionally shares #52's update ordering rather than selecting
an account processing winner. Own bodies and actors protected at the update's
start are excluded. A protected final interval remains harmless; #52's safe
expiry placement does not extend the protection deadline.

The existing graphics have head radius8 and body radius6, so saved contact
distances are **16 head/head** and **14 head/body**, including tangency. New
near-miss/contact cases exercise both thresholds. For a prior rival trail segment,
let t be tick fraction, u segment fraction, D rival distance travelled, s prior
arc length to the segment, ell its length and L its post-boost body length. The
segment point exists while `D*t+s+ell*u<=L`. Clip the unit square by this
half-plane. A newly created rival trail exists only on `0<=u<=t<=1`. The relative
head-to-trail vector is affine in (t,u), so its image is a convex polygon; testing
the origin's distance to that polygon gives continuous contact without temporal
sampling. A separate relative head sweep uses the16-unit sum. This accounts for
withdrawn tails and not-yet-created trail, including tangential ordinary4.5 and
boosted7.5-unit paths with both endpoints clear. The common drop projection now
handles an exact-origin contact without division by zero.

Verification already executed before configured-offer composition:

- Focus `/tmp/jm53-public-green4.log`: **23 passed**, 34.6s. Genuine public paths
  exercise 2/3/12 simultaneous heads, unequal mass, exact drops, protected overlaps,
  ordinary/boost hostile-body contact, naturally earned38-mass self-crossing,
  exact deadline collision-before-food, settlement conservation and retry. The
  same valid-input paths run through HTTP funding/admission, readiness LiveView,
  authenticated initial Channel commands and subsequent public runtime commands
  with its game-clock rate limit. Private initialization controls food/RNG only.
- Supplemental geometry covers temporal old/new trail occupancy, visible contact
  thresholds, protected expiry, combined boundary/body/head hazards and exact
  integer loss. The dense geometry sample holds3840 mass across12 actors with
  3,269 body points and no food, respecting the issuance ceiling. It took
  **13,200us** for contact detection on this local concurrent run. It is synthetic
  geometry, not a claim that these coincident heads are an attained public state.
- The unchunked12-player public five-minute catch-up initially exceeded the
  existing5s runtime call limit (`/tmp/jm53-public-green2.log`, **15/16**).
  Refactoring defers convex clipping until spatial candidates, computes mutual
  heads once, skips redundant checks for already-colliding victims, and indexes
  only bodies whose bounds can meet another remaining head. All dying bodies
  remain hazards. The identical public regression passes without a timeout
  increase: **4,347,863us** for12, **344,769us** for2 and **569,527us** for3 in the
  recorded run. The12-player margin remains a disclosed local limitation.
- Final precomposition focus `/tmp/jm53-focus-premerge-final.log`: **26 passed**,
  58.6s, including middle-game head loss9→2/drop3 followed by boundary loss2→0/drop1,
  admitted ordinary/boost tangential tunneling, already-dying body hazards,
  protected expiry and origin food. Local dense cost18,619us; exact12-player
  catch-up4,477,710us,2-player513,601us and3-player570,910us. These are samples,
  not a stable latency guarantee. Warnings-as-errors compilation, assets build,
  formatter, shell syntax, whitespace and scoped security review pass. No new
  unsafe input dispatch, secrets, private snapshot data or direct financial path
  was found; migrations interpolate only catalog constraint text/static labels.
- Native Node24.16.0 `/tmp/jm53-node-final.log`: **19 passed**, **92.73% lines /
  91.67% branches /89.61% functions**. Mount remains67.57% lines; the protocol,
  controls, renderer and transport have100% lines. Browser execution is not
  combined into a fabricated coverage percentage.
- Actual Chromium desktop/mobile `/tmp/jm53-browser.log`: **one passed**, 42.6s
  test /1.8m harness, owned DB `juegamuchachon_e2e_spec46_53`, port4153, fake mail.
  Real Channels show mutual loss, exact bundle4, common collision timestamp,
  steerable protection, continued play and the ordinary terminal/result path.
  No page errors. These timings do not measure network latency or frame rate.
- One early full run was deliberately stopped during cover compilation to wait
  for #57's acceptance. It supplies no result. The completed assembled backend
  run below supersedes it.

The stronger #52 conservation proof is unchanged: `F+M+2C+B<=I`,
`I<=20N+floor(N*t/1000)<=320N`, total food objects at most170N, no score clamp or
silent food removal. Body point total is bounded by
`S<=14N+ceil(1280N/4.5)` (3,582 at12), and the existing safe-return proof and exact
length construction in [#52 evidence](issue-52.md) remain applicable. Contacts
introduce no new snapshot fields beyond saved rule identity; the conservative
combined snapshot bound remains below400KiB.

For admitted geometry each segment is at most7.5 units, including4.5-unit lattice
segments and their repeated edges. A36-unit index cell receives a segment at most
four times. A head's swept14-unit-expanded box is at most35.5 units wide on each
axis, so it queries at most four cells. Thus at most `4*N*S` stored segment
candidates can be visited in an update (171,936 at12), each with constant-size
convex work (at most five polygon vertices). Bounds scanning/index preparation
is `O(S+N^2)`, index storage `O(S)`, and at most66 relative head pairs plus132 new
trail comparisons are checked at12. Repeated edges count separately within S;
there is no hidden unique-edge assumption. Food remains at most24,480 candidate
checks per tick, and finite delayed catch-up at most6,000 ticks. Common safe
placement retains its separately derived grid/route work. These are finite work
bounds, not a latency, formal FPS or staging pass; the local extreme return costs
and staging gap in #52 evidence remain disclosed.

Configured composition evidence:

- Actual profile RED2/3 (`/tmp/jm53-configured-red.log`) selected the old current
  comeback label. Client RED6/9 rejected new30/60/300-second contact variants
  (`/tmp/jm53-configured-client-red.log`). Actual PostgreSQL RED4/6 rejected the
  new room and child-setting labels (`/tmp/jm53-configured-sql-red.log`).
- Canonical050000 requires accepted040000's duration/child schema and appends
  immutable and configured contact branches to the *actual* room constraint,
  retaining the shared outer non-NULL Snake release guard. It preserves the
  actual child constraint and adds its explicit contact-label counterpart.
  Historical offers, child hints and receipts are not rewritten. Arbitrary
  050000-before040000 application is not a compatibility claim; its prerequisite
  guard fails safely. The accepted030000/040000 composition is unchanged.
- Only owned testDB `MIX_TEST_PARTITION=spec46_53` was recreated. Canonical schema,
  fixed profile readers and actual PostgreSQL constraints pass with both old
  configured labels, current contact, NULL release/duration rejection and bounds.
- An initial owner run found the missing current rule-label renderer (14/19);
  its explicit contact label is added. The same assembled target now has
  **19 passed**, 27.9s (`/tmp/jm53-configured-green2.log`), including the genuine
  configured30-second Channel match's mutual contact, saved settlement and
  closed master/child gates, plus real PostgreSQL race coverage.
- Assembled Node24.16.0: **28 passed**, **92.81% lines /92.18% branches /89.61%
  functions** (`/tmp/jm53-node-assembled.log`). Saved configured boost/comeback
  remain accepted alongside all three contact durations. Mount's67.57% line
  gap remains disclosed.

Final assembled backend verification on production commit `83f1425`:

- `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_53 bin/mix-local test --cover
  --max-failures 1`: **691 passed,90.33% coverage**, 534.2s, exit0;
  `/tmp/jm53-full-assembled.log`. No test/coverage threshold was reduced. This
  includes financial, old saved-profile, public gameplay and actual SQL checks.
- SnakeContact98.78%, SnakeContactProfile92.86%, SnakeConfiguredProfile93.94%,
  Snake96.88%, SnakeComeback98.59%. Measured gaps include the indexed segment
  branch wholly beyond a newly shortened tail, the contact schedule delegate,
  configured legacy quote wrapper and non-map freeze fallback. The inherited
  SnakeComebackProfile78.57% gap remains; the project-wide80% target passes.
- The unchanged exact12-player public unchunked catch-up passes under coverage
  at **4,977,588us**, only about **22ms below the existing5s caller limit**.
  Two/three-player costs were368,410us/610,513us. This narrow local margin is a
  verification limitation, not a frame/latency claim. The fresh merger must
  repeat the retained normal public regression, and any executed failure must
  be addressed. No speculative food refactor or timeout increase was added.
- Native benchmark protocol **6 passed** (`/tmp/jm53-protocol-final.log`);
  development warnings-as-errors compiler, JavaScript/TypeScript syntax,
  shell syntax and Git whitespace checks pass. Existing negative mail, ledger
  and connection diagnostics plus the private harness-loader warning remain
  distinct from failures.

Accepted #55 at `a6e8a09dce6c428a26b9a80650a0c20e142f934e` is merged at
`d800341`. Its sole production change is client transport; the backend source
diff from83f1425 is empty. Backend full attribution therefore remains83f1425.
Postintegration checks are:

- Combined native Node **42 passed**, **93.06% lines /93.18% branches /90.12%
  functions** (`/tmp/jm53-node-integrated.log`), with the same mount67.57% line
  gap; benchmark protocol **6 passed** (`/tmp/jm53-protocol-integrated.log`).
- All **5 public reconnect tests passed**, 8.7s against the current contact
  factory (`/tmp/jm53-reconnect-integrated.log`).
- Three focused Chromium invocations pass on owned DB53/port4153/fake mail,
  each using the real server/Channels and restarting its controlled clock:
  mutual-contact desktop/mobile feedback39.4s test/1.3m harness
  (`/tmp/jm53-browser-contact-integrated.log`); current-contact reconnect48.8s/
  1.4m (`/tmp/jm53-browser-reconnect-integrated.log`); owner-selected30-second
  current-contact offer, retained quote, master drain, settlement and actual
  receipt statistics1.0m/1.7m (`/tmp/jm53-browser-configured-integrated.log`).
  The reconnect route uses a genuine opponent north command and observes the
  owning authoritative snapshot's `boosting=true` before closing its real
  WebSocket, then verifies release/reload, hostile-input/session rejection and
  the ordinary saved result. Only test DB allowlisting/valid steering and that
  stronger observation changed from #55's accepted browser.
- Development/test warnings-as-errors compilation, explicit assets build,
  formatter check, Node syntax, shell syntax and Git whitespace pass. Assets
  use pinned Node24.16.0; `/tmp/jm53-assets-integrated.log`. No separate semantic
  TypeScript checker/linter is configured. Scoped security/diff review found no
  new unsafe command dispatch, credential exposure, private snapshot data,
  direct financial path or mutable configuration store.

Local work is complete for a fresh independent #53 integration review. Next:
the coordinator's merger repeats the retained normal public12-player catch-up
and relevant acceptance checks, preserving the22ms under-coverage margin as a
limitation. Real twelve-player staging, final combined review and complete
primitive acceptance remain #59 and coordinator work; this is not a release,
deployment, main merge or target-readiness claim.
