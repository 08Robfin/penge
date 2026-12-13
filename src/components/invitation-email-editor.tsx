"use client";
import {useEffect,useRef,useState} from "react";
import {Mail,Eye,Save,RotateCcw,RefreshCw} from "lucide-react";
import MailImagePicker from "./mail-image-picker";
import type {InvitationTemplate} from "@/lib/invitation-template-schema";
type Listing={content:InvitationTemplate;revision:number;defaults:InvitationTemplate;preview:{html:string}};
async function api(input?:unknown){const r=await fetch("/api/admin/invitation-template",{method:input?"POST":"GET",headers:input?{"content-type":"application/json"}:undefined,body:input?JSON.stringify(input):undefined,cache:"no-store"});const j=await r.json();if(!r.ok)throw Error(j.error??"Kunne ikke hente invitasjonsmalen");return j;}
export default function InvitationEmailEditor(){
 const [saved,setSaved]=useState<Listing|null>(null),[draft,setDraft]=useState<InvitationTemplate|null>(null),[html,setHtml]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const text=useRef<HTMLTextAreaElement>(null),selection=useRef({start:0,end:0});
 const dirty=!!draft&&JSON.stringify(draft)!==JSON.stringify(saved?.content);
 async function load(){const j=await api();setSaved(j);setDraft(j.content);setHtml(j.preview.html);setNotice("");}
 useEffect(()=>{load().catch(e=>setError(e.message));},[]);
 useEffect(()=>{if(!dirty)return;const stop=(e:BeforeUnloadEvent)=>e.preventDefault();window.addEventListener("beforeunload",stop);return()=>window.removeEventListener("beforeunload",stop);},[dirty]);
 async function run(fn:()=>Promise<void>){setBusy(true);setError("");setNotice("");try{await fn();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 function update(change:Partial<InvitationTemplate>){setDraft(d=>d?{...d,...change}:d);setHtml("");setNotice("");}
 function insert(url:string,alt:string){if(!draft)return;const {start,end}=selection.current,label=alt.replace(/[\[\]\\\r\n]/g," ").trim()||"Velkommen til Penge",snippet="\n\n!["+label+"]("+url+")\n\n";update({body:draft.body.slice(0,start)+snippet+draft.body.slice(end)});selection.current={start:start+snippet.length,end:start+snippet.length};requestAnimationFrame(()=>{text.current?.focus();text.current?.setSelectionRange(selection.current.start,selection.current.end);});}
 return <section className="card invitation-editor" aria-labelledby="invitation-editor-title"><div className="section-heading"><div><h2 id="invitation-editor-title">Din invitasjonsmail</h2><p>Gjør velkomsten personlig. Lagret mal brukes neste gang du inviterer noen.</p></div><Mail size={22}/></div>
 {error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert" role="status">{notice}</div>}
 {!draft?<p className="muted">Laster invitasjonsmal …</p>:<><form onSubmit={e=>{e.preventDefault();run(async()=>{const j=await api({action:"save",content:draft,revision:saved!.revision});setSaved({...saved!,...j});setDraft(j.content);setHtml(j.preview.html);setNotice("Invitasjonsmalen er lagret. Ingen e-post er sendt.");});}}>
 <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}><div className="form-grid"><label className="field"><span>Emne for invitasjonen</span><input required maxLength={120} value={draft.subject} onChange={e=>update({subject:e.target.value})}/></label><label className="field"><span>Design for invitasjonen</span><select value={draft.template} onChange={e=>update({template:e.target.value as InvitationTemplate["template"]})}><option value="news">Lyst og rolig</option><option value="announcement">Grønn velkomst</option></select></label></div>
 <label className="field"><span>Forhåndstekst i innboksen</span><input maxLength={250} value={draft.preheader} onChange={e=>update({preheader:e.target.value})}/></label>
 <label className="field"><span>Overskrift i invitasjonen</span><input required maxLength={160} value={draft.title} onChange={e=>update({title:e.target.value})}/></label>
 <label className="field"><span>Invitasjonstekst (Markdown)</span><textarea ref={text} required rows={10} maxLength={20000} value={draft.body} onSelect={e=>{selection.current={start:e.currentTarget.selectionStart,end:e.currentTarget.selectionEnd};}} onChange={e=>update({body:e.target.value})}/><small>Bruk **fet tekst**, *kursiv*, ## overskrifter, - lister og [lenker](https://…). Sett inn bilder mellom avsnittene.</small></label>
 <MailImagePicker disabled={busy} insert={insert}/>
 <label className="field"><span>Tekst på invitasjonsknappen</span><input required maxLength={80} value={draft.buttonLabel} onChange={e=>update({buttonLabel:e.target.value})}/></label>
 <p className="muted">Penge legger til en personlig registreringslenke, gyldighet på 7 dager og personverninformasjon automatisk. Forhåndsvisningen bruker en eksempellenke.</p>
 <div className="inline-actions"><button className="primary" disabled={busy||!dirty}><Save size={16}/>Lagre invitasjonsmal</button><button className="secondary" type="button" onClick={()=>run(async()=>{setHtml((await api({action:"preview",content:draft})).html);setNotice(dirty?"Forhåndsvisning av ulagret utkast. Lagre for å bruke malen.":"Forhåndsvisning av lagret mal.");})}><Eye size={16}/>Forhåndsvis invitasjon</button><button className="text-button" type="button" onClick={()=>{if(!dirty||confirm("Forkaste de ulagrede endringene?"))run(load);}}><RefreshCw size={15}/>Last inn lagret mal</button><button className="text-button" type="button" onClick={()=>{if(confirm("Bruke standardteksten som utkast? Du må lagre for å aktivere den."))update(saved!.defaults);}}><RotateCcw size={15}/>Bruk standardtekst</button></div>
 <p className="muted" role="status">{dirty?"Ulagrede endringer · ingen e-post sendes når du lagrer eller forhåndsviser.":"Lagret mal · brukes for nye invitasjoner."}</p></fieldset></form>
 {html&&<iframe className="mail-preview" title="Forhåndsvisning av din invitasjonsmail" sandbox="" srcDoc={html}/>}</>}
 </section>;
}
