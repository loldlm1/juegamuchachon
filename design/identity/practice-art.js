// One bounded, deterministic selected-A art kit. No game, transport or timing imports.
import { artMapping, headingFromTrail, ribbonPath, sampleCurve } from './culebreo-art-model.mjs';
export { artMapping } from './culebreo-art-model.mjs';
export const artSources = Object.freeze({
  focused: new URL('./exports/culebreo-head-focused-v2.webp', import.meta.url).href,
  relaxed: new URL('./exports/culebreo-head-relaxed-v2.webp', import.meta.url).href,
  elements: new URL('./exports/culebreo-elements-v2.svg', import.meta.url).href,
});
export const sceneSpecimens = Object.freeze({ sparse: Object.freeze({ participants: 2, natural: 12, collision: 2 }), crowded: Object.freeze({ participants: 12, natural: 70, collision: 10 }) });
export function artElement(tag, attributes, parent) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, String(value)));
  parent.append(node); return node;
}
const curves = [
  [[525,325],[465,325],[425,375],[325,330]], [[630,190],[580,185],[440,235],[345,180]],
  [[730,320],[760,270],[670,220],[590,220]], [[390,480],[340,465],[310,410],[360,355]],
  [[630,490],[610,440],[515,500],[450,535]], [[460,105],[430,120],[400,125],[375,150]],
  [[680,150],[635,120],[605,110],[560,115]], [[270,300],[290,260],[320,245],[360,250]],
  [[280,390],[250,355],[265,330],[290,320]], [[710,405],[670,375],[625,380],[620,345]],
  [[520,555],[560,570],[595,555],[610,535]], [[410,270],[430,245],[455,240],[470,255]],
];
// Cross-section strips follow the local tube normal, rather than a whole-path gradient.
const material = ['#a6dfff','#06d7ff','#00c8ff','#008dfb','#0752f8','#1535df','#4120eb','#8424ef','#df37fc'];
export function renderParticipant(parent, { curve, own = true, number = 1, relaxed = false }) {
  const points = curve.map(([x,y]) => ({x,y})), [center, next] = points;
  const angle = headingFromTrail(center, next), degrees = angle * 180 / Math.PI;
  const group = artElement('g', { class: 'arena-participant', 'data-owner': own, 'data-head-center': `${center.x},${center.y}`, 'data-heading': degrees }, parent);
  const d = `M${curve[0]}C${curve.slice(1).map(p => p.join(' ')).join(' ')}`;
  const shape = { d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  artElement('path', { ...shape, stroke: '#080726', 'stroke-width': artMapping.outerWidth }, group);
  const samples = sampleCurve(points);
  // Head→tail reverses the forward axis: positive trail normal is the head's upper side.
  material.forEach((color, i) => artElement('path', { d: ribbonPath(samples, artMapping.skinWidth / 2 - i * artMapping.skinWidth / material.length, artMapping.skinWidth / 2 - (i + 1) * artMapping.skinWidth / material.length - .08), fill: color }, group));
  artElement('path', { ...shape, stroke: own ? '#46dce9' : '#edb7ff', 'stroke-width': own ? 12 : 4, 'stroke-dasharray': own ? '6 24' : '1 14', 'stroke-dashoffset': 13, 'stroke-linecap': own ? 'butt' : 'round', opacity: own ? .5 : .9 }, group);
  artElement('image', { href: relaxed ? artSources.relaxed : artSources.focused, x: center.x - artMapping.center.x, y: center.y - artMapping.center.y, width: artMapping.frame.width, height: artMapping.frame.height, 'data-center-x': artMapping.center.x, 'data-center-y': artMapping.center.y, transform: `rotate(${degrees} ${center.x} ${center.y})` }, group);
  const marker = { x: center.x - 53 * Math.cos(angle), y: center.y - 53 * Math.sin(angle) };
  if (own) artElement('path', { d: `M${marker.x} ${marker.y-6}l6 6-6 6-6-6Z`, fill: '#fff', stroke: '#080d25', 'stroke-width': 2 }, group);
  else {
    const x = center.x - 25, y = center.y - 31;
    artElement('circle', { cx:x, cy:y, r:12, fill:'#101a3b', stroke:'#f7f9ff', 'stroke-width':2 }, group);
    artElement('text', { x, y:y+4, fill:'#f7f9ff', 'text-anchor':'middle', 'font-size':12, 'font-weight':800 }, group).textContent = String(number);
  }
  return group;
}
export function renderScene({ participants, food, density = 'sparse', relaxed = false }) {
  const fixture = sceneSpecimens[density] || sceneSpecimens.sparse;
  participants.replaceChildren(); food.replaceChildren();
  for (let i = 0; i < fixture.natural + fixture.collision; i++) {
    const collision = i >= fixture.natural, mass = collision ? [12,5,3,8,20][(i - fixture.natural) % 5] : 1;
    const angle = i * 2.399963, radius = 65 + (i * 31 % 185);
    const x = 500 + Math.cos(angle) * radius, y = 325 + Math.sin(angle) * radius;
    const group = artElement('g', { class: collision ? 'food-collision' : 'food-natural', 'data-mass': mass }, food);
    artElement('use', { href: `${artSources.elements}#${collision ? 'collision' : 'natural'}`, x:x-10, y:y-10, width:20, height:20 }, group);
    if (collision) artElement('text', { x, y:y-14, fill:'#f7f9ff', stroke:'#0a1530', 'stroke-width':4, 'paint-order':'stroke', 'text-anchor':'middle', 'font-size':15, 'font-weight':800 }, group).textContent = String(mass);
  }
  for (let i = fixture.participants - 1; i >= 0; i--) renderParticipant(participants, { curve: curves[i], own:i===0, number:i, relaxed: i===0 ? relaxed : true });
  return fixture;
}
export function renderArenaBase(svg) {
  const defs = artElement('defs', {}, svg), grid = artElement('pattern', { id:'grid', width:50, height:50, patternUnits:'userSpaceOnUse' }, defs);
  artElement('path', { d:'M50 0H0V50', fill:'none', stroke:'#163578', 'stroke-width':1 }, grid);
  artElement('rect', { width:1000, height:650, fill:'#0a1530' }, svg); artElement('rect', { width:1000, height:650, fill:'url(#grid)' }, svg);
  artElement('circle', { cx:500, cy:325, r:295, fill:'none', stroke:'#ffd629', 'stroke-width':3 }, svg);
  artElement('circle', { cx:500, cy:325, r:286, fill:'none', stroke:'#b9c5e5', 'stroke-width':1.5, 'stroke-dasharray':'6 9' }, svg);
}
