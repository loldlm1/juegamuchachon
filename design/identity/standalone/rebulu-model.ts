import type {CandidateId} from './contracts.ts'
export type Palette=Record<string,string>
export type Shape={points?:number[];circle?:[number,number,number];rect?:[number,number,number,number,number];fill?:string;stroke?:string;width?:number;alpha?:number;cap?:'round'|'butt'}
const poly=(sides:number,r:number,angle=-Math.PI/2)=>Array.from({length:sides},(_,i)=>[Math.cos(angle+i*Math.PI*2/sides)*r,Math.sin(angle+i*Math.PI*2/sides)*r]).flat()
function outline(type:number):number[]{
  if(type===1)return [0,-21,21,0,0,21,-21,0]
  if(type===2)return poly(6,21)
  if(type===3){const points:number[]=[];for(const [x,y,a] of [[13,-13,-Math.PI/2],[13,13,0],[-13,13,Math.PI/2],[-13,-13,Math.PI]])for(let i=0;i<=5;i++)points.push(x+Math.cos(a+i*Math.PI/10)*6,y+Math.sin(a+i*Math.PI/10)*6);return points}
  if(type===4)return poly(48,20)
  return [-12,-21,12,-21,21,-12,21,12,12,21,-12,21,-21,12,-21,-12]
}
const scaled=(points:number[],scale:number,dx=0,dy=0)=>points.map((v,i)=>v*scale+(i%2?dy:dx))
// Clip broad material planes to the actual silhouette; exported and native geometry share this model.
function plane(points:number[],limit:number,less:boolean):number[]{
  const result:number[]=[]
  for(let i=0;i<points.length;i+=2){const j=(i+2)%points.length,a=[points[i],points[i+1]],b=[points[j],points[j+1]],da=a[0]+a[1]-limit,db=b[0]+b[1]-limit,inside=(d:number)=>less?d<=0:d>=0
    if(inside(da))result.push(...a)
    if(inside(da)!==inside(db)){const t=da/(da-db);result.push(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)}
  }return result
}
export const customTypes=[1,2,3,4,7,8] as const
export function pieceShapes(candidate:CandidateId,type:number,p:Palette):Shape[]{
  const patio=candidate==='patio',shape=outline(type),special=type>=7,face=p[special?'special':['','one','two','three','four'][type]]
  const stamp=special?(patio?(type===7?p.three:p.dark):p.stamp):patio?(type===4?p.dark:p.stamp):p.dark
  const result:Shape[]=[{points:scaled(shape,1,patio?0:1.2,patio?1.8:1.2),fill:p.side},
    {points:shape,fill:face,stroke:special&&!patio?p.one:p.rim,width:patio?1.1:1.2},
    {points:scaled(shape,.9),fill:face},
    {points:plane(scaled(shape,.89),-3,true),fill:p.light,alpha:patio?.12:.15},
    {points:plane(scaled(shape,.9),17,false),fill:p.dark,alpha:patio?.18:.2}]
  if(patio){
    result.push({points:[-12,-7,2,-12],stroke:p.light,width:2.6,alpha:.075},{points:[-5,12,12,8],stroke:p.dark,width:2.2,alpha:.08},
      {points:[shape[0]+.4,shape[1]+.5,shape[0]+1.8,shape[1]+2],stroke:p.side,width:.6},
      {points:[-8,-11,-2,-17],stroke:p.light,width:1.1,alpha:.6})
  }else result.push({points:[-13,5,-14,-5],stroke:p.dark,width:1,alpha:.35},{points:[13,-5,14,5],stroke:p.dark,width:1,alpha:.35},
    {points:[-8,-11,-2,-17],stroke:p.warm,width:1.2},{points:[2,-17,8,-11],stroke:p.light,width:.8,alpha:.7})
  const stamps:Shape[]=[]
  if(type===1)stamps.push({points:[0,-7.5,7.5,0,0,7.5,-7.5,0],fill:stamp})
  if(type===2)for(const x of [-7,0,7])stamps.push({rect:[x-1.6,-8.5,3.2,17,1],fill:stamp})
  if(type===3)stamps.push({points:[-7.5,-7.5,7.5,7.5],stroke:stamp,width:3.4,cap:patio?'round':'butt'},{points:[7.5,-7.5,-7.5,7.5],stroke:stamp,width:3.4,cap:patio?'round':'butt'})
  if(type===4)stamps.push({circle:[0,0,8.5],stroke:stamp,width:2.8},{circle:[0,0,2.8],fill:stamp})
  if(type===7){stamps.push({circle:[0,0,3],fill:stamp});for(let i=0;i<4;i++){const angle=i*Math.PI/2;stamps.push({points:[-3,-8,0,-14,3,-8].map((v,j,a)=>j%2?Math.sin(angle)*a[j-1]+Math.cos(angle)*v:Math.cos(angle)*v-Math.sin(angle)*a[j+1]),fill:stamp})}}
  if(type===8)stamps.push({points:[-12,0,12,0],stroke:stamp,width:3.4},{points:[-6.5,-5.5,-12,0,-6.5,5.5],stroke:stamp,width:3.4},{points:[6.5,-5.5,12,0,6.5,5.5],stroke:stamp,width:3.4})
  if(patio)for(const s of stamps)result.push({...s,points:s.points?scaled(s.points,1,0,.6):undefined,circle:s.circle?[s.circle[0],s.circle[1]+.6,s.circle[2]]:undefined,rect:s.rect?[s.rect[0],s.rect[1]+.6,...s.rect.slice(2)] as Shape['rect']:undefined,fill:s.fill?p.side:undefined,stroke:s.stroke?p.side:undefined})
  return [...result,...stamps]
}
export function shapesSvg(shapes:Shape[]):string{return shapes.map(s=>{
  const attrs=`fill="${s.fill??'none'}" stroke="${s.stroke??'none'}" stroke-width="${s.width??0}" opacity="${s.alpha??1}" stroke-linejoin="round" stroke-linecap="${s.cap??'round'}"`
  return s.rect?`<rect x="${s.rect[0]}" y="${s.rect[1]}" width="${s.rect[2]}" height="${s.rect[3]}" rx="${s.rect[4]}" ${attrs}/>`:s.circle?`<circle cx="${s.circle[0]}" cy="${s.circle[1]}" r="${s.circle[2]}" ${attrs}/>`:`<${s.fill?'polygon':'polyline'} points="${s.points!.join(' ')}" ${attrs}/>`
}).join('')}
