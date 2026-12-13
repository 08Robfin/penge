import {z} from "zod";
import {identity,assertOrigin,body,errorResponse,limit} from "@/lib/http";
import {isAdmin} from "@/lib/admin";
import {HttpError} from "@/lib/store";
import {db} from "@/lib/db";

export const dynamic="force-dynamic";
const kind=z.enum(["bug","idea"]);
const status=z.enum(["new","active","done"]);
const submission=z.object({kind,message:z.string().trim().min(5).max(2000).refine(s=>!s.includes("\0"))}).strict();
const edit=z.object({id:z.uuid(),status}).strict();
async function admin(){
 const {user}=await identity();
 if(!await isAdmin(user.id))throw new HttpError(403,"Kun administratorer har tilgang.");
 await limit("feedback-admin:"+user.id,90);
}
export async function POST(req:Request){
 try{
  assertOrigin(req);
  const {user}=await identity();
  await limit("feedback-submit:"+user.id,5);
  const input=submission.parse(await body(req,16000));
  await db.query("INSERT INTO penge_feedback(user_id,kind,message) VALUES($1,$2,$3)",[user.id,input.kind,input.message]);
  return Response.json({ok:true},{status:201});
 }catch(e){return errorResponse(e)}
}
export async function GET(req:Request){
 try{
  await admin();
  const params=new URL(req.url).searchParams;
  const page=z.coerce.number().int().min(0).max(100000).parse(params.get("page")??0);
  const k=kind.nullable().parse(params.get("kind")),s=status.nullable().parse(params.get("status"));
  const result=await db.query('SELECT f.id,f.kind,f.message,f.status,f.created_at,u.name FROM penge_feedback f JOIN "user" u ON u.id=f.user_id WHERE ($1::text IS NULL OR f.kind=$1) AND ($2::text IS NULL OR f.status=$2) ORDER BY f.created_at DESC,f.id DESC LIMIT 21 OFFSET $3',[k,s,page*20]);
  const count=await db.query("SELECT count(*)::int AS n FROM penge_feedback WHERE status='new'");
  return Response.json({items:result.rows.slice(0,20),more:result.rows.length>20,unread:count.rows[0].n},{headers:{"Cache-Control":"private, no-store"}});
 }catch(e){return errorResponse(e)}
}
export async function PATCH(req:Request){
 try{
  assertOrigin(req);await admin();
  const {id,status}=edit.parse(await body(req,1024));
  const update=await db.query("UPDATE penge_feedback SET status=$1 WHERE id=$2",[status,id]);
  if(!update.rowCount)throw new HttpError(404,"Tilbakemeldingen finnes ikke lenger.");
  return Response.json({ok:true});
 }catch(e){return errorResponse(e)}
}
