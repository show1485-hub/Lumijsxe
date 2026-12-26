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
The user's character and ${who} exchange KakaoTalk messages instead of talking in person. Language tag: kakao. Format:
\`\`\`kakao
#room ${who}
#me <the user's character name>
sender|HH:MM|message
\`\`\`
${msg ? `The first line is the user's character's message, exactly: "${msg}". ` : ""}Then ${who} replies in character, 1-6 lines (emoji, typos, short bursts, or leaving it on read are all fine). Never invent more lines for the user's character. Use names exactly as written in #room and #me.`;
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
function start(api) {
  if (!api || !api.registerInterceptor)
    return () => {};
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
        const tryAt = (pred) => {
          for (let i = messages.length - 1, n = 0;i >= 0 && n < 8; i--) {
            const m = messages[i];
            if (!m || m.role !== "user" || !pred(m))
              continue;
            n++;
            const d = findCommand(textOf(m.content));
            if (d)
              return d;
            if (m.__isChatHistory)
              return null;
          }
          return null;
        };
        directive = tryAt((m) => !!m.__isChatHistory) || tryAt(() => true);
        if (!directive)
          return messages;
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
  return () => {};
}
if (typeof spindle !== "undefined")
  start(spindle);
export {
  start
};
