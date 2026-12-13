import {assertTestEnvironment} from "./test-environment";assertTestEnvironment();
import {test} from "node:test";import assert from "node:assert/strict";import {randomUUID,randomBytes,createHash} from "node:crypto";import sharp from "sharp";import {db} from "../src/lib/db";
const base=process.env.BETTER_AUTH_URL!;type Client={id:string;email:string;cookie:string};const clients:Client[]=[];
async function fixture(admin=false){const email="image-test-"+randomUUID()+"@example.test",token=randomBytes(32).toString("hex");await db.query("INSERT INTO invitation(id,email,token_hash,expires_at) VALUES($1,$2,$3,now()+interval '1 hour')",[randomUUID(),email,createHash("sha256").update(token).digest("hex")]);const r=await fetch(base+"/api/auth/sign-up/email",{method:"POST",headers:{origin:base,"content-type":"application/json","x-penge-terms":"2026-12-13-v1","x-penge-invite":token},body:JSON.stringify({name:"Image tester",email,password:"synthetic-image-test-password-!42"})});assert.equal(r.status,200);const j=await r.json(),c={id:j.user.id,email,cookie:r.headers.getSetCookie().map(s=>s.split(";")[0]).join("; ")};clients.push(c);if(admin)await db.query("INSERT INTO app_admin(user_id) VALUES($1)",[c.id]);return c;}
async function upload(data:Uint8Array,c?:Client,origin=base,type="image/png"){return fetch(base+"/api/admin/mail-images",{method:"POST",headers:{origin,"content-type":type,...(c?{cookie:c.cookie}:{})},body:data as BodyInit});}
await db.query('DELETE FROM "rateLimit"');
await db.query("DELETE FROM request_limit");
await test("image upload, public delivery and newsletter preview are correctly scoped",async t=>{
 const admin=await fixture(true),user=await fixture(),png=await sharp({create:{width:640,height:360,channels:3,background:"#285f43"}}).png().toBuffer();let image:any;
 await t.test("only administrators can upload or browse images and cross-origin upload is rejected",async()=>{
  assert.equal((await fetch(base+"/api/admin/mail-images")).status,401);assert.equal((await upload(png)).status,401);assert.equal((await upload(png,user)).status,403);assert.equal((await fetch(base+"/api/admin/mail-images",{headers:{cookie:user.cookie}})).status,403);assert.equal((await upload(png,admin,"https://evil.example")).status,403);
 });
 await t.test("invalid image bytes and oversized files fail without creating an asset",async()=>{
  assert.equal((await upload(new TextEncoder().encode("not an image"),admin)).status,400);assert.equal((await upload(png,admin,base,"text/html")).status,415);assert.equal((await upload(new Uint8Array(5*1024*1024+1),admin)).status,413);
 });
 await t.test("valid upload returns a reusable image visible without a session",async()=>{
  const r=await upload(png,admin);assert.equal(r.status,201);image=(await r.json()).image;
  const publicImage=await fetch(image.url);assert.equal(publicImage.status,200);assert.equal(publicImage.headers.get("content-type"),"image/jpeg");assert(publicImage.headers.get("cache-control")?.includes("immutable"));const bytes=new Uint8Array(await publicImage.arrayBuffer());assert.equal(bytes[0],255);assert.equal(bytes[1],216);
  const listing=await fetch(base+"/api/admin/mail-images",{headers:{cookie:admin.cookie}});assert((await listing.json()).images.some((i:any)=>i.name===image.name));
  assert.equal((await fetch(base+"/api/mail-images/%2e%2e%2f.env")).status,404);
 });
 await t.test("preview renders a hosted image between paragraphs without sending mail",async()=>{
  const before=(await db.query("SELECT count(*) FROM email_outbox")).rows[0].count;
  const r=await fetch(base+"/api/admin/mail",{method:"POST",headers:{origin:base,cookie:admin.cookie,"content-type":"application/json"},body:JSON.stringify({action:"preview",subject:"Demo",title:"Nyhet",body:"First\n\n![Eksempel]("+image.url+")\n\nLast",template:"news"})});assert.equal(r.status,200);const {html}=await r.json();assert(html.includes('<img src="'+image.url+'"'));assert(html.indexOf("First")<html.indexOf("<img"));assert(html.indexOf("<img")<html.indexOf("Last"));assert.equal((await db.query("SELECT count(*) FROM email_outbox")).rows[0].count,before);
 });
}).finally(async()=>{for(const c of clients){await db.query('DELETE FROM "user" WHERE id=$1',[c.id]);await db.query("DELETE FROM invitation WHERE email=$1",[c.email]);}await db.end();});
