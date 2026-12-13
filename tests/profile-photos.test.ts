import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import sharp from "sharp";
import {saveProfilePhoto,readProfilePhoto,profilePhotoMeta,removeProfilePhoto,maxProfilePhotoBytes} from "../src/lib/profile-photos";
test("private profile photos: decode, normalize, isolate, replace and remove",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"penge-profile-test-"));process.env.PROFILE_PHOTO_DIR=dir;
 try{
 assert.equal((await profilePhotoMeta("alice")).imageUrl,null);
 const input=await sharp({create:{width:700,height:400,channels:3,background:"#285f43"}}).png().toBuffer();
 const saved=await saveProfilePhoto("alice",input);assert.match(saved.imageUrl!,/^\/api\/profile-photo\?v=/);
 const output=await readProfilePhoto("alice"),meta=await sharp(output).metadata();assert.equal(meta.format,"jpeg");assert.equal(meta.width,512);assert.equal(meta.height,512);assert.equal(meta.exif,undefined);
 await assert.rejects(()=>readProfilePhoto("bob"));assert.equal((await profilePhotoMeta("bob")).imageUrl,null);
 await assert.rejects(()=>saveProfilePhoto("bob",Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')));
 await assert.rejects(()=>saveProfilePhoto("bob",Buffer.alloc(maxProfilePhotoBytes+1)));
 await assert.rejects(()=>saveProfilePhoto("bob",Buffer.from([255,216,255,0,0,0])));
 await saveProfilePhoto("alice",input);assert.equal((await readdir(dir)).length,1);await removeProfilePhoto("bob");await removeProfilePhoto("alice");assert.equal((await readdir(dir)).length,0);
 }finally{delete process.env.PROFILE_PHOTO_DIR;await rm(dir,{recursive:true,force:true});}
});
