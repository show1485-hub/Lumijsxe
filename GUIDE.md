# JSX 러너 (Lumiverse) — 사용 가이드

메시지 안에 **` ```jsx `** 코드블록을 넣으면, 그 자리를 **React UI**로 렌더해요.
상태창·스탯바·인벤토리·주사위 같은 인터랙티브 UI를 캐릭터 카드/첫 메시지/대화 안에서 쓸 수 있어요.

> 동작 방식: 코드블록 → 샌드박스 iframe 안에서 React+Babel(CDN)로 변환·렌더. 유저 코드는 격리돼 실행돼요.

---

## 1. 기본 규칙

- 반드시 **`function App() { ... }`** 를 정의하세요. 이게 렌더됩니다.
- `React` 는 전역으로 제공돼요 → `React.useState`, `React.useEffect` 바로 사용.
- 배경은 **투명**이에요. 카드 모양은 직접 스타일 주세요.
- 호스트 기능은 전역 객체 **`lumi`** 로 접근해요. **모두 async(Promise)** 이니 `await` / `.then` 로 쓰세요.

```jsx
function App() {
  return <div style={{padding:12, color:'#eee'}}>안녕! 👋</div>;
}
```

---

## 2. `lumi` API 레퍼런스

| 호출 | 설명 |
|---|---|
| `await lumi.messages(n)` | 최근 메시지 `n`개 (배열) |
| `await lumi.lastMessage()` | 가장 최근 메시지 1개 |
| `await lumi.chat()` | 현재 채팅/캐릭터 정보 |
| `await lumi.character()` | 캐릭터 정보 (chat의 별칭) |
| `await lumi.get(key)` | **이 대화** 변수 읽기 |
| `await lumi.set(key, val)` | **이 대화** 변수 저장 |
| `await lumi.vars()` | 이 대화의 모든 변수(객체) |
| `await lumi.getGlobal(key)` | **모든 대화 공용** 변수 읽기 |
| `await lumi.setGlobal(key, val)` | **모든 대화 공용** 변수 저장 |
| `lumi.onChange(cb)` | 대화 상태 변경(새 메시지·스와이프 등) 구독. **해제 함수 반환** |

### 변수 저장 범위
- `get/set` → **대화별**로 따로 저장 (예: 이 캐릭터와의 호감도)
- `getGlobal/setGlobal` → **전역** (예: 전체 주사위 굴린 횟수, 내 소지금)
- 저장은 기기에 보존돼요(앱 재실행해도 유지).

### 이벤트로 자동 갱신
```jsx
function App() {
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => {
    const load = () => lumi.lastMessage().then(m => setMsg((m && m.content) || ''));
    load();
    const off = lumi.onChange(load); // 새 메시지 올 때마다 다시 로드
    return off;                      // 정리
  }, []);
  return <div style={{padding:12,color:'#ccc'}}>마지막 메시지 길이: {msg.length}</div>;
}
```

---

## 3. 예제

### 3-1. 상태창 (HP/MP/레벨 — 대화별 저장)
```jsx
function App() {
  const [s, setS] = React.useState(null);
  React.useEffect(() => { lumi.get('stats').then(v => setS(v || {hp:100,mp:50,lv:1})); }, []);
  if (!s) return <div style={{color:'#aaa',padding:10}}>…</div>;
  const save = n => { setS(n); lumi.set('stats', n); };
  const Bar = ({label,val,max,c}) => (
    <div style={{marginBottom:6}}>
      <div style={{fontSize:12,display:'flex',justifyContent:'space-between'}}><span>{label}</span><span>{val}/{max}</span></div>
      <div style={{height:8,background:'#2a2440',borderRadius:5}}><div style={{height:'100%',width:(val/max*100)+'%',background:c,borderRadius:5}}/></div>
    </div>
  );
  return (
    <div style={{padding:14,borderRadius:12,background:'#17121f',border:'1px solid #403359',color:'#eee'}}>
      <div style={{fontWeight:700,marginBottom:8}}>⚔️ 상태 · Lv.{s.lv}</div>
      <Bar label="HP" val={s.hp} max={100} c="#ff6b7a"/>
      <Bar label="MP" val={s.mp} max={50} c="#6bb8ff"/>
      <div style={{display:'flex',gap:6,marginTop:8}}>
        <button onClick={()=>save({...s,hp:Math.max(0,s.hp-10)})}>피해 -10</button>
        <button onClick={()=>save({...s,hp:Math.min(100,s.hp+10)})}>회복 +10</button>
        <button onClick={()=>save({...s,lv:s.lv+1})}>레벨업</button>
      </div>
    </div>
  );
}
```

### 3-2. 인벤토리 (추가/삭제 — 대화별 저장)
```jsx
function App() {
  const [items, setItems] = React.useState(null);
  const [t, setT] = React.useState('');
  React.useEffect(() => { lumi.get('inv').then(v => setItems(v || ['물약','단검'])); }, []);
  if (!items) return <div style={{color:'#aaa',padding:10}}>…</div>;
  const save = a => { setItems(a); lumi.set('inv', a); };
  return (
    <div style={{padding:14,borderRadius:12,background:'#141a17',border:'1px solid #2f4a3a',color:'#eee'}}>
      <div style={{fontWeight:700,marginBottom:8}}>🎒 인벤토리</div>
      {items.map((it,i) => (
        <div key={i} style={{display:'flex',justifyContent:'space-between',padding:'4px 0',borderBottom:'1px solid #ffffff14'}}>
          <span>{it}</span><button onClick={()=>save(items.filter((_,j)=>j!==i))}>버리기</button>
        </div>
      ))}
      <div style={{display:'flex',gap:6,marginTop:8}}>
        <input value={t} onChange={e=>setT(e.target.value)} placeholder="아이템명" style={{flex:1,background:'#0e120f',border:'1px solid #2f4a3a',color:'#eee',borderRadius:6,padding:'4px 8px'}}/>
        <button onClick={()=>{ if(t.trim()){save([...items,t.trim()]); setT('');} }}>추가</button>
      </div>
    </div>
  );
}
```

### 3-3. 주사위 (전역 통계)
```jsx
function App() {
  const [r, setR] = React.useState(null);
  const [total, setTotal] = React.useState(0);
  React.useEffect(() => { lumi.getGlobal('rolls').then(v => setTotal(v || 0)); }, []);
  const roll = () => {
    const n = 1 + Math.floor(Math.random()*20);
    setR(n);
    lumi.getGlobal('rolls').then(v => { const t=(v||0)+1; setTotal(t); lumi.setGlobal('rolls', t); });
  };
  return (
    <div style={{padding:16,borderRadius:12,background:'#1a1420',border:'1px solid #4a3359',color:'#eee',textAlign:'center'}}>
      <div style={{fontSize:40,fontWeight:800,color: r===20?'#ffd36b':r===1?'#ff6b7a':'#c9a7ff'}}>{r ?? '🎲'}</div>
      <button onClick={roll} style={{marginTop:6}}>d20 굴리기</button>
      <div style={{fontSize:12,opacity:.6,marginTop:6}}>누적 {total}회</div>
    </div>
  );
}
```

---

## 4. 팁 & 주의

- **async는 useEffect/핸들러 안에서.** 컴포넌트 본문에서 바로 `await` 하지 마세요.
- 처음엔 데이터가 없으니 **로딩 상태(`null` 체크)** 를 두세요.
- `key`를 안 쓰면 생성·발행이 막힐 수 있어요(Spindle은 `crypto.randomUUID` 차단). 러너 내부는 이미 우회했으니 **유저 JSX는 신경 안 써도 돼요** — 단, 확장을 직접 수정할 땐 `ctx.uuid.v4()` 사용.
- CDN(React/Babel)을 iframe이 불러와요. 오프라인이면 안 떠요(필요하면 인라인 버전으로 전환 가능).
- 에러가 나면 카드 자리에 **"⚠️ 렌더 오류: …"** 가 떠요 — 메시지 보고 고치면 돼요.

---

## 5. 내장 템플릿 (카톡 · Boggle)

아래 언어로 코드블록을 쓰면 **JSX 없이 데이터만** 넣어도 화면이 그려져요. 로어북 명령어(`!카톡`, `!훔쳐보기 카톡`, `!검색`, `!훔쳐보기 검색`)에서 모델이 이 형식으로 출력하게 하면 돼요.
형식: `#키 값` 줄은 설정, 나머지 줄은 `|` 로 나눈 칸. 답이 스트리밍되는 동안에도 화면이 따라서 갱신돼요. 화면 높이는 560px로 고정이고, 내용이 길면 안에서 스크롤돼요.

| 언어 | 화면 | 형식 |
|---|---|---|
| `kakao` | 내 폰 카톡 목록 → 대화방 | `#me 내이름` / `#room 상대` / `#rooms` 아래 `방\|마지막메시지\|시각\|안읽음` / `#open 방이름` 아래 `이름\|시각\|내용` (옛 형식 `#room`+줄만 쓰면 바로 대화방) |
| `kakaopeek` | 남의 폰 카톡 목록 (탭하면 대화방) | `#owner 주인` / `#rooms` 아래 `방\|마지막메시지\|시각\|안읽음` / `#open 방이름` 아래 `이름\|시각\|내용` |
| `boggle` | Boggle 검색 결과 | `#q 검색어` / `제목\|사이트\|요약` |
| `bogglelog` | 남의 검색 기록 (탭하면 결과) | `#owner 주인` / `시각\|검색어` / `#open 검색어` 아래 `제목\|사이트\|요약` |

### 채팅 명령어 (로어북 필요 없음)
채팅창에 아래처럼 보내면 확장이 프롬프트 맨 끝에 형식 지시를 붙여서, 모델이 위 템플릿 형식으로 답해요.

| 명령어 | 예시 | 화면 |
|---|---|---|
| `!카톡 NPC 메시지` | `!카톡 제르델 바보` | 카톡 대화방 |
| `!훔쳐보기 카톡 NPC` | `!훔쳐보기 카톡 제르델` | NPC 폰 카톡 목록 |
| `!검색 검색어` | `!검색 고양이 츄르` | Boggle 검색 결과 |
| `!슬쩍검색 NPC` | `!슬쩍검색 제르델` | NPC 검색 기록 |

지시는 그 턴에만 붙고, 스와이프·재생성해도 다시 붙어요. 같은 명령어용 로어북 항목은 지워 주세요(지시가 두 번 들어가요).

---

## 6. 봇카드 컴포넌트 (엔키폼에서 관리)

컴포넌트를 만들고 봇카드에 넣거나 빼는 건 **엔키폼의 「🧩 UI」 탭**에서 해요(✨ AI 자동 생성 포함). 저장 위치는 봇카드의 `extensions.jsx_runner_lv.components`예요.
JSX 러너는 **실행만** 맡아요.
- 대화 중인 캐릭터의 켜진 컴포넌트를 읽어서 ` ```블록이름 ` 블록을 그려요. 엔키폼에서 고친 내용은 20초 안에 반영돼요.
- 컴포넌트에 명령어가 있으면, 그 명령어가 들어온 턴에 형식 지시를 프롬프트 맨 끝에 붙여요.
- 같은 블록 이름(`kakao` 등)의 컴포넌트가 있으면 그 캐릭터에서는 기본 템플릿 대신 그걸 써요.

---

## 7. 상황 이미지 (갤러리 자동 표시)

엔키폼 🖼 갤러리 관리에서 **「상황에 맞게 이미지 자동 표시」**를 켜면, 그 캐릭터의 갤러리 중 **설명(캡션)이 적힌 이미지**를 모델에게 알려줘요(한글 이름 OK).
장면이 맞으면 모델이 `[[이미지: 설명]]` 줄을 쓰고, JSX 러너가 그 자리를 사진으로 바꿔요. 한 답에 최대 1장. 프롬프트 보기에는 「JSX 러너 — 상황 이미지」로 보여요.

---

*JSX 러너 for Lumiverse — show1485-hub*
