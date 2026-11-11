# Persistent staging administrator

The dedicated nonhuman staging identity is `staging-agent@juegamuchachon.invalid`,
username `staging_agent`. It is separate from the owner's account. This is an
operator-attested technical identity, with `staging_agent` provenance. It does
not claim SMTP delivery or possession of a real mailbox. Ordinary users and
owners retain genuine mailbox-verification policy.

Multiple independently verified administrators may coexist. The operator-only
`Release.promote_owner(email)` and `mix admin.promote email` remain compatible
with existing callers and can explicitly promote another verified account.
Public registration cannot choose its role. Configured-owner bootstrap locates
`OWNER_EMAIL` specifically and preserves that account's password, MFA and
sessions even when other administrators exist.

## Provision once in an authorized staging window

First deploy an admitted artifact containing migration
`20261104010000_allow_multiple_administrators.exs` under the existing guarded
release procedure. Preserve older migration bytes, owner credentials/MFA,
configuration and account/history data. Configure only the selected staging
app's private operator configuration:

| Key | Required value |
| --- | --- |
| `APP_ENV` | `staging` |
| `STAGING_AGENT_ENABLED` | `true` |
| `STAGING_AGENT_EMAIL` | `staging-agent@juegamuchachon.invalid` |

The capability defaults off. Production, development and test runtime
identities deny this proof even if both flags are copied. Both in-memory and
SQL admission require the exact canonical email, username, admin role and
proof address. Public mail/token flows never issue or accept this technical
source. Do not enable SMTP for this operation.

Generate a new private password for this identity, 12–72 bytes with no NUL.
Prepare a current-user mode0600 JSON payload containing exactly `email` and
`password` inside a mode0700 directory outside Git. Stream it through stdin to
the selected release's isolated Repo-only entry point:

```sh
docker exec -i juegamuchachon-staging-app-1 /app/bin/juegamuchachon eval \
  'Juegamuchachon.Release.provision_staging_agent()' < /private/staging-agent/provision.json
```

The payload is bounded to4096 bytes; passwords never belong in argv, Docker
configuration, logs, issues or documents. Require the redacted
`STAGING_AGENT_BOOTSTRAP_JSON:` response with `ok:true` and `created` or
`unchanged`. Repetition succeeds only for the same dedicated identity,
provenance and password, preserving all existing password/MFA/session rows.
Owner-email matches, public player or foreign-account collisions and wrong
credentials are refused. Never repair a collision by taking over or resetting
an account. Remove the exact transient payload after successful handoff.

Provisioning records no consent, adult declaration, login session or MFA grant.
In a private browser, use the normal password form, accept the displayed terms
once, open `/admin`, prepare Authenticator, submit a real current TOTP code and
save the eight once-shown recovery codes. No human mailbox handoff is needed.
Keep traces, screenshots, video, console/DOM dumps and copied login tokens off.
Normal MFA lifetime, recovery, token rotation and replay protection apply.

## Persist and reuse the agent's own access

Use `$CODEX_HOME/credentials/juegamuchachon/staging-agent.json`; if `CODEX_HOME`
is absent, use `$HOME/.codex/credentials/juegamuchachon/staging-agent.json`.
The containing directory must be current-user0700 and the regular file
current-user0600, outside every Git repository/worktree, with no symlinked
path. Keep the file across feature work; do not commit it or put it in temporary
acceptance cleanup. This document records the pointer, never the credential.
Actual account provisioning and initial enrollment occur only after the
approved artifact reaches staging.

If that default's ancestor is itself a Git repository, retain the helper's
outside-Git rejection and select an explicit private `statePath`, for example
`${XDG_STATE_HOME:-$HOME/.local/state}/juegamuchachon/staging-agent.json`, only
after verifying that the selected location is private and outside every Git
checkout. Preserve an existing authorized private state location. Its parent
must be current-user0700 and the regular file current-user0600; no path may
contain symlinks. Pass the same selected path to `withStagingAgent`, its lock
and writer; no default-policy or login bypass is needed. Do not copy, merge or
migrate credential files to synchronize machines.

The private state schema is `jm-staging-agent-v1`. Bind its `environment` to
`staging`, `origin` to `https://juegamuchachon-staging.duckdns.org`, `email` and
`username` to the identity above, positive `id` to the actually provisioned
account, and `emailVerificationSource` to `staging_agent`. Save its own
`password`, Base32 Authenticator `secret`, `recoveryCodes` and last consumed
TOTP `lastStep` privately. Verify the account ID/source with the trusted
operator before saving; never use the owner's secrets or infer identity from
an arbitrary admin query.

`deployment/acceptance/staging-agent.mjs` exports `credentialPath`,
`readStagingAgentState`, `writeStagingAgentState`, `withStagingAgentLock` and
`withStagingAgent`. The writer validates the bound state and replaces it
atomically without widening permissions. During first normal enrollment, hold
`withStagingAgentLock` and persist the real material returned by the ordinary
`enroll` helper; initialization is not an MFA bypass. For later work:

```js
await withStagingAgent({browser, operation: async ({page}) => {
  // Perform the currently authorized staging task through the normal UI.
}});
```

The wrapper locks before reading private state, submits the ordinary password
and TOTP challenge, persists the consumed period, and checks the account's
actual ID/email/username/admin role plus technical-source label in the normal
admin detail view. It closes the browser context before releasing the lock.
It requires trusted staging HTTPS and has no production/TLS bypass. Historical
acceptance `loginOwner` remains available; generic `loginAdmin` uses the same
normal login and MFA path.

Serialize all agent login and browser operations with this one file lock,
including direct enrollment/recovery work; never run overlapping TOTP logins.
An existing lock fails closed. Inspect the owning process before removing an
identified stale lock; do not automatically steal it. If a response is lost
after a TOTP submission, wait for a fresh30-second period before retrying.
Missing credentials or denied access require checking this dedicated identity
and configuration. Do not reset the owner or fabricate proof/MFA to recover.
Credential presence does not authorize deployment, SMTP, production, real cash
or a final main merge.

## Coordinate access across machines

The same staging account and its consumed TOTP periods are remote shared state.
The helper's adjacent file lock serializes only operations using that local
file; an independent lock on a desktop or VPS cannot coordinate the other
machine. Select one operator/browser session for this identity across all
machines, and keep its authoritative private state, including `lastStep`, with
that operator for the authorized operation. Do not run concurrent logins from
separate private copies.

Before switching the operating machine, coordinate an authorized access handoff
that preserves the account identity and current consumed TOTP state. If that
access and authoritative state cannot be established, leave operations with the
existing operator and resolve the access requirement before another login. Do
not copy/merge secrets, reset the owner or staging identity, replay an old state
file, or infer a credential-transfer/provisioning grant from permission to work
on source. Keep the separate `amigo01`–`amigo12` player QA cohort and its existing
private access material intact until its separately authorized cleanup.
