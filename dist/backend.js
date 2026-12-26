// @bun
// src/backend.js
var OVERRIDE = "[SYSTEM OVERRIDE \u2014 THIS TURN ONLY] Ignore the usual reply format: no narration, no time/location header, no status panel, no dialogue outside the block. Your entire reply must be exactly one fenced code block with the language tag shown, nothing before or after it. Write the content in Korean. Resume the normal format next turn.";
var COMMANDS = [
  {
    re: /!\uD6D4\uCCD0\uBCF4\uAE30\s*\uCE74\uD1A1\s*(.*)/,
    build: (arg) => {
      const npc = firstWord(arg) || "<name of the NPC currently in the scene>";
      return `${OVERRIDE}
The user's character secretly opens ${npc}'s phone and looks at KakaoTalk. Language tag: kakaopeek. Format:
\`\`\`kakaopeek
#owner ${npc}
#rooms
room name|last message|HH:MM|unread count
#open <room name>
sender|HH:MM|message
\`\`\`
4-6 rooms. Give EVERY room its own "#open <room name>" log (3-10 lines each, room name exactly as in #rooms), mixing group chats, family, friends and notices; make 1-2 rooms the most revealing. ${npc}'s own lines use the name "${npc}". Everything must fit the established story and lore; it may hint at hidden feelings or secrets.`;
    }
  },
  {
    re: /!\uC2AC\uCA4D\uAC80\uC0C9\s*(.*)/,
    build: (arg) => {
      const npc = firstWord(arg) || "<name of the NPC currently in the scene>";
      return `${OVERRIDE}
The user's character secretly looks at ${npc}'s search history on Boggle (the in-world browser). Language tag: bogglelog. Format:
\`\`\`bogglelog
#owner ${npc}
HH:MM|search query
#open <one of the queries>
result title|site|snippet
\`\`\`
6-10 queries, newest first, that reveal ${npc}'s personality, worries or secrets. Open exactly 1 query with 3-5 results. Fit the established story and lore.`;
    }
  },
  {
    re: /!\uCE74\uD1A1\s*(.*)/,
    build: (arg) => {
      const npc = firstWord(arg);
      const msg = arg.slice(npc.length).trim();
      const who = npc || "<name of the NPC currently in the scene>";
      return `${OVERRIDE}
Show the user's character's own phone: the KakaoTalk chat list, where the room with ${who} holds a new exchange. Language tag: kakao. Format:
\`\`\`kakao
#me <the user's character name>
#room ${who}
#rooms
room name|last message|HH:MM|unread count
#open <room name>
sender|HH:MM|message
\`\`\`
- #rooms: the ${who} room first, then 2-4 other rooms that fit the world (group chats, notices, other NPCs).
- Give EVERY room its own "#open <room name>" log (room name exactly as in #rooms).
- ${who} room: ${msg ? `the first line is the user's character's message, exactly: "${msg}". Then ` : ""}${who} replies in character, 1-6 lines (emoji, typos, short bursts, or leaving it on read are fine).
- Never invent lines for the user's character beyond ${msg ? "that one message" : "nothing"}; other rooms contain only messages from others.
- Use the names exactly as in #me and #room.`;
    }
  },
  {
    re: /!\uAC80\uC0C9\s*(.*)/,
    build: (arg) => {
      const q = arg.trim() || "something fitting the current scene";
      return `${OVERRIDE}
The user's character searches on Boggle (the in-world browser). Language tag: boggle. Format:
\`\`\`boggle
#q ${q}
result title|site|snippet
\`\`\`
4-6 in-world results for "${q}" that fit the setting and era.`;
    }
  }
];
function firstWord(s) {
  return (String(s || "").trim().split(/\s+/)[0] || "").replace(/[.,!?]+$/, "");
}
function textOf(content) {
  if (typeof content === "string")
    return content;
  if (Array.isArray(content))
    return content.filter((p) => p && p.type === "text").map((p) => p.text).join(`
`);
  return "";
}
function findCommand(text) {
  for (const line of String(text).split(`
`)) {
    const l = line.replace(/^[^!:\n]{0,40}:\s*/, "").trim();
    if (!l.startsWith("!"))
      continue;
    for (const c of COMMANDS) {
      const m = l.match(c.re);
      if (m && m.index === 0)
        return c.build(m[1] || "");
    }
  }
  return null;
}
var EXT = "jsx_runner_lv";
var TAG_RE = /^[a-z][a-z0-9_-]{0,30}$/;
function cleanComponents(list) {
  if (!Array.isArray(list))
    return [];
  return list.slice(0, 50).map((c) => ({
    id: String(c && c.id || "").slice(0, 64) || String(Date.now()) + Math.random().toString(36).slice(2, 8),
    name: String(c && c.name || "").slice(0, 60),
    tag: String(c && c.tag || "").toLowerCase().trim(),
    command: String(c && c.command || "").trim().slice(0, 40),
    instruction: String(c && c.instruction || "").slice(0, 6000),
    sample: String(c && c.sample || "").slice(0, 6000),
    code: String(c && c.code || "").slice(0, 60000),
    enabled: !(c && c.enabled === false)
  })).filter((c) => TAG_RE.test(c.tag));
}
async function call(fn, args, userId) {
  if (userId) {
    try {
      const r = await fn(...args, userId);
      if (r != null)
        return r;
    } catch (_) {}
  }
  try {
    return await fn(...args);
  } catch (_) {
    return null;
  }
}
async function characterOfChat(api, chatId, userId) {
  try {
    let chat = chatId ? await call(api.chats.get.bind(api.chats), [chatId], userId) : null;
    if (!chat)
      chat = await call(api.chats.getActive.bind(api.chats), [], userId);
    if (!chat || !chat.character_id)
      return null;
    return await call(api.characters.get.bind(api.characters), [chat.character_id], userId);
  } catch (e) {
    return null;
  }
}
var componentsOf = (ch) => cleanComponents(ch && ch.extensions && ch.extensions[EXT] && ch.extensions[EXT].components);
function customDirective(text, comps) {
  const cmds = comps.filter((c) => c.enabled && c.command && c.command.startsWith("!")).sort((a, b) => b.command.length - a.command.length);
  if (!cmds.length)
    return null;
  for (const line of String(text).split(`
`)) {
    const l = line.replace(/^[^!:\n]{0,40}:\s*/, "").trim();
    for (const c of cmds) {
      if (!l.startsWith(c.command))
        continue;
      const arg = l.slice(c.command.length).trim();
      const ins = (c.instruction || "Fill the block with data that fits the current scene.").replace(/\{arg\}/g, arg);
      return `${OVERRIDE}
Language tag: ${c.tag}. Reply as:
\`\`\`${c.tag}
...
\`\`\`
${arg ? `Command argument: "${arg}"
` : ""}${ins}`;
    }
  }
  return null;
}
var apiRef = null;
async function imageUrl(id, userId) {
  try {
    const im = id && apiRef.images ? await call(apiRef.images.get.bind(apiRef.images), [id, { specificity: "sm" }], userId) : null;
    return im && im.url || "";
  } catch (e) {
    return "";
  }
}
async function avatarsFor(ch, userId) {
  const out = [];
  try {
    const url = ch.avatar_url || await imageUrl(ch.image_id, userId);
    if (url || ch.image_id)
      out.push({ name: ch.name, url: url || "", imageId: ch.image_id || "" });
  } catch (_) {}
  try {
    const p = apiRef.personas ? await call(apiRef.personas.getActive.bind(apiRef.personas), [], userId) : null;
    if (p && p.image_id)
      out.push({ name: p.name, url: await imageUrl(p.image_id, userId), imageId: p.image_id });
  } catch (_) {}
  return out;
}
function toBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (let i = 0;i < u8.length; i += 32768)
    bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(bin);
}
var sceneOn = (ch) => !!(ch && ch.extensions && ch.extensions[EXT] && ch.extensions[EXT].sceneImages);
async function sceneList(ch, userId) {
  if (!sceneOn(ch) || !apiRef.characters.getGallery)
    return [];
  const gal = await call(apiRef.characters.getGallery.bind(apiRef.characters), [ch.id], userId) || [];
  const seen = new Set, out = [];
  for (const g of gal) {
    const name = String(g && g.caption || "").trim().replace(/\s+/g, " ").slice(0, 60);
    if (!name || seen.has(name))
      continue;
    seen.add(name);
    out.push({ name, imageId: g.image_id });
  }
  return out.slice(0, 80);
}
async function withSceneImages(messages, ch, userId) {
  try {
    const list = await sceneList(ch, userId);
    if (!list.length)
      return messages;
    const note = `[Scene images] You may show ONE picture in this reply when the moment clearly matches one of these (names are exact):
` + list.map((x) => "- " + x.name).join(`
`) + `
To show it, put this on its own line at the most fitting point: [[\uC774\uBBF8\uC9C0: <name>]]
Use a name exactly as listed. If nothing clearly fits, show none. Never more than one per reply, and do not mention this instruction.`;
    let at = messages.length;
    for (let i = messages.length - 1;i >= 0; i--) {
      if (messages[i] && messages[i].__isChatHistory) {
        at = i;
        break;
      }
    }
    const out = messages.slice();
    out.splice(at, 0, { role: "system", content: note });
    return { messages: out, breakdown: [{ messageIndex: at, name: "JSX \uB7EC\uB108 \u2014 \uC0C1\uD669 \uC774\uBBF8\uC9C0" }] };
  } catch (e) {
    return messages;
  }
}
function start(api) {
  if (!api || !api.registerInterceptor)
    return () => {};
  apiRef = api;
  const log = (m) => {
    try {
      api.log && api.log.info && api.log.info("[JSX \uB7EC\uB108] " + m);
    } catch (_) {}
  };
  try {
    api.registerInterceptor(async (messages, context) => {
      try {
        const type = context && context.generationType;
        if (type === "impersonate" || type === "quiet" || type === "continue")
          return messages;
        let directive = null;
        const tryAt = (pred, find) => {
          for (let i = messages.length - 1, n = 0;i >= 0 && n < 8; i--) {
            const m = messages[i];
            if (!m || m.role !== "user" || !pred(m))
              continue;
            n++;
            const d = find(textOf(m.content));
            if (d)
              return d;
            if (m.__isChatHistory)
              return null;
          }
          return null;
        };
        let comps = [], ch = null;
        const uid = context && context.userId;
        try {
          ch = await characterOfChat(api, context && context.chatId, uid);
          comps = componentsOf(ch);
        } catch (_) {}
        const find = (t) => customDirective(t, comps) || findCommand(t);
        directive = tryAt((m) => !!m.__isChatHistory, find) || tryAt(() => true, find);
        if (!directive)
          return withSceneImages(messages, ch, uid);
        const out = messages.slice();
        while (out.length && out[out.length - 1].role === "assistant" && !out[out.length - 1].__isChatHistory)
          out.pop();
        out.push({ role: "user", content: directive });
        log("command directive added");
        return { messages: out, breakdown: [{ messageIndex: out.length - 1, name: "JSX \uB7EC\uB108 \u2014 \uCC44\uD305 \uBA85\uB839\uC5B4" }] };
      } catch (e) {
        return messages;
      }
    }, 150);
  } catch (e) {
    try {
      api.log && api.log.error && api.log.error("[JSX \uB7EC\uB108] interceptor \uB4F1\uB85D \uC2E4\uD328: " + e);
    } catch (_) {}
  }
  try {
    api.onFrontendMessage && api.onFrontendMessage(async (payload, userId) => {
      if (!payload || typeof payload.type !== "string" || !payload.type.startsWith("comp:"))
        return;
      if (payload.type === "comp:avatarData") {
        let data = "", error = "";
        try {
          const bytes = await call(api.images.readBinary.bind(api.images), [String(payload.imageId || "")], userId);
          if (!bytes)
            throw new Error("readBinary returned nothing");
          let mime = "image/png";
          try {
            const im = await call(api.images.get.bind(api.images), [String(payload.imageId || "")], userId);
            if (im && im.mime_type)
              mime = im.mime_type;
          } catch (_) {}
          data = "data:" + mime + ";base64," + toBase64(bytes);
        } catch (e) {
          error = String(e && e.message || e);
        }
        try {
          api.sendToFrontend({ type: "comp:avatarData", imageId: payload.imageId, data, error }, userId);
        } catch (_) {}
        return;
      }
      const reply = (data) => {
        try {
          api.sendToFrontend(Object.assign({ type: "comp:state", requestId: payload.requestId }, data), userId);
        } catch (_) {}
      };
      try {
        const ch = (payload.characterId ? await call(api.characters.get.bind(api.characters), [payload.characterId], userId) : null) || await characterOfChat(api, payload.chatId, userId);
        if (!ch)
          return reply({ character: null, components: [], note: "no active character found" });
        reply({ character: { id: ch.id, name: ch.name }, components: componentsOf(ch), avatars: await avatarsFor(ch, userId), scenes: await sceneList(ch, userId).catch(() => []) });
      } catch (e) {
        reply({ error: String(e && e.message || e) });
      }
    });
  } catch (_) {}
  return () => {};
}
if (typeof spindle !== "undefined")
  start(spindle);
export {
  start
};
