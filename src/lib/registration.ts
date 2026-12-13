import {invitationForUrl} from "./invitation-template";
import {randomBytes,randomUUID,createHash} from "node:crypto";
import {z} from "zod";
import {db} from "./db";
import {assertOrigin,body,identity,errorResponse,limit} from "./http";
import {HttpError} from "./store";
import {enqueueMail} from "./mail-queue";
import {mailConfigured} from "./mail-transport";
import {emailTemplate} from "./email-templates";

export async function registration(req:Request,referral:boolean){
 try{
  assertOrigin(req);
  if(process.env.PUBLIC_REGISTRATION!=="true")throw new HttpError(403,"Åpen registrering er slått av.");
  const sender=referral?(await identity()).user:null;
  const address=z.string().trim().toLowerCase().max(254).email();
  const data=await body(req,1024);
  const {email}=sender?z.object({email:address,requested:z.literal(true)}).strict().parse(data):z.object({email:address}).strict().parse(data);
  if(!mailConfigured())throw new HttpError(503,"E-post er midlertidig utilgjengelig.");
  await limit("signup:requests",30);
  await limit("signup:"+createHash("sha256").update(email).digest("hex"),2);
  const c=await db.connect();
  try{
   await c.query("BEGIN");
   await c.query("SELECT pg_advisory_xact_lock(743912)");
   await c.query("DELETE FROM invitation WHERE requested_at IS NOT NULL AND expires_at<now()-interval '1 day'");
   const counts=(await c.query(`SELECT count(*) AS total,
    count(*) FILTER(WHERE referred_by=$1) AS sent,
    count(*) FILTER(WHERE email=$2 AND referred_by IS NOT NULL) AS referrals,
    count(*) FILTER(WHERE email=$2 AND referred_by IS NULL AND requested_at>now()-interval '1 hour') AS links
    FROM invitation WHERE requested_at>now()-interval '24 hours'`,[sender?.id??null,email])).rows[0];
   if(+counts.total>=60||sender&&+counts.sent>=3)throw new HttpError(429,"Dagens grense er nådd. Prøv igjen senere.");
   if((sender?+counts.referrals===0:+counts.links<3)&&!(await c.query('SELECT 1 FROM "user" WHERE lower(email)=$1',[email])).rowCount){
    const token=randomBytes(32).toString("hex"),id=randomUUID();
    const until=new Date(Date.now()+(sender?7*86400000:1800000));
    await c.query("INSERT INTO invitation(id,email,token_hash,expires_at,requested_at,referred_by) VALUES($1,$2,$3,$4,now(),$5)",[id,email,createHash("sha256").update(token).digest("hex"),until,sender?.id??null]);
    const buttonUrl=new URL(process.env.BETTER_AUTH_URL!).origin+"/#invite="+token+"&email="+encodeURIComponent(email);
    const content=sender
     ? {...await invitationForUrl(buttonUrl,c),invitedBy:sender.email}
     : {subject:"Bekreft e-postadressen din i Penge",buttonUrl,buttonLabel:"Fullfør registreringen",title:"Opprett konto i Penge",
        body:"Bruk lenken innen 30 minutter for å bekrefte e-postadressen din og velge passord.\n\nLenken er personlig og kan brukes én gang. Hvis du ikke ba om dette, kan du se bort fra e-posten. Ingen konto er opprettet.\n\n[Les om personvern]("+new URL(buttonUrl).origin+"/privacy)."};
    await enqueueMail({to:email,subject:content.subject,...emailTemplate(content)},{kind:"invite",invitationId:id,expiresAt:until},c);
   }
   await c.query("COMMIT");
   return Response.json({ok:true},{status:202});
  }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
 }catch(e){return errorResponse(e);}
}
