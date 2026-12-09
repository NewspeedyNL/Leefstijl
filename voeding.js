// Voeding: stoplichtgids, gezinsrecepten, weekmenu en boodschappen. Pure data en functies, getest met node --test.
// Waarden zijn afgeronde schattingen per gewone portie (bron: NEVO-tabel en etiketten). Check bij twijfel het etiket.
import { add, pd } from "./logic.js";

/** g = vrij eten, o = kleine portie, r = liever niet. */
export const KLEUREN = { g: ["Vrij eten", "#2E7D32"], o: ["Kleine portie", "#EF6C00"], r: ["Liever niet", "#C62828"] };

// [naam, groep, portie, koolhydraten g, eiwit g, kleur, tip]
export const VOEDING = [
  ["Broccoli", "Groente", "200 g", 4, 6, "g", ""],
  ["Bloemkool", "Groente", "200 g", 4, 4, "g", "Als rijst of puree: vervangt aardappel of rijst"],
  ["Sperziebonen", "Groente", "200 g", 6, 4, "g", ""],
  ["Spinazie", "Groente", "200 g", 2, 6, "g", ""],
  ["Courgette", "Groente", "200 g", 4, 3, "g", "Als courgetti: vervangt pasta"],
  ["Paprika", "Groente", "1 stuk", 6, 1, "g", ""],
  ["Tomaat", "Groente", "1 stuk", 3, 1, "g", ""],
  ["Komkommer", "Groente", "½ stuk", 2, 1, "g", "Goede snack"],
  ["Champignons", "Groente", "150 g", 1, 4, "g", ""],
  ["Prei", "Groente", "200 g", 6, 3, "g", ""],
  ["Spitskool / witte kool", "Groente", "200 g", 6, 3, "g", ""],
  ["Boerenkool", "Groente", "200 g", 4, 6, "g", ""],
  ["Andijvie / sla", "Groente", "200 g", 3, 3, "g", ""],
  ["Zuurkool", "Groente", "200 g", 2, 3, "g", ""],
  ["Wortel", "Groente", "100 g", 7, 1, "g", ""],
  ["Ui", "Groente", "1 stuk", 6, 1, "g", ""],
  ["Avocado", "Groente", "½ stuk", 1, 2, "g", ""],
  ["Doperwten", "Groente", "100 g", 9, 5, "o", ""],
  ["Mais", "Groente", "100 g", 16, 3, "o", ""],
  ["Ei", "Eiwit", "1 stuk", 0, 7, "g", ""],
  ["Kipfilet / kipdij", "Eiwit", "125 g", 0, 28, "g", ""],
  ["Rundergehakt", "Eiwit", "125 g", 0, 25, "g", "Liever mager of half-om-half"],
  ["Biefstuk / varkenshaas", "Eiwit", "125 g", 0, 28, "g", ""],
  ["Zalm", "Eiwit", "125 g", 0, 25, "g", ""],
  ["Witvis (kabeljauw, koolvis)", "Eiwit", "125 g", 0, 23, "g", ""],
  ["Tonijn (blik, in water)", "Eiwit", "1 blik", 0, 25, "g", ""],
  ["Garnalen", "Eiwit", "100 g", 0, 20, "g", ""],
  ["Tofu", "Eiwit", "100 g", 2, 12, "g", ""],
  ["Rookworst", "Eiwit", "¼ worst", 2, 9, "o", "Weinig koolhydraten, wel veel zout en vet"],
  ["Vleeswaren (kipfilet, rookvlees)", "Eiwit", "3 plakjes", 0, 9, "g", ""],
  ["Kwark / skyr naturel", "Zuivel", "150 g", 6, 15, "g", "Ontbijt dat lang vult"],
  ["Griekse yoghurt naturel", "Zuivel", "150 g", 5, 9, "g", ""],
  ["Yoghurt naturel", "Zuivel", "150 g", 6, 6, "g", ""],
  ["Hüttenkäse", "Zuivel", "100 g", 3, 12, "g", ""],
  ["Kaas", "Zuivel", "30 g", 0, 8, "g", "Met mate: veel vet en zout"],
  ["Melk (halfvol)", "Zuivel", "1 glas", 9, 7, "o", ""],
  ["Karnemelk", "Zuivel", "1 glas", 8, 7, "o", ""],
  ["Vla / pudding", "Zuivel", "150 g", 25, 5, "r", ""],
  ["Vruchtenyoghurt / drinkyoghurt", "Zuivel", "150 g", 20, 5, "r", "Neem naturel"],
  ["Linzen (gekookt)", "Peulvruchten", "100 g", 12, 9, "o", "Veel vezels en eiwit"],
  ["Kikkererwten (gekookt)", "Peulvruchten", "100 g", 14, 7, "o", ""],
  ["Kidneybonen (gekookt)", "Peulvruchten", "100 g", 13, 8, "o", ""],
  ["Volkorenbrood", "Brood en granen", "1 snee", 13, 4, "o", "Hooguit 1 snee"],
  ["Roggebrood", "Brood en granen", "1 snee", 17, 3, "o", ""],
  ["Volkoren knäckebröd", "Brood en granen", "1 stuk", 6, 1, "o", ""],
  ["Havermout", "Brood en granen", "40 g", 24, 5, "o", ""],
  ["Volkoren wrap", "Brood en granen", "1 stuk", 28, 5, "o", "Sla-blad als wrap: 0 g"],
  ["Witbrood / bolletje", "Brood en granen", "1 snee", 13, 3, "r", ""],
  ["Beschuit / crackers", "Brood en granen", "2 stuks", 14, 2, "r", ""],
  ["Croissant / krentenbol", "Brood en granen", "1 stuk", 25, 4, "r", ""],
  ["Muesli / cruesli / cornflakes", "Brood en granen", "50 g", 33, 4, "r", ""],
  ["Aardappel (gekookt)", "Aardappel, rijst, pasta", "2 kleine (150 g)", 24, 3, "o", "Half om half met bloemkool"],
  ["Zoete aardappel", "Aardappel, rijst, pasta", "150 g", 28, 2, "o", ""],
  ["Zilvervliesrijst (gekookt)", "Aardappel, rijst, pasta", "3 lepels (100 g)", 26, 3, "o", ""],
  ["Volkorenpasta (gekookt)", "Aardappel, rijst, pasta", "100 g", 26, 5, "o", ""],
  ["Quinoa (gekookt)", "Aardappel, rijst, pasta", "100 g", 19, 4, "o", ""],
  ["Witte rijst (gekookt)", "Aardappel, rijst, pasta", "150 g", 42, 4, "r", ""],
  ["Witte pasta (gekookt)", "Aardappel, rijst, pasta", "150 g", 42, 7, "r", ""],
  ["Couscous (bereid)", "Aardappel, rijst, pasta", "150 g", 35, 6, "r", ""],
  ["Friet", "Aardappel, rijst, pasta", "1 bakje (150 g)", 45, 5, "r", ""],
  ["Pizza", "Aardappel, rijst, pasta", "½ pizza", 50, 18, "r", ""],
  ["Aardbeien / frambozen", "Fruit", "150 g", 9, 1, "o", "Beste fruitkeus"],
  ["Mandarijn", "Fruit", "1 stuk", 7, 1, "o", ""],
  ["Kiwi", "Fruit", "1 stuk", 8, 1, "o", ""],
  ["Appel / peer", "Fruit", "1 stuk", 16, 0, "o", ""],
  ["Banaan", "Fruit", "1 stuk", 24, 1, "r", ""],
  ["Druiven", "Fruit", "125 g", 20, 1, "r", ""],
  ["Gedroogd fruit", "Fruit", "30 g", 20, 1, "r", ""],
  ["Vruchtensap / smoothie", "Fruit", "1 glas", 20, 1, "r", "Eet liever een heel stuk fruit"],
  ["Noten (ongezouten)", "Snacks", "handje (25 g)", 2, 5, "g", ""],
  ["Pindakaas (100% pinda)", "Snacks", "1 lepel", 2, 4, "g", ""],
  ["Kaasblokjes", "Snacks", "30 g", 0, 8, "g", ""],
  ["Olijven", "Snacks", "10 stuks", 1, 0, "g", ""],
  ["Gekookt ei", "Snacks", "1 stuk", 0, 7, "g", "Makkelijk mee naar je dienst"],
  ["Pure chocolade (85%)", "Snacks", "2 blokjes (20 g)", 4, 2, "o", ""],
  ["Chips", "Snacks", "zakje (25 g)", 13, 2, "r", ""],
  ["Koek / biscuit", "Snacks", "1 stuk", 10, 1, "r", ""],
  ["Snoep / chocoladereep", "Snacks", "1 reep (50 g)", 30, 3, "r", ""],
  ["Water, thee, koffie (zonder suiker)", "Drinken", "1 glas", 0, 0, "g", ""],
  ["Frisdrank", "Drinken", "1 glas", 26, 0, "r", ""],
  ["Light / zero frisdrank", "Drinken", "1 glas", 0, 0, "r", "Afspraak: geen zoetstoffen"],
  ["Bier", "Drinken", "1 glas", 8, 1, "r", "Alcohol: kans op hypo en misselijkheid"],
  ["Wijn", "Drinken", "1 glas", 1, 0, "r", "Alcohol: kans op hypo en misselijkheid"],
  ["Olijfolie / boter", "Vet en sauzen", "1 lepel", 0, 0, "g", ""],
  ["Pesto", "Vet en sauzen", "1 lepel", 1, 1, "g", ""],
  ["Mayonaise", "Vet en sauzen", "1 lepel", 0, 0, "o", "Veel vet"],
  ["Ketchup / zoete saus", "Vet en sauzen", "1 lepel", 4, 0, "r", ""],
  ["Mix- of saus-pakje", "Vet en sauzen", "1 portie", 8, 1, "r", "Vaak suiker; gebruik losse kruiden"],
];
export const GROEPEN = [...new Set(VOEDING.map((v) => v[1]))];

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
/** Zoekt op naam of groep (hoofdletters en accenten maken niet uit); kleur: '' | g | o | r. */
export function zoekVoeding(q, kleur = "") {
  const w = norm(q).split(/\s+/).filter(Boolean);
  return VOEDING.filter((v) => (!kleur || v[5] === kleur) && w.every((x) => norm(v[0] + " " + v[1]).includes(x)));
}

// Gezinsrecepten voor 4 personen, hooguit 30 minuten. ingr: [naam, hoeveelheid, eenheid, afdeling].
// jij: wat je zelf eet; kids: wat de kinderen erbij krijgen. kh: geschat voor jouw bord.
export const RECEPTEN = [
  { id: "traybake", naam: "Kip-groente uit de oven", min: 30, kh: 12, tags: [], ingr: [["kipdijfilet", 600, "g", "Vlees en vis"], ["paprika", 3, "st", "Groente en fruit"], ["courgette", 2, "st", "Groente en fruit"], ["rode ui", 2, "st", "Groente en fruit"], ["krieltjes", 500, "g", "Groente en fruit"], ["olijfolie", 1, "fles", "Houdbaar"]], jij: "Veel groente en kip, 3 krieltjes", kids: "Krieltjes erbij", stappen: "Oven 200 °C. Kip en groente in stukken, met olie en kruiden op een bakplaat. Krieltjes ernaast. 25 min bakken." },
  { id: "balletjes", naam: "Gehaktballetjes in tomatensaus met sperziebonen", min: 25, kh: 10, tags: [], ingr: [["rundergehakt", 500, "g", "Vlees en vis"], ["tomatenblokjes", 2, "blik", "Houdbaar"], ["sperziebonen", 600, "g", "Groente en fruit"], ["volkorenpasta", 250, "g", "Houdbaar"], ["ui", 1, "st", "Groente en fruit"]], jij: "Balletjes, saus en een berg sperziebonen", kids: "Volkorenpasta erbij", stappen: "Balletjes draaien en bruin bakken. Ui en tomatenblokjes erbij, 15 min zacht laten pruttelen. Bonen koken." },
  { id: "roerbak", naam: "Roerbak kip met broccoli en paprika", min: 20, kh: 10, tags: ["snel"], ingr: [["kipfilet", 500, "g", "Vlees en vis"], ["broccoli", 2, "st", "Groente en fruit"], ["paprika", 2, "st", "Groente en fruit"], ["bloemkoolrijst", 400, "g", "Groente en fruit"], ["zilvervliesrijst", 250, "g", "Houdbaar"], ["sojasaus (minder zout)", 1, "fles", "Houdbaar"], ["knoflook", 1, "bol", "Groente en fruit"]], jij: "Op bloemkoolrijst", kids: "Zilvervliesrijst erbij", stappen: "Kip in reepjes bruin bakken. Groente erbij, 5 min roerbakken. Scheut sojasaus en knoflook. Bloemkoolrijst 4 min in de pan." },
  { id: "frittata", naam: "Frittata met spinazie, champignons en kaas", min: 20, kh: 5, tags: ["snel", "vega"], ingr: [["eieren", 10, "st", "Zuivel en eieren"], ["spinazie", 300, "g", "Groente en fruit"], ["champignons", 250, "g", "Groente en fruit"], ["geraspte kaas", 100, "g", "Zuivel en eieren"], ["volkorenbrood", 1, "brood", "Brood"]], jij: "Groot stuk frittata met salade", kids: "Snee brood erbij", stappen: "Champignons en spinazie bakken. Losgeklopte eieren en kaas erover. Deksel erop, 10 min op laag vuur." },
  { id: "chili", naam: "Chili met veel groente", min: 30, kh: 18, tags: [], ingr: [["rundergehakt", 400, "g", "Vlees en vis"], ["kidneybonen", 1, "blik", "Houdbaar"], ["tomatenblokjes", 2, "blik", "Houdbaar"], ["paprika", 2, "st", "Groente en fruit"], ["ui", 1, "st", "Groente en fruit"], ["Griekse yoghurt", 1, "bak", "Zuivel en eieren"], ["volkoren wraps", 1, "pak", "Brood"]], jij: "Kom chili met een lepel yoghurt, geen wrap", kids: "In een wrap", stappen: "Gehakt rul bakken met ui en paprika. Tomaat, bonen en chilikruiden (los, geen pakje) erbij. 15 min pruttelen." },
  { id: "wraps", naam: "Wrap-avond met kipreepjes", min: 20, kh: 6, tags: ["snel"], ingr: [["kipreepjes", 500, "g", "Vlees en vis"], ["ijsbergsla", 1, "krop", "Groente en fruit"], ["tomaten", 4, "st", "Groente en fruit"], ["komkommer", 1, "st", "Groente en fruit"], ["geraspte kaas", 100, "g", "Zuivel en eieren"], ["volkoren wraps", 1, "pak", "Brood"]], jij: "Grote slabladeren als wrap", kids: "Gewone wraps", stappen: "Kipreepjes bakken met paprikapoeder. Groente snijden, iedereen vult zelf." },
  { id: "kerrie", naam: "Kip-kerrie met bloemkool en sperziebonen", min: 30, kh: 12, tags: [], ingr: [["kipdijfilet", 500, "g", "Vlees en vis"], ["bloemkool", 1, "st", "Groente en fruit"], ["sperziebonen", 400, "g", "Groente en fruit"], ["kokosmelk (light)", 1, "blik", "Houdbaar"], ["kerriepasta", 1, "pot", "Houdbaar"], ["zilvervliesrijst", 250, "g", "Houdbaar"]], jij: "Veel groente, geen rijst", kids: "Rijst erbij", stappen: "Kip bakken, kerriepasta erbij. Kokosmelk en groente erin, 15 min zacht koken." },
  { id: "burger", naam: "Burgers met ovengroente", min: 30, kh: 8, tags: [], ingr: [["hamburgers (rund)", 4, "st", "Vlees en vis"], ["courgette", 1, "st", "Groente en fruit"], ["paprika", 2, "st", "Groente en fruit"], ["zoete aardappel", 500, "g", "Groente en fruit"], ["hamburgerbroodjes (volkoren)", 2, "st", "Brood"], ["sla", 1, "zak", "Groente en fruit"]], jij: "Burger op een bord met sla en ovengroente", kids: "Broodje of zoete-aardappelpartjes", stappen: "Groente en zoete aardappel 25 min in de oven op 200 °C. Burgers bakken." },
  { id: "paprika", naam: "Gevulde paprika's met gehakt en kaas", min: 30, kh: 10, tags: [], ingr: [["rundergehakt", 400, "g", "Vlees en vis"], ["paprika", 4, "st", "Groente en fruit"], ["tomatenblokjes", 1, "blik", "Houdbaar"], ["geraspte kaas", 100, "g", "Zuivel en eieren"], ["zilvervliesrijst", 200, "g", "Houdbaar"], ["sla", 1, "zak", "Groente en fruit"]], jij: "2 paprikahelften met salade", kids: "Rijst erbij", stappen: "Gehakt bakken met tomaat. In halve paprika's, kaas erop, 20 min oven 200 °C." },
  { id: "shoarma", naam: "Kipshoarma met koolsalade en knoflooksaus", min: 25, kh: 8, tags: [], ingr: [["kipshoarma", 500, "g", "Vlees en vis"], ["witte kool (gesneden)", 400, "g", "Groente en fruit"], ["Griekse yoghurt", 1, "bak", "Zuivel en eieren"], ["knoflook", 1, "bol", "Groente en fruit"], ["komkommer", 1, "st", "Groente en fruit"], ["pita's (volkoren)", 1, "zak", "Brood"]], jij: "Bord met kool, shoarma en saus", kids: "In een pita", stappen: "Shoarma bakken. Kool met beetje olie en azijn. Yoghurt met knoflook als saus." },
  { id: "soep", naam: "Tomatensoep met balletjes en groente", min: 30, kh: 10, tags: [], ingr: [["soepballetjes", 300, "g", "Vlees en vis"], ["tomatenblokjes", 2, "blik", "Houdbaar"], ["soepgroente", 400, "g", "Groente en fruit"], ["bouillonblokjes (minder zout)", 1, "pak", "Houdbaar"], ["volkorenbrood", 1, "brood", "Brood"]], jij: "2 kommen soep", kids: "Brood erbij", stappen: "Groente fruiten, tomaat en 1 L bouillon erbij. 15 min koken, pureren, balletjes erin gaar laten worden." },
  { id: "stamppot", naam: "Boerenkoolstamppot half om half", min: 30, kh: 18, tags: [], ingr: [["boerenkool (gesneden)", 600, "g", "Groente en fruit"], ["aardappelen", 600, "g", "Groente en fruit"], ["bloemkool", 1, "st", "Groente en fruit"], ["rookworst", 1, "st", "Vlees en vis"]], jij: "Jouw deel stampen met bloemkool i.p.v. aardappel", kids: "Gewone stamppot", stappen: "Aardappel en bloemkool apart koken. Boerenkool laatste 10 min bij de aardappel. Stampen, apart een bloemkoolversie voor jou. Rookworst opwarmen." },
  { id: "shakshuka", naam: "Shakshuka (eieren in tomatensaus)", min: 25, kh: 10, tags: ["vega"], ingr: [["eieren", 8, "st", "Zuivel en eieren"], ["tomatenblokjes", 2, "blik", "Houdbaar"], ["paprika", 2, "st", "Groente en fruit"], ["ui", 1, "st", "Groente en fruit"], ["volkorenbrood", 1, "brood", "Brood"]], jij: "Eieren en saus, geen brood", kids: "Brood om te dippen", stappen: "Ui en paprika bakken, tomaat erbij, 10 min. Kuiltjes maken, eieren erin, deksel erop tot ze gestold zijn." },
  { id: "macaroni", naam: "Macaroni met groente-gehaktsaus", min: 25, kh: 8, tags: [], ingr: [["rundergehakt", 400, "g", "Vlees en vis"], ["courgette", 3, "st", "Groente en fruit"], ["wortel", 2, "st", "Groente en fruit"], ["tomatenblokjes", 1, "blik", "Houdbaar"], ["volkorenmacaroni", 250, "g", "Houdbaar"], ["geraspte kaas", 100, "g", "Zuivel en eieren"]], jij: "Saus over courgetti (1 courgette in slierten)", kids: "Met macaroni", stappen: "Gehakt bakken, geraspte wortel en courgette en tomaat erbij. Macaroni koken. Voor jou een courgette in slierten 2 min mee bakken." },
  { id: "zalm", naam: "Zalm uit de oven met broccoli", min: 25, kh: 6, tags: ["vis"], ingr: [["zalmfilet", 4, "st", "Vlees en vis"], ["broccoli", 2, "st", "Groente en fruit"], ["krieltjes", 500, "g", "Groente en fruit"], ["citroen", 1, "st", "Groente en fruit"]], jij: "Zalm met broccoli", kids: "Krieltjes erbij", stappen: "Zalm en broccoli 15 min op 200 °C. Krieltjes bakken." },
  { id: "kibbeling", naam: "Witvis uit de pan met spinazie", min: 20, kh: 4, tags: ["vis", "snel"], ingr: [["koolvisfilet", 600, "g", "Vlees en vis"], ["spinazie", 400, "g", "Groente en fruit"], ["aardappelen", 600, "g", "Groente en fruit"]], jij: "Vis met spinazie", kids: "Aardappelen erbij", stappen: "Vis in olie 3 min per kant bakken. Spinazie laten slinken." },
];

export const ONTBIJT = [
  ["Kwark of skyr met noten", 8, 20], ["Roerei met tomaat", 3, 14], ["2 gekookte eieren en komkommer", 2, 14],
  ["Griekse yoghurt met een paar aardbeien", 12, 10], ["1 snee roggebrood met ei of kaas", 17, 12], ["Omelet met kaas en champignons", 2, 20],
];
export const LUNCH = [
  ["Salade met kip of ei", 6, 30], ["Restje van gisteravond", 10, 25], ["Kom soep met balletjes", 10, 15],
  ["Hüttenkäse met tomaat en komkommer", 6, 14], ["Slawraps met kipfilet en kaas", 3, 20], ["1 snee volkoren met ei en rauwkost", 15, 12],
];
/** Meenemen naar je dienst (vroeg, laat, nacht). */
export const MEENEEM = ["Gekookte eieren", "Kaasblokjes", "Rolletjes kipfilet of rookvlees", "Komkommer, snoeptomaatjes, paprika", "Bakje kwark", "Soep in een thermosbeker", "Handje noten", "Restje van het avondeten"];
export const BASIS = [["eieren", 10, "st", "Zuivel en eieren"], ["magere kwark of skyr", 2, "bak", "Zuivel en eieren"], ["komkommer", 2, "st", "Groente en fruit"], ["snoeptomaatjes", 1, "bak", "Groente en fruit"], ["noten (ongezouten)", 1, "zak", "Houdbaar"], ["kipfilet (beleg)", 1, "pak", "Vlees en vis"]];

export const recept = (id) => RECEPTEN.find((r) => r.id === id) || null;
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Maandag van de week waarin d valt. */
export const maandag = (d) => add(d, -((pd(d).getDay() + 6) % 7));

/**
 * Weekmenu: 7 avondmaaltijden vanaf maandag. Geen herhaling binnen de week en zo min mogelijk uit de vorige week.
 * mijd: tags die je niet wilt (bijv. ['vis']). diensten: 7 diensten; op vroeg/laat/nacht krijgen snelle recepten voorrang.
 * vast: { dagIndex: receptId } blijft staan.
 */
export function planWeek(maandagDs, { mijd = [], vorige = [], diensten = [], vast = {} } = {}) {
  const pool = RECEPTEN.filter((r) => !r.tags.some((t) => mijd.includes(t)));
  if (!pool.length) return Array(7).fill(null);
  const start = hash(maandagDs) % pool.length, rij = [...pool.slice(start), ...pool.slice(0, start)];
  const gebruikt = new Set(Object.values(vast)), uit = Array(7).fill(null);
  for (let i = 0; i < 7; i++) if (vast[i]) uit[i] = vast[i];
  const kies = (voorkeur) => rij.find((r) => !gebruikt.has(r.id) && !vorige.includes(r.id) && voorkeur(r)) || rij.find((r) => !gebruikt.has(r.id) && voorkeur(r)) || rij.find((r) => !gebruikt.has(r.id)) || rij[0];
  for (let i = 0; i < 7; i++) {
    if (uit[i]) continue;
    const druk = ["vroeg", "laat", "nacht"].includes(diensten[i]);
    const r = kies((x) => !druk || x.min <= 25);
    uit[i] = r.id; gebruikt.add(r.id);
  }
  return uit;
}
/** Volgende recept voor 'wisselen', overslaand wat al in de week staat en wat je mijdt. */
export function wissel(huidig, week, mijd = []) {
  const pool = RECEPTEN.filter((r) => !r.tags.some((t) => mijd.includes(t)));
  const i = pool.findIndex((r) => r.id === huidig);
  for (let n = 1; n <= pool.length; n++) { const r = pool[(i + n + pool.length) % pool.length]; if (!week.includes(r.id)) return r.id; }
  return huidig;
}

const AFDELING = ["Groente en fruit", "Vlees en vis", "Zuivel en eieren", "Brood", "Houdbaar"];
/** Boodschappen voor een lijst recept-ids, geschaald naar het aantal personen (recepten zijn voor 4), plus basis voor ontbijt en lunch. */
export function boodschappen(ids, personen = 4, metBasis = true) {
  const f = Math.max(1, +personen || 4) / 4, m = new Map();
  const bij = ([naam, n, e, afd], schaal) => { const k = naam + "|" + e, o = m.get(k) || { naam, n: 0, e, afd }; o.n += n * schaal; m.set(k, o); };
  (ids || []).map(recept).filter(Boolean).forEach((r) => r.ingr.forEach((x) => bij(x, f)));
  if (metBasis) BASIS.forEach((x) => bij(x, 1));
  const rond = (o) => (o.e === "g" ? Math.ceil(o.n / 50) * 50 : Math.ceil(o.n - 1e-9));
  const uit = [...m.values()].map((o) => ({ ...o, n: rond(o) }));
  return AFDELING.map((a) => [a, uit.filter((o) => o.afd === a).sort((x, y) => x.naam.localeCompare(y.naam, "nl"))]).filter(([, l]) => l.length);
}
export const hoeveel = (o) => (o.e === "g" ? (o.n >= 1000 ? String(o.n / 1000).replace(".", ",") + " kg" : o.n + " g") : o.n + " " + o.e);
/** Platte tekst voor WhatsApp of notities; afgevinkte items vallen weg. */
export const lijstTekst = (groepen, af = {}) => groepen.map(([a, l]) => { const r = l.filter((o) => !af[o.naam]); return r.length ? a + ":\n" + r.map((o) => "- " + o.naam + " (" + hoeveel(o) + ")").join("\n") : ""; }).filter(Boolean).join("\n\n");
