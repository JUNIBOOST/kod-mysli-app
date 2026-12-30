'use strict';
const lessons=[
  [
    "Výchozí bod",
    "str. 4–5",
    "Vyber jeden úkol a pojmenuj hlavní překážku.",
    "Co odkládám a jak poznám dostatečný výsledek?"
  ],
  [
    "Konkrétní výstup",
    "str. 6–7",
    "Urči viditelný výsledek a první krok. Pokud něco chybí, formuluj otázku.",
    "Co přesně vytvořím nebo zjistím?"
  ],
  [
    "Nepříjemný začátek",
    "str. 8–9",
    "Zkus krátký, bezpečný kontakt s úkolem. Poté vědomě rozhodni, zda pokračovat.",
    "Co se změnilo po prvním kontaktu?"
  ],
  [
    "Pracovní verze",
    "str. 10–11",
    "Vytvoř neveřejný návrh a stanov kritéria pro pozdější kontrolu.",
    "Jak vypadá návrh a co ještě vyžaduje kontrolu?"
  ],
  [
    "Přerozdělení kapacity",
    "str. 12–13",
    "Rozliš, co dnes musíš udělat, co lze přesunout a kde potřebuješ pomoc.",
    "Jaký krok odpovídá mému skutečnému času?"
  ],
  [
    "Jeden úsek práce",
    "str. 14–15",
    "Připrav jeden výstup, potřebné podklady a vhodný pracovní úsek.",
    "Co mi pomohlo omezit zbytečné přepínání?"
  ],
  [
    "První přehled",
    "str. 20–21",
    "Podívej se na dosavadní záznamy. Vyber, co zachováš, upravíš nebo odložíš.",
    "Co mi užitečného ukázal první týden?"
  ],
  [
    "Když–tak",
    "str. 16–17",
    "Propoj konkrétní situaci s malým krokem a připrav záložní možnost.",
    "Když nastane…, udělám…; jinak…"
  ],
  [
    "Návrat k práci",
    "str. 18–19",
    "Zapiš poslední hotový krok, otevřenou otázku a další akci.",
    "Jak se do práce vrátím po přerušení?"
  ],
  [
    "Opakování nástroje",
    "str. 6–19, 20",
    "Vyber jeden nástroj, který ti dosud pomohl, a použij ho znovu.",
    "Který nástroj používám znovu a proč?"
  ],
  [
    "Jiné podmínky",
    "str. 20, 23",
    "Vyzkoušej nástroj v jiné běžné situaci a přizpůsob ho okolnostem.",
    "Co bylo potřeba změnit?"
  ],
  [
    "Opakující se překážka",
    "str. 4, 20, 24",
    "Vyber jednu překážku, která se vrací, a zkus změnit její konkrétní část.",
    "Co mohu dnes bezpečně ovlivnit?"
  ],
  [
    "Vlastní pravidlo",
    "str. 20, 25",
    "Vytvoř jednoduché pravidlo z dosavadních zkušeností a jednou je vyzkoušej.",
    "Jaké pravidlo chci používat dál?"
  ],
  [
    "Druhý přehled",
    "str. 22, 25",
    "Zhodnoť záznamy a sestav jednu jednoduchou pracovní kartu pro běžný týden.",
    "Co zachovám, co změním a kdy se k tomu vrátím?"
  ]
];
const D=lessons.length, key='kod-mysli-proc14-v2', statuses=[['P','Proběhl pokus'],['M','Menší verze'],['-','Neproběhl'],['','Bez záznamu']];
const blank=()=>({version:2,day:0,entries:Array.from({length:D},()=>({status:'',notes:''}))});
function validate(x){if(!x||x.version!==2||!Number.isInteger(x.day)||x.day<0||x.day>=D||!Array.isArray(x.entries)||x.entries.length!==D)throw Error('Neplatný formát');return {version:2,day:x.day,entries:x.entries.map(e=>{if(!e||!statuses.some(s=>s[0]===e.status)||typeof e.notes!=='string'||e.notes.length>10000)throw Error('Neplatné údaje');return {status:e.status,notes:e.notes}})}}
const $=id=>document.getElementById(id);
let state=blank(), baseline, blocked='', rawDownloaded=false;
const warn=message=>{
  blocked=message;
  $('warning').hidden=false;
  $('warning').textContent=message;
  $('status').textContent=message;
};
const conflict='Data se změnila v jiné kartě. Ukládání je pozastaveno. Exportuj své změny a pak obnov stránku.';
const failed='Ukládání není dostupné. Exportuj své změny před zavřením stránky.';
const corrupt='Uložená data nelze načíst. Zápis je zastaven. Stáhni původní data a potom obnov platnou zálohu.';
try{
  baseline=localStorage.getItem(key);
  if(baseline!==null)state=validate(JSON.parse(baseline));
}catch(e){
  if(typeof baseline==='string'){
    warn(corrupt);
    $('raw').hidden=false;
  }else warn(failed);
}
window.addEventListener('storage',event=>{
  if(blocked || (event.key!==key && event.key!==null))return;
  try{if(localStorage.getItem(key)!==baseline)warn(conflict)}catch(e){warn(failed)}
});
function save(recover=false){
  if(blocked && !(recover && blocked===corrupt && rawDownloaded))return;
  const snapshot=JSON.stringify(state);
  function commit(){
    if(blocked && !(recover && blocked===corrupt && rawDownloaded))return;
    try{
      if(localStorage.getItem(key)!==baseline){warn(conflict);return}
      localStorage.setItem(key,snapshot);
      baseline=snapshot;
      blocked='';
      $('warning').hidden=true;
      $('raw').hidden=true;
      $('status').textContent='Uloženo v tomto zařízení.';
    }catch(e){warn(failed)}
  }
  // Serialize the read/compare/write across tabs when Web Locks are available.
  if(navigator.locks){
    $('status').textContent='Ukládám…';
    return navigator.locks.request(key,commit).catch(()=>warn(failed));
  }
  commit();
}
$('raw').addEventListener('click',()=>{
  if(typeof baseline!=='string')return;
  const url=URL.createObjectURL(new Blob([baseline],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='kod-mysli-puvodni-data.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  rawDownloaded=true;
});
function attempted(e){return e.status==='P'||e.status==='M'}
function progress(){const n=state.entries.filter(e=>e.status!=='').length,p=state.entries.filter(attempted).length;$('progress').value=n;$('progressLabel').textContent=n+' z '+D+' dní se záznamem · '+p+' dní s pokusem';for(const b of $('days').children){const e=state.entries[Number(b.dataset.day)];b.classList.toggle('done',attempted(e));b.classList.toggle('skipped',e.status==='-');b.setAttribute('aria-label','Den '+(Number(b.dataset.day)+1)+': '+lessons[Number(b.dataset.day)][0]+', '+statuses.find(s=>s[0]===e.status)[1])}}
function select(day){state.day=day;save();render()}
function render(){
 const d=state.day,e=state.entries[d];$('days').replaceChildren();lessons.forEach((v,i)=>{const b=document.createElement('button');b.textContent=i+1;b.dataset.day=i;b.setAttribute('aria-label','Den '+(i+1)+': '+v[0]);if(i===d)b.setAttribute('aria-current','true');b.addEventListener('click',()=>select(i));$('days').append(b)});
 $('dayLabel').textContent='DEN '+(d+1)+' Z '+D;$('lesson').textContent=lessons[d][0];$('pageRef').textContent='E-kniha: '+lessons[d][1];$('exercise').textContent=lessons[d][2];$('notes').placeholder=lessons[d][3];$('tasks').replaceChildren();
 statuses.forEach(([value,label])=>{const wrap=document.createElement('label'),input=document.createElement('input'),span=document.createElement('span');wrap.className='task';input.type='radio';input.name='day-status';input.value=value;input.checked=e.status===value;span.textContent=label;input.addEventListener('change',()=>{e.status=value;save();progress()});wrap.append(input,span);$('tasks').append(wrap)});
 $('notes').value=e.notes;$('prev').disabled=d===0;$('next').disabled=d===D-1;progress();
}
$('notes').addEventListener('input',()=>{state.entries[state.day].notes=$('notes').value;save()});
$('prev').addEventListener('click',()=>select(Math.max(0,state.day-1)));$('next').addEventListener('click',()=>select(Math.min(D-1,state.day+1)));
$('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='kod-mysli-14dni-zaloha.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)});
$('import').addEventListener('click',()=>$('file').click());$('file').addEventListener('change',async()=>{const f=$('file').files[0];if(!f)return;try{if(f.size>1000000)throw Error('Soubor je příliš velký');const restored=validate(JSON.parse(await f.text()));if(blocked && (blocked!==corrupt || !rawDownloaded)){warn(blocked);return}if(confirm(blocked===corrupt?'Máš uložená původní data? Opravdu je chceš nahradit zálohou?':'Nahradit aktuální poznámky a postup touto zálohou?')){state=restored;await save(true);render()}}catch(e){$('status').textContent='Záloha není platná. Současná data nebyla změněna.'}finally{$('file').value=''}});
function connectivity(){$('connection').textContent=navigator.onLine?'Online':'Offline'}window.addEventListener('online',connectivity);window.addEventListener('offline',connectivity);connectivity();
let promptEvent;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;$('install').hidden=false});$('install').addEventListener('click',async()=>{if(promptEvent){await promptEvent.prompt();promptEvent=null;$('install').hidden=true}});
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>$('status').textContent='Offline režim zatím není dostupný.')}
render();
