// Compatibility adapter: selected shell and Práctica use the same real kit.
import { artSources, artMapping, artElement as node, renderScene, renderArenaBase } from '../practice-art.js';
export const headSource = artSources.focused;
export function renderHeads() {
  document.querySelectorAll('.head-frame').forEach(frame => {
    frame.replaceChildren(); node('image', { href:headSource, x:0, y:0, width:96, height:64 }, frame);
  });
}
export function renderArena(svg) {
  svg.replaceChildren(); renderArenaBase(svg);
  const food = node('g', {}, svg), participants = node('g', {}, svg);
  renderScene({ participants, food });
  const trails = node('g', { id:'boost-trails' }, svg);
  node('path', { d:'M430 303h-26m13 52h-26m-21-37h-26', stroke:'#ffd629', 'stroke-width':5, 'stroke-linecap':'round' }, trails);
  node('circle', { id:'protection-ring', cx:525, cy:325, r:54, fill:'none', stroke:'#f7f9ff', 'stroke-width':4, 'stroke-dasharray':'9 7' }, svg);
  const anchor = node('g', { id:'anchor-proof', fill:'none', stroke:'#f7f9ff', 'stroke-width':1 }, svg);
  node('rect', { x:525-artMapping.center.x, y:325-artMapping.center.y, width:96, height:64, 'stroke-dasharray':'3 3' }, anchor);
  node('path', { d:'M517 325h16m-8-8v16' }, anchor);
  node('text', { x:590, y:370, fill:'#f7f9ff', stroke:'#0a1530', 'stroke-width':3, 'paint-order':'stroke', 'font-size':13 }, anchor).textContent = 'Ancla visual, no contacto';
}
export function setEffect(svg, effect) {
  svg.querySelector('#boost-trails').style.display = effect === 'boost' ? '' : 'none';
  svg.querySelector('#protection-ring').style.display = effect === 'protected' ? '' : 'none';
}
