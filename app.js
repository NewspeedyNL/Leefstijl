import * as L from "./logic.js";
import { DEF, MT, MN, SITES, SHIFT, MEALS } from "./config.js";
import * as F from "./voeding.js";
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
/** Verwijdert een onderdeel overal (ook in je account, met grafsteen zodat het niet terugkomt). Geeft het oude terug. */
function wis(k){const oud=mem[k];if(!oud)return null;delete mem[k];try{localStorage.removeItem('ls:'+k)}catch(e){}
 if(db){clearTimeout(timers[k]);db.collection('data/users/'+uid).doc(k).set({k,del:1}).catch(()=>{})}return oud}
let undo=null,naToast=null,toastT;
/** Korte melding onderin; met herstel krijg je 'Ongedaan maken'. na() draait als niet hersteld is. */
function toast(msg,herstel,na){const el=document.getElementById('toast');if(naToast){const f=naToast;naToast=null;f()}undo=herstel||null;naToast=na||null;
 el.innerHTML='<span>'+esc(msg)+'</span>'+(herstel?'<button data-u="1">Ongedaan maken</button>':'');el.hidden=false;clearTimeout(toastT);
 toastT=setTimeout(()=>{el.hidden=true;undo=null;if(naToast){const f=naToast;naToast=null;f()}},herstel?7000:2200)}
const BIN='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';
const prul=(attr,lab)=>'<button type="button" class="bin" '+attr+' aria-label="'+esc(lab)+' wissen" title="Wissen">'+BIN+'</button>';
/** Invoerveld met prullenbak ernaast. soort: n (getal) of f (tekst). */
function veld(lab,key,v,attr='',soort='n',hint=''){const w=v??'';
 const inp=soort==='t'?'<textarea rows="'+(attr||2)+'" data-f="'+key+'"'+(hint?' placeholder="'+esc(hint)+'"':'')+'>'+esc(w)+'</textarea>':'<input type="number" '+attr+' data-n="'+key+'" value="'+esc(w)+'">';
 return '<label>'+lab+'<span class="inp">'+inp+prul('data-wis="'+key+'"',lab.replace(/<[^>]+>/g,''))+'</span></label>'}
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
 h+='<h3>Bewegen</h3><div class="grid2">'+veld('Stappen <span class="note">doel '+stepGoal(w).toLocaleString('nl-NL')+'</span>','steps',x.steps,'inputmode="numeric"')+veld('Bewegen (min) <span class="note">doel '+walkGoal(w)+'</span>','walk',x.walk,'inputmode="numeric"')+'</div>';
 if(isKracht(cur))h+='<label class="chk"><input type="checkbox" data-c="kracht"'+(x.kracht?' checked':'')+'><span>Krachtoefeningen thuis (15 min)<small>Stoel-squats, wandpush-ups, brug, 2×10. Spiermassa behouden tijdens afvallen.</small></span></label>';
 h+='<h3>Meten</h3><div class="grid2">'+veld('Bloedsuiker (mmol/L)','bg',x.bg,'step="0.1" inputmode="decimal"')+veld('Gewicht (kg)','kg',x.kg,'step="0.1" inputmode="decimal"')+veld('Buikomvang (cm)','taille',x.taille,'step="0.5" inputmode="decimal"')+'</div>'+(L.bgLabel(x.bg)?'<p class="note">Bloedsuiker '+String(x.bg).replace('.',',')+': <b>'+L.bgLabel(x.bg)+'</b>'+(+x.bg<4?'. Onder 4 is een hypo: eet of drink direct iets met suiker en meet na 15 min opnieuw.':'')+'</p>':'')+'<p class="note">Weeg 1× per week op je injectiedag, nuchter. Buikomvang 1× per maand, ter hoogte van de navel.</p>';
 h+='<label>Misselijkheid<select data-f="mis">'+['geen','licht','matig','erg'].map((v,i)=>'<option value="'+i+'"'+(+(x.mis||0)===i?' selected':'')+'>'+v+'</option>').join('')+'</select></label>';
 h+='<div class="row">'+[['braken','Braken'],['diarree','Diarree'],['obstipatie','Verstopping']].map(([k,t])=>'<label class="chk" style="border:0"><input type="checkbox" data-c="'+k+'"'+(x[k]?' checked':'')+'>'+t+'</label>').join('')+'</div>';
 h+=veld('Notitie','note',x.note,2,'t');
 const vm=mem[wkKey(F.maandag(cur))],vr=vm&&F.recept(vm.dag[(pd(cur).getDay()+6)%7]);
 if(vr)h+='<div class="box"><b>Vanavond:</b> '+esc(vr.naam)+'<br><span class="note">Jij: '+esc(vr.jij)+'</span> <a href="#menu">Weekmenu</a></div>';
 h+='<h3>Eetmomenten · '+SHIFT[sh]+'</h3>'+MEALS[sh].map(m=>'<div class="meal"><b>'+m[0]+'</b><div><strong>'+m[1]+'</strong><small>'+m[2]+'</small></div></div>').join('');
 if(L.heeftData(x))h+='<p style="margin-top:18px"><button data-a="dagwis">'+BIN+' Alles van '+(cur===TODAY?'vandaag':nice(cur))+' wissen</button></p>';
 return h}

function vWeek(){const base=add(TODAY,wk*7-((pd(TODAY).getDay()+6)%7));let h='<div class="row" style="margin-top:16px"><button data-a="wk-" aria-label="Vorige week">‹</button><h2 style="margin:0;flex:1;text-align:center">Week van '+nice(base)+'</h2><button data-a="wk+" aria-label="Volgende week">›</button></div><p class="note">'+(S().rooster?.aan?'Diensten komen uit je 5-ploegenrooster (Instellingen). Wijk je af, kies dan hier de dienst van die dag.':'Plan je diensten vooruit, of zet je 5-ploegenrooster aan bij Instellingen.')+'</p>';
 for(let i=0;i<7;i++){const d=add(base,i),x=D(d),w=Math.max(1,weekNo(d)),[n,t]=score(d);
  h+='<div class="day'+(d===TODAY?' today':'')+'"><div><b>'+nice(d).split(' ').slice(0,2).join(' ')+'</b><br><span class="note">'+(diff(d,TODAY)>=0&&weekNo(d)>=1?n+'/'+t:'')+'</span></div><div>'+(injDays(d)?'<span class="tag">Injectie '+doseFor(w)+'</span>':'')+(isKracht(d)?'<span class="tag p">Kracht</span>':'')+'<span class="note">'+walkGoal(w)+' min · '+stepGoal(w).toLocaleString('nl-NL')+' st.</span></div><select data-wd="'+d+'" aria-label="Dienst">'+Object.keys(SHIFT).map(k=>'<option value="'+k+'"'+(k===dienst(d)?' selected':'')+'>'+k+'</option>').join('')+'</select></div>'}
 h+='<h3>Opbouw bewegen</h3><p>Afspraak: opbouwen naar 1 uur matig/intensief bewegen per dag. Start op 10 min, elke week +5 min (1 uur vanaf week 11). Stappen +500 per week vanaf '+S().steps0.toLocaleString('nl-NL')+'. Kracht thuis vanaf week 3 op de gekozen dagen. Stem de opbouw af met je huisarts of bedrijfsarts.</p>';
 return h}

const MOMENT=['Ontbijt','Lunch','Avondeten','Tussendoor'];
const meals=d=>Object.values(mem).filter(v=>v.k&&v.k.startsWith('f-'+d+'-')).sort((a,b)=>a.k<b.k?-1:1);
let assets=null,sample=null,bezig=false,melding='',bkmsg='';
function vFotos(){const s=S(),m=meals(cur),tot=L.khTotaal(m),ew=L.eiwitTotaal(m);
 let h='<div class="row" style="margin-top:16px"><button data-a="prev" aria-label="Vorige dag">‹</button><h2 style="margin:0;flex:1;text-align:center">Eten '+(cur===TODAY?'vandaag':nice(cur))+'</h2><button data-a="next" aria-label="Volgende dag">›</button></div>';
 h+='<div class="ring"><div class="big">'+tot+' g</div><div>koolhydraten'+(s.khdoel?' · doel max '+esc(s.khdoel)+' g':'')+'<br><b>'+ew+' g eiwit</b> van ± '+esc(s.prot)+' g<br><span style="font-size:13px">'+m.length+' maaltijd'+(m.length===1?'':'en')+' vastgelegd. Schattingen, geen exacte waarden.</span></div></div>';
 h+='<div class="box"><div class="grid2"><label>Moment<select id="fm">'+MOMENT.map(v=>'<option>'+v+'</option>').join('')+'</select></label><label>Wat at je? (optioneel)<input type="text" id="ft" placeholder="bijv. 2 eieren, 1 snee brood"></label></div>';
 h+='<div class="row" style="margin-top:10px"><label class="btn pri" style="flex:1">Foto maken<input id="ff" type="file" accept="image/*" capture="environment" hidden></label><button data-a="ftekst" style="flex:1">Alleen tekst</button></div>';
 h+='<p class="note" id="fmsg">'+esc(bezig?'Claude kijkt naar je maaltijd…':melding||(sample?'Claude schat de koolhydraten. Pas het getal aan als je het beter weet.':'Schatten met Claude werkt in de Claude-app als je bent ingelogd; je kunt het getal ook zelf invullen.'))+'</p></div>';
 h+=m.map(x=>'<div class="mealc">'+(x.img?'<img src="/_blob/'+encodeURIComponent(x.img)+'" alt="Foto van '+esc(x.gerecht||x.moment)+'">':'')+'<div><b>'+esc(x.moment)+'</b> · '+esc(x.gerecht||x.tekst||'Maaltijd')+(x.zeker?'<span class="note"> (zekerheid '+esc(x.zeker)+')</span>':'')+'<div class="grid2" style="margin:6px 0"><label>Koolhydraten (g)<input type="number" inputmode="numeric" data-fk="'+esc(x.k)+'" value="'+esc(x.kh??'')+'"></label><label>Eiwit (g)<input type="number" inputmode="numeric" data-fe="'+esc(x.k)+'" value="'+esc(x.eiwit??'')+'"></label></div>'+(x.tip?'<p class="note" style="margin:0">'+esc(x.tip)+'</p>':'')+'<button data-fdel="'+esc(x.k)+'" style="margin-top:6px">'+BIN+' Verwijderen</button></div></div>').join('');
 return h}
async function verklein(f){const b=await createImageBitmap(f),r=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*r);c.height=Math.round(b.height*r);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(ok=>c.toBlob(ok,'image/jpeg',.8))}
async function nieuweMaaltijd(file){const moment=document.getElementById('fm').value,tekst=document.getElementById('ft').value.trim(),k='f-'+cur+'-'+Date.now();
 const rec={moment,tekst,kh:'',t:Date.now()};bezig=true;melding='';render();
 try{let blob=null;if(file){blob=await verklein(file);if(assets){try{rec.img=(await assets.upload(blob)).id}catch(e){melding='Foto opslaan lukte niet; de schatting gaat door.'}}}
  if(sample&&(blob||tekst)){try{const opts=blob?{images:[blob]}:{};let r=null;try{r=L.parseKh(await sample.json(L.KH_PROMPT(moment,tekst),opts))}catch(e){r=L.parseKh((await sample(L.KH_PROMPT(moment,tekst),opts)).text)}
   if(r)Object.assign(rec,r);else melding='Claude kon geen schatting maken. Vul het getal zelf in.'}catch(e){melding=e&&e.code==='rate_limited'?'Even te veel verzoeken, probeer het zo opnieuw.':'Schatten lukte nu niet. Vul het getal zelf in.'}}
 }finally{bezig=false;put(k,rec);render()}}
function vEten(){const s=S();return vFotos()+'<p class="box">Twijfel je wat mag? Kijk bij <a href="#menu" data-gids="1">Menu › Wat mag ik?</a> (stoplicht met koolhydraten per portie) en plan je week met boodschappenlijst.</p><h2>Eten bij Mounjaro</h2><div class="warn">Mounjaro remt je eetlust. Juist dan zijn eiwit, water en groente belangrijk. Gebruik je ook insuline of andere bloedsuikerverlagers, overleg dan met je arts over de kans op een hypo. Wees zuinig met alcohol.</div>'+
 '<h3>Afspraken zorgverlener</h3><ul><li>Eet van een klein bord</li><li>Eet voeding, geen vulling</li><li><b>Zeer terughoudend met koolhydraten</b></li><li>Geen of weinig zoetstoffen, zoet verminderen</li><li>Durf je portie te verkleinen</li><li>2 tot 3 liter water per dag</li><li>3 vaste maaltijden; eind van de middag zo nodig stukje fruit of wat noten</li><li>Bewegen opbouwen naar 1 uur matig/intensief per dag</li></ul><h3>Je bord</h3><div class="grid2"><div class="box"><b>½ groente</b><br><span class="note">Alle soorten, ook diepvries</span></div><div class="box"><b>¼ eiwit</b><br><span class="note">Kip, vis, ei, peulvruchten, kwark</span></div><div class="box"><b>Weinig koolhydraten</b><br><span class="note">Zeer terughoudend. Liever geen, anders klein en volkoren</span></div><div class="box"><b>Water</b><br><span class="note">'+s.water+' glazen = '+(s.water/4)+' L per dag</span></div></div>'+
 '<h3>Dagdoelen</h3><table><tr><th>Wat</th><th class="num">Doel</th></tr><tr><td>Eiwit</td><td class="num">± '+s.prot+' g (aanname)</td></tr><tr><td>Koolhydraten</td><td class="num">zo weinig mogelijk</td></tr><tr><td>Groente</td><td class="num">250 g</td></tr><tr><td>Fruit</td><td class="num">max 1 stukje</td></tr><tr><td>Water</td><td class="num">'+(s.water/4)+' L+</td></tr></table>'+
 '<h3>Ruilen</h3><table class="stack"><tr><th>Nu</th><th>Liever</th></tr>'+[['Frisdrank, sap, light/zero','Water, spa, thee'],['Zoetjes in koffie/thee','Zonder; went binnen 2 weken'],['Witbrood, croissant','Eieren of kwark; anders 1 snee volkoren'],['Chips, koek','Noten 25 g, kaas, komkommer'],['Snack- of fastfood','Kip/vis met groente uit de pan'],['Zoete yoghurt','Magere kwark of skyr naturel'],['Bord pasta/rijst','Extra groente, hooguit een paar lepels volkoren'],['Bier, wijn','Alcoholvrij of niet; alcohol verhoogt hypo- en misselijkheidsrisico']].map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('')+'</table>'+
 '<h3>Bij misselijkheid</h3><p>Kleine porties, langzaam eten, stoppen bij vol, weinig vet en gefrituurd, genoeg drinken. Aanhoudend braken, hevige buikpijn of niet kunnen drinken: bel je huisarts.</p><p class="note">Een diëtist (via verwijzing) kan dit omzetten naar een persoonlijk plan; vaak wordt dat vergoed.</p>'}

function vInj(){const l=injList(),s=S();let h='<h2>Injecties</h2><p>Eén keer per week op een vaste dag ('+DAG[pd(s.start).getDay()]+'dag). Startdatum '+nice(s.start)+'. Eerste maand 2,5 mg.</p>';
 h+='<h3>Zo injecteer je</h3><ol><li>Dop van de pen</li><li>Pennaald erop</li><li>2 dopjes eraf</li><li>Dosering zetten: helemaal doordraaien</li><li>Injecteren in de buik, 10 tellen laten zitten</li><li>Naald uit de buik halen</li><li>Pennaald van de pen afdraaien</li><li>Dop weer op de pen</li></ol><p class="note">Bewaar de pen die je gebruikt op kamertemperatuur, onder 25 °C.</p>';
 h+='<div class="box"><h3 style="margin-top:0">Injectie vastleggen</h3><div class="grid2"><label>Datum<input type="date" id="idt" value="'+(diff(s.start,TODAY)<0?s.start:TODAY)+'"></label><label>Dosis<select id="img">'+['2.5','5','7.5','10','12.5','15'].map(v=>'<option'+(v===(l.at(-1)?.mg||'2.5')?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div><label>Prikplek<select id="isite">'+SITES.map(v=>'<option'+(v===nextSite()?' selected':'')+'>'+v+'</option>').join('')+'</select></label><p><button class="pri" data-a="inj">Opslaan</button></p><div class="row"><label style="flex:1">Herinneringstijd<input type="time" data-s="injtijd" value="'+esc(s.injtijd||'09:00')+'"></label><button data-a="ics" style="align-self:end">Zet in mijn agenda</button></div><p class="note">Maakt een wekelijkse afspraak met melding op je vaste injectiedag (werkt met Google-, Apple- en Outlook-agenda).</p><p class="note">Afgesproken plek is de buik; wissel elke week links en rechts.</p></div>';
 const ob=L.dosisOpbouw(l.map(v=>({d:v.k.slice(2),mg:v.mg})),TODAY),td=L.teDichtBij(injDatums());
 if(ob)h+='<p>Nu <b>'+String(ob.mg).replace('.',',')+' mg</b>, week '+ob.weken+' op deze dosis.'+(ob.volgende?' Volgens de bijsluiter kan je arts na minstens 4 weken verhogen naar '+String(ob.volgende).replace('.',',')+' mg. Bespreek het; verhoog nooit zelf.':'')+'</p>';
 if(td.length)h+='<div class="warn">Er zitten minder dan 3 dagen tussen twee injecties ('+td.map(nice).join(', ')+'). Klopt de datum?</div>';
 h+='<h3>Vergeten?</h3><p>Binnen 4 dagen na je vaste dag: alsnog nemen. Meer dan 4 dagen: overslaan, volgende week gewoon verder. Nooit dubbel; altijd minstens 3 dagen tussen twee injecties.</p>';
 h+='<h3>Logboek</h3>'+(l.length?'<table><tr><th>Datum</th><th class="num">mg</th><th>Plek</th><th></th></tr>'+l.slice().reverse().map(v=>'<tr><td>'+nice(v.k.slice(2))+'</td><td class="num">'+esc(v.mg).replace('.',',')+'</td><td>'+esc(v.site)+'</td><td class="num">'+prul('data-del="'+esc(v.k)+'"','Injectie '+nice(v.k.slice(2)))+'</td></tr>').join('')+'</table>':'<p class="note">Nog geen injecties. Je eerste staat gepland op '+nice(s.start)+'.</p>');
 h+='<h3>Opbouwschema</h3><table><tr><th>Weken</th><th class="num">Dosis</th><th>Wanneer</th></tr><tr><td>1–4</td><td class="num">2,5 mg</td><td>'+nice(s.start)+' – '+nice(add(s.start,21))+' (afspraak)</td></tr><tr><td>vanaf 5</td><td class="num">?</td><td>vanaf '+nice(add(s.start,28))+': dosis volgens je arts</td></tr></table><p class="note">Pas de dosis nooit zelf aan.</p>';
 return h}

const reeksVan=key=>Object.values(mem).filter(v=>v.k&&v.k.startsWith('d-')&&+v[key]>0).map(v=>({d:v.k.slice(2),kg:+v[key]})).sort((a,b)=>a.d<b.d?-1:1);
const komma=v=>String(v).replace('.',',');
function lijst(key,pts,eenheid,lab){return pts.length?'<table><tr><th>Datum</th><th class="num">'+eenheid+'</th><th></th></tr>'+pts.slice().reverse().slice(0,60).map(p=>'<tr><td>'+nice(p.d)+'</td><td class="num">'+komma(p.kg)+(lab?' <span class="note">'+lab(p.kg)+'</span>':'')+'</td><td class="num">'+prul('data-mw="'+key+'|'+p.d+'"',eenheid+' '+nice(p.d))+'</td></tr>').join('')+'</table>':''}
function invoer(key,lab,step){return '<div class="box"><div class="grid2"><label>Datum<input type="date" id="'+key+'dt" value="'+TODAY+'" max="'+TODAY+'"></label><label>'+lab+'<input type="number" step="'+step+'" inputmode="decimal" id="'+key+'in"></label></div><p style="margin:8px 0 0"><button class="pri" data-a="meet" data-k="'+key+'">Opslaan</button></p></div>'}
function vGewicht(){const s=S(),pts=reeksVan('kg'),bg=reeksVan('bg'),tl=reeksVan('taille');
 const last=pts.at(-1)?.kg??(+s.kg0||''),bmi=last&&+s.len?last/((s.len/100)**2):0,vg=L.gewichtVoortgang(s.kg0,last,s.goal),pw=L.perWeek(pts);
 let h='<h2>Gewicht</h2>'+(!+s.kg0||!+s.len?'<p class="note">Vul je startgewicht en lengte in bij <a href="#instellingen">Instellingen</a>.</p>':'')+'<div class="grid2"><div class="box"><span class="note">Nu</span><div class="big">'+(last?komma(last):'–')+'</div>kg · BMI '+(bmi?bmi.toFixed(1).replace('.',','):'–')+'</div><div class="box"><span class="note">Kwijt sinds start</span><div class="big">'+(vg?komma(vg.af):'–')+'</div>kg'+(vg?' · '+komma(vg.pct)+'%':'')+(pw!==null?'<br><span class="note">gem. '+komma(pw)+' kg per week</span>':'')+'</div></div>';
 if(vg&&vg.doelPct!==undefined)h+='<div class="box"><div class="row" style="justify-content:space-between"><span>Naar streefgewicht '+komma(s.goal)+' kg</span><b>'+vg.doelPct+'%</b></div><div class="bar"><i style="width:'+vg.doelPct+'%"></i></div><span class="note">Nog '+komma(vg.rest)+' kg</span></div>';
 if(vg&&vg.mijlpaal)h+='<p class="tag">Mijlpaal: '+vg.mijlpaal+'% van je startgewicht kwijt</p><p class="note">Al 5% minder gewicht geeft vaak een betere bloedsuiker en bloeddruk.</p>';
 h+=invoer('kg','Gewicht (kg)','0.1');
 h+=pts.length>1?'<div class="fig"><svg id="chart" role="img" aria-label="Gewichtsverloop"></svg></div>':'<p class="note">Weeg 1× per week, zelfde dag en tijd (bijv. injectiedag, nuchter). Vanaf 2 metingen zie je hier een grafiek.</p>';
 h+=lijst('kg',pts,'kg');
 const b7=bg.filter(p=>diff(p.d,TODAY)<7);
 h+='<h2>Bloedsuiker</h2><p class="note">Richtwaarden bij diabetes type 2: 4 tot 8 mmol/L nuchter of vóór de maaltijd, tot 10 na de maaltijd. Onder 4 is een hypo. Je eigen streefwaarden spreek je af met je huisarts of POH.</p>'+(b7.length?'<p>Gemiddeld afgelopen 7 dagen: <b>'+komma(L.gem(b7.map(p=>p.kg)))+' mmol/L</b> ('+b7.length+' metingen)</p>':'');
 h+=invoer('bg','Bloedsuiker (mmol/L)','0.1');
 h+=bg.length>1?'<div class="fig"><svg id="chartbg" role="img" aria-label="Bloedsuikerverloop"></svg></div>':'';
 h+=lijst('bg',bg,'mmol/L',L.bgLabel);
 h+='<h2>Buikomvang</h2>'+invoer('taille','Buikomvang (cm)','0.5')+lijst('taille',tl,'cm');
 return h}

function vSet(){const s=S();const f=(k,l,t='number',x='')=>'<label>'+l+'<input type="'+t+'" data-s="'+k+'" value="'+esc(s[k])+'" '+x+'></label>';
 return '<h2>Instellingen</h2><div class="grid2">'+f('start','Startdatum (1e injectie)','date')+f('kg0','Startgewicht (kg)','number','step="0.1"')+f('len','Lengte (cm)')+f('goal','Streefgewicht (kg, optioneel)')+f('prot','Eiwit per dag (g)')+f('water','Water (glazen à 250 ml)')+f('steps0','Startdoel stappen')+f('khdoel','Koolhydraten max per dag (g, optioneel)')+'</div><h3>5-ploegenrooster</h3><label class="chk"><input type="checkbox" data-r="aan"'+(s.rooster.aan?' checked':'')+'><span>Rooster gebruiken<small>Zet aan als je in ploegen werkt; anders staat alles op vrij.</small></span></label><div class="grid2"><label>Patroon<input type="text" data-r="patroon" value="'+esc(s.rooster.patroon)+'" autocapitalize="characters"></label><label>Eerste dag van het patroon<input type="date" data-r="anker" value="'+esc(s.rooster.anker)+'"></label></div><p class="note">V = vroeg, L = laat, N = nacht, - = vrij. Bijvoorbeeld VVLLNN---- (10 dagen). Komende 10 dagen: '+Array.from({length:10},(_,i)=>{const d=add(TODAY,i);return L.dienstVoor({},s,d)[0].toUpperCase()}).join(' ')+'</p><h3>Krachtdagen</h3><div class="row">'+[1,2,3,4,5,6,0].map(i=>'<label class="chk" style="border:0"><input type="checkbox" data-kd="'+i+'"'+(s.kracht.includes(i)?' checked':'')+'>'+DAG[i]+'</label>').join('')+'</div><h3>Medicijnen</h3>'+(s.meds||[]).map((z,i)=>'<div class="box"><div class="grid2"><label>Naam<input type="text" data-mi="'+i+'" data-mk="n" value="'+esc(z.n)+'"></label><label>Hoeveel<input type="text" data-mi="'+i+'" data-mk="d" value="'+esc(z.d)+'"></label><label>Moment<select data-mi="'+i+'" data-mk="m">'+Object.entries(MN).map(([k,v])=>'<option value="'+k+'"'+(k===z.m?' selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Notitie<input type="text" data-mi="'+i+'" data-mk="x" value="'+esc(z.x)+'"></label></div><p><button data-a="mdel" data-i="'+i+'">Verwijderen</button></p></div>').join('')+'<p><button class="pri" data-a="madd">Medicijn toevoegen</button></p><h3>Back-up</h3><p class="note">Je gegevens staan alleen op dit toestel. Maak af en toe een back-up, of plak hier een back-up of instellingencode om alles in één keer te vullen.</p><p><button data-a="bexp">Back-up maken</button> <button data-a="bimp">Back-up of code plakken</button></p><textarea id="bk" rows="4" hidden aria-label="Back-up (JSON)"></textarea><p><button class="pri" data-a="bok" id="bkok" hidden>Inlezen</button></p>'+(bkmsg?'<p class="note" role="status">'+esc(bkmsg)+'</p>':'')+'<h3>Exporteren</h3><p><button data-a="csv">CSV voor arts of diëtist</button></p><textarea id="csvuit" rows="4" hidden readonly aria-label="CSV-gegevens"></textarea><p class="note">Opent in Excel. Lukt downloaden niet, kopieer dan de tekst uit het vak.</p><p class="note">Richtlijn: 2,5 mg eerste maand, 2–3 L water (standaard 10 glazen = 2,5 L). Aannames: eiwit ± 100 g, stappen start op 4.000. Pas aan na overleg met arts of diëtist.</p>'}

const SCH=[['stem','Stemming','Hoe was je dag?'],['stress','Stress','1 = rustig, 5 = veel stress'],['energie','Energie','1 = leeg, 5 = vol energie'],['slaap','Slaapkwaliteit','1 = slecht geslapen, 5 = goed']];
let kal=null,kalSoort='voortgang';
function schaal(k,v){return '<div class="smi" role="group">'+L.SMILEYS.map(([n,e,t])=>'<button data-g="'+k+'" data-v="'+n+'" aria-pressed="'+(+v===n)+'" aria-label="'+n+' '+t+'"'+(+v===n?' style="background:'+L.kleurVoor(k,n)+';color:#fff;border-color:'+L.kleurVoor(k,n)+'"':'')+'>'+(k==='stem'?e:n)+'</button>').join('')+'</div>'}
function vGevoel(){const x=D(cur);
 let h='<div class="row" style="margin-top:16px"><button data-a="prev" aria-label="Vorige dag">‹</button><h2 style="margin:0;flex:1;text-align:center">'+(cur===TODAY?'Vandaag, ':'')+nice(cur)+'</h2><button data-a="next" aria-label="Volgende dag">›</button></div>';
 h+=SCH.map(([k,t,u])=>'<h3>'+t+' <span class="note">'+u+'</span></h3>'+schaal(k,x[k])).join('')+(SCH.some(([k])=>x[k])?'<p><button data-a="gvwis">'+BIN+' Scores van deze dag wissen</button></p>':'');
 h+=veld('Uren geslapen','uren',x.uren,'step="0.5" inputmode="decimal"');
 h+=veld('Hoe voel ik me?','gevoel',x.gevoel,3,'t','Wat ging goed, wat was lastig?');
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
// Menu: weekmenu, boodschappen, voedingsgids, recepten
let mv='week',mwk=0,gq='',gk='';
const wkKey=m=>'w-'+m,mijd=()=>S().mijd||[];
const weekMenu=m=>mem[wkKey(m)];
const momentNu=()=>{const h=new Date().getHours();return h<10?'Ontbijt':h<15?'Lunch':h<21?'Avondeten':'Tussendoor'};
function maakWeek(m){const ds7=Array.from({length:7},(_,i)=>add(m,i)),vorige=weekMenu(add(m,-7))?.dag||[];
 return F.planWeek(m,{mijd:mijd(),vorige,diensten:ds7.map(dienst)})}
const DIENSTTIP={vroeg:'Vroege dienst: ontbijt om 05:15 en lunch mee. Avondeten gewoon met het gezin.',laat:'Late dienst (14–22): jouw warme maaltijd om 13:00, bijv. een restje. Het gezin eet dit; neem een portie mee voor je pauze.',nacht:'Nachtdienst: eet dit om 18:00 met het gezin. Neem iets lichts mee voor 01:30.'};
function seg(){return '<div class="seg" role="group">'+[['week','Week'],['shop','Boodschappen'],['gids','Wat mag?'],['rec','Recepten']].map(([k,t])=>'<button data-mv="'+k+'" aria-pressed="'+(mv===k)+'">'+t+'</button>').join('')+'</div>'}
function receptHtml(r,extra=''){return '<details class="rec"><summary>'+esc(r.naam)+' <span class="note">· '+r.min+' min · ± '+r.kh+' g kh voor jou'+(r.tags.includes('vis')?' · vis':'')+'</span></summary><p><b>Jij:</b> '+esc(r.jij)+'<br><b>Kids:</b> '+esc(r.kids)+'</p><p class="note">Voor 4 personen: '+r.ingr.map(i=>esc(i[0])+' '+F.hoeveel({n:i[1],e:i[2]})).join(', ')+'</p><p>'+esc(r.stappen)+'</p>'+extra+'</details>'}
function vMenu(){let h=seg();const m=add(F.maandag(TODAY),mwk*7),w=weekMenu(m),s=S();
 const kop='<div class="row"><button data-a="mw-" aria-label="Vorige week">‹</button><h2 style="margin:0;flex:1;text-align:center">Week van '+nice(m)+'</h2><button data-a="mw+" aria-label="Volgende week">›</button></div>';
 if(mv==='week'){h+=kop;
  if(!w)return h+'<p>Nog geen menu voor deze week. Ik maak een voorstel op basis van je diensten: snelle gerechten op werkdagen, elke dag een gezinsmaaltijd met een variant voor jou en voor de kids.</p><p><button class="pri" data-a="mplan">Maak weekmenu</button></p><div class="grid2"><label>Personen<input type="number" inputmode="numeric" data-s="personen" value="'+esc(s.personen)+'"></label><label class="chk" style="border:0"><input type="checkbox" data-mijd="vis"'+(mijd().includes('vis')?' checked':'')+'>Geen vis</label></div>';
  h+=w.dag.map((id,i)=>{const d=add(m,i),r=F.recept(id),sh=dienst(d),o=F.ONTBIJT[(i+mwk)%F.ONTBIJT.length],l=F.LUNCH[(i+2*mwk+1)%F.LUNCH.length];
   return '<div class="mday'+(d===TODAY?' today':'')+'"><div class="row"><b style="flex:1">'+nice(d)+(sh!=='vrij'?' <span class="tag">'+sh+'</span>':'')+'</b><button data-mwis="'+i+'" aria-label="Ander gerecht voor '+nice(d)+'">↻ Wissel</button></div>'+(r?receptHtml(r):'')+'<small>Ontbijt: '+esc(o[0])+' · Lunch: '+esc(l[0])+'</small>'+(DIENSTTIP[sh]?'<small>'+DIENSTTIP[sh]+'</small>':'')+'</div>'}).join('');
  const kh=w.dag.map(F.recept).filter(Boolean).reduce((a,r)=>a+r.kh,0);
  h+='<p class="note">Avondeten voor jou gemiddeld ± '+Math.round(kh/7)+' g koolhydraten. Meenemen naar je dienst: '+F.MEENEEM.slice(0,5).join(', ').toLowerCase()+'.</p><p><button data-a="mshop" class="pri">Boodschappenlijst</button> <button data-a="mplan">Opnieuw plannen</button></p><p class="note">Liever samen plannen? Vraag in de Claude-chat "plan volgende week" en noem wat je in huis hebt of waar je zin in hebt.</p>';
  return h}
 if(mv==='shop'){h+=kop;if(!w)return h+'<p>Maak eerst een weekmenu, dan staat hier je lijst.</p><p><button class="pri" data-a="mplan">Maak weekmenu</button></p>';
  const g=F.boodschappen(w.dag,s.personen),af=w.af||{},n=g.reduce((a,[,l])=>a+l.length,0),klaar=g.reduce((a,[,l])=>a+l.filter(o=>af[o.naam]).length,0);
  h+='<p>'+klaar+' van '+n+' in je mandje · voor '+esc(s.personen)+' personen, inclusief ontbijt- en lunchbasis.</p><p><button class="pri" data-a="mdeel">Delen / kopiëren</button> <button data-a="mreset">Vinkjes weg</button></p>';
  h+=g.map(([a,l])=>'<h3>'+a+'</h3>'+l.map(o=>'<label class="shop'+(af[o.naam]?' af':'')+'"><input type="checkbox" data-af="'+esc(o.naam)+'"'+(af[o.naam]?' checked':'')+'><span>'+esc(o.naam)+' <span class="note">'+F.hoeveel(o)+'</span></span></label>').join('')).join('');
  return h+'<p class="note">Tip voor Jumbo en Lidl: diepvriesgroente, bloemkoolrijst en kipdijfilet zijn goedkoop en snel. Kijk op het etiket naar "koolhydraten, waarvan suikers": liefst onder 5 g per 100 g.</p>'}
 if(mv==='gids'){h+='<h2>Wat mag ik?</h2><div class="grid2">'+Object.entries(F.KLEUREN).map(([k,[t,c]])=>'<div class="box"><span class="dot" style="background:'+c+'"></span> <b>'+t+'</b><br><span class="note">'+{g:'Groente, eieren, vlees, kip, kwark naturel, kaas, noten',o:'Peulvruchten, volkoren, aardappel, fruit: klein en bij een maaltijd',r:'Wit brood, witte rijst/pasta, friet, zoet, frisdrank, sap'}[k]+'</span></div>').join('')+'<div class="box"><b>Je bord</b><br><span class="note">½ groente · ¼ eiwit · hooguit ¼ oranje</span></div></div>';
  h+='<div class="row" style="margin-top:10px"><input type="search" id="gq" placeholder="Zoek, bijv. brood of rijst" value="'+esc(gq)+'" style="flex:1" aria-label="Zoek voedingsmiddel"></div><div class="seg" role="group">'+[['','Alles'],['g','Vrij'],['o','Klein'],['r','Liever niet']].map(([k,t])=>'<button data-gk="'+k+'" aria-pressed="'+(gk===k)+'">'+t+'</button>').join('')+'</div><div id="glijst">'+gidsLijst()+'</div>';
  return h+'<p class="note">Koolhydraten (kh) en eiwit per portie zijn afgeronde schattingen. Met + zet je het direct bij Eten van vandaag. Een diëtist kan je eigen dagdoel bepalen.</p>'}
 return h+'<h2>Recepten</h2><p class="note">Gezinsgerechten van hooguit 30 minuten voor 4 personen. Jij eet de groente-variant, de kids krijgen er hun koolhydraten bij.</p>'+F.RECEPTEN.map(r=>receptHtml(r,'<label>Zet op<select data-rop="'+r.id+'"><option value="">kies een dag</option>'+Array.from({length:7},(_,i)=>'<option value="'+i+'">'+nice(add(m,i))+'</option>').join('')+'</select></label>')).join('')}
function gidsLijst(){const r=F.zoekVoeding(gq,gk);if(!r.length)return '<p class="note">Niets gevonden. Twijfel? Groente en eiwit zijn bijna altijd goed.</p>';
 return F.GROEPEN.map(g=>{const l=r.filter(v=>v[1]===g);return l.length?'<h3>'+g+'</h3>'+l.map(v=>'<div class="food"><span class="dot" style="background:'+F.KLEUREN[v[5]][1]+'" title="'+F.KLEUREN[v[5]][0]+'"></span><span>'+esc(v[0])+'<small>'+esc(v[2])+(v[6]?' · '+esc(v[6]):'')+'</small></span><span class="num"><b>'+v[3]+' g</b> kh<small>'+v[4]+' g eiwit</small></span><button data-gadd="'+esc(v[0])+'" aria-label="'+esc(v[0])+' toevoegen aan vandaag">+</button></div>').join(''):''}).join('')}
const V={menu:vMenu,vandaag:vVandaag,kalender:vKalender,gevoel:vGevoel,week:vWeek,eten:vEten,injecties:vInj,gewicht:vGewicht,instellingen:vSet};
function tab(){const t=V[location.hash.slice(1)]?location.hash.slice(1):'vandaag';return t}
function sel(el){if(!el||el===document.body||!main.contains(el))return null;if(el.id)return '#'+CSS.escape(el.id);const a=Object.entries(el.dataset);return a.length?el.tagName.toLowerCase()+a.map(([k,v])=>'[data-'+k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+'="'+CSS.escape(v)+'"]').join(''):null}
/** Werkt alleen de kop en de voortgangsbalk bij, zodat je focus en toetsenbord blijven staan. */
function ververs(){const t=tab(),tmp=document.createElement('div');tmp.innerHTML=V[t]();const a=document.querySelector('#'+t+' .ring'),b=tmp.querySelector('.ring');if(a&&b)a.innerHTML=b.innerHTML;head()}
function render(){const t=tab(),f=sel(document.activeElement);head();for(const k in V){const el=document.getElementById(k);el.hidden=k!==t;if(k===t)el.innerHTML=V[k]()}
 if(f){const n=document.querySelector(f);if(n)try{n.focus({preventScroll:true})}catch(e){}}
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+t));if(t==='gewicht'){chart('chart','kg');chart('chartbg','bg','#c2185b')}
 document.getElementById('bar').hidden=!['vandaag','gevoel','eten','instellingen'].includes(t);if(!f){vuil=false;document.getElementById('st').textContent='Alles wordt automatisch bewaard';document.getElementById('save').classList.remove('pri')}}
const ros={};function chart(id,key,kleur='#00a86b'){const s=document.getElementById(id);if(!s)return;const draw=()=>{const pts=reeksVan(key);if(pts.length<2)return;
 const W=s.clientWidth,H=s.clientHeight,p=36,lo=Math.floor(Math.min(...pts.map(x=>x.kg))-1),hi=Math.ceil(Math.max(...pts.map(x=>x.kg))+1),span=Math.max(1,diff(pts[0].d,pts.at(-1).d));
 const X=d=>p+(W-p-12)*diff(pts[0].d,d)/span,Y=k=>12+(H-p-12)*(hi-k)/(hi-lo);
 let g='';if(key==='bg'){const a=Math.max(lo,4),b=Math.min(hi,8);if(b>a)g+='<rect x="'+p+'" width="'+(W-p-8)+'" y="'+Y(b)+'" height="'+(Y(a)-Y(b))+'" fill="#00a86b" opacity=".12"/>'}
 for(let i=0;i<=3;i++){const k=lo+(hi-lo)*i/3;g+='<line x1="'+p+'" x2="'+(W-8)+'" y1="'+Y(k)+'" y2="'+Y(k)+'" stroke="currentColor" opacity=".15"/><text x="'+(p-6)+'" y="'+(Y(k)+4)+'" text-anchor="end" font-size="12" fill="currentColor" opacity=".7">'+(Math.round(k*10)/10)+'</text>'}
 if(key==='kg'&&+S().goal>=lo&&+S().goal<=hi)g+='<line x1="'+p+'" x2="'+(W-8)+'" y1="'+Y(+S().goal)+'" y2="'+Y(+S().goal)+'" stroke="'+kleur+'" stroke-dasharray="6 4"/>';
 g+='<polyline fill="none" stroke="'+kleur+'" stroke-width="3" points="'+pts.map(x=>X(x.d)+','+Y(x.kg)).join(' ')+'"/>'+pts.map(x=>'<circle cx="'+X(x.d)+'" cy="'+Y(x.kg)+'" r="4" fill="'+kleur+'"/>').join('');
 g+='<text x="'+p+'" y="'+(H-10)+'" font-size="12" fill="currentColor" opacity=".7">'+nice(pts[0].d)+'</text><text x="'+(W-8)+'" y="'+(H-10)+'" text-anchor="end" font-size="12" fill="currentColor" opacity=".7">'+nice(pts.at(-1).d)+'</text>';s.innerHTML=g};
 if(ros[id])ros[id].disconnect();ros[id]=new ResizeObserver(draw);ros[id].observe(s)}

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
 else if(a==='inj'){const d=document.getElementById('idt').value;if(!d)return;const oud=mem['i-'+d];put('i-'+d,{mg:document.getElementById('img').value,site:document.getElementById('isite').value,t:Date.now()});render();toast('Injectie van '+nice(d)+' opgeslagen',()=>{if(oud)put('i-'+d,oud);else wis('i-'+d);render()})}
 else if(a==='meet'){const k=b.dataset.k,d=document.getElementById(k+'dt').value||TODAY,v=parseFloat(String(document.getElementById(k+'in').value).replace(',','.')),ok={kg:[30,400],bg:[1,40],taille:[40,250]}[k];
  if(!(v>=ok[0]&&v<=ok[1])){toast('Vul een geldige waarde in ('+ok[0]+' tot '+ok[1]+').');return}const oud=D(d)[k];setD(d,{[k]:v});render();toast('Opgeslagen: '+String(v).replace('.',',')+' op '+nice(d),oud!==undefined?()=>{setD(d,{[k]:oud});render()}:()=>{setD(d,{[k]:''});render()})}
 else if(b.dataset.mw){const[k,d]=b.dataset.mw.split('|'),oud=D(d)[k];setD(d,{[k]:''});render();toast('Meting van '+nice(d)+' gewist',()=>{setD(d,{[k]:oud});render()})}
 else if(b.dataset.wis){const k=b.dataset.wis,d=cur,oud=x[k];if(oud===''||oud==null){const el=b.parentNode.querySelector('input,textarea');if(el)el.value='';return}setD(d,{[k]:''});render();toast('Gewist',()=>{setD(d,{[k]:oud});render()})}
 else if(a==='dagwis'){const d=cur,oud=wis('d-'+d);render();if(oud)toast('Dag gewist',()=>{put('d-'+d,oud);render()})}
 else if(a==='gvwis'){const d=cur,oud=Object.fromEntries(SCH.map(([k])=>[k,x[k]??''])),leeg=Object.fromEntries(SCH.map(([k])=>[k,'']));setD(d,leeg);render();toast('Scores gewist',()=>{setD(d,oud);render()})}
 else if(b.dataset.mv){mv=b.dataset.mv;render()}
 else if(a==='mw-'||a==='mw+'){mwk+=a==='mw+'?1:-1;render()}
 else if(a==='mplan'){const m=add(F.maandag(TODAY),mwk*7),oud=weekMenu(m);put(wkKey(m),{...(oud||{}),dag:maakWeek(m),af:{}});mv='week';render();if(oud)toast('Nieuw weekmenu',()=>{put(wkKey(m),oud);render()})}
 else if(b.dataset.mwis!==undefined){const m=add(F.maandag(TODAY),mwk*7),w=weekMenu(m),i=+b.dataset.mwis,dag=[...w.dag];dag[i]=F.wissel(dag[i],dag,mijd());put(wkKey(m),{...w,dag});render()}
 else if(a==='mshop'){mv='shop';render();scrollTo(0,0)}
 else if(a==='mreset'){const m=add(F.maandag(TODAY),mwk*7);put(wkKey(m),{...weekMenu(m),af:{}});render()}
 else if(a==='mdeel'){const m=add(F.maandag(TODAY),mwk*7),w=weekMenu(m),t='Boodschappen week van '+nice(m)+'\n\n'+F.lijstTekst(F.boodschappen(w.dag,S().personen),w.af);
  if(navigator.share)navigator.share({text:t}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>toast('Lijst gekopieerd')).catch(()=>toast('Kopiëren lukte niet'))}
 else if(b.dataset.gk!==undefined){gk=b.dataset.gk;render()}
 else if(b.dataset.gadd){const v=F.VOEDING.find(x=>x[0]===b.dataset.gadd);if(!v)return;const k='f-'+TODAY+'-'+Date.now();put(k,{moment:momentNu(),tekst:v[0]+' ('+v[2]+')',gerecht:v[0]+' ('+v[2]+')',kh:v[3],eiwit:v[4],t:Date.now()});toast(v[0]+' bij Eten gezet: '+v[3]+' g kh',()=>{wis(k);render()})}
 else if(a==='ics'){const t=L.injectieIcs(S().start,S().injtijd);try{const u=URL.createObjectURL(new Blob([t],{type:'text/calendar'})),l=document.createElement('a');l.href=u;l.download='mounjaro-injectie.ics';l.click();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('Agenda-bestand gemaakt. Open het om de herinnering toe te voegen.')}catch(e){toast('Downloaden lukte niet.')}}
 else if(a==='madd'){const s=S();put('set',{...s,meds:[...(s.meds||[]),{id:'m'+Date.now(),n:'Nieuw medicijn',d:'1 tablet',m:'ontbijt',x:''}]});render()}
 else if(a==='mdel'){const s=S(),oud=s.meds||[];put('set',{...s,meds:oud.filter((z,i)=>i!==+b.dataset.i)});render();toast('Medicijn verwijderd',()=>{put('set',{...S(),meds:oud});render()})}
 else if(a==='ftekst'){if(!document.getElementById('ft').value.trim()){melding='Typ eerst wat je at.';render();return}nieuweMaaltijd(null)}
 else if(a==='km-'||a==='km+'){const m=kal.m+(a==='km+'?1:-1);kal={j:kal.j+Math.floor(m/12),m:(m+12)%12};render()}
 else if(b.dataset.g){const v=+b.dataset.v,x=D(cur);setD(cur,{[b.dataset.g]:+x[b.dataset.g]===v?'':v});render()}
 else if(b.dataset.cal){cur=b.dataset.cal;location.hash='vandaag';render()}
 else if(b.dataset.fdel){const k=b.dataset.fdel,oud=wis(k);render();if(oud)toast('Maaltijd verwijderd',()=>{put(k,oud);render()},()=>{if(oud.img&&assets)assets.delete(oud.img).catch(()=>{})})}
 else if(b.dataset.del){const k=b.dataset.del,oud=wis(k);render();if(oud)toast('Injectie van '+nice(k.slice(2))+' verwijderd',()=>{put(k,oud);render()})}});
main.addEventListener('change',e=>{const t=e.target,d=t.dataset;
 if(t.id==='ff'){const f=t.files&&t.files[0];if(f)nieuweMaaltijd(f);return}
 if(t.id==='kals'){kalSoort=t.value;render();return}
 if(d.mijd){const s=S(),l=s.mijd||[];put('set',{...s,mijd:t.checked?[...new Set([...l,d.mijd])]:l.filter(x=>x!==d.mijd)});return}
 if(d.af!==undefined){const m=add(F.maandag(TODAY),mwk*7),w=weekMenu(m);put(wkKey(m),{...w,af:{...(w.af||{}),[d.af]:t.checked}});render();return}
 if(d.rop!==undefined&&t.value!==''){const m=add(F.maandag(TODAY),mwk*7),w=weekMenu(m)||{dag:maakWeek(m),af:{}},dag=[...w.dag];dag[+t.value]=d.rop;put(wkKey(m),{...w,dag});toast(F.recept(d.rop).naam+' staat op '+nice(add(m,+t.value)));t.value='';return}
 if(d.fk||d.fe){const k=d.fk||d.fe,r=mem[k];if(r)put(k,{...r,[d.fk?'kh':'eiwit']:t.value===''?'':Math.max(0,+t.value)});bewaard();ververs();return}
 if(d.m){const x=D(cur);setD(cur,{med:{...(x.med||{}),[d.m]:t.checked}});render()}
 else if(d.mi!==undefined){const s=S(),m=(s.meds||[]).map(z=>({...z}));m[+d.mi][d.mk]=t.value;put('set',{...s,meds:m})}
 else if(d.c){setD(cur,{[d.c]:t.checked});render()}
 else if(d.f){setD(cur,{[d.f]:t.value});if(t.tagName==='SELECT')render();else{bewaard();ververs()}}
 else if(d.n){setD(cur,{[d.n]:t.value===''?'':+t.value});bewaard();ververs()}
 else if(d.wd){setD(d.wd,{dienst:t.value});render()}
 else if(d.s){const v=t.type==='number'?(t.value===''?'':+t.value):t.value;if(d.s==='start'&&!v)return;put('set',{...S(),[d.s]:v});bewaard();head()}
 else if(d.r){put('set',{...S(),rooster:{...S().rooster,[d.r]:t.type==='checkbox'?t.checked:t.value}});render()}
 else if(d.kd!==undefined){const s=S(),i=+d.kd,k=t.checked?[...new Set([...s.kracht,i])]:s.kracht.filter(z=>z!==i);put('set',{...s,kracht:k})}});
// Opslaan: alles wordt al bewaard zodra je een veld verlaat; de knop maakt dat zichtbaar en rondt af.
let vuil=false;
function bewaard(){vuil=false;const st=document.getElementById('st');st.textContent='Opgeslagen ✓';document.getElementById('save').classList.remove('pri')}
function opslaan(){const a=document.activeElement;if(a&&main.contains(a)&&/INPUT|TEXTAREA/.test(a.tagName))a.blur();bewaard();toast('Opgeslagen ✓')}
main.addEventListener('input',e=>{if(e.target.matches('input[type=number],input[type=text],textarea')){vuil=true;document.getElementById('st').textContent='Niet opgeslagen';document.getElementById('save').classList.add('pri')}});
main.addEventListener('input',e=>{if(e.target.id==='gq'){gq=e.target.value;const el=document.getElementById('glijst');if(el)el.innerHTML=gidsLijst()}});
main.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'){e.preventDefault();e.target.blur()}});
document.addEventListener('click',e=>{const b=e.target.closest('#save,#toast button');if(!b)return;if(b.id==='save')opslaan();else if(undo){const f=undo;undo=null;naToast=null;document.getElementById('toast').hidden=true;f();toast('Hersteld')}});
// Telefoon sluit de app of wisselt van app: open veld eerst bewaren.
const vastleggen=()=>{const a=document.activeElement;if(vuil&&a&&main.contains(a))a.blur()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)vastleggen()});window.addEventListener('pagehide',vastleggen);
main.addEventListener('click',e=>{if(e.target.closest('[data-gids]'))mv='gids'},true);
window.addEventListener('hashchange',render);
render();

(async()=>{if(!window.claude)return;const tm=setTimeout(()=>{},10000);try{const[d,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!d||!u)return;uid=await u.id();if(!uid)return;
 const col=d.collection('data/users/'+uid),snap=await col.get();clearTimeout(tm);const seen=new Set();
 snap.docs.forEach(x=>{const v=x.data();if(v&&v.k){seen.add(v.k);if(v.del){delete mem[v.k]}else{mem[v.k]={...v};try{localStorage.setItem('ls:'+v.k,JSON.stringify(v))}catch(e){}}}});
 db=d;try{assets=await claude.use('assets')}catch(e){}try{sample=await claude.use('sample')}catch(e){}for(const k in mem)if(!seen.has(k))col.doc(k).set(mem[k]).catch(()=>{});
 document.getElementById('sync').textContent='Gegevens worden opgeslagen in je account en zijn op elk apparaat beschikbaar.';
 const a=document.activeElement;if(!a||!/INPUT|TEXTAREA|SELECT/.test(a.tagName))render()}catch(e){clearTimeout(tm)}})();
