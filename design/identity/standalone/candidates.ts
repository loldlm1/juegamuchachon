import type {CandidateId} from './contracts.ts'

// Director-led copy/mapping; lineage/approval remains in ../assets.json and PROVENANCE.md.
export const candidates=[
  {id:'patio',label:'A · Patio abierto',eyebrow:'Pasa y escoge.',invitation:'Aquí se viene a jugar.',rebuluWorld:'La mesa de baldosas',bolasWorld:'Brisa de La Vela',culebreoAlt:'Ilustración de Culebreo: una serpiente verde recorre un patio de tierra y baldosas.'},
  {id:'umbral',label:'B · Umbral eléctrico',eyebrow:'Sigue la luz.',invitation:'Tu próxima jugada empieza aquí.',rebuluWorld:'Galería de luz',bolasWorld:'El pabellón abierto',culebreoAlt:'Ilustración de Culebreo: una serpiente de esmalte verde atraviesa un corredor de luz.'},
] as const
export function readCandidate(id:string):typeof candidates[number] {
  return candidates.find(candidate=>candidate.id===id)??candidates[0]
}
export type CandidateAsset='host'|'culebreo'|'wordmark'|'wordmark-inverse'|'symbol'|'favicon'|'rebulu-vignette'|'bolas-vignette'|'rebulu-cover'|'bolas-cover'
export function candidateAsset(id:CandidateId,kind:CandidateAsset):string {
  const name=kind==='culebreo'?'culebreo-cover':kind==='symbol'?'compact-mark':kind
  return `./exports/spec132/${id}-${name}.${kind==='host'||kind==='culebreo'||kind==='rebulu-cover'||kind==='bolas-cover'?'webp':'svg'}`
}
