# Leefstijl

Persoonlijke leefstijl-app voor de telefoon: medicijnen, water, eten (foto's + koolhydraten), bewegen, gevoel, injecties en gewicht.

- `index.html` opmaak, `app.js` scherm en opslag, `logic.js` pure rekenregels, `config.js` standaardinstellingen, `voeding.js` voedingsgids, recepten en weekmenu.
- Gegevens en foto's staan op je toestel (of in je Claude-account bij de artifact-versie), nooit in deze repository. Persoonlijke instellingen vul je in via Instellingen › Back-up › plakken.
- Wat je bijhoudt: medicijnen, water (met drinkmomenten per dienst), eten, bewegen, gewicht en buikomvang, bijwerkingen, gevoel en injecties.
- Kalender: dagscore, water of gevoel per maand, met injecties en diensten erin, en een reeks goede dagen.
- 5-ploegenrooster: patroon (bijv. `VVLLNN----`) plus startdag; een dag met een eigen keuze wint.
- Injecties: vergeten dosis volgens de bijsluiter (binnen 4 dagen inhalen, anders overslaan; minstens 3 dagen ertussen).
- Opslaan: alles wordt bewaard zodra je een veld verlaat (of op Enter); de Opslaan-balk onderin bevestigt het. Elk invoerveld heeft een prullenbak, metingen, maaltijden en injecties ook; wissen kun je 7 seconden ongedaan maken.
- Gewicht: voortgang naar streefgewicht, % kwijt, mijlpalen, gem. per week. Bloedsuiker en buikomvang met eigen lijst en grafiek.
- Eten: koolhydraten én eiwit per maaltijd (Claude schat beide).
- Menu: weekmenu op je ploegrooster (gezinsgerecht ≤30 min met variant voor jou en voor de kids, ontbijt- en lunchidee, tip per dienst), boodschappenlijst om af te vinken en te delen, stoplichtgids "Wat mag?" met koolhydraten en eiwit per portie (met + direct bij Eten), en recepten. Data en functies in `voeding.js`.
- Injecties: wekelijkse herinnering in je eigen agenda (.ics).
- Export als CSV voor arts of diëtist.
- Tests: `npm test` (draait ook automatisch op GitHub).

Algemene leefstijlrichtlijnen, geen medisch advies.
