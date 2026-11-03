# Specification 27 wallet correction security review

Reviewed on 2026-11-02 in `/tmp/jm-spec27-review-fixes`. **No unresolved actionable security or correctness finding in the final inspected wallet correction source.** One narrow input-shape defect found during review was corrected before the final hash capture below.

This is an independent, focused ECC `security-review` source review of the wallet follow-up to the parent-supplied final-review revision `fd8ea1e`. It complements the coordinator's final Standards/Spec review. The execution record retains immutable specification baseline `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`; this review does not replace it or independently verify Git state.

Read the project instructions, installed `/home/loldlm/.codex/workflow/execute.md`, ECC security-review skill, glossary, ADRs 0003/0007, specification story 55 and shared-interface/chapita ticket criteria. The selected behavior is linked inline amount errors for simulated recharges and withdrawals, with safe correction state and existing financial identities preserved. Real cash, deployment, target SMTP and production activation remain outside this review.

## Finding resolved during review

- **Low severity: malformed outer validation payload crashed the caller's own LiveView.** The original new handler indexed `params[kind]` without a map check. The installed LiveView channel passes raw non-form event values through, making a named validation event with an array/scalar payload a concrete crash path. This had no financial or authorization effect. The worker added an `is_map(params)` guard and a no-op fallback restricted to the two recognized validation events (`wallet_live.ex:26–48`). The added public `render_hook` regression checks both forms retain their error/value and unchanged durable financial projection after a malformed array payload. The worker reported actual intended RED, with both new cases failing at `Access.get`, before applying the guard. I independently inspected the corrected source and test; I did not execute them.

## Security and correctness conclusions

- `Money.parse/1` remains the authoritative bounded parser: positive exact integer hundredths, comma/dot decimals, at most two fractional digits, no floats or truncation. Parser rejection precedes wallet lookup, reservation, operation creation, ledger effects and provider processing (`payments.ex:18–39`). Capacity and insufficient-funds checks remain inside the existing transaction.
- The controller stores only a fixed form kind, an allowlisted numeric string of at most 16 bytes, and a cast/generated UUID. Oversized strings, nested maps/lists, markup and newline-bearing input are blanked rather than truncated into another valid amount. Existing valid operation identity is preserved; malformed identity is replaced only in UI correction state. The subsequent POST still performs UUID, owner, kind and exact-amount conflict checks under the existing wallet lock.
- Both validation events are UI-only. They read only the amount, retain the server form's operation ID, and cannot call payment processing or accept client-supplied owner, currency, status, errors or flash state. Form state is isolated by the fixed recharge/withdrawal keys; wallet refresh does not replace it. Connected mount consumes the special flash after assigning the inline error.
- HTTP routes retain authentication, current account proof and CSRF protection. Domain eligibility is reloaded before valid financial requests. Per-user, per-operation HTTP budgets still run before attempted requests. The bounded UI correction path introduces no financial-event bypass. Existing rate limits are instance-local, as documented; this change does not alter that policy.
- Correction flash uses the existing signed session/signed LiveView flash transport; client query or event fields do not become trusted correction flash. Values are revalidated at mount and rendered through the normal escaped HEEx input component with linked `aria-invalid`/`aria-describedby` feedback. The added flash contains no credentials, email, provider response or arbitrary request structure. Simulation wording is retained.
- The six new public HTTP/LiveView tests meaningfully cover linked errors on both fields, inter-form isolation, unchanged wallet/operation/ledger projections during rejection and validation, malformed outer/nested/oversized input, correction with the original UUID, exact 234-minor-unit effect, duplicate POST idempotency, clean success state, actual CSRF rejection and the 20-attempt budget. Existing money, wallet ownership/conflict, concurrency and proof-revocation tests were inspected as supporting context.

## Exact inspected source

SHA-256, relative to `/tmp/jm-spec27-review-fixes`:

| File | SHA-256 |
| --- | --- |
| `lib/juegamuchachon_web/controllers/wallet_controller.ex` | `30f40ecc93581f5067c1c426c89883e273ef9b86c2e26dbd9bc3eb971d250839` |
| `lib/juegamuchachon_web/live/wallet_live.ex` | `8f1714306f93eac0bcf9953925b71146fe989eea2bda7c1a63eec1613699680c` |
| `lib/juegamuchachon_web/wallet_form.ex` | `84d3b08e85ea03331e39f05ef992d1b8915880be4f895285da5ae4336744a321` |
| `test/juegamuchachon_web/wallet_validation_test.exs` | `a883585446b2778ae4b0d114f0e57e27279379b28d9849e80993abf431bfff79` |
| `lib/juegamuchachon/money.ex` | `891940c367caf45f8a9602b7428de8219863299dae3e6a93644d971d43f6d6ae` |
| `lib/juegamuchachon/payments.ex` | `c46b8a3ad27e40eaa9c7e12fbb97ed5625847cabff813e0dcd111a477ad0c583` |
| `lib/juegamuchachon/wallets.ex` | `90a046aae399d14da9d889e4f1c2ad8ad33e46a1f4fa55354805d79eb029cbc5` |

## Evidence limits and handoff

No application, browser, build, coverage, network, Git, SMTP or target command was run by this reviewer, and no repository file was edited. Only this report was written. Execution results belong to the implementation worker/coordinator: the worker reported six focused tests passing before the outer-payload regression was added, then its intended RED; final GREEN/full coverage was still running at this report's source-review completion. This report does not claim those pending results, exhaustive raw transport fuzzing, new coverage measurement, target acceptance, a release decision or operational authorization. The coordinator should attach the worker's final validation evidence and ensure the integrated files match these hashes (or review later changes).
