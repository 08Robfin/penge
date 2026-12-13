import type {BudgetRecord} from "./schema";
export type LoanPayment={recordId:string;title:string;kind:string;date:string;expected:number;amount:number;status:string;remaining?:number;actualPaid?:number;fundingPeriodStart?:string;fundingOnly?:boolean;budgetAmount?:number;parts?:LoanPayment[]};
// Presentation only: all accounting continues to use the underlying separate records.
export function loanPaymentRows(payments:LoanPayment[],records:BudgetRecord[]):LoanPayment[]{
 const byId=new Map(records.map(r=>[r.id,r])),groups=new Map<string,LoanPayment[]>(),output:LoanPayment[]=[];
 for(const payment of payments){const r=byId.get(payment.recordId);if(r?.loanParentId&&(r.loanPart??"extra")==="extra"&&payment.amount===0&&payment.expected===0)continue;const parent=r?.loanParentId?byId.get(r.loanParentId):r;
 if(parent?.kind!=="loan"||!parent.loanPlan?.some(row=>row.date===payment.date)){output.push(payment);continue;}
 if(parent.loanPaymentView!=="combined"){output.push({...payment,title:parent.title+(r?.loanParentId&&r.loanPart!=="minimum"?" · Ekstra betaling":" · Minstetrekk")});continue;}
 const key=parent.id+":"+payment.date;groups.set(key,[...(groups.get(key)??[]),payment]);
 }
 for(const parts of groups.values()){
 const r=byId.get(parts[0].recordId)!,parent=r.loanParentId?byId.get(r.loanParentId)!:r;
 if(parts.length===1){output.push(parts[0]);continue;}
 output.push({recordId:parent.id!,title:parent.title,kind:"loan",date:parts[0].date,expected:parts.reduce((s,p)=>s+p.expected,0),amount:parts.reduce((s,p)=>s+p.amount,0),budgetAmount:parts.reduce((s,p)=>s+(p.budgetAmount??p.amount),0),status:parts.every(p=>p.status==="paid"&&!p.remaining)?"paid":parts.every(p=>p.status==="skipped")?"skipped":"planned",remaining:parts.reduce((s,p)=>s+(p.remaining??0),0)||undefined,parts:parts.map(p=>({...p,title:parent.title+(byId.get(p.recordId)?.loanParentId&&byId.get(p.recordId)?.loanPart!=="minimum"?" · Ekstra betaling":" · Minstetrekk")}))});
 }
 return output.sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,"nb"));
}
