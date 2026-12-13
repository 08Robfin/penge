import {test} from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {emailTemplate} from "../src/lib/email-templates";
import {saveMailImage,readMailImage,listMailImages,maxMailImageBytes} from "../src/lib/mail-images";
import {trustedMailImage} from "../src/lib/mail-image-url";
const base="https://penge.example",name="12345678-1234-4234-9234-123456789abc.jpg",url=base+"/api/mail-images/"+name;
test("newsletter images render between paragraphs only for uploaded same-origin images",()=>{
 const html=emailTemplate({subject:"Test",title:"Nytt",body:'First\n\n![Oversikt](('+url+'))\n\nLast'},base).html;
 const actual=emailTemplate({subject:"Test",title:"Nytt",body:"First\n\n![Oversikt]("+url+")\n\nLast"},base).html;
 assert(actual.includes('<img src="'+url+'"'));assert(actual.indexOf("First")<actual.indexOf("<img"));assert(actual.indexOf("<img")<actual.indexOf("Last"));assert(actual.includes('alt="Oversikt"'));
 for(const bad of ["https://tracker.example/pixel.jpg",base+"/api/mail-images/not-a-uuid.jpg",url+"?user=secret","data:image/png;base64,test","javascript:alert(1)",base+"/api/mail-images/../admin",base+"/api/mail-images/%2e%2e%2fsecret.jpg"])assert.equal(trustedMailImage(bad,base),null);
 assert.equal(trustedMailImage("/api/mail-images/"+name,base),url);assert(!html.includes('src="https://tracker'));
});
test("uploaded images are re-encoded, stripped of metadata and limited to supported raster files",async()=>{
 const directory=await mkdtemp(join(tmpdir(),"penge-mail-images-"));process.env.MAIL_IMAGE_DIR=directory;
 try{
  const input=await sharp({create:{width:1800,height:1000,channels:3,background:"#285f43"}}).withMetadata({exif:{IFD0:{Artist:"private-test-author"}}}).png().toBuffer();
  const saved=await saveMailImage(input),output=await readMailImage(saved.name),meta=await sharp(output).metadata();
  assert.equal(meta.format,"jpeg");assert.equal(meta.width,1600);assert(!meta.exif);assert(!meta.xmp);assert(!meta.icc);assert.equal((await listMailImages()).length,1);
  await assert.rejects(saveMailImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><text>not allowed</text></svg>')),(e:any)=>e.status===400);
  await assert.rejects(saveMailImage(Buffer.from("not an image")),(e:any)=>e.status===400);
  await assert.rejects(saveMailImage(Buffer.alloc(maxMailImageBytes+1)),(e:any)=>e.status===413);
  await assert.rejects(readMailImage("../../.env"),(e:any)=>e.status===404);
 }finally{delete process.env.MAIL_IMAGE_DIR;await rm(directory,{recursive:true,force:true});}
});
