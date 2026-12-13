export type PaymentFilter="all"|"remaining"|"paid";
// Partial loan payments remain actionable; skipped bills are visible under All.
export function paymentList<T extends {status:string;remaining?:number}>(rows:readonly T[],filter:PaymentFilter):T[]{
 return rows.filter(p=>filter==="all"||(filter==="paid"?p.status==="paid"&&!p.remaining:p.status==="planned"||!!p.remaining));
}
