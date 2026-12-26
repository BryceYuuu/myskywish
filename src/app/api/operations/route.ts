import { NextRequest,NextResponse } from 'next/server';
import { operationsError,operationsHeaders,operationsRequest } from '@/lib/server/operations';
export const runtime='nodejs';export const dynamic='force-dynamic';
async function handle(req:NextRequest){try{return NextResponse.json(await operationsRequest(req),{headers:operationsHeaders});}catch(error){const e=error instanceof SyntaxError?{status:400,message:'请求格式不正确'}:operationsError(error);return NextResponse.json({error:e.message},{status:e.status,headers:operationsHeaders});}}
export const GET=handle;export const POST=handle;
