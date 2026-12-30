'use strict';
// Runtime integration tests in a simulated DOM and service-worker environment.
// These do not replace a real browser, mobile install or accessibility test.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const worker=fs.readFileSync(path.join(__dirname,'sw.js'),'utf8');
const key='kod-mysli-proc14-v2';
class Element {
  constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.listeners={};this.value='';this.textContent='';this.checked=false;this.disabled=false;this.files=[];this.classList={toggle(){}}}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=items}
  setAttribute(k,v){this.attributes[k]=String(v)}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
  async fire(k,event={}){for(const f of this.listeners[k]??[])await f(event)}
  click(){if(this.tag==='a')this.downloaded=true;else return this.fire('click')}
}
function makeApp(storage=new Map(),confirmAnswer=true){
  const ids=new Map(),window=new Element('window');
  let exported,registered;
  const document={getElementById(id){if(!ids.has(id))ids.set(id,new Element());return ids.get(id)},createElement(tag){return new Element(tag)}};
  const globals={document,window,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},navigator:{onLine:true,serviceWorker:{register:async(...args)=>{registered=args}}},confirm:()=>confirmAnswer,Blob,URL:{createObjectURL(b){exported=b;return 'blob:test'},revokeObjectURL(){}},setTimeout:f=>f(),console};
  const ctx=vm.createContext(globals);
  vm.runInContext(app,ctx);
  const el=id=>document.getElementById(id);
  return {el,ctx,storage,exported:()=>exported,registered:()=>registered};
}
async function testApp(){
  const local=new Map(),a=makeApp(local);
  assert.equal(a.el('days').children.length,14);
  assert.equal(a.el('dayLabel').textContent,'DEN 1 Z 14');
  assert.equal(a.el('prev').disabled,true);
  assert.equal(a.registered()[0],'./sw.js');
  assert.equal(a.registered()[1].updateViaCache,'none');
  const firstRadio=a.el('tasks').children[0].children[0];
  await firstRadio.fire('change');
  a.el('notes').value='Test only: first-day note';
  await a.el('notes').fire('input');
  assert.match(a.el('progressLabel').textContent,/1 z 14.*1 dní s pokusem/);
  await a.el('next').click();
  assert.equal(a.el('dayLabel').textContent,'DEN 2 Z 14');
  await a.el('tasks').children[2].children[0].fire('change');
  assert.match(a.el('progressLabel').textContent,/2 z 14.*1 dní s pokusem/);
  const b=makeApp(local);
  assert.equal(b.el('dayLabel').textContent,'DEN 2 Z 14');
  assert.equal(b.el('tasks').children[2].children[0].checked,true);
  assert.equal(b.el('notes').value,'');
  await b.el('prev').click();
  assert.equal(b.el('notes').value,'Test only: first-day note');
  await b.el('export').click();
  const backup=await b.exported().text();
  assert.equal(JSON.parse(backup).entries[0].notes,'Test only: first-day note');
  assert.equal(JSON.parse(backup).entries[1].status,'-');
  const c=makeApp(new Map());
  c.el('file').files=[{size:backup.length,text:async()=>backup}];
  await c.el('file').fire('change');
  assert.equal(c.el('notes').value,'Test only: first-day note');
  const before=c.storage.get(key);
  c.el('file').files=[{size:10,text:async()=>'{bad json'}];
  await c.el('file').fire('change');
  assert.equal(c.storage.get(key),before);
  assert.match(c.el('status').textContent,/není platná/);
  const d=makeApp(new Map(),false);
  d.el('file').files=[{size:backup.length,text:async()=>backup}];
  await d.el('file').fire('change');
  assert.equal(d.el('notes').value,'');
  assert.equal(d.storage.has(key),false);
  await c.el('days').children[13].click();
  assert.equal(c.el('next').disabled,true);
  assert.equal(c.el('dayLabel').textContent,'DEN 14 Z 14');
  console.log('PASS: navigation, status/count logic, note persistence, export, valid/invalid/cancelled import and end-day controls (simulated DOM).');
  return local;
}
async function testWorker(storage){
  const scope='https://example.test/pwa/',cacheMap=new Map(),handlers={},navigated=[];
  let offline=false,claimed=false,skipped=false;
  const storedBeforeUpgrade=storage.get(key);
  const normalize=r=>new URL(typeof r==='string'?r:r.url,scope).href;
  const caches={
    async open(name){
      if(!cacheMap.has(name))cacheMap.set(name,new Map());
      const m=cacheMap.get(name);
      return {async addAll(assets){for(const a of assets){const real=path.join(__dirname,a.split("?")[0]);assert.ok(fs.existsSync(real),`Missing precache asset: ${a}`);m.set(normalize(a),fs.readFileSync(real,'utf8'))}},async match(r){return m.get(normalize(r))}}
    },
    async keys(){return [...cacheMap.keys()]},async delete(k){return cacheMap.delete(k)}
  };
  cacheMap.set('kod-mysli-demo-v7',new Map());cacheMap.set('unrelated-cache',new Map());
  const oldClient={url:scope+'index.html',async navigate(url){navigated.push(url);return this}};
  const unrelatedClient={url:'https://example.test/other-app/index.html',async navigate(url){navigated.push(url);return this}};
  const self={location:{origin:new URL(scope).origin},registration:{scope},async skipWaiting(){skipped=true},clients:{async claim(){claimed=true},async matchAll(){return [oldClient,unrelatedClient]}},addEventListener(k,f){handlers[k]=f}};
  vm.runInContext(worker,vm.createContext({self,caches,URL,fetch:async()=>{if(offline)throw Error('offline');return 'network'}}));
  for(const lifecycle of ['install','activate']){let pending;handlers[lifecycle]({waitUntil(p){pending=p}});await pending}
  assert.equal(skipped,true);
  assert.equal(claimed,true);
  assert.equal(cacheMap.has('kod-mysli-demo-v7'),false);
  assert.equal(cacheMap.has('unrelated-cache'),true);
  assert.deepEqual(navigated,[scope+'index.html']);
  assert.equal(storage.get(key),storedBeforeUpgrade);
  const reloaded=makeApp(storage);
  assert.equal(reloaded.el('notes').value,'Test only: first-day note');
  assert.equal(reloaded.el('dayLabel').textContent,'DEN 1 Z 14');
  offline=true;
  const request=async(url,mode='same-origin')=>{let response;handlers.fetch({request:{method:'GET',url,mode},respondWith(p){response=p}});return response?await response:undefined};
  assert.match(await request(scope+'index.html','navigate'),/Proč pořád nezačínám/);
  const shell=await request(scope+'?v=4','navigate');
  const src=shell.match(/<script src="([^"]+)"/)[1];
  assert.equal(src,'./app.js?v=8');
  assert.equal(await request(normalize(src)),app);
  assert.equal(await request(scope+'app.js'),app);
  assert.equal(cacheMap.get('kod-mysli-demo-v8').has(scope+'app.js'),false);
  console.log('PASS: offline bio URL and legacy HTML both use the current script.');
  assert.match(await request(scope+'manifest.webmanifest'),/standalone/);
  assert.match(await request(scope+'icon.svg'),/<svg/);
  assert.equal(await request('https://outside.test/'),undefined);
  console.log('PASS: upgrade activates immediately, refreshes old clients, preserves unrelated caches, and serves assets offline.');

  const freshHandlers={},freshCacheNames=new Set(),freshNavigations=[];
  let freshSkipped=false,freshClaimed=false;
  const freshCaches={async open(name){freshCacheNames.add(name);return {async addAll(){},async match(){}}},async keys(){return [...freshCacheNames]},async delete(name){return freshCacheNames.delete(name)}};
  const freshClient={url:scope+'index.html',async navigate(url){freshNavigations.push(url);return this}};
  const freshSelf={location:{origin:new URL(scope).origin},registration:{scope},async skipWaiting(){freshSkipped=true},clients:{async claim(){freshClaimed=true},async matchAll(){return [freshClient]}},addEventListener(k,f){freshHandlers[k]=f}};
  vm.runInContext(worker,vm.createContext({self:freshSelf,caches:freshCaches,URL,fetch:async()=> 'network'}));
  for(const lifecycle of ['install','activate']){let pending;freshHandlers[lifecycle]({waitUntil(p){pending=p}});await pending}
  assert.equal(freshSkipped,true);
  assert.equal(freshClaimed,true);
  assert.equal(freshCacheNames.has('kod-mysli-demo-v8'),true);
  assert.deepEqual(freshNavigations,[]);
  console.log('PASS: first install does not trigger an unnecessary page reload.');
}
async function testProtection(){
  for(const raw of ['{broken','', '{"version":2}']){
    const db=new Map([[key,raw]]),a=makeApp(db);
    await a.el('next').click();
    a.el('notes').value='draft';
    await a.el('notes').fire('input');
    assert.equal(db.get(key),raw);
    assert.equal(a.el('warning').hidden,false);
    const file={size:500,text:async()=>vm.runInContext('JSON.stringify(blank())',a.ctx)};
    a.el('file').files=[file];await a.el('file').fire('change');
    assert.equal(db.get(key),raw);
    await a.el('raw').click();
    assert.equal(await a.exported().text(),raw);
    a.el('file').files=[file];await a.el('file').fire('change');
    assert.equal(JSON.parse(db.get(key)).version,2);
  }
  const db=new Map(),a=makeApp(db),b=makeApp(db),c=makeApp(db);
  a.el('notes').value='first';
  await a.el('notes').fire('input');
  const first=db.get(key);
  await c.ctx.window.fire('storage',{key});
  assert.equal(c.el('warning').hidden,false);
  await b.el('next').click();
  b.el('notes').value='second';
  await b.el('notes').fire('input');
  assert.equal(db.get(key),first);
  await b.el('export').click();
  assert.equal(JSON.parse(await b.exported().text()).entries[1].notes,'second');
  const pending=[];
  for(const client of [a,makeApp(db)]){
    client.ctx.navigator.locks={request:async(k,fn)=>{assert.equal(k,key);pending.push(fn)}};
    await client.el('next').click();
  }
  pending[0]();
  const after=db.get(key);
  assert.notEqual(after,first);
  db.delete(key);
  pending[1]();
  assert.equal(db.has(key),false);
  const unreadable=makeApp({get(){throw Error()},set(){throw Error()}});
  await unreadable.el('next').click();
  assert.equal(unreadable.el('warning').hidden,false);
  console.log('PASS: corrupt storage, raw download, recovery, stale tabs, storage event, queued writes and unavailable storage.');
}
(async()=>{await testProtection();const storage=await testApp();await testWorker(storage)})().catch(err=>{console.error(err);process.exitCode=1});
