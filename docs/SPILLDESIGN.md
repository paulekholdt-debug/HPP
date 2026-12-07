# Spilldesign: «Pakten» (arbeidstittel)

Hvordan spillet fungerer, med eksempler. Bygger på `docs/IDEER.md`. Ikke bestemt før Henrik, Peter og Paul sier ja.
Navnene (spillet, karen, barna) er bare plassholdere.

## Kort fortalt

Du er **Erling**, en helt vanlig fyr som har inngått en pakt med djevelen: du lever for alltid, så lenge du gjør barn
miserable. Du starter på gata med småugagn, bygger deg opp med penger, et team og et kontor, og ender som sjefen for
et ondskapsimperium med reklamekampanjer, TV-kanal og lobbyister.

Spillet ses **ovenfra** (top-down) med pikselgrafikk. Du går rundt i gatene, møter barn, og gjør ugagn i en egen
**ugagn-scene** der du velger hva du gjør fra en meny. Mellom rundene går du tilbake til **kontoret** for å kjøpe
utstyr, ansette folk og låse opp større ting.

**Grensen for humoren:** mørkt og ikke familievennlig, men barna blir aldri skadet eller mishandlet. Elendigheten
kommer av tap, ydmykelse og knuste drømmer.

## Hvorfor djevelen er med

Djevelen vil ha sjeler. Triste barn blir bitre voksne, bitre voksne gjør dårlige ting, og dårlige folk havner i
helvete. Erling er djevelens frø-planter.

- **Introen:** djevelen forklarer det som en finansrådgiver med graf: «Én sjel nå? Sløsing. Ett ødelagt barn i dag
  gir én råtten voksen om 30 år. Det kalles renters rente.»
- **Fremtidsglimt:** etter hvert ugagn vises et kort glimt av barnet som voksen, og en sjel faller ned i helvete med
  et *ding*.

## Slik ser det ut

Skisser, ikke ferdig grafikk. Alle tre på én side: kjør `npm run dev` og åpne `/docs/design/` (f.eks.
http://localhost:5173/docs/design/).

**Gatene** (du går rundt, barn har en humør-boble, voksne ser i en kjegle foran seg):

![Gatene sett ovenfra](design/gatene.svg)

**Ugagn-scenen** (du har gått bort til et barn og trykket E):

![Ugagn-scenen](design/ugagn.svg)

**Kontoret** (der du bruker pengene og sjelene):

![Kontoret](design/kontoret.svg)

## Kontroller

| Tast | Hva |
|---|---|
| Piltaster / WASD | Gå |
| E / mellomrom | Snakk, gjør ugagn, bruk ting |
| Tab | Sekken (utstyr) |
| Esc | Pause og kart |

## Det du samler på

| | Hva det er | Får du ved | Bruker du på |
|---|---|---|---|
| 💰 **Kroner** | Penger | Stjålet godteri og lommepenger, jobber, teamet ditt | Utstyr, folk, kontoret, kampanjer |
| 👻 **Sjeler** | Fremtidige sjeler til djevelen | Hvert barn som blir lei seg | Djevelske krefter, ny livstid |
| ⏳ **Livstid** | Klokka som teller ned | Djevelen gir år for sjeler | Går den til 0, henter djevelen deg 💥 |
| 👀 **Mistanke** | Hvor mye folk ser deg | Blir sett, samme barn for ofte | Full måler: politiet jakter deg |

## Spillrunden (det du gjør igjen og igjen)

1. **Gå ut** fra kontoret og inn i gatene.
2. **Finn et barn.** Humør-boblen over hodet sier hvor glad det er (😀 → 🙂 → 😐 → 😢 → 😭).
3. **Snik deg inn** uten å gå inn i synskjeglen til foreldre, vaktmester eller politi.
4. **Ugagn-scenen:** velg hva du gjør fra menyen. Hvert valg senker humøret. Barnet kan få hjelp (en forelder
   kommer, bestevennen trøster), og da må du velge noe annet eller flykte.
5. **Barnet gråter:** du får kroner og sjeler, og ser fremtidsglimtet.
6. **Tilbake til kontoret** og bruk det du tjente.

### Eksempel 1: den første ugagnen
Emma (7) tegner en regnbue med kritt på fortauet. Du har en **bøtte med vann**.
- Du lister deg bak busken mens moren ser den andre veien, og trykker E.
- Ugagn-scenen: du velger «Bøtte med vann». Regnbuen renner ned i sluket. Emmas humør går fra 😀 til 😢.
- Hun tar opp krittet igjen. Du velger «Stjel krittet». 😭
- **+4 kr, +1 sjel.** Fremtidsglimt: *«Emma, 34. Parkeringsvakt. Skriver bøter på ambulanser.»* *Ding.*

### Eksempel 2: forelderen kommer
Jonas (9) spiser is på benken. Du velger «Mat måkene». Måkene tar isen 😢, men pappaen hører skriket.
- Han kommer gående: neste runde er Jonas trøstet og humøret går opp igjen.
- Du kan prøve en til (risiko: pappaen ser deg og **mistanken** stiger), eller «Flykt».

### Eksempel 3: hunden i parken
Du har kjøpt **sjokolade** i kiosken. Du legger den på plenen i parken (E ved plenen).
- Neste gang du går forbi er det begravelse ved eika, og tre barn gråter samtidig.
- **+15 kr, +3 sjeler.** Mistanken stiger mye: en hundeeier har sett deg. Politiet patruljerer parken resten av dagen.

### Eksempel 4: teamet jobber for deg
På kontoret ansetter du **Kevin (15)** for 50 kr. Du sender ham til skolegården.
- Mens du gjør andre ting, stjeler Kevin godteri: +2 kr og +1 sjel hvert minutt.
- Etter en stund får han dårlig samvittighet: «Sjef, jeg vet ikke om dette er greit.» Gi ham lønnsøkning, eller
  finn en ny.

### Eksempel 5: senere i spillet
Du har kontor i en skyskraper. Fra **reklamebyrået** kjøper du kampanjen «Julenissen finnes ikke» for 5 000 kr.
- Alle barn på kartet får humøret senket ett trinn. Avisa skriver: *«Hvem står bak julekrisen?»*
- **+200 sjeler**, men mistanken går rett til rødt, og du trenger en advokat.

## Utstyr (eksempler)

| Ting | Pris | Brukes til |
|---|---|---|
| Bøtte med vann | gratis | Krittegninger, sandslott |
| Nål på lang stang | 20 kr | Ballonger på avstand |
| Grønnsåpe | 30 kr | Sklia i parken |
| Sjokolade | 40 kr | Hundene i parken |
| Falsk fasit | 60 kr | Matteprøven på skolen |
| Wi-Fi-hackerboks | 150 kr | Hjemme hos barna |

## Kontoret

Kontoret er hjemmebasen. Det vokser med deg.

| Trinn | Kontoret | Låser opp |
|---|---|---|
| 1. Gata | Kjellerbod med en madrass | Lager for utstyr, djevelens røde telefon (oppdrag) |
| 2. Nabolaget | Leilighet | **Rekruttering:** de første i teamet |
| 3. Byen | Kontorlokale | Isbilen, falsk klovn, dyrlege-kjede |
| 4. Landet | Skyskraper | **Reklamebyrå**, TV-kanal, lobbyister, advokat |
| 5. Verden | Hovedkvarter i en vulkan | Avlys jul, appen som sletter lagrede spill |

**Djevelens røde telefon** gir oppdrag med belønning: *«I dag: få 3 barn i parken til å gråte før klokka 15.»* Klarer
du det ikke, er djevelen skuffet og du får mindre livstid.

## Kartet

Kartet vokser når kontoret vokser. Første kart, **nabolaget**:
- **Parken:** sklie, sandkasse, dam, plen med hunder.
- **Skolen:** skolegård, klasserom (låst til trinn 2).
- **Kiosken:** kjøp utstyr og godteri. Barn handler her etter skolen.
- **Husene:** hjemme hos barna (Wi-Fi, puslespill, kakebaking).
- **Blokka:** kjellerboden der kontoret ditt er.

## Første versjon (det vi lager først)

Den minste versjonen som er morsom å spille:
- Ett kart (nabolaget) og kjellerboden som kontor.
- Erling som går rundt, 4 barn, 2 voksne med synskjegle.
- Ugagn-scenen med 3 ugagn: bøtte med vann, stjel godteri, mat måkene.
- Kroner, sjeler, livstid og mistanke.
- Ett ting å kjøpe (nål på stang) og én hjelper (Kevin).
- Fremtidsglimtet etter hvert barn.

Resten kommer etterpå, ett stykke av gangen, hver i sin egen PR.

## Teknisk (kort)

- Nettleserspill: Vite + TypeScript som nå, tegnet på et `<canvas>`.
- Kartet bygges av ruter (tiles) på 16 × 16 piksler, forstørret 3 ganger. Kartet lages i **Tiled** (gratis
  kartprogram) og lagres som JSON.
- Pikselgrafikk vi tegner selv eller tar fra gratis pakker med lisens som lar oss bruke dem (CC0).

## Åpne spørsmål
- Hva heter spillet og karen egentlig?
- Ugagn-scenen: vanlig meny med valg, eller små minispill (trykk fort, sikt og kast)?
- Skal tiden gå i dager (morgen, skole, ettermiddag, kveld) med forskjellige barn på forskjellige steder?
- Kan man tape alt, eller bare starte dagen på nytt?
