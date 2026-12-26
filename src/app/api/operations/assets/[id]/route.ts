import { NextRequest,NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import { dirname,join } from 'node:path';
import { operationsActor,operationsError,operationsHeaders,operationsRPC } from '@/lib/server/operations';
import { demoAssetAccess } from '@/lib/server/operations-demo';
import { serviceClient } from '@/lib/server/live';
import { assert } from '@/lib/server/common';
import type { OperationsAsset } from '@/lib/operations-types';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(req:NextRequest,{params}:{params:Promise<{id:string}>}){
 try{const {id}=await params;assert(/^[a-f0-9-]{36}$/.test(id),'素材不存在',404);const actor=await operationsActor(req,false);const asset=actor.mode==='demo'?(actor.id?demoAssetAccess(actor.id,id):null):await operationsRPC('app_operations_read',actor.id,'assetAccess',{id}) as OperationsAsset|null;assert(asset,'素材不存在或尚未公开',404);
  let bytes:Uint8Array;if(actor.mode==='demo')bytes=await readFile(join(dirname(process.env.DEMO_DB_PATH||join(process.cwd(),'.data','demo.sqlite')),'operation-assets',actor.id!,`${id}.webp`));else{const {data,error}=await serviceClient().storage.from('planet-scene-assets').download(`${id}.webp`);assert(!error&&data,'素材暂不可用',503);bytes=new Uint8Array(await data.arrayBuffer());}
  return new NextResponse(bytes as BodyInit,{headers:{...operationsHeaders,'Content-Type':'image/webp','Content-Disposition':'inline','Content-Length':String(bytes.byteLength)}});
 }catch(error){const e=operationsError(error);return NextResponse.json({error:e.message},{status:e.status,headers:operationsHeaders});}
}
