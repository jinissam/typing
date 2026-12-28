// 저장소: Firebase가 설정되어 있으면 Firebase, 아니면 이 컴퓨터 안의 체험 저장소.
(function () {
  const cfg = window.FIREBASE_CONFIG || {};
  const isDemo = !cfg.databaseURL;

  // ── 체험 저장소 (localStorage) ──
  function demoStore() {
    // 값 하나하나를 따로 저장한다. 두 탭이 동시에 써도 서로의 값을 덮어쓰지 않는다.
    const PRE='taja-demo:', subs=[];
    const keys=()=>Object.keys(localStorage).filter(k=>k.startsWith(PRE)).sort();
    const load=()=>{
      const d={};
      for (const k of keys()) {
        const raw=localStorage.getItem(k); if (raw==null) continue;
        const ks=k.slice(PRE.length).split('/'), last=ks.pop(); let o=d;
        for (const x of ks) o=(o[x]&&typeof o[x]==='object')?o[x]:(o[x]={});
        o[last]=JSON.parse(raw);
      }
      return d;
    };
    const at=(d,p)=>p.split('/').reduce((o,k)=>o==null?null:o[k],d);
    const write=(p,v)=>{
      if (v==null) return;
      if (typeof v==='object'&&!Array.isArray(v)) { for (const k in v) write(p+'/'+k,v[k]); }
      else localStorage.setItem(PRE+p,JSON.stringify(v));
    };
    const put=(p,v)=>{
      const flat={}; (function f(q,x){ if (x==null) return; if (typeof x==='object'&&!Array.isArray(x)) for (const k in x) f(q+'/'+k,x[k]); else flat[PRE+q]=1; })(p,v);
      for (const k of keys()) if ((k===PRE+p||k.startsWith(PRE+p+'/'))&&!flat[k]) localStorage.removeItem(k);
      write(p,v);
    };
    const fire=()=>{ const d=load(); subs.forEach(s=>{ const v=at(d,s.p), j=JSON.stringify(v===undefined?null:v); if (j!==s.j){ s.j=j; s.cb(JSON.parse(j)); } }); };
    setInterval(fire,250);
    let uid=sessionStorage.getItem('taja-uid');
    if (!uid) { uid='u'+Math.random().toString(36).slice(2,10); sessionStorage.setItem('taja-uid',uid); }
    return {
      demo:true, uid, now:()=>Date.now(),
      async signIn(){ return { uid, email:'체험 모드' }; },
      async signOut(){},
      onUser(cb){ setTimeout(()=>cb({ uid, email:'체험 모드' })); },
      onConnection(cb){ setTimeout(()=>cb(true)); },
      async get(p){ const v=at(load(),p); return v===undefined?null:v; },
      async set(p,v){ put(p,v); setTimeout(fire); },
      async update(p,o){ for (const k in o) put(p+'/'+k,o[k]); setTimeout(fire); },
      async remove(p){ return this.set(p,null); },
      on(p,cb){ const s={p,cb,j:undefined}; subs.push(s); setTimeout(fire); return ()=>{ const i=subs.indexOf(s); if(i>=0) subs.splice(i,1); }; },
      async leaveFlag(p){ addEventListener('pagehide',()=>{ if (at(load(),p)!=null) put(p,false); }); }
    };
  }

  // ── Firebase ──
  // 선생님과 학생 화면을 같은 브라우저에서 열어도 로그인이 섞이지 않도록 앱 이름을 나눈다.
  function fireStore(role) {
    const app=firebase.initializeApp(cfg,'taja-'+role), auth=app.auth(), db=app.database();
    if (cfg.testDb) db.useEmulator(...cfg.testDb);
    if (cfg.testAuth) auth.useEmulator(cfg.testAuth,{disableWarnings:true});
    let offset=0;
    db.ref('.info/serverTimeOffset').on('value',s=>offset=s.val()||0);
    const st={
      demo:false, uid:null, auth, now:()=>Date.now()+offset,
      async signIn(){
        if (role==='student') {
          const user=await new Promise(res=>{ const off=auth.onAuthStateChanged(u=>{ off(); res(u); }); });
          const u=user||(await auth.signInAnonymously()).user; st.uid=u.uid; return u;
        }
        const pv=new firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({prompt:'select_account'});
        return (await auth.signInWithPopup(pv)).user;
      },
      signOut:()=>auth.signOut(),
      onUser(cb){ auth.onAuthStateChanged(u=>{ st.uid=u?u.uid:null; cb(u); }); },
      onConnection(cb){ db.ref('.info/connected').on('value',s=>cb(!!s.val())); },
      async get(p){ return (await db.ref(p).once('value')).val(); },
      set:(p,v)=>db.ref(p).set(v),
      update:(p,o)=>db.ref(p).update(o),
      remove:p=>db.ref(p).remove(),
      on(p,cb,err){ const r=db.ref(p), f=s=>cb(s.val()); r.on('value',f,err||(()=>{})); return ()=>r.off('value',f); },
      leaveFlag:p=>db.ref(p).onDisconnect().set(false)
    };
    return st;
  }
  window.makeStore=role=>isDemo?demoStore():fireStore(role);
  window.IS_DEMO=isDemo;
})();
