import {createHash} from "node:crypto";
import {emailPreference} from "./mail-preferences";
import {db} from "./db";
import {HttpError} from "./store";

// Serialize consumption with registration without consuming a link on validation failure.
// Authentication uses its own connection; the row remains readable by its invite hook.
export async function registerWithInvitation(token:string,email:unknown,register:()=>Promise<Response>,newsletter=false){
 if(typeof email!=="string"||!token||token.length>256)throw new HttpError(403,"Lenken er ugyldig eller utløpt. Be om en ny lenke.");
 const digest=createHash("sha256").update(token).digest("hex"),client=await db.connect();
 try{
  await client.query("BEGIN");
  const invite=await client.query("SELECT id,requested_at FROM invitation WHERE token_hash=$1 AND lower(email)=lower($2) AND expires_at>now() AND used_at IS NULL FOR UPDATE",[digest,email.trim()]);
  if(!invite.rowCount)throw new HttpError(403,"Lenken er ugyldig eller utløpt. Be om en ny lenke.");
  const response=await register();
  if(response.ok){
   const {user}=await response.clone().json();
   const account=await client.query('UPDATE "user" SET "emailVerified"=("emailVerified" OR $3) WHERE id=$1 AND lower(email)=lower($2) RETURNING id',[user.id,email.trim(),!!invite.rows[0].requested_at]);
   if(!account.rowCount)throw Error("Ugyldig konto");
   await emailPreference(user.id,client);
   await client.query("UPDATE email_subscription SET enabled=$2,opted_in_at=CASE WHEN $2 THEN now() END,terms_version='2026-12-13-v1',accepted_at=now() WHERE user_id=$1",[user.id,newsletter]);
   await client.query("UPDATE invitation SET used_at=now() WHERE lower(email)=lower($1) AND used_at IS NULL",[email.trim()]);
  }
  await client.query("COMMIT");
  return response;
 }catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
}
