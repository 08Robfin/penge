"use client";
import {useState,type ReactNode} from "react";
import {ArrowRight,ChevronRight,CalendarClock,PiggyBank} from "lucide-react";
import {formatNok,type MonthResult} from "@/lib/engine";
import type {PayPeriod} from "@/lib/periods";
import type {LoanPayment} from "@/lib/loan-plan-display";
import {paymentList,type PaymentFilter} from "@/lib/payment-list";
import {Landscape} from "./fjord-style";

const longDate=(d:string)=>new Date(d+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"long"});
type Props={result:Omit<MonthResult,"payments">&{payments:LoanPayment[]};period:PayPeriod;payments:(rows:LoanPayment[])=>ReactNode;navigate:(tab:string)=>void;add:()=>void;ahead:()=>void;future:boolean;accounts:ReactNode};
export default function Overview({result:r,period,payments,navigate,add,ahead,future,accounts}:Props){
 const [filter,setFilter]=useState<PaymentFilter>("remaining"),[expanded,expand]=useState(false);
 const bills=r.payments.filter(p=>p.kind!=="saving");
 const selected=paymentList(bills,filter),pending=paymentList(bills,"remaining").length;
 const rows:[string,number,string,string][]=[["Utgifter",r.expenses,"var(--fj-a)","expense"],["Sparing",r.savings,"var(--mid)","saving"]];
 const plans=r.reservations+r.purchases-r.released;
 if(plans)rows.push(["Kjøpsplaner",plans,"#d69c44","plan"]);
 rows.push([r.free<0?"Mangler":"Til overs",Math.abs(r.free),r.free<0?"#cf6656":"var(--fj-c)","forecast"]);
 const total=rows.reduce((s,[,v,,t])=>s+(r.free<0&&t==="forecast"?0:Math.max(0,v)),0);
 let off=0;
 return <>
 <div className="fj-grid">
 <div className="fj-hero"><Landscape/><span>{r.free<0?"Mangler i budsjettet":"Til overs av lønnen"}</span><strong>{formatNok(Math.abs(r.free))}</strong><span>Fra {longDate(period.start)} til {longDate(period.nextStart)}</span>
 <button onClick={()=>navigate("forecast")}>Se fordeling <ArrowRight size={16}/></button></div>
 <section className="card fj-chart"><h2>Lønnsfordeling</h2><div className="fj-data">
 <button className="fj-circle" onClick={()=>navigate("income")}><svg viewBox="0 0 120 120" aria-hidden="true">
 <circle cx="60" cy="60" r="51" stroke="var(--border)" strokeWidth="15" fill="none"/>
 {rows.map(([n,v,c,t])=>{const a=off,len=total&&!(r.free<0&&t==="forecast")?100*Math.max(0,v)/total:0;off+=len;return <circle key={n} cx="60" cy="60" r="51" stroke={c} strokeWidth="15" fill="none" pathLength="100" strokeDasharray={Math.max(0,len-(len===100?0:.7))+" 100"} strokeDashoffset={-a}/>})}</svg>
 <span>Inntekt<strong>{formatNok(r.income)}</strong></span></button>
 <div>{rows.map(([n,v,c,t])=><button className="fj-key" key={t} onClick={()=>navigate(t)}><i style={{background:c}}/>{n}<strong>{formatNok(v)}</strong></button>)}</div></div>
 {r.carry!==0&&<small>Overført fra forrige lønning: {formatNok(r.carry)}</small>}</section>
 </div>
 <section className="card beta-payments fj-pay"><div className="section-heading"><h2>Betalinger</h2><button className="secondary fj-advance" onClick={ahead}><CalendarClock size={17}/>Registrer forskuddsbetaling</button></div>
 {future&&<p>Velg «Marker betalt» for å bruke dagens lønning på et senere forfall.</p>}
 <div className="payment-filters" role="group" aria-label="Vis betalinger">{([["remaining","Gjenstår · "+pending],["all","Alle"],["paid","Betalt"]] as const).map(([v,l])=><button key={v} aria-pressed={filter===v} onClick={()=>{setFilter(v);expand(false)}}>{l}</button>)}</div>
 <div className="beta-payment-list">{payments(expanded?selected:selected.slice(0,5))}</div>
 {!selected.length&&<p>{!bills.length?"Ingen regninger i perioden.":filter==="remaining"?"Ingen betalinger gjenstår.":"Ingen betalinger her."}</p>}
 {!bills.length&&<button className="secondary" onClick={add}>Legg til regning</button>}
 {selected.length>5&&<button className="secondary list-expand" onClick={()=>expand(!expanded)}>{expanded?"Vis færre":"Vis alle "+selected.length}</button>}</section>
 <section className="card beta-payments fj-pay"><div className="section-heading"><h2>Sparing</h2><button className="secondary" onClick={()=>navigate("saving")}>Se sparing <ArrowRight size={15}/></button></div>
 {accounts}</section>
 </>
}
