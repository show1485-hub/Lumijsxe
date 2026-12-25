// src/templates.js
var COMMON = `
function parse(raw){
  var meta={}, cur={name:'main',arg:'',rows:[]}, secs=[cur];
  String(raw||'').split('\\n').forEach(function(l){
    l=l.trim(); if(!l) return;
    if(l.charAt(0)==='#'){
      var sp=l.indexOf(' ');
      var k=(sp<0?l.slice(1):l.slice(1,sp)).toLowerCase();
      var v=sp<0?'':l.slice(sp+1).trim();
      if(k==='rooms'||k==='open'){ cur={name:k,arg:v,rows:[]}; secs.push(cur); }
      else meta[k]=v;
      return;
    }
    cur.rows.push(l.split('|').map(function(s){return s.trim();}));
  });
  return {meta:meta, secs:secs};
}
function rest(p,i){ return p.slice(i).join(' | '); }
var D = parse(RAW);
var H = 560;
var PALETTE=['#f4a6a6','#a6c8f4','#b9e3a1','#f4d6a6','#cdb4f4','#a6f0e6','#f4b4dd'];
function hue(s){ var h=0; s=String(s||''); for(var i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))|0; return PALETTE[Math.abs(h)%PALETTE.length]; }
function Avatar(props){
  var n=String(props.name||'?');
  return <div style={{width:props.size||34,height:props.size||34,borderRadius:'38%',background:hue(n),flexShrink:0,
    display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:(props.size||34)*0.42,color:'#3a3a3a'}}>{n.charAt(0)}</div>;
}
function Bubbles(props){
  var me=props.me, rows=props.rows, out=[], prev=null;
  rows.forEach(function(p,i){
    var name=p[0]||'', time=p[1]||'', text=rest(p,2);
    var mine = me && name===me;
    var first = name!==prev; prev=name;
    var bubble = <div style={{maxWidth:'72%',padding:'7px 10px',borderRadius:14,
      borderTopRightRadius: mine&&first?4:14, borderTopLeftRadius: !mine&&first?4:14,
      background: mine?'#fee500':'#ffffff', color:'#191919', fontSize:13.5, lineHeight:1.45,
      whiteSpace:'pre-wrap', wordBreak:'break-word'}}>{text}</div>;
    var t = <div style={{fontSize:10,color:'#4b5563',alignSelf:'flex-end',margin:'0 4px',whiteSpace:'nowrap'}}>{time}</div>;
    out.push(mine
      ? <div key={i} style={{display:'flex',justifyContent:'flex-end',marginTop:first?10:3}}>{t}{bubble}</div>
      : <div key={i} style={{display:'flex',gap:7,marginTop:first?10:3}}>
          <div style={{width:34,flexShrink:0}}>{first?<Avatar name={name}/>:null}</div>
          <div style={{flex:1,minWidth:0}}>
            {first?<div style={{fontSize:11.5,color:'#374151',marginBottom:3}}>{name}</div>:null}
            <div style={{display:'flex'}}>{bubble}{t}</div>
          </div>
        </div>);
  });
  return <div>{out}</div>;
}
function Phone(props){
  return <div style={{maxWidth:380,height:H,margin:'0 auto',borderRadius:18,overflow:'hidden',display:'flex',flexDirection:'column',
    border:'1px solid #00000033',boxShadow:'0 4px 18px #0005',fontFamily:'system-ui,-apple-system,sans-serif'}}>{props.children}</div>;
}
// Scrollable middle area; bottom=true keeps it scrolled to the latest message.
function Scroll(props){
  var ref=React.useRef(null);
  React.useEffect(function(){ if(props.bottom&&ref.current) ref.current.scrollTop=ref.current.scrollHeight; });
  return <div ref={ref} style={Object.assign({flex:1,minHeight:0,overflowY:'auto'},props.style||{})}>{props.children}</div>;
}
`;
var KAKAO = `
function App(){
  var m=D.meta, rows=D.secs[0].rows;
  return <Phone>
    <div style={{background:'#a9bdce',padding:'10px 12px',display:'flex',alignItems:'center',gap:8,color:'#1f2937'}}>
      <span style={{fontSize:16}}>‹</span>
      <b style={{fontSize:14,flex:1}}>{m.room||'카카오톡'}</b>
      <span style={{fontSize:13,opacity:.7}}>☰</span>
    </div>
    <Scroll bottom style={{background:'#b2c7d9',padding:'4px 12px 14px'}}>
      <Bubbles rows={rows} me={m.me}/>
    </Scroll>
    <div style={{background:'#fff',padding:'8px 10px',display:'flex',gap:8,alignItems:'center'}}>
      <div style={{flex:1,background:'#f3f4f6',borderRadius:16,padding:'6px 12px',fontSize:12,color:'#9ca3af'}}>메시지 입력</div>
      <div style={{background:'#fee500',borderRadius:12,padding:'5px 10px',fontSize:12,color:'#3c1e1e',fontWeight:700}}>전송</div>
    </div>
  </Phone>;
}
`;
var KAKAO_PEEK = `
function App(){
  var m=D.meta, owner=m.owner||'???';
  var list=(D.secs.filter(function(s){return s.name==='rooms';})[0]||{rows:[]}).rows;
  var opens={}; D.secs.forEach(function(s){ if(s.name==='open') opens[s.arg]=s.rows; });
  var st=React.useState(null), sel=st[0], setSel=st[1];
  var top = <div style={{background:'#1f1f1f',color:'#fff',fontSize:11,padding:'6px 12px',display:'flex',justifyContent:'space-between'}}>
    <span>\uD83D\uDD13 {owner}의 휴대폰</span><span style={{color:'#fca5a5'}}>● 몰래 보는 중</span></div>;
  if(sel!==null){
    var rows=opens[sel]||[];
    return <Phone>{top}
      <div style={{background:'#a9bdce',padding:'10px 12px',display:'flex',alignItems:'center',gap:8,color:'#1f2937'}}>
        <span onClick={function(){setSel(null);}} style={{fontSize:13,cursor:'pointer',padding:'2px 6px',borderRadius:8,background:'#ffffff66'}}>‹ 목록</span>
        <b style={{fontSize:14,flex:1}}>{sel}</b>
      </div>
      <Scroll bottom style={{background:'#b2c7d9',padding:'4px 12px 14px'}}>
        {rows.length? <Bubbles rows={rows} me={owner}/> :
          <div style={{textAlign:'center',color:'#4b5563',fontSize:12,padding:'24px 0'}}>대화 내용이 지워져 있어요…</div>}
      </Scroll>
    </Phone>;
  }
  return <Phone>{top}
    <div style={{background:'#fff',padding:'12px 14px 4px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <b style={{fontSize:17,color:'#111'}}>채팅</b><span style={{fontSize:13,color:'#6b7280'}}>\uD83D\uDD0D ⊕ ⚙</span>
    </div>
    <Scroll style={{background:'#fff',paddingBottom:6}}>
      {list.map(function(p,i){
        var room=p[0]||'', last=p[1]||'', time=p[2]||'', unread=p[3]||'';
        var has=!!opens[room];
        return <div key={i} onClick={function(){setSel(room);}} style={{display:'flex',gap:10,alignItems:'center',padding:'9px 14px',cursor:'pointer',background:has?'#fffbea':'transparent'}}>
          <Avatar name={room} size={40}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:13.5,fontWeight:600,color:'#111'}}>{room}{has?<span style={{marginLeft:5,fontSize:10,color:'#b45309'}}>●</span>:null}</div>
            <div style={{fontSize:12,color:'#6b7280',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{last}</div>
          </div>
          <div style={{textAlign:'right',flexShrink:0}}>
            <div style={{fontSize:10.5,color:'#9ca3af'}}>{time}</div>
            {unread && unread!=='0' ? <div style={{display:'inline-block',marginTop:3,background:'#ff4b4b',color:'#fff',borderRadius:9,fontSize:10.5,padding:'1px 6px',fontWeight:700}}>{unread}</div> : null}
          </div>
        </div>;
      })}
    </Scroll>
  </Phone>;
}
`;
var BOGGLE_COMMON = `
function Logo(){
  var c=['#7c5cff','#ff6fa3','#ffb547','#36c2a8','#5aa9ff','#ff6fa3'];
  return <span style={{fontWeight:800,fontSize:20,letterSpacing:-.5}}>{'Boggle'.split('').map(function(ch,i){return <span key={i} style={{color:c[i]}}>{ch}</span>;})}</span>;
}
function Results(props){
  return <div>{props.rows.map(function(p,i){
    return <div key={i} style={{padding:'10px 14px',borderTop:i?'1px solid #eef0f3':'none'}}>
      <div style={{fontSize:11,color:'#4b8a5b',marginBottom:2,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p[1]||''}</div>
      <div style={{fontSize:15,color:'#3b3fd8',fontWeight:600,marginBottom:3}}>{p[0]||''}</div>
      <div style={{fontSize:12.5,color:'#4b5563',lineHeight:1.5}}>{rest(p,2)}</div>
    </div>;
  })}</div>;
}
function Bar(props){
  return <div style={{display:'flex',alignItems:'center',gap:8,padding:'10px 12px',background:'#fff',borderBottom:'1px solid #eef0f3',flexShrink:0}}>
    <Logo/>
    <div style={{flex:1,border:'1px solid #dfe1e5',borderRadius:20,padding:'6px 12px',fontSize:13,color:'#111',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>\uD83D\uDD0D {props.q}</div>
  </div>;
}
`;
var BOGGLE = `
function App(){
  var q=D.meta.q||'', rows=D.secs[0].rows;
  return <Phone>
    <Bar q={q}/>
    <Scroll style={{background:'#fff'}}>
      <div style={{fontSize:11,color:'#9ca3af',padding:'6px 14px 0'}}>검색결과 약 {(rows.length*1234567).toLocaleString()}개</div>
      <Results rows={rows}/>
    </Scroll>
  </Phone>;
}
`;
var BOGGLE_LOG = `
function App(){
  var owner=D.meta.owner||'???';
  var hist=D.secs[0].rows;
  var opens={}; D.secs.forEach(function(s){ if(s.name==='open') opens[s.arg]=s.rows; });
  var st=React.useState(null), sel=st[0], setSel=st[1];
  var top = <div style={{background:'#1f1f1f',color:'#fff',fontSize:11,padding:'6px 12px',display:'flex',justifyContent:'space-between'}}>
    <span>\uD83D\uDD13 {owner}의 휴대폰</span><span style={{color:'#fca5a5'}}>● 몰래 보는 중</span></div>;
  if(sel!==null){
    var rows=opens[sel]||[];
    return <Phone>{top}
      <div style={{padding:'8px 12px 0',background:'#fff'}}><span onClick={function(){setSel(null);}} style={{fontSize:12,cursor:'pointer',color:'#3b3fd8'}}>‹ 검색 기록</span></div>
      <Bar q={sel}/>
      <Scroll style={{background:'#fff'}}>
        {rows.length? <Results rows={rows}/> : <div style={{textAlign:'center',color:'#9ca3af',fontSize:12,padding:'24px 0'}}>기록만 남아 있어요</div>}
      </Scroll>
    </Phone>;
  }
  return <Phone>{top}
    <div style={{padding:'12px 14px 6px',display:'flex',alignItems:'center',gap:8,background:'#fff'}}><Logo/><b style={{fontSize:14,color:'#111'}}>검색 기록</b></div>
    <Scroll style={{background:'#fff'}}>
    {hist.map(function(p,i){
      var time=p[0]||'', q=rest(p,1), has=!!opens[q];
      return <div key={i} onClick={function(){setSel(q);}} style={{display:'flex',gap:10,alignItems:'center',padding:'9px 14px',borderTop:'1px solid #f1f2f4',cursor:'pointer',background:has?'#f5f3ff':'transparent'}}>
        <span style={{fontSize:13,color:'#9ca3af'}}>\uD83D\uDD58</span>
        <span style={{flex:1,fontSize:13.5,color:'#111'}}>{q}</span>
        <span style={{fontSize:10.5,color:'#9ca3af',whiteSpace:'nowrap'}}>{time}</span>
      </div>;
    })}
    </Scroll>
  </Phone>;
}
`;
var TEMPLATES = {
  kakao: COMMON + KAKAO,
  kakaopeek: COMMON + KAKAO_PEEK,
  boggle: COMMON + BOGGLE_COMMON + BOGGLE,
  bogglelog: COMMON + BOGGLE_COMMON + BOGGLE_LOG
};
function buildTemplate(lang, raw) {
  const t = TEMPLATES[lang];
  return t ? "var RAW=" + JSON.stringify(raw) + `;
` + t : null;
}

// src/frontend.js
function setup(ctx) {
  const doc = ctx?.window && ctx.window.document || document;
  const view = doc.defaultView || window;
  let seq = 0;
  const frames = new Map;
  const srcs = new Map;
  function buildSrcdoc(code) {
    const safe = JSON.stringify(code).replace(/</g, "\\u003c");
    return [
      '<!doctype html><html><head><meta charset="utf-8">',
      "<style>html,body{margin:0;background:transparent;color-scheme:dark;color:#e8e6f0;",
      "font:14px/1.5 system-ui,-apple-system,sans-serif}#s{padding:6px 8px;",
      "font:11px/1.4 ui-monospace,monospace;color:#9aa;white-space:pre-wrap}</style></head><body>",
      '<div id="root"></div><div id="s">⏳ iframe 부팅…</div>',
      "<script>",
      'var S=document.getElementById("s");',
      'S.textContent="✅ iframe JS 실행됨 — React/Babel 로딩…";',
      "window.__JSX__=" + safe + ";",
      'window.lumi=(function(){var q=0,p={},L=[];addEventListener("message",function(e){var d=e.data;if(!d)return;if(d.__jsxRes===1&&p[d.id]){(d.ok?p[d.id].r:p[d.id].j)(d.ok?d.data:new Error(d.error));delete p[d.id];return}if(d.__jsxEvent){L.forEach(function(f){try{f(d.__jsxEvent,d.payload)}catch(_){}})}});function c(m,a){return new Promise(function(r,j){var i=++q;p[i]={r:r,j:j};parent.postMessage({__jsxReq:1,id:i,method:m,args:a||[]},"*");setTimeout(function(){if(p[i]){p[i].j(new Error("bridge timeout"));delete p[i]}},8000)})}return{messages:function(n){return c("messages",[n])},lastMessage:function(){return c("lastMessage")},chat:function(){return c("chat")},character:function(){return c("character")},get:function(k){return c("get",[k])},set:function(k,v){return c("set",[k,v])},vars:function(){return c("vars")},getGlobal:function(k){return c("getGlobal",[k])},setGlobal:function(k,v){return c("setGlobal",[k,v])},onChange:function(cb){L.push(cb);return function(){var i=L.indexOf(cb);if(i>=0)L.splice(i,1)}}}})();',
      'function ping(){var r=document.getElementById("root");var h=r?Math.ceil(r.getBoundingClientRect().height):0;var s=document.getElementById("s");if(s)h+=Math.ceil(s.getBoundingClientRect().height);try{parent.postMessage({__jsxRunner:1,h:(h||40)+2},"*")}catch(e){}}',
      'function load(u){return new Promise(function(r,j){var e=document.createElement("script");e.src=u;e.onload=r;e.onerror=function(){j(new Error("load fail "+u))};document.head.appendChild(e)})}',
      "(async function(){",
      "try{",
      'await load("https://cdn.jsdelivr.net/npm/react@18/umd/react.production.min.js");',
      'await load("https://cdn.jsdelivr.net/npm/react-dom@18/umd/react-dom.production.min.js");',
      'await load("https://cdn.jsdelivr.net/npm/@babel/standalone/babel.min.js");',
      '}catch(e){S.textContent="⚠️ CDN 로드 실패(인라인 필요): "+(e&&e.message||e);ping();return;}',
      "try{",
      'S.textContent="✅ CDN 로드됨 — JSX 렌더…";',
      'var out=Babel.transform(window.__JSX__,{presets:[["react",{runtime:"classic"}]]}).code;',
      'var run=new Function("React","ReactDOM","root","lumi",out+"\\n;if(typeof App!==\\"undefined\\"){ReactDOM.createRoot(root).render(React.createElement(App));var b=document.getElementById(\\"s\\");if(b)b.remove();}else{document.getElementById(\\"s\\").textContent=\\"\\u26a0\\ufe0f App \\ucef4\\ud3ec\\ub10c\\ud2b8\\uac00 \\uc5c6\\uc5b4\\uc694 (function App(){...} \\ud544\\uc694)\\";}");',
      "run(React,ReactDOM,root,window.lumi);",
      "try{new ResizeObserver(ping).observe(root)}catch(e){}",
      '}catch(e){S.textContent="⚠️ 렌더 오류: "+(e&&e.message||e);}',
      "ping();setTimeout(ping,300);setTimeout(ping,1200);",
      "})();",
      "</script></body></html>"
    ].join("");
  }
  function detectLang(codeEl) {
    let el = codeEl;
    const roots = [];
    for (let i = 0;el && i < 5; i++) {
      roots.push(el);
      el = el.parentElement;
    }
    for (const r of roots) {
      const cls = r.className && r.className.toString ? r.className.toString() : "";
      const m = cls.match(/language-([a-z0-9]+)/i);
      if (m)
        return m[1].toLowerCase();
      const b = cls.match(/\b(jsx|tsx|react)\b/i);
      if (b)
        return b[1].toLowerCase();
      if (r.getAttribute) {
        const d = r.getAttribute("data-language") || r.getAttribute("data-lang") || r.getAttribute("data-code-language");
        if (d)
          return d.toLowerCase();
      }
    }
    const wrap = roots[Math.min(3, roots.length - 1)];
    if (wrap && wrap.querySelectorAll) {
      for (const node of wrap.querySelectorAll("*")) {
        if (node.children.length)
          continue;
        const t = (node.textContent || "").trim().toLowerCase();
        if (t === "jsx" || t === "tsx" || t === "react" || TEMPLATES[t])
          return t;
      }
    }
    return "";
  }
  function isJsxBlock(codeEl) {
    const l = detectLang(codeEl);
    return l === "jsx" || l === "tsx" || l === "react" || !!TEMPLATES[l];
  }
  function sourceFor(codeEl) {
    const raw = codeEl.textContent || "";
    return buildTemplate(detectLang(codeEl), raw) || raw;
  }
  function mount(codeEl) {
    const pre = codeEl.closest("pre") || codeEl.parentElement;
    if (!pre || pre.dataset.jsxRunner)
      return;
    pre.dataset.jsxRunner = "1";
    const id = "jsx" + ++seq;
    const iframe = doc.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.setAttribute("scrolling", "no");
    iframe.style.cssText = "width:100%;border:0;background:transparent;min-height:40px;display:block;margin:6px 0";
    iframe.setAttribute("allowtransparency", "true");
    iframe.dataset.jsxId = id;
    const src = sourceFor(codeEl);
    iframe.srcdoc = buildSrcdoc(src);
    frames.set(id, iframe);
    pre.dataset.jsxId = id;
    srcs.set(id, src);
    pre.style.display = "none";
    pre.insertAdjacentElement("afterend", iframe);
  }
  function scan(root) {
    const scope = root && root.querySelectorAll ? root : doc;
    scope.querySelectorAll("pre code").forEach((el) => {
      if (!isJsxBlock(el))
        return;
      const pre = el.closest("pre") || el.parentElement;
      if (pre && pre.dataset.jsxRunner)
        refresh(pre, el);
      else
        mount(el);
    });
  }
  function refresh(pre, codeEl) {
    const id = pre.dataset.jsxId;
    const iframe = id && frames.get(id);
    if (!iframe)
      return;
    const src = sourceFor(codeEl);
    if (srcs.get(id) === src)
      return;
    srcs.set(id, src);
    iframe.srcdoc = buildSrcdoc(src);
  }
  const clone = (v) => {
    try {
      return JSON.parse(JSON.stringify(v == null ? null : v));
    } catch {
      return null;
    }
  };
  const activeChat = async () => {
    try {
      return ctx.getActiveChat ? await ctx.getActiveChat() : null;
    } catch {
      return null;
    }
  };
  const varKey = (chat) => "jsxrun:vars:" + (chat && (chat.id || chat.chatId || chat.key) || "global");
  const readVars = (chat) => {
    try {
      return JSON.parse(view.localStorage.getItem(varKey(chat)) || "{}");
    } catch {
      return {};
    }
  };
  const getRecent = async (n) => clone(ctx.messages && ctx.messages.getRecent ? await ctx.messages.getRecent(n) : []);
  const GKEY = "jsxrun:global";
  const readGlobal = () => {
    try {
      return JSON.parse(view.localStorage.getItem(GKEY) || "{}");
    } catch {
      return {};
    }
  };
  async function handleReq(e, d) {
    let ok = true, data = null, error = "";
    const a = d.args || [];
    try {
      if (d.method === "messages") {
        data = await getRecent(a[0] || 30);
      } else if (d.method === "lastMessage") {
        const r = await getRecent(1);
        data = clone(r && r[r.length - 1] || null);
      } else if (d.method === "chat" || d.method === "character") {
        data = clone(await activeChat());
      } else if (d.method === "get" || d.method === "set" || d.method === "vars") {
        const chat = await activeChat();
        const store = readVars(chat);
        if (d.method === "get")
          data = clone(store[a[0]]);
        else if (d.method === "vars")
          data = clone(store);
        else {
          store[a[0]] = a[1];
          try {
            view.localStorage.setItem(varKey(chat), JSON.stringify(store));
          } catch {}
          data = true;
        }
      } else if (d.method === "getGlobal" || d.method === "setGlobal") {
        const store = readGlobal();
        if (d.method === "getGlobal")
          data = clone(store[a[0]]);
        else {
          store[a[0]] = a[1];
          try {
            view.localStorage.setItem(GKEY, JSON.stringify(store));
          } catch {}
          data = true;
        }
      } else {
        ok = false;
        error = "unknown method: " + d.method;
      }
    } catch (err) {
      ok = false;
      error = String(err && err.message || err);
    }
    try {
      e.source.postMessage({ __jsxRes: 1, id: d.id, ok, data, error }, "*");
    } catch {}
  }
  let bTimer = null;
  const broadcast = (name) => {
    frames.forEach((f) => {
      try {
        f.contentWindow && f.contentWindow.postMessage({ __jsxEvent: name || "change" }, "*");
      } catch {}
    });
  };
  let stateOff = null;
  try {
    if (ctx.state && ctx.state.subscribe)
      stateOff = ctx.state.subscribe(() => {
        if (!bTimer)
          bTimer = view.setTimeout(() => {
            bTimer = null;
            broadcast("change");
          }, 150);
      });
  } catch {}
  const onMsg = (e) => {
    const d = e.data;
    if (!d)
      return;
    if (d.__jsxReq === 1) {
      handleReq(e, d);
      return;
    }
    if (d.__jsxRunner !== 1)
      return;
    for (const iframe of frames.values()) {
      if (iframe.contentWindow === e.source && d.h) {
        iframe.style.height = Math.min(d.h, 4000) + "px";
        break;
      }
    }
  };
  view.addEventListener("message", onMsg);
  let timer = null;
  const obs = new view.MutationObserver(() => {
    if (!timer)
      timer = view.setTimeout(() => {
        timer = null;
        scan();
      }, 120);
  });
  obs.observe(doc.body, { childList: true, subtree: true, characterData: true });
  scan();
  return () => {
    view.removeEventListener("message", onMsg);
    obs.disconnect();
    if (timer)
      view.clearTimeout(timer);
    if (bTimer)
      view.clearTimeout(bTimer);
    if (stateOff) {
      try {
        stateOff();
      } catch {}
    }
    frames.forEach((f) => f.remove());
    frames.clear();
    srcs.clear();
    doc.querySelectorAll("pre[data-jsx-runner]").forEach((pre) => {
      pre.style.display = "";
      delete pre.dataset.jsxRunner;
      delete pre.dataset.jsxId;
    });
  };
}
export {
  setup
};
