import { NextRequest,NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { mkdir,writeFile,unlink } from 'node:fs/promises';
import { join,dirname } from 'node:path';
import { AppError, assert } from '@/lib/server/common';
import { declaredLength } from '@/lib/server/request-input';
import { operationsActor,operationsBody,operationsError,operationsHeaders,checkOperationsOrigin,operationsRPC } from '@/lib/server/operations';
import { sanitizeOperationImage } from '@/lib/server/operations-images';
import { registerDemoAsset } from '@/lib/server/operations-demo';
import { serviceClient,liveRate } from '@/lib/server/live';
import { demoRate } from '@/lib/server/demo';
import { OPERATIONS_UPLOAD_LIMIT,type OperationsAsset } from '@/lib/operations-types';
export const runtime='nodejs';export const dynamic='force-dynamic';

const MAX_BODY = OPERATIONS_UPLOAD_LIMIT + 16_384;
let pending = 0;

async function readImage(req: NextRequest, boundary: string) {
  // Bound both the multipart parser and Sharp, not just the decoded image.
  assert(pending < 2, '图片处理繁忙，请稍后重试', 429);
  pending++;
  try {
    const bytes = await operationsBody(req, MAX_BODY);
    // The three supported fields need two separators and a closing boundary.
    // Bound the number of parts before the native parser constructs File objects.
    const marker = Buffer.from('\r\n--' + boundary);
    let separators = 0;
    for (let i = bytes.indexOf(marker); i !== -1; i = bytes.indexOf(marker, i + marker.length)) {
      assert(++separators <= 3, '请求格式不正确');
    }
    const form = await new Response(bytes, {
      headers: { 'content-type': req.headers.get('content-type')! },
    }).formData().catch(() => { throw new AppError('请求格式不正确'); });
    const fields = ['file', 'label', 'source'];
    assert(Array.from(form.keys()).length === fields.length &&
      fields.every(name => form.getAll(name).length === 1), '请求格式不正确');
    const file = form.get('file');
    assert(file instanceof File, '请选择图片');
    assert(file.size > 0 && file.size <= OPERATIONS_UPLOAD_LIMIT, '图片不能超过 5 MiB', 413);
    return await sanitizeOperationImage(new Uint8Array(await file.arrayBuffer()), file.type, form.get('label'), form.get('source'));
  } finally {
    pending--;
  }
}

export async function POST(req:NextRequest){
 try{
  checkOperationsOrigin(req);
  declaredLength(req, MAX_BODY);
  const multipart = /^multipart\/form-data\s*;\s*boundary=("?)([\w'()+.,\/:=?-]{1,70})\1$/i.exec(req.headers.get('content-type') ?? '');
  assert(multipart, '请求格式不正确', 415);
  const actor=await operationsActor(req);
  if(actor.mode==='demo')demoRate(`operations-upload:${actor.id}`,20);else await liveRate(`operations-upload:${actor.id}`,20);
  const image = await readImage(req, multipart[2]);
  const id = randomUUID();
  const asset:OperationsAsset={id,label:image.label,source:image.source,src:`/api/operations/assets/${id}`,mime:'image/webp',width:image.width,height:image.height,bytes:image.bytes,builtin:false,active:true,references:[],createdAt:new Date().toISOString(),revision:1};
  if(actor.mode==='demo'){
   const file=join(dirname(process.env.DEMO_DB_PATH||join(process.cwd(),'.data','demo.sqlite')),'operation-assets',actor.id!,`${id}.webp`);await mkdir(dirname(file),{recursive:true});await writeFile(file,image.data,{flag:'wx'});try{registerDemoAsset(actor.id!,asset);}catch(error){await unlink(file).catch(()=>{});throw error;}
  }else{
   const storage=serviceClient().storage.from('planet-scene-assets');const {error}=await storage.upload(`${id}.webp`,image.data,{contentType:'image/webp',upsert:false});assert(!error,'素材存储暂不可用，请检查私有存储桶配置',503);try{await operationsRPC('app_operations_mutate',actor.id,'assetRegister',asset as unknown as Record<string,unknown>);}catch(error){await storage.remove([`${id}.webp`]);throw error;}
  }
  return NextResponse.json(asset,{status:201,headers:operationsHeaders});
 }catch(error){const e=operationsError(error);return NextResponse.json({error:e.message},{status:e.status,headers:operationsHeaders});}
}
