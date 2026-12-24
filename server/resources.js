import {Router} from 'express';
import {z} from 'zod';
import {q,uid,check} from './db.js';
import {repository} from './repository.js';
import {analyze} from './investigation.js';
import {limit,hash} from './auth.js';
const text=z.string().trim().min(1).max(160),opt=z.string().trim().max(300).default('');
const id=z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{0,47}$/);
export const fields=z.object({description:z.string().trim().min(3).max(1500),service:text,severity:z.enum(['P1','P2','P3','P4']),logs:z.string().max(4000).default(''),tags:opt,owner:opt,deployment:opt});
const create=fields.extend({id});
const transitions={open:['acknowledged'],acknowledged:['investigating'],investigating:['mitigated'],mitigated:['monitoring','investigating'],monitoring:['resolved','investigating'],resolved:['open']};
export const resources=Router();
resources.use((req,res,next)=>{req.repo??=repository(req.space.id);next()});
resources.get('/state',async(req,res)=>{
 const state=await req.repo.state();
 if(!req.admin)state.delivery=[];
 res.json({...state,provider:!req.demo&&!!(process.env.AI_PROVIDER==='groq'?process.env.GROQ_API_KEY:process.env.OPENROUTER_API_KEY)});
});
async function insert(repo,actor,input,key){
 const item=create.parse(input);
 return repo.write(async store=>{
 if(key)await store.add('delivery',{incidentId:item.id},key);
 await store.add('incident',{...item,status:'open',revision:1},item.id);
 await store.add('event',{incidentId:item.id,actor,action:'Created incident',status:'open'});
 return {id:item.id};
 });
}
resources.post('/incident',async(req,res)=>res.json(await insert(req.repo,req.user.id,req.body)));
resources.post('/change',async(req,res)=>{
 const input=req.body,key=id.parse(input.id);
 await req.repo.write(async store=>{
 const old=await store.get('incident',key);
 check(old,404);check(old.revision===input.revision,409,'Record changed. Reload before editing.');
 const row={...old,revision:old.revision+1};
 if(input.status){
 check(transitions[old.status]?.includes(input.status),409,'Invalid transition.');
 row.status=input.status;
 if(row.status==='acknowledged')row.acknowledgedAt??=Date.now();
 if(row.status==='resolved')Object.assign(row,z.object({rootCause:text,resolution:text,outcome:text,lesson:text,failedAttempts:opt,investigation:opt}).parse(input),{resolvedAt:Date.now()});
 if(row.status==='open')row.resolvedAt=null;
 }else Object.assign(row,fields.parse(input));
 await store.update('incident',key,row);
 await store.add('event',{actor:req.user.id,incidentId:key,action:input.status?'Moved to '+row.status:'Edited incident',status:row.status,previous:old,resolution:row.status==='resolved'?row.resolution:null});
 });res.json({ok:true});
});
resources.post('/investigate',limit(8),async(req,res)=>{
 const key=id.parse(req.body.id),state=await req.repo.state(),incident=state.incident.find(i=>i.id===key);
 check(incident,404);
 const run=await analyze(incident,state.incident,req.space,req.demo);
 await req.repo.write(async store=>{
 check((await store.get('incident',key))?.revision===incident.revision,409);
 await store.add('run',run,run.id);
 await store.add('event',{actor:req.user.id,incidentId:key,action:'Investigated · '+run.records.length+' sources retrieved',runId:run.id,status:incident.status});
 });res.json({id:run.id});
});
resources.post('/decision',async(req,res)=>{
 const data=z.object({runId:text,suggestion:text,decision:z.enum(['Verified','Rejected'])}).parse(req.body);
 await req.repo.write(async store=>{
 const run=await store.get('run',data.runId);
 check(run?.suggestions.some(s=>s.id===data.suggestion),404);
 await store.add('decision',{...data,actor:req.user.id,incidentId:run.incidentId});
 await store.add('event',{actor:req.user.id,incidentId:run.incidentId,action:data.decision+' '+data.suggestion,runId:data.runId});
 });res.json({ok:true});
});
export async function hook(req,res){
 const auth=req.headers.authorization;
 check(auth?.startsWith('Bearer '),401);
 const [hook]=await q('select wid from hooks where digest=$1',hash(auth.slice(7)));
 check(hook,401);
 const key=text.parse(req.headers['idempotency-key']);
 res.json(await insert(repository(hook.wid),'Webhook',{...req.body,owner:''},hash(key)));
}
