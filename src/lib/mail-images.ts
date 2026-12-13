import sharp from "sharp";
import {randomUUID} from "node:crypto";
import {mkdir,readdir,readFile,writeFile,stat} from "node:fs/promises";
import {join} from "node:path";
import {HttpError} from "./store";
import {mailImageName} from "./mail-image-url";
const directory=()=>process.env.MAIL_IMAGE_DIR||"/app/mail-images";
export const maxMailImageBytes=5*1024*1024;
export async function listMailImages(){
 let names:string[];try{names=(await readdir(directory())).filter(n=>mailImageName.test(n));}catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT")return [];throw e;}
 return (await Promise.all(names.map(async name=>{const s=await stat(join(directory(),name));return {name,size:s.size,createdAt:s.mtime.toISOString()};}))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}
export async function saveMailImage(input:Buffer){
 if(!input.length||input.length>maxMailImageBytes)throw new HttpError(413,"Velg et bilde på maks 5 MB.");
 const png=input.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),jpg=input[0]===255&&input[1]===216&&input[2]===255,webp=input.subarray(0,4).toString()==="RIFF"&&input.subarray(8,12).toString()==="WEBP";
 if(!png&&!jpg&&!webp)throw new HttpError(400,"Velg et vanlig PNG-, JPG- eller WebP-bilde.");
 const images=await listMailImages();if(images.length>=500||images.reduce((s,i)=>s+i.size,0)>500*1024*1024)throw new HttpError(409,"Bildearkivet er fullt.");
 let output:Buffer;
 try{
  const image=sharp(input,{limitInputPixels:20_000_000,failOn:"error"});const meta=await image.metadata();
  if(!["png","jpeg","webp"].includes(meta.format??"")||(meta.pages??1)>1)throw Error("Unsupported image");
  output=await image.rotate().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).flatten({background:"#ffffff"}).jpeg({quality:90,mozjpeg:true}).toBuffer();
 }catch{throw new HttpError(400,"Velg et vanlig PNG-, JPG- eller WebP-bilde. Bildet kan ikke være større enn 20 megapiksler.");}
 if(output.length>maxMailImageBytes)throw new HttpError(413,"Bildet er for stort. Prøv et mindre bilde.");
 await mkdir(directory(),{recursive:true,mode:0o700});
 const name=randomUUID()+".jpg";await writeFile(join(directory(),name),output,{flag:"wx",mode:0o600});
 return {name,size:output.length,createdAt:new Date().toISOString()};
}
export async function readMailImage(name:string){
 if(!mailImageName.test(name))throw new HttpError(404,"Fant ikke bildet.");
 try{return await readFile(join(directory(),name));}catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT")throw new HttpError(404,"Fant ikke bildet.");throw e;}
}
