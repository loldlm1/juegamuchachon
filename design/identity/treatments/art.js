// Editable native SVG geometry. Shared scene paths/counts/frames make the art comparison matched.
// Raster head/cover are reused unchanged only by A; B's external symbols are actual native vectors.
const ns = 'http://www.w3.org/2000/svg';
export const headSources = Object.freeze({ illustrated: '../exports/culebreo-head-focused.webp', clean: './exports/clean-art.svg' });
function node(parent, tag, attributes, text) {
  const element = document.createElementNS(ns, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  if (text) element.textContent = text;
  parent.append(element);
  return element;
}
function head(parent, treatment, x, y) {
  return node(parent, treatment === 'illustrated' ? 'image' : 'use', { href: headSources[treatment] + (treatment === 'clean' ? '#head' : ''), x, y, width: 96, height: 64 });
}
export function renderHeads(treatment) {
  document.querySelectorAll('.head-frame').forEach(frame => { frame.replaceChildren(); head(frame, treatment, 0, 0); });
}
export function renderArena(svg, treatment) {
  svg.replaceChildren();
  const rich = treatment === 'illustrated';
  const defs = node(svg, 'defs', {});
  const grid = node(defs, 'pattern', { id: 'grid', width: 50, height: 50, patternUnits: 'userSpaceOnUse' });
  node(grid, 'path', { d: 'M50 0H0V50', fill: 'none', stroke: rich ? '#163578' : '#24365a', 'stroke-width': 1 });
  const blue = node(defs, 'linearGradient', { id: 'blue-material', x1: '0%', y1: '0%', x2: '10%', y2: '100%' });
  for (const [offset, color] of [[0, '#96ffff'], [.26, '#20d4e8'], [.48, '#145aff'], [.75, '#1633a4'], [1, '#b34cf0']]) node(blue, 'stop', { offset, 'stop-color': color });
  const violet = node(defs, 'linearGradient', { id: 'violet-material', x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
  for (const [offset, color] of [[0, '#d9d3ff'], [.35, '#a187f2'], [.7, '#5c40ad'], [1, '#453683']]) node(violet, 'stop', { offset, 'stop-color': color });
  const food = node(defs, 'radialGradient', { id: 'food-material', cx: '35%', cy: '25%', r: '75%' });
  for (const [offset, color] of [[0, '#fffac6'], [.42, '#ffdf3c'], [1, '#d29308']]) node(food, 'stop', { offset, 'stop-color': color });
  node(svg, 'rect', { width: 1000, height: 650, fill: '#0a1530' });
  node(svg, 'rect', { width: 1000, height: 650, fill: 'url(#grid)' });
  node(svg, 'circle', { cx: 500, cy: 325, r: 295, fill: 'none', stroke: '#ffd629', 'stroke-width': 3 });
  node(svg, 'circle', { cx: 500, cy: 325, r: 286, fill: 'none', stroke: '#f7f9ff', 'stroke-width': 1.5, 'stroke-dasharray': '6 9' });
  for (let index = 0; index < 12; index++) {
    const angle = index * 2.399963, radius = 75 + index * 31 % 175;
    const x = 500 + Math.cos(angle) * radius, y = 325 + Math.sin(angle) * radius;
    node(svg, 'circle', { cx: x, cy: y, r: 6, fill: rich ? 'url(#food-material)' : '#ffd629', stroke: '#080d25', 'stroke-width': 2 });
  }
  for (const [x, y, value] of [[410, 245, 12], [650, 430, 5]]) {
    node(svg, 'path', { d: `M${x} ${y - 10}l10 10-10 10-10-10Z`, fill: '#ff93ce', stroke: '#080d25', 'stroke-width': 2 });
    node(svg, 'path', { d: `M${x - 4} ${y - 4}l8 8m0-8-8 8`, stroke: '#10132d', 'stroke-width': 2.5 });
    node(svg, 'text', { x, y: y - 17, 'text-anchor': 'middle', fill: '#f7f9ff', stroke: '#0a1530', 'stroke-width': 4, 'paint-order': 'stroke', 'font-size': 18, 'font-weight': 800 }, String(value));
  }
  // Same normalized visual endpoint, width and frame as the existing art seam. Never a collision box.
  for (const [own, path, x, y] of [[false, 'M630 190C580 185 540 160 480 175S365 205 345 180', 630, 190], [true, 'M510 325C455 325 435 350 395 342S350 310 325 330', 525, 325]]) {
    const group = node(svg, 'g', { 'data-owner': own });
    const shape = { d: path, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    node(group, 'path', { ...shape, stroke: '#05091b', 'stroke-width': 28 });
    node(group, 'path', { ...shape, stroke: rich ? own ? 'url(#blue-material)' : 'url(#violet-material)' : own ? '#145aff' : '#a18be0', 'stroke-width': 22 });
    node(group, 'path', { ...shape, stroke: own ? '#50e8e0' : '#34245f', 'stroke-width': own ? 22 : 5, 'stroke-dasharray': own ? '10 20' : '1 15', 'stroke-linecap': own ? 'butt' : 'round' });
    if (rich) node(group, 'path', { ...shape, stroke: '#c0ffff', 'stroke-width': 3, opacity: .65, transform: 'translate(0 -5)', 'stroke-dasharray': '9 21' });
    head(group, treatment, x - 42, y - 32);
    if (own) node(group, 'path', { d: `M${x - 58} ${y - 6}l6 6-6 6-6-6Z`, fill: '#fff', stroke: '#080d25', 'stroke-width': 2 });
    else {
      node(group, 'circle', { cx: x - 26, cy: y - 25, r: 13, fill: '#101a3b', stroke: '#fff', 'stroke-width': 2 });
      node(group, 'text', { x: x - 26, y: y - 20, 'text-anchor': 'middle', fill: '#fff', 'font-size': 14, 'font-weight': 800 }, '1');
    }
  }
  const trails = node(svg, 'g', { id: 'boost-trails' });
  for (const [x, y] of [[430, 303], [417, 355], [370, 318]]) node(trails, 'path', { d: `M${x} ${y}h-26m5 8h-14`, stroke: '#ffd629', 'stroke-width': rich ? 5 : 3, 'stroke-linecap': 'round' });
  node(svg, 'circle', { id: 'protection-ring', cx: 529, cy: 325, r: 54, fill: 'none', stroke: '#f7f9ff', 'stroke-width': 4, 'stroke-dasharray': '9 7' });
  const anchor = node(svg, 'g', { id: 'anchor-proof', fill: 'none', stroke: '#f7f9ff', 'stroke-width': 1 });
  node(anchor, 'rect', { x: 483, y: 293, width: 96, height: 64, 'stroke-dasharray': '3 3' });
  node(anchor, 'path', { d: 'M517 325h16m-8-8v16' });
  node(anchor, 'text', { x: 590, y: 370, fill: '#f7f9ff', stroke: '#0a1530', 'stroke-width': 3, 'paint-order': 'stroke', 'font-size': 13 }, 'Ancla visual, no contacto');
}
export function setEffect(svg, effect) {
  svg.querySelector('#boost-trails').style.display = effect === 'boost' ? '' : 'none';
  svg.querySelector('#protection-ring').style.display = effect === 'protected' ? '' : 'none';
}
