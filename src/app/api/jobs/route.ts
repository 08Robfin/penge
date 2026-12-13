import {z} from "zod";
import {identity,assertOrigin,body,errorResponse,limit} from "@/lib/http";
import {jobInputSchema,jobStatusSchema} from "@/lib/jobs";
import {listJobs,createJob,updateJob,updateJobStatus,deleteJob} from "@/lib/job-store";
export const dynamic="force-dynamic";
const target={id:z.uuid(),revision:z.number().int().nonnegative()};
const inputSchema=z.discriminatedUnion("action",[
 z.object({action:z.literal("create"),input:jobInputSchema}).strict(),
 z.object({action:z.literal("update"),...target,input:jobInputSchema}).strict(),
 z.object({action:z.literal("status"),...target,status:jobStatusSchema}).strict(),
 z.object({action:z.literal("delete"),...target,confirmation:z.literal("SLETT")}).strict()
]);
export async function GET(){try{const s=await identity();await limit("jobs-read:"+s.user.id,180);return Response.json({jobs:await listJobs(s.user.id)});}catch(e){return errorResponse(e);}}
export async function POST(req:Request){try{
 assertOrigin(req);const s=await identity();await limit("jobs-write:"+s.user.id);
 const input=inputSchema.parse(await body(req,25_000));
 if(input.action==="create")return Response.json({job:await createJob(s.user.id,input.input)},{status:201});
 if(input.action==="update")return Response.json({job:await updateJob(s.user.id,input.id,input.revision,input.input)});
 if(input.action==="status")return Response.json({job:await updateJobStatus(s.user.id,input.id,input.revision,input.status)});
 return Response.json(await deleteJob(s.user.id,input.id,input.revision));
}catch(e){return errorResponse(e);}}
