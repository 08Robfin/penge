import {test} from "node:test";
import assert from "node:assert/strict";
import {jobInputSchema,selectJobs,groupJobs,jobsCsv,type JobApplication} from "../src/lib/jobs";
const fixture=(patch:Partial<JobApplication>={}):JobApplication=>({id:"one",revision:0,createdAt:"2026-01-01T12:00:00Z",updatedAt:"2026-01-01T12:00:00Z",title:"Selger",company:"Eksempel",status:"applied",appliedDate:"2026-01-01",deadline:"",workload:"20 %",employmentType:"permanent",url:"",contact:"",notes:"",...patch});
test("job input validates calendar dates and forbids executable or credential-bearing links",()=>{
 const {id,revision,createdAt,updatedAt,...input}=fixture();assert(jobInputSchema.safeParse(input).success);
 for(const patch of [{appliedDate:"2026-02-30"},{deadline:"not-a-date"},{url:"javascript:alert(1)"},{url:"https://user:password@example.test"},{status:"fake"},{userId:"other"}])assert(!jobInputSchema.safeParse({...input,...patch}).success);
 assert(jobInputSchema.safeParse({...input,appliedDate:"",url:"https://example.test/jobs/1"}).success);
});
test("search, status filters and missing-deadline sorting compose",()=>{
 const rows=[fixture({id:"1",company:"Butikk A",deadline:"2026-01-04"}),fixture({id:"2",company:"Butikk B",status:"rejected",deadline:"2026-01-02"}),fixture({id:"3",title:"Lager",company:"Annet",deadline:"2026-01-08"})];
 assert.deepEqual(selectJobs(rows,"butikk","active","company").map(j=>j.id),["1"]);
 assert.deepEqual(selectJobs(rows,"","rejected","updated").map(j=>j.id),["2"]);
 assert.equal(selectJobs([fixture(),...rows],"","all","deadline")[3].deadline,"");
 assert.equal(groupJobs(rows,"company").length,3);assert.equal(groupJobs(rows,"status").find(g=>g.key==="rejected")?.rows.length,1);
});
test("CSV preserves quoted multiline notes and neutralizes spreadsheet formulas",()=>{
 const csv=jobsCsv([fixture({title:'=HYPERLINK("https://example.test")',company:"  +SUM(1;2)",notes:'First\n"second"'})]);
 assert(csv.startsWith("\uFEFF"));assert(csv.includes('"\'=HYPERLINK'));assert(csv.includes('"\'  +SUM'));assert(csv.includes('First\n""second""'));assert(csv.includes("Dato søkt"));
});

test("planned jobs need no application date; submitted jobs default to today",()=>{
 const {id,revision,createdAt,updatedAt,appliedDate,...input}=fixture();
 assert.equal(jobInputSchema.parse({...input,status:"planned"}).appliedDate,"");
 assert.equal(jobInputSchema.parse({...input,status:"planned",appliedDate:"2026-10-01"}).appliedDate,"");
 assert.equal(jobInputSchema.parse({...input,status:"applied"}).appliedDate,new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Oslo"}));
 assert.equal(jobInputSchema.parse({...input,status:"applied",appliedDate:"2026-10-01"}).appliedDate,"2026-10-01");
});
