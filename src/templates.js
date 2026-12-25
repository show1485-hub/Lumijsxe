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

const KAKAO = `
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

const KAKAO_PEEK = `
function App(){
  var m=D.meta, owner=m.owner||'???';
  var list=(D.secs.filter(function(s){return s.name==='rooms';})[0]||{rows:[]}).rows;
  var opens={}; D.secs.forEach(function(s){ if(s.name==='open') opens[s.arg]=s.rows; });
  var st=React.useState(null), sel=st[0], setSel=st[1];
  var top = <div style={{background:'#1f1f1f',color:'#fff',fontSize:11,padding:'6px 12px',display:'flex',justifyContent:'space-between'}}>
    <span>🔓 {owner}의 휴대폰</span><span style={{color:'#fca5a5'}}>● 몰래 보는 중</span></div>;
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
      <b style={{fontSize:17,color:'#111'}}>채팅</b><span style={{fontSize:13,color:'#6b7280'}}>🔍 ⊕ ⚙</span>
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

export const TEMPLATES = {
  kakao: COMMON + KAKAO,
  kakaopeek: COMMON + KAKAO_PEEK,
  boggle: COMMON + BOGGLE_COMMON + BOGGLE,
  bogglelog: COMMON + BOGGLE_COMMON + BOGGLE_LOG,
};

export function buildTemplate(lang, raw) {
  const t = TEMPLATES[lang];
  return t ? 'var RAW=' + JSON.stringify(raw) + ';\n' + t : null;
}
