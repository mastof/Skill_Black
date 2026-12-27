// Regras de oferta baseadas em dados reais. Funciona no Node e no navegador.
// Em produção, execute no servidor e envie só o resultado para a página.
(function (raiz) {
  const DIA = 24 * 60 * 60 * 1000;

  function data(valor, nome) {
    const ms = new Date(valor).getTime();
    if (Number.isNaN(ms)) throw new TypeError(`${nome} inválida: ${valor}`);
    return ms;
  }

  // historico: [{ desde: "2026-11-01T00:00:00-03:00", preco: 49.9 }, ...]
  // Libera o "de" só se ele não passar do menor preço vigente na janela
  // anterior ao início da promoção, e se o histórico cobrir a janela inteira.
  function validarPrecoDe({ historico, precoDe, precoPor, inicioPromo, dias = 30 }) {
    const inicio = data(inicioPromo, "inicioPromo");
    const janela = inicio - dias * DIA;
    const antes = historico
      .map((h) => ({ desde: data(h.desde, "desde"), preco: h.preco }))
      .filter((h) => h.desde < inicio)
      .sort((a, b) => a.desde - b.desde);

    if (!antes.length || antes[0].desde > janela) {
      return { valido: false, motivo: `Histórico não cobre os ${dias} dias anteriores` };
    }
    const vigentes = antes.filter((h, i) => {
      const fim = i + 1 < antes.length ? antes[i + 1].desde : inicio;
      return fim > janela;
    });
    const referencia = Math.min(...vigentes.map((h) => h.preco));

    if (precoDe > referencia) {
      return { valido: false, referencia, motivo: "Preço 'de' acima do menor preço praticado" };
    }
    if (precoPor >= precoDe) {
      return { valido: false, referencia, motivo: "Não há desconto" };
    }
    return {
      valido: true,
      referencia,
      descontoPct: Math.floor((1 - precoPor / precoDe) * 100),
    };
  }

  // fim: data fixa da campanha, igual para todos. agora: hora do servidor.
  function tempoRestante(fim, agora) {
    const ms = Math.max(0, data(fim, "fim") - data(agora, "agora"));
    const s = Math.floor(ms / 1000);
    const dois = (n) => String(n).padStart(2, "0");
    const dias = Math.floor(s / 86400);
    const horas = dois(Math.floor((s % 86400) / 3600));
    const minutos = dois(Math.floor((s % 3600) / 60));
    const segundos = dois(s % 60);
    return {
      ativo: ms > 0,
      dias, horas, minutos, segundos,
      texto: `${dias ? dias + "d " : ""}${horas}:${minutos}:${segundos}`,
    };
  }

  // Fase da campanha, para o texto apertar perto do fim. Segue a data real.
  function fasePrazo(fim, agora) {
    const horas = (data(fim, "fim") - data(agora, "agora")) / 3600000;
    if (horas <= 0) return { nome: "encerrada", texto: "Oferta encerrada" };
    if (horas <= 1) return { nome: "ultimaHora", texto: "Última hora" };
    if (horas <= 24) return { nome: "ultimoDia", texto: `Últimas ${Math.ceil(horas)} horas` };
    if (horas <= 72) return { nome: "reta", texto: `Últimos ${Math.ceil(horas / 24)} dias` };
    return { nome: "aberta", texto: "" };
  }

  // O que o cliente perde se deixar para depois do prazo. Só existe quando o preço
  // sobe mesmo ou quando um bônus sai mesmo da oferta. bonus: quantos saem.
  function custoDeEsperar({ precoAgora, precoDepois, bonus = 0 }) {
    const diferenca = Math.round((precoDepois - precoAgora) * 100) / 100;
    if (!(diferenca > 0) && !(bonus > 0)) return null;
    const valor = Number.isInteger(diferenca) ? diferenca.toLocaleString("pt-BR") : diferenca.toLocaleString("pt-BR", { minimumFractionDigits: 2 });
    const partes = [
      ...(diferenca > 0 ? [`R$\u00a0${valor} a mais`] : []),
      ...(bonus > 0 ? [`${bonus === 1 ? "1 bônus" : `${bonus} bônus`} a menos`] : []),
    ];
    return { diferenca: Math.max(0, diferenca), bonus, texto: `Deixar para depois custa ${partes.join(" e ")}.` };
  }

  // Passos que liberam a oferta especial. ids: todos os passos. feitos: os cumpridos.
  function progresso(ids, feitos) {
    const n = ids.filter((id) => feitos.includes(id)).length, faltam = ids.length - n;
    return {
      feitos: n, total: ids.length, pct: ids.length ? (n / ids.length) * 100 : 0, completo: ids.length > 0 && !faltam,
      texto: faltam === 1 ? "Falta 1 passo para liberar uma oferta especial." : `Faltam ${faltam} passos para liberar uma oferta especial.`,
    };
  }

  function rotuloEstoque({ vendidos, total }) {
    if (!(total > 0) || vendidos < 0 || vendidos > total) {
      throw new RangeError("vendidos e total inconsistentes");
    }
    const restam = total - vendidos;
    const pct = (vendidos / total) * 100;
    let texto = `${vendidos} de ${total} vendidas`;
    if (restam === 0) texto = "Esgotado";
    else if (vendidos === 0) texto = "Novidade";
    else if (pct >= 85) texto = restam === 1 ? "Resta 1 unidade" : `Restam ${restam} unidades`;
    return { texto, pct };
  }

  // premios: [{ nome: "5% OFF", peso: 6 }, ...]. O lojista escolhe qualquer
  // peso positivo, e a chance de cada prêmio é o peso dividido pela soma.
  function calcularChances(premios) {
    if (!premios.length || premios.some((p) => !(Number.isFinite(p.peso) && p.peso > 0))) {
      throw new RangeError("Cada prêmio precisa de um peso maior que zero");
    }
    const soma = premios.reduce((t, p) => t + p.peso, 0);
    return premios.map((p) => ({ ...p, chance: (p.peso / soma) * 100 }));
  }

  // Parte do valor que o lojista quer receber e chega ao desconto, sempre em
  // reais inteiros. descontoFixo substitui o cálculo por precoVenda.
  // margem: quanto o preço final pode variar para cima e para baixo.
  // precoAtual: preço já anunciado na página. O cupom nunca passa dele.
  // precoCheio precisa ser o preço que vale fora da oferta.
  function calcularDesconto({ precoCheio, precoVenda, descontoFixo, margem = 0, precoAtual }) {
    const centavos = (v) => Math.round(v * 100);
    const cheio = centavos(precoCheio);
    const alvo = descontoFixo == null ? centavos(precoVenda) : cheio - centavos(descontoFixo);
    const folga = centavos(margem);
    const teto = precoAtual == null ? Infinity : centavos(precoAtual);
    const menor = alvo - folga, maior = Math.min(alvo + folga, teto);
    if (!(folga >= 0 && menor > 0 && menor <= maior && maior < cheio)) {
      throw new RangeError("O preço final, com a margem, precisa ficar entre zero e o preço cheio");
    }
    let min = Math.ceil((cheio - maior) / 100), max = Math.floor((cheio - menor) / 100);
    if (min > max) min = max; // nenhum inteiro na faixa: arredonda o desconto para baixo
    if (min < 1 || cheio - min * 100 > teto) {
      throw new RangeError("Ajuste o preço cheio para o desconto dar um número inteiro");
    }
    const desconto = (min + max) / 2, final = (d) => (cheio - Math.round(d * 100)) / 100;
    return {
      desconto, precoFinal: final(desconto),
      descontoPct: Math.floor((desconto * 10000) / cheio),
      menorPreco: final(max), maiorPreco: final(min),
      menorDesconto: min, maiorDesconto: max,
    };
  }

  // Oito casas de mesma chance, espalhadas por igual na faixa da margem.
  // Sem margem, todas são iguais. Com margem, a média é o meio da faixa.
  // codigos: { "55": "VOLTA55" }, do desconto para o cupom criado no checkout.
  const ORDEM = [0, 4, 1, 5, 2, 6, 3, 7]; // alterna valor baixo e alto
  function casasDeDesconto(opcoes) {
    const f = calcularDesconto(opcoes);
    return ORDEM.map((k) => {
      const desconto = f.menorDesconto + Math.round((k * (f.maiorDesconto - f.menorDesconto)) / 7);
      return {
        desconto, precoFinal: Math.round((opcoes.precoCheio - desconto) * 100) / 100,
        peso: 1, codigo: opcoes.codigos?.[desconto],
      };
    });
  }

  // Casas que a roleta desenha. Com margem, são as mesmas do sorteio.
  // Sem margem, a oferta é a maior casa e todo giro cai nela (vence: true). As
  // outras são menores e só ilustram, por isso a página avisa antes do giro.
  const PARTES = [0.2, 0.5, 0.1, 0.7, 1, 0.05, 0.3, 0.4];
  function casasDaRoleta(opcoes) {
    const casas = casasDeDesconto(opcoes), maior = casas[0];
    if (casas.some((c) => c.desconto !== maior.desconto)) return casas;
    const passo = maior.desconto >= 40 ? 5 : 1;
    return PARTES.map((parte) => {
      if (parte === 1) return { ...maior, vence: true };
      const valor = Math.round((maior.desconto * parte) / passo) * passo;
      return { desconto: Math.max(1, Math.min(maior.desconto - 1, valor)), peso: 1 };
    });
  }

  // Separa um pacote em produto principal e bônus.
  // item: { nome, detalhe, bonus, precoAvulso, avulsoUrl }
  // modo, escolha do vendedor para os bônus:
  //   "junto"     sempre incluídos, sem valor avulso
  //   "separado"  incluídos e também à venda sozinhos. O valor só aparece com precoAvulso e avulsoUrl
  //   "prazo"     só para quem compra até o fim da oferta. Depois saem do pacote
  // principal: { precoAvulso, avulsoUrl } do produto sem os bônus. Com ele e todos os
  // bônus à venda sozinhos, totalAvulso é o preço de comprar tudo separado.
  function separarPacote(itens, { modo = "junto", principal, ativa = true } = {}) {
    if (!["junto", "separado", "prazo"].includes(modo)) throw new Error('O modo do bônus precisa ser "junto", "separado" ou "prazo"');
    const valorDe = (i) => (modo === "separado" && i?.avulsoUrl && i.precoAvulso > 0 ? i.precoAvulso : null);
    const lista = itens.map((i) => ({ ...i, valor: valorDe(i) }));
    const bonus = modo === "prazo" && !ativa ? [] : lista.filter((i) => i.bonus);
    const partes = [valorDe(principal), ...bonus.map((i) => i.valor)];
    return {
      principais: lista.filter((i) => !i.bonus), bonus,
      totalAvulso: bonus.length && partes.every(Boolean) ? Math.round(partes.reduce((t, v) => t + v, 0) * 100) / 100 : null,
    };
  }

  function sorteioSeguro() {
    return raiz.crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  }

  function girarRoleta(premios, sortear = sorteioSeguro) {
    const lista = calcularChances(premios);
    let alvo = sortear() * 100;
    for (let i = 0; i < lista.length; i++) {
      alvo -= lista[i].chance;
      if (alvo < 0) return i;
    }
    return lista.length - 1;
  }

  // Transforma pedidos reais em avisos. Só entram pedidos pagos, recentes e
  // não cancelados. O nome aparece apenas se o cliente autorizou.
  // pedido: { nome, cidade, pagoEm, cancelado, descontoPct, autorizaNome }
  function avisosDePedidos({ pedidos, agora, horas = 24 }) {
    const hoje = data(agora, "agora");
    return pedidos
      .filter((p) => p.pagoEm && !p.cancelado)
      .map((p) => ({ ...p, idade: hoje - data(p.pagoEm, "pagoEm") }))
      .filter((p) => p.idade >= 0 && p.idade <= horas * 3600000)
      .sort((a, b) => a.idade - b.idade)
      .map((p) => {
        const partes = (p.nome || "").trim().split(/\s+/).filter(Boolean);
        let quem = "Alguém";
        if (p.autorizaNome && partes.length) {
          quem = partes[0] + (partes.length > 1 ? ` ${partes.at(-1)[0].toUpperCase()}.` : "");
        }
        if (p.cidade) quem += ` de ${p.cidade}`;
        const min = Math.max(1, Math.floor(p.idade / 60000));
        const h = Math.floor(min / 60);
        return {
          texto: p.descontoPct > 0
            ? `${quem} aproveitou ${p.descontoPct}% de desconto`
            : `${quem} comprou sem cupom`,
          quando: h ? `há ${h} h` : `há ${min} min`,
        };
      });
  }

  const api = {
    validarPrecoDe, tempoRestante, rotuloEstoque, fasePrazo, custoDeEsperar, progresso,
    calcularChances, girarRoleta, calcularDesconto, casasDeDesconto, casasDaRoleta, separarPacote, avisosDePedidos,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.Oferta = api;
})(globalThis);
