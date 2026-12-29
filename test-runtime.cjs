'use strict';
// Runtime integration tests in a simulated DOM and service-worker environment.
// These do not replace a real browser, mobile install or accessibility test.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const worker=fs.readFileSync(path.join(__dirname,'sw.js'),'utf8');
const license=fs.readFileSync(path.join(__dirname,'license.js'),'utf8');
const key='kod-mysli-proc14-v2';
class Element {
  constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.listeners={};this.value='';this.textContent='';this.checked=false;this.disabled=false;this.hidden=false;this.files=[];this.classList={toggle(){}}}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=items}
  setAttribute(k,v){this.attributes[k]=String(v)}
  removeAttribute(k){delete this.attributes[k]}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
  async fire(k,event={}){for(const f of this.listeners[k]??[])await f(event)}
  click(){if(this.tag==='a')this.downloaded=true;else return this.fire('click')}
}
function makeApp(storage=new Map(),confirmAnswer=true,fetchImpl=async()=>{throw Error('network unavailable')}){
  const ids=new Map(),window=new Element('window');
  let exported,registered;
  const document={getElementById(id){if(!ids.has(id))ids.set(id,new Element());return ids.get(id)},createElement(tag){return new Element(tag)}};
  const globals={document,window,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},navigator:{onLine:true,serviceWorker:{register:async p=>{registered=p}}},confirm:()=>confirmAnswer,fetch:fetchImpl,Blob,URLSearchParams,URL:{createObjectURL(b){exported=b;return 'blob:test'},revokeObjectURL(){}},setTimeout:f=>f(),console};
  const ctx=vm.createContext(globals);
  vm.runInContext(license,ctx);
  vm.runInContext(app,ctx);
  const el=id=>document.getElementById(id);
  return {el,ctx,storage,exported:()=>exported,registered:()=>registered};
}
async function testApp(){
  const local=new Map(),requests=[],a=makeApp(local,true,async(url,options)=>{requests.push({url,options});return {ok:true,json:async()=>({success:true})}});
  assert.equal(a.el('activation').hidden,false);
  assert.equal(a.el('app').hidden,true);
  assert.equal(requests.length,0,'page load must not call Gumroad');
  a.el('license-key').value='TEST-LICENSE-VALID';
  await a.el('activation-form').fire('submit',{preventDefault(){}});
  assert.equal(a.el('activation').hidden,true,a.el('activation-status').textContent);
  assert.equal(a.el('app').hidden,false);
  assert.equal(local.get('kod-mysli-license-v1'),'1');
  assert.equal(requests.length,1);
  assert.equal(requests[0].url,'https://api.gumroad.com/v2/licenses/verify');
  assert.equal(requests[0].options.credentials,'omit');
  const submitted=new URLSearchParams(requests[0].options.body);
  assert.equal(submitted.get('license_key'),'TEST-LICENSE-VALID');
  assert.equal(submitted.get('product_id'),'Yvrt6miarH_fsGo8bx2WGw==');
  assert.equal(submitted.get('increment_uses_count'),'false');
  assert.equal(submitted.has('notes'),false);
  assert.equal(submitted.has('progress'),false);
  const invalid=new Map(),bad=makeApp(invalid,true,async()=>({ok:true,json:async()=>({success:false})}));
  bad.el('license-key').value='TEST-LICENSE-INVALID';
  await bad.el('activation-form').fire('submit',{preventDefault(){}});
  assert.equal(bad.el('app').hidden,true);
  assert.equal(invalid.has('kod-mysli-license-v1'),false);
  assert.match(bad.el('activation-status').textContent,/nepodařilo ověřit/);
  assert.equal(a.el('days').children.length,14);
  assert.equal(a.el('dayLabel').textContent,'DEN 1 Z 14');
  assert.equal(a.el('prev').disabled,true);
  assert.equal(a.registered(),'./sw.js');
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
  assert.equal(b.el('app').hidden,false,'saved activation must work offline after reload');
  assert.equal(requests.length,1,'an existing activation must not call Gumroad on launch');
  assert.equal(b.el('dayLabel').textContent,'DEN 2 Z 14');
  assert.equal(b.el('tasks').children[2].children[0].checked,true);
  assert.equal(b.el('notes').value,'');
  await b.el('prev').click();
  assert.equal(b.el('notes').value,'Test only: first-day note');
  await b.el('export').click();
  const backup=await b.exported().text();
  assert.equal(JSON.parse(backup).entries[0].notes,'Test only: first-day note');
  assert.equal(JSON.parse(backup).entries[1].status,'-');
  const c=makeApp(new Map([['kod-mysli-license-v1','1']]));
  c.el('file').files=[{size:backup.length,text:async()=>backup}];
  await c.el('file').fire('change');
  assert.equal(c.el('notes').value,'Test only: first-day note');
  const before=c.storage.get(key);
  c.el('file').files=[{size:10,text:async()=>'{bad json'}];
  await c.el('file').fire('change');
  assert.equal(c.storage.get(key),before);
  assert.match(c.el('status').textContent,/není platná/);
  const d=makeApp(new Map([['kod-mysli-license-v1','1']]),false);
  d.el('file').files=[{size:backup.length,text:async()=>backup}];
  await d.el('file').fire('change');
  assert.equal(d.el('notes').value,'');
  assert.equal(d.storage.has(key),false);
  await c.el('days').children[13].click();
  assert.equal(c.el('next').disabled,true);
  assert.equal(c.el('dayLabel').textContent,'DEN 14 Z 14');
  console.log('PASS: navigation, status/count logic, note persistence, export, valid/invalid/cancelled import and end-day controls (simulated DOM).');
}
async function testWorker(){
  const scope='https://example.test/pwa/',cacheMap=new Map(),handlers={};
  let offline=false,claimed=false;
  const normalize=r=>new URL(typeof r==='string'?r:r.url,scope).href;
  const caches={
    async open(name){
      if(!cacheMap.has(name))cacheMap.set(name,new Map());
      const m=cacheMap.get(name);
      return {async addAll(assets){for(const a of assets){const real=path.join(__dirname,a);assert.ok(fs.existsSync(real),`Missing precache asset: ${a}`);m.set(normalize(a),fs.readFileSync(real,'utf8'))}},async match(r){return m.get(normalize(r))}}
    },
    async keys(){return [...cacheMap.keys()]},async delete(k){return cacheMap.delete(k)}
  };
  cacheMap.set('kod-mysli-demo-v3',new Map());cacheMap.set('unrelated-cache',new Map());
  const self={location:{origin:new URL(scope).origin},registration:{scope},clients:{async claim(){claimed=true}},addEventListener(k,f){handlers[k]=f}};
  vm.runInContext(worker,vm.createContext({self,caches,URL,fetch:async()=>{if(offline)throw Error('offline');return 'network'}}));
  for(const lifecycle of ['install','activate']){let pending;handlers[lifecycle]({waitUntil(p){pending=p}});await pending}
  assert.equal(claimed,true);
  assert.equal(cacheMap.has('kod-mysli-demo-v3'),false);
  assert.equal(cacheMap.has('unrelated-cache'),true);
  offline=true;
  const request=async(url,mode='same-origin')=>{let response;handlers.fetch({request:{method:'GET',url,mode},respondWith(p){response=p}});return response?await response:undefined};
  assert.match(await request(scope+'index.html','navigate'),/Proč pořád nezačínám/);
  assert.match(await request(scope+'app.js'),/kod-mysli-proc14-v2/);
  assert.match(await request(scope+'license.js'),/api\.gumroad\.com\/v2\/licenses\/verify/);
  assert.match(await request(scope+'manifest.webmanifest'),/standalone/);
  assert.match(await request(scope+'icon.svg'),/<svg/);
  assert.equal(await request('https://outside.test/'),undefined);
  console.log('PASS: precache assets, old-cache cleanup, navigation & asset retrieval offline, same-origin boundary (simulated service worker).');
}
(async()=>{await testApp();await testWorker()})().catch(err=>{console.error(err);process.exitCode=1});
