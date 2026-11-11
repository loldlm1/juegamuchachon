// Pixi8.14.1's bundled eval-free uniform/particle implementations support strict CSP.
// This side effect stays inside the lazy standalone renderer, before Application.init.
import 'pixi.js/unsafe-eval'
import {createBoardView} from '../../../assets/js/rebulu/scene.ts'
import {rebuluPresentation} from './rebulu-art.ts'
import type {PresentationContext} from './contracts.ts'
export function createCandidateBoard(host:HTMLElement,callbacks:Parameters<typeof createBoardView>[1],context:PresentationContext){
  return createBoardView(host,callbacks,rebuluPresentation(host,context))
}
