# Independent game runtime inputs

The maintained [games handoff](https://github.com/loldlm1/juegamuchachon-games/blob/1a3e72e46abcab1401ca73b995b8de69d899b2e1/HANDOFF.md) and [platform integration record](../../docs/work/spec148/issue-160.md) distinguish source collection0.3.0/documentation heads from these exact selected component inputs. `source_collection` is descriptive handoff metadata; it never advances the existing root Rebulú or nested Bolas runtime records.

## Pinned Rebulú input snapshot

Private source owner `loldlm1/juegamuchachon-games`, exact7b9f44c462b13b84617c1a93382b3b7ef175c2e1; collection/client0.2.0, independent of saved backend game0.1.0, rebulu-authoritative-v1, rebulu-source-batches-fifo-v1 and rebulu-adaptive-v1. ADOPTION.json records every selected source/resource and installed output SHA256. These are byte-identical source exports, never a moving Git dependency or sibling-checkout import. The root record selects the Potions subtree/root build inputs/notices; the separately adopted nested Bolas record is described below.

Phoenix serves the complete installed output at `priv/static/games/rebulu/0.2.0/` (runtime entry, every sibling chunk/CSS and complete assets tree). `node scripts/verify-rebulu.mjs` verifies all installed hashes; ordinary assets.build also runs it. To reproduce independently with Node24.16.0/npm11.13.0:

```sh
npm ci --ignore-scripts --prefix vendor/juegamuchachon_games/puzzling-potions
node scripts/verify-rebulu.mjs --rebuild
```

The second command builds from these local versioned inputs and compares every output hash/inventory, without another checkout. Generated caches/dependencies remain ignored. Edit transferable source in games, then deliberately select a new exact revision and regenerate this manifest/output. Keep auth/session/CSRF/Channel/access/navigation in Phoenix; do not edit immutable exported source here.

Original64 Potions raw resources, pipeline/lock/code/source lineage, original README restrictions and provenance remain intact under the owner's initial full-resource private-local amendment. NOTICES.txt contains the entire locked production notice superset and unresolved resource/GSAP/Spine/font terms. This is no blanket clearance, clean inherited audit, deployment or target acceptance. Final source publication/adoption/counterpart status is in docs/work/spec148/issue-154.md.

The exact-source restart-effect and renderer-ownership corrections make renderer cancellation reject pending old effects and stop active old effects while preserving its enabled music and other audio owners. Renderer teardown explicitly removes only its own canvas and preserves global resources used by surviving same-release views. [Source evidence](https://github.com/loldlm1/juegamuchachon-games/blob/7b9f44c462b13b84617c1a93382b3b7ef175c2e1/docs/rebulu-audio-followup.md) and `docs/work/spec148/rebulu-audio-followup.md` retain the focused follow-up; the unreleased source/client version remains0.2.0.

## Independent ¡Qué Bolas! adoption

T08/#156 separately adopts source `e33ccc2f6e9da74a4e717466fb61437d2186dc6f`, collection0.3.0/client0.2.0. `ADOPTION.json.bolas` records151 exact inputs,56 original raw resources and86 installed outputs; its `source_root` is `bolas/`. The existing top-level Rebulú manifest, source7b9f44c, collection/client0.2.0 and169/64/105 hashes remain unchanged. Separate source roots preserve both exact root build/notice inputs; this does not relabel Rebulú from a newer collection.

Phoenix serves the complete Bolas runtime/ESM siblings/CSS/assets/notices at `priv/static/games/que-bolas/0.2.0/`. Rebuild independently with the selected Node24/npm11 and original lock:

```sh
npm ci --ignore-scripts --prefix vendor/juegamuchachon_games/bolas/bubbo-bubbo
node scripts/verify-bolas.mjs --rebuild
```

The verify script checks complete installed output inventory during ordinary `assets.build`; its rebuild runs only the Bolas source root. All120 original raw resources across both adopted owners remain intact. Original resource/pipeline/GSAP/dependency notices are retained; the approved private initial baseline authorizes no distribution/deployment or blanket clearance. Saved Bolas backend0.1.0, bolas-authoritative-v1, bolas-source-logical-drop-groups-finite-pressure-v1 and bolas-adaptive-v1 stay independent of presentation/client versions.

The later source handoff-only head is `a1954beb0fabc4181b59a254877d74880129c9ae`; actual consumed source remains the explicit accepted revision above, with Bolas code correction506e0bc. This publication does not automatically repin either game.
