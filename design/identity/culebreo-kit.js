import { artElement as node, renderParticipant } from './practice-art.js';
const root = document.getElementById('join-proofs');
let index = 0;
for (const expression of ['focused','relaxed']) for (const own of [true,false]) for (const size of [96,48]) for (const ground of ['navy','light']) {
  const angle = [0,45,90,-90][index++ % 4] * Math.PI / 180;
  for (const tight of [false,true]) {
    const figure = document.createElement('figure');
    Object.assign(figure.dataset, { joinProof:'', expression, own:String(own), size:String(size), ground }); root.append(figure);
    const svg = node('svg', { viewBox:'0 0 240 180', width:240, height:180, role:'img', 'aria-label':`${expression === 'focused' ? 'Enfocada' : 'Relajada'}, ${own ? 'propia' : 'rival'}, marco ${size}, ${tight ? 'giro cerrado' : 'tramo abierto'}` }, figure);
    node('rect', { width:240, height:180, fill:ground === 'navy' ? '#0a1530' : '#eef0f7' }, svg);
    const scale = size / 96, group = node('g', { transform:`translate(${120-120*scale} ${90-90*scale}) scale(${scale})` }, svg);
    const local = tight ? [[0,0],[-65,0],[-68,65],[-15,65]] : [[0,0],[-55,0],[-95,0],[-105,0]];
    const curve = local.map(([x,y]) => [120 + x*Math.cos(angle)-y*Math.sin(angle),90+x*Math.sin(angle)+y*Math.cos(angle)]);
    renderParticipant(group, { curve, own, relaxed:expression==='relaxed' });
    const caption = document.createElement('figcaption'); caption.textContent = `${expression === 'focused' ? 'Enfocada' : 'Relajada'} · ${own ? 'Tú ◆' : 'Rival ①'} · ${size} px · ${tight ? 'giro' : 'abierta'} · ${Math.round(angle*180/Math.PI)}°`; figure.append(caption);
  }
}
