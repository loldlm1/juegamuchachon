# Final assembly runner cleanup

This narrowly scoped operational fix supports #95 verification. It changes the finite loopback launcher and a standard-library process probe, with no browser, artwork, application or measurement change. Worker base: `13ea7be72fc04a2074069ac47b64bc14dd13de75`; original review baseline remains `7397594a8fcfbec40fad067218653678ead8c799`.

## Incident and behavior

The assembly's actual combined browser run completed all71 cases:66 passed and5 inherited queries selected a hidden detail summary. Its wrapper separately exited143 and left its own4199 server alive. Assembly corrected the selector and passed the affected10 cases; that evidence remains separate from this launcher defect. The old Python helper relied on `finally` but had no SIGTERM handler, and started the owned server before entering `try`.

The launcher now handles SIGTERM through `SystemExit(143)`, enters server initialization within `try`, and ignores repeated SIGTERM only while finishing cleanup. Both independently created process groups receive TERM, a bounded3-second direct-child wait, KILL for any remaining group members, and a final bounded3-second reap. Cleanup also covers descendants whose command leader already exited, and server cleanup runs even if command cleanup raises. Normal command exit values and the existing420-second command limit remain intact. It still binds only `127.0.0.1:4199` and supplies that loopback `BASE_URL`.

## Actual TDD and checks

ECC `tdd-workflow` is the sole cycle; extra checkpoint commits were not selected. The journey is: an operator can stop this finite validation launcher without leaving its server or command running, while ordinary validation status remains usable.

The standard-library test is [identity_render_runner_test.py](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/test/benchmark/identity_render_runner_test.py). Each scenario first requires a free4199 port under the shared lock, identifies the server and command by parent association, exact argv, own process group and process start identity, verifies the actual served worktree page and child environment/cwd, and signals only its own wrapper. Every fixture is bounded to20 seconds; final test cleanup signals only previously verified owned groups. No shared listener is killed by port/name.

Intended RED command:

```sh
/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 test/benchmark/identity_render_runner_test.py RenderRunnerLifecycleTest.test_sigterm_stops_healthy_owned_server_and_command -v
```

At the unmodified helper, this healthy probe failed in0.618 seconds: wrapper return value `-15`, with its verified server883243 and command883265 still live. Probe cleanup then killed those exact groups and verified no own live survivors. [Actual RED log](evidence/95-runner/red.log). An earlier `python3 -m unittest test.benchmark...` invocation failed to import because Python resolved the standard-library `test` package; that setup failure is not RED evidence. Direct-file execution fixes the invocation without changing dependencies.

GREEN command:

```sh
/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 test/benchmark/identity_render_runner_test.py -v
```

Actual result: **5/5 PASS in7.462 seconds**, exit0. [Actual GREEN log](evidence/95-runner/green.log).

| Observable guarantee | Actual result |
| --- | --- |
| SIGTERM stops healthy owned server and command | Wrapper143; zero live owned members;4199 closed |
| TERM-resistant command receives escalation | Wrapper143; zero live owned members;4199 closed |
| TERM-resistant descendant stops after its command exits | Wrapper143; zero live owned members;4199 closed |
| Successful finite command preserves status and cleanup | Wrapper0; zero live owned members;4199 closed |
| Failing finite command preserves status and cleanup | Wrapper23; zero live owned members;4199 closed |

Python3.12.11, Node24.16.0/npm11.13.0; the existing package-manager detector resolves npm from `package.json`, while this focused seam uses Python `unittest`. Both changed Python files parse with `ast.parse`; `git diff --check` passes. No standalone Python build/type/lint or coverage tool is configured for this launcher. Manual diff/security review confirms only newly created process-group IDs are signaled, fixed loopback binding remains, and no credentials, remote service, owner profile or root4174 process is used.

## Coverage and limits

Five operational scenarios are measured; **Python line/branch/function coverage is unmeasured**, so no80% claim is made. Linux `/proc` supplies this probe's ownership checks; non-Linux hosts are skipped, and broader POSIX behavior is unmeasured. The full420-second timeout, busy-port/startup errors and repeated TERM during cleanup were not separately exercised. SIGKILL cannot be handled. A killed non-child descendant may briefly remain a zombie for its actual parent/init to reap; assertions distinguish that state from a running process. The runner reaps its own direct command/server children.

These probes do not establish browser, device, GPU, FPS or whole-game acceptance. The #94 timing packet remains frozen at `c5539031a0f972b9cf6951138d0948ca06f5e3e6`; this is a later operational launcher revision, not retimed art evidence. Assembly should merge this worker commit and rerun the focused lifecycle path against the assembled source before its final review.
