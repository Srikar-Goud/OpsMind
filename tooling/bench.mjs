import {readFileSync,readdirSync} from 'node:fs';
import {execSync} from 'node:child_process';
const pids=readdirSync('/proc').filter(v=>/^\d+$/.test(v)).filter(v=>{try{return readFileSync('/proc/'+v+'/comm','utf8').trim()==='workerd'}catch{return false}})
if(!pids.length) throw Error('Start local wrangler dev with tooling/probe.jsonc first.');
const hz=Number(execSync('getconf CLK_TCK'));
function cpu(pid){const f=readFileSync('/proc/'+pid+'/stat','utf8').split(' ');return 1000*(Number(f[13])+Number(f[14]))/hz}
for(const path of ['healthz','derive','derive','derive']){
 const t=performance.now(),start=pids.map(cpu);
 const r=await fetch('http://127.0.0.1:8795/'+path);
 const result=await r.text();
 console.log(path,r.status,'wall ms',Math.round(performance.now()-t),'process CPU ms',pids.map((p,i)=>cpu(p)-start[i]),result.slice(0,160))
}
