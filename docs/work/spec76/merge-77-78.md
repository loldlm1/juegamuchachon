# Tickets #77 and #78 — independent merger receipt

Reviewed on 2026-11-05 in clean isolated worktree `/tmp/jm-spec76-merge-77-78`, branch `worker/spec76-merge-77-78`, against the approved [reference-findings ticket](../../tickets/culebreo-reference-and-tuning/01-reference-findings.md), [tuning-guide ticket](../../tickets/culebreo-reference-and-tuning/02-tuning-guide.md) and [specification](../../specs/culebreo-reference-and-tuning.md). The immutable review baseline remains `main` at `37b79f005547bb4852176cfb1f9a0a2ffeb03d07`; merger startup and the current integration tip were `3c7ad05fffa1c21a2c0fe1b9c2b3434decd18c12`.

## Review and local integration

- #77 candidate `e3339723d92ad7db011981674519dd45bc5573fe` adds only its [receipt](issue-77.md). The accepted study and portable observation summary remain byte-for-byte unchanged. Review confirmed the eight criteria, historical-versus-fresh evidence distinction, input actors, ineffective post-death boost probe and passive-capture limits without repeating live research.
- #78 candidate `47b36ebd90644d2b6a1bfaac7525484079c3e2b1` (task commit `4bb6488`) adds its [receipt](issue-78.md) and one access paragraph to the [guide](../../architecture/culebreo-tuning-guidelines.md). Direct source inspection confirmed signed-in, mode-enabled Práctica without competitive email proof, plus the existing competitive eligibility, public username, funds and admission checks. The release/profile readers, authority, settlement/recovery, browser metric/control and bounded diagnostic anchors support the preserved guidance.
- No blocking correctness, scope or acceptance finding was found. The accepted source package, approved ticket bodies and application files were preserved. No new experiment, metric target, artwork or release was selected.
- Both candidates contained the integration tip before merging. `git merge --no-ff` produced #77 merge `4d2c8be9b6c81bcfa372238e2efeb8f444a29bf0` and #78 merge `86245f1550ea616c10e65a73ba23bde1493d7219`, without conflicts. `git merge --no-edit spec/76-culebreo-reference` then reported already up to date; the integration tip remains an ancestor.

## Executed checks

`ecc:verification-loop` was applied to the approved documentation seam. The following direct local checks passed from this merger worktree after both merges:

- `python3 /tmp/jm-spec76-validate.py /tmp/jm-spec76-merge-77-78`: Markdown links/fragments, formatting/fences, observation JSON, all 90 stories, 44 acceptance criteria, four publication dependency edges, approved ticket hashes and documentation-only scope against the immutable baseline.
- `python3 /tmp/jm-spec76-issue77-check.py`: accepted study/summary sizes, SHA-256 and embedded Q10 snapshots; all three available temporary REA exports; scenario identity/environment/actions/steps/digests/join/result; death before Space; passive HUD/window/completeness and missing prior WebSocket traffic; initial network-driven viewing. All 46 local reader links, including four fragments, passed.
- A separate read-only Python target/heading audit resolved all 76 relative #78 guide/receipt reader targets, including two fragments.
- `git diff --check 37b79f005547bb4852176cfb1f9a0a2ffeb03d07...HEAD`: passed. The task delta before this receipt was limited to the guide and two ticket receipts.

The package validator and committed-diff whitespace check were repeated with this receipt present. RED/GREEN/refactor, code coverage, application build/type checks, behavioral tests and target-environment acceptance are **N/A** for this documentation-only merge. No prose tests or new validation framework were added. Temporary scripts/raw captures remain outside Git; external reachability, hidden reference behavior, runtime performance, physical devices and payment delivery were not revalidated or claimed.

The coordinator owns the shared execution record, final combined review, tracker updates and integration PR. This local merge authorizes none of the final target-branch merge, release or deployment, and does not close either ticket.
