import {randomUUID} from "node:crypto";
import {db} from "./db";
import {HttpError} from "./store";
import {jobInputSchema,jobToday,type JobApplication,type JobStatus} from "./jobs";
function record(row:any):JobApplication{return {...row.body,appliedDate:row.body.status==="planned"?"":row.body.appliedDate??"",id:row.id,revision:row.revision,createdAt:row.created_at.toISOString(),updatedAt:row.updated_at.toISOString()};}
export async function listJobs(userId:string){return (await db.query("SELECT * FROM job_application WHERE user_id=$1 ORDER BY updated_at DESC,id",[userId])).rows.map(record);}
export async function createJob(userId:string,input:unknown){
 const data=jobInputSchema.parse(input);
 const result=await db.query("INSERT INTO job_application(id,user_id,body) VALUES($1,$2,$3) RETURNING *",[randomUUID(),userId,JSON.stringify(data)]);
 return record(result.rows[0]);
}
async function missingOrStale(userId:string,id:string):Promise<never>{
 if((await db.query("SELECT 1 FROM job_application WHERE user_id=$1 AND id=$2",[userId,id])).rowCount)throw new HttpError(409,"Søknaden er endret på en annen enhet. Lukk skjemaet og åpne det igjen.");
 throw new HttpError(404,"Fant ikke søknaden.");
}
export async function updateJob(userId:string,id:string,revision:number,input:unknown){
 const data=jobInputSchema.parse(input);
 const result=await db.query("UPDATE job_application SET body=$4,revision=revision+1,updated_at=now() WHERE user_id=$1 AND id=$2 AND revision=$3 RETURNING *",[userId,id,revision,JSON.stringify(data)]);
 return result.rowCount?record(result.rows[0]):missingOrStale(userId,id);
}
export async function updateJobStatus(userId:string,id:string,revision:number,status:JobStatus){
 const result=await db.query("UPDATE job_application SET body=jsonb_set(jsonb_set(body,'{status}',to_jsonb($4::text)),'{appliedDate}',to_jsonb(CASE WHEN $4='planned' THEN '' WHEN $4='applied' AND (body->>'status'='planned' OR coalesce(body->>'appliedDate','')='') THEN $5::text ELSE coalesce(body->>'appliedDate','') END)),revision=revision+1,updated_at=now() WHERE user_id=$1 AND id=$2 AND revision=$3 RETURNING *",[userId,id,revision,status,jobToday()]);
 return result.rowCount?record(result.rows[0]):missingOrStale(userId,id);
}
export async function deleteJob(userId:string,id:string,revision:number){
 const result=await db.query("DELETE FROM job_application WHERE user_id=$1 AND id=$2 AND revision=$3 RETURNING id",[userId,id,revision]);
 if(!result.rowCount)return missingOrStale(userId,id);
 return {ok:true};
}
