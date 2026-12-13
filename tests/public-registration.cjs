const assert=require('node:assert/strict'),{randomUUID,randomBytes,createHash}=require('node:crypto'),{Pool}=require('pg')
const db=new Pool({connectionString:process.env.TEST_OWNER_URL})
const base=process.env.BETTER_AUTH_URL
assert(["http://127.0.0.1:3000","http://localhost:3000"].includes(base))
async function signup(email){
 const token=randomBytes(32).toString("hex")
 await db.query("INSERT INTO invitation(id,email,token_hash,expires_at) VALUES($1,$2,$3,now()+interval '1 hour')",[randomUUID(),email,createHash('sha256').update(token).digest('hex')])
 const r=await fetch(base+'/api/auth/sign-up/email',{method:'POST',headers:{origin:base,'content-type':'application/json','x-penge-terms':'2026-12-13-v1','x-penge-invite':token},body:JSON.stringify({email,name:'Testbruker',password:randomBytes(20).toString('hex')})})
 assert.equal(r.status,200,'sign up')
 return r.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')
}
async function api(method,cookie,status,data,q=''){
 const r=await fetch(base+'/api/feedback'+q,{method,headers:{cookie,origin:base,'content-type':'application/json'},body:data&&JSON.stringify(data)})
 assert.equal(r.status,status,method+' expected '+status+' got '+r.status)
 return r.json()
}
;(async()=>{
 assert.equal(new URL(process.env.TEST_OWNER_URL).pathname,'/penge_test')
 await db.query('DELETE FROM "rateLimit"')
 await db.query("DELETE FROM request_limit")
 const post=(path,data,headers={})=>fetch(base+'/api/'+path,{method:'POST',headers:{origin:base,'content-type':'application/json',...headers},body:JSON.stringify(data)})
 const email='reg@example.invalid',user={email,name:'Test',password:randomBytes(20).toString('hex')}
 const reg=await post('registration',{email})
 assert.equal(reg.status,202,'registration '+reg.status)
 const {openMail}=await import('../src/lib/mail-queue.ts')
 async function tokenFor(e){
 const row=(await db.query('select payload from email_outbox o join invitation i on i.id=o.invitation_id where i.email=$1',[e])).rows[0]
 const m=openMail(row.payload)
 assert.equal(m.to,e);assert.ok(m.text.includes('#invite='))
 return m.html.match(/#invite=([0-9a-f]{64})/)[1]
 }
 const token=await tokenFor(email)
 const path='auth/sign-up/email',h={'x-penge-invite':token,'x-penge-terms':'2026-12-13-v1'}
 assert.equal((await post(path,user,{'x-penge-invite':token})).status,400)
 assert.equal((await post(path,{...user,email:'other@example.invalid'},h)).status,403)
 assert.equal((await db.query('select id from "user" where email=$1',[email])).rowCount,0)
 const r=await post(path,user,h)
 assert.equal(r.status,200,'signup '+r.status)
 const cookie=r.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')
 assert.equal((await post(path,user,h)).status,403)
 const prefs=async e=>(await db.query('select "emailVerified" as verified,enabled,terms_version from "user" u join email_subscription s on s.user_id=u.id where email=$1',[e])).rows[0]
 assert.deepEqual(await prefs(email),{verified:true,enabled:false,terms_version:'2026-12-13-v1'})
 for(const enabled of [true,false]){assert.equal((await post('email-preferences',{enabled},{cookie})).status,200); assert.equal((await prefs(email)).enabled,enabled)}
 console.log('PASS confirmation, terms, address binding, reuse, verification, opt-in and withdrawal')
 const friend={email:'friend@example.invalid',requested:true}
 assert.equal((await post('referral',friend)).status,401)
 assert.equal((await post('referral',{...friend,requested:false},{cookie})).status,400)
 const result=await post('referral',friend,{cookie});assert.equal(result.status,202);assert.deepEqual(await result.json(),{ok:true})
 const f=await tokenFor(friend.email)
 await db.query('DELETE FROM "rateLimit"')
 assert.equal((await post(path,{...user,email:friend.email},{...h,'x-penge-invite':f,'x-penge-newsletter':'yes'})).status,200)
 assert.equal((await prefs(friend.email)).enabled,true)
 await db.query('DELETE FROM "rateLimit"')
 console.log('PASS referral, no preview/token in response, optional newsletter')
 const u=await signup('u@example.invalid'),a=await signup('a@example.invalid')
 await db.query('INSERT INTO app_admin(user_id) SELECT id FROM "user" WHERE email=$1',['a@example.invalid'])
 await api('GET','',401);await api('GET',u,403)
 await api('POST',u,400,{kind:'idea',message:' '})
 for(const kind of ['idea','bug'])await api('POST',u,201,{kind,message:'Test av skjema'})
 const list=await api('GET',a,200);assert.equal(list.unread,2);assert.equal(list.items.length,2)
 const x={id:list.items[0].id,status:'done'}
 await api('PATCH',u,403,x);await api('PATCH',a,200,x)
 const end=await api('GET',a,200,undefined,'?status=done&kind=bug')
 assert.equal(end.unread,1);assert.equal(end.items.length,1)
 console.log('PASS onboarding invite, validation, submission, access control, admin list, filters, status, count')
})().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(()=>db.end())
