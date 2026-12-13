import test from "node:test";
import assert from "node:assert/strict";
import {recordSchema,occurrenceSchema} from "../src/lib/schema";
import {periodBudget} from "../src/lib/periods";
import {loanPaymentRows} from "../src/lib/loan-plan-display";
import {loanPlanDate,loanPlanParts} from "../src/lib/loan-plan-values";
const id="00000000-0000-4000-8000-000000000001",minId="00000000-0000-4000-8000-000000000002",extraId="00000000-0000-4000-8000-000000000003";
const parent=()=>recordSchema.parse({id,kind:"loan",title:"Billån",start:"2026-10-15",amount:300000,loanPlan:[{date:"2026-08-15",amount:250000}],loanPaymentView:"split"});
test("manual history accepts earlier months and clamps the existing due day",()=>{
 assert.equal(loanPlanDate(parent(),"2026-08"),"2026-08-15");
 assert.equal(loanPlanDate({...parent(),start:"2026-10-31"},"2026-02"),"2026-02-28");
 assert.deepEqual(loanPlanParts(parent(),"2026-08-15",250000,"2026-11-01"),{historical:true,minimum:250000,extra:0});
 assert.equal(loanPlanParts(parent(),"2026-11-01",500000,"2026-11-01").historical,false);
});
test("pre-start paid minimum and audited zero extra charge the historical month once",()=>{
 const records=[parent(),recordSchema.parse({id:minId,kind:"loan",title:"Billån · Minstetrekk",start:"2026-08-15",amount:250000,frequency:"once",loanParentId:id,loanPart:"minimum"}),recordSchema.parse({id:extraId,kind:"loan",title:"Billån · Ekstra betaling",start:"2026-08-15",amount:0,frequency:"once",loanParentId:id,loanPart:"extra"})];
 const occurrences=[occurrenceSchema.parse({recordId:minId,date:"2026-08-15",status:"paid",expected:250000,actual:250000}),occurrenceSchema.parse({recordId:extraId,date:"2026-08-15",status:"paid",expected:0,actual:0,loanOriginalActual:200000})];
 const period={start:"2026-08-01",end:"2026-08-31",nextStart:"2026-09-01",label:"August"};
 const result=periodBudget(records,occurrences,period);assert.equal(result.expenses,250000);
 const rows=loanPaymentRows(result.payments,records);assert.equal(rows.length,1);assert.equal(rows[0].title,"Billån · Minstetrekk");assert.equal(rows[0].status,"paid");
 assert.equal(periodBudget(records,occurrences,{...period,start:"2026-09-01",end:"2026-09-30",nextStart:"2026-10-01"}).expenses,0);
});
