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
  if (!form || !fields || !button || !status || !gallery || !galleryStatus) return;
  let token = "", widget = null, busy = false, privacyVerified = false, submissionStatus = false, galleryRows = [];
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
  function photoURL(value) {
    try {
      const u = new URL(value);
      return u.origin === BASE && u.pathname.startsWith("/storage/v1/object/public/fotos-comunidade/") && !u.username && !u.password ? u.href : null;
    } catch { return null; }
  }
  async function loadGallery() {
    const r = await request("/rest/v1/contribuicoes?select=id,nome,descricao,foto_url,criado_em&order=criado_em.desc&limit=60");
    if (!r.ok) reject("A galeria não pôde ser carregada.");
    const rows = await r.json();
    if (!Array.isArray(rows)) reject("A galeria não pôde ser carregada.");
    galleryRows = rows;
    const fragment = document.createDocumentFragment();
    let count = 0;
    for (const row of rows) {
      const url = photoURL(row.foto_url);
      if (!url) continue;
      const figure = document.createElement("figure");
      const image = document.createElement("img");
      image.src = url;
      image.alt = "Fotografia enviada ao memorial";
      image.loading = "lazy";
      image.referrerPolicy = "no-referrer";
      const caption = document.createElement("figcaption");
      caption.textContent = String(row.descricao || "").slice(0,1000) + "\nEnviada por: " + String(row.nome || "").slice(0,120);
      const enlarge = document.createElement("button");
      enlarge.type = "button"; enlarge.className = "photo-enlarge"; enlarge.setAttribute("data-enlarge", ""); enlarge.setAttribute("aria-label", "Ampliar fotografia da comunidade");
      enlarge.append(image);
      figure.append(enlarge, caption);
      fragment.append(figure);
      count++;
    }
    gallery.replaceChildren(fragment);
    galleryStatus.textContent = count ? "Fotografias mais recentes da comunidade." : "Ainda não há fotografias publicadas.";
    return rows;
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
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !privacyVerified || !token || !form.reportValidity()) return;
    const data = new FormData(form);
    const digits = String(data.get("whatsapp") || "").replace(/\D/g,"");
    if (digits.length < 10 || digits.length > 13) { setStatus("Informe um WhatsApp válido, com DDD."); return; }
    if (String(data.get("nome") || "").trim().length < 2 || !String(data.get("descricao") || "").trim()) { setStatus("Preencha seu nome e a descrição."); return; }
    if (data.get("consentimento") !== "sim") return;
    busy = true; submissionStatus = true; setButton(); setStatus("Preparando e enviando sua fotografia…");
    const before = new Set(galleryRows.map(row => String(row.id)));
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
      if (!r.ok || !result || result.erro || result.success === false || result.sucesso === false) reject("Não foi possível confirmar o envio. Verifique a galeria antes de tentar novamente.");
      setStatus("O servidor respondeu. Conferindo a publicação na galeria…");
      let published = false;
      const nome = String(data.get("nome") || "").trim();
      const descricao = String(data.get("descricao") || "").trim();
      for (let i=0; i<3; i++) {
        if (i) await new Promise(resolve => setTimeout(resolve, 1500));
        try {
          const rows = await loadGallery();
          published = rows.some(row => !before.has(String(row.id)) && String(row.nome || "").trim() === nome && String(row.descricao || "").trim() === descricao && photoURL(row.foto_url));
          if (published) break;
        } catch { galleryStatus.textContent = "Não foi possível atualizar a galeria neste momento."; }
      }
      if (published) {
        form.reset();
        setStatus("Fotografia publicada na galeria. Obrigado por contribuir com a memória da comunidade!");
      } else {
        setStatus("O servidor respondeu, mas a fotografia ainda não apareceu na galeria. Não envie novamente até conferir a publicação.");
      }
    } catch (error) {
      setStatus(error instanceof Error && ["Escolha uma foto JPG, PNG ou WEBP de até 5 MB.","Não foi possível preparar a fotografia.","A verificação expirou. Conclua-a novamente.","Não foi possível confirmar o envio. Verifique a galeria antes de tentar novamente.","Verificação de segurança recusada. Confirme o CAPTCHA novamente.","O servidor recusou os dados ou o arquivo. Confira os campos e tente novamente.","O serviço de envio está temporariamente indisponível."].includes(error.message) ? error.message : "Não foi possível confirmar o envio. Verifique a galeria antes de tentar novamente.");
    } finally { busy = false; resetCaptcha(); }
  });
  function startCaptcha() {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => {
      try {
        widget = window.turnstile.render("#contribution-captcha", {
          sitekey:SITE_KEY, language:"pt-br", "response-field":false, size:"flexible",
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
    try {
      privacyVerified = await checkPrivacy();
      if (!privacyVerified) reject("A proteção do WhatsApp precisa ser verificada antes de liberar envios.");
      await loadGallery();
      setStatus("Complete os campos e a verificação de segurança.");
      startCaptcha();
    } catch {
      privacyVerified = false; setButton();
      fields.disabled = true;
      setStatus("Envios temporariamente indisponíveis. A proteção dos dados ainda precisa ser confirmada.");
      galleryStatus.textContent = "Galeria temporariamente indisponível.";
    }
  }
  init();
})();