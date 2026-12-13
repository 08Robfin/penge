import type {Viewport} from "next";
import BudgetApp from "@/components/fjord-app";
import "./beta/beta.css";
import "./clarity.css";
import "./beta/fjord.css";
export const viewport:Viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:[{media:"(prefers-color-scheme: light)",color:"#f4f5f1"},{media:"(prefers-color-scheme: dark)",color:"#101713"}]};
export const dynamic="force-dynamic";
export default function Page(){return <div className="penge-beta"><BudgetApp publicSignup={process.env.PUBLIC_REGISTRATION==="true"} beta betaPreview={false}/></div>;}
