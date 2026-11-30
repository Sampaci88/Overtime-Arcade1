/* Overtime Arcade holiday theme: shared by every page.
   Auto: on from November 20 to January 6. The hub has the switches (Auto / On / Off, snow on or off).
   Snow is slow and soft: nothing flashes or blinks. */
(function(){
  const K='ot-holiday',KS='ot-snow';
  const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
  const season=(d)=>{d=d||new Date();const m=d.getMonth(),n=d.getDate();return (m===10&&n>=20)||m===11||(m===0&&n<=6)};
  const mode=()=>ls(K)||'auto';
  const on=()=>{const v=mode();return v==='on'||(v==='auto'&&season())};
  const snowOn=()=>on()&&ls(KS)!=='off'&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const LINES=['Happy holidays from everybody here tonight!','A little holiday magic out there!','That one goes on the wish list!','Santa is taking notes on that play!','What a gift that was!','Somebody got their Christmas present early!','The holiday crowd loves it!','Merry Christmas to the folks at home!','That is a stocking stuffer right there!','Ho ho ho, what a play!'];
  /* Santa hat on a drawn head: x,y = head center, r = head radius, fx = facing (1 right, -1 left) */
  function hat(c,x,y,r,fx){if(!on()||!c||!(r>.6))return;fx=fx||1;c.save();
    const by=y-r*.45,tipx=x-fx*r*1.75,tipy=y-r*1.55;
    c.fillStyle='#c8202f';c.beginPath();c.moveTo(x-r*.98,by);c.quadraticCurveTo(x-fx*r*.1,y-r*2.25,tipx,tipy);c.quadraticCurveTo(x+fx*r*.2,y-r*1.2,x+r*.98,by);c.closePath();c.fill();
    c.fillStyle='#9e1622';c.beginPath();c.moveTo(x+fx*r*.2,by);c.quadraticCurveTo(x-fx*r*.3,y-r*1.6,tipx,tipy);c.quadraticCurveTo(x-fx*r*.1,y-r*1.25,x+fx*r*.55,by);c.closePath();c.fill();
    c.fillStyle='#f7f7f4';const bh=r*.42;c.beginPath();if(c.roundRect)c.roundRect(x-r*1.1,by-bh*.5,r*2.2,bh,bh*.5);else c.rect(x-r*1.1,by-bh*.5,r*2.2,bh);c.fill();
    c.beginPath();c.arc(tipx,tipy,r*.34,0,Math.PI*2);c.fill();c.restore()}
  /* gentle snowfall over the page */
  let cv=null,cx=null,fl=[],last=0,raf=0;
  function size(){if(!cv)return;const d=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*d;cv.height=innerHeight*d;cx.setTransform(d,0,0,d,0,0);
    const n=Math.min(110,Math.round(innerWidth*innerHeight/14000));while(fl.length<n)fl.push(flake(true));fl.length=n}
  function flake(any){return{x:Math.random()*innerWidth,y:any?Math.random()*innerHeight:-6,r:.8+Math.random()*2.2,v:14+Math.random()*26,ph:Math.random()*6.3,w:.3+Math.random()*.7}}
  function tick(t){raf=requestAnimationFrame(tick);if(document.hidden)return;const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!cv)return;
    cx.clearRect(0,0,innerWidth,innerHeight);cx.fillStyle='rgba(255,255,255,.78)';
    for(const f of fl){f.y+=f.v*dt;f.ph+=dt*f.w;f.x+=Math.sin(f.ph)*8*dt;if(f.y>innerHeight+6){Object.assign(f,flake(false))}
      cx.beginPath();cx.arc(f.x,f.y,f.r,0,Math.PI*2);cx.fill()}}
  function snow(v){if(v===undefined)v=snowOn();if(v&&!cv){cv=document.createElement('canvas');cv.id='otSnow';cv.setAttribute('aria-hidden','true');
      cv.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000';document.body.appendChild(cv);cx=cv.getContext('2d');size();addEventListener('resize',size);raf=requestAnimationFrame(tick)}
    else if(!v&&cv){cancelAnimationFrame(raf);removeEventListener('resize',size);cv.remove();cv=null;fl=[]}}
  function set(v){ls(K,v);snow();document.documentElement.classList.toggle('holiday',on())}
  function setSnow(v){ls(KS,v?'on':'off');snow()}
  /* holiday jerseys: your team in Christmas green with red trim (off unless you turn it on) */
  const KJ='ot-holjersey',jersey=()=>on()&&ls(KJ)==='on';
  function setJersey(v){ls(KJ,v?'on':'off');jbtn()}
  function jbtn(){const t=document.getElementById('comm')&&document.getElementById('comm').closest('.tools');if(!t)return;let b=document.getElementById('otJersey');if(!on()){if(b)b.remove();return}
    if(!b){b=document.createElement('button');b.type='button';b.id='otJersey';b.addEventListener('click',()=>{setJersey(!jersey());b.blur()});t.appendChild(b)}b.textContent='Holiday jerseys: '+(jersey()?'on':'off');b.setAttribute('aria-pressed',String(jersey()))}
  const HJ={j:'#1d6b3a',trim:'#c8202f',num:'#ffffff'};
  window.OTHOL={on,season,mode,set,setSnow,snowOn,hat,line:()=>pick(LINES),pick,jersey,setJersey,HJ};
  const go=()=>{document.documentElement.classList.toggle('holiday',on());snow();jbtn()};
  if(document.body)go();else addEventListener('DOMContentLoaded',go);
})();
