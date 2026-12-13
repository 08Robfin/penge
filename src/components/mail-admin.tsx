"use client";
import MailImagePicker from "./mail-image-picker";
import {useEffect,useRef,useState} from "react";
type Draft={id?:string;revision?:number;subject:string;title:string;body:string;template:"news"|"announcement"};
type Campaign=Draft&{id:string;revision:number;state:string;recipients:number;submitted:number;pending:number;failed:number;created_at:string};
type Listing={configured:boolean;from:string;subscribers:number;campaigns:Campaign[];queue:{state:string;count:number}[];invitationPreview:{html:string}};
const blank=():Draft=>({subject:"Nytt i Penge",title:"Litt mer oversikt. Litt enklere hverdag.",body:"Nå har Penge fått noen forbedringer.\n\nSkriv kort hva som er nytt, og hvordan brukerne kan ta det i bruk.",template:"news"});
async function api(body?:unknown){const r=await fetch("/api/admin/mail",{method:body?"POST":"GET",headers:body?{"content-type":"application/json"}:undefined,body:body?JSON.stringify(body):undefined,cache:"no-store"});const j=await r.json();if(!r.ok)throw Error(j.error??"Kunne ikke behandle e-posten");return j;}
export default function MailAdmin({audienceVersion=0}:{audienceVersion?:number}){
 const [data,setData]=useState<Listing|null>(null),[draft,setDraft]=useState<Draft>(blank),[html,setHtml]=useState(""),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 async function refresh(){setData(await api());}
 useEffect(()=>{refresh().catch(e=>setError(e.message));},[audienceVersion]);
 const bodyRef=useRef<HTMLTextAreaElement>(null);
 const content=()=>({subject:draft.subject,title:draft.title,body:draft.body,template:draft.template});
 const update=(value:Partial<Draft>)=>{setDraft({...draft,...value});setHtml("");};
 function insertImage(url:string,alt:string){
  const field=bodyRef.current,start=field?.selectionStart??draft.body.length,end=field?.selectionEnd??start;
  const label=alt.replace(/[\[\]\\\r\n]/g," ").trim()||"Nyheter fra Penge",snippet="\n\n!["+label+"]("+url+")\n\n";
  setDraft(current=>({...current,body:current.body.slice(0,start)+snippet+current.body.slice(end)}));setHtml("");
  requestAnimationFrame(()=>{field?.focus();field?.setSelectionRange(start+snippet.length,start+snippet.length);});
 }
 async function persist(){const saved=await api({action:"save",...content(),...(draft.id?{id:draft.id,revision:draft.revision}:{})});setDraft({...content(),id:saved.id,revision:saved.revision});return saved;}
 async function run(fn:()=>Promise<void>){setBusy(true);setError("");setNotice("");try{await fn();}catch(e){setError(e instanceof Error?e.message:"Noe gikk galt");}finally{setBusy(false);}}
 return <section className="card mail-admin"><div className="section-heading"><div><h2>E-post fra Penge</h2><p>{data?.configured?"Avsender: "+data.from:"Kobler til e-post …"}</p></div><span className="tag">{data?.subscribers??0} mottakere av nyhetsmailer</span></div>
 {error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert" role="status">{notice}</div>}
 <details className="form-details"><summary>Se invitasjonsmailen</summary><p className="muted">Invitasjoner sendes automatisk med denne malen. Knappen i forhåndsvisningen er bare et eksempel.</p>{data&&<iframe className="mail-preview" title="Forhåndsvisning av invitasjonsmail" sandbox="" srcDoc={data.invitationPreview.html}/>}</details>
 <h3>Skriv en nyhetsmail</h3><p>Send til aktive brukere som har nyhetsmailer slått på. Dette er standard, og kan slås av under Innstillinger. Mailene bruker fast Penge-design med personvern og avmelding.</p>
 <form onSubmit={e=>{e.preventDefault();run(async()=>{await persist();setHtml((await api({action:"preview",...content()})).html);await refresh();});}}>
 <div className="form-grid"><label className="field"><span>Mal</span><select value={draft.template} onChange={e=>update({template:e.target.value as Draft["template"]})}><option value="news">Funksjonsnyheter · lys</option><option value="announcement">Kunngjøring · grønn</option></select></label><label className="field"><span>Emne</span><input required maxLength={120} value={draft.subject} onChange={e=>update({subject:e.target.value})}/></label></div>
 <label className="field"><span>Overskrift i mailen</span><input required maxLength={160} value={draft.title} onChange={e=>update({title:e.target.value})}/></label>
 <label className="field"><span>Innhold (Markdown)</span><textarea ref={bodyRef} required maxLength={20000} rows={8} value={draft.body} onChange={e=>update({body:e.target.value})}/><small>Markdown støttes: **fet**, *kursiv*, ~~gjennomstreket~~, ## overskrift, - liste og [lenke](https://…). Bruk «Sett inn bilde» for bilder mellom avsnittene. Design og bunntekst legges til automatisk.</small></label>
 <MailImagePicker disabled={busy} insert={insertImage}/>
 <details className="form-details"><summary>Eksempel på Markdown</summary><pre className="mail-markdown-example">{"## Dette er nytt\n\nBruk **fet tekst** for det viktigste.\n\n- En forbedring\n- En annen forbedring\n\n~~Gammel tekst~~ → Ny tekst\n\n[Åpne Penge](https://example.org)"}</pre></details><div className="inline-actions mail-actions"><button className="primary" disabled={busy}>Lagre og forhåndsvis</button><button className="secondary" type="button" disabled={busy||!data?.configured} onClick={()=>run(async()=>{const saved=await persist();await api({action:"test",id:saved.id,revision:saved.revision});setNotice("Testmailen er lagt i kø til din egen e-postadresse.");await refresh();})}>Send test til meg</button><button className="secondary" type="button" disabled={busy} onClick={()=>{setDraft(blank());setHtml("");setNotice("");}}>Nytt utkast</button></div>
 </form>
 {html&&<div className="mail-review"><h3>Kontroller før utsending</h3><iframe className="mail-preview" title="Forhåndsvisning av nyhetsmail" sandbox="" srcDoc={html}/><p>{data?.subscribers??0} aktive brukere har nyhetsmailer slått på. Ingen invitasjonsmottakere legges til automatisk.</p><button className="primary" disabled={busy||!data?.configured||!data.subscribers} onClick={()=>{if(!confirm("Sende denne nyhetsmailen til "+data?.subscribers+" påmeldte brukere?"))return;run(async()=>{const saved=await persist();const result=await api({action:"send",id:saved.id,revision:saved.revision,confirmation:"SEND"});setDraft(blank());setHtml("");setNotice("Nyhetsmailen er lagt i kø til "+result.recipients+" mottakere.");await refresh();});}}>Send til {data?.subscribers??0} påmeldte</button></div>}
 <div className="section-heading mail-history-heading"><h3>Utkast og utsendinger</h3><button className="text-button" disabled={busy} onClick={()=>run(refresh)}>Oppdater status</button></div>
 {!data?.campaigns.length?<p className="muted">Ingen lagrede e-poster ennå.</p>:data.campaigns.map(c=><div className="mail-history-row" key={c.id}><div><strong>{c.subject}</strong><small>{c.state==="draft"?"Utkast":c.state==="cancelled"?"Stoppet":c.submitted+" levert til e-posttjenesten · "+c.pending+" i kø · "+c.failed+" feilet"}</small></div>{c.state==="draft"?<button className="secondary" disabled={busy} onClick={()=>{setDraft({id:c.id,revision:c.revision,subject:c.subject,title:c.title,body:c.body,template:c.template});setHtml("");setNotice("Utkastet er åpnet.");}}>Åpne</button>:c.state==="queued"&&c.pending>0?<button className="secondary" disabled={busy} onClick={()=>run(async()=>{await api({action:"cancel",id:c.id});await refresh();setNotice("Gjenstående utsendinger er stoppet. Allerede sendte mailer kan ikke trekkes tilbake.");})}>Stopp køen</button>:null}</div>)}
 </section>;
}
