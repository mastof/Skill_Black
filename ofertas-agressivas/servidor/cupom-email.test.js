const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { criarServidor, montarEmail, limparEmail } = require("./cupom-email.js");

const campanha = {
  loja: "Loja <teste>", produto: "o curso", compraUrl: "https://loja.test/#preco", privacidadeUrl: "https://loja.test/p",
  captacaoAte: "2027-01-03T23:59:59-03:00", cupomAte: "2027-01-10T23:59:59-03:00",
  cupons: [45, 50, 55].map((v) => ({ codigo: "C" + v, desconto: v, precoFinal: 100 - v, peso: 1 })),
};

async function subir(t, extra = {}) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "cupom-")), arquivo = path.join(pasta, "contatos.jsonl");
  const enviados = [];
  const opcoes = {
    campanha, arquivo, segredo: "segredo-de-teste-123", origem: "https://loja.test", urlPublica: "https://api.test",
    agora: () => Date.parse("2026-12-28T12:00:00-03:00"), enviar: async (m) => { enviados.push(m); }, ...extra,
  };
  const s = criarServidor(opcoes);
  await new Promise((ok) => s.listen(0, ok));
  t.after(() => { s.close(); fs.rmSync(pasta, { recursive: true }); });
  const base = `http://127.0.0.1:${s.address().port}`;
  const pedir = (corpo) => fetch(base + "/cupom", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  const linhas = () => (fs.existsSync(arquivo) ? fs.readFileSync(arquivo, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : []);
  return { base, pedir, enviados, linhas, opcoes };
}

test("valida o email", () => {
  assert.equal(limparEmail("  Ana@Loja.COM "), "ana@loja.com");
  for (const ruim of ["", "ana", "ana@loja", "a@b.com,c@d.com", "ana @loja.com", null, {}]) assert.equal(limparEmail(ruim), null);
});

test("email mostra código, preço final e prazo, com texto escapado", () => {
  const m = montarEmail(campanha, campanha.cupons[1], "https://api.test/sair?id=1");
  for (const corpo of [m.texto, m.html]) {
    assert.match(corpo, /C50/);
    assert.match(corpo, /10\/01\/2027/);
    assert.match(corpo, /R\$\s50\b/);
  }
  assert.ok(!m.html.includes("<teste>"));
  // O convite não diz o valor do cupom.
  const m45 = montarEmail(campanha, campanha.cupons[0], "https://api.test/sair?id=1");
  assert.equal(m45.assunto, "Resgate uma oferta especial!");
  for (const corpo of [m45.texto, m45.html]) assert.doesNotMatch(corpo, /R\$\s45\b/);
});

test("envia o cupom e guarda o contato, com novidades só se a pessoa marcar", async (t) => {
  const s = await subir(t);
  const r = await s.pedir({ email: "ana@loja.com" });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("access-control-allow-origin"), "https://loja.test");
  assert.equal(s.enviados[0].para, "ana@loja.com");
  assert.equal(s.linhas()[0].marketing, undefined);
  await s.pedir({ email: "bia@loja.com", marketing: true });
  assert.equal(s.linhas()[1].marketing, true);
});

test("o mesmo email recebe o mesmo cupom, inclusive depois de reiniciar", async (t) => {
  const codigo = (m) => m.texto.match(/Código: (\S+)/)[1];
  const s = await subir(t);
  for (let i = 0; i < 3; i++) assert.equal((await s.pedir({ email: "ana@loja.com" })).status, 200);
  assert.equal(new Set(s.enviados.map(codigo)).size, 1);
  assert.equal((await s.pedir({ email: "ana@loja.com" })).status, 429);
  const outro = criarServidor(s.opcoes);
  await new Promise((ok) => outro.listen(0, ok));
  t.after(() => outro.close());
  await fetch(`http://127.0.0.1:${outro.address().port}/cupom`, { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"email":"ana@loja.com"}' });
  assert.equal(s.enviados.length, 4);
  assert.equal(codigo(s.enviados[3]), codigo(s.enviados[0]));
});

test("recusa email inválido, robô, excesso e campanha encerrada", async (t) => {
  const s = await subir(t);
  assert.equal((await s.pedir({ email: "ana" })).status, 400);
  assert.equal((await s.pedir(null)).status, 400);
  assert.equal((await s.pedir({ email: "robo@loja.com", site: "x" })).status, 200);
  assert.equal(s.enviados.length, 0);
  for (let i = 0; i < 10; i++) await s.pedir({ email: `p${i}@loja.com` });
  assert.equal((await s.pedir({ email: "p10@loja.com" })).status, 429);
  const fim = await subir(t, { agora: () => Date.parse("2027-01-04T00:00:00-03:00") });
  assert.equal((await fim.pedir({ email: "ana@loja.com" })).status, 410);
});

test("falha do provedor aparece como erro e não grava contato", async (t) => {
  const s = await subir(t, { enviar: async () => { throw new Error("fora do ar"); } });
  assert.equal((await s.pedir({ email: "ana@loja.com" })).status, 502);
  assert.equal(s.linhas().length, 0);
});

test("cancelar novidades exige o clique no botão", async (t) => {
  const s = await subir(t);
  await s.pedir({ email: "ana@loja.com", marketing: true });
  const link = s.base + "/sair?id=" + s.linhas()[0].id;
  assert.equal((await fetch(link)).status, 200);
  assert.equal(s.linhas().length, 1);
  assert.equal((await fetch(link, { method: "POST" })).status, 200);
  assert.equal(s.linhas()[1].marketing, false);
  assert.equal((await fetch(s.base + "/sair?id=x")).status, 404);
});
