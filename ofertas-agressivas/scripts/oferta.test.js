const test = require("node:test");
const assert = require("node:assert/strict");
const o = require("./oferta.js");

const inicioPromo = "2026-12-27T00:00:00-03:00";

test("bloqueia preço inflado pouco antes da promoção", () => {
  const r = o.validarPrecoDe({
    historico: [
      { desde: "2026-10-01T00:00:00-03:00", preco: 9.99 },
      { desde: "2026-12-26T00:00:00-03:00", preco: 49.9 },
    ],
    precoDe: 49.9, precoPor: 9.99, inicioPromo,
  });
  assert.equal(r.valido, false);
  assert.equal(r.referencia, 9.99);
});

test("aceita preço praticado por mais de 30 dias", () => {
  const r = o.validarPrecoDe({
    historico: [{ desde: "2026-11-01T00:00:00-03:00", preco: 49.9 }],
    precoDe: 49.9, precoPor: 29.9, inicioPromo,
  });
  assert.equal(r.valido, true);
  assert.equal(r.descontoPct, 40);
});

test("recusa histórico curto ou vazio", () => {
  const base = { precoDe: 49.9, precoPor: 29.9, inicioPromo };
  assert.equal(o.validarPrecoDe({ ...base, historico: [] }).valido, false);
  assert.equal(o.validarPrecoDe({
    ...base, historico: [{ desde: "2026-12-20T00:00:00-03:00", preco: 49.9 }],
  }).valido, false);
});

test("timer conta até a data fixa e para em zero", () => {
  const fim = "2026-12-27T22:00:00-03:00";
  assert.equal(o.tempoRestante(fim, "2026-12-27T20:58:57-03:00").texto, "01:01:03");
  assert.equal(o.tempoRestante(fim, "2026-12-25T20:58:57-03:00").texto, "2d 01:01:03");
  const depois = o.tempoRestante(fim, "2026-12-28T00:00:00-03:00");
  assert.equal(depois.ativo, false);
  assert.equal(depois.texto, "00:00:00");
});

test("rótulo de estoque acompanha as vendas", () => {
  assert.deepEqual(o.rotuloEstoque({ vendidos: 0, total: 50 }), { texto: "Novidade", pct: 0 });
  assert.equal(o.rotuloEstoque({ vendidos: 37, total: 50 }).texto, "37 de 50 vendidas");
  assert.equal(o.rotuloEstoque({ vendidos: 49, total: 50 }).texto, "Resta 1 unidade");
  assert.equal(o.rotuloEstoque({ vendidos: 50, total: 50 }).texto, "Esgotado");
  assert.throws(() => o.rotuloEstoque({ vendidos: 51, total: 50 }), RangeError);
});

test("roleta segue os pesos escolhidos pelo lojista", () => {
  const premios = [{ nome: "5%", peso: 12 }, { nome: "10%", peso: 6 }, { nome: "20%", peso: 2 }];
  assert.deepEqual(o.calcularChances(premios).map((p) => p.chance), [60, 30, 10]);
  const n = 100000;
  const total = [0, 0, 0];
  for (let i = 0; i < n; i++) total[o.girarRoleta(premios)]++;
  [60, 30, 10].forEach((c, i) => assert.ok(Math.abs((total[i] / n) * 100 - c) < 1));
  assert.throws(() => o.girarRoleta([{ nome: "x", peso: 0 }]), RangeError);
  assert.throws(() => o.girarRoleta([]), RangeError);
});

test("avisos usam só pedidos pagos, recentes e respeitam a autorização do nome", () => {
  const agora = "2026-12-27T12:00:00-03:00";
  const avisos = o.avisosDePedidos({
    agora,
    pedidos: [
      { nome: "Marina Souza", cidade: "Recife", pagoEm: "2026-12-27T11:48:00-03:00", descontoPct: 10, autorizaNome: true },
      { nome: "Caio Prado", cidade: "Natal", pagoEm: "2026-12-27T09:00:00-03:00", descontoPct: 0, autorizaNome: false },
      { nome: "Cancelado", pagoEm: "2026-12-27T11:00:00-03:00", cancelado: true, autorizaNome: true },
      { nome: "Sem pagamento", autorizaNome: true },
      { nome: "Antigo", pagoEm: "2026-12-20T11:00:00-03:00", autorizaNome: true },
    ],
  });
  assert.deepEqual(avisos, [
    { texto: "Marina S. de Recife aproveitou 10% de desconto", quando: "há 12 min" },
    { texto: "Alguém de Natal comprou sem cupom", quando: "há 3 h" },
  ]);
  assert.deepEqual(o.avisosDePedidos({ pedidos: [], agora }), []);
});

test("desconto vem do valor fixado ou do preço que o lojista quer receber", () => {
  const a = o.calcularDesconto({ precoCheio: 99.99, precoVenda: 19.99 });
  assert.deepEqual([a.desconto, a.precoFinal, a.descontoPct], [80, 19.99, 80]);
  assert.equal(o.calcularDesconto({ precoCheio: 197, precoVenda: 47, descontoFixo: 100 }).precoFinal, 97);
  for (const ruim of [{ precoVenda: 50 }, { descontoFixo: 60 }, {}]) {
    assert.throws(() => o.calcularDesconto({ precoCheio: 50, ...ruim }), RangeError);
  }
});

test("desconto é sempre inteiro", () => {
  const a = o.calcularDesconto({ precoCheio: 99.95, precoVenda: 19.99 });
  assert.deepEqual([a.desconto, a.precoFinal], [79, 20.95]);
  // O arredondamento não pode deixar o cupom pior que o preço da página.
  assert.throws(() => o.calcularDesconto({ precoCheio: 99.95, precoVenda: 19.99, precoAtual: 19.99 }), RangeError);
  for (const margem of [0, 1, 2.5, 5, 7, 20]) {
    for (const c of o.casasDeDesconto({ precoCheio: 149.9, precoVenda: 59.9, margem })) {
      assert.ok(Number.isInteger(c.desconto));
      assert.ok(Math.abs(c.precoFinal - 59.9) <= margem + 1e-9);
    }
  }
});

test("margem varia o preço final em volta do valor desejado", () => {
  const base = { precoCheio: 100, precoVenda: 50, margem: 5 };
  const casas = o.casasDeDesconto(base), finais = casas.map((c) => c.precoFinal);
  assert.deepEqual([...finais].sort(), [45, 46, 48, 49, 51, 52, 54, 55]);
  assert.equal(finais.reduce((s, v) => s + v, 0) / 8, 50);
  casas.forEach((c) => assert.equal(c.desconto + c.precoFinal, 100));
  assert.ok(o.casasDeDesconto({ ...base, margem: 0 }).every((c) => c.precoFinal === 50));
  assert.equal(o.casasDeDesconto({ ...base, codigos: { 55: "VOLTA55" } }).find((c) => c.desconto === 55).codigo, "VOLTA55");
});

test("margem não passa do preço anunciado nem do preço cheio", () => {
  const f = o.calcularDesconto({ precoCheio: 100, precoVenda: 50, margem: 5, precoAtual: 50 });
  assert.deepEqual([f.menorPreco, f.maiorPreco], [45, 50]);
  for (const ruim of [{ precoVenda: 97 }, { precoVenda: 4 }, { precoVenda: 50, margem: -1 }]) {
    assert.throws(() => o.calcularDesconto({ precoCheio: 100, margem: 5, ...ruim }), RangeError);
  }
});

const principal = { precoAvulso: 57.9, avulsoUrl: "https://loja.test/aulas" };
const pacote = [{ nome: "Videoaulas" }, { nome: "Apostilas", bonus: true, precoAvulso: 42.1, avulsoUrl: "https://loja.test/apostilas" }];

test("bônus separado mostra valor só com o item à venda sozinho", () => {
  const com = o.separarPacote(pacote, { modo: "separado", principal });
  assert.equal(com.bonus[0].valor, 42.1);
  assert.equal(com.principais.length, 1);
  assert.equal(com.totalAvulso, 100);
  const semLink = [pacote[0], { ...pacote[1], avulsoUrl: "" }];
  assert.equal(o.separarPacote(semLink, { modo: "separado", principal }).bonus[0].valor, null);
  assert.equal(o.separarPacote(semLink, { modo: "separado", principal }).totalAvulso, null);
  assert.equal(o.separarPacote(pacote, { modo: "separado" }).totalAvulso, null);
});

test("bônus junto fica sempre, sem valor avulso", () => {
  const p = o.separarPacote(pacote, { modo: "junto", principal, ativa: false });
  assert.equal(p.bonus.length, 1);
  assert.equal(p.bonus[0].valor, null);
  assert.equal(p.totalAvulso, null);
});

test("bônus do prazo sai do pacote quando a oferta acaba", () => {
  assert.equal(o.separarPacote(pacote, { modo: "prazo", principal }).bonus.length, 1);
  assert.equal(o.separarPacote(pacote, { modo: "prazo", principal }).totalAvulso, null);
  const depois = o.separarPacote(pacote, { modo: "prazo", principal, ativa: false });
  assert.equal(depois.bonus.length, 0);
  assert.equal(depois.principais.length, 1);
  assert.throws(() => o.separarPacote(pacote, { modo: "outro" }));
});

test("sem margem, a roleta mostra valores variados e premia só o maior", () => {
  const casas = o.casasDaRoleta({ precoCheio: 99.99, precoVenda: 19.99 });
  assert.deepEqual(casas.map((c) => c.desconto), [15, 40, 10, 55, 80, 5, 25, 30]);
  for (const cheio of [21, 25, 60, 120, 1019]) {
    const lista = o.casasDaRoleta({ precoCheio: cheio, precoVenda: 19, codigos: { [cheio - 19]: "X" } });
    const vencedora = lista.filter((c) => c.vence);
    assert.equal(vencedora.length, 1);
    assert.equal(vencedora[0].codigo, "X");
    for (const c of lista) {
      assert.ok(Number.isInteger(c.desconto) && c.desconto >= 1);
      assert.ok(c.vence || c.desconto < vencedora[0].desconto);
    }
  }
  assert.ok(o.casasDaRoleta({ precoCheio: 100, precoVenda: 50, margem: 5 }).every((c) => !c.vence && c.precoFinal));
});

test("a fase aperta conforme a data real se aproxima", () => {
  const fim = "2027-01-03T23:59:59-03:00", em = (h) => new Date(new Date(fim).getTime() - h * 3600000);
  assert.deepEqual([100, 60, 5, 0.5, 0].map((h) => o.fasePrazo(fim, em(h)).nome), ["aberta", "reta", "ultimoDia", "ultimaHora", "encerrada"]);
  assert.equal(o.fasePrazo(fim, em(60)).texto, "Últimos 3 dias");
  assert.equal(o.fasePrazo(fim, em(4.2)).texto, "Últimas 5 horas");
});

test("custo de esperar só aparece quando há perda de verdade", () => {
  const c = o.custoDeEsperar({ precoAgora: 57.9, precoDepois: 100, bonus: 2 });
  assert.equal(c.diferenca, 42.1);
  assert.equal(c.texto, "Deixar para depois custa R$\u00a042,10 a mais e 2 bônus a menos.");
  assert.equal(o.custoDeEsperar({ precoAgora: 50, precoDepois: 60 }).texto, "Deixar para depois custa R$\u00a010 a mais.");
  assert.equal(o.custoDeEsperar({ precoAgora: 50, precoDepois: 50 }), null);
  assert.equal(o.custoDeEsperar({ precoAgora: 50, precoDepois: undefined }), null);
});

test("passos contam só os que existem", () => {
  assert.equal(o.progresso(["a", "b", "c"], ["a", "x"]).texto, "Faltam 2 passos para liberar uma oferta especial.");
  assert.equal(o.progresso(["a", "b"], ["a"]).texto, "Falta 1 passo para liberar uma oferta especial.");
  assert.ok(o.progresso(["a", "b"], ["b", "a"]).completo);
  assert.ok(!o.progresso([], []).completo);
});
