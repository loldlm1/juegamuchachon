import {createState,position,advance,type State,type BubbleKey,type RegularKey} from '../../../assets/js/bolas/engine.ts'
export const bolasFixtures=[
 {id:'natural',label:'Práctica local',help:'Apunta y reúne tres o más bolas iguales.'},
 {id:'match-drop',label:'Combinación y dos bolas sueltas',help:'Desde el inicio: pulsa Izquierda dos veces y Disparar. La receta independiente retira tres bolas y suelta dos: 150 puntos.'},
 {id:'timer',label:'Congelación real',help:'Desde el inicio: pulsa Izquierda tres veces y Disparar. Se activa la congelación; el reloj continúa.'},
 {id:'super',label:'Limpiafila sin activar la bomba retirada',help:'Desde el inicio: pulsa Izquierda tres veces y Disparar. Se activa Limpiafila; la bomba destruida no se activa.'},
 {id:'ending',label:'Jugada cerca del final',help:'La ronda empieza en su último segundo. Dispara para observar el cierre de la jugada en el plazo original.'},
 {id:'loss',label:'Pérdida temprana real',help:'Una bola unida ya cruza el límite de peligro. Al empezar se fija la puntuación; el reloj original continúa.'},
 {id:'startup-error',label:'Fallo inicial y reintento',help:'El primer inicio falla de forma local. Volver a intentar conserva la propuesta elegida.'},
] as const
export function readBolasFixture(id:string){return bolasFixtures.find(f=>f.id===id)??bolasFixtures[0]}
export function reviewBolasState(id:string,seed:number):State{
 const state=createState(seed)
 if(id==='ending')return advance(state,179000)
 if(!['match-drop','timer','super','loss'].includes(id))return state
 // Existing independent bank test/fixtures/bolas-rules.json; normal public solver/session owns play.
 const cells:[number,number,BubbleKey][]=id==='timer'?[[2,0,'timer'],[10,0,'green']]:id==='super'?[[2,0,'super'],[4,0,'bomb'],[8,0,'blue'],[16,0,'green'],[17,1,'red']]:id==='loss'?[[12,24,'yellow']]:[[2,0,'red'],[4,0,'red'],[10,0,'green'],[1,1,'blue'],[0,2,'blue']]
 state.topParity=0;state.balls=cells.map(([i,j,key],n)=>({id:n+1,i,j,key,...position(state,i,j)}));state.nextId=cells.length+1
 state.queue=[id==='super'?'yellow':'red','yellow','green'] as [RegularKey,RegularKey,RegularKey]
 return state
}
