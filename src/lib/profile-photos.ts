import {createHash,randomUUID} from "node:crypto";
import {mkdir,readFile,writeFile,rename,unlink,stat} from "node:fs/promises";
import {join} from "node:path";
import {HttpError} from "./store";
export const maxProfilePhotoBytes=5*1024*1024;
const directory=()=>process.env.PROFILE_PHOTO_DIR||"/app/mail-images/profile-photos";
const path=(userId:string)=>join(directory(),createHash("sha256").update(userId).digest("hex")+".jpg");
export async function profilePhotoMeta(userId:string){try{const s=await stat(path(userId));return {imageUrl:"/api/profile-photo?v="+s.mtimeMs.toString(36)};}catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT")return {imageUrl:null};throw e;}}
export async function readProfilePhoto(userId:string){try{return await readFile(path(userId));}catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT")throw new HttpError(404,"Du har ikke lagt til et profilbilde ennå.");throw e;}}
export async function removeProfilePhoto(userId:string){try{await unlink(path(userId));}catch(e){if((e as NodeJS.ErrnoException).code!=="ENOENT")throw e;}}
export async function saveProfilePhoto(userId:string,input:Buffer){
 if(!input.length||input.length>maxProfilePhotoBytes)throw new HttpError(413,"Velg et bilde på maks 5 MB.");
 const png=input.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),jpg=input[0]===255&&input[1]===216&&input[2]===255,webp=input.subarray(0,4).toString()==="RIFF"&&input.subarray(8,12).toString()==="WEBP";
 if(!png&&!jpg&&!webp)throw new HttpError(400,"Velg PNG, JPG eller WebP.");
 const {default:sharp}=await import("sharp");let output:Buffer;
 try{const image=sharp(input,{limitInputPixels:20_000_000,failOn:"error"});const meta=await image.metadata();if(!["png","jpeg","webp"].includes(meta.format??"")||(meta.pages??1)>1)throw Error("Unsupported image");output=await image.rotate().resize(512,512,{fit:"cover",position:"attention"}).flatten({background:"#fff"}).jpeg({quality:85}).toBuffer();}catch{throw new HttpError(400,"Bildet kunne ikke åpnes. Velg et vanlig bilde på maks 20 megapiksler.");}
 await mkdir(directory(),{recursive:true,mode:0o700});const target=path(userId),temp=target+"."+randomUUID()+".tmp";
 try{await writeFile(temp,output,{flag:"wx",mode:0o600});await rename(temp,target);}finally{await unlink(temp).catch(()=>{});}
 return profilePhotoMeta(userId);
}
