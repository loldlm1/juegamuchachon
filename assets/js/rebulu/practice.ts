import {loadGamesRuntime,REBULU_ASSETS,type GamesRuntime} from './runtime.ts'
type PracticeRoot=HTMLElement & {rebuluCleanup?:()=>void}

// Phoenix owns navigation/access; the selected games source owns the whole local practice.
export async function mountRebulu(root:PracticeRoot,loader:()=>Promise<GamesRuntime>=loadGamesRuntime){
  if(root.rebuluCleanup)return
  let disposed=false,practice:ReturnType<GamesRuntime['mountPractice']>|undefined
  const cleanup=()=>{
    if(disposed)return
    disposed=true;practice?.dispose()
    window.removeEventListener('pagehide',cleanup)
    window.removeEventListener('phx:page-loading-start',cleanup)
    root.dataset.status='disposed';delete root.rebuluCleanup
  }
  root.rebuluCleanup=cleanup
  window.addEventListener('pagehide',cleanup)
  window.addEventListener('phx:page-loading-start',cleanup)
  try{
    const runtime=await loader()
    if(disposed)return
    if(!root.isConnected){cleanup();return}
    root.replaceChildren()
    practice=runtime.mountPractice(root,{assetBase:REBULU_ASSETS,onExit:()=>{cleanup();window.location.assign('/')}})
    await practice.ready
  }catch{
    if(disposed)return
    cleanup();root.dataset.status='error'
    root.textContent='No pudimos cargar Rebulú. Vuelve al catálogo o recarga para reintentar.'
  }
}
export function initRebuluPractice(){
  const mount=()=>{const root=document.getElementById('rebulu-practice');if(root)void mountRebulu(root)}
  mount();window.addEventListener('phx:page-loading-stop',mount);window.addEventListener('pageshow',mount)
}
