'use strict';
(() => {
  const PRODUCT_ID='Yvrt6miarH_fsGo8bx2WGw==';
  const STORAGE_KEY='kod-mysli-license-v1';
  const VERIFY_URL='https://api.gumroad.com/v2/licenses/verify';
  function isActivated(storage=localStorage){return storage.getItem(STORAGE_KEY)==='1'}
  async function verifyLicense(key,fetchImpl=fetch){
    const licenseKey=String(key).trim();
    if(!licenseKey)throw Error('Zadej licenční klíč.');
    const body=new URLSearchParams({product_id:PRODUCT_ID,license_key:licenseKey,increment_uses_count:'false'});
    const response=await fetchImpl(VERIFY_URL,{method:'POST',mode:'cors',credentials:'omit',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString()});
    if(!response.ok)throw Error('Ověření se nezdařilo. Zkus to znovu, až bude připojení dostupné.');
    let result;
    try{result=await response.json()}catch{throw Error('Služba ověření vrátila neplatnou odpověď.')}
    return result?.success===true;
  }
  async function activate(key,fetchImpl=fetch,storage=localStorage){
    if(!await verifyLicense(key,fetchImpl))return false;
    storage.setItem(STORAGE_KEY,'1');
    return true;
  }
  window.KodMysliLicense=Object.freeze({isActivated,activate});
})();
