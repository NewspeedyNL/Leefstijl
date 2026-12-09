import * as L from "./logic.js";
import { DEF, MT, MN, SITES, SHIFT, MEALS } from "./config.js";
const {pad,ds,pd,add,diff,esc,DAG,MND,nice}=L;
const TODAY=ds(new Date());
let mem={},db=null,uid=null,cur=TODAY,wk=0;
try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('ls:'))mem[k.slice(3)]=JSON.parse(localStorage.getItem(k))}}catch(e){}
const S=()=>({...DEF,...(mem.set||{})});
const D=d=>mem['d-'+d]||{k:'d-'+d};
const timers={};
function put(k,v){v={...v,k};mem[k]=v;try{localStorage.setItem('ls:'+k,JSON.stringify(v))}catch(e){}
 if(db){clearTimeout(timers[k]);timers[k]=setTimeout(()=>db.collection('data/users/'+uid).doc(k).set(v).catch(()=>{}),700)}}
function setD(d,f){put('d-'+d,{...D(d),...f})}
const weekNo=d=>L.weekNo(S().start,d);
const stepGoal=w=>L.stepGoal(S().steps0,w);
const walkGoal=L.walkGoal,doseFor=L.doseFor,CHK=L.CHK;
const injDays=d=>L.isInjDay(S().start,d);
const nextInj=d=>L.nextInj(S().start,d);
const injList=()=>Object.values(mem).filter(v=>v.k&&v.k.startsWith('i-')).sort((a,b)=>a.k<b.k?-1:1);
const nextSite=()=>L.nextSite(injList().at(-1)?.site,SITES);
const isKracht=d=>L.isKracht(S().start,S().kracht,d);
const score=d=>L.score(D(d),S(),d);
const dienst=d=>L.dienstVoor(D(d),S(),d);
const injDatums=()=>injList().map(v=>v.k.slice(2));
function head(){const s=S(),w=weekNo(TODAY),ni=nextInj(TODAY),dd=diff(TODAY,ni);
 document.getElementById('hsub').textContent=w<1?'Start over '+(-diff(s.start,TODAY))+' dagen · '+nice(s.start):'Week '+w+' van je traject';
 document.getElementById('hinj').textContent=dd===0?'Vandaag':nice(ni);
 document.getElementById('hinj2').textContent=doseFor(Math.max(1,weekNo(ni)))+' · '+nextSite();
 document.getElementById('hgoal').textContent=stepGoal(Math.max(1,w)).toLocaleString('nl-NL')+' stappen';
 document.getElementById('hgoal2').textContent=walkGoal(Math.max(1,w))+' min bewegen · '+(s.water/4)+' L water'}

function vVandaag(){const x=D(cur),w=Math.max(1,weekNo(cur)),sh=dienst(cur),[n,t]=score(cur),s=S(),st=L.dosisStatus(s.start,injDatums(),cur),rk=L.reeks(D,s,TODAY);
 const gl=Array.from({length:Math.max(s.water,x.water||0)},(_,i)=>'<span class="gl'+(i<(x.water||0)?' f':'')+'"></span>').join('');
 let h='<div class="row" style="margin-top:16px"><button data-a="prev" aria-label="Vorige dag">‹</button><h2 style="margin:0;flex:1;text-align:center">'+(cur===TODAY?'Vandaag, ':'')+nice(cur)+'</h2><button data-a="next" aria-label="Volgende dag">›</button></div>';
 h+='<div class="ring"><div class="big">'+n+'/'+t+'</div><div>'+(n===t?'Alles gehaald. Sterk!':n>=t/2?'Goed bezig, nog '+(t-n)+' te gaan.':'Elke stap telt. Begin met water.')+(rk>1&&cur===TODAY?'<br>'+rk+' goede dagen op rij':'')+'</div></div>'+dosisMelding(st,w);
 h+='<h3>Dienst</h3><select data-f="dienst">'+Object.entries(SHIFT).map(([k,v])=>'<option value="'+k+'"'+(k===sh?' selected':'')+'>'+v+'</option>').join('')+'</select>';
 const mx=x.med||{},mt=MT[sh];h+='<h3>Medicijnen</h3>'+['ontbijt','avond','slapen'].map(m=>(s.meds||[]).filter(z=>z.m===m).map(z=>'<label class="chk"><input type="checkbox" data-m="'+esc(z.id)+'"'+(mx[z.id]?' checked':'')+'><span><b>'+mt[m]+'</b> '+esc(z.n)+' · '+esc(z.d)+'<small>'+MN[m]+(sh!=='vrij'&&m!=='ontbijt'&&sh!=='vroeg'?' ('+SHIFT[sh].split(' (')[0].toLowerCase()+')':'')+'. '+esc(z.x)+'</small></span></label>').join('')).join('')+(sh==='nacht'?'<p class="note">Bij nachtdienst: vraag je apotheek op welk moment je je medicijnen het beste neemt.</p>':'');
 h+='<h3>Water ('+(x.water||0)+' van '+s.water+' glazen à 250 ml)</h3><div class="water"><button data-a="w-">−</button><div class="glasses">'+gl+'</div><button class="pri" data-a="w+">+</button><button data-a="w2" aria-label="Halve liter erbij">+½ L</button></div><p class="note">Drinkmomenten ('+SHIFT[sh].split(' (')[0].toLowerCase()+'): '+L.waterPlan(MT[sh],s.water).join(' · ')+'. Thee en koffie zonder suiker tellen mee.</p>'+(L.uitdroging(x,s)?'<div class="warn">Je hebt klachten en drinkt weinig. Mounjaro kan bij misselijkheid, braken of diarree uitdroging geven, en dat kan je nieren belasten. Drink kleine slokjes, vaak. Kun je niets binnenhouden, plas je weinig of word je duizelig: bel je huisarts.</div>':'');
 h+='<h3>Eten</h3>'+CHK.map(c=>'<label class="chk"><input type="checkbox" data-c="'+c[0]+'"'+(x[c[0]]?' checked':'')+'><span>'+c[1]+'<small>'+c[2]+'</small></span></label>').join('');
 h+='<h3>Bewegen</h3><div class="grid2"><label>Stappen <span class="note">doel '+stepGoal(w).toLocaleString('nl-NL')+'</span><input type="number" inputmode="numeric" data-n="steps" value="'+esc(x.steps??'')+'"></label><label>Bewegen (min) <span class="note">doel '+walkGoal(w)+'</span><input type="number" inputmode="numeric" data-n="walk" value="'+esc(x.walk??'')+'"></label></div>';
 if(isKracht(cur))h+='<label class="chk"><input type="checkbox" data-c="kracht"'+(x.kracht?' checked':'')+'><span>Krachtoefeningen thuis (15 min)<small>Stoel-squats, wandpush-ups, brug, 2×10. Spiermassa behouden tijdens afvallen.</small></span></label>';
 h+='<h3>Meten</h3><div class="grid2"><label>Bloedsuiker (mmol/L)<input type="number" step="0.1" inputmode="decimal" data-n="bg" value="'+esc(x.bg??'')+'"></label><label>Gewicht (kg)<input type="number" step="0.1" inputmode="decimal" data-n="kg" value="'+esc(x.kg??'')+'"></label><label>Buikomvang (cm)<input type="number" step="0.5" inputmode="decimal" data-n="taille" value="'+esc(x.taille??'')+'"></label></div><p class="note">Weeg 1× per week op je injectiedag, nuchter. Buikomvang 1× per maand, ter hoogte van de navel.</p>';
 h+='<label>Misselijkheid<select data-f="mis">'+['geen','licht','matig','erg'].map((v,i)=>'<option value="'+i+'"'+(+(x.mis||0)===i?' selected':'')+'>'+v+'</option>').join('')+'</select></label>';
 h+='<div class="row">'+[['braken','Braken'],['diarree','Diarree'],['obstipatie','Verstopping']].map(([k,t])=>'<label class="chk" style="border:0"><input type="checkbox" data-c="'+k+'"'+(x[k]?' checked':'')+'>'+t+'</label>').join('')+'</div>';
 h+='<label>Notitie<textarea rows="2" data-f="note">'+esc(x.note||'')+'</textarea></label>';
 h+='<h3>Eetmomenten · '+SHIFT[sh]+'</h3>'+MEALS[sh].map(m=>'<div class="meal"><b>'+m[0]+'</b><div><strong>'+m[1]+'</strong><small>'+m[2]+'</small></div></div>').join('');
 return h}

function vWeek(){const base=add(TODAY,wk*7-((pd(TODAY).getDay()+6)%7));let h='<div class="row" style="margin-top:16px"><button data-a="wk-" aria-label="Vorige week">‹</button><h2 style="margin:0;flex:1;text-align:center">Week van '+nice(base)+'</h2><button data-a="wk+" aria-label="Volgende week">›</button></div><p class="note">'+(S().rooster?.aan?'Diensten komen uit je 5-ploegenrooster (Instellingen). Wijk je af, kies dan hier de dienst van die dag.':'Plan je diensten vooruit, of zet je 5-ploegenrooster aan bij Instellingen.')+'</p>';
 for(let i=0;i<7;i++){const d=add(base,i),x=D(d),w=Math.max(1,weekNo(d)),[n,t]=score(d);
  h+='<div class="day'+(d===TODAY?' today':'')+'"><div><b>'+nice(d).split(' ').slice(0,2).join(' ')+'</b><br><span class="note">'+(diff(d,TODAY)>=0&&weekNo(d)>=1?n+'/'+t:'')+'</span></div><div>'+(injDays(d)?'<span class="tag">Injectie '+doseFor(w)+'</span>':'')+(isKracht(d)?'<span class="tag p">Kracht</span>':'')+'<span class="note">'+walkGoal(w)+' min · '+stepGoal(w).toLocaleString('nl-NL')+' st.</span></div><select data-wd="'+d+'" aria-label="Dienst">'+Object.keys(SHIFT).map(k=>'<option value="'+k+'"'+(k===dienst(d)?' selected':'')+'>'+k+'</option>').join('')+'</select></div>'}
 h+='<h3>Opbouw bewegen</h3><p>Afspraak: opbouwen naar 1 uur matig/intensief bewegen per dag. Start op 10 min, elke week +5 min (1 uur vanaf week 11). Stappen +500 per week vanaf '+S().steps0.toLocaleString('nl-NL')+'. Kracht thuis vanaf week 3 op de gekozen dagen. Stem de opbouw af met je huisarts of bedrijfsarts.</p>';
 return h}

const MOMENT=['Ontbijt','Lunch','Avondeten','Tussendoor'];
const meals=d=>Object.values(mem).filter(v=>v.k&&v.k.startsWith('f-'+d+'-')).sort((a,b)=>a.k<b.k?-1:1);
let assets=null,sample=null,bezig=false,melding='',bkmsg='';
function vFotos(){const s=S(),m=meals(cur),tot=L.khTotaal(m);
 let h='<div class="row" style="margin-top:16px"><button data-a="prev" aria-label="Vorige dag">‹</button><h2 style="margin:0;flex:1;text-align:center">Eten '+(cur===TODAY?'vandaag':nice(cur))+'</h2><button data-a="next" aria-label="Volgende dag">›</button></div>';
 h+='<div class="ring"><div class="big">'+tot+' g</div><div>koolhydraten vandaag'+(s.khdoel?' · doel max '+esc(s.khdoel)+' g':'')+'<br><span style="font-size:13px">'+m.length+' maaltijd'+(m.length===1?'':'en')+' vastgelegd. Schattingen, geen exacte waarden.</span></div></div>';
 h+='<div class="box"><div class="grid2"><label>Moment<select id="fm">'+MOMENT.map(v=>'<option>'+v+'</option>').join('')+'</select></label><label>Wat at je? (optioneel)<input type="text" id="ft" placeholder="bijv. 2 eieren, 1 snee brood"></label></div>';
 h+='<div class="row" style="margin-top:10px"><label class="btn pri" style="flex:1">Foto maken<input id="ff" type="file" accept="image/*" capture="environment" hidden></label><button data-a="ftekst" style="flex:1">Alleen tekst</button></div>';
 h+='<p class="note" id="fmsg">'+esc(bezig?'Claude kijkt naar je maaltijd…':melding||(sample?'Claude schat de koolhydraten. Pas het getal aan als je het beter weet.':'Schatten met Claude werkt in de Claude-app als je bent ingelogd; je kunt het getal ook zelf invullen.'))+'</p></div>';
 h+=m.map(x=>'<div class="mealc">'+(x.img?'<img src="/_blob/'+encodeURIComponent(x.img)+'" alt="Foto van '+esc(x.gerecht||x.moment)+'">':'')+'<div><b>'+esc(x.moment)+'</b> · '+esc(x.gerecht||x.tekst||'Maaltijd')+(x.zeker?'<span class="note"> (zekerheid '+esc(x.zeker)+')</span>':'')+'<label class="row" style="margin:6px 0">Koolhydraten (g)<input type="number" inputmode="numeric" data-fk="'+esc(x.k)+'" value="'+esc(x.kh??'')+'" style="width:7em"></label>'+(x.tip?'<p class="note" style="margin:0">'+esc(x.tip)+'</p>':'')+'<button data-fdel="'+esc(x.k)+'" style="margin-top:6px">Verwijderen</button></div></div>').join('');
 return h}
async function verklein(f){const b=await createImageBitmap(f),r=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*r);c.height=Math.round(b.height*r);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(ok=>c.toBlob(ok,'image/jpeg',.8))}
async function nieuweMaaltijd(file){const moment=document.getElementById('fm').value,tekst=document.getElementById('ft').value.trim(),k='f-'+cur+'-'+Date.now();
 const rec={moment,tekst,kh:'',t:Date.now()};bezig=true;melding='';render();
 try{let blob=null;if(file){blob=await verklein(file);if(assets){try{rec.img=(await assets.upload(blob)).id}catch(e){melding='Foto opslaan lukte niet; de schatting gaat door.'}}}
  if(sample&&(blob||tekst)){try{const opts=blob?{images:[blob]}:{};let r=null;try{r=L.parseKh(await sample.json(L.KH_PROMPT(moment,tekst),opts))}catch(e){r=L.parseKh((await sample(L.KH_PROMPT(moment,tekst),opts)).text)}
   if(r)Object.assign(rec,r);else melding='Claude kon geen schatting maken. Vul het getal zelf in.'}catch(e){melding=e&&e.code==='rate_limited'?'Even te veel verzoeken, probeer het zo opnieuw.':'Schatten lukte nu niet. Vul het getal zelf in.'}}
 }finally{bezig=false;put(k,rec);render()}}
function vEten(){const s=S();return vFotos()+'<h2>Eten bij Mounjaro</h2><div class="warn">Mounjaro remt je eetlust. Juist dan zijn eiwit, water en groente belangrijk. Gebruik je ook insuline of andere bloedsuikerverlagers, overleg dan met je arts over de kans op een hypo. Wees zuinig met alcohol.</div>'+
 '<h3>Afspraken zorgverlener</h3><ul><li>Eet van een klein bord</li><li>Eet voeding, geen vulling</li><li><b>Zeer terughoudend met koolhydraten</b></li><li>Geen of weinig zoetstoffen, zoet verminderen</li><li>Durf je portie te verkleinen</li><li>2 tot 3 liter water per dag</li><li>3 vaste maaltijden; eind van de middag zo nodig stukje fruit of wat noten</li><li>Bewegen opbouwen naar 1 uur matig/intensief per dag</li></ul><h3>Je bord</h3><div class="grid2"><div class="box"><b>½ groente</b><br><span class="note">Alle soorten, ook diepvries</span></div><div class="box"><b>¼ eiwit</b><br><span class="note">Kip, vis, ei, peulvruchten, kwark</span></div><div class="box"><b>Weinig koolhydraten</b><br><span class="note">Zeer terughoudend. Liever geen, anders klein en volkoren</span></div><div class="box"><b>Water</b><br><span class="note">'+s.water+' glazen = '+(s.water/4)+' L per dag</span></div></div>'+
 '<h3>Dagdoelen</h3><table><tr><th>Wat</th><th class="num">Doel</th></tr><tr><td>Eiwit</td><td class="num">± '+s.prot+' g (aanname)</td></tr><tr><td>Koolhydraten</td><td class="num">zo weinig mogelijk</td></tr><tr><td>Groente</td><td class="num">250 g</td></tr><tr><td>Fruit</td><td class="num">max 1 stukje</td></tr><tr><td>Water</td><td class="num">'+(s.water/4)+' L+</td></tr></table>'+
 '<h3>Ruilen</h3><table class="stack"><tr><th>Nu</th><th>Liever</th></tr>'+[['Frisdrank, sap, light/zero','Water, spa, thee'],['Zoetjes in koffie/thee','Zonder; went binnen 2 weken'],['Witbrood, croissant','Eieren of kwark; anders 1 snee volkoren'],['Chips, koek','Noten 25 g, kaas, komkommer'],['Snack- of fastfood','Kip/vis met groente uit de pan'],['Zoete yoghurt','Magere kwark of skyr naturel'],['Bord pasta/rijst','Extra groente, hooguit een paar lepels volkoren'],['Bier, wijn','Alcoholvrij of niet; alcohol verhoogt hypo- en misselijkheidsrisico']].map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('')+'</table>'+
 '<h3>Bij misselijkheid</h3><p>Kleine porties, langzaam eten, stoppen bij vol, weinig vet en gefrituurd, genoeg drinken. Aanhoudend braken, hevige buikpijn of niet kunnen drinken: bel je huisarts.</p><p class="note">Een diëtist (via verwijzing) kan dit omzetten naar een persoonlijk plan; vaak wordt dat vergoed.</p>'}

function vInj(){const l=injList(),s=S();let h='<h2>Injecties</h2><p>Eén keer per week op een vaste dag ('+DAG[pd(s.start).getDay()]+'dag). Startdatum '+nice(s.start)+'. Eerste maand 2,5 mg.</p>';
 h+='<h3>Zo injecteer je</h3><ol><li>Dop van de pen</li><li>Pennaald erop</li><li>2 dopjes eraf</li><li>Dosering zetten: helemaal doordraaien</li><li>Injecteren in de buik, 10 tellen laten zitten</li><li>Naald uit de buik halen</li><li>Pennaald van de pen afdraaien</li><li>Dop weer op de pen</li></ol><p class="note">Bewaar de pen die je gebruikt op kamertemperatuur, onder 25 °C.</p>';
 h+='<div class="box"><h3 style="margin-top:0">Injectie vastleggen</h3><div class="grid2"><label>Datum<input type="date" id="idt" value="'+(diff(s.start,TODAY)<0?s.start:TODAY)+'"></label><label>Dosis<select id="img">'+['2.5','5','7.5','10','12.5','15'].map(v=>'<option'+(v===(l.at(-1)?.mg||'2.5')?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div><label>Prikplek<select id="isite">'+SITES.map(v=>'<option'+(v===nextSite()?' selected':'')+'>'+v+'</option>').join('')+'</select></label><p><button class="pri" data-a="inj">Opslaan</button></p><p class="note">Afgesproken plek is de buik; wissel elke week links en rechts.</p></div>';
 const ob=L.dosisOpbouw(l.map(v=>({d:v.k.slice(2),mg:v.mg})),TODAY),td=L.teDichtBij(injDatums());
 if(ob)h+='<p>Nu <b>'+String(ob.mg).replace('.',',')+' mg</b>, week '+ob.weken+' op deze dosis.'+(ob.volgende?' Volgens de bijsluiter kan je arts na minstens 4 weken verhogen naar '+String(ob.volgende).replace('.',',')+' mg. Bespreek het; verhoog nooit zelf.':'')+'</p>';
 if(td.length)h+='<div class="warn">Er zitten minder dan 3 dagen tussen twee injecties ('+td.map(nice).join(', ')+'). Klopt de datum?</div>';
 h+='<h3>Vergeten?</h3><p>Binnen 4 dagen na je vaste dag: alsnog nemen. Meer dan 4 dagen: overslaan, volgende week gewoon verder. Nooit dubbel; altijd minstens 3 dagen tussen twee injecties.</p>';
 h+='<h3>Logboek</h3>'+(l.length?'<table><tr><th>Datum</th><th class="num">mg</th><th>Plek</th><th></th></tr>'+l.slice().reverse().map(v=>'<tr><td>'+nice(v.k.slice(2))+'</td><td class="num">'+esc(v.mg).replace('.',',')+'</td><td>'+esc(v.site)+'</td><td class="num"><button data-del="'+esc(v.k)+'" aria-label="Verwijder">×</button></td></tr>').join('')+'</table>':'<p class="note">Nog geen injecties. Je eerste staat gepland op '+nice(s.start)+'.</p>');
 h+='<h3>Opbouwschema</h3><table><tr><th>Weken</th><th class="num">Dosis</th><th>Wanneer</th></tr><tr><td>1–4</td><td class="num">2,5 mg</td><td>'+nice(s.start)+' – '+nice(add(s.start,21))+' (afspraak)</td></tr><tr><td>vanaf 5</td><td class="num">?</td><td>vanaf '+nice(add(s.start,28))+': dosis volgens je arts</td></tr></table><p class="note">Pas de dosis nooit zelf aan.</p>';
 return h}

function vGewicht(){const s=S(),pts=Object.values(mem).filter(v=>v.k&&v.k.startsWith('d-')&&v.kg).map(v=>({d:v.k.slice(2),kg:+v.kg})).sort((a,b)=>a.d<b.d?-1:1);
 const last=pts.at(-1)?.kg??(+s.kg0||''),bmi=last&&+s.len?last/((s.len/100)**2):0,dif=last&&+s.kg0?last-s.kg0:null;
 let h='<h2>Gewicht</h2>'+(!+s.kg0||!+s.len?'<p class="note">Vul je startgewicht en lengte in bij <a href="#instellingen">Instellingen</a>.</p>':'')+'<div class="grid2"><div class="box"><span class="note">Nu</span><div class="big">'+(last?String(last).replace('.',','):'–')+'</div>kg</div><div class="box"><span class="note">Verschil met start</span><div class="big">'+(dif===null?'–':(dif>0?'+':'')+dif.toFixed(1).replace('.',','))+'</div>kg · BMI '+(bmi?bmi.toFixed(1).replace('.',','):'–')+'</div></div>';
 h+='<div class="row"><input type="number" step="0.1" inputmode="decimal" id="kgin" placeholder="kg vandaag" style="flex:1"><button class="pri" data-a="kg">Opslaan</button></div>';
 h+=pts.length>1?'<div class="fig"><svg id="chart" role="img" aria-label="Gewichtsverloop"></svg></div>':'<p class="note">Weeg 1× per week, zelfde dag en tijd (bijv. injectiedag, nuchter). Vanaf 2 metingen zie je hier een grafiek.</p>';
 h+=pts.length?'<table><tr><th>Datum</th><th class="num">kg</th></tr>'+pts.slice().reverse().map(p=>'<tr><td>'+nice(p.d)+'</td><td class="num">'+String(p.kg).replace('.',',')+'</td></tr>').join('')+'</table>':'';
 return h}

function vSet(){const s=S();const f=(k,l,t='number',x='')=>'<label>'+l+'<input type="'+t+'" data-s="'+k+'" value="'+esc(s[k])+'" '+x+'></label>';
 return '<h2>Instellingen</h2><div class="grid2">'+f('start','Startdatum (1e injectie)','date')+f('kg0','Startgewicht (kg)','number','step="0.1"')+f('len','Lengte (cm)')+f('goal','Streefgewicht (kg, optioneel)')+f('prot','Eiwit per dag (g)')+f('water','Water (glazen à 250 ml)')+f('steps0','Startdoel stappen')+f('khdoel','Koolhydraten max per dag (g, optioneel)')+'</div><h3>5-ploegenrooster</h3><label class="chk"><input type="checkbox" data-r="aan"'+(s.rooster.aan?' checked':'')+'><span>Rooster gebruiken<small>Zet aan als je in ploegen werkt; anders staat alles op vrij.</small></span></label><div class="grid2"><label>Patroon<input type="text" data-r="patroon" value="'+esc(s.rooster.patroon)+'" autocapitalize="characters"></label><label>Eerste dag van het patroon<input type="date" data-r="anker" value="'+esc(s.rooster.anker)+'"></label></div><p class="note">V = vroeg, L = laat, N = nacht, - = vrij. Bijvoorbeeld VVLLNN---- (10 dagen). Komende 10 dagen: '+Array.from({length:10},(_,i)=>{const d=add(TODAY,i);return L.dienstVoor({},s,d)[0].toUpperCase()}).join(' ')+'</p><h3>Krachtdagen</h3><div class="row">'+[1,2,3,4,5,6,0].map(i=>'<label class="chk" style="border:0"><input type="checkbox" data-kd="'+i+'"'+(s.kracht.includes(i)?' checked':'')+'>'+DAG[i]+'</label>').join('')+'</div><h3>Medicijnen</h3>'+(s.meds||[]).map((z,i)=>'<div class="box"><div class="grid2"><label>Naam<input type="text" data-mi="'+i+'" data-mk="n" value="'+esc(z.n)+'"></label><label>Hoeveel<input type="text" data-mi="'+i+'" data-mk="d" value="'+esc(z.d)+'"></label><label>Moment<select data-mi="'+i+'" data-mk="m">'+Object.entries(MN).map(([k,v])=>'<option value="'+k+'"'+(k===z.m?' selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Notitie<input type="text" data-mi="'+i+'" data-mk="x" value="'+esc(z.x)+'"></label></div><p><button data-a="mdel" data-i="'+i+'">Verwijderen</button></p></div>').join('')+'<p><button class="pri" data-a="madd">Medicijn toevoegen</button></p><h3>Back-up</h3><p class="note">Je gegevens staan alleen op dit toestel. Maak af en toe een back-up, of plak hier een back-up of instellingencode om alles in één keer te vullen.</p><p><button data-a="bexp">Back-up maken</button> <button data-a="bimp">Back-up of code plakken</button></p><textarea id="bk" rows="4" hidden aria-label="Back-up (JSON)"></textarea><p><button class="pri" data-a="bok" id="bkok" hidden>Inlezen</button></p>'+(bkmsg?'<p class="note" role="status">'+esc(bkmsg)+'</p>':'')+'<h3>Exporteren</h3><p><button data-a="csv">CSV voor arts of diëtist</button></p><textarea id="csvuit" rows="4" hidden readonly aria-label="CSV-gegevens"></textarea><p class="note">Opent in Excel. Lukt downloaden niet, kopieer dan de tekst uit het vak.</p><p class="note">Richtlijn: 2,5 mg eerste maand, 2–3 L water (standaard 10 glazen = 2,5 L). Aannames: eiwit ± 100 g, stappen start op 4.000. Pas aan na overleg met arts of diëtist.</p>'}

const SCH=[['stem','Stemming','Hoe was je dag?'],['stress','Stress','1 = rustig, 5 = veel stress'],['energie','Energie','1 = leeg, 5 = vol energie'],['slaap','Slaapkwaliteit','1 = slecht geslapen, 5 = goed']];
let kal=null,kalSoort='voortgang';
function schaal(k,v){return '<div class="smi" role="group">'+L.SMILEYS.map(([n,e,t])=>'<button data-g="'+k+'" data-v="'+n+'" aria-pressed="'+(+v===n)+'" aria-label="'+n+' '+t+'"'+(+v===n?' style="background:'+L.kleurVoor(k,n)+';color:#fff;border-color:'+L.kleurVoor(k,n)+'"':'')+'>'+(k==='stem'?e:n)+'</button>').join('')+'</div>'}
function vGevoel(){const x=D(cur);
 let h='<div class="row" style="margin-top:16px"><button data-a="prev" aria-label="Vorige dag">‹</button><h2 style="margin:0;flex:1;text-align:center">'+(cur===TODAY?'Vandaag, ':'')+nice(cur)+'</h2><button data-a="next" aria-label="Volgende dag">›</button></div>';
 h+=SCH.map(([k,t,u])=>'<h3>'+t+' <span class="note">'+u+'</span></h3>'+schaal(k,x[k])).join('');
 h+='<label>Uren geslapen<input type="number" step="0.5" inputmode="decimal" data-n="uren" value="'+esc(x.uren??'')+'"></label>';
 h+='<label>Hoe voel ik me?<textarea rows="3" data-f="gevoel" placeholder="Wat ging goed, wat was lastig?">'+esc(x.gevoel||'')+'</textarea></label>';
 h+='<p class="note">Je stemming per maand zie je bij <a href="#kalender">Kalender</a>.</p>';
 const dagen=Array.from({length:7},(_,i)=>D(add(TODAY,-i))),vor=Array.from({length:7},(_,i)=>D(add(TODAY,-7-i)));
 h+='<h3>Afgelopen 7 dagen</h3><table><tr><th>Wat</th><th class="num">Gem.</th><th class="num">Week ervoor</th></tr>'+SCH.map(([k,t])=>'<tr><td>'+t+'</td><td class="num">'+(L.gem(dagen.map(d=>d[k]))??'–')+'</td><td class="num">'+(L.gem(vor.map(d=>d[k]))??'–')+'</td></tr>').join('')+'<tr><td>Uren slaap</td><td class="num">'+(L.gem(dagen.map(d=>+d.uren||NaN))??'–')+'</td><td class="num">'+(L.gem(vor.map(d=>+d.uren||NaN))??'–')+'</td></tr></table>';
 h+='<p class="note">Zit je langere tijd somber of zie je het niet meer zitten? Praat erover met je huisarts. 113 Zelfmoordpreventie: 0800-0113.</p>';
 return h}
const KSOORT=[['voortgang','Voortgang (dagscore)'],['water','Water'],...SCH.map(([k,t])=>[k,t])];
function dosisMelding(st,w){if(!st||st.s==='gedaan')return '';
 if(st.s==='vandaag')return '<div class="warn"><b>Injectiedag</b> · '+doseFor(w)+' · '+nextSite()+'. Leg hem vast bij Injecties.</div>';
 if(st.s==='inhalen')return '<div class="warn"><b>Injectie '+st.te+' dag'+(st.te>1?'en':'')+' te laat.</b> Volgens de bijsluiter: binnen 4 dagen alsnog nemen, daarna weer op je vaste dag. Nooit dubbel.</div>';
 return '<div class="warn"><b>Injectie van deze week gemist</b> (meer dan 4 dagen geleden). Volgens de bijsluiter: overslaan en volgende week op je vaste dag verder. Twee weken of meer gemist? Bel je arts voordat je weer begint.</div>'}
function vKalender(){const s=S();if(!kal){const d=pd(cur);kal={j:d.getFullYear(),m:d.getMonth()}}
 const inj=new Set(injDatums()),w=L.maandKalender(kal.j,kal.m,d=>L.niveau(kalSoort,D(d),s,d));
 const dagen=w.flat().filter(c=>c&&c.dag<=TODAY&&diff(s.start,c.dag)>=0),goed=dagen.filter(c=>L.goedeDag(D(c.dag),s,c.dag)).length,ingevuld=dagen.filter(c=>L.heeftData(D(c.dag))).length;
 const kg=dagen.map(c=>D(c.dag).kg).filter(Boolean);
 let h='<h2>Kalender</h2><div class="grid2"><div class="box"><span class="note">Op rij</span><div class="big">'+L.reeks(D,s,TODAY)+'</div>goede dagen (70%+)</div><div class="box"><span class="note">'+L.MAAND[kal.m]+'</span><div class="big">'+goed+'/'+dagen.length+'</div>goede dagen · '+ingevuld+' ingevuld'+(kg.length>1?' · '+((kg.at(-1)-kg[0])>0?'+':'')+(kg.at(-1)-kg[0]).toFixed(1).replace('.',',')+' kg':'')+'</div></div>';
 h+='<div class="row" style="margin-top:12px"><select id="kals" aria-label="Wat tonen">'+KSOORT.map(([k,t])=>'<option value="'+k+'"'+(k===kalSoort?' selected':'')+'>'+t+'</option>').join('')+'</select></div>';
 h+='<div class="row" style="margin-top:8px"><button data-a="km-" aria-label="Vorige maand">‹</button><b style="flex:1;text-align:center">'+L.MAAND[kal.m]+' '+kal.j+'</b><button data-a="km+" aria-label="Volgende maand">›</button></div>';
 h+='<div class="kal">'+['ma','di','wo','do','vr','za','zo'].map(d=>'<span>'+d+'</span>').join('')+w.flat().map(c=>{if(!c)return '<i></i>';const sh=dienst(c.dag);return '<button data-cal="'+c.dag+'" class="'+(c.dag===cur?'nu':'')+(inj.has(c.dag)||(L.isInjDay(s.start,c.dag)&&c.dag>TODAY)?' inj':'')+'"'+(c.dag>TODAY?' disabled':'')+(c.v?' style="background:'+L.kleurVoor(kalSoort,c.v)+';color:#fff"':'')+' aria-label="'+nice(c.dag)+(c.v?', niveau '+c.v:'')+'">'+(c.v&&kalSoort==='stem'?L.SMILEYS[c.v-1][1]:c.d)+(sh!=='vrij'?'<small>'+sh[0].toUpperCase()+'</small>':'')+'</button>'}).join('')+'</div>';
 h+='<p class="note">Kleur: rood = weinig, groen = veel gehaald. Stip = injectie. V/L/N = dienst. Tik een dag om hem in te vullen. Een dag gemist? Geen probleem, maar probeer nooit twee dagen achter elkaar te missen.</p>';
 return h}
const V={vandaag:vVandaag,kalender:vKalender,gevoel:vGevoel,week:vWeek,eten:vEten,injecties:vInj,gewicht:vGewicht,instellingen:vSet};
function tab(){const t=V[location.hash.slice(1)]?location.hash.slice(1):'vandaag';return t}
function render(){const t=tab();head();for(const k in V){const el=document.getElementById(k);el.hidden=k!==t;if(k===t)el.innerHTML=V[k]()}
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+t));if(t==='gewicht')chart()}
let ro;function chart(){const s=document.getElementById('chart');if(!s)return;const draw=()=>{const pts=Object.values(mem).filter(v=>v.k&&v.k.startsWith('d-')&&v.kg).map(v=>({d:v.k.slice(2),kg:+v.kg})).sort((a,b)=>a.d<b.d?-1:1);if(pts.length<2)return;
 const W=s.clientWidth,H=s.clientHeight,p=36,lo=Math.floor(Math.min(...pts.map(x=>x.kg))-1),hi=Math.ceil(Math.max(...pts.map(x=>x.kg))+1),t0=pd(pts[0].d),span=Math.max(1,diff(pts[0].d,pts.at(-1).d));
 const X=d=>p+(W-p-12)*diff(pts[0].d,d)/span,Y=k=>12+(H-p-12)*(hi-k)/(hi-lo);
 let g='';for(let i=0;i<=3;i++){const k=lo+(hi-lo)*i/3;g+='<line x1="'+p+'" x2="'+(W-8)+'" y1="'+Y(k)+'" y2="'+Y(k)+'" stroke="currentColor" opacity=".15"/><text x="'+(p-6)+'" y="'+(Y(k)+4)+'" text-anchor="end" font-size="12" fill="currentColor" opacity=".7">'+Math.round(k)+'</text>'}
 g+='<polyline fill="none" stroke="#00a86b" stroke-width="3" points="'+pts.map(x=>X(x.d)+','+Y(x.kg)).join(' ')+'"/>'+pts.map(x=>'<circle cx="'+X(x.d)+'" cy="'+Y(x.kg)+'" r="4" fill="#00a86b"/>').join('');
 g+='<text x="'+p+'" y="'+(H-10)+'" font-size="12" fill="currentColor" opacity=".7">'+nice(pts[0].d)+'</text><text x="'+(W-8)+'" y="'+(H-10)+'" text-anchor="end" font-size="12" fill="currentColor" opacity=".7">'+nice(pts.at(-1).d)+'</text>';s.innerHTML=g};
 if(ro)ro.disconnect();ro=new ResizeObserver(draw);ro.observe(s)}

const main=document.querySelector('main');
main.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,x=D(cur);
 if(a==='prev'){cur=add(cur,-1);render()}else if(a==='next'){cur=add(cur,1);render()}
 else if(a==='w+'||a==='w-'){setD(cur,{water:Math.max(0,(x.water||0)+(a==='w+'?1:-1))});render()}
 else if(a==='w2'){setD(cur,{water:(x.water||0)+2});render()}
 else if(a==='bexp'){const el=document.getElementById('bk'),t=L.naarBackup(mem);el.hidden=false;el.value=t;el.select();try{const u=URL.createObjectURL(new Blob([t],{type:'application/json'})),l=document.createElement('a');l.href=u;l.download='leefstijl-backup-'+TODAY+'.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}catch(e){}}
 else if(a==='bimp'){const el=document.getElementById('bk');el.hidden=false;el.value='';el.focus();document.getElementById('bkok').hidden=false}
 else if(a==='bok'){const r=L.leesBackup(document.getElementById('bk').value);if(!r){bkmsg='Dit is geen geldige back-up of code.';render();return}for(const k in r)put(k,r[k]);bkmsg='Ingelezen: '+Object.keys(r).length+' onderdelen.';render()}
 else if(a==='csv'){const t=L.naarCsv(mem,S()),el=document.getElementById('csvuit');el.hidden=false;el.value=t;el.select();try{const u=URL.createObjectURL(new Blob(['\ufeff'+t],{type:'text/csv'})),l=document.createElement('a');l.href=u;l.download='leefstijl-'+TODAY+'.csv';l.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}catch(e){console.warn('download lukte niet',e)}}
 else if(a==='wk-'||a==='wk+'){wk+=a==='wk+'?1:-1;render()}
 else if(a==='inj'){const d=document.getElementById('idt').value;if(!d)return;put('i-'+d,{mg:document.getElementById('img').value,site:document.getElementById('isite').value,t:Date.now()});render()}
 else if(a==='kg'){const v=parseFloat(document.getElementById('kgin').value);if(v>30&&v<400){setD(TODAY,{kg:v});render()}}
 else if(a==='madd'){const s=S();put('set',{...s,meds:[...(s.meds||[]),{id:'m'+Date.now(),n:'Nieuw medicijn',d:'1 tablet',m:'ontbijt',x:''}]});render()}
 else if(a==='mdel'){const s=S();put('set',{...s,meds:(s.meds||[]).filter((z,i)=>i!==+b.dataset.i)});render()}
 else if(a==='ftekst'){if(!document.getElementById('ft').value.trim()){melding='Typ eerst wat je at.';render();return}nieuweMaaltijd(null)}
 else if(a==='km-'||a==='km+'){const m=kal.m+(a==='km+'?1:-1);kal={j:kal.j+Math.floor(m/12),m:(m+12)%12};render()}
 else if(b.dataset.g){const v=+b.dataset.v,x=D(cur);setD(cur,{[b.dataset.g]:+x[b.dataset.g]===v?'':v});render()}
 else if(b.dataset.cal){cur=b.dataset.cal;location.hash='vandaag';render()}
 else if(b.dataset.fdel){const k=b.dataset.fdel,img=mem[k]?.img;delete mem[k];try{localStorage.removeItem('ls:'+k)}catch(e){}if(db)db.collection('data/users/'+uid).doc(k).delete().catch(()=>{});if(img&&assets)assets.delete(img).catch(()=>{});render()}
 else if(b.dataset.del){put(b.dataset.del,{del:1});delete mem[b.dataset.del];try{localStorage.removeItem('ls:'+b.dataset.del)}catch(e){}if(db)db.collection('data/users/'+uid).doc(b.dataset.del).delete().catch(()=>{});render()}});
main.addEventListener('change',e=>{const t=e.target,d=t.dataset;
 if(t.id==='ff'){const f=t.files&&t.files[0];if(f)nieuweMaaltijd(f);return}
 if(t.id==='kals'){kalSoort=t.value;render();return}
 if(d.fk){const r=mem[d.fk];if(r)put(d.fk,{...r,kh:t.value===''?'':Math.max(0,+t.value)});render();return}
 if(d.m){const x=D(cur);setD(cur,{med:{...(x.med||{}),[d.m]:t.checked}});render()}
 else if(d.mi!==undefined){const s=S(),m=(s.meds||[]).map(z=>({...z}));m[+d.mi][d.mk]=t.value;put('set',{...s,meds:m})}
 else if(d.c){setD(cur,{[d.c]:t.checked});render()}
 else if(d.f){setD(cur,{[d.f]:t.value});if(d.f!=='note')render()}
 else if(d.n){setD(cur,{[d.n]:t.value===''?'':+t.value});render()}
 else if(d.wd){setD(d.wd,{dienst:t.value});render()}
 else if(d.s){const v=t.type==='number'?(t.value===''?'':+t.value):t.value;if(d.s==='start'&&!v)return;put('set',{...S(),[d.s]:v});head()}
 else if(d.r){put('set',{...S(),rooster:{...S().rooster,[d.r]:t.type==='checkbox'?t.checked:t.value}});render()}
 else if(d.kd!==undefined){const s=S(),i=+d.kd,k=t.checked?[...new Set([...s.kracht,i])]:s.kracht.filter(z=>z!==i);put('set',{...s,kracht:k})}});
window.addEventListener('hashchange',render);
render();

(async()=>{if(!window.claude)return;const tm=setTimeout(()=>{},10000);try{const[d,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!d||!u)return;uid=await u.id();if(!uid)return;
 const col=d.collection('data/users/'+uid),snap=await col.get();clearTimeout(tm);const seen=new Set();
 snap.docs.forEach(x=>{const v=x.data();if(v&&v.k){seen.add(v.k);if(v.del){delete mem[v.k]}else{mem[v.k]={...v};try{localStorage.setItem('ls:'+v.k,JSON.stringify(v))}catch(e){}}}});
 db=d;try{assets=await claude.use('assets')}catch(e){}try{sample=await claude.use('sample')}catch(e){}for(const k in mem)if(!seen.has(k))col.doc(k).set(mem[k]).catch(()=>{});
 document.getElementById('sync').textContent='Gegevens worden opgeslagen in je account en zijn op elk apparaat beschikbaar.';
 const a=document.activeElement;if(!a||!/INPUT|TEXTAREA|SELECT/.test(a.tagName))render()}catch(e){clearTimeout(tm)}})();
