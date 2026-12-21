(function () {
  "use strict";
  if (window.__deseditChatLoaded) return;
  window.__deseditChatLoaded = true;

  // API pública de FastAPI a través de Tailscale Funnel.
  var API_URL = "https://hpmini.tail50bf45.ts.net/chat";
  var STORAGE_KEY = "desedit_chat_session";
  var history = [];
  var busy = false;

  var style = document.createElement("style");
  style.textContent = `
    #de-chat-launcher{position:fixed;right:24px;bottom:24px;z-index:99998;border:0;border-radius:999px;background:#2554e8;color:#fff;padding:14px 20px;font:600 14px/1.2 inherit;box-shadow:0 8px 30px #10245a40;cursor:pointer;display:flex;align-items:center;gap:10px}
    #de-chat-launcher:hover{background:#173aad;transform:translateY(-1px)}
    #de-chat-launcher svg{width:21px;height:21px}
    #de-chat-panel{position:fixed;right:24px;bottom:88px;width:min(390px,calc(100vw - 28px));height:min(590px,calc(100dvh - 120px));z-index:99999;background:#fff;color:#111827;border:1px solid #e5e7eb;border-radius:18px;box-shadow:0 18px 60px #0f172a35;display:none;overflow:hidden;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    #de-chat-panel.de-open{display:flex;flex-direction:column}
    .de-chat-head{background:#101a35;color:#fff;padding:16px 18px;display:flex;align-items:center;justify-content:space-between}
    .de-chat-brand{display:flex;align-items:center;gap:11px}.de-chat-mark{width:36px;height:36px;border-radius:11px;background:#2554e8;display:grid;place-items:center;font-weight:800;font-size:17px}
    .de-chat-brand strong{display:block;font-size:14px}.de-chat-brand small{display:block;color:#b9c5df;font-size:11px;margin-top:3px}
    .de-chat-close{background:transparent;color:#fff;border:0;font-size:25px;cursor:pointer;line-height:1;padding:2px 6px}
    #de-chat-messages{padding:16px;flex:1;overflow:auto;background:#f8fafc;display:flex;flex-direction:column;gap:11px}
    .de-msg{max-width:88%;padding:11px 13px;border-radius:14px;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
    .de-msg.bot{align-self:flex-start;background:#fff;border:1px solid #e5e7eb;border-top-left-radius:5px}
    .de-msg.user{align-self:flex-end;background:#2554e8;color:#fff;border-top-right-radius:5px}
    .de-msg.error{border-color:#fecaca;background:#fff7f7;color:#991b1b}
    .de-chat-compose{padding:12px;border-top:1px solid #e5e7eb;background:#fff;display:flex;gap:8px;align-items:flex-end}
    #de-chat-input{flex:1;min-width:0;max-height:110px;resize:none;border:1px solid #d5dbe6;border-radius:12px;padding:11px 12px;font:13px/1.4 inherit;outline:none}
    #de-chat-input:focus{border-color:#2554e8;box-shadow:0 0 0 3px #2554e81c}
    #de-chat-send{border:0;border-radius:11px;background:#2554e8;color:white;width:42px;height:42px;cursor:pointer;display:grid;place-items:center;flex:none}
    #de-chat-send:disabled{opacity:.5;cursor:wait}
    .de-chat-note{font-size:10px;color:#7b8495;text-align:center;padding:0 12px 10px;background:#fff}
    .de-typing{color:#667085;font-style:italic}
    @media(max-width:520px){#de-chat-launcher{right:14px;bottom:14px;padding:13px 16px}#de-chat-panel{right:8px;bottom:76px;width:calc(100vw - 16px);height:min(620px,calc(100dvh - 94px))}}
  `;
  document.head.appendChild(style);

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
    input.disabled = value;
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

  launcher.addEventListener("click", function () {
    panel.classList.toggle("de-open");
    if (panel.classList.contains("de-open")) input.focus();
  });
  panel.querySelector(".de-chat-close").addEventListener("click", function () {
    panel.classList.remove("de-open");
  });
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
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
    setBusy(true);
    var typing = addMessage("Estoy preparando la respuesta…", "bot");
    typing.classList.add("de-typing");

    try {
      var response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          message: message,
          session_id: getSessionId(),
          history: history.slice(-12)
        })
      });
      var raw = await response.text();
      var data;
      try { data = raw ? JSON.parse(raw) : {}; } catch (_) { data = raw; }
      if (!response.ok) {
        var detail = (data && typeof data === "object" && (data.detail || data.error || data.message)) || ("HTTP " + response.status);
        throw new Error(detail);
      }
      var answer = extractAnswer(data);
      if (!answer) throw new Error("La API ha respondido, pero no he encontrado el texto de respuesta. Revisa el formato JSON del backend.");
      typing.remove();
      addMessage(answer, "bot");
      history.push({ role: "assistant", content: answer });
    } catch (error) {
      typing.remove();
      var msg = error && error.message ? error.message : "Error de conexión";
      if (msg === "Failed to fetch") {
        msg = "No se ha podido conectar con el servidor. Comprueba que Funnel está activo y que FastAPI permite CORS desde el dominio de esta web.";
      }
      addMessage("No he podido obtener respuesta: " + msg, "bot", "error");
    } finally {
      setBusy(false);
      input.focus();
    }
  });
})();