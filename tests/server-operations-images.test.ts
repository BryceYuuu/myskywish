import{test}from'node:test';import assert from'node:assert/strict';import sharp from'sharp';import{sanitizeOperationImage}from'../src/lib/server/operations-images';
test('actual PNG/JPEG/WebP decode into stripped single-frame WebP with true dimensions',async()=>{
 for(const format of ['png','jpeg','webp']as const){const input=await sharp({create:{width:320,height:280,channels:3,background:'#476fc3'}})[format]().withMetadata({exif:{IFD0:{Artist:'private-test-metadata'}}}).toBuffer();const result=await sanitizeOperationImage(input,`image/${format}`,'测试天空','自制测试素材');const meta=await sharp(result.data).metadata();assert.equal(meta.format,'webp');assert.equal(meta.width,320);assert.equal(meta.height,280);assert.equal(meta.exif,undefined);assert.equal(result.bytes,result.data.length);}
});
test('unsafe and false image declarations, oversize input, tiny/huge images and blank source fail',async()=>{
 await assert.rejects(sanitizeOperationImage(Buffer.from('<svg/>'),'image/svg+xml','x','test'),/仅支持/);
 await assert.rejects(sanitizeOperationImage(Buffer.from('<svg width="400" height="400"></svg>'),'image/png','x','test'),/解码/);
 await assert.rejects(sanitizeOperationImage(Buffer.from('not-an-image'),'image/png','x','test'),/解码/);
 await assert.rejects(sanitizeOperationImage(new Uint8Array(5*1024*1024+1),'image/png','x','test'),/5 MiB/);
 const png=await sharp({create:{width:300,height:300,channels:3,background:'red'}}).png().toBuffer();await assert.rejects(sanitizeOperationImage(png,'image/jpeg','x','test'),/不一致/);await assert.rejects(sanitizeOperationImage(png,'image/png','x',''),/来源/);
 const small=await sharp({create:{width:100,height:100,channels:3,background:'red'}}).png().toBuffer();await assert.rejects(sanitizeOperationImage(small,'image/png','x','test'),/256/);
 const large=await sharp({create:{width:5000,height:300,channels:3,background:'red'}}).png().toBuffer();await assert.rejects(sanitizeOperationImage(large,'image/png','x','test'),/4096/);
});
