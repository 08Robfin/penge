import {amountAt,monthIndex} from "./engine";
import type {BudgetRecord} from "./schema";
export const loanToday=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Oslo"});
export function loanPlanDate(loan:BudgetRecord,month:string){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||(monthIndex(month)-monthIndex(loan.start.slice(0,7)))%loan.interval!==0)return undefined;
 const day=Math.min(Number(loan.start.slice(8,10)),new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate());
 const date=month+"-"+String(day).padStart(2,"0");return loan.end&&date>loan.end?undefined:date;
}
export function loanPlanParts(loan:BudgetRecord,date:string,total:number,today=loanToday()){
 const historical=date<today,minimum=historical?Math.min(total,amountAt(loan,date)):amountAt(loan,date);
 return {historical,minimum,extra:Math.max(0,total-minimum)};
}
