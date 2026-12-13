import {readMailImage} from "@/lib/mail-images";
import {errorResponse} from "@/lib/http";
export const dynamic="force-dynamic";
export async function GET(_req:Request,context:{params:Promise<{name:string}>}){
 try{const {name}=await context.params,data=await readMailImage(name);return new Response(new Uint8Array(data),{headers:{"Content-Type":"image/jpeg","Content-Length":String(data.length),"Cache-Control":"public, max-age=31536000, immutable","X-Content-Type-Options":"nosniff","Content-Disposition":'inline; filename="'+name+'"'}});}catch(e){return errorResponse(e);}
}
