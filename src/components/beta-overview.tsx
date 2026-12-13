"use client";
import {useState,type ReactNode} from "react";
import {ChevronRight,TrendingUp,Receipt,PiggyBank,Flag,Wallet} from "lucide-react";
import {formatNok,type MonthResult} from "@/lib/engine";
import type {PayPeriod} from "@/lib/periods";
import type {LoanPayment} from "@/lib/loan-plan-display";
import {paymentList,type PaymentFilter} from "@/lib/payment-list";

export default function BetaOverview({result,period,payments,navigate,add}:{result:Omit<MonthResult,"payments">&{payments:LoanPayment[]};period:PayPeriod;payments:(rows:LoanPayment[])=>ReactNode;navigate:(tab:string)=>void;add:()=>void}){
 const [filter,setFilter]=useState<PaymentFilter>("remaining"),[expanded,setExpanded]=useState(false);
 const bills=result.payments;
 const paid=bills.filter(p=>p.status==="paid"&&!p.remaining).length;
 const selected=paymentList(bills,filter);
 const visible=expanded?selected:selected.slice(0,5);
 const rows=[{title:"Inntekt",value:result.income,Icon:TrendingUp,tab:"income"},{title:"Faste utgifter",value:result.expenses,Icon:Receipt,tab:"expense"},{title:"Sparing",value:result.savings,Icon:PiggyBank,tab:"saving"},{title:"Planer",value:result.reservations+result.purchases-result.released,Icon:Flag,tab:"plan"}];
 return <>
  <section className="beta-summary" aria-label="Budsjett for valgt lønningsperiode">
   <button className={"hero-card beta-balance"+(result.free<0?" negative":"")} onClick={()=>navigate("forecast")} aria-label={"Vis fordeling. Til overs: "+formatNok(result.free)}>
    <span className="item-icon balance-icon"><Wallet size={19} aria-hidden="true"/></span><span className="balance-label">Til overs</span><strong className="hero-value">{formatNok(result.free)}</strong><ChevronRight className="balance-chevron" size={16} aria-hidden="true"/>
   </button>
   <div className="beta-ledger" aria-label="Fordeling">{rows.map(({title,value,Icon,tab})=><button key={title} className="beta-ledger-row" onClick={()=>navigate(tab)}><span className="item-icon"><Icon size={19}/></span><span className="beta-ledger-name"><strong>{title}</strong></span><strong className="beta-ledger-value">{formatNok(value)}</strong><ChevronRight size={16}/></button>)}{result.carry!==0&&<p className="beta-carry">Bekreftet restbeløp: {formatNok(result.carry)}</p>}</div>
  </section>
  <section className="card beta-payments"><div className="section-heading"><h2>Betalinger</h2><span className="beta-count">{paid} av {bills.length} betalt</span></div>
   {bills.length?<><div className="payment-filters" role="group" aria-label="Vis betalinger">{([["remaining","Gjenstår"],["all","Alle"],["paid","Betalt"]] as const).map(([value,label])=><button key={value} aria-pressed={filter===value} onClick={()=>{setFilter(value);setExpanded(false);}}>{label}</button>)}</div><div className="beta-payment-list">{payments(visible)}</div>{!selected.length&&<p className="quiet-empty">{filter==="remaining"?"Ingen betalinger gjenstår.":"Ingen betalinger her."}</p>}{selected.length>5&&<button className="secondary list-expand" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?"Vis færre":"Vis alle "+selected.length}</button>}</>:<div className="beta-empty"><p>Ingen betalinger i perioden.</p><button className="secondary" onClick={add}>Legg til betaling</button></div>}
  </section>
  {result.free<0&&<div className="outlook warning"><Receipt size={22}/><div><strong>Budsjettet går {formatNok(-result.free)} i minus</strong><p>Se over utgifter, sparing og planer.</p></div></div>}
 </>;
}
