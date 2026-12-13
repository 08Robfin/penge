export const dynamic="force-dynamic";
export default function Privacy(){return <main className="legal">
<a href="/">← Penge</a><h1>Personvern</h1>
<p>Ansvarlig for denne installasjonen er {process.env.SERVICE_PROVIDER_NAME || "den lokale tjenesteeieren"}. Kontakt {process.env.SERVICE_CONTACT || "den som inviterte deg"} for innsyn eller spørsmål.</p>
<h2>Konto og budsjett</h2>
<p>Navn, e-post, passordhash, godtatte vilkår og opplysningene du legger inn brukes for å levere tjenesten etter avtalen med deg. Dette kan inkludere profilbilde, lån, sparemål og jobbsøknader. Penge har ingen banktilgang. Servereieren har teknisk tilgang til lagrede data.</p>
<p>Administratorer ser kontoinformasjon og tilbakemeldinger du sender med navnet ditt. Tekniske logger og begrensninger på forespørsler brukes for å ivareta den berettigede interessen i sikker drift. En nødvendig informasjonskapsel holder deg innlogget i opptil sju dager om gangen. Utseendet lagres lokalt i nettleseren.</p>
<h2>E-post</h2>
<p>E-postleverandøren mottar meldingen og mottakeradressen. Ved venneinvitasjoner har vennen oppgitt adressen din, og du ser hvem som inviterte deg. Invitasjoner varer i sju dager og registreringslenker i 30 minutter. Nyhetsbrev krever eget samtykke som du kan trekke tilbake under Innstillinger eller via avmeldingslenken.</p>
<h2>Dine valg</h2>
<p>Du kan rette opplysninger, eksportere budsjettet og slette kontoen i Innstillinger. Ved sletting fjernes konto og budsjett fra den aktive databasen. Eldre kopier kan finnes i sikkerhetskopier frem til de utløper. Kontakt tjenesteeieren om innsyn, retting, sletting, begrensning, protest og dataportabilitet. Du kan klage til personvernmyndigheten der du bor.</p>
<a href="/terms">Bruksvilkår</a></main>}
