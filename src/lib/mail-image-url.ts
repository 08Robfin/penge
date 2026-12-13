export const mailImageName=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.jpg$/;
export function trustedMailImage(href:string,base:string){
 try{const u=new URL(href,base),origin=new URL(base);return u.origin===origin.origin&&["https:","http:"].includes(u.protocol)&&!u.username&&!u.password&&!u.search&&!u.hash&&(["/mail/penge-introduksjon.png","/mail/penge-utseende.png"].includes(u.pathname)||u.pathname.startsWith("/api/mail-images/")&&mailImageName.test(u.pathname.slice("/api/mail-images/".length)))?u.href:null;}catch{return null;}
}
