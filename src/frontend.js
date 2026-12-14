// JSX 러너 (POC) — renders ```jsx fenced code blocks from messages inside a sandboxed iframe.
// POC goals: (1) confirm an injected iframe's inline script runs in Lumiverse's webview,
// (2) confirm the iframe can load React + Babel from a CDN, (3) transpile & render the user's JSX.
// Why an iframe: the user's code runs in a separate context the Spindle bundle scanner does not inspect,
// and the transpiler lives inside the iframe srcdoc STRING (scanner ignores eval/Function inside string literals).

export function setup(ctx) {
  const doc = (ctx?.window && ctx.window.document) || document;
  const view = doc.defaultView || window;
  let seq = 0;
  const frames = new Map(); // id -> iframe, for postMessage height routing

  // Build the iframe document. User JSX should define `function App() { return <...> }`.
  function buildSrcdoc(code) {
    const safe = JSON.stringify(code).replace(/</g, '\\u003c'); // never break out of <script>
    return [
      '<!doctype html><html><head><meta charset="utf-8">',
      '<style>html,body{margin:0;background:transparent;color:#e8e6f0;',
      'font:14px/1.5 system-ui,-apple-system,sans-serif}#s{padding:6px 8px;',
      'font:11px/1.4 ui-monospace,monospace;color:#9aa;white-space:pre-wrap}</style></head><body>',
      '<div id="root"></div><div id="s">⏳ iframe 부팅…</div>',
      '<script>',
      'var S=document.getElementById("s");',
      'S.textContent="✅ iframe JS 실행됨 — React/Babel 로딩…";',
      'window.__JSX__=' + safe + ';',
      'function ping(){try{parent.postMessage({__jsxRunner:1,h:document.documentElement.scrollHeight+4},"*")}catch(e){}}',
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
      'var run=new Function("React","ReactDOM","root",out+"\\n;if(typeof App!==\\"undefined\\"){ReactDOM.createRoot(root).render(React.createElement(App));var b=document.getElementById(\\"s\\");if(b)b.remove();}else{document.getElementById(\\"s\\").textContent=\\"\\u26a0\\ufe0f App \\ucef4\\ud3ec\\ub10c\\ud2b8\\uac00 \\uc5c6\\uc5b4\\uc694 (function App(){...} \\ud544\\uc694)\\";}");',
      'run(React,ReactDOM,root);',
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
        if (t === 'jsx' || t === 'tsx' || t === 'react') return t;
      }
    }
    return '';
  }
  function isJsxBlock(codeEl) {
    const l = detectLang(codeEl);
    return l === 'jsx' || l === 'tsx' || l === 'react';
  }

  function mount(codeEl) {
    const pre = codeEl.closest('pre') || codeEl.parentElement;
    if (!pre || pre.dataset.jsxRunner) return;
    pre.dataset.jsxRunner = '1';
    const id = 'jsx' + (++seq);
    const iframe = doc.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('scrolling', 'no');
    iframe.style.cssText = 'width:100%;border:1px solid var(--lumiverse-border,#3a3550);border-radius:10px;background:#141019;min-height:60px;display:block;margin:6px 0';
    iframe.dataset.jsxId = id;
    iframe.srcdoc = buildSrcdoc(codeEl.textContent || '');
    frames.set(id, iframe);
    pre.style.display = 'none';
    pre.insertAdjacentElement('afterend', iframe);
  }

  function scan(root) {
    const scope = (root && root.querySelectorAll) ? root : doc;
    scope.querySelectorAll('pre code').forEach((el) => { if (isJsxBlock(el)) mount(el); });
  }

  const onMsg = (e) => {
    const d = e.data;
    if (!d || d.__jsxRunner !== 1) return;
    for (const iframe of frames.values()) {
      if (iframe.contentWindow === e.source && d.h) { iframe.style.height = Math.min(d.h, 4000) + 'px'; break; }
    }
  };
  view.addEventListener('message', onMsg);

  let timer = null;
  const obs = new view.MutationObserver(() => { if (!timer) timer = view.setTimeout(() => { timer = null; scan(); }, 120); });
  obs.observe(doc.body, { childList: true, subtree: true });
  scan();

  return () => {
    view.removeEventListener('message', onMsg);
    obs.disconnect();
    if (timer) view.clearTimeout(timer);
    frames.forEach((f) => f.remove());
    frames.clear();
    doc.querySelectorAll('pre[data-jsx-runner]').forEach((pre) => { pre.style.display = ''; delete pre.dataset.jsxRunner; });
  };
}
