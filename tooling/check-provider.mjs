import {investigate} from '../backend/ai.js';
if(!process.env.GROQ_API_KEY)throw Error('Set GROQ_API_KEY privately for this opt-in provider test');
process.env.AI_PROVIDER='groq';
const result=await investigate({service:'sample-api',description:'Synthetic payment timeout test'},[{evidenceId:'ev-1',incidentId:'INC-SAMPLE',score:5,service:'sample-api',excerpt:'Simulated timeout'}],null,true);
console.log('Synthetic investigation',result.aiMode,result.investigation.suggestions.length);
if(result.aiMode!=='groq')process.exitCode=1;
