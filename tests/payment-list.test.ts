import {test} from "node:test";
import assert from "node:assert/strict";
import {paymentList} from "../src/lib/payment-list";
test("partial payments stay actionable, skipped bills stay in All, source order and rows survive",()=>{
 const rows=[{id:"planned",status:"planned"},{id:"partial",status:"paid",remaining:30000,parts:[1,2]},{id:"paid",status:"paid",remaining:0},{id:"skipped",status:"skipped"}];
 assert.deepEqual(paymentList(rows,"remaining"),rows.slice(0,2));
 assert.equal(paymentList(rows,"remaining")[1],rows[1]);
 assert.deepEqual(paymentList(rows,"paid"),[rows[2]]);
 assert.deepEqual(paymentList(rows,"all"),rows);
 assert.deepEqual(paymentList([],"remaining"),[]);
});
