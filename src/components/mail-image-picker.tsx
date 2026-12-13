"use client";
import {useEffect,useRef,useState} from "react";
import {ImagePlus,Upload,X} from "lucide-react";
type Image={name:string;url:string;createdAt:string};
export default function MailImagePicker({disabled,insert}:{disabled:boolean;insert:(url:string,alt:string)=>void}){
 const [open,setOpen]=useState(false),[images,setImages]=useState<Image[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[alt,setAlt]=useState("Nyheter i Penge");
 const file=useRef<HTMLInputElement>(null);
 async function load(){const r=await fetch("/api/admin/mail-images",{cache:"no-store"});const j=await r.json();if(!r.ok)throw Error(j.error??"Kunne ikke hente bildene.");setImages(j.images);}
 useEffect(()=>{if(open)load().catch(e=>setError(e.message));},[open]);
 function choose(image:Image){insert(image.url,alt.trim()||"Nyheter i Penge");setOpen(false);}
 async function upload(selected:File){setBusy(true);setError("");try{if(selected.size>5*1024*1024)throw Error("Velg et bilde på maks 5 MB.");const r=await fetch("/api/admin/mail-images",{method:"POST",headers:{"content-type":selected.type},body:selected});const j=await r.json();if(!r.ok)throw Error(j.error??"Kunne ikke laste opp bildet.");setImages(old=>[j.image,...old]);choose(j.image);}catch(e){setError((e as Error).message);}finally{setBusy(false);if(file.current)file.current.value="";}}
 return <div className="mail-image-control">
  <button className="secondary" type="button" disabled={disabled||busy} aria-expanded={open} onClick={()=>setOpen(v=>!v)}><ImagePlus size={16}/>Sett inn bilde</button>
  {open&&<section className="mail-image-panel" aria-label="Bilder til e-post"><div className="section-heading"><div><h4>Velg et bilde</h4><p>Bildet settes inn der markøren står i teksten.</p></div><button className="icon-button" type="button" aria-label="Lukk bildevalg" onClick={()=>setOpen(false)} disabled={busy}><X size={18}/></button></div>
   <label className="field"><span>Beskriv bildet</span><input maxLength={250} value={alt} onChange={e=>setAlt(e.target.value)}/><small>Vises hvis bildet ikke lastes, og leses av skjermlesere.</small></label>
   <p className="mail-image-public-note">Bildene får en offentlig lenke slik at de kan vises i e-post. Bruk bare bilder du ønsker å dele.</p>
   {error&&<div className="alert error" role="alert">{error}</div>}
   <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Velg bildefil" disabled={busy||disabled} onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f);}}/>
   <button type="button" className="primary" disabled={busy||disabled} onClick={()=>file.current?.click()}><Upload size={16}/>{busy?"Laster opp …":"Last opp nytt bilde"}</button><span className="mail-image-limit"> PNG, JPG eller WebP · maks 5 MB</span>
   {!!images.length&&<><h5>Tidligere bilder</h5><div className="mail-image-grid">{images.map((i,index)=><button key={i.name} className="mail-image-choice" type="button" disabled={busy||disabled} aria-label={"Sett inn bilde "+(index+1)} onClick={()=>choose(i)}><img src={i.url} alt={"Opplastet "+new Date(i.createdAt).toLocaleDateString("nb-NO")}/><span>Sett inn</span></button>)}</div></>}
  </section>}
 </div>;
}
