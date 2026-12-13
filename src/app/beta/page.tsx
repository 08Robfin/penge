import type {Metadata,Viewport} from "next";
import BudgetApp from "@/components/fjord-app";
import "./beta.css";
import "../clarity.css";
import "./fjord.css";
export const metadata:Metadata={title:"Penge Beta – rom for det som betyr noe",applicationName:"Penge Beta",robots:{index:false,follow:false},manifest:"/beta/manifest.webmanifest",appleWebApp:{capable:true,title:"Penge Beta",statusBarStyle:"default"},icons:{icon:[{url:"/app-icons/penge-beta-48-v1.png",sizes:"48x48",type:"image/png"},{url:"/app-icons/penge-beta-192-v1.png",sizes:"192x192",type:"image/png"}],apple:[{url:"/app-icons/penge-beta-180-v1.png",sizes:"180x180",type:"image/png"}]}};
export const viewport:Viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:[{media:"(prefers-color-scheme: light)",color:"#f4f5f1"},{media:"(prefers-color-scheme: dark)",color:"#101713"}]};
export const dynamic="force-dynamic";
export default function BetaPage(){return <div className="penge-beta"><BudgetApp publicSignup={process.env.PUBLIC_REGISTRATION==="true"} beta/></div>;}
