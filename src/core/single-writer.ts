/** Keep a second tab from overwriting persisted state hydrated by the first. */
export async function claimSingleWriter():Promise<boolean>{
  if(typeof navigator==="undefined"||!navigator.locks)return true;
  return new Promise<boolean>((resolve,reject)=>{
    void navigator.locks.request("purin-state-writer",{ifAvailable:true},lock=>{
      if(!lock){resolve(false);return;}
      resolve(true);
      return new Promise<void>(release=>{window.addEventListener("pagehide",()=>release(),{once:true});});
    }).catch(reject);
  });
}
