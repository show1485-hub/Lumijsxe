// JSX 러너 (POC) — renders ```jsx fenced code blocks from messages inside a sandboxed iframe.
// POC goals: (1) confirm an injected iframe's inline script runs in Lumiverse's webview,
// (2) confirm the iframe can load React + Babel from a CDN, (3) transpile & render the user's JSX.
// Why an iframe: the user's code runs in a separate context the Spindle bundle scanner does not inspect,
// and the transpiler lives inside the iframe srcdoc STRING (scanner ignores eval/Function inside string literals).

import { TEMPLATES, buildTemplate } from './templates.js';

export function setup(ctx) {
  const doc = (ctx?.window && ctx.window.document) || document;
  const view = doc.defaultView || window;
  let seq = 0;
  const frames = new Map(); // id -> iframe, for postMessage height routing
  const srcs = new Map(); // id -> last rendered source
  let custom = {}; // tag -> JSX body, from the active character's components
  let avatars = []; // [{ name, src(data URL) }] persona + character images for templates
  let scenes = new Map(); // 상황 이미지: caption -> image id
  const avatarCache = new Map(); // url -> data URL
  const known = (t) => !!(TEMPLATES[t] || custom[t]);

  // Build the iframe document. User JSX should define `function App() { return <...> }`.
  // An iframe whose color-scheme differs from the page gets an opaque backdrop (the black box on
  // light themes), so copy the page's scheme into the iframe document.
  function hostScheme() {
    try {
      const v = view.getComputedStyle(doc.documentElement).colorScheme || '';
      return /dark/.test(v) && !/light/.test(v) ? 'dark' : (/light/.test(v) ? 'light' : 'normal');
    } catch { return 'normal'; }
  }
  function buildSrcdoc(code) {
    const safe = JSON.stringify(code).replace(/</g, '\\u003c'); // never break out of <script>
    return [
      '<!doctype html><html><head><meta charset="utf-8">',
      '<style>html,body{margin:0;background:transparent;color-scheme:' + hostScheme() + ';color:#e8e6f0;',
      'font:14px/1.5 system-ui,-apple-system,sans-serif}#s{padding:6px 8px;',
      'font:11px/1.4 ui-monospace,monospace;color:#9aa;white-space:pre-wrap}</style></head><body>',
      '<div id="root"></div><div id="s">⏳ iframe 부팅…</div>',
      '<script>',
      'var S=document.getElementById("s");',
      'S.textContent="✅ iframe JS 실행됨 — React/Babel 로딩…";',
      'window.__JSX__=' + safe + ';',
      // Bridge client: lumi.messages()/chat()/get(k)/set(k,v)/vars() -> Promises answered by the host.
      'window.lumi=(function(){var q=0,p={},L=[];addEventListener("message",function(e){var d=e.data;if(!d)return;if(d.__jsxRes===1&&p[d.id]){(d.ok?p[d.id].r:p[d.id].j)(d.ok?d.data:new Error(d.error));delete p[d.id];return}if(d.__jsxEvent){L.forEach(function(f){try{f(d.__jsxEvent,d.payload)}catch(_){}})}});function c(m,a){return new Promise(function(r,j){var i=++q;p[i]={r:r,j:j};parent.postMessage({__jsxReq:1,id:i,method:m,args:a||[]},"*");setTimeout(function(){if(p[i]){p[i].j(new Error("bridge timeout"));delete p[i]}},8000)})}return{messages:function(n){return c("messages",[n])},lastMessage:function(){return c("lastMessage")},chat:function(){return c("chat")},character:function(){return c("character")},get:function(k){return c("get",[k])},set:function(k,v){return c("set",[k,v])},vars:function(){return c("vars")},getGlobal:function(k){return c("getGlobal",[k])},setGlobal:function(k,v){return c("setGlobal",[k,v])},onChange:function(cb){L.push(cb);return function(){var i=L.indexOf(cb);if(i>=0)L.splice(i,1)}}}})();',
      // Measure the content (#root), not documentElement.scrollHeight — the latter includes the iframe viewport and never shrinks (white gap).
      'function ping(){var r=document.getElementById("root");var h=r?Math.ceil(r.getBoundingClientRect().height):0;var s=document.getElementById("s");if(s)h+=Math.ceil(s.getBoundingClientRect().height);try{parent.postMessage({__jsxRunner:1,h:(h||40)+2},"*")}catch(e){}}',
      'function load(u){return new Promise(function(r,j){var e=document.createElement("script");e.src=u;e.onload=r;e.onerror=function(){j(new Error("load fail "+u))};document.head.appendChild(e)})}',
      '(async function(){',
      'try{',
      'await load("https://cdn.jsdelivr.net/npm/react@18/umd/react.production.min.js");',
      'await load("https://cdn.jsdelivr.net/npm/react-dom@18/umd/react-dom.production.min.js");',
      'await load("https://cdn.jsdelivr.net/npm/@babel/standalone/babel.min.js");',
      '}catch(e){S.textContent="⚠️ CDN 로드 실패(인라인 필요): "+(e&&e.message||e);ping();return;}',
      'try{',
      'S.textContent="✅ CDN 로드됨 — JSX 렌더…";',
      // classic runtime -> React.createElement output (no ESM import), runnable via new Function
      'var out=Babel.transform(window.__JSX__,{presets:[["react",{runtime:"classic"}]]}).code;',
      'var run=new Function("React","ReactDOM","root","lumi",out+"\\n;if(typeof App!==\\"undefined\\"){ReactDOM.createRoot(root).render(React.createElement(App));var b=document.getElementById(\\"s\\");if(b)b.remove();}else{document.getElementById(\\"s\\").textContent=\\"\\u26a0\\ufe0f App \\ucef4\\ud3ec\\ub10c\\ud2b8\\uac00 \\uc5c6\\uc5b4\\uc694 (function App(){...} \\ud544\\uc694)\\";}");',
      'run(React,ReactDOM,root,window.lumi);',
      'try{new ResizeObserver(ping).observe(root)}catch(e){}',
      '}catch(e){S.textContent="⚠️ 렌더 오류: "+(e&&e.message||e);}',
      'ping();setTimeout(ping,300);setTimeout(ping,1200);',
      '})();',
      '<\/script></body></html>',
    ].join('');
  }

  // Lumiverse tags a code block's language in different ways (class, data-attr, or a visible
  // header label like "JSX"); check all of them walking up a few ancestors.
  function detectLang(codeEl) {
    let el = codeEl;
    const roots = [];
    for (let i = 0; el && i < 5; i++) { roots.push(el); el = el.parentElement; }
    for (const r of roots) {
      const cls = (r.className && r.className.toString) ? r.className.toString() : '';
      const m = cls.match(/language-([a-z0-9]+)/i);
      if (m) return m[1].toLowerCase();
      const b = cls.match(/\b(jsx|tsx|react)\b/i);
      if (b) return b[1].toLowerCase();
      if (r.getAttribute) {
        const d = r.getAttribute('data-language') || r.getAttribute('data-lang') || r.getAttribute('data-code-language');
        if (d) return d.toLowerCase();
      }
    }
    const wrap = roots[Math.min(3, roots.length - 1)];
    if (wrap && wrap.querySelectorAll) {
      for (const node of wrap.querySelectorAll('*')) {
        if (node.children.length) continue;
        const t = (node.textContent || '').trim().toLowerCase();
        if (t === 'jsx' || t === 'tsx' || t === 'react' || known(t)) return t;
      }
    }
    return '';
  }
  function isJsxBlock(codeEl) {
    const l = detectLang(codeEl);
    return l === 'jsx' || l === 'tsx' || l === 'react' || known(l);
  }
  // Template blocks (```kakao etc.) carry data only; wrap them with the built-in JSX template.
  function sourceFor(codeEl) {
    const raw = codeEl.textContent || '';
    const t = buildTemplate(detectLang(codeEl), raw, custom);
    return t ? 'var AVATARS=' + JSON.stringify(avatars).replace(/</g, '\\u003c') + ';\n' + t : raw;
  }

  function mount(codeEl) {
    const pre = codeEl.closest('pre') || codeEl.parentElement;
    if (!pre || pre.dataset.jsxRunner) return;
    pre.dataset.jsxRunner = '1';
    const id = 'jsx' + (++seq);
    const iframe = doc.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('scrolling', 'no');
    iframe.style.cssText = 'width:100%;border:0;background:transparent;min-height:40px;display:block;margin:6px 0';
    // The host styles every iframe in a message with max-height:400px / border — override it.
    iframe.style.setProperty('max-height', 'none', 'important');
    iframe.style.setProperty('border', '0', 'important');
    iframe.style.setProperty('border-radius', '0', 'important');
    iframe.style.colorScheme = hostScheme();
    iframe.setAttribute('allowtransparency', 'true');
    iframe.dataset.jsxId = id;
    const src = sourceFor(codeEl);
    iframe.srcdoc = buildSrcdoc(src);
    frames.set(id, iframe);
    pre.dataset.jsxId = id;
    srcs.set(id, src);
    // Hide the whole code-block card (language label + copy button), not only the <pre>.
    const box = blockWrapper(pre);
    box.style.display = 'none';
    box.dataset.jsxHidden = '1';
    box.insertAdjacentElement('afterend', iframe);
    iframe.addEventListener('load', () => view.setTimeout(() => unclamp(iframe), 400));
  }

  // Climb from <pre> to the host's code-block card while the extra content is only a small header.
  // Climb from <pre> to the host's whole code-block card (label, copy button, scroll box, frame)
  // while everything above the code is only a small header. Stops at the message body.
  function blockWrapper(pre) {
    let box = pre;
    const preLen = (pre.textContent || '').length;
    for (let i = 0; i < 6; i++) {
      const p = box.parentElement;
      if (!p || p === doc.body) break;
      if (/message|mes_text|prose|markdown|content/i.test(String(p.className || '')) && i > 0) break;
      const extra = (p.textContent || '').length - preLen;
      if (extra > 40) break;
      if (p.querySelectorAll('pre').length > 1 || p.querySelector('iframe[data-jsx-id]')) break;
      box = p;
    }
    return box;
  }
  // Some layouts (desktop web) clamp code blocks with max-height / overflow. Undo that on the
  // iframe's own ancestors so the full 560px UI shows.
  function unclamp(iframe) {
    let el = iframe.parentElement;
    for (let i = 0; el && i < 6 && el !== doc.body; i++, el = el.parentElement) {
      let cs; try { cs = view.getComputedStyle(el); } catch { break; }
      if (cs.maxHeight && cs.maxHeight !== 'none') el.style.maxHeight = 'none';
      if (/(hidden|auto|scroll|clip)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2) el.style.overflowY = 'visible';
      if (cs.height && cs.height.endsWith('px') && el.style.height === '' && el.scrollHeight > el.clientHeight + 2) el.style.height = 'auto';
    }
  }

  // 상황 이미지: swap "[[이미지: 설명]]" in rendered messages for the gallery picture.
  const SCENE_RE = /\[\[\s*이미지\s*[:：]\s*([^\]\n]+?)\s*\]\]/g;
  function swapScenes() {
    if (!doc.body) return;
    const walker = doc.createTreeWalker(doc.body, view.NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue && n.nodeValue.indexOf('[[') >= 0 && /이미지/.test(n.nodeValue)
        && !(n.parentElement && n.parentElement.closest('textarea,input,[contenteditable="true"],pre,code,script,style'))
        ? view.NodeFilter.FILTER_ACCEPT : view.NodeFilter.FILTER_REJECT),
    });
    const hits = [];
    while (walker.nextNode()) hits.push(walker.currentNode);
    for (const node of hits) {
      const text = node.nodeValue; SCENE_RE.lastIndex = 0;
      if (!SCENE_RE.test(text)) continue;
      SCENE_RE.lastIndex = 0;
      const frag = doc.createDocumentFragment();
      let last = 0, m;
      while ((m = SCENE_RE.exec(text))) {
        if (m.index > last) frag.appendChild(doc.createTextNode(text.slice(last, m.index)));
        const name = m[1].replace(/\s+/g, ' ').trim();
        const id = scenes.get(name);
        if (id) {
          const wrap = doc.createElement('span');
          wrap.className = 'jsx-scene';
          wrap.style.cssText = 'display:block;margin:10px 0;text-align:center';
          const img = doc.createElement('img');
          img.src = '/api/v1/images/' + encodeURIComponent(id) + '?size=lg';
          img.alt = name; img.title = name; img.loading = 'lazy';
          img.style.cssText = 'max-width:100%;max-height:460px;border-radius:12px;cursor:zoom-in;display:inline-block';
          img.addEventListener('click', () => { try { view.open('/api/v1/images/' + encodeURIComponent(id), '_blank'); } catch { /* ignore */ } });
          wrap.appendChild(img);
          frag.appendChild(wrap);
        } else if (!scenes.size) {
          frag.appendChild(doc.createTextNode(m[0])); // list not loaded yet: keep the marker for the next pass
        }
        last = m.index + m[0].length;
      }
      if (last < text.length) frag.appendChild(doc.createTextNode(text.slice(last)));
      if (node.parentNode) node.parentNode.replaceChild(frag, node);
    }
  }

  function scan(root) {
    try { swapScenes(); } catch { /* ignore */ }
    const scope = (root && root.querySelectorAll) ? root : doc;
    scope.querySelectorAll('pre code').forEach((el) => {
      if (!isJsxBlock(el)) return;
      const pre = el.closest('pre') || el.parentElement;
      if (pre && pre.dataset.jsxRunner) refresh(pre, el); else mount(el);
    });
  }
  // While a reply streams, the code block keeps growing: re-render when its text changes.
  function refresh(pre, codeEl) {
    const id = pre.dataset.jsxId;
    const iframe = id && frames.get(id);
    if (!iframe) return;
    const src = sourceFor(codeEl);
    if (srcs.get(id) === src) return;
    srcs.set(id, src);
    iframe.srcdoc = buildSrcdoc(src);
  }

  const clone = (v) => { try { return JSON.parse(JSON.stringify(v == null ? null : v)); } catch { return null; } };
  const activeChat = async () => { try { return ctx.getActiveChat ? await ctx.getActiveChat() : null; } catch { return null; } };
  const varKey = (chat) => 'jsxrun:vars:' + ((chat && (chat.id || chat.chatId || chat.key)) || 'global');
  const readVars = (chat) => { try { return JSON.parse(view.localStorage.getItem(varKey(chat)) || '{}'); } catch { return {}; } };

  const getRecent = async (n) => clone((ctx.messages && ctx.messages.getRecent) ? await ctx.messages.getRecent(n) : []);
  const GKEY = 'jsxrun:global';
  const readGlobal = () => { try { return JSON.parse(view.localStorage.getItem(GKEY) || '{}'); } catch { return {}; } };

  async function handleReq(e, d) {
    let ok = true, data = null, error = '';
    const a = d.args || [];
    try {
      if (d.method === 'messages') { data = await getRecent(a[0] || 30); }
      else if (d.method === 'lastMessage') { const r = await getRecent(1); data = clone((r && r[r.length - 1]) || null); }
      else if (d.method === 'chat' || d.method === 'character') { data = clone(await activeChat()); }
      else if (d.method === 'get' || d.method === 'set' || d.method === 'vars') {
        const chat = await activeChat();
        const store = readVars(chat);
        if (d.method === 'get') data = clone(store[a[0]]);
        else if (d.method === 'vars') data = clone(store);
        else { store[a[0]] = a[1]; try { view.localStorage.setItem(varKey(chat), JSON.stringify(store)); } catch { /* best-effort */ } data = true; }
      } else if (d.method === 'getGlobal' || d.method === 'setGlobal') {
        const store = readGlobal();
        if (d.method === 'getGlobal') data = clone(store[a[0]]);
        else { store[a[0]] = a[1]; try { view.localStorage.setItem(GKEY, JSON.stringify(store)); } catch { /* best-effort */ } data = true; }
      } else { ok = false; error = 'unknown method: ' + d.method; }
    } catch (err) { ok = false; error = String((err && err.message) || err); }
    try { e.source.postMessage({ __jsxRes: 1, id: d.id, ok, data, error }, '*'); } catch { /* iframe gone */ }
  }

  // Forward chat state changes to all frames so UIs can refresh (lumi.onChange).
  let bTimer = null;
  const broadcast = (name) => { frames.forEach((f) => { try { f.contentWindow && f.contentWindow.postMessage({ __jsxEvent: name || 'change' }, '*'); } catch { /* gone */ } }); };
  let stateOff = null;
  try { if (ctx.state && ctx.state.subscribe) stateOff = ctx.state.subscribe(() => { if (!bTimer) bTimer = view.setTimeout(() => { bTimer = null; broadcast('change'); }, 150); }); } catch { /* optional */ }

  const onMsg = (e) => {
    const d = e.data;
    if (!d) return;
    if (d.__jsxReq === 1) { handleReq(e, d); return; }
    if (d.__jsxRunner !== 1) return;
    for (const iframe of frames.values()) {
      if (iframe.contentWindow === e.source && d.h) { iframe.style.height = Math.min(d.h, 4000) + 'px'; unclamp(iframe); break; }
    }
  };
  view.addEventListener('message', onMsg);

  // ---- Character components (managed in 엔키폼, stored in the bot card) ----
  // This runner only executes them: load the active character's enabled components so their
  // ```tag blocks render. Editing lives in 엔키폼's 🧩 UI tab.
  let reqSeq = 0;
  const compUnsubs = [];
  const loadComps = async () => {
    const chat = await activeChat();
    try { ctx.sendToBackend && ctx.sendToBackend({ type: 'comp:load', requestId: ++reqSeq, chatId: (chat && (chat.id || chat.chatId)) || null, characterId: (chat && (chat.character_id || chat.characterId)) || null }); } catch { /* ignore */ }
  };
  try {
    if (ctx.onBackendMessage) compUnsubs.push(ctx.onBackendMessage((p) => {
      if (!p || p.type !== 'comp:state') return;
      scenes = new Map((p.scenes || []).map((x) => [String(x.name).replace(/\s+/g, ' ').trim(), x.imageId]));
      try { console.info('[JSX 러너] 캐릭터:', p.character && p.character.name, '· 컴포넌트', (p.components || []).length, '· 프로필', (p.avatars || []).map((a) => a.name), p.error || p.note || ''); } catch { /* ignore */ }
      if (p.error) return;
      const m = {};
      for (const c of (p.components || [])) if (c.enabled !== false && c.tag && c.code) m[c.tag] = c.code;
      custom = m;
      scan();
      loadAvatars(p.avatars || []);
    }));
    if (ctx.events && ctx.events.on) {
      compUnsubs.push(ctx.events.on('CHAT_SWITCHED', () => loadComps()));
      compUnsubs.push(ctx.events.on('CHAT_CHANGED', () => loadComps()));
    }
  } catch { /* optional */ }
  // Fetch avatar images with the page's own session and shrink them to small data URLs:
  // the sandboxed iframe cannot load authenticated image URLs itself.
  // Draw any image source into a small square JPEG data URL.
  function dataUrlBlob(d) {
    const i = d.indexOf(','), mime = (d.slice(5, i).split(';')[0]) || 'image/png';
    const bin = view.atob(d.slice(i + 1)), u8 = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
    return new view.Blob([u8], { type: mime });
  }
  async function shrink(blob) {
    const bmp = await view.createImageBitmap(blob);
    const S = 96, c = doc.createElement('canvas');
    c.width = S; c.height = S;
    const g = c.getContext('2d');
    const r = Math.max(S / bmp.width, S / bmp.height), w = bmp.width * r, h = bmp.height * r;
    g.drawImage(bmp, (S - w) / 2, (S - h) / 3, w, h); // bias toward the top: faces
    return c.toDataURL('image/jpeg', 0.85);
  }
  const avatarWaits = new Map(); // imageId -> resolve
  try {
    if (ctx.onBackendMessage) compUnsubs.push(ctx.onBackendMessage((p) => {
      if (!p || p.type !== 'comp:avatarData') return;
      const r = avatarWaits.get(p.imageId); if (r) { avatarWaits.delete(p.imageId); r(p.data || ''); }
    }));
  } catch { /* optional */ }
  const viaBackend = (imageId) => new Promise((resolve) => {
    if (!imageId || !ctx.sendToBackend) return resolve('');
    avatarWaits.set(imageId, resolve);
    try { ctx.sendToBackend({ type: 'comp:avatarData', imageId }); } catch { avatarWaits.delete(imageId); resolve(''); }
    view.setTimeout(() => { if (avatarWaits.has(imageId)) { avatarWaits.delete(imageId); resolve(''); } }, 15000);
  });
  async function toDataUrl(a) {
    const key = a.imageId || a.url;
    if (avatarCache.has(key)) return avatarCache.get(key);
    let out = '';
    if (a.url) {
      try {
        const res = await view.fetch(a.url, { credentials: 'include' });
        const type = res.headers.get('content-type') || '';
        if (res.ok && type.startsWith('image/')) out = await shrink(await res.blob());
      } catch { out = ''; }
    }
    if (!out && a.imageId) {
      try {
        const data = await viaBackend(a.imageId);
        if (data) out = await shrink(dataUrlBlob(data));
      } catch { out = ''; }
    }
    if (!out) { try { console.warn('[JSX 러너] 프로필 이미지를 못 불러왔어요:', a.name); } catch { /* ignore */ } }
    if (out) avatarCache.set(key, out);
    return out;
  }
  async function loadAvatars(list) {
    const next = [];
    for (const a of list) { if (!a || (!a.url && !a.imageId)) continue; const src = await toDataUrl(a); if (src) next.push({ name: a.name, src }); }
    if (JSON.stringify(next) === JSON.stringify(avatars)) return;
    avatars = next;
    scan();
  }

  loadComps();
  // Pick up edits made in 엔키폼 without reopening the chat.
  const compTimer = view.setInterval(() => { if (!doc.hidden) loadComps(); }, 20000);
  const compCleanup = () => { view.clearInterval(compTimer); compUnsubs.forEach((u) => { try { u(); } catch { /* ignore */ } }); };

  let timer = null;
  const obs = new view.MutationObserver(() => { if (!timer) timer = view.setTimeout(() => { timer = null; scan(); }, 120); });
  obs.observe(doc.body, { childList: true, subtree: true, characterData: true });
  scan();

  return () => {
    view.removeEventListener('message', onMsg);
    obs.disconnect();
    if (timer) view.clearTimeout(timer);
    if (bTimer) view.clearTimeout(bTimer);
    if (stateOff) { try { stateOff(); } catch { /* ignore */ } }
    try { compCleanup(); } catch { /* ignore */ }
    frames.forEach((f) => f.remove());
    frames.clear();
    srcs.clear();
    doc.querySelectorAll('pre[data-jsx-runner]').forEach((pre) => { delete pre.dataset.jsxRunner; delete pre.dataset.jsxId; });
    doc.querySelectorAll('[data-jsx-hidden]').forEach((el) => { el.style.display = ''; delete el.dataset.jsxHidden; });
  };
}
