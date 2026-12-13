import {test} from "node:test";import assert from "node:assert/strict";
import {invitationTemplateSchema} from "../src/lib/invitation-template-schema";
const content={subject:"Hei",title:"Velkommen",preheader:"",body:"**Hei**",buttonLabel:"Opprett konto",template:"news"};
test("invitation template rejects whitespace-only content, oversize body and injected URLs",()=>{assert(invitationTemplateSchema.safeParse(content).success);for(const change of [{subject:"\nBcc: bad"},{body:" "},{body:"x".repeat(20001)},{buttonLabel:""},{buttonUrl:"https://evil.example"}])assert(!invitationTemplateSchema.safeParse({...content,...change}).success);});
