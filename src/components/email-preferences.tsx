"use client";
import {useEffect,useState} from "react";
export default function EmailPreferences(){
 const [enabled,setEnabled]=useState(false),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{fetch("/api/email-preferences",{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();setEnabled((await r.json()).enabled);setLoaded(true);}).catch(()=>setError("Kunne ikke laste e-postvalget."));},[]);
 return <section className="card"><h2>Nyhetsbrev</h2>{error&&<div className="alert error" role="alert">{error}</div>}<label className="check-label email-opt-in"><input type="checkbox" checked={enabled} disabled={!loaded||busy} onChange={async e=>{const value=e.target.checked,previous=enabled;setEnabled(value);setBusy(true);setError("");try{const r=await fetch("/api/email-preferences",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({enabled:value})});if(!r.ok)throw Error();setEnabled(value);}catch{setEnabled(previous);setError("Kunne ikke lagre e-postvalget.");}finally{setBusy(false);}}}/><span>Motta nyhetsbrev fra Penge</span></label><p className="muted">Nødvendige kontomeldinger sendes uansett.</p></section>;
}
