# HPP

Prosjektet til Henrik, Peter og Paul. Hva det blir (et spill, nettsider eller noe annet) er ikke bestemt ennå:
startkoden er en tom side med Vite + TypeScript.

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

Bruker du en kodeagent (Claude Code e.l.), leser den reglene i `AGENTS.md` og gjør disse stegene for deg.
