import {z} from "zod";
import {identity,assertOrigin,body,limit,errorResponse} from "@/lib/http";
import {isAdmin} from "@/lib/admin";
import {HttpError} from "@/lib/store";
import {loadInvitationTemplate,defaultInvitationTemplate,previewInvitation,saveInvitationTemplate} from "@/lib/invitation-template";
import {invitationTemplateSchema} from "@/lib/invitation-template-schema";
export const dynamic="force-dynamic";
async function administrator(){const s=await identity();if(!await isAdmin(s.user.id))throw new HttpError(403,"Kun administrator har tilgang");return s;}
export async function GET(){try{const s=await administrator();await limit("invitation-template-read:"+s.user.id,60);const saved=await loadInvitationTemplate();return Response.json({...saved,defaults:defaultInvitationTemplate(),preview:previewInvitation(saved.content)});}catch(e){return errorResponse(e);}}
export async function POST(req:Request){try{
 assertOrigin(req);const s=await administrator();await limit("invitation-template:"+s.user.id,30);
 const input=z.discriminatedUnion("action",[
  z.object({action:z.literal("preview"),content:invitationTemplateSchema}).strict(),
  z.object({action:z.literal("save"),content:invitationTemplateSchema,revision:z.number().int().nonnegative()}).strict()
 ]).parse(await body(req,100000));
 if(input.action==="preview")return Response.json(previewInvitation(input.content));
 const saved=await saveInvitationTemplate(s.user.id,input.content,input.revision);
 return Response.json({...saved,preview:previewInvitation(saved.content)});
}catch(e){return errorResponse(e);}}
