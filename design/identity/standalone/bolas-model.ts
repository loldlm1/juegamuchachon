import type {CandidateId} from './contracts.ts'
import type {BubbleKey} from '../../../assets/js/bolas/boardConfig.ts'
export type Shape={points?:number[];circle?:[number,number,number];rect?:[number,number,number,number,number];fill?:string;stroke?:string;width?:number;alpha?:number;cap?:'round'|'butt'}
export const customKeys=['yellow','green','red','blue','bomb','timer'] as const
const ordinary=['yellow','green','red','blue']
const faces={patio:['#D8B45B','#39846F','#A74838','#3E75A3'],umbral:['#D9CF63','#59D8C4','#FF8062','#7696FF']}
const circle=(r:number,fill:string):Shape=>({circle:[0,0,r],fill})
const arc=(r:number,start:number,end:number,n=20)=>Array.from({length:n+1},(_,i)=>[Math.cos(start+(end-start)*i/n)*r,Math.sin(start+(end-start)*i/n)*r]).flat()
export function ballShapes(candidate:CandidateId,key:BubbleKey):Shape[]{
 const patio=candidate==='patio',functional=key==='super',special=key==='bomb'||key==='timer',dark=patio?'#273B35':'#081D22',light=patio?'#FFFAEF':'#D8E8DC'
 const face=functional?'#10132D':key==='bomb'?(patio?'#193F43':'#123238'):key==='timer'?(patio?'#D5E3D5':'#D8E8DC'):faces[candidate][ordinary.indexOf(key)]
 const ink=functional?'#F7F9FF':key==='bomb'?light:key==='timer'?dark:patio?(key==='yellow'?dark:light):dark
 const result:Shape[]=[circle(15.45,functional?'#10132D':patio?'#273B35':'#B4C9C3'),circle(patio?14.9:14.65,functional?'#F7F9FF':dark),{circle:[patio?-.2:0,patio?-.7:0,patio?14.3:14.15],fill:face}]
 if(!functional){
  result.push({points:[...arc(13.8,.15,1.6),...arc(11.7,1.6,.15)],fill:dark,alpha:patio?.3:.25})
  if(patio)result.push({points:[-11,-8,-9,-11,-4,-13,1,-12,0,-9,-4,-8,-8,-4],fill:light,alpha:.2},{points:arc(14.65,-2.9,-1.05),stroke:light,width:.65,alpha:.7})
  else result.push({points:arc(14,-2.8,-1.6),stroke:'#C59A59',width:1.3,alpha:.85})
 }
 if(special)result.push({circle:[0,0,12.6],stroke:key==='bomb'?light:dark,width:1},{circle:[0,0,13.7],stroke:patio?'#FFFAEF':'#59D8C4',width:.65})
 if(functional)result.push({circle:[0,0,12.2],stroke:'#F7F9FF',width:.8})
 const line=(points:number[],width=2)=>result.push({points,stroke:ink,width,cap:patio?'round':'butt'})
 if(key==='yellow')result.push({circle:[0,0,6.6],stroke:ink,width:2.2},circle(1.8,ink))
 else if(key==='green')result.push({points:[0,-7,7,0,0,7,-7,0],fill:ink})
 else if(key==='red'){line([-6.3,-6.3,6.3,6.3],2.6);line([6.3,-6.3,-6.3,6.3],2.6)}
 else if(key==='blue')for(const x of [-6,0,6])result.push({rect:[x-1.2,-7,2.4,14,0],fill:ink})
 else if(key==='super'){line([-9,0,9,0]);line([-5,-4,-9,0,-5,4]);line([5,-4,9,0,5,4])}
 else if(key==='bomb'){
  result.push({circle:[0,1.5,4.3],fill:ink});line([1,-2.5,3,-7,6,-7]);line([7,-9,8,-11],1.3);line([8,-7,10,-7],1.3);line([7,-5,9,-3],1.3)
 }else for(let i=0;i<6;i++){
  const t=i*Math.PI/3,cos=Math.cos(t),sin=Math.sin(t);line([0,0,cos*7.8,sin*7.8])
  for(const side of [-1,1])line([cos*5.2,sin*5.2,cos*6.6-sin*side*1.7,sin*6.6+cos*side*1.7],1.4)
 }
 return result
}
export function launcherShapes(candidate:CandidateId):{base:Shape[];barrel:Shape[]}{
 const patio=candidate==='patio',dark=patio?'#4E4533':'#081D22',edge=patio?'#F1DFB3':'#B4C9C3',face=patio?'#9D7950':'#38565B'
 return {base:[{rect:[-26,-12,52,36,9],fill:dark},{rect:[-24,-10,48,31,patio?8:2],fill:face,stroke:edge,width:1.1},{points:[-23,10,23,10,20,20,-20,20],fill:dark,alpha:.35},{circle:[0,0,13],fill:patio?'#D8AD62':'#C59A59'},{circle:[0,0,10],fill:dark}],
 barrel:[{rect:[0,-8,47,16,4],fill:face,stroke:edge,width:1},{rect:[2,-6,42,6,2],fill:patio?'#D8AD62':'#102B30'},{rect:[41,-5,5,10,1],fill:dark}]}
}
export function shapesSvg(shapes:Shape[]):string{return shapes.map(s=>{
 const a=`fill="${s.fill??'none'}" stroke="${s.stroke??'none'}" stroke-width="${s.width??0}" opacity="${s.alpha??1}" stroke-linecap="${s.cap??'round'}" stroke-linejoin="round"`
 return s.circle?`<circle cx="${s.circle[0]}" cy="${s.circle[1]}" r="${s.circle[2]}" ${a}/>`:s.rect?`<rect x="${s.rect[0]}" y="${s.rect[1]}" width="${s.rect[2]}" height="${s.rect[3]}" rx="${s.rect[4]}" ${a}/>`:`<${s.fill?'polygon':'polyline'} points="${s.points!.join(' ')}" ${a}/>`
}).join('')}
