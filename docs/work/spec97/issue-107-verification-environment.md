# Ticket 107: reusable environment context

The [approved amendment](../../plans/fast-verification-discussion.md) requires hardware-aware results on this host and future hosts. Existing workload reports already record CPU model, RAM, kernel/Node/browser; the staging sampler records target container counters. Repository search found no standalone local ancestor-limit inventory. This change adds one read-only standard-library Node command, not a new test runner, dependency, service or capture framework.

`node deployment/benchmark/verification-environment.mjs test-driver` records only the executing context. The [verification guide](../../agents/verification.md) explains existing focused commands, proof boundaries, per-role context, comparison timing and when to retain full native checks. Browser renderer and installed RAM remain explicitly unknown to this command; no hardware cause is inferred.

## Actual verification

- New target: `node --test test/benchmark/verification_environment.test.mjs`. Intended compile-time RED: the test newly imports the absent metadata implementation (`ERR_MODULE_NOT_FOUND`), exit 1, 196.908ms test runner duration. No individual scenario executed in that RED; it is missing implementation, not a dependency/setup repair.
- After implementing the command, `node --experimental-test-coverage --test-coverage-include=deployment/benchmark/verification-environment.mjs --test test/benchmark/verification_environment.test.mjs`: **4/4 PASS**, 469.441ms, **89.09% lines /87.88% branches /100% functions**. Scenarios cover inherited quotas behind a child `max`, incomplete ancestors, namespace traversal refusal, unavailable Linux/v1 data and identifier exclusions. CLI branches are outside this focused coverage.
- Actual command exit 0 in **0.152s** (Python monotonic measurement). CPU AMD A8-3850, four logical/available CPUs, affinity0–3; kernel-visible RAM7,263,068,160bytes, available3,419,828,224bytes; Linux7.2.15-76070215-generic, Node24.16.0. Readable hierarchy is incomplete and supplies no finite CPU/memory constraint; this is explicitly not a proof of unlimited resources. Actual renderer is not measured by this command.
- Private actual JSON: `/tmp/jm-verification-host-l5uk_uw0/environment.json` (0600 inside0700 directory). No browser, BEAM, database, network, credentials or existing service was started/changed by this command.

The new unit check/metadata command are lightweight offline operations and may coexist with another worker's resource lease; no native performance result is claimed. Total setup/analysis/review attribution was not fully clocked, so no overall speedup is claimed. Independent review and integration are still required.
