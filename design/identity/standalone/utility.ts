import {createLocalResponseScope,financialExample,formatChapitas,validateAccess,type AccessFixture,type FinancialFixture,type UtilityMemory} from './utility-fixtures.ts'
import type {PresentationLifetime} from './contracts.ts'
export type UtilityRoute='account'|'recovery'|'financial'|'admin'
const notice='Muestra local de diseño. Usa solo datos ficticios. No inicia sesión, envía correos ni modifica cuentas o chapitas.'
const home='<a class="text-action" href="#catalogo">Volver a juegos</a>'
const account='<a class="text-action" href="#chapitas-muestra">Ver cuenta de muestra</a>'
const login='<a class="text-action" href="#cuenta">Volver a iniciar sesión</a>'
function shell(root:HTMLElement,content:string){root.innerHTML=`<section class="utility-page"><p class="sample-notice">${notice}</p>${content}</section>`}
function focus(root:HTMLElement,selector:string){root.querySelector<HTMLElement>(selector)!.focus()}
function money(label:string,value:string,attribute=''){return `<div><dt>${label}</dt><dd><strong class="exact-amount" ${attribute}>${value}</strong><span>chapitas de prueba</span></dd></div>`}

export function mountUtility(root:HTMLElement,route:UtilityRoute,options:{memory:UtilityMemory;access:AccessFixture;financial:FinancialFixture;stress:boolean;recoverFinancial:()=>void}):PresentationLifetime {
 const scope=createLocalResponseScope()
 if(route==='financial'){
  const value=financialExample(options.financial)
  shell(root,`<div class="utility-title"><p class="eyebrow">Ejemplo de cuenta. No se inició sesión.</p><h1 tabindex="-1">Tus chapitas, bien claras</h1><p>Gratis, simuladas y sin valor monetario. No se canjean por dinero.</p></div>
   <div class="financial-work"><section aria-label="Saldo de muestra"><p class="read-time">${value?'Saldo confirmado de esta muestra · 06/11/2026, 10:30 · Caracas':'No pudimos confirmar el saldo de esta muestra.'}</p><dl class="balance-pair">${money('Disponibles',value?formatChapitas(value.available):'Sin confirmar','data-available')}${money('Reservadas',value?formatChapitas(value.reserved):'Sin confirmar','data-reserved')}</dl>
   ${!value?'<p class="read-error">Lectura sin confirmar. No equivale a un saldo de cero.</p><button type="button" class="btn" data-retry>Volver a consultar la muestra</button>':options.financial==='zero'?'<p>Cuenta de muestra sin movimientos</p>':'<p>Las chapitas reservadas están apartadas para una entrada. Todavía no están comprometidas al bote.</p>'}</section>
   ${value&&options.financial!=='zero'?`<section class="receipt" aria-labelledby="receipt-title"><p class="eyebrow">Resultado histórico de muestra</p><h2 id="receipt-title">Pérdida neta</h2><dl class="receipt-values">${money('Entrada comprometida',formatChapitas(value.entry))}${money('Premio',formatChapitas(value.prize))}${money('Beneficio neto',formatChapitas(value.net),'data-net')}</dl><p>Recuperaste parte de la entrada. No fue una devolución completa.</p><p class="read-time">Consultar este ejemplo no cobra otra entrada ni acredita premios.</p></section>`:''}</div>
   <p class="financial-policy">Las recargas y los retiros de dinero real no están disponibles.</p><nav class="utility-links" aria-label="Destinos de la muestra">${login}${home}</nav>`)
  root.querySelector('[data-retry]')?.addEventListener('click',options.recoverFinancial)
 }else if(route==='admin'){
  const rows=[
   {name:options.stress?'ArepitaConQuesoYGuasacacaDelÁvila':'Arepita_07',email:options.stress?'correo.privado.largo.de.la.muestra@ejemplo.invalid':'arepita@ejemplo.invalid',verified:true,available:'383,33',reserved:'100,00'},
   {name:'Guayoyo',email:'guayoyo@ejemplo.invalid',verified:true,available:'89.999.999.899,99',reserved:'100,00'},
   {name:'Usuario pendiente',email:'pendiente@ejemplo.invalid',verified:false,available:'Sin saldo creado',reserved:'Sin saldo creado'}
  ]
  shell(root,`<div class="utility-title"><p class="eyebrow">Muestra de administración · solo lectura</p><h1 tabindex="-1">Administración</h1><p>No consulta ni modifica cuentas reales.</p><p class="read-time">El acceso real a administración requiere una cuenta autorizada y Authenticator.</p></div>
  <dl class="admin-counts"><div><dt>Cuentas de ejemplo</dt><dd>3</dd></div><div><dt>Correos confirmados</dt><dd>2</dd></div></dl>
  <section aria-labelledby="admin-users"><h2 id="admin-users">Usuarios de muestra</h2>${options.stress?'<p class="stress-notice">Texto de estrés para revisión; no representa un nuevo nombre de cuenta válido.</p>':''}
  <div class="admin-column-head" aria-hidden="true"><span>Cuenta</span><span>Correo privado</span><span>Verificación</span><span>Disponible</span><span>Reservado</span></div>
  <ul class="admin-accounts">${rows.map(row=>`<li><h3>${row.name}</h3><dl><div class="admin-email"><dt>Correo privado</dt><dd>${row.email}</dd></div><div class="admin-verification"><dt>Verificación</dt><dd><span aria-hidden="true">${row.verified?'✓':'○'}</span> ${row.verified?'Verificado':'Pendiente'}</dd></div><div class="admin-money"><dt>Disponible</dt><dd class="exact-amount">${row.available}</dd></div><div class="admin-money"><dt>Reservado</dt><dd class="exact-amount">${row.reserved}</dd></div></dl></li>`).join('')}</ul></section>
  <nav class="utility-links" aria-label="Destinos de la muestra"><a class="text-action" href="#chapitas-muestra">Volver a la muestra de cuenta</a>${home}</nav>`)
 }else{
  const recovery=route==='recovery'
  shell(root,`<div class="account-work"><div class="section-index" aria-hidden="true">01</div><div class="account-intro"><p class="eyebrow">Mi cuenta</p><h1 tabindex="-1">${recovery?'Recupera tu acceso':'Entra a tu cuenta'}</h1><p>${recovery?'Solicita instrucciones para volver con una nueva contraseña.':'Revisa el acceso con datos ficticios y explora un ejemplo de cuenta.'}</p></div>
  <div class="account-form-plane"><form novalidate autocomplete="off"><p id="access-feedback" role="status" tabindex="-1" hidden></p>
   <div class="utility-field"><label for="sample-identifier">Usuario o correo</label><input id="sample-identifier" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="identifier-help" aria-invalid="false"><p class="field-help" id="identifier-help">Usa datos ficticios en esta muestra.</p><p class="field-error" id="identifier-error" hidden>Escribe tu usuario o correo de hasta 160 bytes UTF-8.</p></div>
   ${recovery?'':'<div class="utility-field"><label for="sample-password">Contraseña</label><input id="sample-password" type="password" autocomplete="off" aria-invalid="false"><p class="field-error" id="password-error" hidden>Escribe tu contraseña.</p></div>'}
   <button class="btn primary-action" type="submit">${recovery?'Enviar instrucciones':'Entrar'}</button></form>
   <nav class="utility-links" aria-label="Acceso de muestra">${recovery?login:'<a class="text-action" href="#recuperar">Olvidé mi contraseña</a>'}${account}</nav>
  </div><p class="account-context">Esta interacción conserva solo el usuario o correo ficticio mientras recorres la muestra. No concede una sesión ni acceso administrativo.</p></div><nav class="utility-links" aria-label="Volver">${home}</nav>`)
  const form=root.querySelector<HTMLFormElement>('form')!,identifier=root.querySelector<HTMLInputElement>('#sample-identifier')!,password=root.querySelector<HTMLInputElement>('#sample-password'),feedback=root.querySelector<HTMLElement>('#access-feedback')!,submit=form.querySelector<HTMLButtonElement>('button')!
  identifier.value=options.memory.identifier
  const fieldError=(field:'identifier'|'password',invalid:boolean)=>{
   const input=field==='identifier'?identifier:password!
   input.setAttribute('aria-invalid',String(invalid));root.querySelector<HTMLElement>(`#${field}-error`)!.hidden=!invalid
   const description=[field==='identifier'?'identifier-help':'',invalid?`${field}-error`:''].filter(Boolean).join(' ')
   if(description)input.setAttribute('aria-describedby',description);else input.removeAttribute('aria-describedby')
  }
  identifier.addEventListener('input',()=>{options.memory.identifier=identifier.value;if(!validateAccess(identifier.value,password?.value??'',recovery).identifier)fieldError('identifier',false)})
  password?.addEventListener('input',()=>{if(password.value)fieldError('password',false)})
  form.addEventListener('submit',event=>{
   event.preventDefault();if(submit.disabled)return
   const invalid=validateAccess(identifier.value,password?.value??'',recovery)
   fieldError('identifier',invalid.identifier);if(password)fieldError('password',invalid.password)
   feedback.hidden=false
   if(invalid.identifier||invalid.password){feedback.textContent='Revisa los campos indicados para continuar.';(invalid.identifier?identifier:password)!.focus();return}
   options.memory.identifier=identifier.value
   feedback.textContent=options.access==='submitting'?'En proceso fijo para revisión. No hay ninguna solicitud en curso.':'Respuesta local de muestra…'
   submit.disabled=true;submit.textContent=recovery?'Solicitando…':'Entrando…'
   // No timer, fetch or credential argument. The fixed pending fixture is deliberately unresolved.
   const response=options.access==='submitting'?new Promise<void>(()=>{}):Promise.resolve()
   void scope.run(response,()=>{
    if(password)password.value=''
    if(recovery){
     const plane=root.querySelector<HTMLElement>('.account-form-plane')!
     plane.innerHTML=`<div class="recovery-response"><p class="eyebrow">Respuesta local</p><h2 tabindex="-1">Solicitud de muestra revisada</h2><p>Si la cuenta tiene un correo verificado, puedes recibir instrucciones. El enlace dura 15 minutos. Si no llega, intenta más tarde. Muestra: no se envió correo.</p><nav class="utility-links" aria-label="Continuar">${login}${account}</nav></div>`
     focus(plane,'h2')
    }else{
     feedback.textContent='Usuario o contraseña inválidos. Revisa tus datos e intenta de nuevo.';submit.disabled=false;submit.textContent='Entrar';feedback.focus()
    }
   })
  })
  return {dispose(){scope.dispose();if(password)password.value=''}}
 }
 return {dispose:scope.dispose}
}
