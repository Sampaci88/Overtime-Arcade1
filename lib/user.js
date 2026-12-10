/* Overtime Arcade usernames and the golf Record Mode rankings. Shared by the hub and Pin High.
   A username is 3 to 16 letters, numbers, _ or -. No password: it only names you on the rankings.
   Rankings always save on this device. If ONLINE below is filled in with a Firebase Realtime Database URL,
   every player's best score is also sent there, so the rankings are the same for everyone. */
(function(){
  const ONLINE='https://overtime-arcade-default-rtdb.firebaseio.com';
  const KU='ot-user',KL='ot-users',KR='ot-golf-records-v2',BOARD='golfrec/v2';
  const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
  const jget=(k,d)=>{try{const v=JSON.parse(ls(k));return v==null?d:v}catch(e){return d}};
  const jset=(k,v)=>ls(k,JSON.stringify(v));
  const clean=s=>String(s||'').trim().replace(/\s+/g,'_');
  const valid=s=>/^[A-Za-z0-9_-]{3,16}$/.test(clean(s));
  const why=s=>{s=clean(s);if(s.length<3)return'Use at least 3 characters.';if(s.length>16)return'Use 16 characters or fewer.';if(!valid(s))return'Use only letters, numbers, _ or -.';return''};
  const get=()=>{const u=ls(KU);return u&&valid(u)?u:''};
  const list=()=>jget(KL,[]).filter(valid);
  function set(u){u=clean(u);if(!valid(u))return false;ls(KU,u);const L=list().filter(x=>x.toLowerCase()!==u.toLowerCase());L.unshift(u);jset(KL,L.slice(0,12));fire();return true}
  function signOut(){try{localStorage.removeItem(KU)}catch(e){}fire()}
  function fire(){try{dispatchEvent(new CustomEvent('ot-user',{detail:get()}))}catch(e){}}
  const key=u=>clean(u).toLowerCase();
  /* usernames taken off the rankings: they are not shown and not sent */
  const HIDE=['hiii','st_charles','scc'],shown=r=>r&&!HIDE.includes(key(r.u));
  /* a record: {u: username, s: score to par, t: strokes, d: date 'YYYY-MM-DD', ts: time} ; lower s wins, then lower ts */
  const better=(a,b)=>!b||a.s<b.s||(a.s===b.s&&a.ts<b.ts);
  const sortR=a=>a.sort((x,y)=>x.s-y.s||x.ts-y.ts);
  const local=()=>sortR(Object.values(jget(KR,{})).filter(r=>r&&valid(r.u)&&isFinite(r.s)&&shown(r)));
  let cache=null;
  /* send one player's best to the online board (scores made before the board existed get sent the first time the rankings load) */
  const sent={};function push(k,r){if(!ONLINE||sent[k+r.s]||HIDE.includes(k))return;sent[k+r.s]=1;fetch(ONLINE+'/'+BOARD+'/'+encodeURIComponent(k)+'.json',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(r)}).then(()=>{cache=null}).catch(()=>{delete sent[k+r.s]})}
  /* save a finished Record Mode round; returns {rec, best, newBest} */
  function submit(s,t){const u=get();if(!u)return null;const all=jget(KR,{}),k=key(u),d=new Date(),r={u,s:Math.round(s),t:Math.round(t),d:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),ts:Date.now()};
    const old=all[k],nb=better(r,old);if(nb){all[k]=r;jset(KR,all)}
    if(ONLINE&&nb){cache=null;push(k,r)}
    return{rec:r,best:nb?r:old,newBest:nb}}
  /* the rankings: online when available, merged with this device's scores */
  function rankings(){const loc=local();if(!ONLINE)return Promise.resolve({rows:loc,online:false});
    if(cache&&Date.now()-cache.t<20000)return Promise.resolve(cache.v);
    return fetch(ONLINE+'/'+BOARD+'.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(j=>{const m={};for(const r of Object.values(j||{}))if(r&&valid(r.u)&&isFinite(r.s)&&shown(r)){const k=key(r.u);if(better(r,m[k]))m[k]=r}
      for(const r of loc){const k=key(r.u),on=(j||{})[k];if(better(r,on)&&(!on||r.s<on.s))push(k,r);if(better(r,m[k]))m[k]=r}const v={rows:sortR(Object.values(m)),online:true};cache={t:Date.now(),v};return v}).catch(()=>({rows:loc,online:false,offline:true}))}
  const toPar=s=>s===0?'E':s>0?'+'+s:String(s);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rk=(rows,r)=>{const f=rows.findIndex(x=>x.s===r.s)+1;return(rows.filter(x=>x.s===r.s).length>1?'T':'')+f};
  /* a table of the rankings; me = highlighted username */
  function table(rows,me,n){n=n||25;const mk=me?key(me):'';const idx=rows.findIndex(r=>key(r.u)===mk);
    const show=rows.slice(0,n);let html='<ol class="otrank">'+show.map((r,i)=>`<li${key(r.u)===mk?' class="me"':''}><span class="rk">${rk(rows,r)}</span><span class="nm">${esc(r.u)}</span><span class="sc">${toPar(r.s)}</span><span class="st">${r.t} strokes</span></li>`).join('');
    if(idx>=n){const r=rows[idx];html+=`<li class="me gap"><span class="rk">${rk(rows,r)}</span><span class="nm">${esc(r.u)}</span><span class="sc">${toPar(r.s)}</span><span class="st">${r.t} strokes</span></li>`}
    return html+'</ol>'}
  window.OTUSER={get,set,signOut,list,valid,why,clean,submit,rankings,local,table,toPar,rank:rk,online:!!ONLINE};
})();
