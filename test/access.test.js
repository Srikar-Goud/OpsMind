import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
const base='http://127.0.0.1:18912/api';
export async function request(route,body,cookie='',code=200,extra={}){
 const response=await fetch(base+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Ops':'1',cookie,...extra},body:body?JSON.stringify(body):undefined});
 const out=await response.json();
 assert.equal(response.status,code,route+' '+JSON.stringify(out).slice(0,120));
 return {...out,cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
test('sessions, membership, one-time invitations, persistence',async t=>{
 const dir=await mkdtemp(path.resolve('test-results-'));
 let child;
 async function start(){
 child=spawn(process.execPath,['server/index.js'],{env:{PORT:'18912',PGDATA_LOCAL:dir,DOTENV_CONFIG_PATH:'/dev/null'},stdio:['ignore','pipe','inherit']});
 await once(child.stdout,'data',{signal:AbortSignal.timeout(20000)});
 }
 t.after(async()=>{child.kill();await once(child,'exit');await rm(dir,{force:true,recursive:true})});
 await start();
 const creds={email:'alpha@example.org',name:'Alpha',password:'test credential only',workspace:'Alpha'};
 await request('/me',null,'',401);
 await request('/register',creds,'',403,{Origin:'https://wrong.example'});
 const a=(await request('/register',creds)).cookie;
 const b=(await request('/register',{...creds,email:'beta@example.org'})).cookie;
 const wid=(await request('/me',null,a)).spaces[0].id;
 const w='/w/'+wid;
 await request(w+'/invite',{role:'admin'},b,403);
 const {token}=await request(w+'/invite',{role:'viewer'},a);
 await request('/join',{token},b);
 await request('/join',{token},b,400);
 await request(w+'/settings',{name:'Changed',ai:false,memory:false},b,403);
 child.kill();await once(child,'exit');await start();
 assert.equal((await request('/me',null,b)).spaces.length,2);
 await request('/logout',{},a);await request('/me',null,a,401);
 await request('/login',{...creds,password:'wrong password'},'',400);
 await request('/login',creds);
});
