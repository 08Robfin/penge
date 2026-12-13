"use client";
import {FjordProvider,Appearance} from "./fjord-style";
import {Feedback,FeedbackInbox} from "./fjord-feedback";
import {Pencil,Target,ArrowLeftRight,CheckCircle2,MessageSquare,Palette,Mail,UserRound,Database,CalendarDays} from "lucide-react";
const dayLabel=(v:string,year=false)=>new Date(v+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"long",...(year?{year:"numeric"}:{})});
import ServiceCredit from "./service-credit";
import BetaOverview from "./fjord-overview";
import ProfileEditor from "./profile-editor";
import LoanPlanEditor from "./loan-plan-editor";
import {loanPaymentRows,type LoanPayment} from "@/lib/loan-plan-display";
import { useLayoutEffect,useEffect,useRef,useState,type FormEvent } from "react";
import AdminPanel from "./admin-panel";
import JobTracker from "./job-tracker";
import EmailPreferences from "./email-preferences";
import Onboarding from "./fjord-onboarding";
import type {OnboardingState} from "@/lib/onboarding-schema";
import {HelpCard,Distribution,CarryForm,explanations} from "./payday-guide";
import {periodOptions,activePeriod,periodBudget,primaryIncome} from "@/lib/periods";
import Link from "next/link";
import { Wallet,LayoutDashboard,Receipt,Repeat,TrendingUp,PiggyBank,Flag,ChartNoAxesCombined,Settings,Briefcase,Plus,ChevronLeft,ChevronRight,ArrowUpRight,ArrowDownRight,Check,MoreHorizontal,X,LogOut,Download,Upload,Sun,Moon,Monitor,ArrowRight,ShieldCheck,Landmark,HelpCircle } from "lucide-react";
import { addMonths,amountAt,formatNok,parseNok,savingsBalance } from "@/lib/engine";
import { recordSchema,type BudgetRecord,type Occurrence,type Reconciliation,type BudgetSettings } from "@/lib/schema";
type Data={schemaVersion:2;records:BudgetRecord[];occurrences:Occurrence[];reconciliations:Reconciliation[];settings:BudgetSettings};
type User={name:string;email:string;isAdmin:boolean};
const tabs=[["overview","Oversikt",LayoutDashboard],["expense","Regninger",Receipt],["subscription","Abonnementer",Repeat],["income","Inntekt",TrendingUp],["saving","Sparing",PiggyBank],["loan","Lån",Landmark],["jobs","Jobbsøking",Briefcase],["forecast","Fordeling",ChartNoAxesCombined],["settings","Innstillinger",Settings],["feedback","Gi tilbakemelding",MessageSquare]] as const;
const empty:Data={schemaVersion:2,records:[],occurrences:[],reconciliations:[],settings:{theme:"system",defaultView:"overview",periodCarry:[]}};
const today=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Oslo"});
const monthName=(m:string)=>new Date(m+"-15T12:00:00").toLocaleDateString("nb-NO",{month:"long",year:"numeric"});
async function request(url:string,data?:unknown,extra:Record<string,string>={}){
 const res=await fetch(url,{method:data?"POST":"GET",headers:data?{"Content-Type":"application/json",...extra}:extra,body:data?JSON.stringify(data):undefined,cache:"no-store"});
 const json=await res.json();
 if(!res.ok){const msg=json.error?.message??json.error??json.message??"Forespørselen mislyktes";throw new Error(typeof msg==="string"?msg:"Kontroller opplysningene og prøv igjen.");}
 return json;
}
function Field({label,children,hint}:{label:string;children:React.ReactNode;hint?:string}){return <label className="field"><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;}
function Modal({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}){
 useEffect(()=>{const old=document.activeElement as HTMLElement,overflow=document.body.style.overflow;document.body.style.overflow="hidden";const handler=(e:KeyboardEvent)=>{if(e.key==="Escape")close();};window.addEventListener("keydown",handler);const d=document.getElementById("edit-dialog") as HTMLDialogElement;d?.showModal();return()=>{document.body.style.overflow=overflow;window.removeEventListener("keydown",handler);old?.focus();};},[]);
 return <dialog id="edit-dialog" aria-label={title} className="modal" onCancel={close}><div className="modal-head"><h2>{title}</h2><button type="button" className="icon-button" aria-label="Lukk" onClick={close}><X size={20}/></button></div>{children}</dialog>;
}
function SidebarNavigation({beta,children}:{beta:boolean;children:React.ReactNode}){return beta?<div className="beta-navigation-island">{children}</div>:<>{children}</>;}
export default function BudgetApp({publicSignup=false,beta=false,betaPreview=beta}:{publicSignup?:boolean;beta?:boolean;betaPreview?:boolean}={}){
 const [loanPlanning,setLoanPlanning]=useState<BudgetRecord|null>(null),[loanGroup,setLoanGroup]=useState<LoanPayment|null>(null);
 const [prefTab,showPref]=useState(0),[advance,showAdvance]=useState(""),[goal,setGoal]=useState<BudgetRecord|null>(null);

 const [profileOpen,setProfileOpen]=useState(false),[profileImage,setProfileImage]=useState<string|null>(null);
 const home=betaPreview?"/beta":"/";
 const mobileTabs=beta?([["overview","Oversikt",LayoutDashboard],["expense","Regninger",Receipt],["saving","Sparing",PiggyBank],["loan","Lån",Landmark]] as const):([["overview","Oversikt",LayoutDashboard],["loan","Lån",Landmark],["saving","Sparing",PiggyBank],["income","Inntekt",TrendingUp]] as const);
 const [saver,setSaver]=useState(0),[makeGoal,startGoal]=useState(false);function navigateTab(next:string){if(next!=="admin"){enableTools(false);openInbox(true)}setNotice("");setSaver(next==="plan"?2:0);setTab(next==="plan"?"saving":next);window.scrollTo({top:0,behavior:"instant"});}
 const [moreOpen,setMoreOpen]=useState(false); const [moreInstant,setMoreInstant]=useState(false);
 const moreTrigger=useRef<HTMLButtonElement>(null),moreMenu=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!moreOpen)return;
  const previousOverflow=document.body.style.overflow;
  document.body.style.overflow="hidden";
  moreMenu.current?.querySelector<HTMLButtonElement>("button")?.focus({preventScroll:true});
  const keyboard=(event:KeyboardEvent)=>{ if(beta)setMoreInstant(true);
   if(event.key==="Escape"||event.key==="Tab"){
    event.preventDefault();setMoreOpen(false);moreTrigger.current?.focus({preventScroll:true});return;
   }
   if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
   const buttons=Array.from(moreMenu.current?.querySelectorAll<HTMLButtonElement>("button")??[]);
   if(!buttons.length)return;
   event.preventDefault();const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
   const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:event.key==="ArrowDown"?(index+1)%buttons.length:(index-1+buttons.length)%buttons.length;
   buttons[next].focus({preventScroll:true});
  };
  const desktop=window.matchMedia("(min-width:721px)"),resize=()=>{if(desktop.matches)setMoreOpen(false);};
  document.addEventListener("keydown",keyboard);desktop.addEventListener("change",resize);
  return()=>{document.body.style.overflow=previousOverflow;document.removeEventListener("keydown",keyboard);desktop.removeEventListener("change",resize);};
 },[moreOpen]);

 const [user,setUser]=useState<User|null>(null),[data,setData]=useState<Data>(empty),[loading,setLoading]=useState(true),[tab,setTab]=useState("overview"),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const [adjustmentAccountId,setAdjustmentAccountId]=useState<string|undefined>();
 const [amountEditing,setAmountEditing]=useState<BudgetRecord|null>(null);
 const [editing,setEditing]=useState<BudgetRecord|null>(null),[newKind,setNewKind]=useState<BudgetRecord["kind"]|null>(null),[payment,setPayment]=useState<LoanPayment|null>(null);
 const [authMode,setAuthMode]=useState("login"),[invite,setInvite]=useState(""),[resetToken,setResetToken]=useState(""),[email,setEmail]=useState("");
 const [advanced,setAdvanced]=useState(""),[preview,setPreview]=useState<{records:number;occurrences:number;reconciliations:number}|null>(null),[csv,setCsv]=useState(""),[mapping,setMapping]=useState<Record<string,string>>({}),[csvRows,setCsvRows]=useState<BudgetRecord[]>([]),[csvWarnings,setCsvWarnings]=useState<string[]>([]);
 const [fundingPayment,setFundingPayment]=useState<NonNullable<typeof payment>|null>(null),[paymentStatus,setPaymentStatus]=useState("");
 const [selectedStart,setSelectedStart]=useState(""),[chooseKind,setChooseKind]=useState(false),[onboarding,setOnboarding]=useState<OnboardingState|null>(null),[planPicker,setPlanPicker]=useState(false),[planIncomeId,setPlanIncomeId]=useState("");
 async function load(){const r=await request("/api/budget");setUser(r.user);setData(r.data);setOnboarding(r.onboarding);return r.data as Data;}
 useEffect(()=>{const p=new URLSearchParams(location.hash.startsWith("#invite=")?location.hash.slice(1):location.search);setInvite(p.get("invite")??"");setEmail(p.get("email")??"");setResetToken(p.get("token")??"");if(p.has("invite"))setAuthMode("register");if(p.has("token"))setAuthMode("reset");if(p.has("invite")||p.has("token"))history.replaceState(null,"",home);fetch("/api/budget",{cache:"no-store"}).then(async r=>{if(r.status===401)return;if(!r.ok)throw Error("Kunne ikke laste budsjettet");const j=await r.json();setUser(j.user);setData(j.data);setOnboarding(j.onboarding);navigateTab(j.data.settings.defaultView);}).catch(e=>setError(e.message)).finally(()=>setLoading(false));if(!betaPreview&&"serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{});},[]);

 useEffect(()=>{if(!user)return;const onFocus=()=>{load().catch(()=>{setUser(null);setData(empty);setError("Økten er utløpt. Logg inn igjen.");});};window.addEventListener("focus",onFocus);return()=>window.removeEventListener("focus",onFocus);},[user?.email]);
 useEffect(()=>{if(!beta||!user){setProfileImage(null);return;}fetch("/api/profile-photo?meta=1",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>setProfileImage(j?.imageUrl??null)).catch(()=>{});},[beta,user?.email]);
 async function run(fn:()=>Promise<void>){setBusy(true);setError("");setNotice("");try{await fn();}catch(e){setError(e instanceof Error?e.message:"Noe gikk galt");}finally{setBusy(false);}}
 async function mutate(action:string,payload:unknown,confirmation?:string){await request("/api/budget",{action,payload,confirmation});await load();}
 function download(){const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="penge-"+today()+".json";a.click();URL.revokeObjectURL(url);}
 async function authenticate(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);await run(async()=>{
 if(authMode==="start"){await request("/api/registration",{email:f.get("email")});setNotice("Hvis adressen er ledig, får du en lenke på e-post. Den gjelder i 30 minutter. Har du konto fra før, kan du logge inn.");return;}
 if(authMode==="forgot"){await request("/api/auth/request-password-reset",{email:f.get("email"),redirectTo:location.origin+home});setNotice("Hvis e-post er konfigurert og kontoen finnes, får du en lenke for å velge nytt passord.");return;}
 if(authMode==="reset"){await request("/api/auth/reset-password",{token:resetToken,newPassword:f.get("password")});setAuthMode("login");setResetToken("");setNotice("Passordet er endret. Du kan logge inn.");return;}
 await request("/api/auth/"+(authMode==="register"?"sign-up/email":"sign-in/email"),{email:f.get("email"),password:f.get("password"),...(authMode==="register"?{name:f.get("name")}:{})},authMode==="register"?{"x-penge-invite":invite,"x-penge-terms":f.has("terms")?"2026-12-13-v1":"","x-penge-newsletter":f.has("news")?"yes":"no"}:{});
 await load();setInvite("");setAuthMode("login");
 });}
 const options=periodOptions(data.records,data.settings,selectedStart||today());
 const period=options.find(p=>p.start===selectedStart)??activePeriod(options,today());
 const presentPeriod=activePeriod(periodOptions(data.records,data.settings,today()),today());
 const duePeriod=(date:string)=>activePeriod(periodOptions(data.records,data.settings,date),date);
 const isFuturePayment=(date:string)=>duePeriod(date).start>presentPeriod.start;
 const fundingChoices=(date:string)=>{const due=duePeriod(date);return [presentPeriod,...periodOptions(data.records,data.settings,date)].filter((p,i,all)=>p.start>=presentPeriod.start&&p.start<=due.start&&all.findIndex(x=>x.start===p.start)===i).sort((a,b)=>a.start.localeCompare(b.start));};
 const fundingLabel=(start:string)=>new Date(start+"T12:00:00").toLocaleDateString("nb-NO",{month:"long",year:"numeric"})+" · lønning "+new Date(start+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"short"});
 function openPayment(p:NonNullable<typeof payment>){if(p.parts){setLoanGroup(p);setError("");return;}setPayment(p);setPaymentStatus(p.status);setError("");}
 async function finishPayment(p:NonNullable<typeof payment>,fundingPeriodStart?:string){
  if(p.parts){const pending=p.parts.filter(part=>part.status!=="paid"||part.remaining);if(!pending.length)return;await mutate("loan-payments",{items:pending.map(part=>{const old=data.occurrences.find(o=>o.recordId===part.recordId&&o.date===part.date);const funding=fundingPeriodStart??old?.fundingPeriodStart;return {recordId:part.recordId,date:part.date,status:"paid",actual:Math.max(part.amount,part.expected,old?.actual??0),expected:old?.expected,paidDate:today(),notes:old?.notes??"",...(funding?{fundingPeriodStart:funding}:{})};})});return;}
  const old=data.occurrences.find(o=>o.recordId===p.recordId&&o.date===p.date);
  const funding=fundingPeriodStart??old?.fundingPeriodStart;
  await mutate("occurrence",{recordId:p.recordId,date:p.date,status:"paid",actual:Math.max(p.amount,p.kind==="loan"?p.expected:0,old?.actual??0),expected:old?.expected,paidDate:today(),notes:old?.notes??"",...(funding?{fundingPeriodStart:funding}:{})});
 }
 function markPaid(p:NonNullable<typeof payment>){setError("");if(isFuturePayment(p.date)){setFundingPayment(p);return;}run(()=>finishPayment(p));}

 const month=period.start.slice(0,7);
 const current=periodBudget(data.records,data.occurrences,period,data.settings);
 const salary=primaryIncome(data.records,data.settings);
 const selectedIndex=options.findIndex(p=>p.start===period.start);
 const shortfall=current.free<0?current:null;
 const upcoming=loanPaymentRows(current.payments.filter(p=>p.kind!=="income"),data.records);
 const navigation=user?.isAdmin?[...tabs,["admin","Administrasjon",ShieldCheck] as const]:tabs;
 const openPlanPicker=()=>{setPlanIncomeId(salary?.id??"");setPlanPicker(true);};
 const futurePeriods=advance?periodOptions(data.records,data.settings,today()).filter(p=>p.start>presentPeriod.start):[];
 const chosen=futurePeriods.find(p=>p.start===advance)??futurePeriods[0];
 const early=chosen?loanPaymentRows(periodBudget(data.records,data.occurrences,chosen,data.settings).payments.filter(p=>p.kind!=="income"&&p.kind!=="saving"&&!p.fundingOnly),data.records).filter(p=>p.status==="planned"&&p.amount>0):[];

 const closeEditor=()=>{setEditing(null);setNewKind(null);setAdjustmentAccountId(undefined);};

 const [actions,chooseAccount]=useState<BudgetRecord|null>(null);
 const [adminInbox,openInbox]=useState(true),[openedTools,enableTools]=useState(false);
 const pageRef=useRef<HTMLDivElement>(null),lastPage=useRef(""),lastTime=useRef(0);
 const screen=tab==="settings"?prefTab:tab==="saving"?saver:tab==="admin"?Number(adminInbox):0;
 const ready=!loading&&!!user&&(!onboarding||onboarding.completed);
 useLayoutEffect(()=>{
  const page=pageRef.current;
  if(!page||!ready)return;
  const sub=lastPage.current===tab,now=performance.now(),quick=now-lastTime.current<210;
  lastPage.current=tab;lastTime.current=now;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches||!page.animate)return;
  const nodes=Array.from(page.children).flatMap(n=>n.classList.contains("fj-settings")?Array.from(n.children):[n]).filter(el=>!el.hasAttribute("hidden")&&!el.matches("footer,.alert,.fj-tabs")&&(!sub||!el.classList.contains("page-heading"))).slice(0,5);
  const animations=nodes.map((node,i)=>node.animate([
   {opacity:quick ? .8 : .38,transform:"translate3d(0,"+(quick?3:sub?6:i===0?5:11)+"px,0)"},
   {opacity:1,transform:"translate3d(0,0,0)"}
  ],{duration:quick?135:sub?200:275,delay:quick?0:Math.min(i,3)*32,fill:"backwards",easing:"cubic-bezier(.2,.85,.25,1)"}));
  return()=>animations.forEach(anim=>anim.cancel());
 },[tab,screen,ready]);
 const savingCards=(compact:boolean)=>{
 const accounts=data.records.filter(r=>r.kind==="account");
 const owners=new Map(data.records.filter(r=>r.kind==="saving").map(r=>[r.id,r.accountId]));
 const groups=new Map<string,LoanPayment[]>();
 const ids=new Set(accounts.map(a=>a.id));
 for(const p of upcoming.filter(p=>p.kind==="saving")){
  const id=owners.get(p.recordId);const key=id&&ids.has(id)?id:"";
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key)!.push(p);
 }
 const transfers=(id:string)=><div className="beta-payment-list">{groups.get(id)?.map(p=>p.status==="skipped"?<button key={p.recordId+p.date} className="fj-event-label" onClick={()=>openPayment(p)}>{p.title} · Hoppet over {dayLabel(p.date)} <Pencil size={14}/></button>:<PaymentRow key={p.recordId+p.date} p={p} open={()=>openPayment(p)} pay={()=>markPaid(p)} busy={busy}/>)}</div>
 return <div className="fj-combined">
 {accounts.map(a=>{
  const balance=savingsBalance(a,data.records,data.occurrences,today()),amount=a.goalAmount;
  const pct=amount?Math.max(0,Math.min(100,100*balance/amount)):0;
  const events=groups.get(a.id!)??[];
    if(compact)return <article key={a.id} className="fj-snapshot" aria-label={a.title}>
     <div className="fj-snapshot-title"><span className="item-icon"><PiggyBank size={20}/></span><div><h3>{a.title}</h3>
      {!events.length&&<small>Ingen overføring denne perioden</small>}
      {events.map(p=>{
       const skipped=p.status==="skipped",paid=p.status==="paid",due=dayLabel(p.date),paidOn=paid?data.occurrences.find(o=>o.recordId===p.recordId&&o.date===p.date)?.paidDate:undefined;
       return <div className="fj-event" key={p.recordId+p.date}>
       <button className="fj-event-label" onClick={()=>openPayment(p)} aria-label={"Endre overføring: "+p.title+" "+due}>
       {skipped?"Hoppet over innbetalingen "+due:paid?formatNok(p.amount)+" overført"+(paidOn?" "+dayLabel(paidOn):""):"Planlagt "+due+" · "+formatNok(p.amount)} <Pencil size={13}/></button>
       {!paid&&!skipped&&p.amount>0&&<button className="fj-mark" disabled={busy} onClick={()=>markPaid(p)} aria-label={"Marker som overført: "+p.title}><CheckCircle2 size={15}/>Marker overført</button>}
       </div>
      })}
     </div><div className="fj-total"><small>Saldo nå</small><strong>{formatNok(balance)}</strong></div>
     <button className="icon-button fj-options" aria-label={"Valg for "+a.title} onClick={()=>chooseAccount(a)}><MoreHorizontal size={20}/></button></div>
     {!!amount&&<div className="fj-goalline"><div className="fj-track" role="progressbar" aria-label={a.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(pct)}><i style={{transform:"scaleX("+pct/100+")"}}/></div><small>{balance>=amount?"Målet er nådd":formatNok(amount-balance)+" igjen til målet på "+formatNok(amount)}</small></div>}
    </article>
    return <article key={a.id} className="fj-saving" aria-label={a.title}>
   <div className="fj-account-head"><span className="item-icon"><PiggyBank size={20}/></span><h3>{a.title}</h3>
   <button className="icon-button fj-options" aria-label={"Valg for "+a.title} onClick={()=>chooseAccount(a)}><MoreHorizontal size={21}/></button></div>
   <div className="fj-balance"><strong>{formatNok(balance)}</strong> {amount?"av "+formatNok(amount):"spart"}</div>
   {!!amount&&<><div className="fj-track" role="progressbar" aria-label={a.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(pct)}><i style={{transform:"scaleX("+pct/100+")"}}/></div>
   <div className="fj-remainder"><span>{balance>=amount?"Målet er nådd":formatNok(amount-balance)+" igjen"}{a.target?" · "+dayLabel(a.target,true):""}</span><b>{Math.floor(pct)} %</b></div></>}
   {groups.has(a.id!)&&<div className="fj-transfer"><small>Denne lønnsperioden</small>{transfers(a.id!)}</div>}
   {!amount&&<button className="fj-setgoal" onClick={()=>{setError("");setGoal(a)}}><Target size={16}/>Sett mål</button>}
  </article>
 })}
 {groups.has("")&&<article className="fj-saving"><h3>Andre overføringer</h3>{transfers("")}</article>}
 {!accounts.length&&<p>Velg hva du vil spare til og hvor mye du allerede har spart.</p>}
 {!accounts.length&&<button className="secondary fj-new" onClick={()=>{setError("");startGoal(true)}}><Plus size={16}/>Nytt sparemål</button>}
 </div>
 };
 if(loading)return <main className="splash fj-splash"><h1>Penge<span className="brand-dot">.</span></h1><p>Laster oversikten din …</p></main>;
 if(!user)return <main className="auth-page"><section className="auth-form">{betaPreview&&<div className="beta-auth-label"><span className="beta-badge">BETA</span><a className="beta-exit" href="/">Til vanlig Penge <ArrowUpRight size={14}/></a></div>}<div className="mobile-brand brand">Penge<span className="brand-dot">.</span></div><h1>{authMode==="start"?"Opprett gratis konto":authMode==="register"?"Opprett konto":authMode==="forgot"?"Glemt passord?":authMode==="reset"?"Velg nytt passord":"Logg inn"}</h1>{error&&<div className="alert error" role="alert">{error}</div>}{notice&&<div className="alert" role="status">{notice}</div>}<form key={authMode} onSubmit={authenticate}>
 {authMode==="start"&&<p>Vi sender deg en lenke for å bekrefte adressen din. Deretter velger du passord.</p>}
 {authMode==="register"&&<Field label="Navn"><input name="name" required maxLength={120} autoComplete="name"/></Field>}
 {authMode!=="reset"&&<Field label="E-post"><input type="email" name="email" value={email} readOnly={authMode==="register"&&!!email&&invite.length===64} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></Field>}
 {authMode!=="start"&&authMode!=="forgot"&&<Field label="Passord" hint={authMode!=="login"?"Minst 12 tegn. Bruk et unikt passord.":undefined}><input name="password" type="password" required minLength={authMode==="login"?1:12} maxLength={128} autoComplete={authMode==="login"?"current-password":"new-password"}/></Field>}
 {authMode==="register"&&<><label className="check-label"><input type="checkbox" name="terms" required/><span>Jeg godtar <a href="/terms" target="_blank" rel="noopener">bruksvilkårene</a> og har lest <a href="/privacy" target="_blank" rel="noopener">personvernerklæringen</a>.</span></label>
 <label className="check-label"><input type="checkbox" name="news"/><span>Jeg vil ha nyhetsbrev om Penge på e-post (valgfritt). Jeg kan melde meg av når som helst.</span></label></>}
  <button className="primary full" disabled={busy}>{busy?"Vent litt …":authMode==="start"?"Send bekreftelseslenke":authMode==="register"?"Opprett konto":authMode==="forgot"?"Send tilbakestillingslenke":authMode==="reset"?"Endre passord":"Logg inn"}<ArrowRight size={17}/></button>
 </form>{publicSignup&&authMode==="login"&&<button className="secondary full" style={{marginTop:12}} onClick={()=>{setNotice("");setError("");setAuthMode("start")}}>Opprett gratis konto</button>}<button className="text-button" onClick={()=>{setNotice("");setAuthMode(authMode==="login"?"forgot":"login");setError("");}}>{authMode==="login"?"Glemt passord?":"Tilbake til innlogging"}</button><div className="auth-footer"><ShieldCheck size={16}/><Link href="/terms">Vilkår</Link> · <Link href="/privacy">Personvern</Link></div><div className="auth-service-credit"><ServiceCredit/></div></section></main>;
 if(onboarding&&!onboarding.completed)return <FjordProvider base={data.settings.theme}><Onboarding initial={onboarding} done={async()=>{await load();navigateTab("overview");setSelectedStart("");setNotice("Budsjettet er klart.");}} logout={async()=>{await request("/api/auth/sign-out",{});setUser(null);setData(empty);setOnboarding(null);}}/></FjordProvider>;
 return <FjordProvider base={data.settings.theme}><div className="app-shell"><aside className="sidebar"><SidebarNavigation beta={beta}><a className="brand" href={home}>Penge<span className="brand-dot">.</span></a><span className="nav-caption">DITT BUDSJETT</span><nav aria-label="Hovedmeny">{navigation.map(([key,title,Icon])=><button key={key} className={tab===key?"nav-item active":"nav-item"} aria-current={tab===key?"page":undefined} onClick={()=>navigateTab(key)}><Icon size={19}/>{title}</button>)}</nav></SidebarNavigation><div className="profile">{beta?<button className="beta-profile-trigger" aria-label="Rediger profilen din" onClick={()=>setProfileOpen(true)}><span className="avatar">{profileImage?<img src={profileImage} alt=""/>:user.name.slice(0,1).toUpperCase()}</span><span><strong>{user.name}</strong><small>Se og rediger profil</small></span></button>:<><span className="avatar">{user.name.slice(0,1).toUpperCase()}</span><span><strong>{user.name}</strong><small>{beta?"Beta · samme budsjett":"Personlig budsjett"}</small></span></>}<button className="icon-button" aria-label="Logg ut" onClick={()=>run(async()=>{await request("/api/auth/sign-out",{});setUser(null);setData(empty);setAdvanced("");setCsv("");setEditing(null);setPayment(null);})}><LogOut size={17}/></button></div></aside>
 <main className="main" inert={moreOpen}><header className="topbar">{beta&&<a className="brand beta-mobile-brand" href={home}>Penge<span className="brand-dot">.</span></a>}<span className="breadcrumb">Mitt budsjett <span>/</span> {(navigation.find(t=>t[0]===tab)?.[1]??"Mer")}</span><div className="top-actions">{betaPreview&&<><span className="beta-badge">BETA</span><a className="beta-exit" href="/">Vanlig Penge <ArrowUpRight size={14}/></a></>}{beta?<button className="beta-profile-top" aria-label="Rediger profilen din" onClick={()=>setProfileOpen(true)}><span className="avatar beta-mobile-avatar">{profileImage?<img src={profileImage} alt=""/>:user.name.slice(0,1).toUpperCase()}</span></button>:<button className="icon-button" aria-label="Innstillinger" onClick={()=>navigateTab("settings")}><Settings size={19}/></button>}</div></header><div className="page-content" ref={pageRef}>
 <div className="page-heading"><div><h1>{tab==="overview"?<><span className="fj-word">Hei, </span>{" "}<span className="fj-word">{user.name.trim().split(/\s+/)[0]}.</span></>:navigation.find(t=>t[0]===tab)?.[1]??"Mer"}</h1></div><div className="heading-actions">{!["settings","admin","jobs","feedback"].includes(tab)&&<div className="period-switch fj-period"><button className="icon-button" aria-label="Forrige lønning" disabled={selectedIndex===0} onClick={()=>setSelectedStart(options[selectedIndex-1].start)}><ChevronLeft size={17}/></button><label className="sr-only" htmlFor="pay-period">Velg lønningsperiode</label><select id="pay-period" value={period.start} onChange={e=>setSelectedStart(e.target.value)}>{options.map(p=><option key={p.start} value={p.start} title="Fra lønningsdag til neste lønningsdag" aria-label={dayLabel(p.start,true)+" til "+dayLabel(p.nextStart,true)}>{new Date(p.start+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"short"})} – {new Date(p.nextStart+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"short",year:"numeric"})}</option>)}</select><button className="icon-button" aria-label="Neste lønning" disabled={selectedIndex===options.length-1} onClick={()=>setSelectedStart(options[selectedIndex+1].start)}><ChevronRight size={17}/></button></div>}{!["settings","forecast","admin","jobs","feedback"].includes(tab)&&<button className="primary" onClick={()=>{if(tab==="saving"){setError("");if(saver===2)setNewKind("plan");else if(saver===1&&data.records.some(a=>a.kind==="account"))setNewKind("saving");else startGoal(true);return}if(tab==="overview"){setChooseKind(true);return;}setNewKind(tab==="income"?"income":tab==="subscription"?"subscription":tab==="saving"?"account":tab==="plan"?"plan":tab==="loan"?"loan":"expense");}}><Plus size={17}/>{tab==="saving"?(saver===2?"Nytt kjøp":saver===1&&data.records.some(a=>a.kind==="account")?"Ny overføring":"Nytt sparemål"):"Legg til"}</button>}</div></div>
 {error&&<div className="alert error" role="alert">{error}<button className="icon-button" onClick={()=>setError("")} aria-label="Lukk melding"><X size={16}/></button></div>}{notice&&<div className="alert" role="status">{notice}</div>}
 {tab==="jobs"&&<JobTracker/>}
 {beta&&tab==="overview"&&<BetaOverview future={period.start>presentPeriod.start} ahead={()=>{setError("");showAdvance(period.start>presentPeriod.start?period.start:presentPeriod.nextStart)}} accounts={savingCards(true)} key={period.start} result={{...current,payments:upcoming}} period={period} navigate={navigateTab} add={()=>setNewKind("expense")} payments={rows=><>{rows.map(p=><PaymentRow key={p.recordId+p.date} p={p} open={()=>openPayment(p)} pay={()=>markPaid(p)} busy={busy}/>)}</>}/>}
 {!beta&&tab==="overview"&&<>
 {salary&&period.nextStart<=salary.start&&<div className="alert">Første registrerte lønning er {salary.start}. Denne perioden viser bare inntekter og utgifter du har lagt inn. Vil du ha med tidligere lønn, endrer du første lønningsdato under Inntekt.</div>}<section className="summary-grid"><div className={"hero-card "+(current.free<0?"negative":"")}><div className="hero-top"><span className="eyebrow">TIL OVERS AV LØNNINGEN</span><span className="hero-icon"><Wallet size={22}/></span></div><div className="hero-value">{formatNok(current.free)}</div><p>Til hverdagen frem til {new Date(period.end+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"long"})}, etter det du har satt opp.</p><div className="hero-bottom"><span className="status-pill"><span/>{current.free<0?"Budsjettet trenger litt oppmerksomhet":"Rom for hverdagen"}</span><button onClick={()=>navigateTab("forecast")}>Se fordeling <ArrowUpRight size={15}/></button></div></div></section>
 <section className="card"><div className="section-heading"><div><h2>Betalinger for denne lønningen</h2><p>Marker betalinger som betalt her. Velg en annen lønningsperiode for å se eller betale kommende forfall.</p></div></div>{upcoming.length?upcoming.map(p=><PaymentRow key={p.recordId+p.date} p={p} open={()=>openPayment(p)} pay={()=>markPaid(p)} busy={busy}/>):<div className="empty-inline"><Receipt size={22}/><span>Ingen utgifter er registrert i denne perioden. Legg til regninger, abonnementer, lån eller sparing for å fordele lønna.</span><button className="text-button" onClick={()=>setNewKind("expense")}>Legg til en betaling</button></div>}</section>
 {shortfall&&<div className="outlook warning"><ChartNoAxesCombined size={21}/><div><strong>Lønna dekker ikke alt i denne perioden</strong><p>Planlagte forpliktelser overstiger inntektene med {formatNok(-shortfall.free)}. Se over planer og sparing.</p></div></div>}

 </>}
 {["income","expense","subscription"].includes(tab)&&<><HelpCard kind={tab}/><section className="card"><div className="section-heading"><div><h2>{tab==="income"?"Inntektskilder":tab==="subscription"?"Dine abonnementer":"Faste og engangsbetalinger"}</h2></div>{tab==="expense"&&<button className="secondary" onClick={()=>setNewKind("oneoff")}><Plus size={16}/>Engangsutgift</button>}</div><RecordList rows={data.records.filter(r=>r.kind===tab||(tab==="expense"&&r.kind==="oneoff"))} edit={setEditing} changeAmount={r=>{setError("");setAmountEditing(r);}} asOf={period.start}/></section></>}
 {tab==="saving"&&<>
 <div className="fj-tabs sav-tabs" role="group" aria-label="Sparing">{["Sparemål","Overføringer","Kjøpsplaner"].map((n,i)=><button key={n} aria-pressed={saver===i} onClick={()=>setSaver(i)}>{n}</button>)}</div>
 {saver===0&&<div className="fj-accounts beta-payments">{savingCards(false)}</div>}
 {saver===1&&upcoming.some(p=>p.kind==="saving")&&<section className="card beta-payments fj-pay"><h2>Overføringer denne lønnsperioden</h2><div className="beta-payment-list">{upcoming.filter(p=>p.kind==="saving").map(p=><PaymentRow key={p.recordId+p.date} p={p} open={()=>openPayment(p)} pay={()=>markPaid(p)} busy={busy}/>)}</div></section>}
 {saver===1&&<section className="card"><h2>Spareavtaler og saldojusteringer</h2><p>Marker overføringen når du har flyttet pengene i banken.</p><RecordList rows={data.records.filter(r=>r.kind==="saving"||r.kind==="adjustment")} edit={setEditing} changeAmount={r=>{setError("");setAmountEditing(r);}} asOf={period.start}/></section>}</>}

 {tab==="saving"&&saver===2&&<><p className="fj-hint">Fordel kostnaden for et kommende kjøp på én eller flere lønninger. Beløpet settes av i budsjettet.</p><div className="plans-grid">{data.records.filter(r=>r.kind==="plan").map(p=><button className="card plan-card" key={p.id} onClick={()=>setEditing(p)}><div className="section-heading"><span className="item-icon green"><Flag/></span><span className="tag">{p.state==="active"?"På vei":p.state==="completed"?"Fullført":p.state==="cancelled"?"Avbrutt":"Arkivert"}</span></div><h2>{p.title}</h2><p>{p.target&&new Date(p.target+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"long",year:"numeric"})}</p><strong className="account-value">{formatNok(p.amount)}</strong><progress max={p.amount||1} value={p.reserved}/><div className="plan-meta"><span>{formatNok(p.reserved)} allerede satt av</span><span>{p.priority==="high"?"Høy prioritet":p.priority==="low"?"Lav prioritet":"Normal prioritet"}</span></div></button>)}</div>{!data.records.some(r=>r.kind==="plan")&&<div className="card empty-large"><Flag size={42}/><h2>Ingen planlagte kjøp</h2><button className="primary" onClick={()=>setNewKind("plan")}><Plus size={17}/>Planlegg kjøp</button></div>}<details className="help-card"><summary>Om avsetninger og prioritet</summary><p>Allerede reserverte penger trekkes ikke på nytt. Planlagte avsetninger er anslag; kontroller reell saldo før kjøp. Prioritet fordeler ikke penger automatisk.</p></details></>}
 {tab==="loan"&&<><HelpCard kind="loan"/><section className="card"><div className="section-heading"><div><h2>Dine lån</h2></div><span className="tag">{formatNok(current.payments.filter(p=>p.kind==="loan").reduce((sum,p)=>sum+(p.budgetAmount??p.amount),0))} i perioden</span></div><RecordList rows={data.records.filter(r=>r.kind==="loan"&&!r.loanParentId)} edit={setEditing} changeAmount={r=>{setError("");setAmountEditing(r);}} asOf={period.start}/></section></>}
 {tab==="forecast"&&<><Distribution result={current} period={period}/><section className="card"><h2>Postene bak fordelingen</h2>{loanPaymentRows(current.payments,data.records).map(p=><PaymentRow key={p.recordId+p.date} p={p} readOnly open={()=>openPayment(p)} pay={()=>markPaid(p)} busy={busy}/>)}{!current.payments.length&&<p className="muted">Ingen poster i denne perioden. Legg til inntekt og utgifter, og sjekk datoene deres.</p>}</section></>}
 {tab==="feedback"&&<Feedback/>}
 {tab==="admin"&&user.isAdmin&&<><div className="fj-tabs" role="group" aria-label="Administrasjon"><button aria-pressed={adminInbox} onClick={()=>openInbox(true)}>Tilbakemeldinger</button><button aria-pressed={!adminInbox} onClick={()=>{enableTools(true);openInbox(false)}}>Brukere og e-post</button></div><div hidden={!adminInbox}>{adminInbox&&<FeedbackInbox/>}</div>{openedTools&&<div hidden={adminInbox}><AdminPanel/></div>}</>}
{tab==="settings"&&<div className="fj-settings">
<div className="fj-tabs" role="group" aria-label="Innstillingskategorier">{([["Utseende",Palette],["Budsjett",CalendarDays],["Konto",UserRound],["E-post",Mail],["Data",Database]] as const).map(([n,Icon],i)=><button key={n} aria-pressed={prefTab===i} onClick={()=>showPref(i)}><Icon size={18}/>{n}</button>)}</div>
<div className="fj-panel" hidden={prefTab!==0}><section className="card fj-stylecard"><h2>Utseende</h2><Appearance/></section></div>
<div className="fj-panel" hidden={prefTab!==1}><section className="card"><h2>Budsjett</h2><Field label="Startside"><select value={data.settings.defaultView} onChange={e=>run(()=>mutate("settings",{...data.settings,defaultView:e.target.value}))}><option value="overview">Oversikt</option><option value="forecast">Fordeling av lønningen</option></select></Field><details className="usage-help"><summary>Legg til på iPhone</summary><p>Åpne i Safari, trykk Del og «Legg til på Hjem-skjerm».</p></details></section> <details className="card settings-section"><summary>Lønningsplan</summary><p>Periodene følger {salary?salary.title:"en fast inntekt du velger"}. Hver lønning starter med 0 kr. Andre inntekter og alle forfall i perioden tas med.</p><button className="secondary" onClick={openPlanPicker}>Endre lønningsplan</button><p className="muted">Du kan legge til et bekreftet restbeløp nedenfor.</p></details> <CarryForm key={period.start} period={period} settings={data.settings} busy={busy} save={settings=>run(()=>mutate("settings",settings))}/></div>
<div className="fj-panel" hidden={prefTab!==2}> <details className="card settings-section"><summary>Profil</summary><p>{user.email}</p><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(async()=>{await request("/api/auth/update-user",{name:f.get("name")});await load();setNotice("Navnet er oppdatert.");});}}><Field label="Navn"><input name="name" required defaultValue={user.name} maxLength={120}/></Field><button className="secondary" disabled={busy}>Lagre navn</button></form><form onSubmit={e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form);run(async()=>{await request("/api/auth/change-email",{newEmail:f.get("email"),currentPassword:f.get("password"),callbackURL:home});form.reset();setNotice("Bekreft den nye adressen via lenken du får på e-post.");});}}><Field label="Ny e-postadresse"><input name="email" type="email" required autoComplete="email"/></Field><Field label="Bekreft med nåværende passord"><input name="password" type="password" required autoComplete="current-password"/></Field><button className="secondary" disabled={busy}>Be om e-postendring</button></form></details> <details className="card settings-section"><summary>Endre passord</summary><p>Andre innlogginger avsluttes når passordet endres.</p><form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const f=new FormData(form);run(async()=>{await request("/api/auth/change-password",{currentPassword:f.get("current"),newPassword:f.get("new"),revokeOtherSessions:true});form.reset();setNotice("Passordet er endret.");});}}><Field label="Nåværende passord"><input name="current" type="password" required autoComplete="current-password"/></Field><Field label="Nytt passord"><input name="new" type="password" required minLength={12} maxLength={128} autoComplete="new-password"/></Field><button className="secondary" disabled={busy}>Endre passord</button></form></details> <details className="card danger-zone settings-section"><summary>Slett konto</summary><p>Alle dine budsjettdata og innlogginger slettes fra den aktive databasen. Krypterte sikkerhetskopier kan beholdes til de utløper. Dette kan ikke angres.</p><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(!confirm("Slette kontoen og alle aktive data permanent?"))return;run(async()=>{await request("/api/auth/delete-user",{password:f.get("password")},{"x-confirm-delete":"DELETE"});setUser(null);setData(empty);setAdvanced("");setCsv("");setNotice("Kontoen er slettet.");});}}><Field label="Bekreft med passord"><input type="password" name="password" required autoComplete="current-password"/></Field><button className="danger" disabled={busy}>Slett kontoen min</button></form></details></div>
<div className="fj-panel" hidden={prefTab!==3}><EmailPreferences/>{publicSignup&&<InviteFriend/>}</div>
<div className="fj-panel" hidden={prefTab!==4}> <details className="card settings-section"><summary>Eksport og avansert redigering</summary><div className="section-heading"><div><p>En versjonert JSON-eksport inneholder budsjettet ditt, betalingsstatus og innstillinger. Oppbevar den trygt.</p></div><button className="secondary" onClick={download}><Download size={16}/>Eksporter JSON</button></div><div className="inline-actions"><label className="secondary file-button"><Upload size={16}/>Åpne JSON<input type="file" accept=".json,application/json" onChange={e=>run(async()=>{const file=e.target.files?.[0];if(!file)return;if(file.size>2_000_000)throw Error("Filen er for stor");setAdvanced(await file.text());setPreview(null);})}/></label><button className="secondary" onClick={()=>{setAdvanced(JSON.stringify(data,null,2));setPreview(null);}}>Åpne avansert redigering</button></div>
 {advanced&&<><p className="muted">Beløp i JSON er heltall i øre. Tabellen og JSON-feltet redigerer samme utkast. Endringer lagres først etter validering og bekreftelse.</p><AdvancedTable text={advanced} change={s=>{setAdvanced(s);setPreview(null);}}/><Field label="JSON-utkast"><textarea className="code-input" rows={12} value={advanced} onChange={e=>{setAdvanced(e.target.value);setPreview(null);}}/></Field><div className="inline-actions"><button className="secondary" disabled={busy} onClick={()=>run(async()=>{setPreview(await request("/api/budget",{action:"preview",payload:JSON.parse(advanced)}));})}>Valider og forhåndsvis</button><button className="text-button" onClick={()=>{setAdvanced("");setPreview(null);}}>Lukk utkast</button></div>{preview&&<div className="import-preview"><h3>Dette erstatter hele budsjettet ditt</h3><p>{preview.records} poster · {preview.occurrences} betalingsstatuser · {preview.reconciliations} avstemminger</p><p>Last ned en eksport først. Nye interne ID-er opprettes ved import.</p><button className="danger" disabled={busy} onClick={()=>{const answer=prompt("Skriv ERSTATT for å erstatte alle dine budsjettdata.");if(answer==="ERSTATT")run(async()=>{await mutate("replace",JSON.parse(advanced),answer);setAdvanced("");setPreview(null);setNotice("Budsjettet er oppdatert.");});}}>Bekreft og erstatt</button></div>}</>}
 </details>
 <details className="card settings-section"><summary>Importer fra regneark</summary><p>Eksporter arket som CSV. Velg kolonner, og gjennomgå resultatet før lagring. XLSX må først eksporteres til CSV.</p><label className="secondary file-button"><Upload size={16}/>Åpne CSV<input type="file" accept=".csv,text/csv" onChange={e=>run(async()=>{const file=e.target.files?.[0];if(!file)return;if(file.size>1_000_000)throw Error("Filen er for stor");const text=await file.text();setCsv(text);setCsvRows([]);const header=text.replace(/^\uFEFF/,"").split(/\r?\n/)[0];const columns=header.split(header.includes(";")?";":",").map(s=>s.replace(/^"|"$/g,""));setMapping(Object.fromEntries(columns.map(c=>[c,c.toLowerCase().includes("måned")?"month":c.toLowerCase().includes("alt annet")?"leftover":"ignore"])));})}/></label>
 {csv&&<><div className="mapping-grid">{Object.keys(mapping).map(c=><Field key={c} label={c}><select value={mapping[c]} onChange={e=>{setMapping({...mapping,[c]:e.target.value});setCsvRows([]);}}>{[["ignore","Ikke importer"],["month","Måned"],["income","Inntekt"],["expense","Utgift"],["saving","Sparing"],["leftover","Til overs (ikke utgift)"]].map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></Field>)}</div><button className="secondary" disabled={busy} onClick={()=>run(async()=>{const result=await request("/api/import-csv",{csv,year:Number(month.slice(0,4)),mapping});setCsvRows(result.records);setCsvWarnings(result.warnings);})}>Forhåndsvis CSV</button></>}
 {csvRows.length>0&&<div className="import-preview">{csvWarnings.map(w=><p key={w}>{w}</p>)}<div className="table-scroll"><table><thead><tr><th>Navn</th><th>Dato</th><th>Type</th><th>Beløp</th></tr></thead><tbody>{csvRows.map(r=><tr key={r.id}><td>{r.title}</td><td>{r.start}</td><td>{r.kind}</td><td>{formatNok(r.amount)}</td></tr>)}</tbody></table></div><button className="primary" disabled={busy} onClick={()=>run(async()=>{
 const latest=await load();const candidates=csvRows.filter(r=>r.kind!=="account");
 const duplicate=candidates.some(r=>latest.records.some(old=>old.kind===r.kind&&old.title===r.title&&old.start===r.start));
 if(duplicate)throw Error("Importen inneholder poster som allerede finnes. Fjern duplikater før import.");
 if(!confirm("Legg til "+csvRows.length+" poster? Betalingsstatus må bekreftes manuelt."))return;
 await mutate("replace",{...latest,records:[...latest.records,...csvRows]},"ERSTATT");setCsvRows([]);setCsv("");setNotice("CSV-data er importert.");
 })}>Bekreft import</button></div>}
 </details></div></div>}




















 <footer className="page-footer"><ServiceCredit/><Link href="/privacy">Personvern</Link><Link href="/terms">Vilkår</Link></footer></div></main>
 <nav className="mobile-dock" aria-label="Mobilmeny"><div className="bottom-nav">{beta&&<span className="beta-nav-selection" aria-hidden="true" style={{transform:`translateX(${Math.max(0,mobileTabs.findIndex(t=>t[0]===tab))*100}%)`,opacity:mobileTabs.some(t=>t[0]===tab)?1:0}}/>}{mobileTabs.map(([key,label,Icon])=><button key={key} className={tab===key?"active":""} aria-current={tab===key?"page":undefined} onClick={()=>{setMoreOpen(false);navigateTab(key);}}><Icon size={21}/><span>{label}</span></button>)}</div><button ref={moreTrigger} className={"mobile-more-trigger"+(moreOpen?" is-open":"")} aria-label="Mer" aria-haspopup="menu" aria-expanded={moreOpen} aria-controls={moreOpen?"mobile-more-menu":undefined} data-instant={beta&&moreInstant} onClick={event=>{if(beta)setMoreInstant(event.detail===0);setMoreOpen(value=>!value);}}>{beta?<span className="beta-more-symbol"><MoreHorizontal className="beta-more-dots" size={23}/><X className="beta-more-close" size={23}/></span>:<MoreHorizontal size={23}/>}<span>Mer</span></button></nav>
 {(moreOpen||beta)&&<>{(moreOpen||beta)&&<button className={"mobile-menu-backdrop"+(beta&&moreOpen?" is-open":"")} inert={beta&&!moreOpen} aria-hidden={beta&&!moreOpen?true:undefined} tabIndex={-1} aria-label="Lukk Mer-menyen" onClick={event=>{if(beta)setMoreInstant(event.detail===0);setMoreOpen(false);moreTrigger.current?.focus({preventScroll:true});}}/>}<div ref={moreMenu} id="mobile-more-menu" inert={beta&&!moreOpen} aria-hidden={beta&&!moreOpen?true:undefined} data-instant={beta&&moreInstant} className={"mobile-menu card"+(beta?" beta-more-panel"+(moreOpen?" is-open":""):"")} role="menu" aria-label="Flere sider">{navigation.filter(([key])=>!mobileTabs.some(item=>item[0]===key)).map(([key,label,Icon])=><button role="menuitem" tabIndex={-1} className={"nav-item"+(tab===key?" active":"")} key={key} aria-current={tab===key?"page":undefined} onClick={event=>{if(beta)setMoreInstant(event.detail===0);setMoreOpen(false);navigateTab(key);if(event.detail===0)moreTrigger.current?.focus({preventScroll:true});}}><Icon size={20}/>{label}</button>)}{beta&&<button role="menuitem" tabIndex={-1} className="nav-item" onClick={()=>{setMoreOpen(false);setProfileOpen(true);}}><Settings size={20}/>Profil</button>}<button role="menuitem" tabIndex={-1} className="nav-item mobile-menu-logout" onClick={()=>run(async()=>{await request("/api/auth/sign-out",{});setMoreOpen(false);setUser(null);setData(empty);})}><LogOut size={20}/>Logg ut</button></div></>}
 {beta&&profileOpen&&<Modal title="Profilen din" close={()=>setProfileOpen(false)}><ProfileEditor home={home} user={user} imageUrl={profileImage} photoChanged={setProfileImage} changed={async()=>{await load();}}/></Modal>}
 {loanPlanning&&<Modal title={"Betalingsplan · "+loanPlanning.title} close={()=>setLoanPlanning(null)}><LoanPlanEditor loan={loanPlanning} records={data.records} occurrences={data.occurrences} reference={period.start} busy={busy} error={error} close={()=>setLoanPlanning(null)} save={input=>run(async()=>{await mutate("loan-plan",input);setLoanPlanning(null);setNotice("Betalingsplanen er lagret.");})}/></Modal>}
 {loanGroup&&<Modal title={loanGroup.title} close={()=>setLoanGroup(null)}><div className="loan-plan-group"><p>Samlet betaling består av minstetrekk og ekstra betaling. Du kan følge opp hver del separat.</p>{loanGroup.parts?.map(part=><PaymentRow key={part.recordId+part.date} p={part} busy={busy} open={()=>{setLoanGroup(null);openPayment(part);}} pay={()=>{setLoanGroup(null);markPaid(part);}}/>)}</div><button type="button" className="secondary" onClick={()=>setLoanGroup(null)}>Lukk</button></Modal>}
 {planPicker&&<Modal title="Hvilken inntekt starter budsjettet?" close={()=>setPlanPicker(false)}><form onSubmit={e=>{e.preventDefault();run(async()=>{await mutate("settings",{...data.settings,budgetIncomeId:planIncomeId});setPlanPicker(false);setSelectedStart("");});}}><Field label="Hovedinntekt"><select value={planIncomeId} onChange={e=>setPlanIncomeId(e.target.value)} required><option value="" disabled>Velg inntekt</option>{data.records.filter(r=>r.kind==="income"&&r.frequency!=="once").map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></Field><p className="muted">Hver periode går fra en utbetaling av denne inntekten til den neste. Andre inntekter i perioden tas også med.</p><button className="primary" disabled={busy||!planIncomeId}>Lagre lønningsplan</button></form></Modal>}
 {chooseKind&&<Modal title="Hva vil du legge til?" close={()=>setChooseKind(false)}><div className="add-kind-grid">{(["income","expense","subscription","loan","saving","plan"] as const).map(kind=><button className="kind-choice" key={kind} onClick={()=>{setChooseKind(false);if(kind==="saving"&&!data.records.some(r=>r.kind==="account")){setError("");startGoal(true)}else setNewKind(kind);}}><strong>{explanations[kind].title}</strong><span>{explanations[kind].description}</span><ArrowRight size={18}/></button>)}</div></Modal>}
 {amountEditing&&<AmountEditor record={amountEditing} periodStart={period.start} close={()=>setAmountEditing(null)} busy={busy} serviceError={error} save={r=>run(async()=>{await mutate("record",r);setAmountEditing(null);setNotice("Beløpet er oppdatert.");})}/>}
 {(editing||newKind)&&<RecordEditor manualPlan={record=>{closeEditor();setError("");setLoanPlanning(record);}} record={editing} kind={newKind??editing!.kind} initialAccountId={adjustmentAccountId} accounts={data.records.filter(r=>r.kind==="account")} month={month} periodStart={period.start} close={closeEditor} busy={busy} serviceError={error} save={r=>run(async()=>{await mutate("record",r);closeEditor();setNotice("Lagret.");})} remove={id=>{if(confirm("Slette denne posten og tilhørende betalingshistorikk? Eksporter først hvis du vil beholde en kopi."))run(async()=>{await mutate("delete",id,"SLETT");closeEditor();});}}/>}

 {actions&&<Modal title={actions.title} close={()=>chooseAccount(null)}>
 <div className="fj-options-list">
 <button onClick={()=>{setError("");setGoal(actions);chooseAccount(null)}}><Target/>{actions.goalAmount?"Endre mål":"Sett mål"}<ChevronRight/></button>
 <button onClick={()=>{setAdjustmentAccountId(actions.id);setNewKind("saving");chooseAccount(null)}}><ArrowLeftRight/>Ny overføring<ChevronRight/></button>
 <button onClick={()=>{setAdjustmentAccountId(actions.id);setNewKind("adjustment");chooseAccount(null)}}><Wallet/>Juster saldo<ChevronRight/></button>
 <button onClick={()=>{setEditing(actions);chooseAccount(null)}}><Pencil/>Rediger konto<ChevronRight/></button></div></Modal>}
 {makeGoal&&<Modal title="Nytt sparemål" close={()=>startGoal(false)}>
 {error&&<p className="alert error" role="alert">{error}</p>}
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(async()=>{
 const amount=parseNok(String(f.get("amount")||"0")),target=String(f.get("target")||"");const value=String(f.get("goal")||"").trim();
 const parsed=recordSchema.safeParse({kind:"account",title:String(f.get("title")).trim(),amount,goalAmount:value?parseNok(value):undefined,target:target||undefined,start:today(),frequency:"once",interval:1,rates:[],notes:"",category:""});
 if(!parsed.success)throw Error(parsed.error.issues[0].message);
 await mutate("record",parsed.data);startGoal(false);setNotice("Sparingen er opprettet.")})}}>
 <Field label="Hva sparer du til?"><input name="title" maxLength={120} placeholder="For eksempel sommerferie" required/></Field>
 <Field label="Mål i kroner (valgfritt)" hint="La feltet stå tomt hvis du bare vil følge saldoen."><input name="goal" inputMode="decimal"/></Field>
 <Field label="Allerede spart (kr)"><input name="amount" inputMode="decimal" defaultValue="0"/></Field>
 <Field label="Måldato (valgfritt)"><input name="target" type="date"/></Field><button className="primary full" disabled={busy}>Lagre sparemål</button></form></Modal>}
 {goal&&<Modal title={goal.goalAmount?"Endre sparemål":"Sett sparemål"} close={()=>setGoal(null)}>
 <p>{goal.title} · {formatNok(savingsBalance(goal,data.records,data.occurrences,today()))} spart</p>
 {error&&<p className="alert error" role="alert">{error}</p>}
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(async()=>{const value=parseNok(String(f.get("amount")));if(value<=0)throw Error("Skriv inn et mål over 0 kr.");await mutate("record",{...goal,goalAmount:value,target:String(f.get("target"))||undefined});setGoal(null);setNotice("Sparemålet er lagret.")})}}>
 <Field label="Hvor mye vil du ha på kontoen (kr)?"><input name="amount" inputMode="decimal" required defaultValue={goal.goalAmount?String(goal.goalAmount/100).replace(".",","):""}/></Field>
 <Field label="Måldato (valgfritt)"><input type="date" name="target" defaultValue={goal.target??""}/></Field>
 <button className="primary full" disabled={busy}>Lagre sparemål</button></form></Modal>}
 {advance&&<Modal title="Registrer forskuddsbetaling" close={()=>showAdvance("")}>
 <p>Velg en regning du har betalt før forfall. I neste steg velger du hvilken lønning som dekker den.</p>
 <Field label="Når forfaller regningen?"><select value={chosen?.start} onChange={e=>showAdvance(e.target.value)}>{futurePeriods.map(p=><option key={p.start} value={p.start}>{p.label}</option>)}</select></Field>
 <div className="fj-early">{early.map(p=><button key={p.recordId+p.date} onClick={()=>{showAdvance("");setFundingPayment(p)}}><span>{p.title}<small>Forfall {dayLabel(p.date)}</small></span><strong>{formatNok(p.amount)}</strong><ChevronRight size={17}/></button>)}
 {!early.length&&<p>Ingen ubetalte regninger i denne perioden. Velg en annen periode.</p>}</div>
 <small>Dette registrerer en betaling i Penge. Ingen penger flyttes i banken.</small></Modal>}
 {fundingPayment&&<Modal title="Hvilken lønning dekker beløpet?" close={()=>setFundingPayment(null)}>{error&&<div className="alert error" role="alert">{error}</div>}<p>{fundingPayment.title} · forfall {dayLabel(fundingPayment.date,true)} · {formatNok(fundingPayment.amount)}</p><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(async()=>{await finishPayment(fundingPayment,String(f.get("fundingPeriodStart")));setNotice(fundingPayment.title+" er registrert på lønningen "+dayLabel(String(f.get("fundingPeriodStart")),true)+".");setFundingPayment(null);});}}><Field label="Trekk betalingen fra"><select name="fundingPeriodStart" defaultValue={data.occurrences.find(o=>o.recordId===fundingPayment.recordId&&o.date===fundingPayment.date)?.fundingPeriodStart??presentPeriod.start}>{fundingChoices(fundingPayment.date).map(p=><option key={p.start} value={p.start}>{fundingLabel(p.start)}{p.start===presentPeriod.start?" · nå":""}</option>)}</select></Field><p className="muted">Beløpet trekkes bare fra lønningen du velger. Forfallet vises fortsatt i den opprinnelige perioden.</p><button className="primary full" disabled={busy}><Check size={17}/>{fundingPayment.kind==="saving"?"Marker som overført":"Marker som betalt"}</button></form></Modal>}
 {payment&&<Modal title={payment.title} close={()=>setPayment(null)}>{error&&<div className="alert error" role="alert">{error}</div>}<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(async()=>{await mutate("occurrence",{recordId:payment.recordId,date:payment.date,status:f.get("status"),fundingPeriodStart:f.get("status")==="paid"?(String(f.get("fundingPeriodStart")??"")||data.occurrences.find(o=>o.recordId===payment.recordId&&o.date===payment.date)?.fundingPeriodStart):undefined,actual:parseNok(String(f.get("actual"))),expected:data.occurrences.find(o=>o.recordId===payment.recordId&&o.date===payment.date)?.expected,paidDate:String(f.get("paidDate")),notes:String(f.get("notes")??"")});setPayment(null);});}}><p>Planlagt dato: {payment.date}</p><Field label="Status"><select name="status" value={paymentStatus} onChange={e=>setPaymentStatus(e.target.value)}><option value="planned">Planlagt</option><option value="paid">Betalt / fullført</option><option value="skipped">Hoppet over</option></select></Field>{paymentStatus==="paid"&&isFuturePayment(payment.date)&&data.records.find(r=>r.id===payment.recordId)?.kind!=="income"&&<Field label="Trekk betalingen fra"><select name="fundingPeriodStart" defaultValue={data.occurrences.find(o=>o.recordId===payment.recordId&&o.date===payment.date)?.fundingPeriodStart??duePeriod(payment.date).start}>{fundingChoices(payment.date).map(p=><option key={p.start} value={p.start}>{fundingLabel(p.start)}</option>)}</select></Field>}<Field label="Faktisk / forventet beløp (kr)"><input name="actual" inputMode="decimal" defaultValue={((data.occurrences.find(o=>o.recordId===payment.recordId&&o.date===payment.date)?.actual??payment.amount)/100).toFixed(2).replace(".",",")} required/></Field><Field label="Betalingsdato"><input name="paidDate" type="date" defaultValue={data.occurrences.find(o=>o.recordId===payment.recordId&&o.date===payment.date)?.paidDate??today()} required/></Field><Field label="Notat"><textarea name="notes" maxLength={1000} defaultValue={data.occurrences.find(o=>o.recordId===payment.recordId&&o.date===payment.date)?.notes??""}/></Field><button className="primary full" disabled={busy}>Lagre betaling</button></form></Modal>}
 </div></FjordProvider>;
}
function Stat({label,value,Icon,tone=""}:{label:string;value:number;Icon:typeof Wallet;tone?:string}){return <div className="stat-card"><span className={"stat-icon "+tone}><Icon size={18}/></span><div><p>{label}</p><strong>{formatNok(value)}</strong></div></div>;}
type PaymentItem=LoanPayment;
function PaymentRow({p,open,pay,busy,readOnly=false}:{p:PaymentItem;open:()=>void;pay:()=>void;busy:boolean;readOnly?:boolean}){
 if(p.kind==="income")return <div className="payment-row income-row"><span className="item-icon green"><TrendingUp size={19}/></span><div className="payment-title"><strong>{p.title}</strong><small>{new Date(p.date+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"short"})} · Med i budsjettet automatisk</small></div><strong className="payment-amount">{formatNok(p.amount)}</strong></div>;
 const overdue=p.status==="planned"&&p.date<today(),complete=p.status==="paid"&&!p.remaining;
 const source=p.fundingPeriodStart?new Date(p.fundingPeriodStart+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"long",year:"numeric"}):"";
 return <div className={"payment-row fj-row fj-kind-"+p.kind}><span className={"item-icon "+(complete?"green":"")}>{complete?<Check size={19}/>:p.kind==="saving"?<PiggyBank size={19}/>:p.kind==="subscription"?<Repeat size={19}/>:p.kind==="loan"?<Landmark size={19}/>:<Receipt size={19}/>}</span><div className="payment-title"><strong>{p.title}</strong><small>{new Date(p.date+"T12:00:00").toLocaleDateString("nb-NO",{day:"numeric",month:"short"})}{p.remaining?" · "+formatNok(p.remaining)+" gjenstår av minstebeløpet":""}</small>{source&&<small>Dekket av lønningen {source}{p.fundingOnly?" · fremtidig forfall":""}</small>}</div><span className={"payment-status "+(overdue?"overdue":p.status)}>{p.remaining?"Delvis betalt":complete?(p.kind==="saving"?"Overført":"Betalt"):p.status==="skipped"?"Hoppet over":overdue?"Forfalt":"Planlagt"}</span><strong className="payment-amount">{formatNok(p.amount)}</strong>{!readOnly&&<div className="payment-actions">{!complete&&p.status!=="skipped"&&p.amount>0&&p.kind!=="income"&&<button className="secondary payment-pay" disabled={busy} onClick={pay} aria-label={(p.kind==="saving"?"Marker som overført: ":"Marker som betalt: ")+p.title}><CheckCircle2 size={17}/>{p.kind==="saving"?"Marker overført":"Marker betalt"}</button>}<button className="secondary payment-edit" onClick={open} aria-label={"Endre betaling: "+p.title} title="Endre betaling"><Pencil size={16}/></button></div>}</div>;
}
function RecordActions({record,asOf,displayAmount,edit,changeAmount}:{record:BudgetRecord;asOf:string;displayAmount?:number;edit:()=>void;changeAmount:()=>void}){
 const canChange=["income","expense","subscription","loan","saving"].includes(record.kind)&&record.frequency!=="once";
 return <div className="record-actions">{canChange&&<button className="amount-link" onClick={changeAmount} aria-label={"Endre beløp: "+record.title}>Endre beløp</button>}<strong className="record-amount">{formatNok(displayAmount??amountAt(record,asOf<record.start?record.start:asOf))}</strong><button className="record-edit-button" onClick={edit} aria-label={"Rediger: "+record.title}>Rediger <ChevronRight size={15}/></button></div>;
}

function RecordList({rows,edit,changeAmount,asOf}:{rows:BudgetRecord[];edit:(r:BudgetRecord)=>void;changeAmount:(r:BudgetRecord)=>void;asOf:string}){
 if(!rows.length)return <div className="empty-inline"><Wallet size={22}/><p>Ingen poster ennå. Bruk «Legg til» for å komme i gang.</p></div>;
 return <div>{rows.map(r=>{
 return <div key={r.id} className="record-group"><div className="record-row record-with-actions"><button className="record-main" onClick={()=>edit(r)}><span className="item-icon">{r.kind==="income"?<TrendingUp size={19}/>:r.kind==="loan"?<Landmark size={19}/>:r.kind==="saving"?<PiggyBank size={19}/>:<Receipt size={19}/>}</span><span className="record-title"><strong>{r.title}</strong><small>{r.frequency==="once"||r.kind==="oneoff"?"Én gang":r.frequency==="weekly"?"Hver "+r.interval+". uke":r.interval===1?"Månedlig":r.interval===3?"Kvartalsvis":r.interval===12?"Årlig":"Hver "+r.interval+". måned"} · fra {r.start}{r.end?" til "+r.end:""}</small>{r.kind==="loan"&&<small>{r.loanBalance===undefined?"Restgjeld ikke lagt inn":"Registrert restgjeld: "+formatNok(r.loanBalance)+" · per "+r.loanAsOf}</small>}</span></button><RecordActions record={r} asOf={asOf} edit={()=>edit(r)} changeAmount={()=>changeAmount(r)}/></div></div>;
 })}</div>;
}

function AmountEditor({record,periodStart,close,busy,serviceError,save}:{record:BudgetRecord;periodStart:string;close:()=>void;busy:boolean;serviceError:string;save:(r:BudgetRecord)=>void}){
 const effective=periodStart<record.start?record.start:periodStart;
 const [error,setError]=useState("");
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setError("");
  try{
   const f=new FormData(e.currentTarget),from=String(f.get("from")),amount=parseNok(String(f.get("amount")));
   if(from<record.start)throw Error("Datoen må være på eller etter første dato.");
   const rates=amount===amountAt(record,from)?record.rates:[...record.rates.filter(r=>r.from!==from),{from,amount}].sort((a,b)=>a.from.localeCompare(b.from));
   save(recordSchema.parse({...record,rates}));
  }catch(e){setError(e instanceof Error?e.message:"Kontroller beløpet og datoen.");}
 }
 return <Modal title="Endre beløp" close={close}><form onSubmit={submit}><p><strong>{record.title}</strong> · {record.kind==="loan"?"Terminbeløp per betaling":"Fast beløp"}</p>{(error||serviceError)&&<div className="alert error" role="alert">{error||serviceError}</div>}<Field label="Nytt beløp (kr)"><input name="amount" inputMode="decimal" required autoFocus defaultValue={(amountAt(record,effective)/100).toFixed(2).replace(".",",")}/></Field><Field label="Gjelder fra"><input name="from" type="date" required min={record.start} defaultValue={effective}/></Field><p className="muted">Tidligere perioder og registrerte betalinger beholdes. Endringen gjelder frem til neste beløpsendring du har lagt inn.</p><div className="modal-actions"><button type="button" className="secondary" disabled={busy} onClick={close}>Avbryt</button><button className="primary" disabled={busy}>{busy?"Lagrer …":"Lagre beløp"}</button></div></form></Modal>;
}

function RecordEditor({manualPlan,record,kind:initialKind,accounts,initialAccountId,month,periodStart,close,busy,serviceError,save,remove}:{manualPlan?:(record:BudgetRecord)=>void;record:BudgetRecord|null;kind:BudgetRecord["kind"];accounts:BudgetRecord[];initialAccountId?:string;month:string;periodStart:string;close:()=>void;busy:boolean;serviceError:string;save:(r:BudgetRecord)=>void;remove:(id:string)=>void}){
 const [kind,setKind]=useState(initialKind),[localError,setLocalError]=useState(""),[strategy,setStrategy]=useState(record?.strategy??"equal");
 const initialRecurrence=record?.frequency==="once"?"once":record?.frequency==="weekly"?(record.interval===2?"fortnightly":record.interval===1?"weekly":"custom"):record?.interval===12?"yearly":record?.interval===3?"quarterly":record?.interval&&record.interval!==1?"custom":"monthly";
 const [recurrence,setRecurrence]=useState(initialRecurrence),[planState,setPlanState]=useState(record?.state??"active"),[schedule,setSchedule]=useState(record?.schedule??[]);
 const effective=record&&record.start>periodStart?record.start:periodStart;
 const currentAmount=record?[...record.rates].filter(r=>r.from<=effective).sort((a,b)=>b.from.localeCompare(a.from))[0]?.amount??record.amount:undefined;
 const regular=!["account","plan","oneoff","adjustment"].includes(kind);
 const labels:Record<string,string>={income:"inntekt",expense:"regning",subscription:"abonnement",loan:"lån",saving:"spareavtale",account:"sparekonto",plan:"plan",oneoff:"engangsutgift",adjustment:"saldojustering"};
 function submit(e:FormEvent<HTMLFormElement>){
 e.preventDefault();setLocalError("");
 try{
 const f=new FormData(e.currentTarget),text=(n:string)=>String(f.get(n)??"");
 const entered=parseNok(text("amount"));let amount=entered,rates=record?.rates??[];
 if(record&&regular){
 amount=record.amount;const from=text("effective")||effective;
 const old=[...rates].filter(r=>r.from<=from).sort((a,b)=>b.from.localeCompare(a.from))[0]?.amount??record.amount;
 if(entered!==old){if(from<text("start"))throw Error("Beløpsendringen må være på eller etter første dato");rates=[...rates.filter(r=>r.from!==from),{from,amount:entered}].sort((a,b)=>a.from.localeCompare(b.from));}
 }
 let frequency:BudgetRecord["frequency"]="monthly",interval=1;
 if(recurrence==="once"||["oneoff","adjustment"].includes(kind))frequency="once";
 else if(recurrence==="weekly"||recurrence==="fortnightly"){frequency="weekly";interval=recurrence==="fortnightly"?2:1;}
 else if(recurrence==="quarterly")interval=3;
 else if(recurrence==="yearly")interval=12;
 else if(recurrence==="custom"){frequency=text("customFrequency") as typeof frequency;interval=Number(text("customInterval"));}
 const raw={...(record??{}),kind,title:text("title"),amount,start:text("start"),end:text("end")||undefined,frequency,interval,rates,category:text("category"),notes:text("notes"),website:text("website")||undefined};
 if(["saving","adjustment"].includes(kind))Object.assign(raw,{accountId:text("accountId")});
 if(kind==="adjustment")Object.assign(raw,{direction:text("direction")});
 if(kind==="account")Object.assign(raw,{goalAmount:text("goalAmount")?parseNok(text("goalAmount")):undefined,target:text("target")||undefined});
 if(kind==="loan")Object.assign(raw,{loanBalance:text("loanBalance")?parseNok(text("loanBalance")):undefined,loanAsOf:text("loanBalance")?text("loanAsOf"):undefined});
 if(kind==="plan")Object.assign(raw,{target:text("target"),reserved:parseNok(text("reserved")||"0"),strategy,reserveMonth:text("reserveMonth")||undefined,schedule:strategy==="custom"?schedule.map((row,i)=>({...row,amount:parseNok(text("scheduleAmount"+i))})):[],priority:text("priority"),state:planState,settledDate:planState==="active"?undefined:text("settledDate"),settledMonth:planState==="active"?undefined:text("settledDate").slice(0,7),actual:text("actual")?parseNok(text("actual")):undefined});
 save(recordSchema.parse(raw));
 }catch(e){setLocalError(e instanceof Error?e.message:"Kontroller feltene");}
 }
 return <Modal title={(record?"Rediger ":"Ny ")+labels[kind]} close={close}><form onSubmit={submit}>
 {serviceError&&<div className="alert error" role="alert">{serviceError}</div>}{localError&&<div className="alert error" role="alert">{localError}</div>}
 <HelpCard kind={kind}/>
 {kind==="loan"&&record&&!record.loanParentId&&<div className="loan-manual-entry"><p>Vil du bestemme totalbeløpet måned for måned?</p><button type="button" className="secondary" disabled={busy||record.frequency!=="monthly"} onClick={()=>manualPlan?.(record)}>Manuell betalingsplan</button>{record.frequency!=="monthly"&&<p>Velg månedlig betaling for å bruke månedsplanen.</p>}</div>}
 {record&&regular&&<details className="form-details"><summary>Om beløpsendringer</summary><p>Velg beløp og dato det skal gjelde fra. Tidligere perioder beholder sine beløp. Restgjeld oppdateres separat.</p></details>}
 {["expense","subscription","loan"].includes(kind)&&<Field label="Type utgift" hint="Bytt type på samme post hvis den ligger feil, så unngår du å telle beløpet to ganger."><select value={kind} onChange={e=>setKind(e.target.value as typeof kind)}><option value="expense">Regning</option><option value="subscription">Abonnement</option><option value="loan">Lån</option></select></Field>}
 <Field label="Navn"><input name="title" defaultValue={record?.title} maxLength={120} required autoFocus placeholder={kind==="income"?"F.eks. lønn":kind==="loan"?"F.eks. billån":kind==="subscription"?"F.eks. Spotify":kind==="account"?"F.eks. bufferkonto":undefined}/></Field>
 {kind==="loan"&&<div className="form-grid"><Field label="Restgjeld (kr, valgfritt)"><input name="loanBalance" inputMode="decimal" defaultValue={record?.loanBalance===undefined?"":(record.loanBalance/100).toFixed(2).replace(".",",")}/></Field><Field label="Restgjelden gjelder per"><input name="loanAsOf" type="date" required defaultValue={record?.loanAsOf??today()}/></Field></div>}
 <div className="form-grid"><Field label={kind==="account"?"Penger som allerede står på kontoen (kr)":kind==="plan"?"Hva vil kjøpet koste? (kr)":kind==="loan"?"Minste terminbeløp per betaling (kr)":kind==="income"?"Utbetalt beløp etter skatt (kr)":kind==="saving"?"Beløp du vil overføre hver gang (kr)":"Beløp (kr)"}><input name="amount" inputMode="decimal" required defaultValue={currentAmount===undefined?"":(currentAmount/100).toFixed(2).replace(".",",")}/></Field><Field label={kind==="income"?"Første lønnings-/utbetalingsdato":kind==="plan"?"Dato du begynner å sette av":kind==="account"?"Dato for startsaldo":kind==="adjustment"?"Dato for justeringen":kind==="saving"?"Første overføringsdato":"Første forfalls-/kjøpsdato"} hint={kind==="income"?"Inntekten tas ikke med før denne datoen.":regular?"Beløpet trekkes i lønningsperioden som dekker forfallsdatoen.":undefined}><input name="start" type="date" defaultValue={record?.start??periodStart} required/></Field></div>
 {regular&&<><Field label="Gjentakelse"><select value={recurrence} onChange={e=>setRecurrence(e.target.value)}><option value="monthly">Hver måned</option><option value="weekly">Hver uke</option><option value="fortnightly">Hver 14. dag</option><option value="quarterly">Hver tredje måned</option><option value="yearly">Hvert år</option><option value="once">Kun én gang</option><option value="custom">Egendefinert intervall</option></select></Field><details className="form-details"><summary>Om gjentakelse</summary><p>{recurrence==="once"?"Beløpet vises bare på datoen over.":"Gjentakelsen starter på første dato. Den 31. flyttes til siste dag i korte måneder."}</p></details>
 {recurrence==="custom"&&<div className="form-grid"><Field label="Gjenta hver"><input name="customInterval" type="number" min={1} max={120} defaultValue={record?.interval??1} required/></Field><Field label="Tidsenhet"><select name="customFrequency" defaultValue={record?.frequency==="weekly"?"weekly":"monthly"}><option value="monthly">Måneder</option><option value="weekly">Uker</option></select></Field></div>}
 {record&&<Field label="Et endret beløp gjelder fra" hint="Gjelder denne datoen og senere utbetalinger eller forfall, frem til neste registrerte beløpsendring. Allerede registrerte betalinger beholdes."><input name="effective" type="date" min={record.start} defaultValue={effective} required/></Field>}
 <details className="form-details"><summary>Sluttdato og tidligere beløpsendringer</summary><Field label="Siste dato (valgfritt)" hint="Brukes hvis inntekten eller betalingen stopper."><input name="end" type="date" defaultValue={record?.end}/></Field>{record&&<div className="rate-history"><p className="muted">Opprinnelig beløp fra {record.start}: {formatNok(record.amount)}</p>{record.rates.length?<ul>{[...record.rates].sort((a,b)=>a.from.localeCompare(b.from)).map(r=><li key={r.from}>Fra {r.from}: {formatNok(r.amount)}</li>)}</ul>:<p className="muted">Ingen beløpsendringer ennå.</p>}</div>}</details></>}
 {["saving","adjustment"].includes(kind)&&<Field label="Hvilket sparemål eller hvilken konto?" hint={accounts.length?"Velg kontoen som skal få pengene.":"Opprett en sparekonto på Sparing-siden først."}><select name="accountId" required defaultValue={record?.accountId??initialAccountId??""}><option value="" disabled>Velg mål eller konto</option>{accounts.map(a=><option value={a.id} key={a.id}>{a.title}</option>)}</select></Field>}
 {kind==="adjustment"&&<Field label="Hva vil du rette?"><select name="direction" defaultValue={record?.direction??"credit"}><option value="credit">Legg til saldo</option><option value="debit">Trekk fra saldo</option></select></Field>}
 {kind==="account"&&<div className="form-grid"><Field label="Sparemål (kr, valgfritt)"><input name="goalAmount" inputMode="decimal" defaultValue={record?.goalAmount===undefined?"":(record.goalAmount/100).toFixed(2).replace(".",",")}/></Field><Field label="Måldato (valgfritt)"><input name="target" type="date" defaultValue={record?.target}/></Field></div>}
 {kind==="plan"&&<><div className="form-grid"><Field label="Når skal kjøpet skje?"><input name="target" type="date" required defaultValue={record?.target}/></Field><Field label="Allerede satt av før planen starter (kr)"><input name="reserved" inputMode="decimal" defaultValue={((record?.reserved??0)/100).toFixed(2).replace(".",",")}/></Field></div><Field label="Hvordan vil du sette av resten?"><select value={strategy} onChange={e=>setStrategy(e.target.value as typeof strategy)}><option value="equal">Like beløp per måned frem til kjøpet</option><option value="single">Hele resten i én måned</option><option value="custom">Velg beløp for hver måned</option></select></Field><p className="muted">Avsetningene fordeles på lønningsperiodene som dekker datoene. Beløpet som allerede er satt av trekkes ikke på nytt.</p>
 {strategy==="single"&&<Field label="Måned pengene skal settes av"><input name="reserveMonth" type="month" required defaultValue={record?.reserveMonth??month}/></Field>}
 {strategy==="custom"&&<div className="custom-schedule">{schedule.map((row,i)=><div className="schedule-row" key={i}><label className="field"><span>Måned {i+1}</span><input type="month" required value={row.month} onChange={e=>setSchedule(schedule.map((r,j)=>j===i?{...r,month:e.target.value}:r))}/></label><label className="field"><span>Beløp (kr)</span><input name={"scheduleAmount"+i} inputMode="decimal" required defaultValue={(row.amount/100).toFixed(2).replace(".",",")} onBlur={e=>{try{const amount=parseNok(e.target.value);setSchedule(schedule.map((r,j)=>j===i?{...r,amount}:r));setLocalError("");}catch{setLocalError("Kontroller avsetningsbeløpet");}}}/></label><button className="icon-button" type="button" aria-label={"Fjern avsetning "+(i+1)} onClick={()=>setSchedule(schedule.filter((_,j)=>j!==i))}><X size={18}/></button></div>)}<button className="secondary" type="button" onClick={()=>setSchedule([...schedule,{month:addMonths(month,schedule.length),amount:0}])}><Plus size={16}/>Legg til måned</button></div>}
 <div className="form-grid"><Field label="Prioritet"><select name="priority" defaultValue={record?.priority??"normal"}><option value="low">Lav</option><option value="normal">Normal</option><option value="high">Høy</option></select></Field><Field label="Status"><select value={planState} onChange={e=>setPlanState(e.target.value as typeof planState)}><option value="active">Aktiv</option><option value="completed">Kjøpet er gjennomført</option><option value="cancelled">Avbrutt</option><option value="archived">Avsluttet og arkivert</option></select></Field></div>
 {planState!=="active"&&<div className="form-grid"><Field label="Dato planen ble avsluttet"><input name="settledDate" type="date" required defaultValue={record?.settledDate??record?.target??periodStart}/></Field>{planState==="completed"&&<Field label="Faktisk kjøpsbeløp (kr)"><input name="actual" inputMode="decimal" defaultValue={record?.actual===undefined?"":(record.actual/100).toFixed(2).replace(".",",")}/></Field>}</div>}
 </>}
 <details className="form-details"><summary>Notater og kategori (valgfritt)</summary><Field label="Kategori"><input name="category" maxLength={80} defaultValue={record?.category}/></Field>{kind==="subscription"&&<Field label="Nettsted (https)"><input name="website" type="url" defaultValue={record?.website}/></Field>}<Field label="Notater"><textarea name="notes" rows={3} maxLength={2000} defaultValue={record?.notes}/></Field></details>
 <div className="modal-actions">{record&&<button type="button" className="danger-text" disabled={busy} onClick={()=>remove(record.id!)}>Slett post</button>}<button className="secondary" type="button" onClick={close}>Avbryt</button><button className="primary" disabled={busy}>{busy?"Lagrer …":"Lagre"}</button></div>
 </form></Modal>;
}
function AdvancedTable({text,change}:{text:string;change:(s:string)=>void}){
 let draft:Data;try{draft=JSON.parse(text);if(!Array.isArray(draft.records))return null;}catch{return null;}
 return <div className="table-scroll"><table><thead><tr><th>Type</th><th>Navn</th><th>Beløp i øre</th><th>Startdato</th></tr></thead><tbody>{draft.records.map((r,i)=><tr key={r.id??i}><td>{r.kind}</td><td><input aria-label={"Navn rad "+(i+1)} value={r.title} onChange={e=>{draft.records[i].title=e.target.value;change(JSON.stringify(draft,null,2));}}/></td><td><input aria-label={"Beløp rad "+(i+1)} type="number" step={1} value={r.amount} onChange={e=>{draft.records[i].amount=Number(e.target.value);change(JSON.stringify(draft,null,2));}}/></td><td><input aria-label={"Startdato rad "+(i+1)} type="date" value={r.start} onChange={e=>{draft.records[i].start=e.target.value;change(JSON.stringify(draft,null,2));}}/></td></tr>)}</tbody></table></div>;
}







function InviteFriend(){
 const [msg,update]=useState(""),[pending,wait]=useState(false);
 async function share(){
  const url=location.origin+"/";
  try{if(navigator.share)await navigator.share({title:"Penge",url});
  else{await navigator.clipboard.writeText(url);update("Lenken er kopiert.");}}
  catch(e){if((e as Error).name!=="AbortError")update(url);}
 }
 async function send(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget,f=new FormData(form);wait(true);update("");
  try{await request("/api/referral",{email:f.get("friend"),requested:f.has("requested")});form.reset();update("Hvis adressen er ledig og ikke nylig invitert, sender vi en invitasjon. Lenken gjelder i sju dager.");}
  catch(e){update((e as Error).message);}finally{wait(false);}
 }
 return <section className="card"><div className="section-heading"><h2>Inviter en venn</h2><button type="button" className="secondary" onClick={share}>Del lenke</button></div>
 <p>Del Penge i en melding, eller la oss sende en invitasjon med e-postadressen din som avsenderinformasjon. Budsjettet ditt forblir privat.</p>
 <form onSubmit={send} style={{display:"grid",gap:16,marginTop:18}}>
 <Field label="Vennens e-postadresse"><input name="friend" type="email" autoComplete="off" maxLength={254} required/></Field>
 <label className="check-label"><input type="checkbox" name="requested" required/>Vennen min har bedt om en invitasjon på e-post.</label>
 <button className="primary" style={{justifySelf:"start"}} disabled={pending}><Mail size={16}/>{pending?"Sender …":"Send invitasjon"}</button></form>
 <p role="status">{msg}</p></section>;
}
