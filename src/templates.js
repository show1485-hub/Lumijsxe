// Built-in templates: ```kakao / ```kakaopeek / ```boggle / ```bogglelog fenced blocks.
// The model writes only short data lines; these JSX templates draw the UI.
// Each template is JSX source (string) that runs inside the same sandboxed iframe as user JSX.
// The block text is passed in as the global constant RAW.

// Shared parser: "#key value" lines are meta, "#rooms" / "#open name" start sections,
// other lines are rows split by "|".
const COMMON = `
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
function normName(n){ return String(n||'').replace(/\s*[\(（][^\)）]*[\)）]\s*/g,'').trim().toLowerCase(); }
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

// List -> room messenger shared by !카톡 (own phone) and !훔쳐보기 카톡 (someone else's phone).
const MESSENGER = `
function Messenger(props){
  var m=D.meta, owner=props.owner, spy=props.spy;
  var list=(D.secs.filter(function(s){return s.name==='rooms';})[0]||{rows:[]}).rows;
  var opens={}; D.secs.forEach(function(s){ if(s.name==='open') opens[s.arg]=s.rows; });
  var st=React.useState(null), sel=st[0], setSel=st[1];
  var top = spy ? <div style={{background:'#1f1f1f',color:'#fff',fontSize:11,padding:'6px 12px',display:'flex',justifyContent:'space-between',flexShrink:0}}>
    <span>🔓 {owner}의 휴대폰</span><span style={{color:'#fca5a5'}}>● 몰래 보는 중</span></div> : null;
  if(sel!==null){
    var rows=opens[sel]||[];
    return <Room top={top} title={sel} onBack={function(){setSel(null);}}>
      {rows.length? <Bubbles rows={rows} me={owner}/> :
        <div style={{textAlign:'center',color:'#55606b',fontSize:12,padding:'40px 0'}}>{spy?'대화 내용이 지워져 있어요…':'이전 대화가 없어요'}</div>}
    </Room>;
  }
  var tabs=[['👤',0],['💬',1],['◎',0],['🛍',0],['⋯',0]];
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

const KAKAO = MESSENGER + `
function App(){
  var m=D.meta;
  var hasList=D.secs.some(function(s){return s.name==='rooms';});
  // Old format (#room + lines only) opens the room directly.
  if(!hasList) return <Room title={m.room||'채팅'} date={m.date}><Bubbles rows={D.secs[0].rows} me={m.me}/></Room>;
  return <Messenger owner={m.me||''} spy={false}/>;
}
`;

const KAKAO_PEEK = MESSENGER + `
function App(){ return <Messenger owner={D.meta.owner||'???'} spy={true}/>; }
`;

const BOGGLE_COMMON = `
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
    <div style={{flex:1,border:'1px solid #dfe1e5',borderRadius:20,padding:'6px 12px',fontSize:13,color:'#111',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>🔍 {props.q}</div>
  </div>;
}
`;

const BOGGLE = `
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

const BOGGLE_LOG = `
function App(){
  var owner=D.meta.owner||'???';
  var hist=D.secs[0].rows;
  var opens={}; D.secs.forEach(function(s){ if(s.name==='open') opens[s.arg]=s.rows; });
  var st=React.useState(null), sel=st[0], setSel=st[1];
  var top = <div style={{background:'#1f1f1f',color:'#fff',fontSize:11,padding:'6px 12px',display:'flex',justifyContent:'space-between'}}>
    <span>🔓 {owner}의 휴대폰</span><span style={{color:'#fca5a5'}}>● 몰래 보는 중</span></div>;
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
        <span style={{fontSize:13,color:'#9ca3af'}}>🕘</span>
        <span style={{flex:1,fontSize:13.5,color:'#111'}}>{q}</span>
        <span style={{fontSize:10.5,color:'#9ca3af',whiteSpace:'nowrap'}}>{time}</span>
      </div>;
    })}
    </Scroll>
  </Phone>;
}
`;

// Bodies without the shared helpers: what a user starts from when copying a built-in.
export const BUILTIN_BODIES = {
  kakao: KAKAO,
  kakaopeek: KAKAO_PEEK,
  boggle: BOGGLE_COMMON + BOGGLE,
  bogglelog: BOGGLE_COMMON + BOGGLE_LOG,
};
export const TEMPLATES = Object.fromEntries(Object.entries(BUILTIN_BODIES).map(([k, v]) => [k, COMMON + v]));

export const BUILTIN_SAMPLES = {
  kakao: '#me 희\n#room 민지\n#rooms\n민지|왜? 심심해?|21:04|2\n동아리 단톡|내일 7시 정모입니다|20:10|12\n#open 민지\n희|21:03|야 뭐해\n민지|21:04|그냥 누워있음ㅋㅋ\n민지|21:04|왜? 심심해?\n#open 동아리 단톡\n회장|20:10|내일 7시 정모입니다',
  kakaopeek: '#owner 민지\n#rooms\n희|그냥 누워있음ㅋㅋ|21:04|0\n수아|야 걔한테 말했어?|20:51|5\n#open 희\n희|21:03|야 뭐해\n민지|21:04|그냥 누워있음ㅋㅋ\n#open 수아\n수아|20:50|야 걔한테 말했어?\n민지|20:51|아니ㅠㅠ 아직...',
  boggle: '#q 고양이 츄르 추천\n츄르 고르는 법|blog.cat|성분표부터 확인하세요\n인기 츄르 순위|news.pet|이번 달 1위는?',
  bogglelog: '#owner 민지\n02:14|좋아하는 사람한테 고백하는 법\n01:58|선물 추천 3만원\n#open 좋아하는 사람한테 고백하는 법\n고백 성공 팁 10가지|love.blog|진심이 중요해요',
};

// custom: { lang: jsxBody } for the active character. A character component with the same tag as a
// built-in replaces it for that character.
export function buildTemplate(lang, raw, custom) {
  const body = (custom && custom[lang]) || BUILTIN_BODIES[lang];
  return body ? 'var RAW=' + JSON.stringify(raw) + ';\n' + COMMON + body : null;
}
