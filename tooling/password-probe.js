// Local-only runtime compatibility check. Never part of a deployed worker.
import express from "express";
import { httpServerHandler } from "cloudflare:node";
import {scrypt, timingSafeEqual} from 'node:crypto';
const app=express();
app.get('/healthz',(_,res)=>res.json({ok:true}));
app.get('/derive',(_,res)=>{
 try {
 scrypt('synthetic password','synthetic salt',64,{N:32768,r:8,p:3,maxmem:67108864},(error,key)=>{
   if(error)return res.status(501).json({error:error.message});
   res.json({ok:key.length===64&&timingSafeEqual(key,key)});
 })
 } catch(error){res.status(501).json({error:error.message})}
});
app.listen(3000);
export default httpServerHandler({port:3000});
