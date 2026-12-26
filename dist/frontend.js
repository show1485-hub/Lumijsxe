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
// AVATARS (optional, injected by the runner): [{ name, src }] — persona / character images.
if (typeof AVATARS === 'undefined') var AVATARS = [];
function normName(n){ return String(n||'').replace(/s*[(（][^)）]*[)）]s*/g,'').trim().toLowerCase(); }
function avatarSrc(name){
  var n=normName(name); if(!n) return '';
  for(var i=0;i<AVATARS.length;i++){
    var a=AVATARS[i], k=normName(a.name);
    if(!k||!a.src) continue;
    if(n===k || (n.length>=2 && (k.indexOf(n)===0 || n.indexOf(k)===0))) return a.src;
  }
  return '';
}
function Avatar(props){
  var n=String(props.name||'?'), sz=props.size||34, src=avatarSrc(n);
  if(src) return <img src={src} alt="" style={{width:sz,height:sz,borderRadius:'40%',objectFit:'cover',flexShrink:0,display:'block',background:'#ddd'}}/>;
  return <div style={{width:sz,height:sz,borderRadius:'40%',background:hue(n),flexShrink:0,
    display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:sz*0.42,color:'#3a3a3a'}}>{n.charAt(0)}</div>;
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
// Messenger-style bubbles: squircle avatar + name on the first message of a group, tail on the
// first bubble, time only on the last bubble of a same-sender/same-minute run.
function Bubbles(props){
  var me=props.me, rows=props.rows, out=[], myImg=!!avatarSrc(me);
  rows.forEach(function(p,i){
    var name=p[0]||'', time=p[1]||'', text=rest(p,2);
    var prev=rows[i-1], next=rows[i+1];
    var mine = !!me && name===me;
    var first = !prev || prev[0]!==name;
    var showTime = !next || next[0]!==name || (next[1]||'')!==time;
    var tail = first ? <div style={{position:'absolute',top:0,width:0,height:0,
      borderTop:'9px solid '+(mine?'#fee500':'#ffffff'),
      left: mine?'auto':-5, right: mine?-5:'auto',
      borderLeft: mine?'0 solid transparent':'9px solid transparent',
      borderRight: mine?'9px solid transparent':'0 solid transparent'}}/> : null;
    var bubble = <div style={{position:'relative',maxWidth:'100%',padding:'7px 10px',borderRadius:12,
      background: mine?'#fee500':'#ffffff', color:'#111', fontSize:13.5, lineHeight:1.42,
      whiteSpace:'pre-wrap', wordBreak:'break-word'}}>{tail}{text}</div>;
    var t = showTime ? <div style={{fontSize:9.5,color:'#55606b',alignSelf:'flex-end',margin:'0 5px',whiteSpace:'nowrap',flexShrink:0}}>{time}</div> : null;
    out.push(mine
      ? (myImg
        ? <div key={i} style={{display:'flex',gap:8,justifyContent:'flex-end',marginTop:first?12:4,paddingLeft:56}}>
            <div style={{display:'flex',alignItems:'flex-end',minWidth:0}}>{t}{bubble}</div>
            <div style={{width:38,flexShrink:0}}>{first?<Avatar name={name} size={38}/>:null}</div>
          </div>
        : <div key={i} style={{display:'flex',justifyContent:'flex-end',alignItems:'flex-end',marginTop:first?12:4,paddingLeft:56}}>{t}{bubble}</div>)
      : <div key={i} style={{display:'flex',gap:8,marginTop:first?12:4,paddingRight:56}}>
          <div style={{width:38,flexShrink:0}}>{first?<Avatar name={name} size={38}/>:null}</div>
          <div style={{minWidth:0,flex:1}}>
            {first?<div style={{fontSize:11.5,color:'#3e4852',margin:'0 0 4px 2px'}}>{name}</div>:null}
            <div style={{display:'flex',alignItems:'flex-end'}}>{bubble}{t}</div>
          </div>
        </div>);
  });
  return <div>{out}</div>;
}
function Icon(props){ return <span style={{display:'inline-flex',width:22,justifyContent:'center',fontSize:props.size||16,opacity:props.dim?.55:.85}}>{props.c}</span>; }
// Chat room screen shared by !카톡 and the peek view.
function Room(props){
  return <Phone>
    {props.top}
    <div style={{background:'#bacee0',padding:'10px 12px 8px',display:'flex',alignItems:'center',gap:8,color:'#1c2630',flexShrink:0}}>
      <span onClick={props.onBack} style={{fontSize:22,lineHeight:1,cursor:props.onBack?'pointer':'default',padding:'0 4px'}}>‹</span>
      <b style={{fontSize:15,flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{props.title}</b>
      <Icon c="⌕" size={18}/><Icon c="≡" size={18}/>
    </div>
    <Scroll bottom style={{background:'#bacee0',padding:'0 12px 14px'}}>
      {props.date?<div style={{textAlign:'center',margin:'10px 0 2px'}}><span style={{background:'#0000001f',color:'#fff',fontSize:10.5,padding:'3px 10px',borderRadius:10}}>{props.date}</span></div>:null}
      {props.children}
    </Scroll>
    <div style={{background:'#fff',padding:'7px 8px',display:'flex',gap:6,alignItems:'center',flexShrink:0}}>
      <Icon c="＋" size={18} dim/>
      <div style={{flex:1,background:'#f4f4f4',borderRadius:18,padding:'7px 12px',fontSize:12.5,color:'#a3a3a3'}}>메시지 입력</div>
      <Icon c="☺" size={18} dim/>
      <div style={{background:'#fee500',borderRadius:'50%',width:30,height:30,display:'flex',alignItems:'center',justifyContent:'center',fontSize:14,color:'#3c1e1e'}}>➤</div>
    </div>
  </Phone>;
}
`;
var MESSENGER = `
function Messenger(props){
  var m=D.meta, owner=props.owner, spy=props.spy;
  var list=(D.secs.filter(function(s){return s.name==='rooms';})[0]||{rows:[]}).rows;
  var opens={}; D.secs.forEach(function(s){ if(s.name==='open') opens[s.arg]=s.rows; });
  var st=React.useState(null), sel=st[0], setSel=st[1];
  var top = spy ? <div style={{background:'#1f1f1f',color:'#fff',fontSize:11,padding:'6px 12px',display:'flex',justifyContent:'space-between',flexShrink:0}}>
    <span>\uD83D\uDD13 {owner}의 휴대폰</span><span style={{color:'#fca5a5'}}>● 몰래 보는 중</span></div> : null;
  if(sel!==null){
    var rows=opens[sel]||[];
    return <Room top={top} title={sel} onBack={function(){setSel(null);}}>
      {rows.length? <Bubbles rows={rows} me={owner}/> :
        <div style={{textAlign:'center',color:'#55606b',fontSize:12,padding:'40px 0'}}>{spy?'대화 내용이 지워져 있어요…':'이전 대화가 없어요'}</div>}
    </Room>;
  }
  var tabs=[['\uD83D\uDC64',0],['\uD83D\uDCAC',1],['◎',0],['\uD83D\uDECD',0],['⋯',0]];
  return <Phone>{top}
    <div style={{background:'#fff',padding:'14px 16px 8px',display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
      <b style={{fontSize:19,color:'#111'}}>채팅 <span style={{fontSize:12,opacity:.5}}>▾</span></b>
      <span style={{color:'#222'}}><Icon c="⌕" size={19}/><Icon c="⊕" size={17}/><Icon c="⚙" size={16}/></span>
    </div>
    <Scroll style={{background:'#fff'}}>
      {list.map(function(p,i){
        var room=p[0]||'', last=p[1]||'', time=p[2]||'', unread=p[3]||'';
        var hot = !spy && m.room && normName(room)===normName(m.room);
        return <div key={i} onClick={function(){setSel(room);}} style={{display:'flex',gap:12,alignItems:'center',padding:'8px 16px',cursor:'pointer',background:hot?'#fffbe6':'transparent'}}>
          <Avatar name={room} size={46}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:14,fontWeight:700,color:'#111',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{room}</div>
            <div style={{fontSize:12.5,color:'#7b7b7b',marginTop:2,overflow:'hidden',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',lineHeight:1.35}}>{last}</div>
          </div>
          <div style={{textAlign:'right',flexShrink:0,alignSelf:'flex-start',paddingTop:3}}>
            <div style={{fontSize:10.5,color:'#a0a0a0'}}>{time}</div>
            {unread && unread!=='0' ? <div style={{display:'inline-block',marginTop:5,background:'#ff5b3a',color:'#fff',borderRadius:10,fontSize:10.5,padding:'1px 6px',fontWeight:700,minWidth:8,textAlign:'center'}}>{unread}</div> : null}
          </div>
        </div>;
      })}
    </Scroll>
    <div style={{background:'#fafafa',borderTop:'1px solid #ececec',display:'flex',justifyContent:'space-around',padding:'8px 0 10px',flexShrink:0}}>
      {tabs.map(function(t,i){return <span key={i} style={{fontSize:18,opacity:t[1]?1:.35,filter:t[1]?'none':'grayscale(1)'}}>{t[0]}</span>;})}
    </div>
  </Phone>;
}
`;
var KAKAO = MESSENGER + `
function App(){
  var m=D.meta;
  var hasList=D.secs.some(function(s){return s.name==='rooms';});
  // Old format (#room + lines only) opens the room directly.
  if(!hasList) return <Room title={m.room||'채팅'} date={m.date}><Bubbles rows={D.secs[0].rows} me={m.me}/></Room>;
  return <Messenger owner={m.me||''} spy={false}/>;
}
`;
var KAKAO_PEEK = MESSENGER + `
function App(){ return <Messenger owner={D.meta.owner||'???'} spy={true}/>; }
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
var BUILTIN_BODIES = {
  kakao: KAKAO,
  kakaopeek: KAKAO_PEEK,
  boggle: BOGGLE_COMMON + BOGGLE,
  bogglelog: BOGGLE_COMMON + BOGGLE_LOG
};
var TEMPLATES = Object.fromEntries(Object.entries(BUILTIN_BODIES).map(([k, v]) => [k, COMMON + v]));
function buildTemplate(lang, raw, custom) {
  const body = custom && custom[lang] || BUILTIN_BODIES[lang];
  return body ? "var RAW=" + JSON.stringify(raw) + `;
` + COMMON + body : null;
}

// src/frontend.js
function setup(ctx) {
  const doc = ctx?.window && ctx.window.document || document;
  const view = doc.defaultView || window;
  let seq = 0;
  const frames = new Map;
  const srcs = new Map;
  let custom = {};
  let avatars = [];
  let scenes = new Map;
  const avatarCache = new Map;
  const known = (t) => !!(TEMPLATES[t] || custom[t]);
  function hostScheme() {
    try {
      const v = view.getComputedStyle(doc.documentElement).colorScheme || "";
      return /dark/.test(v) && !/light/.test(v) ? "dark" : /light/.test(v) ? "light" : "normal";
    } catch {
      return "normal";
    }
  }
  function buildSrcdoc(code) {
    const safe = JSON.stringify(code).replace(/</g, "\\u003c");
    return [
      '<!doctype html><html><head><meta charset="utf-8">',
      "<style>html,body{margin:0;background:transparent;color-scheme:" + hostScheme() + ";color:#e8e6f0;",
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
        if (t === "jsx" || t === "tsx" || t === "react" || known(t))
          return t;
      }
    }
    return "";
  }
  function isJsxBlock(codeEl) {
    const l = detectLang(codeEl);
    return l === "jsx" || l === "tsx" || l === "react" || known(l);
  }
  function sourceFor(codeEl) {
    const raw = codeEl.textContent || "";
    const t = buildTemplate(detectLang(codeEl), raw, custom);
    return t ? "var AVATARS=" + JSON.stringify(avatars).replace(/</g, "\\u003c") + `;
` + t : raw;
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
    iframe.style.setProperty("max-height", "none", "important");
    iframe.style.setProperty("border", "0", "important");
    iframe.style.setProperty("border-radius", "0", "important");
    iframe.style.colorScheme = hostScheme();
    iframe.setAttribute("allowtransparency", "true");
    iframe.dataset.jsxId = id;
    const src = sourceFor(codeEl);
    iframe.srcdoc = buildSrcdoc(src);
    frames.set(id, iframe);
    pre.dataset.jsxId = id;
    srcs.set(id, src);
    const box = blockWrapper(pre);
    box.style.display = "none";
    box.dataset.jsxHidden = "1";
    box.insertAdjacentElement("afterend", iframe);
    iframe.addEventListener("load", () => view.setTimeout(() => unclamp(iframe), 400));
  }
  function blockWrapper(pre) {
    let box = pre;
    const preLen = (pre.textContent || "").length;
    for (let i = 0;i < 6; i++) {
      const p = box.parentElement;
      if (!p || p === doc.body)
        break;
      if (/message|mes_text|prose|markdown|content/i.test(String(p.className || "")) && i > 0)
        break;
      const extra = (p.textContent || "").length - preLen;
      if (extra > 40)
        break;
      if (p.querySelectorAll("pre").length > 1 || p.querySelector("iframe[data-jsx-id]"))
        break;
      box = p;
    }
    return box;
  }
  function unclamp(iframe) {
    let el = iframe.parentElement;
    for (let i = 0;el && i < 6 && el !== doc.body; i++, el = el.parentElement) {
      let cs;
      try {
        cs = view.getComputedStyle(el);
      } catch {
        break;
      }
      if (cs.maxHeight && cs.maxHeight !== "none")
        el.style.maxHeight = "none";
      if (/(hidden|auto|scroll|clip)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2)
        el.style.overflowY = "visible";
      if (cs.height && cs.height.endsWith("px") && el.style.height === "" && el.scrollHeight > el.clientHeight + 2)
        el.style.height = "auto";
    }
  }
  const SCENE_RE = /\[\[\s*이미지\s*[:：]\s*([^\]\n]+?)\s*\]\]/g;
  function swapScenes() {
    if (!doc.body)
      return;
    const walker = doc.createTreeWalker(doc.body, view.NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => n.nodeValue && n.nodeValue.indexOf("[[") >= 0 && /이미지/.test(n.nodeValue) && !(n.parentElement && n.parentElement.closest('textarea,input,[contenteditable="true"],pre,code,script,style')) ? view.NodeFilter.FILTER_ACCEPT : view.NodeFilter.FILTER_REJECT
    });
    const hits = [];
    while (walker.nextNode())
      hits.push(walker.currentNode);
    for (const node of hits) {
      const text = node.nodeValue;
      SCENE_RE.lastIndex = 0;
      if (!SCENE_RE.test(text))
        continue;
      SCENE_RE.lastIndex = 0;
      const frag = doc.createDocumentFragment();
      let last = 0, m;
      while (m = SCENE_RE.exec(text)) {
        if (m.index > last)
          frag.appendChild(doc.createTextNode(text.slice(last, m.index)));
        const name = m[1].replace(/\s+/g, " ").trim();
        const id = scenes.get(name);
        if (id) {
          const wrap = doc.createElement("span");
          wrap.className = "jsx-scene";
          wrap.style.cssText = "display:block;margin:10px 0;text-align:center";
          const img = doc.createElement("img");
          img.src = "/api/v1/images/" + encodeURIComponent(id) + "?size=lg";
          img.alt = name;
          img.title = name;
          img.loading = "lazy";
          img.style.cssText = "max-width:100%;max-height:460px;border-radius:12px;cursor:zoom-in;display:inline-block";
          img.addEventListener("click", () => {
            try {
              view.open("/api/v1/images/" + encodeURIComponent(id), "_blank");
            } catch {}
          });
          wrap.appendChild(img);
          frag.appendChild(wrap);
        } else if (!scenes.size) {
          frag.appendChild(doc.createTextNode(m[0]));
        }
        last = m.index + m[0].length;
      }
      if (last < text.length)
        frag.appendChild(doc.createTextNode(text.slice(last)));
      if (node.parentNode)
        node.parentNode.replaceChild(frag, node);
    }
  }
  function scan(root) {
    try {
      swapScenes();
    } catch {}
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
        unclamp(iframe);
        break;
      }
    }
  };
  view.addEventListener("message", onMsg);
  let reqSeq = 0;
  const compUnsubs = [];
  const loadComps = async () => {
    const chat = await activeChat();
    try {
      ctx.sendToBackend && ctx.sendToBackend({ type: "comp:load", requestId: ++reqSeq, chatId: chat && (chat.id || chat.chatId) || null, characterId: chat && (chat.character_id || chat.characterId) || null });
    } catch {}
  };
  try {
    if (ctx.onBackendMessage)
      compUnsubs.push(ctx.onBackendMessage((p) => {
        if (!p || p.type !== "comp:state")
          return;
        scenes = new Map((p.scenes || []).map((x) => [String(x.name).replace(/\s+/g, " ").trim(), x.imageId]));
        try {
          console.info("[JSX 러너] 캐릭터:", p.character && p.character.name, "· 컴포넌트", (p.components || []).length, "· 프로필", (p.avatars || []).map((a) => a.name), p.error || p.note || "");
        } catch {}
        if (p.error)
          return;
        const m = {};
        for (const c of p.components || [])
          if (c.enabled !== false && c.tag && c.code)
            m[c.tag] = c.code;
        custom = m;
        scan();
        loadAvatars(p.avatars || []);
      }));
    if (ctx.events && ctx.events.on) {
      compUnsubs.push(ctx.events.on("CHAT_SWITCHED", () => loadComps()));
      compUnsubs.push(ctx.events.on("CHAT_CHANGED", () => loadComps()));
    }
  } catch {}
  function dataUrlBlob(d) {
    const i = d.indexOf(","), mime = d.slice(5, i).split(";")[0] || "image/png";
    const bin = view.atob(d.slice(i + 1)), u8 = new Uint8Array(bin.length);
    for (let k = 0;k < bin.length; k++)
      u8[k] = bin.charCodeAt(k);
    return new view.Blob([u8], { type: mime });
  }
  async function shrink(blob) {
    const bmp = await view.createImageBitmap(blob);
    const S = 96, c = doc.createElement("canvas");
    c.width = S;
    c.height = S;
    const g = c.getContext("2d");
    const r = Math.max(S / bmp.width, S / bmp.height), w = bmp.width * r, h = bmp.height * r;
    g.drawImage(bmp, (S - w) / 2, (S - h) / 3, w, h);
    return c.toDataURL("image/jpeg", 0.85);
  }
  const avatarWaits = new Map;
  try {
    if (ctx.onBackendMessage)
      compUnsubs.push(ctx.onBackendMessage((p) => {
        if (!p || p.type !== "comp:avatarData")
          return;
        const r = avatarWaits.get(p.imageId);
        if (r) {
          avatarWaits.delete(p.imageId);
          r(p.data || "");
        }
      }));
  } catch {}
  const viaBackend = (imageId) => new Promise((resolve) => {
    if (!imageId || !ctx.sendToBackend)
      return resolve("");
    avatarWaits.set(imageId, resolve);
    try {
      ctx.sendToBackend({ type: "comp:avatarData", imageId });
    } catch {
      avatarWaits.delete(imageId);
      resolve("");
    }
    view.setTimeout(() => {
      if (avatarWaits.has(imageId)) {
        avatarWaits.delete(imageId);
        resolve("");
      }
    }, 15000);
  });
  async function toDataUrl(a) {
    const key = a.imageId || a.url;
    if (avatarCache.has(key))
      return avatarCache.get(key);
    let out = "";
    if (a.url) {
      try {
        const res = await view.fetch(a.url, { credentials: "include" });
        const type = res.headers.get("content-type") || "";
        if (res.ok && type.startsWith("image/"))
          out = await shrink(await res.blob());
      } catch {
        out = "";
      }
    }
    if (!out && a.imageId) {
      try {
        const data = await viaBackend(a.imageId);
        if (data)
          out = await shrink(dataUrlBlob(data));
      } catch {
        out = "";
      }
    }
    if (!out) {
      try {
        console.warn("[JSX 러너] 프로필 이미지를 못 불러왔어요:", a.name);
      } catch {}
    }
    if (out)
      avatarCache.set(key, out);
    return out;
  }
  async function loadAvatars(list) {
    const next = [];
    for (const a of list) {
      if (!a || !a.url && !a.imageId)
        continue;
      const src = await toDataUrl(a);
      if (src)
        next.push({ name: a.name, src });
    }
    if (JSON.stringify(next) === JSON.stringify(avatars))
      return;
    avatars = next;
    scan();
  }
  loadComps();
  const compTimer = view.setInterval(() => {
    if (!doc.hidden)
      loadComps();
  }, 20000);
  const compCleanup = () => {
    view.clearInterval(compTimer);
    compUnsubs.forEach((u) => {
      try {
        u();
      } catch {}
    });
  };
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
    try {
      compCleanup();
    } catch {}
    frames.forEach((f) => f.remove());
    frames.clear();
    srcs.clear();
    doc.querySelectorAll("pre[data-jsx-runner]").forEach((pre) => {
      delete pre.dataset.jsxRunner;
      delete pre.dataset.jsxId;
    });
    doc.querySelectorAll("[data-jsx-hidden]").forEach((el) => {
      el.style.display = "";
      delete el.dataset.jsxHidden;
    });
  };
}
export {
  setup
};
