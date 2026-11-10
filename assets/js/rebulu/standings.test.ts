import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validStandings,formatMinor,createStandingsView} from './standings.ts'

class Element extends EventTarget {
  _text='';textWrites=0;get textContent(){return this._text}set textContent(value:string){this._text=value;this.textWrites++}
  hidden=false;className='';dataset:Record<string,string>={};attrs:Record<string,string>={};children:Element[]=[];nodes=new Map<string,Element>()
  ownerDocument:any={createElement:()=>new Element()}
  setAttribute(k:string,v:string){this.attrs[k]=v}
  replaceChildren(...nodes:Element[]){this.children=nodes}
  append(...nodes:Element[]){this.children.push(...nodes)}
  querySelector(key:string){if(!this.nodes.has(key))this.nodes.set(key,new Element());return this.nodes.get(key)!}
}
export const standings=()=>({entry_minor:10000,rows:[
  {username:'other_player',score:7,rank:1,prize_minor:12000,net_minor:2000,own:false},
  {username:'my_player',score:0,rank:2,prize_minor:5000,net_minor:-5000,own:true}]})

test('only one complete bounded public standings allowlist is accepted',()=>{
  assert.ok(validStandings(standings()))
  for(const mutate of [(s:any)=>{s.rows[0].user_id=9},(s:any)=>{s.rows[0].username='<img src=x>'},
    (s:any)=>{s.rows[0].score=5760000001},(s:any)=>{s.rows[0].rank=2},(s:any)=>{s.rows[0].net_minor=.5},
    (s:any)=>{s.rows[0].prize_minor=Number.MAX_SAFE_INTEGER+1},(s:any)=>{s.rows[0].own=true},
    (s:any)=>{s.rows=[]},(s:any)=>{s.rows=Array(7).fill(s.rows[0])},(s:any)=>{s.entry_minor=0},
    (s:any)=>{s.rows[1].username=s.rows[0].username},(s:any)=>{s.rows.reverse()},(s:any)=>{s.receipt={}},
    (s:any)=>{delete s.rows[1].net_minor},(s:any)=>{s.rows[1]=null}]){
    const value=standings();mutate(value);assert.equal(validStandings(value),false)
  }
  assert.equal(validStandings(null),false)
})
test('format preserves exact signed cents and large grouped values without floating currency arithmetic',()=>{
  assert.equal(formatMinor(12400),'124,00');assert.equal(formatMinor(2400,true),'+24,00')
  assert.equal(formatMinor(-400,true),'−4,00');assert.equal(formatMinor(0,true),'0,00')
  assert.equal(formatMinor(9000000000000),'90.000.000.000,00');assert.equal(formatMinor(10967),'109,67')
})
test('complete rows and own summary replace atomically, retain truthful stale state and clear on denial/disposal',()=>{
  const root=new Element(),view=createStandingsView(root as any)
  assert.match(root.querySelector('#rebulu-standings-status').textContent,/Conectando/)
  view.show(standings(),0,'running')
  const body=root.querySelector('#rebulu-standings-body')
  assert.equal(body.children.length,2)
  assert.equal(body.children[1].dataset.own,'true')
  assert.equal(body.children[0].children[1].textContent,'other_player')
  assert.match(root.querySelector('#rebulu-own-position').textContent,/Puesto 2 de 2/)
  assert.match(root.querySelector('#rebulu-own-net').textContent,/−50,00.*pérdida/)
  assert.match(root.querySelector('#rebulu-standings-entry').textContent,/100,00/)
  view.stale(true);assert.match(root.querySelector('#rebulu-standings-status').textContent,/Reconectando/)
  assert.equal(body.children.length,2)
  view.stale(false);assert.match(root.querySelector('#rebulu-standings-status').textContent,/Última clasificación confirmada/)
  const tied=standings();tied.rows.forEach(r=>{r.score=0;r.rank=1;r.prize_minor=8500;r.net_minor=-1500})
  view.show(tied,250,'pending_settlement')
  assert.match(root.querySelector('#rebulu-own-position').textContent,/empate/)
  assert.match(root.querySelector('#rebulu-standings-status').textContent,/Liquidación pendiente/)
  view.show(tied,180000,'settled');assert.match(root.querySelector('#rebulu-standings-status').textContent,/Partida liquidada/)
  view.clear('interrupted');assert.equal(body.children.length,0);assert.equal(root.querySelector('#rebulu-own-summary').hidden,true)
  assert.match(root.querySelector('#rebulu-standings-status').textContent,/interrumpida/)
  view.clear('refunded');assert.match(root.querySelector('#rebulu-standings-status').textContent,/anulada/)
  view.clear('denied');assert.match(root.querySelector('#rebulu-standings-status').textContent,/ya no está disponible/)
  view.stale(true);assert.equal(body.children.length,0)
  view.clear('disposed');assert.equal(root.querySelector('#rebulu-own-net').textContent,'')
})
test('initial stale/zero/positive summary states never fabricate known amounts',()=>{
  const root=new Element(),view=createStandingsView(root as any)
  view.stale(true);assert.match(root.querySelector('#rebulu-standings-status').textContent,/sin confirmar/)
  const s=standings();s.rows[1].net_minor=0;view.show(s,1234,'running')
  assert.match(root.querySelector('#rebulu-own-net').textContent,/sin beneficio ni pérdida/)
  s.rows[1].net_minor=120;view.show(s,1234,'running');assert.match(root.querySelector('#rebulu-own-net').textContent,/\+1,20.*beneficio/)
})

test('unchanged connection status has no DOM mutation on ordinary score snapshots',()=>{
  const root=new Element(),view=createStandingsView(root as any),status=root.querySelector('#rebulu-standings-status')
  view.show(standings(),0,'running');const writes=status.textWrites
  view.show(standings(),250,'running');view.show(standings(),500,'running')
  assert.equal(status.textWrites,writes)
})

test('terminal status without a valid durable projection labels unknown shared money without promising a connection',()=>{
  const root=new Element(),view=createStandingsView(root as any)
  for(const reason of ['pending_settlement','settled']){
    view.clear(reason)
    assert.match(root.querySelector('#rebulu-standings-status').textContent,/Clasificación sin confirmar/)
    assert.equal(root.querySelector('#rebulu-standings-body').children.length,0)
  }
})
