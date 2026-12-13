"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {Briefcase,Plus,Search,Download,ExternalLink,Pencil,X} from "lucide-react";
import {jobStatuses,jobTypes,jobToday,jobActive,selectJobs,groupJobs,jobsCsv,type JobApplication,type JobInput,type JobFilter,type JobSort,type JobGroup} from "@/lib/jobs";
const dateLabel=(s:string)=>s?new Date(s+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"short",year:"numeric"}):"Ikke oppgitt";
const blank=():JobInput=>({title:"",company:"",status:"applied",appliedDate:jobToday(),deadline:"",workload:"",employmentType:"unspecified",url:"",contact:"",notes:""});
async function api(data?:unknown){
 const r=await fetch("/api/jobs",{method:data?"POST":"GET",cache:"no-store",headers:data?{"content-type":"application/json"}:undefined,body:data?JSON.stringify(data):undefined});
 const j=await r.json();if(!r.ok)throw Error(typeof j.error==="string"?j.error:"Kunne ikke lagre. Kontroller feltene og prøv igjen.");return j;
}
function Field({label,children,hint}:{label:string;children:React.ReactNode;hint?:string}){return <label className="field"><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;}
export default function JobTracker(){
 const [rows,setRows]=useState<JobApplication[]>([]),[loaded,setLoaded]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const [query,setQuery]=useState(""),[filter,setFilter]=useState<JobFilter>("all"),[sort,setSort]=useState<JobSort>("updated"),[group,setGroup]=useState<JobGroup>("status");
 const [editing,setEditing]=useState<JobApplication|"new"|null>(null);
 const alive=useRef(true);
 async function load(){try{const j=await api();if(alive.current){setRows(j.jobs);setLoaded(true);setError("");}}catch(e){if(alive.current){setLoaded(true);setError((e as Error).message);}}}
 useEffect(()=>{alive.current=true;void load();const focus=()=>{void load();};window.addEventListener("focus",focus);return()=>{alive.current=false;window.removeEventListener("focus",focus);};},[]);
 const today=jobToday(),visible=selectJobs(rows,query,filter,sort),groups=groupJobs(visible,group);
 async function mutate(data:unknown,message:string){setBusy(true);setError("");setNotice("");try{const j=await api(data);if(j.job)setRows(old=>[j.job,...old.filter(x=>x.id!==j.job.id)]);setNotice(message);return true;}catch(e){setError((e as Error).message);return false;}finally{setBusy(false);}}
 function download(){const url=URL.createObjectURL(new Blob([jobsCsv(rows)],{type:"text/csv;charset=utf-8;"}));const a=document.createElement("a");a.href=url;a.download="penge-jobbsoking-"+today+".csv";a.click();URL.revokeObjectURL(url);}
 return <div className="jobs-page">
  <div className="jobs-summary" aria-label="Søknadsoversikt">
   {([{label:"Søknader totalt",count:rows.length,value:"all"},{label:"Aktive",count:rows.filter(jobActive).length,value:"active"},{label:"Til intervju",count:rows.filter(j=>j.status==="interview").length,value:"interview"},{label:"Tilbud",count:rows.filter(j=>j.status==="offer").length,value:"offer"}] as const).map(s=><button key={s.value} className={"jobs-stat"+(filter===s.value?" is-selected":"")} aria-pressed={filter===s.value} onClick={()=>setFilter(s.value)}><strong>{s.count}</strong><span>{s.label}</span></button>)}
  </div>
  <section className="card jobs-card">
   <div className="section-heading jobs-heading"><div><h2>Dine jobbsøknader</h2></div><div className="jobs-actions"><button className="secondary" onClick={download} disabled={!rows.length||!loaded}><Download size={16}/>Eksporter CSV</button><button className="primary" disabled={!loaded||busy} onClick={()=>{setError("");setEditing("new");}}><Plus size={17}/>Legg til søknad</button></div></div>
   {error&&!editing&&<div className="alert error" role="alert">{error}<button className="text-button" onClick={()=>void load()}>Prøv igjen</button></div>}
   {notice&&<p className="jobs-notice" role="status">{notice}</p>}
   {loaded&&rows.length>0&&<div className="jobs-toolbar">
    <label className="jobs-search"><span>Søk</span><div><Search size={17}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Stilling, selskap eller notat"/></div></label>
    <label><span>Vis</span><select aria-label="Vis" value={filter} onChange={e=>setFilter(e.target.value as JobFilter)}><option value="all">Alle søknader</option><option value="active">Aktive søknader</option>{Object.entries(jobStatuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <label><span>Sorter etter</span><select aria-label="Sorter etter" value={sort} onChange={e=>setSort(e.target.value as JobSort)}><option value="updated">Sist oppdatert</option><option value="applied">Dato søkt, nyeste først</option><option value="company">Selskap, A–Å</option><option value="deadline">Nærmeste søknadsfrist</option></select></label>
    <label><span>Grupper etter</span><select aria-label="Grupper etter" value={group} onChange={e=>setGroup(e.target.value as JobGroup)}><option value="status">Status</option><option value="company">Selskap</option><option value="type">Ansettelsesform</option><option value="none">Ingen gruppering</option></select></label>
   </div>}
   {!loaded?<p className="jobs-empty" role="status">Henter søknadene dine …</p>:!rows.length?<div className="jobs-empty"><span className="jobs-empty-icon"><Briefcase size={28}/></span><h3>Ingen søknader ennå</h3><button className="text-button" onClick={()=>{setError("");setEditing("new");}}>Legg til den første søknaden <Plus size={16}/></button></div>:!visible.length?<div className="jobs-empty"><p>Ingen søknader passer med dette valget.</p><button className="text-button" onClick={()=>{setQuery("");setFilter("all");}}>Vis alle søknadene</button></div>:<>
    <div className="jobs-results"><span>{visible.length} av {rows.length} søknader</span></div>
    {groups.map(g=><section className="jobs-group" key={g.key} aria-label={g.title}>{group!=="none"&&<h3>{g.title}<span>{g.rows.length}</span></h3>}
     <div className="jobs-list">{g.rows.map(j=><article className="jobs-row" key={j.id}>
      <div className="jobs-main"><div className="jobs-role"><h4><button className="jobs-title-button" onClick={()=>{setError("");setEditing(j);}}>{j.title}</button></h4>{j.url&&<a href={j.url} target="_blank" rel="noopener noreferrer" className="jobs-ad-link" aria-label={"Åpne stillingsannonsen for "+j.title}><ExternalLink size={16}/></a>}</div>
       <p className="jobs-company">{j.company}</p>
       <div className="jobs-meta">{j.status!=="planned"&&j.appliedDate&&<span>Søkt {dateLabel(j.appliedDate)}</span>}{j.workload&&<span>{j.workload}</span>}{j.employmentType!=="unspecified"&&<span>{jobTypes[j.employmentType]}</span>}</div>
       {j.deadline&&<div className="jobs-dates"><span>Frist {dateLabel(j.deadline)}</span></div>}
       {j.notes&&<p className="jobs-note-preview">{j.notes}</p>}
      </div>
      <div className="jobs-row-actions"><select className={"jobs-status jobs-status-"+j.status} aria-label={"Status for "+j.title+" hos "+j.company} value={j.status} disabled={busy} onChange={e=>void mutate({action:"status",id:j.id,revision:j.revision,status:e.target.value},"Statusen er oppdatert.")}>{Object.entries(jobStatuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select><button className="secondary jobs-edit" onClick={()=>{setError("");setEditing(j);}} disabled={busy}><Pencil size={15}/>Rediger</button></div>
     </article>)}</div></section>)}
   </>}
  </section>
  <p className="jobs-footnote">Søknadene er knyttet til kontoen din. CSV-eksporten inneholder alle jobbsøknadene dine.</p>
  {editing&&<JobEditor key={typeof editing==="string"?"new":editing.id} job={editing==="new"?null:editing} busy={busy} error={error} close={()=>{if(!busy){setEditing(null);setError("");}}} save={async input=>{const ok=await mutate(editing==="new"?{action:"create",input}:{action:"update",id:editing.id,revision:editing.revision,input},"Søknaden er lagret.");if(ok)setEditing(null);}} remove={async()=>{if(editing==="new"||!confirm("Slette denne jobbsøknaden? Dette kan ikke angres."))return;setBusy(true);setError("");try{await api({action:"delete",id:editing.id,revision:editing.revision,confirmation:"SLETT"});setRows(old=>old.filter(j=>j.id!==editing.id));setEditing(null);setNotice("Søknaden er slettet.");}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}/>}
 </div>;
}
function JobEditor({job,busy,error,close,save,remove}:{job:JobApplication|null;busy:boolean;error:string;close:()=>void;save:(input:JobInput)=>Promise<void>;remove:()=>Promise<void>}){
 const dialog=useRef<HTMLDialogElement>(null),[draft,setDraft]=useState<JobInput>(job??blank());
 useEffect(()=>{const previous=document.activeElement as HTMLElement;dialog.current?.showModal();return()=>previous?.focus();},[]);
 const field=(key:keyof JobInput)=>(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>)=>{const value=e.target.value;setDraft(old=>({...old,[key]:value,appliedDate:key==="status"?(value==="planned"?"":value==="applied"&&(old.status==="planned"||!old.appliedDate)?jobToday():old.appliedDate):key==="appliedDate"?value:old.appliedDate}));};
 function submit(e:FormEvent){e.preventDefault();void save({title:draft.title,company:draft.company,status:draft.status,appliedDate:draft.appliedDate,deadline:draft.deadline,workload:draft.workload,employmentType:draft.employmentType,url:draft.url,contact:draft.contact,notes:draft.notes});}
 return <dialog ref={dialog} className="modal jobs-modal" aria-labelledby="job-editor-title" onCancel={e=>{e.preventDefault();close();}}>
  <div className="modal-head"><h2 id="job-editor-title">{job?"Rediger søknad":"Legg til jobbsøknad"}</h2><button type="button" className="icon-button" aria-label="Lukk" disabled={busy} onClick={close}><X size={20}/></button></div>
  <p className="jobs-editor-intro">Start med stilling og selskap. Resten fyller du ut når du trenger det.</p>
  {error&&<div className="alert error" role="alert">{error}</div>}
  <form onSubmit={submit}><fieldset disabled={busy} className="jobs-fields">
   <Field label="Stilling"><input autoFocus required maxLength={180} value={draft.title} onChange={field("title")} placeholder="For eksempel butikkmedarbeider"/></Field>
   <Field label="Selskap"><input required maxLength={180} value={draft.company} onChange={field("company")} placeholder="Hvem søker du hos?"/></Field>
   <div className="form-grid"><Field label="Status"><select aria-label="Status" value={draft.status} onChange={field("status")}>{Object.entries(jobStatuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></Field>{draft.status!=="planned"&&<Field label="Dato søkt"><input type="date" value={draft.appliedDate} onChange={field("appliedDate")}/></Field>}</div>
   <div className="form-grid"><Field label="Stillingsprosent"><input aria-label="Stillingsprosent" list="job-workload-options" maxLength={80} value={draft.workload} onChange={field("workload")} placeholder="F.eks. 20 % eller tilkalling"/><datalist id="job-workload-options">{["10 %","15 %","20 %","50 %","80 %","100 %","Tilkalling / ekstra","Ikke oppgitt"].map(x=><option key={x} value={x}/>)}</datalist></Field><Field label="Ansettelsesform"><select aria-label="Ansettelsesform" value={draft.employmentType} onChange={field("employmentType")}>{Object.entries(jobTypes).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></Field></div>
   <Field label="Lenke til annonsen"><input type="url" maxLength={2000} value={draft.url} onChange={field("url")} placeholder="https://…"/></Field>
   <details className="jobs-extra"><summary>Frist, kontakt og notater <span>valgfritt</span></summary>
    <Field label="Søknadsfrist"><input type="date" value={draft.deadline} onChange={field("deadline")}/></Field>
    <Field label="Kontaktperson"><input maxLength={300} value={draft.contact} onChange={field("contact")} placeholder="Navn, e-post eller telefon"/></Field>
    <Field label="Notater"><textarea rows={4} maxLength={6000} value={draft.notes} onChange={field("notes")} placeholder="Hva vil du huske til neste gang?"/></Field>
   </details>
   <div className="jobs-form-actions">{job&&<button type="button" className="text-button jobs-delete" onClick={()=>void remove()}>Slett søknad</button>}<button type="button" className="secondary" onClick={close}>Avbryt</button><button type="submit" className="primary">{busy?"Lagrer …":"Lagre søknad"}</button></div>
  </fieldset></form>
 </dialog>;
}
