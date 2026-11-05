// Bounded, deterministic art fixtures. No application, engine, transport or timing imports.
export const artSources = Object.freeze({
  focused: './exports/culebreo-head-focused.webp',
  relaxed: './exports/culebreo-head-relaxed.webp',
  elements: './exports/culebreo-elements.svg',
});
export const sceneSpecimens = Object.freeze({
  sparse: Object.freeze({ participants: 2, natural: 12, collision: 2 }),
  crowded: Object.freeze({ participants: 12, natural: 70, collision: 10 }),
});
const ns = 'http://www.w3.org/2000/svg';
function element(tag, attributes, parent) {
  const node = document.createElementNS(ns, tag);
  Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, String(value)));
  parent.append(node);
  return node;
}
const botPaths = [
  ['M630 190C580 185 540 160 480 175S365 205 345 180', 630, 190],
  ['M730 320C760 270 730 240 680 245S585 250 590 220', 730, 320],
  ['M390 480C340 465 305 440 320 405S375 390 360 355', 390, 480],
  ['M630 490C610 440 555 460 510 475S445 500 450 535', 630, 490],
  ['M460 105C430 120 400 125 375 150', 460, 105],
  ['M680 150C635 120 605 110 560 115', 680, 150],
  ['M270 300C290 260 320 245 360 250', 270, 300],
  ['M280 390C250 355 265 330 290 320', 280, 390],
  ['M710 405C670 375 625 380 620 345', 710, 405],
  ['M520 555C560 570 595 555 610 535', 520, 555],
  ['M410 270C430 245 455 240 470 255', 410, 270],
];

export function renderScene({ participants, food, density = 'sparse', relaxed = false }) {
  const fixture = sceneSpecimens[density];
  participants.replaceChildren();
  food.replaceChildren();
  for (let index = 0; index < fixture.natural + fixture.collision; index++) {
    const collision = index >= fixture.natural;
    // Golden-angle distribution within the pictured boundary; deterministic art, not food rules.
    const angle = index * 2.399963, radius = 65 + (index * 31 % 185);
    const x = 500 + Math.cos(angle) * radius, y = 325 + Math.sin(angle) * radius;
    const group = element('g', { class: collision ? 'food-collision' : 'food-natural' }, food);
    element('use', { href: `${artSources.elements}#${collision ? 'collision' : 'natural'}`, x: x - 10, y: y - 10, width: 20, height: 20 }, group);
    if (collision) {
      const value = element('text', { x, y: y - 14, fill: '#f7f9ff', stroke: '#0a1530', 'stroke-width': 4, 'paint-order': 'stroke', 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800 }, group);
      value.textContent = String([5, 12, 3, 8, 20][index % 5]);
    }
  }
  for (let index = fixture.participants - 1; index >= 0; index--) {
    const own = index === 0;
    const [path, x, y] = own ? ['M510 325C455 325 435 350 395 342S350 310 325 330', 525, 325] : botPaths[index - 1];
    const group = element('g', { class: 'arena-participant', 'data-owner': own }, participants);
    element('path', { d: path, fill: 'none', stroke: '#05091b', 'stroke-width': 28, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, group);
    element('path', { d: path, fill: 'none', stroke: own ? '#20c8e6' : '#b294ff', 'stroke-width': 22, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, group);
    element('path', { d: path, fill: 'none', stroke: own ? '#1562bc' : '#4c2b83', 'stroke-width': own ? 18 : 8, 'stroke-dasharray': own ? '10 20' : '1 15', 'stroke-linecap': own ? 'butt' : 'round' }, group);
    element('image', { href: own && !relaxed ? artSources.focused : artSources.relaxed, x: x - 42, y: y - 32, width: 96, height: 64 }, group);
    if (own) {
      element('path', { d: `M${x - 58} ${y - 6}l6 6-6 6-6-6z`, fill: '#fff', stroke: '#080d25', 'stroke-width': 2 }, group);
    } else {
      element('circle', { cx: x - 26, cy: y - 25, r: 13, fill: '#101a3b', stroke: '#f7f9ff', 'stroke-width': 2 }, group);
      const number = element('text', { x: x - 26, y: y - 20, fill: '#f7f9ff', 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 800 }, group);
      number.textContent = String(index);
    }
  }
  return fixture;
}
