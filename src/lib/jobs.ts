import {z} from "zod";
export const jobStatuses={planned:"Vil søke",applied:"Søkt",interview:"Intervju",offer:"Tilbud",hired:"Fått jobben",rejected:"Avslag",no_response:"Ikke fått svar",withdrawn:"Trukket"} as const;
export const jobTypes={unspecified:"Ikke oppgitt",permanent:"Fast",temporary:"Midlertidig",substitute:"Vikariat",seasonal:"Sesong",on_call:"Tilkalling / ekstra",apprenticeship:"Lærling",other:"Annet"} as const;
export const jobStatusSchema=z.enum(["planned","applied","interview","offer","hired","rejected","no_response","withdrawn"]);
const date=z.string().refine(s=>s===""||(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(new Date(s+"T12:00:00Z").getTime())&&new Date(s+"T12:00:00Z").toISOString().slice(0,10)===s),"Velg en gyldig dato");
const link=z.string().trim().max(2000).refine(s=>{if(!s)return true;try{const u=new URL(s);return ["http:","https:"].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}},"Bruk en fullstendig http- eller https-lenke");
export const jobInputSchema=z.object({
 title:z.string().trim().min(1).max(180),company:z.string().trim().min(1).max(180),
 status:jobStatusSchema,appliedDate:date.optional().default(""),deadline:date,
 workload:z.string().trim().max(80),employmentType:z.enum(["unspecified","permanent","temporary","substitute","seasonal","on_call","apprenticeship","other"]),
 url:link,contact:z.string().trim().max(300),notes:z.string().trim().max(6000)
}).strict().transform(data=>({...data,appliedDate:data.status==="planned"?"":data.status==="applied"&&!data.appliedDate?jobToday():data.appliedDate}));
export type JobInput=z.infer<typeof jobInputSchema>;
export type JobStatus=z.infer<typeof jobStatusSchema>;
export type JobApplication=JobInput&{id:string;revision:number;createdAt:string;updatedAt:string};
export type JobFilter="all"|"active"|JobStatus;
export type JobSort="updated"|"applied"|"company"|"deadline";
export type JobGroup="none"|"status"|"company"|"type";
export const jobToday=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Oslo"});
export const jobActive=(j:Pick<JobInput,"status">)=>["planned","applied","interview","offer"].includes(j.status);
export function selectJobs(rows:JobApplication[],query:string,filter:JobFilter,sort:JobSort){
 const q=query.trim().toLocaleLowerCase("nb-NO");
 return rows.filter(j=>(!q||[j.title,j.company,j.notes,j.contact,j.workload,jobTypes[j.employmentType]].join(" ").toLocaleLowerCase("nb-NO").includes(q))&&(filter==="all"||filter==="active"?filter==="all"||jobActive(j):j.status===filter)).sort((a,b)=>{
  const byText=(x:string,y:string)=>x.localeCompare(y,"nb",{sensitivity:"base",numeric:true});
  let result=sort==="company"?byText(a.company,b.company):sort==="applied"?b.appliedDate.localeCompare(a.appliedDate):sort==="deadline"?(a.deadline||"9999").localeCompare(b.deadline||"9999"):b.updatedAt.localeCompare(a.updatedAt);
  return result||byText(a.title,b.title)||a.id.localeCompare(b.id);
 });
}
export function groupJobs(rows:JobApplication[],by:JobGroup):{key:string;title:string;rows:JobApplication[]}[]{
 if(by==="none")return [{key:"all",title:"Søknadene dine",rows}];
 const map=new Map<string,JobApplication[]>();
 for(const j of rows){const key=by==="status"?j.status:by==="type"?j.employmentType:j.company;map.set(key,[...(map.get(key)??[]),j]);}
 const order=Object.keys(jobStatuses);
 return [...map].sort(([a],[b])=>by==="status"?order.indexOf(a)-order.indexOf(b):a.localeCompare(b,"nb")).map(([key,rows])=>({key,title:by==="status"?jobStatuses[key as JobStatus]:by==="type"?jobTypes[key as JobInput["employmentType"]]:key,rows}));
}
export function jobsCsv(rows:JobApplication[]){
 const cell=(s:string)=>'"'+(/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"';
 return "\uFEFF"+[["Status","Dato søkt","Stilling","Selskap","Stillingsprosent","Ansettelsesform","Søknadsfrist","Lenke","Kontakt","Notater"],...rows.map(j=>[jobStatuses[j.status],j.appliedDate,j.title,j.company,j.workload,jobTypes[j.employmentType],j.deadline,j.url,j.contact,j.notes])].map(row=>row.map(cell).join(";")).join("\r\n");
}
