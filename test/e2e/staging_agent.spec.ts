import {randomBytes,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {expect,test,type Page} from './support/private';
import {enroll} from '../../deployment/acceptance/bootstrap.mjs';
import {writeStagingAgentState,readStagingAgentState,withStagingAgent} from '../../deployment/acceptance/staging-agent.mjs';

test.use({trace:'off',screenshot:'off',video:'off'});
test.setTimeout(180_000);
const agentEmail='staging-agent@juegamuchachon.invalid';
const origin='https://juegamuchachon-staging.duckdns.org';
const setup='Application.put_env(:juegamuchachon,:environment,:staging); Application.put_env(:juegamuchachon,:staging_agent_enabled,true); Application.put_env(:juegamuchachon,:staging_agent_email,"staging-agent@juegamuchachon.invalid"); Application.put_env(:juegamuchachon,:rooms_fixture_enabled,true); Application.put_env(:juegamuchachon,:benchmark_fixture_enabled,true); ';
function operator(expression:string,input?:string,success=true){
  try{
    const output=execFileSync('bin/e2e-mix',['run','--no-start','-e',setup+expression],{input,stdio:['pipe','pipe','pipe'],timeout:30_000}).toString();
    if(!success)throw new Error('operator_should_have_refused');
    return output;
  }catch(error){
    if(!success&&typeof (error as any).status==='number'&&(error as any).status!==0)return String((error as any).stdout);
    throw new Error('isolated_staging_agent_operator_failed');
  }
}
async function passwordLogin(page:Page,email:string,password:string){
  await page.goto('/users/log-in');await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  const form=page.locator('#login_form_password');await form.getByLabel('Usuario o correo',{exact:true}).fill(email);
  await form.getByLabel('Contraseña',{exact:true}).fill(password);await form.getByRole('button',{name:'Iniciar sesión',exact:true}).click();
}

test('two administrators retain independent ordinary password, terms and real TOTP access',async({browser,page,baseURL})=>{
  test.skip(process.env.E2E_STAGING_AGENT!=='1'||!/^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL||''),'Only the explicit isolated local staging-configuration harness.');
  const run=randomUUID(),email=`acceptance-owner-${run}@example.test`,username='owner_'+run.replaceAll('-','').slice(0,12);
  const password=randomBytes(24).toString('base64url'),agentPassword=randomBytes(24).toString('base64url');
  const directory=mkdtempSync(join(tmpdir(),'jm-staging-agent-browser-')),statePath=join(directory,'staging-agent.json');
  let agentContext;
  const cleanup=()=>operator(`Application.ensure_all_started(:ssl); {:ok,_,_}=Ecto.Migrator.with_repo(Juegamuchachon.Repo,fn _ -> import Ecto.Query; Juegamuchachon.Repo.delete_all(from u in Juegamuchachon.Accounts.User,where: u.email in ["${email}","${agentEmail}"]) end)`);
  cleanup();
  try{
    await page.goto('/users/register');await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await page.getByLabel('Nombre de usuario',{exact:true}).fill(username);await page.getByLabel('Correo electrónico',{exact:true}).fill(email);
    await page.getByLabel('Contraseña',{exact:true}).fill(password);await page.getByLabel('Acepto los términos',{exact:true}).check();
    await page.getByRole('button',{name:'Crear cuenta',exact:true}).click();await expect(page).toHaveURL(/\/users\/log-in$/);
    const inbox=await page.context().newPage();await inbox.goto('/dev/mailbox');
    const link=await inbox.locator('#text-body-content a[href*="/users/verify-email/"]').first().getAttribute('href');await inbox.close();
    if(!link)throw new Error('isolated_owner_verification_missing');
    await passwordLogin(page,email,password);await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
    await page.goto(new URL(link).pathname);await page.locator('#email_verification_form').getByRole('button').click();
    await expect(page).toHaveURL(/\/users\/verification$/);
    operator(`:ok=Juegamuchachon.Release.promote_owner("${email}")`);
    await page.goto('/admin');const owner=await enroll(page);
    const before=operator(`Application.ensure_all_started(:ssl); {:ok,_,_}=Ecto.Migrator.with_repo(Juegamuchachon.Repo,fn _ -> import Ecto.Query; u=Juegamuchachon.Accounts.get_user_by_email("${email}"); c=Juegamuchachon.Repo.get_by!(Juegamuchachon.Admin.Credential,user_id: u.id); IO.puts("OWNER_DIGEST:"<>Base.encode16(:crypto.hash(:sha256,:erlang.term_to_binary({u,c,Juegamuchachon.Repo.all(from t in Juegamuchachon.Accounts.UserToken,where: t.user_id==^u.id)})))) end)`);
    const result=operator('Juegamuchachon.Release.provision_staging_agent()',JSON.stringify({email:agentEmail,password:agentPassword}));
    expect(result.includes('STAGING_AGENT_BOOTSTRAP_JSON:{"ok":true,"status":"created"}')).toBe(true);
    const denied=operator('Juegamuchachon.Release.provision_staging_agent()',JSON.stringify({email:agentEmail,password:randomBytes(24).toString('base64url')}),false);
    expect(denied.includes('account_conflict')).toBe(true);
    const after=operator(`Application.ensure_all_started(:ssl); {:ok,_,_}=Ecto.Migrator.with_repo(Juegamuchachon.Repo,fn _ -> import Ecto.Query; u=Juegamuchachon.Accounts.get_user_by_email("${email}"); c=Juegamuchachon.Repo.get_by!(Juegamuchachon.Admin.Credential,user_id: u.id); IO.puts("OWNER_DIGEST:"<>Base.encode16(:crypto.hash(:sha256,:erlang.term_to_binary({u,c,Juegamuchachon.Repo.all(from t in Juegamuchachon.Accounts.UserToken,where: t.user_id==^u.id)})))) end)`);
    expect(after.match(/OWNER_DIGEST:[A-F0-9]+/)?.[0]).toBe(before.match(/OWNER_DIGEST:[A-F0-9]+/)?.[0]);
    agentContext=await browser.newContext({baseURL});const agent=await agentContext.newPage();
    await passwordLogin(agent,agentEmail,agentPassword);await expect(agent).toHaveURL(/\/users\/onboarding$/);
    await expect(agent.getByLabel('Acepto los términos',{exact:true})).not.toBeChecked();
    const deniedWallet=await agent.goto('/saldo');expect(deniedWallet?.status()).toBe(403);
    await agent.goto('/users/onboarding');await agent.getByLabel('Acepto los términos',{exact:true}).check();
    await agent.getByRole('button',{name:'Aceptar términos',exact:true}).click();
    await expect(agent).toHaveURL(/\/admin\/mfa\/enroll$/);
    const material=await enroll(agent);
    expect(material.secret===owner.secret).toBe(false);
    const idOutput=operator('Application.ensure_all_started(:ssl); {:ok,_,_}=Ecto.Migrator.with_repo(Juegamuchachon.Repo,fn _ -> IO.puts("AGENT_ID:"<>Integer.to_string(Juegamuchachon.Accounts.get_user_by_email("staging-agent@juegamuchachon.invalid").id)) end)');
    const id=Number(idOutput.match(/AGENT_ID:(\d+)/)?.[1]);expect(Number.isSafeInteger(id)&&id>0).toBe(true);
    writeStagingAgentState(statePath,{schema:'jm-staging-agent-v1',environment:'staging',origin,email:agentEmail,username:'staging_agent',id,emailVerificationSource:'staging_agent',password:agentPassword,...material});
    expect(operator('Juegamuchachon.Release.provision_staging_agent()',JSON.stringify({email:agentEmail,password:agentPassword})).includes('"status":"unchanged"')).toBe(true);
    await agent.reload();await expect(agent.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();
    await page.reload();await expect(page.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();
    // The fixed HTTPS identity is deliberately mapped only in this local test's
    // browser factory; the reusable helper itself has no TLS/production bypass.
    const localBrowser={newContext:(options:object)=>browser.newContext({...options,baseURL})};
    await withStagingAgent({browser:localBrowser,statePath,operation:async({page:loggedIn}:any)=>{
      await expect(loggedIn.locator('#user-verification')).toHaveText('Acceso técnico de staging');
      await loggedIn.goto('/admin');await expect(loggedIn.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();
    }});
    expect(readStagingAgentState(statePath).lastStep>=material.lastStep).toBe(true);
  }finally{if(agentContext)await agentContext.close();cleanup();rmSync(directory,{recursive:true,force:true});}
});
