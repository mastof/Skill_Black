// Recebe o email, escolhe o cupom e envia. Sem dependências, Node 20 ou mais novo.
// Rodar: node --env-file=servidor/.env servidor/cupom-email.js
//
// POST /cupom  { email, marketing, site }
// GET e POST /sair?id=...  cancela novidades
//
// Os cupons de campanha.json precisam existir no checkout, com o mesmo valor e prazo.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { createHmac } = require("node:crypto");
const Oferta = require("../scripts/oferta.js");

const HORA = 3600000;
const CONVITE = "Resgate uma oferta especial!";
const reais = (v) => (Number.isInteger(v) ? `R$ ${v.toLocaleString("pt-BR")}` : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
const dia = (d) => new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function limparEmail(valor) {
  const email = typeof valor === "string" ? valor.trim().toLowerCase() : "";
  return email.length <= 254 && /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;.]{2,}$/.test(email) ? email : null;
}

function montarEmail(campanha, cupom, sairUrl) {
  const cheio = Math.round((cupom.desconto + cupom.precoFinal) * 100) / 100; // preço sem o cupom
  const linhas = [
    `Seu cupom para ${campanha.produto} chegou.`,
    `De ${reais(cheio)} por ${reais(cupom.precoFinal)}. Vale até ${dia(campanha.cupomAte)}.`,
    ...(campanha.brinde ? [`Brinde: ${campanha.brinde}.`] : []),
  ];
  const e = escapar;
  const pct = Math.floor((cupom.desconto / cheio) * 100 + 1e-9);
  return {
    assunto: CONVITE,
    texto: `${CONVITE}\n\n${linhas.join("\n")}\n\nCódigo: ${cupom.codigo}\nComprar: ${campanha.compraUrl}\n\n` +
      `Você recebeu este email porque pediu o cupom em nossa página.\nPrivacidade: ${campanha.privacidadeUrl}\nNão quero novidades: ${sairUrl}`,
    html: `<!DOCTYPE html><html lang="pt-BR"><body style="margin:0;padding:32px 16px;background:#c9ee55;font-family:Arial,sans-serif;color:#1a2204">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto;background:#fffdf4;border-radius:24px"><tr><td style="padding:32px">
<p style="margin:0 0 24px;font-size:16px;font-weight:bold">${e(campanha.loja)}</p>
<p style="margin:0;font-size:30px;line-height:36px;font-weight:bold">${CONVITE}</p>
<p style="margin:12px 0 24px;font-size:16px;line-height:24px">${e(linhas[0])} Vale até ${e(dia(campanha.cupomAte))}.</p>
<p style="margin:0;text-align:center;font-size:20px;line-height:28px;color:#6d7655"><s>${e(reais(cheio))}</s> <span style="display:inline-block;margin-left:8px;padding:4px 12px;border-radius:8px;background:#d8401f;color:#fff;font-size:14px;line-height:20px;font-weight:bold">${pct}% off</span></p>
<p style="margin:0 0 24px;text-align:center;font-size:56px;line-height:64px;font-weight:bold">${e(reais(cupom.precoFinal))}</p>${campanha.brinde ? `
<p style="margin:0 0 24px;padding:12px 16px;border-radius:12px;background:#fff3c9;color:#4a3500;font-size:16px;line-height:24px"><b>+ Brinde:</b> ${e(campanha.brinde)}</p>` : ""}
<p style="margin:0 0 24px;padding:20px;border:2px dashed #1a2204;border-radius:16px;text-align:center;font-size:24px;font-weight:bold;letter-spacing:2px">${e(cupom.codigo)}</p>
<a href="${e(campanha.compraUrl)}" style="display:block;padding:16px;border-radius:32px;background:#d8401f;color:#fff;text-align:center;text-decoration:none;font-size:18px;font-weight:bold">Usar meu cupom</a>
<p style="margin:24px 0 0;font-size:13px;line-height:20px;color:#4b5532">Você recebeu este email porque pediu o cupom em nossa página. <a href="${e(campanha.privacidadeUrl)}" style="color:#4b5532">Privacidade</a>. <a href="${e(sairUrl)}" style="color:#4b5532">Não quero novidades</a>.</p>
</td></tr></table></body></html>`,
  };
}

// enviar({ para, assunto, texto, html, chave }) precisa rejeitar quando o envio falhar.
function criarServidor({ campanha, enviar, arquivo, segredo, origem, urlPublica, proxy = false, simulado = false, agora = Date.now }) {
  if (!segredo || segredo.length < 16) throw new Error("SEGREDO precisa de pelo menos 16 caracteres");
  Oferta.calcularChances(campanha.cupons); // recusa lista vazia ou peso inválido
  for (const campo of ["captacaoAte", "cupomAte"]) {
    if (Number.isNaN(Date.parse(campanha[campo]))) throw new Error(`${campo} inválida em campanha.json`);
  }
  const idDe = (email) => createHmac("sha256", segredo).update(email).digest("hex").slice(0, 32);
  const contatos = new Map();
  if (fs.existsSync(arquivo)) {
    for (const linha of fs.readFileSync(arquivo, "utf8").split("\n").filter(Boolean)) {
      const r = JSON.parse(linha);
      contatos.set(r.id, { ...contatos.get(r.id), ...r });
    }
  }
  const gravar = (r) => {
    contatos.set(r.id, { ...contatos.get(r.id), ...r });
    fs.appendFileSync(arquivo, JSON.stringify(r) + "\n");
  };

  const usos = new Map(), enviando = new Set();
  function excedeu(chave, limite, janela) {
    const t = agora();
    if (usos.size > 20000) for (const [k, v] of usos) if (v.at(-1) < t - 24 * HORA) usos.delete(k);
    const recentes = (usos.get(chave) || []).filter((x) => x > t - janela);
    if (recentes.length >= limite) return true;
    usos.set(chave, [...recentes, t]);
    return false;
  }

  async function pedirCupom(corpo, ip) {
    if (agora() > Date.parse(campanha.captacaoAte)) return [410, { erro: "Esta campanha já terminou." }];
    if (corpo.site) return [200, { ok: true }]; // robô caiu na isca
    const email = limparEmail(corpo.email);
    if (!email) return [400, { erro: "Confira o email digitado." }];
    const id = idDe(email);
    if (excedeu("ip:" + ip, 10, HORA) || enviando.has(id) || excedeu("email:" + id, 3, 24 * HORA)) {
      return [429, { erro: "Muitos pedidos. Tente de novo mais tarde." }];
    }
    enviando.add(id);
    try {
      // O mesmo email recebe sempre o mesmo cupom.
      const anterior = contatos.get(id);
      const cupom = campanha.cupons.find((c) => c.codigo === anterior?.cupom)
        || campanha.cupons[Oferta.girarRoleta(campanha.cupons)];
      await enviar({ para: email, ...montarEmail(campanha, cupom, `${urlPublica}/sair?id=${id}`), chave: `${id}-${agora()}` });
      const em = new Date(agora()).toISOString();
      gravar({ id, email, cupom: cupom.codigo, em, ...(corpo.marketing === true && { marketing: true, marketingEm: em }) });
      return [200, { ok: true, ...(simulado && { simulado: true }) }];
    } catch (erro) {
      console.error("Falha no envio:", erro.message);
      return [502, { erro: "O envio falhou. Tente de novo em instantes." }];
    } finally {
      enviando.delete(id);
    }
  }

  function ler(req) {
    return new Promise((ok, falha) => {
      let corpo = "";
      req.setEncoding("utf8");
      req.on("data", (p) => { corpo += p; if (corpo.length > 4096) { falha(new Error("Corpo grande demais")); req.destroy(); } });
      req.on("end", () => ok(corpo));
      req.on("error", falha);
    });
  }

  return http.createServer(async (req, res) => {
    const responder = (codigo, corpo, tipo = "application/json") => {
      res.writeHead(codigo, {
        "Content-Type": `${tipo}; charset=utf-8`, "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": origem, "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin",
      });
      res.end(typeof corpo === "string" ? corpo : JSON.stringify(corpo));
    };
    try {
      const url = new URL(req.url, "http://local");
      if (req.method === "OPTIONS") return responder(204, "");
      if (url.pathname === "/cupom" && req.method === "POST") {
        // Exigir JSON obriga o navegador a passar pela checagem de origem.
        if (!req.headers["content-type"]?.startsWith("application/json")) return responder(415, { erro: "Envie JSON." });
        let corpo;
        try { corpo = JSON.parse(await ler(req)); } catch { return responder(400, { erro: "Pedido inválido." }); }
        const ip = (proxy && req.headers["x-forwarded-for"]?.split(",").at(-1).trim()) || req.socket.remoteAddress;
        return responder(...await pedirCupom(corpo ?? {}, ip));
      }
      if (url.pathname === "/sair") {
        const id = url.searchParams.get("id") || "";
        if (!contatos.has(id)) return responder(404, "Link inválido.", "text/plain");
        // Só o POST cancela, porque filtros de email abrem links sozinhos.
        if (req.method === "POST") {
          gravar({ id, marketing: false, saiuEm: new Date(agora()).toISOString() });
          return responder(200, "Pronto. Você não vai receber novidades.", "text/plain");
        }
        return responder(200, `<!DOCTYPE html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><title>Cancelar novidades</title><body style="font-family:system-ui;max-width:420px;margin:64px auto;padding:0 16px"><h1>Cancelar novidades</h1><form method="post" action="/sair?id=${id}"><button style="padding:12px 24px;font-size:16px">Não quero mais receber</button></form>`, "text/html");
      }
      responder(404, { erro: "Não encontrado." });
    } catch (erro) {
      console.error(erro);
      if (!res.headersSent) responder(500, { erro: "O envio falhou. Tente de novo em instantes." });
    }
  });
}

async function enviarResend({ para, assunto, texto, html, chave }) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": chave },
    body: JSON.stringify({ from: process.env.REMETENTE, to: [para], subject: assunto, text: texto, html }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`Resend respondeu ${r.status}`);
}

function simularEnvio({ assunto, html, chave }) {
  const pasta = path.join(__dirname, "enviados");
  fs.mkdirSync(pasta, { recursive: true });
  const nome = path.join(pasta, `${chave}.html`);
  fs.writeFileSync(nome, html);
  console.log(`Simulado: ${assunto} em ${nome}`);
}

module.exports = { criarServidor, montarEmail, limparEmail };

if (require.main === module) {
  const e = process.env, simulado = e.SIMULAR === "1";
  const faltam = ["SEGREDO", "SITE_ORIGEM", "URL_PUBLICA", ...(simulado ? [] : ["RESEND_API_KEY", "REMETENTE"])].filter((k) => !e[k]);
  if (faltam.length) {
    console.error(`Preencha no .env: ${faltam.join(", ")}`);
    process.exit(1);
  }
  const campanha = JSON.parse(fs.readFileSync(path.join(__dirname, "campanha.json"), "utf8"));
  criarServidor({
    campanha, simulado, enviar: simulado ? async (m) => simularEnvio(m) : enviarResend,
    arquivo: path.join(__dirname, "contatos.jsonl"), segredo: e.SEGREDO, origem: e.SITE_ORIGEM, urlPublica: e.URL_PUBLICA, proxy: e.PROXY === "1",
  }).listen(Number(e.PORTA) || 8787, () => console.log(`Cupom por email na porta ${Number(e.PORTA) || 8787}${simulado ? " (simulação)" : ""}`));
}
