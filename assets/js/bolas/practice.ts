import {loadGamesRuntime,BOLAS_ASSETS,type GamesRuntime} from './runtime.ts'
type PracticeRoot=HTMLElement & {bolasCleanup?:()=>void}

// Phoenix owns navigation/access; the selected games source owns the whole local practice.
export async function mountBolas(root:PracticeRoot,loader:()=>Promise<GamesRuntime>=loadGamesRuntime){
  if(root.bolasCleanup)return
  let disposed=false,practice:ReturnType<GamesRuntime['mountPractice']>|undefined
  const cleanup=()=>{
    if(disposed)return
    disposed=true;practice?.dispose()
    window.removeEventListener('pagehide',cleanup)
    window.removeEventListener('phx:page-loading-start',cleanup)
    root.dataset.status='disposed';delete root.bolasCleanup
  }
  root.bolasCleanup=cleanup
  window.addEventListener('pagehide',cleanup)
  window.addEventListener('phx:page-loading-start',cleanup)
  try{
    const runtime=await loader()
    if(disposed)return
    if(!root.isConnected){cleanup();return}
    root.replaceChildren()
    practice=runtime.mountPractice(root,{assetBase:BOLAS_ASSETS,onExit:()=>{cleanup();window.location.assign('/')}})
    await practice.ready
  }catch{
    if(disposed)return
    cleanup();root.dataset.status='error'
    root.textContent='No pudimos cargar ¡Qué Bolas! Vuelve al catálogo o recarga para reintentar.'
  }
}
export function initBolasPractice(){
  const mount=()=>{const root=document.getElementById('bolas-practice');if(root)void mountBolas(root)}
  mount();window.addEventListener('phx:page-loading-stop',mount);window.addEventListener('pageshow',mount)
}
