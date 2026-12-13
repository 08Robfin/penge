import test from "node:test";
import assert from "node:assert/strict";
import {recordSchema,occurrenceSchema} from "../src/lib/schema";
import {periodBudget} from "../src/lib/periods";
import {loanPaymentRows} from "../src/lib/loan-plan-display";
import {prepareSnapshot} from "../src/lib/store";
const loanId="00000000-0000-4000-8000-000000000001",extraId="00000000-0000-4000-8000-000000000002",incomeId="00000000-0000-4000-8000-000000000003";
const parent=()=>recordSchema.parse({id:loanId,kind:"loan",title:"Billån",amount:300000,start:"2026-11-15",loanPaymentView:"split",loanPlan:[{date:"2026-11-15",amount:500000}]});
const extra=()=>recordSchema.parse({id:extraId,kind:"loan",title:"Billån · Ekstra betaling",amount:200000,start:"2026-11-15",frequency:"once",loanParentId:loanId});
const income=()=>recordSchema.parse({id:incomeId,kind:"income",title:"Lønn",amount:1000000,start:"2026-10-01"});
const period={start:"2026-11-01",end:"2026-11-30",nextStart:"2026-12-01",label:"November"};
test("manual loan total of 5000 is 3000 minimum plus 2000 extra, regardless of display",()=>{
 const records=[income(),parent(),extra()],result=periodBudget(records,[],period);assert.equal(result.expenses,500000);assert.equal(result.free,500000);
 const split=loanPaymentRows(result.payments.filter(p=>p.kind!=="income"),records);assert.equal(split.length,2);assert(split.some(p=>p.title.endsWith("Minstetrekk")));assert(split.some(p=>p.title.endsWith("Ekstra betaling")));
 records[1]={...records[1],loanPaymentView:"combined"};const combined=loanPaymentRows(result.payments.filter(p=>p.kind!=="income"),records);assert.equal(combined.length,1);assert.equal(combined[0].amount,500000);assert.equal(combined[0].parts?.length,2);assert.equal(periodBudget(records,[],period).free,result.free);
});
test("minimum and extra retain independent statuses and never debit the budget twice",()=>{
 const records=[income(),{...parent(),loanPaymentView:"combined" as const},extra()];const min=occurrenceSchema.parse({recordId:loanId,date:"2026-11-15",status:"paid",actual:300000,expected:300000});
 let result=periodBudget(records,[min],period);assert.equal(result.free,500000);let group=loanPaymentRows(result.payments.filter(p=>p.kind==="loan"),records)[0];assert.equal(group.status,"planned");assert.equal(group.parts?.filter(p=>p.status==="paid").length,1);
 const bonus=occurrenceSchema.parse({recordId:extraId,date:"2026-11-15",status:"paid",actual:200000,expected:200000});result=periodBudget(records,[min,bonus],period);assert.equal(result.free,500000);group=loanPaymentRows(result.payments.filter(p=>p.kind==="loan"),records)[0];assert.equal(group.status,"paid");
});
test("extra payments can use another paycheck without being charged again at their due date",()=>{
 const records=[income(),parent(),extra()],o=occurrenceSchema.parse({recordId:extraId,date:"2026-11-15",status:"paid",actual:200000,expected:200000,fundingPeriodStart:"2026-10-01"});
 assert.equal(periodBudget(records,[o],period).expenses,300000);assert.equal(periodBudget(records,[o],{start:"2026-10-01",end:"2026-10-31",nextStart:"2026-11-01",label:"October"}).expenses,200000);
});
test("JSON import remaps linked extra payment IDs and rejects inconsistent manual plans",()=>{
 const settings={theme:"system",defaultView:"overview",periodCarry:[]};const input={schemaVersion:2,records:[income(),parent(),extra()],occurrences:[{recordId:extraId,date:"2026-11-15",status:"paid",actual:200000}],reconciliations:[],settings};
 const imported=prepareSnapshot(input),p=imported.records.find(r=>r.loanPlan)!,child=imported.records.find(r=>r.loanParentId)!;assert.notEqual(p.id,loanId);assert.equal(child.loanParentId,p.id);assert.equal(imported.occurrences[0].recordId,child.id);
 assert.throws(()=>prepareSnapshot({...input,records:[income(),parent()]}));assert.throws(()=>recordSchema.parse({...parent(),loanPlan:[{date:"2026-11-15",amount:500000},{date:"2026-11-20",amount:500000}]}));
});
