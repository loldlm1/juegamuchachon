# Issue63: independent immutable artifact acceptance

Accepted for Root's actual local preservation rehearsal. Parent46/61/63, draft PR60 and original review baseline `fca48744c6aab723843178d94300b40856eb6285` remain unchanged. Separate clean branch `worker/spec63-transport-artifact-review` begins at Root `b4eae4c24e51a0fa7478c614cd5eb452608f8189`. Root alone owns build, canonical proof/admission, GitHub, credentials, local rehearsal and target execution. This review performed only local file/Git reads and explicit local-Unix-socket Docker image inspection, with an empty private Docker config; no container start, image load/build, registry/target access or operator credential read occurred.

Actual candidate directory: `/home/loldlm/.codex/tmp/juegamuchachon-spec46/issue63-candidate-transport/`. Independently checked the actual manifest, archive and build-command receipt:

| Identity | Value |
| --- | --- |
| Frozen source | `85c0b72b288f631cc3cdedc0a6cfd52f328e42da` |
| OCI/loaded image | `sha256:6cf8028749f23e88a008236fa54955465bb2934be4bb94f427da78dd55d13d05` |
| Config | `sha256:a1f1809b473727591c0a8652ef61057659aae4c0ad12802495e10b6abd36a60c` |
| Archive | `c1447610bb06605c5ad83164828f985e5e1796fee7d2d56ae4ea47ec44e3e813`,47179933bytes |
| Schema | `95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e`,29migrations |
| Endpoint source | `1c95294f87b2364faff31a3c73503d53d740e9779356373c067a21afe9281cdc` |

The build receipt exits0 in81.117seconds and binds that source/Endpoint. Both originalfca and actual a3 are ancestors of85. Application inputs versus a3 differ only by the accepted Endpoint transport option; game rules/assets/configuration/dependencies and migration bytes do not change.

Archive verification used the committed strict validator and independent layer readback: exact archive size/hash; manifest/config/descriptor hashes and tag; all five compressed-layer hashes and uncompressed diff IDs; bounded tar reads without filesystem extraction. The packaged config is linux/amd64, staging source/scope/revision, UID10002:10002 and exactly one `SOURCE_REVISION=85…` / `RELEASE_DISTRIBUTION=none`. Loaded local image ID/descriptor/config/rootfs exactly match the archive. Every effective packaged migration is a regular file in one application migration directory; all29 hash-identically match the manifest and Git85, and byte-identically match actual a3. No new schema or game version is inferred from metadata alone.

Private reproducible readback: `/home/loldlm/.codex/tmp/juegamuchachon-spec46/issue63-transport-artifact-review/{audit.py,inspection.json}`, directory0700/files0600. Direct audit completed exit0 in8.535seconds. Receipt SHA256 `2126bfebb22dd13f37caade8b2a3bc0e0612ebb8f51f2afae5d04ec4390e265a`; it contains all29 packaged migration hashes, layer digest/size bindings and explicit no-start/no-target scope. No tests/build/coverage repeat was needed for this read-only audit.

Audit source SHA256 `ef995ef80011b92778e8aebae84ce00ebc5c5131bdc4b8c5fe90342791ce2090`; original manifest SHA256 `dafd1adc1d46d2a627f34c9d4392374fa8e8d276277b1492d7ba1e2d7042ff9a`; build-command receipt SHA256 `0550e988395bd985028b015d22645246e4c86d87d46f38da4ec1b0254426d3f5`. The review normally integrates Root's docs-only `559f8687bae4a5b9752a47a225036e8d693aca89` before its own record commit; artifact source85 remains immutable.

This establishes artifact identity and packaged-byte applicability to the independently accepted source. It does not execute the candidate or establish authentication, financial/row preservation, negotiated runtime behavior, settlement, target delivery, known-good confirmation or final readiness. Root's exact a3/schema29→85 actual local preservation/admission proof remains required before any staging rollout, followed by the unchanged target acceptance gates. The old failed delivery runs retain their outcomes; no initiating stall cause is claimed.
