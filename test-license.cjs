'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'license.js'),'utf8');
function load(fetchImpl,storage=new Map()){
  const window={};
  const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  vm.runInNewContext(script,vm.createContext({window,localStorage,fetch:fetchImpl,URLSearchParams}));
  return {api:window.KodMysliLicense,storage};
}
async function main(){
  const requests=[],ok=load(async(url,options)=>{requests.push({url,options});return {ok:true,json:async()=>({success:true})}});
  assert.equal(ok.api.isActivated(),false);
  assert.equal(await ok.api.activate(' TEST-KEY '),true);
  assert.equal(ok.api.isActivated(),true);
  assert.equal(requests.length,1);
  assert.equal(requests[0].url,'https://api.gumroad.com/v2/licenses/verify');
  assert.equal(requests[0].options.method,'POST');
  assert.equal(requests[0].options.mode,'cors');
  assert.equal(requests[0].options.credentials,'omit');
  const body=new URLSearchParams(requests[0].options.body);
  assert.deepEqual([...body.keys()].sort(),['increment_uses_count','license_key','product_id'].sort());
  assert.equal(body.get('license_key'),'TEST-KEY');
  assert.equal(body.get('product_id'),'Yvrt6miarH_fsGo8bx2WGw==');
  assert.equal(body.get('increment_uses_count'),'false');
  const invalid=load(async()=>({ok:true,json:async()=>({success:false})}));
  assert.equal(await invalid.api.activate('INVALID'),false);
  assert.equal(invalid.api.isActivated(),false);
  let noRequest=false;
  const empty=load(async()=>{noRequest=true;throw Error('must not fetch')});
  await assert.rejects(empty.api.activate('   '),/Zadej licenční klíč/);
  assert.equal(noRequest,false);
  const unavailable=load(async()=>({ok:false,json:async()=>({})}));
  await assert.rejects(unavailable.api.activate('KEY'),/Ověření se nezdařilo/);
  const malformed=load(async()=>({ok:true,json:async()=>{throw Error('invalid json')}}));
  await assert.rejects(malformed.api.activate('KEY'),/neplatnou odpověď/);
  const network=load(async()=>{throw Error('offline')});
  await assert.rejects(network.api.activate('KEY'),/offline/);
  console.log('PASS: valid/invalid mock verification, explicit POST shape, no use increment, empty/network/HTTP/JSON failures, local activation marker.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
