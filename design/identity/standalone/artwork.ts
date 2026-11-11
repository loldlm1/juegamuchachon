import type {ArtworkFixture} from './contracts.ts'

// Each mounted frame owns its listeners. Disposal removes listeners and cancels its image load.
export function mountArtwork(frame:HTMLElement,source:string,fixture:ArtworkFixture):()=>void {
  const image=frame.querySelector<HTMLImageElement>('img')!
  const status=frame.querySelector<HTMLElement>('[data-art-status]')!
  const host=frame.dataset.art==='host'
  const loaded=()=>{frame.dataset.artState='ready';status.hidden=true}
  const failed=()=>{frame.dataset.artState='failure';status.hidden=false;status.textContent=host?'Ilustración no disponible':'La ilustración no está disponible. Puedes seguir explorando.'}
  frame.dataset.artState='loading';status.hidden=false;status.textContent=host?'Preparando…':'Preparando ilustración…'
  image.addEventListener('load',loaded)
  image.addEventListener('error',failed)
  if(fixture==='failure')failed()
  else if(fixture==='natural')image.src=source
  return ()=>{
    image.removeEventListener('load',loaded);image.removeEventListener('error',failed)
    image.removeAttribute('src')
  }
}
