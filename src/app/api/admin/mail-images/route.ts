import {identity,assertOrigin,errorResponse,limit} from "@/lib/http";
import {isAdmin} from "@/lib/admin";
import {HttpError} from "@/lib/store";
import {listMailImages,saveMailImage,maxMailImageBytes} from "@/lib/mail-images";
export const dynamic="force-dynamic";
async function admin(){const s=await identity();if(!await isAdmin(s.user.id))throw new HttpError(403,"Kun administrator har tilgang");return s;}
const publicImage=(i:{name:string;size:number;createdAt:string})=>({...i,url:(process.env.BETTER_AUTH_URL??"http://localhost:3000")+"/api/mail-images/"+i.name});
export async function GET(){try{const s=await admin();await limit("mail-images-read:"+s.user.id,60);return Response.json({images:(await listMailImages()).slice(0,40).map(publicImage)});}catch(e){return errorResponse(e);}}
export async function POST(req:Request){try{
 assertOrigin(req);const s=await admin();await limit("mail-images-upload:"+s.user.id,12);
 if(!["image/png","image/jpeg","image/webp"].includes(req.headers.get("content-type")?.split(";")[0]??""))throw new HttpError(415,"Velg PNG, JPG eller WebP.");
 if(Number(req.headers.get("content-length"))>maxMailImageBytes)throw new HttpError(413,"Velg et bilde på maks 5 MB.");
 if(!req.body)throw new HttpError(400,"Velg et bilde.");
 const reader=req.body.getReader(),parts:Uint8Array[]=[];let size=0;
 for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>maxMailImageBytes){await reader.cancel();throw new HttpError(413,"Velg et bilde på maks 5 MB.");}parts.push(value);}
 const image=await saveMailImage(Buffer.concat(parts));return Response.json({image:publicImage(image)},{status:201});
}catch(e){return errorResponse(e);}}
