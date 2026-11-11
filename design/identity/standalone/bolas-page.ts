import type {CandidateId} from './contracts.ts'
import type {LocalState} from '../../../assets/js/bolas/session.ts'
export const bolasNames:Record<string,string>={yellow:'anillo amarillo',green:'diamante verde',red:'cruz roja',blue:'barras azules'}
export function updateBolasDirection(root:HTMLElement,angle:number){
 const degrees=Math.round((angle+Math.PI/2)*180/Math.PI)
 root.querySelector<HTMLElement>('[data-aim-label]')!.textContent=degrees===0?'Centro':`${Math.abs(degrees)}° a la ${degrees<0?'izquierda':'derecha'}`
 const needle=root.querySelector<SVGLineElement>('[data-aim-needle]')!
 needle.setAttribute('x2',String(32+Math.cos(angle)*24));needle.setAttribute('y2',String(34+Math.sin(angle)*24))
}
export function updateBolasQueue(root:HTMLElement,candidate:CandidateId,state:LocalState){
 root.querySelector<HTMLElement>('#bolas-phase')!.textContent=`Etapa ${state.phase}/3`
 const queue=state.queue.join(',')
 if(root.dataset.queue===queue)return
 root.dataset.queue=queue
 for(const [i,key] of state.queue.entries()){
  root.querySelector<HTMLImageElement>(`[data-queue-ball="${i}"]`)!.src=`./exports/spec132/${candidate}-bolas-${key}.svg`
  root.querySelector<HTMLElement>(`[data-queue-name="${i}"]`)!.textContent=bolasNames[key]
 }
}
// Static local template. State, timing and all commands remain with the existing Bolas practice owner.
export const bolasPage=`<section id="bolas-practice" class="bolas-practice" data-game-key="que-bolas" data-game-release="0.1.0" data-status="loading">
 <header class="bolas-header"><a class="bolas-home" href="#catalogo" aria-label="Volver al catálogo"><img data-bolas-symbol alt="" width="36" height="36"></a><h1 tabindex="-1"><span class="sr-only">¡Qué Bolas!</span><img data-bolas-title alt="" width="210" height="50"></h1>
 <details id="bolas-menu"><summary>Menú</summary><div class="bolas-help">
  <h2>Apunta, une y suelta</h2><p>Práctica local de tres minutos. Sin entrada, premios ni cambios en tus chapitas o ranking.</p>
  <p>Une tres o más bolas del mismo color. Las bolas que pierden su apoyo se sueltan.</p><p>El descenso se acelera por etapas y rellena antes un tablero escaso. La congelación detiene el descenso, pero el reloj continúa.</p>
  <p>Si una bola unida cruza el límite de peligro, tu juego termina y tu puntuación queda fijada. El reloj sigue hasta 0:00.</p>
  <p>Apunta con el puntero y pulsa para disparar. Con teclado: Izquierda y Derecha apuntan; Enter o Espacio disparan. Desplazar la página o cancelar el toque no dispara.</p>
  <p>El reloj local continúa al abrir este menú.</p><p id="bolas-preview"></p>
  <label class="bolas-volume">Volumen <input data-sound-volume type="range" min="0" max="100" value="45"></label>
  <button id="bolas-resume" type="button">Volver al juego</button><button id="bolas-restart" type="button" disabled>Volver a practicar</button><a id="bolas-exit" href="#catalogo">Salir de práctica</a>
  <details><summary>La propuesta y sus ilustraciones</summary><p>Cambiar de propuesta reinicia esta práctica local. Se muestran seis identidades propias: cuatro bolas ordinarias, bomba y congelación. La bola super conserva el dibujo funcional; su material final pertenece a la familia elegida.</p><figure class="art-frame" data-art="bolas-cover"><img alt="" width="1200" height="800"><figcaption data-art-status role="status">Preparando ilustración…</figcaption></figure></details>
 </div></details></header>
 <div class="bolas-play">
  <div class="bolas-arena"><img data-bolas-frame class="bolas-frame" alt="" width="448" height="975"><div id="bolas-board" class="bolas-board" role="application" tabindex="0" aria-label="Campo de ¡Qué Bolas!: apunta y dispara" aria-describedby="bolas-controls bolas-danger"></div></div>
  <div class="bolas-rail">
   <div class="bolas-hud"><p>Puntos <strong id="bolas-score">0</strong></p><p>Tiempo <strong id="bolas-time">3:00</strong></p><p><span class="sr-only">Dificultad </span><span id="bolas-phase">Etapa 1 de 3</span></p></div>
   <p id="bolas-status" role="status" aria-live="polite">Preparando práctica…</p>
   <div class="bolas-direction"><svg aria-hidden="true" viewBox="0 0 64 40" width="64" height="40"><path d="M6 34H58" fill="none" stroke="currentColor" stroke-width="1"/><line data-aim-needle x1="32" y1="34" x2="32" y2="10" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="34" r="3" fill="currentColor"/></svg><p>Dirección <strong data-aim-label>Centro</strong></p></div>
   <div class="bolas-queue" aria-label="Bola actual y dos siguientes">${['Actual','Siguiente 1','Siguiente 2'].map((label,i)=>`<div><img data-queue-ball="${i}" alt="" width="22" height="22"><span>${label}<small data-queue-name="${i}"></small></span></div>`).join('')}</div>
   <div class="bolas-aim" role="group" aria-label="Apuntar y disparar"><button id="bolas-start" type="button" disabled>Empezar práctica</button><button id="bolas-left" type="button" aria-label="Apuntar a la izquierda" disabled>←</button><button id="bolas-right" type="button" aria-label="Apuntar a la derecha" disabled>→</button><button id="bolas-fire" type="button" disabled>Disparar</button><button data-sound-mute class="bolas-mute" type="button" aria-pressed="false">Silenciar sonido</button></div>
   <p data-game-feedback class="bolas-feedback" aria-live="polite"></p><p id="bolas-freeze" class="bolas-freeze"></p><p id="bolas-pressure"></p><p id="bolas-end" hidden>Tu puntuación permanece solo en este navegador. Puedes volver a practicar o salir desde Menú.</p>
   <p id="bolas-danger">Límite de peligro: si una bola unida cruza la línea, tu juego termina.</p><p id="bolas-controls">Apunta con ← → y pulsa Disparar. Menú reúne las instrucciones, volumen, reinicio y salida.</p>
  </div>
 </div>
</section>`
