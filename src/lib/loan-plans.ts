import {z} from "zod";
import {randomUUID} from "node:crypto";
import {db} from "./db";
import {date,money,recordSchema,occurrenceSchema,type BudgetRecord,type Occurrence} from "./schema";
import {amountAt,datesFor} from "./engine";
import {loanToday,loanPlanDate,loanPlanParts} from "./loan-plan-values";
import {HttpError,saveOccurrence} from "./store";
export const loanPlanInput=z.object({recordId:z.uuid(),view:z.enum(["split","combined"]),rows:z.array(z.object({date,amount:money}).strict()).max(120)}).strict();
export async function saveLoanPlan(userId:string,input:unknown,override?:BudgetRecord){
 const plan=loanPlanInput.parse(input),client=await db.connect(),today=loanToday();
 try{await client.query("BEGIN");await client.query("SELECT pg_advisory_xact_lock(hashtext($1))",[userId]);
 const found=await client.query("SELECT body FROM budget_record WHERE user_id=$1 AND id=$2 FOR UPDATE",[userId,plan.recordId]);if(!found.rowCount)throw new HttpError(404,"Fant ikke lånet.");
 const previous=recordSchema.parse(found.rows[0].body),loan=recordSchema.parse({...previous,...override,id:plan.recordId,loanPlan:plan.rows,loanPaymentView:plan.view});
 if(previous.kind!=="loan"||previous.loanParentId||loan.kind!=="loan"||loan.frequency!=="monthly")throw new HttpError(400,"Manuell månedsplan brukes på et månedlig lån.");
 const children=await client.query("SELECT id,body FROM budget_record WHERE user_id=$1 AND body->>'loanParentId'=$2 FOR UPDATE",[userId,loan.id]);
 const history=await client.query("SELECT record_id,date,body FROM occurrence WHERE user_id=$1 AND (record_id=$2 OR record_id=ANY($3::uuid[])) FOR UPDATE",[userId,loan.id,children.rows.map(c=>c.id)]);
 const oldOccurrence=(id:string,d:string)=>history.rows.find(h=>h.record_id===id&&String(h.body.date)===d)?.body as Occurrence|undefined;
 if(history.rows.filter(h=>h.record_id===loan.id).some(h=>!datesFor(loan,h.body.date.slice(0,7)).includes(h.body.date)))throw new HttpError(409,"Endringen flytter en registrert betaling. Behold datoene.");
 for(const row of plan.rows){const parts=loanPlanParts(loan,row.date,row.amount,today);if(loanPlanDate(loan,row.date.slice(0,7))!==row.date||row.date<loan.start&&!parts.historical)throw new HttpError(400,"Velg lånets forfallsdato i hver måned.");if(!parts.historical&&row.amount<parts.minimum)throw new HttpError(400,"Fremtidige månedsbeløp må dekke minstetrekket.");}
 async function writePast(id:string,d:string,amount:number,fallback?:Occurrence){
  const old=oldOccurrence(id,d),source=old??fallback;
  const o=occurrenceSchema.parse({...old,recordId:id,date:d,status:"paid",expected:amount,actual:amount,paidDate:source?.paidDate??d,notes:old?.notes??"",...(source?.fundingPeriodStart?{fundingPeriodStart:source.fundingPeriodStart}:{}),...(old?.loanOriginalActual!==undefined?{loanOriginalActual:old.loanOriginalActual}:old?.actual!==undefined&&old.actual!==amount?{loanOriginalActual:old.actual}:{})});
  await client.query("INSERT INTO occurrence(user_id,record_id,date,body) VALUES($1,$2,$3,$4) ON CONFLICT(user_id,record_id,date) DO UPDATE SET body=excluded.body",[userId,id,d,JSON.stringify(o)]);
 }
 const kept=new Set<string>();
 for(const row of plan.rows){
  const {historical,minimum,extra}=loanPlanParts(loan,row.date,row.amount,today),beforeStart=row.date<loan.start,parentHistory=oldOccurrence(loan.id!,row.date);
  if(historical&&!beforeStart)await writePast(loan.id!,row.date,minimum);
  const roles=(beforeStart?["minimum","extra"]:["extra"]) as ("minimum"|"extra")[];
  for(const role of roles){
   const amount=role==="minimum"?minimum:extra,old=children.rows.find(c=>c.body.start===row.date&&(c.body.loanPart??"extra")===role);
   if(role==="extra"&&amount===0&&!old)continue;
   if(old){const h=oldOccurrence(old.id,row.date);if(!historical&&h&&h.status!=="planned"&&amount!==old.body.amount)throw new HttpError(409,"Denne fremtidige betalingen er allerede registrert. Korriger den via Oversikt.");kept.add(old.id);if(!historical&&amount===0){await client.query("DELETE FROM budget_record WHERE user_id=$1 AND id=$2",[userId,old.id]);continue;}}
   const id=old?.id??randomUUID(),child=recordSchema.parse({id,kind:"loan",title:loan.title+(role==="minimum"?" · Minstetrekk":" · Ekstra betaling"),amount,start:row.date,frequency:"once",loanParentId:loan.id,loanPart:role});
   if(old)await client.query("UPDATE budget_record SET body=$1,updated_at=now() WHERE user_id=$2 AND id=$3",[JSON.stringify(child),userId,id]);else await client.query("INSERT INTO budget_record(id,user_id,body) VALUES($1,$2,$3)",[id,userId,JSON.stringify(child)]);
   if(historical)await writePast(id,row.date,amount,beforeStart?undefined:parentHistory);
   else await client.query("UPDATE occurrence SET body=(body-'actual')||jsonb_build_object('expected',$3::bigint) WHERE user_id=$1 AND record_id=$2 AND body->>'status'='planned'",[userId,id,amount]);
  }
  if(!historical)await client.query("UPDATE occurrence SET body=(body-'actual')||jsonb_build_object('expected',$4::bigint) WHERE user_id=$1 AND record_id=$2 AND date=$3 AND body->>'status'='planned'",[userId,loan.id,row.date,amountAt(loan,row.date)]);
 }
 for(const old of children.rows.filter(c=>!kept.has(c.id))){const h=history.rows.find(h=>h.record_id===old.id);if(h&&h.body.status!=="planned")throw new HttpError(409,"Denne måneden har en betalt historikk. Endre beløpet i stedet for å fjerne måneden.");await client.query("DELETE FROM budget_record WHERE user_id=$1 AND id=$2",[userId,old.id]);}
 await client.query("UPDATE budget_record SET body=$1,updated_at=now() WHERE user_id=$2 AND id=$3",[JSON.stringify(loan),userId,loan.id]);await client.query("COMMIT");return loan;
 }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
}
export async function saveLoanPayments(userId:string,input:unknown){
 const {items}=z.object({items:z.array(occurrenceSchema).min(1).max(2)}).strict().parse(input),client=await db.connect();
 try{await client.query("BEGIN");await client.query("SELECT pg_advisory_xact_lock(hashtext($1))",[userId]);
 const records=await client.query("SELECT id,body FROM budget_record WHERE user_id=$1 AND id=ANY($2::uuid[]) FOR UPDATE",[userId,items.map(i=>i.recordId)]);
 if(records.rowCount!==items.length||new Set(items.map(i=>i.recordId)).size!==items.length)throw new HttpError(404,"Fant ikke betalingene.");
 const parents=records.rows.map(r=>{if(r.body.kind!=="loan")throw new HttpError(400,"Velg lånebetalinger.");return r.body.loanParentId??r.id;});
 if(new Set(parents).size!==1||new Set(items.map(i=>i.date)).size!==1)throw new HttpError(400,"Betalingene må gjelde samme lån og dato.");
 const result=[];for(const item of items)result.push(await saveOccurrence(userId,item,client));await client.query("COMMIT");return {ok:true,payments:result};
 }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
}
