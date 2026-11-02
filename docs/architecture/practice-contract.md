# Browser-local practice contract

The private integration at `/practica/integracion` exercises the future practice boundary. It is a deterministic counter/bot fixture, not the separately designed first game. Both the page and Worker source require a confirmed account, explicit test/staging integration enablement and enabled practice mode. Production rejects both resources for every role. The public game remains unavailable.

The host owns one disposable Worker and a fresh UUID per run. It fetches the fixed authenticated source with the XHR header and same-origin credentials, validates the response, and starts a local Blob Worker. This preserves Plug's JavaScript GET forgery guard; no route skips it. Loading disables inputs, reset aborts obsolete loads, and stale replies cannot create another Worker or overwrite a newer run. The source has a16K post-read acceptance bound; it is trusted static code, not an arbitrary URL/plugin loader. [Plug's documented JavaScript GET protection](https://plug.hexdocs.pm/Plug.CSRFProtection.html).

Messages use a fixed version `v:1`, `run_id` and `type`; no login token, user identifier, room, winner, award or wallet payload is exchanged. Unknown identities are ignored. Unexpected same-run messages fail locally. State is a flat bounded object: `steps`0–40 and `player`/`bot`0–9. Only the stated keys, primitive types and known actions are accepted; nested or oversized extra values cannot become game/server commands.

| Contract action | Behavior |
| --- | --- |
| Start | Create one Worker, initialize zero state, send `start` for its new identity |
| Input | Send `input` with action `move`; the private error fixture also supports `fail` |
| View state | Worker emits `view_state`; host validates identity/version/shape/bounds and writes text only |
| Completion | After40 bounded50ms steps, emit local `completion`, terminate and show no-prize feedback |
| Error | Protocol/runtime/message/startup-capability errors terminate the Worker and show a generic Spanish reset message; an8s client load/run timer bounds an unresponsive attempt subject to browser scheduling |
| Reset | Terminate the previous Worker, discard old identity/state and start one fresh run |
| Dispose | Abort loading, clear deadline/identity, terminate/revoke the Worker/Blob URL on exit/pagehide and remove page listeners on navigation; Worker also accepts a same-run `dispose` command |

Simulation and the fixture bot run entirely in the Worker. Inputs are throttled to one movement per50ms. Timers end at completion/error/disposal; reset never accumulates Workers. State updates do not create network calls. The browser never submits practice completion to a backend result or financial endpoint. There is no server-side practice session, competitive subscription, seat reservation, balance mutation or ranking record. A single document-level persisted `pageshow` handler restores idle controls after cached navigation, independently of LiveSocket's reload behavior. [Browser page lifecycle](https://developer.mozilla.org/en-US/docs/Web/API/Window/pageshow_event).

Normal page/authentication/source/asset traffic remains infrastructure work. Error isolation contains ordinary failures without promising protection against every browser/device failure. A previously downloaded run cannot be reliably revoked; disabling mode rejects new page/source requests. Source responses are private/no-store. A future real-game practice adapter must preserve these boundaries and receive its own representative browser/device acceptance.

Local verification uses `E2E_INTERNAL_FIXTURE=1` with the guarded `juegamuchachon_e2e*` launcher and the practice Playwright journey. That launcher changes only its local test application environment; release production guards stay enforced. Core HTTP/PostgreSQL tests also compare wallet/ledger/participation state around page access and forged completion attempts.
