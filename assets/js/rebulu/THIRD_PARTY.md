# Rebulú 0.1.0 source and runtime rights

Selected source: [PixiJS Open Games](https://github.com/pixijs/open-games/tree/83b46762a5572430a94c01091353d0fa3d9909a4/puzzling-potions), immutable commit `83b46762a5572430a94c01091353d0fa3d9909a4`. Upstream code is MIT, copyright 2025 PixiJS; full retained [NOTICE](NOTICE). No automatic source update or nested Git checkout is shipped. The review clone is outside the app.

`Match3Utility.ts` retains editable source grid creation, matching, gravity, refill and coordinate helpers. The only algorithmic adaptation there is an injected random callback (default remains Math.random). `engine.ts` adapts Actions/Process/Stats/Special and the four handlers into serializable local state, synchronous bounded logical resolution and presentation frames. Ordinary keys1–6 and special keys7–10 remain stable. Source tap/swapped-special activation, crossed-match blast, vertical four→row, horizontal four→column, five→most-common-colour, gravity/refills/cascades and basic score arithmetic are retained. Work is bounded at64 cascade rounds. Exact timed phase/scoring/deadboard acceptance belongs to T03; this is no competitive profile.

`scene.ts` adapts Board/Piece/GameScreen foundations: separate board/pieces, grid→view positioning, pointer press/tap and >10px dominant-axis swipe, locked action sequence, swap/pop/fall/refill animations and callbacks to the local session. Original sprite/texture code is replaced by editable original Graphics paths from the [upfront director handoff](../../../docs/work/spec117/art-direction.md). Source's separate loading/scene lifecycle is narrowed to asynchronous scene import/Application.init, startup/error/retry states and cancellation-safe mount ownership. No source home/navigation/storage/high-score/asset downloader survives. Native private-ticker tweens replace GSAP; their cancellation resolves pending promises and teardown destroys children, ticker, canvas and input listeners.

Runtime selected separately: `pixi.js` **8.14.1**, matching the reviewed source dependency revision (upstream range `^8.14.1`), MIT. Root `package-lock.json` pins this version, exact transitives and registry integrity; npm tree is the existing Phoenix root, not upstream's Vite tree. PixiJS provides renderer/Graphics/Container/private ticker only. No Spine runtime, @pixi/sound, @pixi/ui, GSAP, Vite, AssetPack or source font/art/audio is included. Their availability in the code repository does not clear their runtime or asset rights, and none is needed here. All locked transitive licenses were separately inspected (MIT, ISC, BSD-3-Clause); full notices are included alongside the source and Pixi notices at `/licenses/rebulu.txt`; npm runtime audit was0 at selection. `@pixi/colord`2.9.6 omits its license file from the npm archive; its MIT metadata identifies Vlad Shilov/omgovich and the upstream repository. The preserved original MIT notice comes from [that primary source](https://github.com/omgovich/colord/blob/master/LICENSE.md), copyright2020 Vlad Shilov. No commercial runtime terms were assumed from code-license metadata for the excluded Spine/GSAP stack.

All pieces, wells, selections and special glyphs are original programmatic geometry. Existing concept PNGs are reference-only and are neither traced nor loaded. The sole font is the approved canonical local Montserrat WOFF2, copied byte-for-byte into `priv/static/fonts/` with its SIL OFL1.1 notice. This is application packaging of the existing approved font, not a new font/asset approval. Palette roles are imported from canonical `design/identity/tokens.css`; no alternative artwork registry or palette is added.

Inspected source fingerprints (SHA-256, original bytes at the selected commit):

| Source | SHA-256 |
| --- | --- |
| `puzzling-potions/src/match3/Match3Utility.ts` | `bcd2af36a8ade840a177d1890e67fc093733e840754d3deec5883fe3d2525e65` |
| `puzzling-potions/src/match3/Match3Actions.ts` | `b5c9ecee667e0597991f75326a55645438ac1d09c34fa403ef94cbdb937ca0e9` |
| `puzzling-potions/src/match3/Match3Board.ts` | `99f8105e654d6326f0c4462c9ea9b6c5bf902ec9a0c1bfac705e3e50d2040cc9` |
| `puzzling-potions/src/match3/Match3Piece.ts` | `36b48a4022bffdac86e132a9f2f4f5ec86bf53b267ff85df08ad7163c7596e38` |
| `puzzling-potions/src/match3/Match3Process.ts` | `16a558baa2c52ed8433b14cc2bcc4ca047e3a15b158c685e4dc6d60556db6b93` |
| `puzzling-potions/src/match3/Match3Stats.ts` | `a5b75d4218462251fa65b15f8c3f9080866313cc0dea2f819ca637cd3d5668b6` |
| `puzzling-potions/src/match3/Match3Config.ts` | `051cb7d14fa4f0cce29cf1e14b28b62b1f4a5804a72cf8113901dce325039720` |
| `puzzling-potions/src/match3/Match3Special.ts` | `219e88bbf75c344b7d19b23230a6d1346b3ec18fc3a2a10ed7f40763c858c31a` |
| `puzzling-potions/src/match3/specials/Match3SpecialBlast.ts` | `eeac32965c1af9a4ccec910735f2ecb97655a5ff52f1fdfe89aee7b7dff5aa05` |
| `puzzling-potions/src/match3/specials/Match3SpecialRow.ts` | `a3b66c9d24779d6104fd44ea32cd2afb2d454db09134c1db8785076db0d9bf2b` |
| `puzzling-potions/src/match3/specials/Match3SpecialColumn.ts` | `0535d64bb49bf6537bca607a64099adaf136c33669e865d3875647b7cad9289d` |
| `puzzling-potions/src/match3/specials/Match3SpecialColour.ts` | `8f0832ae21cef34de00c39d9f5f14898dca5bc62153548d5d7d04b709fcc2d04` |
