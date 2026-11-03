# Issue 44 — exact local artifact and proposed target handoff

**Local evidence complete; target deployment/mail acceptance not performed or authorized.** The coordinator must finish the combined review and obtain a separate approval for this exact artifact, recipient ledger, message cap, QA financial action and safe return to fake mail. The previous one-message SMTP preflight is not that approval.

## Immutable packet

| Item | Exact value |
|---|---|
| Artifact source | `56e55c4659d27d564f9d8cd576d3ffcacdcd21fd` |
| Docker image | `sha256:38a2e3caeac733f1d50f9abcb523bb7301f118fb083d2bfe017957becb3b50c4` |
| Image config | `sha256:b5f13b04d90d5a285fda4194a4bba974be01714150dc17e83ff16719eb83f485` |
| Archive SHA256 | `0fcea61abf26dc2e45257132b354f4704cec67625648d97a40dcddcae50c5c4f` |
| Archive bytes | `46984627` |
| Exact 22-migration schema | `86396dfb1088d0e02bcbf79298d6f8393990851b8b57a70a68b488f26f77fda0` |
| Actual local forward report SHA256 | `3e81a355b5a4645ee386df68c4428e1f1c54c9d52d405ce4f26ec26f0fc49574` |
| Format-3 compatibility SHA256 | `f95187b89fe99f542fac2d4dc0ff11fbf07721032384a91932479d30a5dfeb34` |
| Target packet SHA256SUMS SHA256 | `d3a2a4e9e91a6e60cb971bab0e6c4bed92cd7d4f80103aadfb332dc5abbd94f4` |

The build is `/tmp/jm-spec27-artifact-56e55c4`. The prepared, untransferred packet is `/tmp/jm-spec27-final-packet/target`: six reviewed operator/support files, `manifest.json`, `compatibility.json`, `image.tar.gz` and `SHA256SUMS`. Its individual hashes and preserved source boundary are in [checksums](issue-44-checksums.json). The [manifest](issue-44-artifact.json), [actual report](issue-44-forward-report.json) and [contract](issue-44-compatibility.json) are committed for review. Later evidence-only commits do not change the artifact's source revision.

Local copy validation, already run:

```bash
cd /tmp/jm-spec27-final-packet/target
sha256sum -c SHA256SUMS
```

The contract admits only the retained historical tuples `1c2fb9c`, `ca74d41`, `22ad261` and this candidate. Historical entries cannot execute, roll back or supply a restore image. The original review floor stays `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Initial preparer refusal of non-private extracted JSON was resolved by mode0600, retaining its strict file check.

## Proposed operational sequence — requires separate approval

The coordinator's private `/tmp/jm-spec27-target-commands.md` and `/tmp/jm-spec27-staging-mail-plan.md` contain the serialized installation/configuration procedure, trusted SSH facts and exact recipient proposal. Before execution, reconcile fresh target state/config/known host against [the read-only inventory](target-inventory.json), then fill that plan with the packet above. No unattended target script or historical whole-foundation acceptance/backup workflow is authorized.

1. Verify closed modes, terminal rooms/matches and the exact old selection. With the **old** operator still installed, use `manage.sh status`, `manage.sh stop`, then `manage.sh status`. Preserve state, keys, owner credentials/MFA/consent and all financial history. Never reset/promote/bootstrap the existing owner.
2. While stopped, install the approved operator/format-3 contract pair and bounded SMTP configuration under the existing release lock, using the reviewed private command plan and checked file hashes. Preserve `state.json` and deployed database/signing/MFA/proxy secrets. Then place only the reviewed incoming manifest/archive and run `/opt/juegamuchachon/staging/manage.sh import`, `activate`, `status`. The new current remains unconfirmed.
3. Verify the actual running image above, exact full22 schema, public HTTPS/access/assets/isolation, and original owner access. After ordinary password login, obtain genuine owner proof through the normal verification flow, then use the existing Authenticator for administration; historical/test proof is insufficient. Complete public username only as needed for competition identity.
4. Proposed mail cap: **five total attempts**, including uncertain failures: one ordinary owner verification; four to a separately approved disposable alias (confirmation, resend, naturally expired fifteen-minute reset, consumed reset). No owner reset or sixth/email-change message. Observe recipient cooldowns and existing budgets; never clear them. Capture redacted received sender/HTTPS purpose/SPF/DKIM/DMARC/alignment/placement evidence. Missing receiver access requires recipient-supplied evidence, not sender-credential access. Seven-day expiry remains local deterministic coverage.
5. Proposed QA-only financial action: one simulated **1-chapita** recharge and one replay of its **actual submitted POST identity**, with unchanged wallet/operation/ledger projection. Use the existing owner's normal form to enable only needed modes and close them before transitions. Retain audit history; do not blanket-delete QA data.
6. Stop through the guarded operator, restore the approved fake configuration while stopped, and resume the same unconfirmed target with **`activate`**, not a fabricated confirmation. Verify fake mode, absence of SMTP credentials/allowlist and exact same artifact. Only after actual corresponding target checks pass may a genuine artifact-bound `verification.json` be used with `manage.sh confirm /opt/juegamuchachon/staging/verification.json`. Real-mail acceptance remains a separate required ticket result.

For stopped unconfirmed forward failure, `activate` retries the same admitted current and completes only an exact ordered migration prefix. Unknown/active failure requires inventory and guarded `stop` before retry. A known-good restart uses `start` and requires full22. An independently reviewed repair needs its own artifact/rehearsal/admission; no historical startup, rollback, old restore, direct Docker kill, forged known-good state or downgraded contract. If safe stop or fake restoration cannot complete, report the actual state and keep acceptance incomplete.
