import {assertTestEnvironment} from "./test-environment";
assertTestEnvironment();
import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID,randomBytes,createHash} from "node:crypto";
import {db} from "../src/lib/db";
const base=process.env.BETTER_AUTH_URL!;
type Client={id:string;cookie:string;email:string};
const clients:Client[]=[];
async function req(data?:unknown,c?:Client,origin=base){const r=await fetch(base+"/api/jobs",{method:data?"POST":"GET",headers:{origin,...(data?{"content-type":"application/json"}:{}),...(c?{cookie:c.cookie}:{})},body:data?JSON.stringify(data):undefined});return {r,j:await r.json()};}
async function fixture(){const email="jobs-test-"+randomBytes(8).toString("hex")+"@example.test",token=randomBytes(32).toString("hex");
 await db.query("INSERT INTO invitation(id,email,token_hash,expires_at) VALUES($1,$2,$3,now()+interval '1 hour')",[randomUUID(),email,createHash("sha256").update(token).digest("hex")]);
 const r=await fetch(base+"/api/auth/sign-up/email",{method:"POST",headers:{origin:base,"content-type":"application/json","x-penge-terms":"2026-12-13-v1","x-penge-invite":token},body:JSON.stringify({name:"Job tester",email,password:"synthetic-jobs-password-only-!42"})});assert.equal(r.status,200);const j=await r.json();
 const c={id:j.user.id,email,cookie:r.headers.getSetCookie().map(s=>s.split(";")[0]).join("; ")};clients.push(c);return c;
}
const input={title:"Butikkmedarbeider",company:"Eksempelbutikk",status:"applied",appliedDate:"2026-10-30",deadline:"2026-11-10",workload:"20 %",employmentType:"permanent",url:"https://example.test/job",contact:"Testkontakt",notes:"Syntetiske notater"};
await db.query('DELETE FROM "rateLimit"');
await db.query("DELETE FROM request_limit");
await test("private jobs HTTP lifecycle and account isolation",async t=>{
 const a=await fixture(),b=await fixture();let job:any;
 await t.test("anonymous and cross-origin requests cannot access or mutate jobs",async()=>{assert.equal((await req()).r.status,401);assert.equal((await req({action:"create",input},a,"https://evil.example")).r.status,403);});
 await t.test("new accounts have independent empty lists",async()=>{assert.deepEqual((await req(undefined,a)).j.jobs,[]);assert.deepEqual((await req(undefined,b)).j.jobs,[]);});
 await t.test("create persists all fields under the signed-in owner",async()=>{const created=await req({action:"create",input},a);assert.equal(created.r.status,201);job=created.j.job;assert.equal(job.revision,0);assert.equal(job.company,input.company);assert.equal((await req(undefined,a)).j.jobs[0].id,job.id);assert.equal((await req(undefined,b)).j.jobs.length,0);});
 await t.test("a second account cannot change, read, or delete another account's application",async()=>{
  for(const mutation of [{action:"update",input:{...input,title:"Attack"}},{action:"status",status:"hired"},{action:"delete",confirmation:"SLETT"}])assert.equal((await req({...mutation,id:job.id,revision:0},b)).r.status,404);
  assert.equal((await req(undefined,b)).j.jobs.length,0);assert.equal((await req(undefined,a)).j.jobs[0].title,input.title);
 });
 await t.test("strict input rejects owner spoofing, unsafe links and impossible dates",async()=>{
  for(const bad of [{...input,userId:b.id},{...input,url:"javascript:alert(1)"},{...input,deadline:"2026-02-30"}])assert.equal((await req({action:"create",input:bad},a)).r.status,400);
 });
 await t.test("quick status updates preserve notes and reject stale overwrites",async()=>{
  const changed=await req({action:"status",id:job.id,revision:0,status:"interview"},a);assert.equal(changed.r.status,200);job=changed.j.job;assert.equal(job.status,"interview");assert.equal(job.notes,input.notes);assert.equal(job.revision,1);
  assert.equal((await req({action:"update",id:job.id,revision:0,input},a)).r.status,409);
 });
 await t.test("planned jobs have no application date and submitting fills today's date",async()=>{
  const {appliedDate,...planned}=input;let result=await req({action:"create",input:{...planned,status:"planned"}},a);assert.equal(result.r.status,201);let item=result.j.job;assert.equal(item.appliedDate,"");
  result=await req({action:"status",id:item.id,revision:item.revision,status:"applied"},a);assert.equal(result.r.status,200);item=result.j.job;assert.equal(item.appliedDate,new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Oslo"}));
  result=await req({action:"status",id:item.id,revision:item.revision,status:"planned"},a);assert.equal(result.r.status,200);item=result.j.job;assert.equal(item.appliedDate,"");
  result=await req({action:"update",id:item.id,revision:item.revision,input:{...input,status:"planned",appliedDate:"2026-10-01"}},a);assert.equal(result.r.status,200);item=result.j.job;assert.equal(item.appliedDate,"");
  assert.equal((await req({action:"delete",id:item.id,revision:item.revision,confirmation:"SLETT"},a)).r.status,200);
 });
 await t.test("full editing, reload and deliberate deletion work without changing budgets",async()=>{
  const changed=await req({action:"update",id:job.id,revision:1,input:{...input,title:"Oppdatert stilling",notes:"<script>plain user text</script>"}},a);assert.equal(changed.r.status,200);job=changed.j.job;
  assert.equal((await req(undefined,a)).j.jobs[0].title,"Oppdatert stilling");
  assert.equal((await req({action:"delete",id:job.id,revision:2},a)).r.status,400);
  assert.equal((await req({action:"delete",id:job.id,revision:2,confirmation:"SLETT"},a)).r.status,200);
  assert.equal((await req(undefined,a)).j.jobs.length,0);
  const budget=await fetch(base+"/api/budget",{headers:{cookie:a.cookie}});assert.equal(budget.status,200);assert.equal((await budget.json()).data.records.length,0);
 });
 await t.test("disabled accounts cannot access the jobs API",async()=>{await db.query("INSERT INTO disabled_account(user_id) VALUES($1)",[b.id]);assert.equal((await req(undefined,b)).r.status,403);});
 await t.test("deleting an account also removes its applications",async()=>{
  assert.equal((await req({action:"create",input},a)).r.status,201);await db.query('DELETE FROM "user" WHERE id=$1',[a.id]);assert.equal((await db.query("SELECT 1 FROM job_application WHERE user_id=$1",[a.id])).rowCount,0);
 });
}).finally(async()=>{for(const c of clients){await db.query('DELETE FROM "user" WHERE id=$1',[c.id]);await db.query("DELETE FROM invitation WHERE email=$1",[c.email]);}await db.end();});
