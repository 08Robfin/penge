"use client";
import {useState,useEffect} from "react";
import {ShieldCheck,Bug,Lightbulb,Check,Send,RefreshCw,MessageSquare} from "lucide-react";

const states={new:"Ny",active:"Under arbeid",done:"Ferdig"};
type Entry={id:string;name:string;message:string;kind:"bug"|"idea";status:keyof typeof states;created_at:string};
type Inbox={items:Entry[];more:boolean;unread:number};
async function api(method:string,value?:unknown,query="",signal?:AbortSignal){
 const r=await fetch("/api/feedback"+query,{method,cache:"no-store",signal,headers:{"Content-Type":"application/json"},body:value?JSON.stringify(value):undefined});
 const json=await r.json();if(!r.ok)throw Error(json.error||"Prøv igjen senere.");
 return json;
}
export function Feedback(){
 const [kind,pick]=useState("bug"),[busy,wait]=useState(false),[sent,finish]=useState(false),[message,write]=useState(""),[error,fail]=useState("");
 if(sent)return <section className="card fj-report" role="status"><Check/><h2>Takk for tilbakemeldingen!</h2><p>Den ligger nå i innboksen til administrator.</p><button className="secondary" onClick={()=>finish(false)}>Send en ny tilbakemelding</button></section>
 return <section className="fj-report fj-compose">
 <form onSubmit={async e=>{e.preventDefault();if(busy)return;wait(true);fail("");try{await api("POST",{kind,message});write("");finish(true)}catch(err){fail(err instanceof Error?err.message:"Kunne ikke sende.")}finally{wait(false)}}}>
 <div className="fj-types"><button type="button" disabled={busy} onClick={()=>pick("bug")} aria-pressed={kind==="bug"}><Bug size={20}/><span>Rapporter feil<small>Noe virker ikke som forventet</small></span><i/></button><button type="button" disabled={busy} onClick={()=>pick("idea")} aria-pressed={kind==="idea"}><Lightbulb size={20}/><span>Foreslå noe<small>En idé som kan gjøre Penge bedre</small></span><i/></button></div>
 <div className="fj-write"><label className="field">{kind==="bug"?"Hva skjedde, og hva forventet du?":"Hva ville gjort Penge bedre for deg?"}
 <textarea value={message} disabled={busy} placeholder={kind==="bug"?"Fortell hvilken side du var på og hva du gjorde.":"Beskriv forslaget og hvordan du ville brukt det."} onChange={e=>write(e.target.value)} rows={7} maxLength={2000} required minLength={5}/></label>
 <small>{message.length} / 2000</small></div>

 {error&&<div role="alert" className="alert error">{error}</div>}
 <div className="fj-send"><p><ShieldCheck size={19}/><span>Administratorer ser navnet ditt og meldingen.<br/>Ikke del passord eller kontodetaljer.</span></p><button className="primary" disabled={busy||message.trim().length<5}><Send size={16}/>{busy?"Sender …":"Send tilbakemelding"}</button></div>
 </form></section>
}
export function FeedbackInbox(){
 const [list,set]=useState<Inbox|null>(null),[page,go]=useState(0),[kind,pick]=useState(""),[status,filter]=useState(""),[error,fail]=useState(""),[tick,refresh]=useState(0),[busy,wait]=useState(false),[loading,load]=useState(true);
 useEffect(()=>{
  const abort=new AbortController(),q=new URLSearchParams({page:String(page)});
  if(kind)q.set("kind",kind);if(status)q.set("status",status);
  fail("");load(true);
  api("GET",undefined,"?"+q,abort.signal).then((data:Inbox)=>{if(abort.signal.aborted)return;if(!data.items.length&&page>0)go(page-1);else set(data)}).catch(e=>{if(!abort.signal.aborted)fail(e.message)}).finally(()=>{if(!abort.signal.aborted)load(false)});
  return()=>abort.abort()
 },[page,kind,status,tick]);
 async function update(id:string,status:string){wait(true);fail("");try{await api("PATCH",{id,status});refresh(v=>v+1)}catch(e){fail(e instanceof Error?e.message:"Kunne ikke oppdatere.")}finally{wait(false)}}
 const options=Object.entries(states).map(([k,n])=><option key={k} value={k}>{n}</option>);
 return <section className="card fj-inbox"><div className="section-heading"><h2><MessageSquare size={19}/> Tilbakemeldinger</h2><button className="secondary" disabled={busy||loading} onClick={()=>refresh(v=>v+1)}><RefreshCw size={15}/>Oppdater</button></div>
 <div className="fj-filters"><select aria-label="Type tilbakemelding" value={kind} onChange={e=>{pick(e.target.value);go(0)}}><option value="">Alle typer</option><option value="bug">Feil</option><option value="idea">Forslag</option></select>
 <select aria-label="Filtrer på status" value={status} onChange={e=>{filter(e.target.value);go(0)}}><option value="">Alle statuser</option>{options}</select>{list&&<small>{list.unread} nye totalt</small>}</div>
 {error?<div className="alert error" role="alert">{error}</div>:!list?<p>Henter meldinger …</p>:<>
 {!list.items.length&&<p>Ingen meldinger å vise.</p>}
 {list.items.map(x=><article key={x.id}><div><strong>{x.kind==="bug"?"Feil":"Forslag"} · {x.name}</strong><small>{new Date(x.created_at).toLocaleString("nb-NO",{dateStyle:"medium",timeStyle:"short"})}</small><p>{x.message}</p></div><select aria-label={"Status for melding fra "+x.name} value={x.status} disabled={busy||loading} onChange={e=>update(x.id,e.target.value)}>{options}</select></article>)}
 {(page>0||list.more)&&<div className="fj-filters"><button className="secondary" disabled={!page||busy||loading} onClick={()=>go(page-1)}>Forrige</button>Side {page+1}<button className="secondary" disabled={!list.more||busy||loading} onClick={()=>go(page+1)}>Neste</button></div>}</>}
 </section>
}
