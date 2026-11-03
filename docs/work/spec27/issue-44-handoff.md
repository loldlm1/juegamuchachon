# Issue 44 — exact artifact and staging acceptance handoff

**Approved artifact deployed; target acceptance remains partial.** The owner explicitly approved this exact staging handoff on2026-11-03. [Actual execution receipt](staging-deployment.json) records successful deployment, original-data preservation, HTTPS/isolation, ordinary owner verification/MFA and safe restoration of fake mail. Three of five account-mail attempts are used; QA received-link/header/reset and the approved financial replay remain. The release is intentionally unconfirmed and PR45 remains draft. The operational sequence below is the approved procedure, not evidence that every acceptance step has passed. No repeated deployment approval is needed within this same bounded grant.

[Standards closure](final-standards-verification.md) and [Spec closure](final-spec-verification.md) at `7953969` resolved all three original code findings, with no new actionable finding. The earlier single-message preflight remains separate from the application-mail evidence. At the user's request, receive the original QA emails as attachments and parse links/headers privately instead of asking for local-file editing or manual header interpretation. Owner verification and dashboard/MFA checks are complete; do not request another owner email.

This replacement supersedes the earlier `56e55c4` packet because the final review changed wallet production code. It includes the final-review corrections and a fresh actual predecessor → `59023d5` rehearsal; the earlier report remains historical. See [correction/verification evidence](final-review-fixes.md), [independent integration](merge-final-review-fixes.md) and the independent [wallet review](final-wallet-security-review.md). The approved SMTP/fake procedure has been executed for the first three messages; the exact same artifact is now running in fake mode. The earlier [inventory](target-inventory-preapproval.json) and [configuration comparison](staging-config-preapproval.json) are pre-approval history; use the new execution receipt and reconcile live state before resuming the remaining two approved resets.

## Immutable packet

| Item | Exact value |
|---|---|
| Artifact source | `59023d521c9e7320362565dcd49b3bac8c5878c5` |
| Docker image | `sha256:5d71747d97d2b1da9655fff9c07d4a4ef55faa334b196835bb9711893d614e67` |
| Image config | `sha256:ef0734ad5e293f6587863ded5b0ee8e86f0c5f7dc51e81b2a37023081329325b` |
| Archive SHA256 | `92c4fd25ee5e234481a04108698a3babeca9e69c3fbb565c9fb7a2546171ce2a` |
| Archive bytes | `46989225` |
| Exact 22-migration schema | `86396dfb1088d0e02bcbf79298d6f8393990851b8b57a70a68b488f26f77fda0` |
| Actual local forward report SHA256 | `c057ec46ec466c771e2984dbcd9f7ef20bc93f2459bb98437691bc2c617a173d` |
| Format-3 compatibility SHA256 | `30fda66dfd4f23ab753f945eecc966d130b4f589650ed96233e1f2c6fad2deac` |
| Target packet SHA256SUMS SHA256 | `8c1f7e604f77779c3258afbf76c6b5fcb76a04fcf7cc610257dbc8eb37038dde` |

The build is `/tmp/jm-spec27-artifact-59023d5`. The locally retained packet `/tmp/jm-spec27-review-packet/target` was transferred and verified on staging: six reviewed operator/support files, `manifest.json`, `compatibility.json`, `image.tar.gz` and `SHA256SUMS`. Its individual hashes and preserved source boundary are in [checksums](issue-44-checksums.json). The [manifest](issue-44-artifact.json), [actual report](issue-44-forward-report.json) and [contract](issue-44-compatibility.json) are committed for review. Later evidence-only commits do not change the artifact's source revision.

Local copy validation, already run:

```bash
cd /tmp/jm-spec27-review-packet/target
sha256sum -c SHA256SUMS
```

The contract admits only the retained historical tuples `1c2fb9c`, `ca74d41`, `22ad261` and this candidate. Historical entries cannot execute, roll back or supply a restore image. The original review floor stays `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. The replacement packet passed the strict clean-source preparer using private inputs and the freshly completed actual report. The earlier non-private JSON refusal remains historical evidence; no check was weakened.

## Approved operational sequence — partial execution recorded above

The coordinator's private `/tmp/jm-spec27-target-commands.md` and `/tmp/jm-spec27-staging-mail-plan.md` contain the serialized installation/configuration procedure, trusted SSH facts and exact recipient proposal, now filled with the packet above. Before execution, reconcile fresh target state/config/known host against [the latest read-only inventory](target-inventory-preapproval.json). The private configuration directory still ends in56e55c4 because it names the original snapshot; it does not select that superseded image. No unattended target script or historical whole-foundation acceptance/backup workflow is authorized.

1. Verify closed modes, terminal rooms/matches and the exact old selection. With the **old** operator still installed, use `manage.sh status`, `manage.sh stop`, then `manage.sh status`. Preserve state, keys, owner credentials/MFA/consent and all financial history. Never reset/promote/bootstrap the existing owner.
2. While stopped, install the approved operator/format-3 contract pair and bounded SMTP configuration under the existing release lock, using the reviewed private command plan and checked file hashes. Preserve `state.json` and deployed database/signing/MFA/proxy secrets. Then place only the reviewed incoming manifest/archive and run `/opt/juegamuchachon/staging/manage.sh import`, `activate`, `status`. The new current remains unconfirmed.
3. Verify the actual running image above, exact full22 schema, public HTTPS/access/assets/isolation, and original owner access. After ordinary password login, obtain genuine owner proof through the normal verification flow, then use the existing Authenticator for administration; historical/test proof is insufficient. Complete public username only as needed for competition identity.
4. Proposed mail cap: **five total attempts**, including uncertain failures: one ordinary owner verification; four to a separately approved disposable alias (confirmation, resend, naturally expired fifteen-minute reset, consumed reset). No owner reset or sixth/email-change message. Observe recipient cooldowns and existing budgets; never clear them. Capture redacted received sender/HTTPS purpose/SPF/DKIM/DMARC/alignment/placement evidence. Missing receiver access requires recipient-supplied evidence, not sender-credential access. Seven-day expiry remains local deterministic coverage.
5. Proposed QA-only financial action: one simulated **1-chapita** recharge and one replay of its **actual submitted POST identity**, with unchanged wallet/operation/ledger projection. Use the existing owner's normal form to enable only needed modes and close them before transitions. Retain audit history; do not blanket-delete QA data.
6. Stop through the guarded operator, restore the approved fake configuration while stopped, and resume the same unconfirmed target with **`activate`**, not a fabricated confirmation. Verify fake mode, absence of SMTP credentials/allowlist and exact same artifact. Only after actual corresponding target checks pass may a genuine artifact-bound `verification.json` be used with `manage.sh confirm /opt/juegamuchachon/staging/verification.json`. Real-mail acceptance remains a separate required ticket result.

For stopped unconfirmed forward failure, `activate` retries the same admitted current and completes only an exact ordered migration prefix. Unknown/active failure requires inventory and guarded `stop` before retry. A known-good restart uses `start` and requires full22. An independently reviewed repair needs its own artifact/rehearsal/admission; no historical startup, rollback, old restore, direct Docker kill, forged known-good state or downgraded contract. If safe stop or fake restoration cannot complete, report the actual state and keep acceptance incomplete.
