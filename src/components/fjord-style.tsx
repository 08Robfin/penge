"use client";
import {useState,useEffect,createContext,useContext,type ReactNode} from "react";
import {Sun,Moon,Check,Monitor} from "lucide-react";

const colors=[
 ["Grønn","#106649","#62be8e","#073e32",0],
 ["Turkis","#087178","#45bfc3","#083d43",26],
 ["Blå","#235eba","#659ff4","#132f5c",63],
 ["Lilla","#7043b3","#af8cf0","#38235c",115],
 ["Rosa","#a4356a","#e77eaf","#531d38",177],
 ["Oransje","#a54814","#ed9e5a","#572909",-125]
] as const;
type Mode="system"|"dark"|"light";
type Pref={mode:Mode;color:number;art:boolean;scene?:number};
const initial:Pref={mode:"system",color:0,art:true};
const key="penge.beta.utseende.1";
const Context=createContext({p:initial,change:(_v:Partial<Pref>)=>{}});
export function FjordProvider({children,base}:{children:ReactNode;base:Mode}){
 const [saved,set]=useState<Pref|null>(null);
 const p=saved??{...initial,mode:base};
 useEffect(()=>{try{
 const v=JSON.parse(localStorage.getItem(key)||"null");
 if(v&&["light","dark","system"].includes(v.mode)&&Number.isInteger(v.color)&&colors[v.color]&&typeof v.art==="boolean")set(v);
 }catch{}},[]);
 useEffect(()=>{document.documentElement.dataset.theme=p.mode},[p.mode]);
 const [,accent,mid,deep,spin]=colors[p.color];
 function change(v:Partial<Pref>){const next={...p,...v};set(next);try{localStorage.setItem(key,JSON.stringify(next))}catch{}}
 return <Context.Provider value={{p,change}}><div className="penge-beta fjord" style={{"--accent":accent,"--mid":mid,"--deep":deep,"--spin":spin+"deg"} as React.CSSProperties}>{children}</div></Context.Provider>
}
const themes=["Fjord","Nordlys","Kyst","Åser"];
function Motif({index:i}:{index:number}){
 if(!i)return <span className="fj-land" aria-hidden="true"/>;
 return <svg className={"fj-drawing scene"+i} viewBox="0 0 800 350" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <circle cx="572" cy="119" r="54" fill="#fff" opacity=".09"/><circle cx="572" cy="119" r="38" fill={i===1?"#e1efff":"#ffe6af"}/>
 {i===1?<>{Array.from({length:63},(_,j)=><circle key={j} cx={300+(j*137)%500} cy={8+(j*j*53)%183} r={j%3===0?1.5:.8} fill="white" opacity=".78"/>)}
 <g className="fj-sky">{Array.from({length:38},(_,j)=><path key={j} d="M240 98 Q411 14 505 94 T825 16" fill="none" stroke={j>23?"var(--mid)":"#a5faed"} strokeWidth="4" opacity={(38-j)/210} transform={"translate(0 "+(-j*2)+")"}/>)}</g>
 <path fill="var(--accent)" d="M0 290L290 210 342 146 365 176 397 135 506 230 599 171 647 200 750 111 815 193V350H0Z"/>
 <path fill="#fff" opacity=".6" d="M366 175L397 135 455 185 406 161 395 174 390 158ZM698 157L750 111 787 158 748 134 734 146 737 134Z"/>
 <path fill="var(--deep)" d="M0 113Q486 295 820 196V350H0Z"/>
 <path fill="#172332" d="M520 271V229L556 205 593 229V271Z"/><path d="M512 230L556 201 601 231" stroke="#e1e8fc" strokeWidth="6" fill="none"/><path fill="#ffda8c" d="M531 235h13v14h-13ZM568 235h13v14h-13Z"/>
 <path fill="var(--mid)" d="M0 312Q436 206 800 298V350H0Z"/>
 {Array.from({length:34},(_,j)=><path key={j} transform={"translate("+(j<15?250+16*j:617+12*(j-15))+" "+(302-32*Math.sin(j/3))+") scale("+(.42+j%5*.15)+")"} fill="var(--deep)" d="M0-108L-20-57H-11L-30-24H-17L-38 6H38L17-24H30L11-57H20Z"/>)}
 <path fill="var(--deep)" d="M0 218Q395 356 810 273V350H0Z"/></>:i===2?<><path fill="var(--accent)" d="M0 196H800V350H0Z"/>
 <g className="fj-water">{Array.from({length:48},(_,j)=><path key={j} d={"M"+(345+j*83%420)+" "+(199+j*31%137)+"h"+(12+j%7*6)} stroke="white" strokeWidth="2" opacity={j % 5 === 0 ? 0.55 : 0.2}/>)}</g>
 <path fill="var(--deep)" d="M330 350L428 281 525 269 581 234 670 228 756 178 800 182V350Z"/>
 <path fill="#fff8e4" d="M601 226L611 105H644L655 226Z"/><path fill="#bf5943" d="M609 132H646L649 161H606ZM603 190H652L655 221H601Z"/>
 <path fill="var(--deep)" d="M605 110V78L627 60 650 78V110ZM622 206h12v20h-12ZM599 106H656V113H599Z"/>
 <path fill="#ffe5a8" d="M611 83H644V100H611Z"/><path fill="#fffad5" opacity=".42" d="M611 84L353 35V134L611 99Z"/>
 <path d="M423 133q8-2 12 6q4-9 12-7M470 99q6-1 10 5q3-7 10-6" stroke="var(--deep)" strokeWidth="3" fill="none"/>
 <path fill="var(--accent)" d="M367 350Q605 261 804 279V350Z"/></>:<>
 <path fill="var(--mid)" d="M0 151Q178 65 412 198T840 130V350H0Z"/>
 <path fill="var(--accent)" d="M0 305Q284 327 520 194T840 186V350H0Z"/>
 <g className="fj-balloon" transform="translate(477 98)"><path fill="#fff3d6" d="M-9 43C-96-57 93-57 9 43Z"/><path fill="var(--accent)" d="M-4 43C-42-57 42-57 4 43Z"/><path fill="var(--deep)" d="M-8 48h16v11h-16Z"/></g>
 <path fill="var(--deep)" d="M0 186Q320 185 460 260T841 222V350H0Z"/>
 <path fill="var(--mid)" d="M496 350Q680 201 813 262V350Z"/>
 <path fill="#fff7d3" opacity=".68" d="M562 350Q779 258 680 248Q759 251 613 350Z"/></>}
 </svg>
}
export function Landscape(){
 const {p}=useContext(Context);
 return p.art?<Motif index={p.scene??0}/>:null;
}
export function Appearance(){
 const {p,change}=useContext(Context);
 return <div className="fj-appearance">
 <div className="fj-sample"><Landscape/><span>Eksempel · Til overs</span><strong>16 450 kr</strong></div>
 <div className="fj-modes">{([["light","Lys",Sun],["dark","Mørk",Moon],["system","System",Monitor]] as const).map(([m,n,Icon])=><button key={m} type="button" aria-pressed={p.mode===m} onClick={()=>change({mode:m})}><Icon size={16}/>{n}</button>)}</div>
 <div className="fj-label">Aksentfarge <small>{colors[p.color][0]}</small></div>
 <div className="fj-swatches">{colors.map(([name,c],i)=><button type="button" key={name} title={name} aria-label={name} aria-pressed={i===p.color} style={{background:c}} onClick={()=>change({color:i})}>{i===p.color&&<Check size={19}/>}</button>)}</div>
 <div className="fj-label">Bakgrunnsmotiv <small>{p.art?themes[p.scene??0]:"Ensfarget"}</small></div><div className="fj-motifs">{themes.map((n,i)=><button type="button" key={n} aria-pressed={p.art&&i===(p.scene??0)} onClick={()=>change({scene:i,art:true})}><span><Motif index={i}/></span>{n}</button>)}</div><button type="button" role="switch" className="fj-toggle" aria-checked={p.art} onClick={()=>change({art:!p.art})}>Vis bakgrunnsmotiv<i/></button>
 <small>Utseendet lagres i denne nettleseren.</small>
 </div>
}
