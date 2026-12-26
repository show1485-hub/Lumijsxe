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
  return <div style={{width:props.size||34,height:props.size||34,borderRadius:'40%',background:hue(n),flexShrink:0,
    display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:(props.size||34)*0.42,color:'#3a3a3a'}}>{n.charAt(0)}</div>;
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
  var me=props.me, rows=props.rows, out=[];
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
      ? <div key={i} style={{display:'flex',justifyContent:'flex-end',alignItems:'flex-end',marginTop:first?12:4,paddingLeft:56}}>{t}{bubble}</div>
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
var KAKAO = `
function App(){
  var m=D.meta;
  return <Room title={m.room||'채팅'} date={m.date}><Bubbles rows={D.secs[0].rows} me={m.me}/></Room>;
}
`;
var KAKAO_PEEK = `
function App(){
  var m=D.meta, owner=m.owner||'???';
  var list=(D.secs.filter(function(s){return s.name==='rooms';})[0]||{rows:[]}).rows;
  var opens={}; D.secs.forEach(function(s){ if(s.name==='open') opens[s.arg]=s.rows; });
  var st=React.useState(null), sel=st[0], setSel=st[1];
  var top = <div style={{background:'#1f1f1f',color:'#fff',fontSize:11,padding:'6px 12px',display:'flex',justifyContent:'space-between',flexShrink:0}}>
    <span>\uD83D\uDD13 {owner}의 휴대폰</span><span style={{color:'#fca5a5'}}>● 몰래 보는 중</span></div>;
  if(sel!==null){
    var rows=opens[sel]||[];
    return <Room top={top} title={sel} onBack={function(){setSel(null);}}>
      {rows.length? <Bubbles rows={rows} me={owner}/> :
        <div style={{textAlign:'center',color:'#55606b',fontSize:12,padding:'40px 0'}}>대화 내용이 지워져 있어요…</div>}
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
        return <div key={i} onClick={function(){setSel(room);}} style={{display:'flex',gap:12,alignItems:'center',padding:'8px 16px',cursor:'pointer'}}>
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
var BUILTIN_SAMPLES = {
  kakao: `#room 민지
#me 희
희|21:03|야 뭐해
민지|21:04|그냥 누워있음ㅋㅋ
민지|21:04|왜? 심심해?`,
  kakaopeek: `#owner 민지
#rooms
희|그냥 누워있음ㅋㅋ|21:04|0
수아|야 걔한테 말했어?|20:51|5
#open 희
희|21:03|야 뭐해
민지|21:04|그냥 누워있음ㅋㅋ
#open 수아
수아|20:50|야 걔한테 말했어?
민지|20:51|아니ㅠㅠ 아직...`,
  boggle: `#q 고양이 츄르 추천
츄르 고르는 법|blog.cat|성분표부터 확인하세요
인기 츄르 순위|news.pet|이번 달 1위는?`,
  bogglelog: `#owner 민지
02:14|좋아하는 사람한테 고백하는 법
01:58|선물 추천 3만원
#open 좋아하는 사람한테 고백하는 법
고백 성공 팁 10가지|love.blog|진심이 중요해요`
};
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
  const known = (t) => !!(TEMPLATES[t] || custom[t]);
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
    return buildTemplate(detectLang(codeEl), raw, custom) || raw;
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
    const box = blockWrapper(pre);
    box.style.display = "none";
    box.dataset.jsxHidden = "1";
    box.insertAdjacentElement("afterend", iframe);
  }
  function blockWrapper(pre) {
    let box = pre;
    const preLen = (pre.textContent || "").length;
    for (let i = 0;i < 3; i++) {
      const p = box.parentElement;
      if (!p || p.children.length > 3)
        break;
      const extra = (p.textContent || "").length - preLen;
      if (extra > 40 || /message|mes_text|prose/i.test(p.className || ""))
        break;
      box = p;
    }
    return box;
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
  let compState = { character: null, components: [], loading: true, error: "" };
  let editing = null;
  let reqSeq = 0;
  const compUnsubs = [];
  const applyCustom = () => {
    const m = {};
    for (const c of compState.components)
      if (c.enabled !== false && c.tag && c.code)
        m[c.tag] = c.code;
    custom = m;
    scan();
  };
  const toBackend = (type, extra) => {
    try {
      ctx.sendToBackend && ctx.sendToBackend(Object.assign({ type, requestId: ++reqSeq }, extra || {}));
    } catch {}
  };
  const loadComps = async () => {
    const chat = await activeChat();
    toBackend("comp:load", { chatId: chat && (chat.id || chat.chatId) || null, characterId: chat && (chat.character_id || chat.characterId) || null });
  };
  const saveComps = (list) => {
    if (!compState.character)
      return;
    compState.loading = true;
    renderComp();
    toBackend("comp:save", { characterId: compState.character.id, components: list });
  };
  try {
    if (ctx.onBackendMessage)
      compUnsubs.push(ctx.onBackendMessage((p) => {
        if (!p || p.type !== "comp:state")
          return;
        if (p.error) {
          compState.error = p.error;
          compState.loading = false;
          renderComp();
          return;
        }
        compState = { character: p.character || null, components: p.components || [], loading: false, error: "" };
        applyCustom();
        renderComp();
      }));
  } catch {}
  try {
    if (ctx.events && ctx.events.on) {
      compUnsubs.push(ctx.events.on("CHAT_SWITCHED", () => {
        editing = null;
        loadComps();
      }));
      compUnsubs.push(ctx.events.on("CHAT_CHANGED", () => loadComps()));
    }
  } catch {}
  let tab = null, styleOff = null, croot = null, previewFrame = null;
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 17.5h7M17.5 14v7"/></svg>';
  try {
    if (ctx.ui && ctx.ui.registerDrawerTab) {
      tab = ctx.ui.registerDrawerTab({ id: "jsx-components", title: "컴포넌트", shortName: "컴포넌트", description: "봇카드에 넣는 JSX 컴포넌트와 명령어 관리", keywords: ["jsx", "component", "컴포넌트", "상태창", "ui"], headerTitle: "컴포넌트 관리", iconSvg: ICON });
      croot = doc.createElement("div");
      croot.className = "jxc";
      (tab.root || tab.element || tab.container).appendChild(croot);
      if (ctx.dom && ctx.dom.addStyle)
        styleOff = ctx.dom.addStyle(`
        .jxc{color:var(--lumiverse-text);font-size:13px;padding:12px;box-sizing:border-box}
        .jxc *{box-sizing:border-box}.jxc button,.jxc input,.jxc textarea,.jxc select{font:inherit}
        .jxc-card{border:1px solid var(--lumiverse-border);border-radius:12px;padding:11px;margin:8px 0;background:var(--lumiverse-fill-subtle)}
        .jxc-muted{font-size:11px;color:var(--lumiverse-text-muted);line-height:1.5}
        .jxc-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
        .jxc-btn{border:1px solid var(--lumiverse-border);border-radius:8px;padding:7px 10px;background:var(--lumiverse-bg,transparent);color:var(--lumiverse-text);cursor:pointer}
        .jxc-btn.primary{background:var(--lumiverse-primary);color:#fff;border-color:transparent}
        .jxc-btn.danger{color:var(--lumiverse-danger,#e66)}
        .jxc-label{display:block;margin:10px 0 4px;font-size:11px;color:var(--lumiverse-text-muted)}
        .jxc-in{width:100%;border:1px solid var(--lumiverse-border);border-radius:8px;padding:8px;background:var(--lumiverse-bg,transparent);color:var(--lumiverse-text)}
        .jxc-code{font:12px/1.45 ui-monospace,monospace;min-height:180px;white-space:pre;tab-size:2}
        .jxc-tag{display:inline-block;font:11px ui-monospace,monospace;padding:1px 6px;border-radius:6px;background:var(--lumiverse-fill)}
      `);
    }
  } catch {
    tab = null;
  }
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const BUILTIN_NAMES = { kakao: "카톡 대화방", kakaopeek: "훔쳐보기 카톡", boggle: "Boggle 검색", bogglelog: "슬쩍검색 기록" };
  const BUILTIN_CMDS = { kakao: "!카톡", kakaopeek: "!훔쳐보기 카톡", boggle: "!검색", bogglelog: "!슬쩍검색" };
  function renderComp() {
    if (!croot)
      return;
    previewFrame = null;
    const st = compState;
    if (st.loading && !st.character) {
      croot.innerHTML = '<p class="jxc-muted">불러오는 중…</p>';
      return;
    }
    if (!st.character) {
      croot.innerHTML = '<p class="jxc-muted">캐릭터 대화방을 열면 그 봇카드의 컴포넌트를 관리할 수 있어요.</p><p class="jxc-row"><button class="jxc-btn" data-a="reload">새로고침</button></p>';
      return;
    }
    const err = st.error ? `<p role="alert" style="color:var(--lumiverse-danger,#e66)">${esc(st.error)}</p>` : "";
    if (editing !== null) {
      renderEditor(err);
      return;
    }
    const items = st.components.map((c, i) => `
      <div class="jxc-card">
        <div class="jxc-row" style="justify-content:space-between">
          <b>${esc(c.name || c.tag)}</b>
          <label class="jxc-muted"><input type="checkbox" data-a="toggle" data-i="${i}" ${c.enabled !== false ? "checked" : ""}> 사용</label>
        </div>
        <div class="jxc-muted" style="margin:4px 0 8px">블록 <span class="jxc-tag">\`\`\`${esc(c.tag)}</span>${c.command ? ` · 명령어 <span class="jxc-tag">${esc(c.command)}</span>` : ""}${BUILTIN_BODIES[c.tag] ? " · 기본 템플릿 대체" : ""}</div>
        <div class="jxc-row"><button class="jxc-btn" data-a="edit" data-i="${i}">편집</button><button class="jxc-btn danger" data-a="del" data-i="${i}">삭제</button></div>
      </div>`).join("");
    const builtins = Object.keys(BUILTIN_BODIES).map((k) => `<option value="${k}">${esc(BUILTIN_NAMES[k])} (${k})</option>`).join("");
    croot.innerHTML = `
      <div class="jxc-muted">봇카드: <b style="color:var(--lumiverse-text)">${esc(st.character.name)}</b> — 여기서 저장한 컴포넌트는 이 캐릭터 카드 안에 들어가요.</div>
      ${err}${st.loading ? '<p class="jxc-muted">저장 중…</p>' : ""}
      ${items || '<p class="jxc-muted">아직 컴포넌트가 없어요.</p>'}
      <div class="jxc-card">
        <div class="jxc-row"><button class="jxc-btn primary" data-a="new">＋ 새 컴포넌트</button></div>
        <label class="jxc-label">기본 템플릿을 복사해서 시작</label>
        <div class="jxc-row"><select class="jxc-in" id="jxc-base" style="flex:1">${builtins}</select><button class="jxc-btn" data-a="copy">복사</button></div>
        <p class="jxc-muted">기본 명령어(!카톡, !훔쳐보기 카톡, !검색, !슬쩍검색)는 항상 켜져 있어요. 같은 블록 이름으로 복사해 고치면 이 캐릭터에서만 디자인이 바뀌어요.</p>
      </div>
      <p class="jxc-row"><button class="jxc-btn" data-a="reload">새로고침</button></p>`;
  }
  function draftOf() {
    if (editing === -1 || editing === -2)
      return compState._draft;
    return compState.components[editing];
  }
  function renderEditor(err) {
    const c = draftOf() || {};
    croot.innerHTML = `
      <div class="jxc-row" style="justify-content:space-between"><button class="jxc-btn" data-a="back">‹ 목록</button><b>${editing < 0 ? "새 컴포넌트" : "컴포넌트 편집"}</b></div>
      ${err}
      <label class="jxc-label">이름</label><input class="jxc-in" id="jxc-name" value="${esc(c.name)}" placeholder="예: AMO 상태창">
      <label class="jxc-label">블록 이름 (영문 소문자·숫자 — 모델이 \`\`\`이름 으로 출력)</label><input class="jxc-in" id="jxc-tag" value="${esc(c.tag)}" placeholder="예: status">
      <label class="jxc-label">명령어 (선택, ! 로 시작)</label><input class="jxc-in" id="jxc-cmd" value="${esc(c.command)}" placeholder="예: !상태">
      <label class="jxc-label">형식 지시 — 명령어를 쓰면 모델에게 전달돼요. {arg} = 명령어 뒤에 쓴 말</label>
      <textarea class="jxc-in" id="jxc-ins" rows="5" placeholder="예: Show {{char}}'s status. Lines: #name <name> / hp|<now>|<max> / mp|<now>|<max>">${esc(c.instruction)}</textarea>
      <label class="jxc-label">미리보기용 샘플 데이터 (블록 안에 들어갈 내용)</label>
      <textarea class="jxc-in jxc-code" id="jxc-sample" style="min-height:90px">${esc(c.sample)}</textarea>
      <label class="jxc-label">JSX 코드 — function App() 필수. RAW(블록 내용), D(파싱 결과), Phone·Scroll·Avatar·Bubbles 사용 가능</label>
      <textarea class="jxc-in jxc-code" id="jxc-code" spellcheck="false">${esc(c.code)}</textarea>
      <div class="jxc-row" style="margin-top:10px"><button class="jxc-btn" data-a="preview">미리보기</button><button class="jxc-btn primary" data-a="save">저장</button></div>
      <div id="jxc-prev" style="margin-top:8px"></div>`;
  }
  function readForm() {
    const v = (id) => (croot.querySelector("#" + id) || {}).value || "";
    const base = draftOf() || {};
    return Object.assign({}, base, {
      id: base.id || "c" + Date.now().toString(36) + ++reqSeq,
      name: v("jxc-name").trim(),
      tag: v("jxc-tag").trim().toLowerCase(),
      command: v("jxc-cmd").trim(),
      instruction: v("jxc-ins"),
      sample: v("jxc-sample"),
      code: v("jxc-code"),
      enabled: base.enabled !== false
    });
  }
  function showError(msg) {
    compState.error = msg;
    renderComp();
  }
  const onClick = (e) => {
    const b = e.target.closest && e.target.closest("[data-a]");
    if (!b || b.tagName === "INPUT")
      return;
    const a = b.dataset.a, i = Number(b.dataset.i);
    compState.error = "";
    if (a === "reload") {
      loadComps();
      return;
    }
    if (a === "new") {
      compState._draft = { enabled: true, code: `function App(){
  return <div style={{padding:12,borderRadius:12,background:'#17121f',color:'#eee'}}>{RAW}</div>;
}
` };
      editing = -1;
      renderComp();
      return;
    }
    if (a === "copy") {
      const k = (croot.querySelector("#jxc-base") || {}).value;
      if (!BUILTIN_BODIES[k])
        return;
      compState._draft = { enabled: true, name: BUILTIN_NAMES[k] + " (수정본)", tag: k, command: "", instruction: "", sample: BUILTIN_SAMPLES[k] || "", code: BUILTIN_BODIES[k].trim() + `
` };
      editing = -2;
      renderComp();
      return;
    }
    if (a === "edit") {
      editing = i;
      renderComp();
      return;
    }
    if (a === "back") {
      editing = null;
      renderComp();
      return;
    }
    if (a === "del") {
      const c = compState.components[i];
      if (c && view.confirm && !view.confirm(`'${c.name || c.tag}' 컴포넌트를 삭제할까요? 봇카드에서도 빠져요.`))
        return;
      saveComps(compState.components.filter((_, j) => j !== i));
      return;
    }
    if (a === "preview") {
      const f = readForm();
      if (editing < 0)
        compState._draft = f;
      else
        compState.components[editing] = f;
      const box = croot.querySelector("#jxc-prev");
      if (!box)
        return;
      box.innerHTML = "";
      const iframe = doc.createElement("iframe");
      iframe.setAttribute("sandbox", "allow-scripts");
      iframe.setAttribute("scrolling", "no");
      iframe.style.cssText = "width:100%;border:0;background:transparent;min-height:40px;display:block";
      const id = "jxp" + ++seq;
      frames.set(id, iframe);
      if (previewFrame)
        frames.delete(previewFrame);
      previewFrame = id;
      iframe.srcdoc = buildSrcdoc(buildTemplate(f.tag || "preview", f.sample, { [f.tag || "preview"]: f.code }));
      box.appendChild(iframe);
      return;
    }
    if (a === "save") {
      const f = readForm();
      if (!/^[a-z][a-z0-9_-]{0,30}$/.test(f.tag))
        return showError("블록 이름은 영문 소문자로 시작하고, 소문자·숫자·-·_ 만 쓸 수 있어요.");
      if (["jsx", "tsx", "react"].includes(f.tag))
        return showError("jsx·tsx·react 는 블록 이름으로 쓸 수 없어요.");
      if (f.command && !f.command.startsWith("!"))
        return showError("명령어는 ! 로 시작해야 해요.");
      if (!/function\s+App\s*\(/.test(f.code))
        return showError("JSX 코드에 function App() { ... } 이 있어야 해요.");
      const list = compState.components.slice();
      const dup = list.findIndex((c, j) => c.tag === f.tag && j !== editing);
      if (dup >= 0)
        return showError(`블록 이름 '${f.tag}' 은 이미 다른 컴포넌트가 쓰고 있어요.`);
      if (editing >= 0)
        list[editing] = f;
      else
        list.push(f);
      editing = null;
      compState._draft = null;
      saveComps(list);
      return;
    }
  };
  const onChange = (e) => {
    const t = e.target;
    if (t && t.dataset && t.dataset.a === "toggle") {
      const list = compState.components.map((c, j) => j === Number(t.dataset.i) ? Object.assign({}, c, { enabled: t.checked }) : c);
      saveComps(list);
    }
  };
  if (croot) {
    croot.addEventListener("click", onClick);
    croot.addEventListener("change", onChange);
  }
  renderComp();
  loadComps();
  const compCleanup = () => {
    compUnsubs.forEach((u) => {
      try {
        u();
      } catch {}
    });
    if (croot) {
      croot.removeEventListener("click", onClick);
      croot.removeEventListener("change", onChange);
      croot.remove();
    }
    if (styleOff) {
      try {
        styleOff();
      } catch {}
    }
    if (tab && tab.destroy) {
      try {
        tab.destroy();
      } catch {}
    }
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
