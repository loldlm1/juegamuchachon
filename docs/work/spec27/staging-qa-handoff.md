# Spec27 staging QA handoff

The deployed source is `59023d521c9e7320362565dcd49b3bac8c5878c5` at [staging](https://juegamuchachon-staging.duckdns.org). All seventeen selected tickets are implemented, reviewed and verified. The release is confirmed active/known-good; [target evidence](staging-deployment.json) and [confirmation readback](staging-confirmation.json) support this handoff. Later commits contain evidence only. PR45 remains open for the owner's QA and separate final-merge authorization.

Required local verification passed: 576 application tests, 88.88% coverage against the 80% gate, 42 Node tests, six affected browser journeys, the actual-image forward/restart rehearsal and independent security/Standards/Spec review. Earlier broader browser/crash evidence and precise limitations remain in [the execution record](../spec-27.md). No new application code was introduced during live acceptance.

Actual staging checks passed:

- Four received QA emails—verification, deliberate resend and two resets—reported SPF/DKIM/DMARC pass and arrived in Inbox. One owner verification plus those four QA messages used the five-message cap; normal received-link confirmation and existing MFA/dashboard access passed. No further message or header inspection is needed.
- The first reset expired naturally and could not change the password. The final reset changed it once, revoked prior access, rejected the old password and replayed link, and allowed remembered login with the new password.
- Exactly one simulated chapita was credited. Replaying its actual submitted operation ID added nothing; the entire terminal projection survived the final restart. Original account/MFA and financial history remained preserved.
- Trusted HTTPS, private app/database bindings, actual image/full schema and final fake configuration passed. Handshake-only external private-port inference remains inconclusive because the unused control port also connected; actual host/network isolation is separate evidence.

For the owner's next UI QA round:

1. Use the existing administrator account, or the separate verified `spec27qa` account whose final password is supplied privately. The administrator password and Authenticator are unchanged.
2. Review login, navigation and ordinary timed notices on desktop/mobile. Inspect the QA account's 1 simulated chapita and its single recharge in Chapitas.
3. Review the daily/weekly ranking and existing result/history screens. An empty ranking is expected before qualifying matches finish.
4. With the existing Authenticator, inspect Resumen, Usuarios, the QA account's movements and Juegos. Report unexpected behavior on the same PR/spec discussion.

Both Competición and Práctica remain closed after the owner closed them for the mail-mode restart. A two-person match additionally needs a prepared finite room, two eligible distinct accounts/public usernames and sufficient simulated entry balances. No extra room, match, account or funding action was performed in this bounded window; coordinate that concrete follow-up before live-match QA. Existing automatic/local game acceptance remains linked from tickets 42/43.

Real email sending is off again, as required by the approved staging procedure. Existing verified accounts retain access; a newly registered staging account cannot complete genuine verification while delivery is fake. A later real-mail window needs its own bounded scope. These receipts establish this staging test, not production activation or guaranteed future Inbox delivery. Real payments, production, final branding, final merge and issue closure remain outside this handoff.
