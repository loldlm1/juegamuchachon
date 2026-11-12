export type StandingRow={username:string;score:number;rank:number;prize_minor:number;net_minor:number;own:boolean}
export type Standings={entry_minor:number;rows:StandingRow[]}
const exact=(value:any,keys:string[])=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))
const money=(value:any,min=0)=>Number.isSafeInteger(value)&&value>=min&&value<=9000000000000

// Validate the entire bounded projection before retaining or presenting any row.
// Amounts are server facts: this client never derives awards, fees or net values.
export function validStandings(value:any):value is Standings{
  if(!exact(value,['entry_minor','rows'])||!money(value.entry_minor,1)||!Array.isArray(value.rows)||value.rows.length<2||value.rows.length>6)return false
  const rows=value.rows
  return rows.every((r:any,i:number)=>exact(r,['username','score','rank','prize_minor','net_minor','own'])&&
    typeof r.username==='string'&&/^[A-Za-z0-9_]{3,20}$/.test(r.username)&&
    Number.isSafeInteger(r.score)&&r.score>=0&&r.score<=5760000000&&
    Number.isInteger(r.rank)&&r.rank>=1&&r.rank<=rows.length&&typeof r.own==='boolean'&&
    money(r.prize_minor)&&money(r.net_minor,-9000000000000)&&
    (i===0||rows[i-1].score>=r.score)&&r.rank===1+rows.filter((p:any)=>p?.score>r.score).length)&&
    rows.filter((r:StandingRow)=>r.own).length===1&&new Set(rows.map((r:StandingRow)=>r.username)).size===rows.length
}
export function formatMinor(value:number,signed=false){
  const amount=BigInt(value),absolute=amount<0n?-amount:amount
  const whole=(absolute/100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')
  return `${amount<0n?'−':signed&&amount>0n?'+':''}${whole},${(absolute%100n).toString().padStart(2,'0')}`
}
export function createStandingsView(root:HTMLElement){
  const node=(id:string)=>root.querySelector<HTMLElement>(`#rebulu-${id}`)!
  const body=node('standings-body'),status=node('standings-status'),summary=node('own-summary')
  let confirmed=false
  const setText=(element:HTMLElement,value:string)=>{if(element.textContent!==value)element.textContent=value}
  const text=(id:string,value:string)=>setText(node(id),value)
  const element=(tag:string,value:string,cls='')=>{const item=root.ownerDocument.createElement(tag);item.textContent=value;item.className=cls;return item}
  const metric=(label:string,value:string,header:string)=>{
    const td=element('td','','rebulu-standing-metric');td.setAttribute('headers',header);td.setAttribute('role','cell')
    const name=element('span',label,'rebulu-standing-label');name.setAttribute('aria-hidden','true')
    td.append(name,element('span',value,'rebulu-standing-value'));return td
  }
  function clear(reason:string){
    confirmed=false;body.replaceChildren();summary.hidden=true
    for(const id of ['own-position','own-net','standings-count','standings-entry','standings-confirmed'])text(id,'')
    node('standings-table').hidden=true
    setText(status,reason==='denied'?'La clasificación de esta partida ya no está disponible para tu cuenta.':
      reason==='interrupted'?'Partida interrumpida. Revisión pendiente.':
      reason==='refunded'?'Partida anulada. Consulta la devolución de tu Entrada.':
      reason==='disposed'?'Clasificación cerrada.':
      ['pending_settlement','settled'].includes(reason)?'Clasificación sin confirmar. Consulta el resultado de tu partida.':'Conectando con la clasificación…')
  }
  function show(value:Standings,elapsed:number,phase:string){
    const rows=value.rows,ties=(row:StandingRow)=>rows.filter(r=>r.rank===row.rank).length>1
    const nodes=rows.map(row=>{
      const tr=element('tr','');tr.setAttribute('role','row');tr.dataset.own=String(row.own)
      tr.append(metric('Puesto',`${row.rank}${ties(row)?' · empate':''}`,'rebulu-heading-rank'))
      const name=element('th',row.username,'rebulu-standing-name');name.setAttribute('role','rowheader');name.setAttribute('scope','row');name.setAttribute('headers','rebulu-heading-player')
      if(row.own)name.append(element('span','Tú','rebulu-standing-own'))
      tr.append(name,metric('Puntos',String(row.score),'rebulu-heading-score'),
        metric('Premio provisional',formatMinor(row.prize_minor),'rebulu-heading-prize'),
        metric('Neto provisional',formatMinor(row.net_minor,true),'rebulu-heading-net'))
      return tr
    })
    const own=rows.find(r=>r.own)!
    // One synchronous commit of a complete accepted snapshot; no asynchronous
    // row fetch, financial calculation, focus change or animated reordering.
    body.replaceChildren(...nodes);confirmed=true;node('standings-table').hidden=false;summary.hidden=false
    text('own-position',`Tú · Puesto ${own.rank} de ${rows.length}${ties(own)?' · empate':''}`)
    text('own-net',`Neto provisional ${formatMinor(own.net_minor,true)} · ${own.net_minor>0?'beneficio':own.net_minor<0?'pérdida':'sin beneficio ni pérdida'}`)
    text('standings-count',`${rows.length} participantes`)
    text('standings-entry',`Entrada de esta partida: ${formatMinor(value.entry_minor)} chapitas de prueba`)
    setText(status,phase==='pending_settlement'?'Resultado guardado. Liquidación pendiente. Proyección al cierre · no acredita chapitas.':
      phase==='settled'?'Partida liquidada. Proyección al cierre · consulta tu resultado acreditado.':
      'Clasificación confirmada.')
    text('standings-confirmed',`Reloj de la partida al confirmar: ${Math.floor(elapsed/60000)}:${String(Math.floor(elapsed/1000)%60).padStart(2,'0')}.`)
  }
  function stale(reconnecting:boolean){
    setText(status,confirmed?(reconnecting?'Reconectando. Conservamos la última clasificación; el reloj de la partida sigue.':
      'Última clasificación confirmada · puede haber cambiado'):'Clasificación sin confirmar')
  }
  clear('connecting')
  return {show,stale,clear}
}
