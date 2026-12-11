/* Overtime Arcade usernames and the golf Record Mode rankings. Shared by the hub and Pin High.
   A username is 3 to 16 letters, numbers, _ or -. No password: it only names you on the rankings.
   Rankings always save on this device. If ONLINE below is filled in with a Firebase Realtime Database URL,
   every player's best score is also sent there, so the rankings are the same for everyone. */
(function(){
  const ONLINE='https://overtime-arcade-default-rtdb.firebaseio.com';
  const KU='ot-user',KL='ot-users',KR='ot-golf-records-v6',BOARD='golfrec/v6';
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
  const HIDE=['hiii','st_charles','scc','the_mediator'],shown=r=>r&&!HIDE.includes(key(r.u));
  /* a record: {u: username, s: score to par, t: strokes, d: date 'YYYY-MM-DD', ts: time} ; lower s wins, then lower ts */
  const better=(a,b)=>!b||a.s<b.s||(a.s===b.s&&a.ts<b.ts);
  const sortR=a=>a.sort((x,y)=>x.s-y.s||x.ts-y.ts);
  /* the golf day runs midnight to midnight US Central time, the same for everyone */
  const today=()=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}catch(e){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}};
  /* one board, kept forever: everyone's best Record Mode round */
  const B={all:{path:()=>BOARD,load:()=>jget(KR,{}),save:m=>jset(KR,m),cache:null}};
  const bd=()=>B.all;
  const local=w=>sortR(Object.values(bd(w).load()).filter(r=>r&&valid(r.u)&&isFinite(r.s)&&shown(r)));
  /* keep a player's best on this device: never replace it with a worse round */
  function keep(k,r){if(!r||!valid(r.u)||!isFinite(r.s))return false;const b=bd(),m=b.load();if(!better(r,m[k]))return false;m[k]={u:r.u,s:+r.s,t:+r.t,d:r.d,ts:+r.ts};b.save(m);b.cache=null;return true}
  /* send one player's best to the online board. It reads the online best first and only sends a better round,
     so a worse round from another computer (or a browser with cleared data) never replaces your best. */
  const sent={};function push(w,k,r){const b=bd(w),p=b.path(),url=ONLINE+'/'+p+'/'+encodeURIComponent(k)+'.json';if(!ONLINE||sent[p+k+r.s+':'+r.ts]||HIDE.includes(k))return;sent[p+k+r.s+':'+r.ts]=1;
    fetch(url,{cache:'no-store'}).then(x=>x.ok?x.json():Promise.reject()).then(on=>{if(on&&isFinite(on.s)&&!better(r,on)){keep(k,on);return}
      return fetch(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(r)}).then(x=>{if(!x.ok)throw 0;b.cache=null})}).catch(()=>{delete sent[p+k+r.s+':'+r.ts]})}
  /* save a finished Record Mode round to the all-time board; returns {rec, best, newBest} */
  function submit(s,t){const u=get();if(!u)return null;const k=key(u),r={u,s:Math.round(s),t:Math.round(t),d:today(),ts:Date.now()},out={rec:r};
    for(const w of['all']){const b=bd(w),m=b.load(),c=b.cache&&b.cache.v.rows.find(x=>key(x.u)===k),old=better(c||m[k],m[k])?c:m[k],nb=better(r,old);if(nb){m[k]=r;b.save(m);b.cache=null;push(w,k,r)}out[w]={best:nb?r:old,newBest:nb}}
    out.best=out.all.best;out.newBest=out.all.newBest;return out}
  /* the rankings: online when available, merged with this device's scores */
  function rankings(w){const b=bd(w),loc=local(w),p=b.path();if(!ONLINE)return Promise.resolve({rows:loc,online:false});
    if(b.cache&&b.cache.p===p&&Date.now()-b.cache.t<20000)return Promise.resolve(b.cache.v);
    return fetch(ONLINE+'/'+p+'.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(j=>{const m={};for(const r of Object.values(j||{}))if(r&&valid(r.u)&&isFinite(r.s)&&shown(r)){const k=key(r.u);if(better(r,m[k]))m[k]=r}
      for(const r of loc){const k=key(r.u),on=(j||{})[k];if(better(r,on)&&(!on||r.s<on.s))push(w,k,r);if(better(r,m[k]))m[k]=r}
      {const me=get(),k=me&&key(me);if(k&&m[k])keep(k,m[k])}const v={rows:sortR(Object.values(m)),online:true};b.cache={t:Date.now(),p,v};return v}).catch(()=>({rows:loc,online:false,offline:true}))}
  /* hole stats (one line per Record Mode hole played, from everyone) and hole-in-one highlights */
  const ST='golfrec/st6',ACE='golfrec/ace5',LAST='.json?orderBy=%22%24key%22&limitToLast=';
  const post=(p,o)=>fetch(ONLINE+'/'+p+'.json',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}).then(r=>r.ok).catch(()=>false);
  const canSend=()=>{const u=get();return ONLINE&&u&&!HIDE.includes(key(u))?u:''};
  function statPush(h,d,w,t){const u=canSend();if(!u)return;stC=null;post(ST,{u,s:d,t:t||0,d:today(),ts:Date.now(),h,w})}
  let stC=null;function holeStats(){if(!ONLINE)return Promise.resolve(null);if(stC&&Date.now()-stC.t<60000)return stC.p;
    const p=fetch(ONLINE+'/'+ST+LAST+'4000',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(!j)return null;const o={};
      for(const r of Object.values(j)){if(!r||!(r.h>=0&&r.h<9)||!isFinite(r.s)||Math.abs(r.s)>12||!shown(r))continue;const s=o[r.h]||(o[r.h]={n:0,sum:0,water:0});s.n++;s.sum+=+r.s;s.water+=Math.min(9,+r.w||0)}
      for(const k in o)o[k].avg=o[k].sum/o[k].n;return o}).catch(()=>null);stC={t:Date.now(),p};return p}
  const okAce=a=>a&&valid(a.u)&&shown(a)&&a.h>=0&&a.h<9&&Array.isArray(a.r)&&a.r.length>=6&&a.r.length<=400&&a.r.every(q=>Array.isArray(q)&&q.length===4&&q.every(isFinite));
  function acePost(a){const u=canSend();if(!u)return Promise.resolve(false);acC=null;return post(ACE,Object.assign({},a,{u,s:0,t:1,ts:Date.now(),d:today()}))}
  let acC=null;function aces(){if(!ONLINE)return Promise.resolve([]);if(acC&&Date.now()-acC.t<60000)return acC.p;
    const p=fetch(ONLINE+'/'+ACE+LAST+'40',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>Object.values(j||{}).filter(okAce).sort((x,y)=>y.ts-x.ts)).catch(()=>[]);acC={t:Date.now(),p};return p}
  /* badges: kept per username on this device, and they stay through rankings resets */
  const KB='ot-golf-badges';
  const BADGES=[{id:'b10',i:'🔟',n:'Breaking 10',d:'Finish a Record Mode round at 9 over or better.'},{id:'dry',i:'💧',n:'Dry Round',d:'Finish a Record Mode round without hitting a ball in the water.'},{id:'bh',i:'🐦',n:'Birdie Hunter',d:'Make a birdie on every hole of The Gauntlet. It can take as many rounds as you need.'}];
  function badges(u){u=u||get();const all=jget(KB,{}),m=(u&&all[key(u)])||{},bh=Object.keys(m.birdies||{}).length;return{have:BADGES.filter(b=>b.id==='bh'?bh>=9:m[b.id]).map(b=>b.id),birdies:bh,list:BADGES}}
  /* award: {s, water} for a finished round, or {birdie: hole index}; returns the badges just earned */
  function award(o){const u=get();if(!u)return[];const all=jget(KB,{}),k=key(u),m=all[k]||(all[k]={}),before=badges(u).have,d=today();
    if(o.birdie!=null){m.birdies=m.birdies||{};m.birdies[o.birdie]=m.birdies[o.birdie]||d}
    if(o.s!=null){if(o.s<=9&&!m.b10)m.b10=d;if(!o.water&&!m.dry)m.dry=d}
    jset(KB,all);try{dispatchEvent(new CustomEvent('ot-badges'))}catch(e){}const now=badges(u).have;return BADGES.filter(b=>now.includes(b.id)&&!before.includes(b.id))}
  const toPar=s=>s===0?'E':s>0?'+'+s:String(s);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rk=(rows,r)=>{const f=rows.findIndex(x=>x.s===r.s)+1;return(rows.filter(x=>x.s===r.s).length>1?'T':'')+f};
  /* a table of the rankings; me = highlighted username */
  function table(rows,me,n){n=n||25;const mk=me?key(me):'';const idx=rows.findIndex(r=>key(r.u)===mk);
    const show=rows.slice(0,n);let html='<ol class="otrank">'+show.map((r,i)=>`<li${key(r.u)===mk?' class="me"':''}><span class="rk">${rk(rows,r)}</span><span class="nm">${esc(r.u)}</span><span class="sc">${toPar(r.s)}</span><span class="st">${r.t} strokes</span></li>`).join('');
    if(idx>=n){const r=rows[idx];html+=`<li class="me gap"><span class="rk">${rk(rows,r)}</span><span class="nm">${esc(r.u)}</span><span class="sc">${toPar(r.s)}</span><span class="st">${r.t} strokes</span></li>`}
    return html+'</ol>'}
  window.OTUSER={get,set,signOut,list,valid,why,clean,submit,rankings,local,table,toPar,rank:rk,today,badges,award,BADGES,statPush,holeStats,acePost,aces,online:!!ONLINE};
})();
