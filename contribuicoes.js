(() => {
  "use strict";
  const BASE = "https://jsyspkzgkctpnucncjci.supabase.co";
  const PUBLIC_KEY = "sb_publishable_eqzNhS-YRdv9VVJREIfcvg_XNxN4Ilf"; // Apenas sb_publishable_ ou JWT legado com role anon.
  const SITE_KEY = "0x4AAAAAAG85dI-3oCnXGCHf"; // Chave pública Turnstile.
  const form = document.getElementById("memorial-contribution");
  const fields = document.getElementById("contribution-fields");
  const button = document.getElementById("contribution-submit");
  const status = document.getElementById("contribution-status");
  const gallery = document.getElementById("contribution-gallery");
  const galleryStatus = document.getElementById("contribution-gallery-status");
  const acervo = document.getElementById("acervo-aprovadas");
  const publico = document.getElementById("acervo-aprovadas-status");
  if (!gallery && !acervo) return;
  let token = "", widget = null, busy = false, privacyVerified = false, submissionStatus = false;
  const setStatus = value => { status.textContent = value; };
  const setButton = () => { button.disabled = !privacyVerified || !token || busy; };
  const reject = message => { throw new Error(message); };
  function anonymousKey(key) {
    if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
    try {
      const part = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(part)).role === "anon";
    } catch { return false; }
  }
  async function request(path, options = {}) {
    const headers = { apikey: PUBLIC_KEY, ...options.headers };
    if (PUBLIC_KEY.startsWith("eyJ")) headers.Authorization = "Bearer " + PUBLIC_KEY;
    return fetch(BASE + path, { ...options, headers, credentials: "omit", cache: "no-store",
      referrerPolicy: "no-referrer", signal: AbortSignal.timeout(25000) });
  }
  // A consulta nunca solicita WhatsApp real: limit=0 testa o privilégio sem retornar registros.
  async function checkPrivacy() {
    const r = await request("/rest/v1/contribuicoes?select=whatsapp&limit=0");
    if (![400,401,403].includes(r.status)) return false;
    const data = await r.json().catch(() => null);
    return data?.code === "42501";
  }
  function photoPath(value) {
    try {
      const u = new URL(value);
      const prefix = "/storage/v1/object/public/fotos-comunidade/";
      const path = u.pathname.slice(prefix.length);
      if (u.origin === BASE && u.pathname.startsWith(prefix) && /^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(path) && !u.username && !u.password) return path;
    } catch {}
    return null;
  }
  async function signedPhoto(value) {
    const path = photoPath(value);
    if (!path) return null;
    const r = await request("/storage/v1/object/sign/fotos-comunidade/" + path, {
      method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({expiresIn:3600})
    });
    if (!r.ok) return null;
    const data = await r.json();
    const url = new URL("/storage/v1" + data.signedURL, BASE);
    return url.origin === BASE && url.pathname === "/storage/v1/object/sign/fotos-comunidade/" + path ? url.href : null;
  }
  async function loadGallery() {
    const r = await request("/rest/v1/contribuicoes?select=id,nome,descricao,foto_url,criado_em&status=eq.approved&order=criado_em.desc&limit=60");
    if (!r.ok) reject("A galeria não pôde ser carregada.");
    const rows = await r.json();
    if (!Array.isArray(rows)) reject("A galeria não pôde ser carregada.");
    const photos = await Promise.all(rows.map(async row => {
      try { return {row,url:await signedPhoto(row.foto_url)}; } catch { return {row,url:null}; }
    }));
    for (const [target,message] of [[gallery,galleryStatus],[acervo,publico]]) {
      if (!target || !message) continue;
      const fragment = document.createDocumentFragment();
      let count = 0;
      for (const {row,url} of photos) {
        if (!url) continue;
        const figure = document.createElement("figure");
        const image = document.createElement("img");
        image.src = url; image.alt = "Fotografia enviada ao memorial"; image.loading = "lazy"; image.referrerPolicy = "no-referrer";
        const caption = document.createElement("figcaption");
        caption.textContent = String(row.descricao || "").slice(0,1000) + "\nEnviada por: " + String(row.nome || "").slice(0,120);
        const enlarge = document.createElement("button");
        enlarge.type = "button"; enlarge.className = "photo-enlarge"; enlarge.setAttribute("data-enlarge", ""); enlarge.setAttribute("aria-label", "Ampliar fotografia da comunidade");
        enlarge.append(image); figure.append(enlarge,caption); fragment.append(figure); count++;
      }
      target.replaceChildren(fragment);
      message.textContent = count ? "Fotografias aprovadas da comunidade." : rows.length ? "Não foi possível carregar as fotografias neste momento." : "Ainda não há fotografias da comunidade aprovadas.";
    }
  }
  function resetCaptcha() {
    token = ""; setButton();
    if (widget !== null && window.turnstile) window.turnstile.reset(widget);
  }
  async function cleanPhoto(file) {
    if (!file || !["image/jpeg","image/png","image/webp"].includes(file.type) || !file.size || file.size > 5242880) reject("Escolha uma foto JPG, PNG ou WEBP de até 5 MB.");
    const bmp = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bmp.width*scale)); canvas.height = Math.max(1, Math.round(bmp.height*scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(bmp,0,0,canvas.width,canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve,"image/jpeg",0.9));
      if (!blob || !blob.size || blob.size > 5242880) reject("Não foi possível preparar a fotografia.");
      return new File([blob], "fotografia.jpg", {type:"image/jpeg"});
    } finally { bmp.close(); }
  }
  if (form && fields && button && status) form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !privacyVerified || !token || !form.reportValidity()) return;
    const data = new FormData(form);
    const digits = String(data.get("whatsapp") || "").replace(/\D/g,"");
    if (digits.length < 10 || digits.length > 13) { setStatus("Informe um WhatsApp válido, com DDD."); return; }
    if (String(data.get("nome") || "").trim().length < 2 || String(data.get("descricao") || "").trim().length < 5) { setStatus("Preencha seu nome e a descrição."); return; }
    if (data.get("consentimento") !== "sim") return;
    busy = true; submissionStatus = true; setButton(); setStatus("Preparando e enviando sua fotografia…");
    try {
      data.set("whatsapp", digits);
      data.set("foto", await cleanPhoto(data.get("foto")));
      data.set("captcha", token);
      data.delete("cf-turnstile-response");
      if (!token) reject("A verificação expirou. Conclua-a novamente.");
      const r = await request("/functions/v1/enviar-contribuicao", {method:"POST", body:data});
      const result = await r.json().catch(() => null);
      if (r.status === 403) reject("Verificação de segurança recusada. Confirme o CAPTCHA novamente.");
      if (r.status === 400) reject("O servidor recusou os dados ou o arquivo. Confira os campos e tente novamente.");
      if (r.status === 503) reject("O serviço de envio está temporariamente indisponível.");
      if (!r.ok || result?.sucesso !== true) reject("Não foi possível confirmar o envio. Entre em contato com o administrador antes de enviar novamente.");
      form.reset();
      setStatus("Fotografia recebida com sucesso! Aguarde a aprovação do administrador para aparecer no acervo.");
    } catch (error) {
      setStatus(error instanceof Error && ["Escolha uma foto JPG, PNG ou WEBP de até 5 MB.","Não foi possível preparar a fotografia.","A verificação expirou. Conclua-a novamente.","Não foi possível confirmar o envio. Entre em contato com o administrador antes de enviar novamente.","Verificação de segurança recusada. Confirme o CAPTCHA novamente.","O servidor recusou os dados ou o arquivo. Confira os campos e tente novamente.","O serviço de envio está temporariamente indisponível."].includes(error.message) ? error.message : "Não foi possível confirmar o envio. Entre em contato com o administrador antes de enviar novamente.");
    } finally { busy = false; resetCaptcha(); }
  });
  function startCaptcha() {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => {
      try {
        widget = window.turnstile.render("#contribution-captcha", {
          sitekey:SITE_KEY, language:"pt-br", "response-field":false, size:"flexible", "refresh-expired":"auto", "refresh-timeout":"auto",
          callback:value => { token = value; setButton(); if (!submissionStatus) setStatus("Verificação concluída. Você pode enviar sua foto."); },
          "expired-callback":() => { token = ""; setButton(); if (!submissionStatus) setStatus("Verificação expirada. Aguarde uma nova verificação."); },
          "error-callback":() => { token = ""; setButton(); if (!submissionStatus) setStatus("Verificação indisponível. Recarregue a página para tentar novamente."); }
        });
        fields.disabled = false;
      } catch { setStatus("Verificação indisponível. Tente novamente mais tarde."); }
    };
    script.onerror = () => setStatus("Não foi possível carregar a verificação de segurança.");
    document.head.append(script);
  }
  async function init() {
    if (!anonymousKey(PUBLIC_KEY)) return;
    loadGallery().catch(() => {
      if (galleryStatus) galleryStatus.textContent = "Galeria temporariamente indisponível.";
      if (publico) publico.textContent = "Galeria temporariamente indisponível.";
    });
    if (!form || !fields || !button || !status) return;
    try {
      privacyVerified = await checkPrivacy();
      if (!privacyVerified) reject("A proteção do WhatsApp precisa ser verificada antes de liberar envios.");
      setStatus("Complete os campos e a verificação de segurança.");
      startCaptcha();
    } catch {
      privacyVerified = false; setButton(); fields.disabled = true;
      setStatus("Envios temporariamente indisponíveis. A proteção dos dados ainda precisa ser confirmada.");
    }
  }
  init();
})();