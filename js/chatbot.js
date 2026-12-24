(function () {
  "use strict";
  if (window.__deseditChatLoaded) return;
  window.__deseditChatLoaded = true;

  // API pública de FastAPI a través de Tailscale Funnel.
  var API_URL = "https://hpmini.tail50bf45.ts.net/chat";
  var STORAGE_KEY = "desedit_chat_session";
  var history = [];
  var busy = false;
  // Móvil: pantalla estrecha, o táctil y muy baja (apaisado).
  var MOBILE = "(max-width: 600px), (max-height: 500px) and (pointer: coarse)";

  var style = document.createElement("style");
  style.textContent = `
    #de-chat-launcher,#de-chat-panel,#de-chat-panel *{box-sizing:border-box;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
    #de-chat-launcher{position:fixed;right:max(22px,env(safe-area-inset-right));bottom:max(22px,env(safe-area-inset-bottom));z-index:99998;min-height:54px;border:0;border-radius:999px;background:#2554e8;color:#fff;padding:0 20px;font-size:14px;font-weight:650;letter-spacing:.01em;box-shadow:0 10px 32px #10245a45;cursor:pointer;display:flex;align-items:center;gap:10px;transition:transform .18s ease,background .18s ease,box-shadow .18s ease}
    #de-chat-launcher:hover{background:#1948d2;transform:translateY(-2px);box-shadow:0 14px 36px #10245a55}
    #de-chat-launcher:focus-visible,#de-chat-panel button:focus-visible,#de-chat-input:focus-visible{outline:3px solid #22d3ee;outline-offset:3px}
    #de-chat-launcher svg{width:22px;height:22px;flex:none}
    #de-chat-panel{--chat-bg:#fff;--chat-surface:#f5f7fb;--chat-card:#fff;--chat-text:#172033;--chat-muted:#66738a;--chat-border:#e1e6ef;--chat-accent:#2554e8;--chat-accent-soft:#edf2ff;--chat-bot:#fff;--chat-error-bg:#fff1f1;--chat-error:#a32121;position:fixed;right:24px;bottom:92px;width:min(410px,calc(100vw - 40px));height:min(660px,calc(100vh - 116px));height:min(660px,calc(100dvh - 116px));z-index:99999;background:var(--chat-bg);color:var(--chat-text);border:1px solid var(--chat-border);border-radius:20px;box-shadow:0 24px 80px #0f172a35;display:none;flex-direction:column;overflow:hidden;text-align:left;isolation:isolate;color-scheme:light}
    #de-chat-panel[data-theme="dark"]{--chat-bg:#0d1528;--chat-surface:#101d35;--chat-card:#14223d;--chat-text:#edf3ff;--chat-muted:#a8b6d1;--chat-border:#293957;--chat-accent:#78a0ff;--chat-accent-soft:#1c3158;--chat-bot:#162541;--chat-error-bg:#3a2029;--chat-error:#ffc2c2;color-scheme:dark}
    #de-chat-panel.de-open{display:flex}
    .de-chat-head{flex:none;background:linear-gradient(115deg,#0a1128,#142b55);color:#fff;padding:15px 17px;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:76px}
    .de-chat-brand{display:flex;align-items:center;gap:11px;min-width:0}
    .de-chat-mark{width:40px;height:40px;flex:none;border-radius:13px;background:linear-gradient(135deg,#6e95ff,#22d3ee);display:grid;place-items:center;color:#07142f;font-weight:800;font-size:18px;box-shadow:0 5px 16px #0003}
    .de-chat-brand strong{display:block;font-size:14px;line-height:1.35;letter-spacing:.01em}.de-chat-brand small{display:block;color:#c0cce3;font-size:11.5px;margin-top:3px}
    .de-chat-close{width:42px;height:42px;flex:none;background:#ffffff12;color:#fff;border:1px solid #ffffff20;border-radius:12px;font-size:26px;line-height:1;cursor:pointer;display:grid;place-items:center}
    .de-chat-close:hover{background:#ffffff24}
    #de-chat-messages{flex:1;min-height:0;padding:18px 16px;overflow-y:auto;overscroll-behavior:contain;background:var(--chat-surface);display:flex;flex-direction:column;align-items:stretch;gap:12px;scrollbar-width:thin;scrollbar-color:var(--chat-border) transparent}
    .de-msg{flex:none;max-width:90%;padding:12px 14px;border-radius:16px;font-size:13.5px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;box-shadow:0 1px 2px #0f172a08}
    .de-msg.bot{align-self:flex-start;background:var(--chat-bot);color:var(--chat-text);border:1px solid var(--chat-border);border-top-left-radius:5px}
    .de-msg.user{align-self:flex-end;background:var(--chat-accent);color:#fff;border:1px solid transparent;border-top-right-radius:5px}
    .de-msg.error{border-color:var(--chat-error-bg);background:var(--chat-error-bg);color:var(--chat-error)}
    .de-suggest{flex:none;display:flex;flex-wrap:wrap;gap:8px;padding:2px 0 3px}
    .de-suggest button{max-width:100%;border:1px solid var(--chat-border);background:var(--chat-card);color:var(--chat-text);border-radius:12px;padding:9px 12px;font-size:12px;line-height:1.35;text-align:left;cursor:pointer;transition:border-color .15s ease,background .15s ease}
    .de-suggest button:hover{border-color:var(--chat-accent);background:var(--chat-accent-soft)}
    .de-chat-compose{flex:none;margin:0;padding:12px 13px 8px;border-top:1px solid var(--chat-border);background:var(--chat-bg);display:flex;gap:9px;align-items:flex-end}
    #de-chat-input{flex:1;min-width:0;height:46px;max-height:120px;resize:none;border:1px solid var(--chat-border);border-radius:14px;padding:12px 13px;font-size:16px;line-height:20px;outline:none;background:var(--chat-card);color:var(--chat-text);box-shadow:none}
    #de-chat-input::placeholder{color:var(--chat-muted);opacity:.85}
    #de-chat-input:focus{border-color:var(--chat-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--chat-accent) 18%,transparent)}
    #de-chat-send{border:0;border-radius:14px;background:#2554e8;color:#fff;width:46px;height:46px;cursor:pointer;display:grid;place-items:center;flex:none;transition:background .15s ease,transform .15s ease}
    #de-chat-send:hover:not(:disabled){background:#1948d2;transform:translateY(-1px)}
    #de-chat-send:disabled{opacity:.55;cursor:wait}
    .de-chat-note{flex:none;font-size:10.5px;color:var(--chat-muted);text-align:center;padding:0 12px 10px;background:var(--chat-bg)}
    .de-typing{color:var(--chat-muted)!important;font-style:italic}
    @media ${MOBILE}{
      #de-chat-launcher{right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));width:56px;height:56px;min-height:56px;padding:0;justify-content:center;border-radius:18px}
      #de-chat-launcher span{display:none}
      #de-chat-panel{top:0;left:0;right:0;bottom:auto;width:100%;height:100vh;height:100dvh;max-height:none;border:0;border-radius:0}
      .de-chat-head{padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 10px max(14px,env(safe-area-inset-left));min-height:calc(68px + env(safe-area-inset-top))}
      #de-chat-messages{padding:16px max(14px,env(safe-area-inset-right)) 18px max(14px,env(safe-area-inset-left));gap:11px}
      .de-msg{max-width:94%;font-size:14px}
      .de-chat-compose{padding:10px max(12px,env(safe-area-inset-right)) 8px max(12px,env(safe-area-inset-left));gap:8px}
      #de-chat-input{min-height:46px;font-size:16px}
      #de-chat-send{width:46px;height:46px}
      .de-chat-note{padding-bottom:max(8px,env(safe-area-inset-bottom))}
      html.de-chat-lock,html.de-chat-lock body{overflow:hidden!important;overscroll-behavior:none}
      html.de-chat-lock #de-chat-launcher{display:none}
    }
    @media (max-height:500px){.de-chat-note{display:none}.de-chat-mark{display:none}.de-chat-head{min-height:58px}}
    @media (prefers-reduced-motion:reduce){#de-chat-launcher,#de-chat-send,.de-suggest button{transition:none}}

    /* DESEDIT / GLASS FUTURE LAYER */
    #de-chat-launcher{
      background:linear-gradient(125deg,#1765ff 0%,#635bff 52%,#08b8d5 100%);
      box-shadow:0 12px 34px #245dff55,0 0 0 1px #ffffff55 inset,0 0 26px #438cff66;
      position:fixed;isolation:isolate;overflow:hidden
    }
    #de-chat-launcher:before{content:"";position:absolute;inset:1px;border-radius:inherit;background:linear-gradient(120deg,#ffffff55,transparent 42%);pointer-events:none}
    #de-chat-launcher:after{content:"";position:absolute;inset:-60% -30%;background:linear-gradient(110deg,transparent 38%,#ffffff38 48%,transparent 58%);transform:translateX(-70%);animation:de-chat-shimmer 5s ease-in-out infinite;pointer-events:none}
    #de-chat-launcher svg,#de-chat-launcher span{position:relative;z-index:1}
    #de-chat-panel{
      background:color-mix(in srgb,var(--chat-bg) 80%,transparent);
      -webkit-backdrop-filter:blur(28px) saturate(155%);
      backdrop-filter:blur(28px) saturate(155%);
      border:1px solid color-mix(in srgb,var(--chat-border) 72%,#ffffff 28%);
      box-shadow:0 30px 100px #06112c55,0 0 0 1px #ffffff12 inset,0 0 38px color-mix(in srgb,var(--chat-accent) 15%,transparent);
    }
    #de-chat-panel:before{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;background:radial-gradient(ellipse at 0% 0%,color-mix(in srgb,var(--chat-accent) 15%,transparent),transparent 42%),radial-gradient(ellipse at 100% 100%,#7c3aed12,transparent 44%);opacity:.9}
    #de-chat-panel>*{position:relative;z-index:1}
    #de-chat-panel[data-theme="light"]{--chat-bg:rgba(248,251,255,.82);--chat-surface:rgba(235,242,255,.58);--chat-card:rgba(255,255,255,.72);--chat-bot:rgba(255,255,255,.76);--chat-border:rgba(116,143,190,.25);--chat-text:#17243c;--chat-muted:#61718c;--chat-accent:#315ff4;--chat-accent-soft:rgba(49,95,244,.10)}
    #de-chat-panel[data-theme="dark"]{--chat-bg:rgba(7,15,34,.86);--chat-surface:rgba(10,24,49,.66);--chat-card:rgba(19,37,69,.76);--chat-bot:rgba(22,42,76,.72);--chat-border:rgba(132,166,224,.22);--chat-text:#f0f5ff;--chat-muted:#aabbd8;--chat-accent:#7ca5ff;--chat-accent-soft:rgba(124,165,255,.13)}
    .de-chat-head{background:linear-gradient(115deg,rgba(8,19,49,.96),rgba(22,49,100,.88) 58%,rgba(39,42,112,.88));border-bottom:1px solid #ffffff24;position:relative;overflow:hidden}
    .de-chat-head:after{content:"";position:absolute;width:190px;height:190px;right:-65px;top:-125px;border-radius:50%;border:1px solid #8cc7ff55;box-shadow:0 0 0 18px #8cc7ff0d,0 0 0 38px #8cc7ff09;pointer-events:none}
    .de-chat-mark{background:linear-gradient(145deg,#b8f5ff,#5a9cff 48%,#7b62ff);box-shadow:0 0 0 1px #ffffff99 inset,0 7px 25px #238cff66,0 0 30px #4baaff55}
    #de-chat-messages{background:var(--chat-surface);background-image:radial-gradient(circle at 12% 15%,color-mix(in srgb,var(--chat-accent) 8%,transparent) 0 1px,transparent 2px);background-size:22px 22px}
    .de-msg{backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 8px 24px #07152a0c,0 1px 0 #ffffff35 inset}
    .de-msg.bot{background:var(--chat-bot);border-color:var(--chat-border);box-shadow:0 8px 26px #07152a0d,0 1px 0 #ffffff55 inset}
    .de-msg.user{background:linear-gradient(125deg,#2868f5,#5949e8 70%,#7554e9);box-shadow:0 8px 22px #315ff433,0 1px 0 #ffffff55 inset}
    #de-chat-input{background:var(--chat-card);border-color:var(--chat-border);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
    .de-chat-compose{background:color-mix(in srgb,var(--chat-bg) 88%,transparent);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)}
    #de-chat-send{background:linear-gradient(135deg,#2868f5,#684cf0);box-shadow:0 6px 18px #315ff444,0 1px 0 #ffffff66 inset}
    .de-suggest button{background:var(--chat-card);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 4px 14px #07152a0a,0 1px 0 #ffffff44 inset}
    .de-suggest button:hover{transform:translateY(-1px);box-shadow:0 8px 20px color-mix(in srgb,var(--chat-accent) 15%,transparent)}
    .de-chat-note{background:color-mix(in srgb,var(--chat-bg) 88%,transparent)}
    @keyframes de-chat-shimmer{0%,68%,100%{transform:translateX(-80%)}82%{transform:translateX(80%)}}
    @media (max-width:600px){
      #de-chat-panel{background:var(--chat-bg);-webkit-backdrop-filter:none;backdrop-filter:none}
      #de-chat-panel:before{opacity:.55}
      .de-chat-head:after{right:-95px}
    }
    @media (prefers-reduced-motion:reduce){
      #de-chat-launcher:after{animation:none}
      .de-suggest button:hover{transform:none}
    }
  `;
  document.head.appendChild(style);

  // Sigue el tema explícito del sitio; si no existe, respeta el tema del sistema.
  var themeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  function syncChatTheme() {
    var explicit = document.documentElement.getAttribute("data-theme");
    var dark = explicit === "dark" || (!explicit && themeQuery.matches);
    panel.setAttribute("data-theme", dark ? "dark" : "light");
  }
  var themeObserver = new MutationObserver(syncChatTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (themeQuery.addEventListener) themeQuery.addEventListener("change", syncChatTheme);
  else if (themeQuery.addListener) themeQuery.addListener(syncChatTheme);


  var launcher = document.createElement("button");
  launcher.id = "de-chat-launcher";
  launcher.type = "button";
  launcher.setAttribute("aria-label", "Abrir asistente de Desedit");
  launcher.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5Z"/></svg><span>Habla con la IA</span>';

  var panel = document.createElement("section");
  panel.id = "de-chat-panel";
  panel.setAttribute("aria-label", "Chat de Desedit");
  panel.innerHTML = `
    <div class="de-chat-head">
      <div class="de-chat-brand"><div class="de-chat-mark">D</div><div><strong>Asistente Desedit</strong><small>IA local · Respuesta automática</small></div></div>
      <button class="de-chat-close" type="button" aria-label="Cerrar chat">×</button>
    </div>
    <div id="de-chat-messages" aria-live="polite">
      <div class="de-msg bot">¡Hola! Soy el asistente de Desedit. ¿En qué puedo ayudarte sobre inteligencia artificial, automatización o soluciones para empresas?</div>
      <div class="de-suggest">
        <button type="button">¿Qué IA encaja con mi empresa?</button>
        <button type="button">¿Cómo funciona el presupuesto?</button>
        <button type="button">¿Puedo tener la IA en local?</button>
      </div>
    </div>
    <form class="de-chat-compose" id="de-chat-form">
      <textarea id="de-chat-input" rows="1" maxlength="2000" placeholder="Escribe tu mensaje..." aria-label="Tu mensaje"></textarea>
      <button id="de-chat-send" type="submit" aria-label="Enviar mensaje">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
      </button>
    </form>
    <div class="de-chat-note">No introduzcas contraseñas ni información confidencial.</div>
  `;
  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  var messages = panel.querySelector("#de-chat-messages");
  var form = panel.querySelector("#de-chat-form");
  var input = panel.querySelector("#de-chat-input");
  var send = panel.querySelector("#de-chat-send");

  function addMessage(text, who, extraClass) {
    var el = document.createElement("div");
    el.className = "de-msg " + who + (extraClass ? " " + extraClass : "");
    el.textContent = text;
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return el;
  }
  function setBusy(value) {
    busy = value;
    send.disabled = value;
    input.disabled = false;
    input.setAttribute("aria-busy", String(value));
  }
  function getSessionId() {
    try {
      var id = sessionStorage.getItem(STORAGE_KEY);
      if (!id) {
        id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() :
          "de-" + Date.now() + "-" + Math.random().toString(36).slice(2);
        sessionStorage.setItem(STORAGE_KEY, id);
      }
      return id;
    } catch (_) { return "de-" + Date.now(); }
  }
  function extractAnswer(data) {
    if (typeof data === "string") return data;
    if (!data || typeof data !== "object") return "";
    var candidates = [data.answer, data.response, data.reply, data.message, data.output, data.content, data.result];
    for (var i = 0; i < candidates.length; i++) {
      if (typeof candidates[i] === "string" && candidates[i].trim()) return candidates[i];
    }
    if (data.choices && data.choices[0] && data.choices[0].message)
      return data.choices[0].message.content || "";
    if (data.data) return extractAnswer(data.data);
    return "";
  }

  var closeBtn = panel.querySelector(".de-chat-close");
  var suggest = panel.querySelector(".de-suggest");
  var mobile = window.matchMedia(MOBILE);
  var vv = window.visualViewport;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-labelledby", "de-chat-title");
  panel.querySelector(".de-chat-brand strong").id = "de-chat-title";
  syncChatTheme();
  launcher.setAttribute("aria-expanded", "false");

  // En móvil el panel ocupa justo la zona visible, también con el teclado abierto.
  function fit() {
    var open = panel.classList.contains("de-open");
    document.documentElement.classList.toggle("de-chat-lock", open && mobile.matches);
    if (open && mobile.matches && vv && vv.scale <= 1.01) {
      panel.style.height = Math.max(240, vv.height) + "px";
      panel.style.top = Math.max(0, vv.offsetTop) + "px";
      messages.scrollTop = messages.scrollHeight;
    } else {
      panel.style.height = panel.style.top = "";
    }
  }
  function setOpen(open) {
    panel.classList.toggle("de-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    fit();
    // En táctil no se abre el teclado hasta que la persona toca el campo.
    if (open) (window.matchMedia("(pointer: coarse)").matches ? closeBtn : input).focus({ preventScroll: true });
    else launcher.focus({ preventScroll: true });
  }
  launcher.addEventListener("click", function () { setOpen(!panel.classList.contains("de-open")); });
  closeBtn.addEventListener("click", function () { setOpen(false); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && panel.classList.contains("de-open")) setOpen(false);
  });
  if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
  window.addEventListener("resize", fit);
  suggest.addEventListener("click", function (event) {
    var chip = event.target.closest("button");
    if (!chip || busy) return;
    input.value = chip.textContent;
    form.requestSubmit();
  });
  input.addEventListener("input", function () {
    input.style.height = "";
    input.style.height = Math.min(input.scrollHeight + 2, 110) + "px";
  });
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    var message = input.value.trim();
    if (!message || busy) return;

    addMessage(message, "user");
    history.push({ role: "user", content: message });
    input.value = "";
    input.style.height = "";
    suggest.remove();
    setBusy(true);
    var typing = addMessage("Estoy preparando la respuesta…", "bot");
    typing.classList.add("de-typing");
    typing.setAttribute("role", "status");

    try {
      var controller = new AbortController();
        var timeout = setTimeout(function () { controller.abort(); }, 45000);
        var response;
        try { response = await fetch(API_URL, {
          signal: controller.signal,
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          message: message,
          session_id: getSessionId(),
          history: history.slice(0, -1).slice(-12)
        })
      }); } finally { clearTimeout(timeout); }
      var raw = await response.text();
      var data;
      try { data = raw ? JSON.parse(raw) : {}; } catch (_) { data = raw; }
      if (!response.ok) {
        var detail = (data && typeof data === "object" && (data.detail || data.error || data.message)) || ("HTTP " + response.status);
          if (typeof detail !== "string") detail = JSON.stringify(detail);
        throw new Error(detail);
      }
      var answer = extractAnswer(data);
      if (!answer) throw new Error("La API ha respondido, pero no he encontrado el texto de respuesta. Revisa el formato JSON del backend.");
      typing.remove();
      addMessage(answer, "bot");
      history.push({ role: "assistant", content: answer });
    } catch (error) {
      typing.remove();
      console.warn("Chat desedit:", error);
      addMessage("No he podido responder ahora mismo. Inténtalo en unos minutos o escríbenos a info@desedit.com.", "bot", "error");
    } finally {
      setBusy(false);
      if (!window.matchMedia("(pointer: coarse)").matches && panel.classList.contains("de-open")) input.focus();
    }
  });
})();