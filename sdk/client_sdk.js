/* XiaoShu Lab Progressive SDK (<3KB, zero deps, zero cookies) */
(w=>{"use strict";
const K="xs_lab_v1",F="offline",V="live",B=((w.XIAOSHU_LAB_CONFIG||{}).apiBase||"").replace(/\/+$/,""),L=w.localStorage,S=w.sessionStorage,D=w.document,H={"Content-Type":"application/json"},OFF={ok:0,off:1};
let M=w.location&&w.location.protocol==="file:"?F:"auto";
const rd=()=>{try{return JSON.parse(L.getItem(K)||"{}");}catch{return{};}},wr=o=>{try{L.setItem(K,JSON.stringify(o));}catch{}},ok=(m,d)=>({ok:true,mode:m,data:d}),cl=(n,a,b)=>Math.max(a,Math.min(b,n));
const cid=()=>{const g=()=>"c_"+Math.random().toString(36).slice(2,10);try{let v=S.getItem("xs_cid");if(!v)S.setItem("xs_cid",v=g());return v;}catch{return g();}};
const req=(p,b)=>{
  if(M===F||!w.fetch)return Promise.resolve(OFF);
  const a=w.AbortController?new AbortController():null,t=a?setTimeout(()=>a.abort(),2800):0,o=b?{method:"POST",headers:H,body:JSON.stringify(b)}:{headers:H};
  if(a)o.signal=a.signal;
  return w.fetch(B+p,o).then(r=>{
    clearTimeout(t);
    if(!(r.headers.get("content-type")||"").includes("json"))return M==="auto"&&(M=F),OFF;
    return r.json().then(d=>(r.ok&&M==="auto"&&(M=V),{ok:r.ok,off:0,st:r.status,d}));
  }).catch(()=>(clearTimeout(t),M==="auto"&&(M=F),OFF));
};
const sum=()=>{const s=rd(),c=s.c||{};return{total_muyu_taps:c.muyu_tap||0,total_wishes:(s.w||[]).length,total_focus_sessions:c.focus_complete||0,today_views:c.view||1,online_now:1,real_online:1};};
w.XiaoShuLabAPI={
  getMode:()=>M,
  getSummary:()=>req("/api/public/summary").then(r=>ok(r.ok?V:F,r.ok?r.d:sum())),
  trackEvent:(app_id,action,n=1)=>{
    const count=cl(n,1,50);
    return req("/api/event",{app_id,action,count,referrer:D.referrer||null}).then(r=>{
      if(r.ok)return ok(V,r.d);
      const s=rd();(s.c=s.c||{})[action]=(s.c[action]||0)+count;wr(s);return ok(F,{counters:sum()});
    });
  },
  startPresence:(app_id,cb,ms=90000)=>{
    let x=0,go=()=>{if(!x&&!D.hidden)req("/api/presence/ping",{app_id,client_id:cid()}).then(r=>{if(!x&&cb)cb(r.ok?{mode:V,online_now:r.d.online_now,app_online_now:r.d.app_online_now,raw:r.d}:{mode:F,online_now:1,app_online_now:1,raw:null});});};
    go();const iv=setInterval(go,ms);return()=>{x=1;clearInterval(iv);};
  },
  getWishes:(n=30)=>req("/api/wishes/recent?limit="+cl(n,1,200)).then(r=>{
    if(r.ok)return ok(V,r.d);
    const ws=(rd().w||[]).slice(0,n);return ok(F,{total_wishes:ws.length,count:ws.length,wishes:ws});
  }),
  postWish:(t,color="#F59E0B",app_id="pixel-fireworks")=>{
    const text=String(t||"").trim();
    if(text.length<2||text.length>28)return Promise.resolve({ok:false,mode:M,error:"2-28 chars"});
    return req("/api/wishes",{text,color,app_id}).then(r=>{
      if(r.ok)return ok(V,r.d.wish);
      if(!r.off)return{ok:false,mode:V,status:r.st,error:(r.d&&r.d.detail)||"Blocked"};
      const s=rd(),it={id:Date.now(),text,color,app_id,created_at:new Date().toISOString()};
      s.w=[it,...(s.w||[])].slice(0,60);wr(s);return ok(F,it);
    });
  }
};
})(window);
