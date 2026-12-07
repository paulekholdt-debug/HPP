# HPP

Prosjektet til Henrik, Peter og Paul: **Pakten** (arbeidstittel), et nettleserspill sett ovenfra. Erling har en pakt
med djevelen: han lever for alltid, så lenge han gjør barn miserable. Gå rundt i nabolaget, gjør ugagn, få unger til
å grine, og bygg deg opp fra kjellerbod til imperium.

## Spill det

`npm run dev`, åpne http://localhost:5173.
- **Piltaster / WASD:** gå. **E** (eller Enter): gjør noe med det du står ved. **Esc:** lukk, eller åpne menyen (lydstyrke for musikk,
  lydeffekter og stemmer, tastene, hopp over opplæringen, lagre og gå til start).
- Første oppdrag er en opplæring: én ting om gangen i en grønn boks, og klokka står stille til du har spilt ditt første kort.
- Gå bort til et barn og trykk E for ugagn-scenen, et kortspill. Hvert kort er **Ta**, **Erte** eller **Lure**, og
  hver unge er svak for én type og tåler en annen (hintet står når du møter dem). Erting etter at tingen er tatt
  svir ekstra. Ungene husker deg: et kort du har brukt på en unge før, svir ett hakk mindre. En unge du har plaget,
  går unna når du kommer («på vakt»), og den som kjenner deg godt («kjenner deg!») roper når du kommer, så mistanken
  stiger og den voksne følger med fra start. De glemmer deg igjen etter et par minutter. Bråkete kort får den voksne som passer på til å følge med: blir måleren full, er du tatt. **V** venter
  til de ser bort, men da kommer ungen seg litt.
- Hold deg unna den gule synskjeglen til de voksne: blir du sett, stiger mistanken fort, og full mistanke betyr
  politiet. Da havner du på glattcelle på politistasjonen og velger i avhøret: tilstå (halvparten
  av kontantene og 60 dager), lyve (50 % sjanse) eller ringe advokat (40 kr fra Nettbanken). På skolen ser de lenger, mistanken stiger enda fortere, og blir du sett i over ett sekund, kaster de deg
  ut (døra er stengt i 30 sekunder).
- Telefonen på kontoret ringer til du svarer når djevelen har et nytt oppdrag.
- Hver unge som griner gir kroner, en sjel og 45 dager mer livstid. Går livstiden til 0, kommer djevelen.
- På kontoret (kjelleren i blokka): djevelens telefon gir oppdrag. PC-en har nettbutikken Rema 666 (utstyr, forkledning
  og ekstra kort), e-post fra djevelen med bonusoppdrag, og Nettbank (3 % rente i minuttet, og politiet kan ikke ta
  pengene der).
- Bussholdeplassen ved skolegården tar deg til nye steder, hvert med egne unger og voksne: lekeplassen (trinn 2),
  kjøpesenteret (trinn 3) og svømmehallen (trinn 4).
- Trinn 2 (5 sjeler): ansett Kevin (han går rundt i gata med rød caps og erter unger for deg, men blir han sett,
  stiger mistanken), og skoledøra i skolegården åpner (klasserom, korridor og gymsal, med rektor på vakt).
  Trinn 3 (12): reklamebyrået, kampanjer som gir mange sjeler på én gang, og Vanessa (lilla caps), som tar
  kjøpesenteret for deg. Trinn 4 (20): svømmehallen. Trinn 5 (30 sjeler): djevelen kommer tilbake, og du velger slutten.
- Rema 666 har mer fra trinn 2: falsk invitasjon, myke sko (alle kort ett hakk stillere), sykkel til hjelperne (dobbelt
  så raske) og en motivasjonsbok (samvittigheten deres holder dobbelt så lenge).
- Spillet lagrer seg selv i nettleseren. På startskjermen: Enter fortsetter, N starter et nytt spill.

## Installer (første gang)

Du trenger [Node 22+](https://nodejs.org) og git.

```bash
git clone https://github.com/paulekholdt-debug/HPP.git
cd HPP
npm install
```

`npm install` slår også på en git-hook som stopper push direkte til `main`.

## Kjør

```bash
npm run dev         # startsiden på http://localhost:5173
npm run typecheck   # sjekker TypeScript
npm test            # kjører testene
npm run build       # bygger siden til dist/
```

## Send en endring

Ingen pusher til `main`. Alt går via en pull request (PR), og **Paul vurderer og fletter inn**.

1. Hent det nyeste: `git switch main` og `git pull`.
2. Lag en gren: `git switch -c <navn>/<kort-tema>`, for eksempel `henrik/meny`.
3. Gjør endringen og commit i små steg.
4. Sjekk: `npm run typecheck` og `npm test`.
5. Push grenen og åpne en PR: `git push -u origin HEAD`, så `gh pr create` (eller knappen på GitHub).
   Fyll ut malen: hva er endret, hvorfor, hvordan det er sjekket.
6. CI kjører typecheck og test på GitHub. Paul ser på PR-en, og fletter den inn når den er grønn og god.
7. Etterpå: `git switch main`, `git pull`, `git branch -d <grenen>`.

## Grafikk

Pikselgrafikken er Kenneys **RPG Urban Pack** (CC0, fri bruk, også kommersielt):
`public/assets/urban.png`, lisensen i `public/assets/urban-LICENSE.txt`. Hvilken rute som er hva: `src/map.ts`
(`TILES`) og `src/content.ts` (`SPRITES`). Takk til Kenney (www.kenney.nl).

Skrifta er **Pixelify Sans** (SIL Open Font License 1.1, fri bruk, også kommersielt), lastet med
`@fontsource/pixelify-sans`. Bildene på kortene i barne-scenen er tegnet for hånd i `src/icons.ts`.

## Lyd

Stemmene i åpningsanimasjonen (`public/audio/intro/`), musikken i den (`public/audio/musikk/`) og lydeffektene (`public/audio/sfx/`) er laget med ElevenLabs (betalt Creator-abonnement, som
tillater kommersiell bruk). Replikkene står i `src/script.ts`: endrer du en replikk, lag lydfila på nytt.

Bakgrunnsmusikken er ikke i repoet: den er opphavsrettsbeskyttet. Legg en mp3 du selv har rett til å bruke i
`public/audio/lokal/musikk.mp3` (git ignorerer mappa), så spiller spillet den i gata. Uten fila er spillet stille.

Bruker du en kodeagent (Claude Code e.l.), leser den reglene i `AGENTS.md` og gjør disse stegene for deg.
