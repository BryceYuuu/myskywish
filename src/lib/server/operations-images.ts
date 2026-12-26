import sharp, { type Metadata } from 'sharp';
import { AppError, assert, textInput } from './common';
import { OPERATIONS_UPLOAD_LIMIT } from '../operations-types';
let decoding=0;
/** Decode and re-encode rather than trusting extension/MIME or retaining embedded metadata. */
export async function sanitizeOperationImage(input:Uint8Array,mime:string,label:unknown,source:unknown){
 assert(['image/png','image/jpeg','image/webp'].includes(mime),'仅支持 PNG、JPEG、WebP 图片');assert(input.byteLength>0&&input.byteLength<=OPERATIONS_UPLOAD_LIMIT,'图片不能超过 5 MiB',413);
 const bytes=Buffer.from(input);const detected=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'image/png':bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'image/jpeg':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'image/webp':null;
 assert(detected,'图片无法解码或类型不正确');assert(detected===mime,'文件内容与声明图片类型不一致');
 const cleanLabel=textInput(label,1,80,'素材名称'),cleanSource=textInput(source,1,500,'来源与许可说明');
 assert(decoding<2,'图片处理繁忙，请稍后重试',429);decoding++;try{
 let metadata:Metadata;try{metadata=await sharp(input,{limitInputPixels:16_777_216,animated:true}).metadata();}catch{throw new AppError('图片无法解码或尺寸过大');}
 assert(['png','jpeg','webp'].includes(metadata.format??'')&&`image/${metadata.format}`===mime,'文件内容与声明图片类型不一致');assert((metadata.pages??1)===1,'暂不支持动画图片');assert(metadata.width&&metadata.height&&metadata.width>=256&&metadata.height>=256&&metadata.width<=4096&&metadata.height<=4096,'图片宽高须为 256–4096 像素');
 const {data,info}=await sharp(input,{limitInputPixels:16_777_216}).rotate().webp({quality:88}).toBuffer({resolveWithObject:true});assert(data.byteLength<=OPERATIONS_UPLOAD_LIMIT,'转换后的图片超过 5 MiB',413);
 return {data,label:cleanLabel,source:cleanSource,width:info.width,height:info.height,bytes:data.byteLength};
 }finally{decoding--;}
}
