// Off-host only. Returned state contains fixture passwords/MFA material: keep
// it private, never log it, and disable traces/screenshots in calling runners.
import {createHmac,randomBytes} from 'node:crypto';
import {existsSync,lstatSync,writeFileSync,renameSync,chmodSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {expect} from '@playwright/test';

export function totp(key,time=Date.now()){
  if(!/^[A-Z2-7]{32}$/.test(key)||!Number.isSafeInteger(time)||time<0)throw new Error('invalid_authenticator_input');
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits=[...key].map(c=>alphabet.indexOf(c).toString(2).padStart(5,'0')).join('');
  const secret=Buffer.from(bits.match(/.{8}/g).map(byte=>parseInt(byte,2)));
  const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(time/30000)));
  const mac=createHmac('sha1',secret).update(counter).digest();
  return ((mac.readUInt32BE(mac.at(-1)&15)&0x7fffffff)%1000000).toString().padStart(6,'0');
}
export function savePrivate(path,value){
  if(existsSync(path)){const s=lstatSync(path);if(!s.isFile()||(s.mode&0o077)!==0)throw new Error('private_state_required');}
  writeFileSync(path+'.next',JSON.stringify(value),{flag:'wx',mode:0o600});chmodSync(path+'.next',0o600);renameSync(path+'.next',path);
}
export async function waitConnected(page){await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/,{timeout:20000});}
function validate({access,runId,localFixture}){
  if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(runId)||access.url!=='https://juegamuchachon-staging.duckdns.org'||process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw new Error('invalid_acceptance_scope');
  if(localFixture&&process.env.ACCEPTANCE_LOCAL_FIXTURE!=='1')throw new Error('explicit_local_fixture_required');
}
export async function actorContext(browser,access,{localFixture=false}={}){
  if(access.url!=='https://juegamuchachon-staging.duckdns.org'||process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0'||(localFixture&&process.env.ACCEPTANCE_LOCAL_FIXTURE!=='1'))throw new Error('invalid_acceptance_origin');
  return browser.newContext({baseURL:access.url,locale:'es-VE',ignoreHTTPSErrors:localFixture});
}
export async function enroll(page){
  await expect(page.getByRole('heading',{name:'Configurar Authenticator',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Preparar Authenticator',exact:true}).click();
  const secret=(await page.locator('#mfa-setup-key').innerText()).trim();
  const time=Date.now(),step=Math.floor(time/30000);
  await page.getByLabel('Código de Authenticator',{exact:true}).fill(totp(secret,time));
  const [response]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/admin/mfa/enroll')&&r.request().method()==='POST'),page.getByRole('button',{name:'Confirmar Authenticator',exact:true}).click()]);
  if(!response.headers()['cache-control']?.includes('no-store'))throw new Error('private_mfa_cache_policy');
  await expect(page.locator('#mfa-recovery-codes li')).toHaveCount(8);
  const recoveryCodes=await page.locator('#mfa-recovery-codes li').allTextContents();
  await page.getByRole('link',{name:'Continuar a administración',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Administración',exact:true})).toBeVisible();
  await waitConnected(page);
  return {secret,lastStep:step,recoveryCodes};
}

// The caller supplies only a fixed-command private operator and private-file
// reader. Local A/B uses a Chromium-only loopback mapping; target uses trusted
// public HTTPS. Neither path changes host DNS, forwarding headers or app gates.
export async function bootstrap({browser,access,runId,operator,readManifest,statePath,localFixture=false,promote=true,onPage=()=>{}}){
  validate({access,runId,localFixture});
  const contexts=[],pages=[],names=['owner','one','two'];let phase='registration';
  const state={schema:'jm-acceptance-owner-v1',origin:access.url,runId,actors:names.map(name=>({name,email:`acceptance-${name}-${runId}@example.test`,password:randomBytes(24).toString('base64url')})),ownership:{schema:'jm-verification-v1',run_id:runId,rooms:[],payments:[]}};
  try{
    for(const actor of state.actors){
      const context=await actorContext(browser,access,{localFixture});contexts.push(context);
      const page=await context.newPage();pages.push(page);onPage(page);
      await page.goto('/users/register');await waitConnected(page);
      await expect(page.locator('input[name="user[terms_version]"]')).toHaveValue('2026-11-01');
      await expect(page.getByLabel('Acepto los términos',{exact:true})).not.toBeChecked();
      await expect(page.getByLabel('Declaro que tengo 18 años o más',{exact:true})).not.toBeChecked();
      await page.getByLabel('Nombre de usuario',{exact:true}).fill(`${actor.name}_${runId.replaceAll('-', '').slice(0,12)}`);
      await page.getByLabel('Correo electrónico',{exact:true}).fill(actor.email);
      await page.getByLabel('Acepto los términos',{exact:true}).check();
      await page.getByLabel('Declaro que tengo 18 años o más',{exact:true}).check();
      await page.getByRole('button',{name:'Crear cuenta',exact:true}).click();
      await expect(page).toHaveURL(/\/users\/log-in$/);
      await expect(page.locator('a[href="/users/settings"]')).toHaveCount(0);
    }
    phase='confirmation';
    // Public signup and this deliberate private resend share the real recipient cooldown.
    await delay(60_000);
    const issued=await operator('verify_links',runId);
    if(issued.path!==`/tmp/jm-verification-${runId}.json`)throw new Error('private_manifest_scope');
    const manifest=await readManifest(issued.path);
    if(manifest.schema!=='jm-verification-v1'||manifest.run_id!==runId||manifest.actors?.length!==3)throw new Error('private_manifest_scope');
    for(let index=0;index<pages.length;index++){
      phase='confirmation';
      const actor=state.actors[index],entry=manifest.actors.find(a=>a.email===actor.email),page=pages[index];
      if(!entry||!Number.isSafeInteger(entry.id)||!/^[a-zA-Z0-9_-]{20,512}$/.test(entry.token))throw new Error('private_confirmation_scope');
      actor.id=entry.id;
      await page.goto('/users/log-in/'+entry.token);await waitConnected(page);
      await page.locator('#confirmation_form').getByRole('button').first().click();
      await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
      if(!/^[a-zA-Z0-9_-]{20,512}$/.test(entry.verification_token))throw new Error('private_verification_scope');
      await page.goto('/users/verify-email/'+entry.verification_token);
      await page.locator('#email_verification_form').getByRole('button').click();
      await expect(page).toHaveURL(/\/users\/verification$/);
      phase='password';await page.goto('/users/settings');await waitConnected(page);
      await page.getByLabel('Nueva contraseña',{exact:true}).fill(actor.password);
      await page.getByLabel('Confirmar nueva contraseña',{exact:true}).fill(actor.password);
      await page.locator('#password_form').getByRole('button').click();
      await expect(page.locator('#flash-info')).toContainText('Contraseña actualizada');
    }
    phase='owner';
    if(promote){
      const promoted=await operator('verify_owner',runId);if(promoted.owner_id!==state.actors[0].id)throw new Error('owner_scope');
      await pages[0].goto('/admin');phase='mfa';state.owner={...state.actors[0],...await enroll(pages[0])};
    }
    phase='private_state';savePrivate(statePath,state);
    return {state,contexts,pages};
  }catch{
    await Promise.allSettled(contexts.map(c=>c.close()));
    throw new Error(`acceptance_${phase}_failed`);
  }
}
// Normal password form submission is asynchronous LiveView trigger-action.
export async function openAdminAfterPassword(page){
  const [response]=await Promise.all([
    page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/users/log-in'),
    page.locator('#login_form_password').getByRole('button',{name:'Iniciar sesión solo esta vez',exact:true}).click(),
  ]);
  if(response.status()!==302)throw new Error('normal_password_login_rejected');
  await page.locator('a[href="/users/settings"]').waitFor({state:'visible'});
  await page.goto('/admin');
}
export async function loginOwner({browser,access,state,localFixture=false,onPage=()=>{}}){
  let phase='password';const context=await actorContext(browser,access,{localFixture});
  try{
    const page=await context.newPage();onPage(page);await page.goto('/users/log-in');await waitConnected(page);
    const form=page.locator('#login_form_password');await form.getByLabel('Correo electrónico',{exact:true}).fill(state.owner.email);
    await form.getByLabel('Contraseña',{exact:true}).fill(state.owner.password);
    await form.getByRole('button',{name:'Iniciar sesión solo esta vez',exact:true}).click();
    await expect(page.locator('a[href="/users/settings"]')).toBeVisible();await page.goto('/admin');
    phase='mfa';await expect(page.getByRole('heading',{name:'Verificación de administración',exact:true})).toBeVisible();
    if(Math.floor(Date.now()/30000)<=state.owner.lastStep)await delay((state.owner.lastStep+1)*30000-Date.now()+150);
    const time=Date.now(),step=Math.floor(time/30000);
    await page.getByLabel('Código de Authenticator',{exact:true}).fill(totp(state.owner.secret,time));
    await page.getByRole('button',{name:'Verificar código',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Administración',exact:true})).toBeVisible();state.owner.lastStep=step;
    return {context,page};
  }catch{await context.close();throw new Error(`acceptance_owner_${phase}_failed`);}
}
export async function configure(page,{seats=2,rules='fixture-rules-short-v1',competition=true,practice=true}={}){
  if(!Number.isInteger(seats)||seats<2||seats>12||!['fixture-rules-v1','fixture-rules-short-v1'].includes(rules))throw new Error('invalid_policy_scope');
  await page.goto('/admin/salas/configuracion');
  await page.locator('#room-count').fill('2');await page.locator('#maximum-players').fill(String(seats));
  await page.locator('#future-entry').fill('10,00');await page.locator('#future-fee').fill('15,00');await page.locator('#future-rules').selectOption(rules);
  await page.getByRole('button',{name:'Guardar para nuevas ofertas',exact:true}).click();
  await expect(page.locator('#flash-info')).toContainText('nuevas ofertas');
  await page.locator('#competition-enabled').setChecked(competition);await page.locator('#practice-enabled').setChecked(practice);
  await page.getByRole('button',{name:'Guardar disponibilidad',exact:true}).click();
  await expect(page.locator('#competition-enabled')).toBeChecked({checked:competition});await expect(page.locator('#practice-enabled')).toBeChecked({checked:practice});
}
export async function closeActors(bundle){await Promise.allSettled(bundle.contexts.map(c=>c.close()));}
