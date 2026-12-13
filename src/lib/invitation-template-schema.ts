import {z} from "zod";
export const invitationTemplateSchema=z.object({
 subject:z.string().refine(s=>!/[\r\n]/.test(s),"Emnet må være én linje").pipe(z.string().trim().min(1).max(120)),
 title:z.string().trim().min(1).max(160),
 preheader:z.string().trim().max(250),
 body:z.string().trim().min(1).max(20000),
 buttonLabel:z.string().trim().min(1).max(80),
 template:z.enum(["news","announcement"])
}).strict();
export type InvitationTemplate= z.infer<typeof invitationTemplateSchema>;
