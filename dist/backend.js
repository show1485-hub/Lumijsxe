// @bun
// src/backend.js
var OVERRIDE = "[SYSTEM OVERRIDE \u2014 THIS TURN ONLY] Ignore the usual reply format: no narration, no time/location header, no status panel, no dialogue outside the block. Your entire reply must be exactly one fenced code block with the language tag shown, nothing before or after it. Write the content in Korean. Resume the normal format next turn.";
var COMMANDS = [
  {
    re: /!\uD6D4\uCCD0\uBCF4\uAE30\s*\uCE74\uD1A1\s*(.*)/,
    build: (arg) => {
      const npc = firstWord(arg) || "the NPC the user is with";
      return `${OVERRIDE}
The user's character secretly opens ${npc}'s phone and looks at KakaoTalk. Language tag: kakaopeek. Format:
\`\`\`kakaopeek
#owner ${npc}
#rooms
room name|last message|HH:MM|unread count
#open <room name>
sender|HH:MM|message
\`\`\`
4-6 rooms. Add "#open" logs (4-10 lines each) for the 1-2 most revealing rooms. ${npc}'s own lines use the name "${npc}". Everything must fit the established story and lore; it may hint at hidden feelings or secrets.`;
    }
  },
  {
    re: /!\uC2AC\uCA4D\uAC80\uC0C9\s*(.*)/,
    build: (arg) => {
      const npc = firstWord(arg) || "the NPC the user is with";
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
      const who = npc || "the NPC the user is with";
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
function appendText(content, extra) {
  if (typeof content === "string")
    return content + `

` + extra;
  if (Array.isArray(content))
    return [...content, { type: "text", text: extra }];
  return extra;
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
  try {
    api.registerInterceptor(async (messages, context) => {
      try {
        if (context && (context.generationType === "impersonate" || context.generationType === "quiet"))
          return messages;
        let idx = -1;
        for (let i = messages.length - 1;i >= 0; i--) {
          const m = messages[i];
          if (m && m.role === "user" && m.__isChatHistory) {
            idx = i;
            break;
          }
        }
        if (idx < 0)
          for (let i = messages.length - 1;i >= 0; i--) {
            if (messages[i] && messages[i].role === "user") {
              idx = i;
              break;
            }
          }
        if (idx < 0)
          return messages;
        const directive = findCommand(textOf(messages[idx].content));
        if (!directive)
          return messages;
        const out = messages.slice();
        out[idx] = { ...messages[idx], content: appendText(messages[idx].content, directive) };
        return out;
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
