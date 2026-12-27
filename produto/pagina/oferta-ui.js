// Interface das ofertas. Depende de ../scripts/oferta.js.
// Uso: OfertaUI.iniciar({ demo, agora, fim, oferta, saida, captacao, pedidosUrl, checkoutUrl, parametroCupom })
//
// Atributos lidos na página:
//   data-timer                texto do contador      data-timer="relogio"  placas
//   data-prazo                data final por extenso
//   data-valor / data-depois  preço durante e depois da oferta
//   data-ativa / data-encerrada  aparece só durante ou só depois da oferta
//   data-estoque='{"vendidos":37,"total":120}'
//   data-cupom                aviso do cupom obtido
//   data-abrir-cupom          botão que abre o pop-up de saída. Vazio, recebe o convite padrão
//   data-preco                preço grande. Com cupom, o anterior riscado e a % acima
//   data-itens                produto e bônus, da lista em oferta.itens
//   data-bonus                trecho que fala de um bônus. Some com ele no modo "prazo"
//   data-captacao             recebe o formulário que envia o cupom por email
//   data-comprar              botão que leva ao checkout
//   data-relampago            faixa "Oferta relâmpago" com contador e barra de vendas
//   data-barra="a, b"         barra de compra fixa, escondida enquanto a ou b estão na tela
//   data-barra-preco          preço dentro da barra
//   data-surge / data-frase   animações de rolagem
//   data-perda                quanto custa deixar para depois. Some sem perda real
//   data-missoes              passos que liberam o pop-up de saída, da lista ganchos.missoes
//   data-missao="id"          clicar ou digitar aqui cumpre o passo
//   data-missao-ver="id"      aparecer na tela cumpre o passo
//
// ganchos: { missoes?: [{ id, nome }], guardar?, lembrete?, aba? }. Sem ele, nada disso liga.
//   guardar   o cupom espera no navegador até o fim da oferta, e não só na sessão
//   lembrete  bilhete que fica no canto depois de fechar o pop-up sem resgatar
//   aba       o título da aba lembra a oferta quando a pessoa troca de aba
//   Os três valem true por padrão. Passe false para desligar.
(function () {
  const todos = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reais = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const curto = (v) => (Number.isInteger(v) ? `R$\u00a0${v.toLocaleString("pt-BR")}` : reais(v));
  const diaMes = (d) => new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  // Todo convite de cupom usa esta frase, sem dizer o valor. O valor aparece ao ganhar.
  const CONVITE = "Resgate uma oferta especial!";
  const CHAVE = "oferta-cupom:" + location.pathname, VISTA = "saida-vista:" + location.pathname, PASSOS = "oferta-passos:" + location.pathname;

  function el(tag, props = {}, ...filhos) {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...filhos);
    return e;
  }
  function svg(tag, atributos = {}, texto) {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
    if (texto) e.textContent = texto;
    return e;
  }

  // Data de exemplo: 23h59 de daqui a alguns dias. Em produção use data fixa.
  function fimDeExemplo(dias) {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    d.setHours(23, 59, 59, 0);
    return d.toISOString();
  }

  /* Efeitos */
  // Confete em uma camada acima do pop-up. Não aparece para quem reduz movimento.
  function confete() {
    if (calmo || !HTMLElement.prototype.showPopover) return;
    const tela = el("canvas", { className: "confete", popover: "manual" });
    tela.setAttribute("aria-hidden", "true");
    document.body.append(tela);
    tela.showPopover();
    const L = (tela.width = innerWidth), A = (tela.height = innerHeight), x = tela.getContext("2d");
    const estilo = getComputedStyle(document.documentElement);
    const cores = ["--cor", "--f0", "--destaque", "--f1", "--f3"].map((v) => estilo.getPropertyValue(v).trim()).filter(Boolean);
    const forca = Math.min(1, A / 900 + 0.2);
    const papeis = Array.from({ length: L < 600 ? 90 : 170 }, (_, i) => {
      const lado = i % 2 ? 1 : -1, abre = 0.25 + Math.random() * 0.75;
      return {
        x: lado > 0 ? -10 : L + 10, y: A * 0.72, vx: lado * abre * Math.min(L, 1100) * 0.95, vy: -(700 + Math.random() * 750) * forca,
        giro: Math.random() * 6, vGiro: (Math.random() - 0.5) * 14, l: 7 + Math.random() * 7, a: 10 + Math.random() * 8,
        cor: cores[i % cores.length], redondo: i % 5 === 0,
      };
    });
    const inicio = performance.now();
    let antes = inicio;
    requestAnimationFrame(function quadro(t) {
      const dt = Math.max(0, Math.min(0.04, (t - antes) / 1000)), idade = (t - inicio) / 1000;
      antes = t;
      x.clearRect(0, 0, L, A);
      x.globalAlpha = Math.max(0, Math.min(1, (3.4 - idade) / 0.8));
      for (const p of papeis) {
        p.vx *= 1 - 1.1 * dt;
        p.vy = Math.min(p.vy + 1250 * dt, 330);
        p.x += p.vx * dt; p.y += p.vy * dt; p.giro += p.vGiro * dt;
        x.save();
        x.translate(p.x, p.y); x.rotate(p.giro); x.scale(1, Math.cos(p.giro * 1.7)); // vira no ar
        x.fillStyle = p.cor;
        if (p.redondo) { x.beginPath(); x.arc(0, 0, p.l / 2, 0, 7); x.fill(); } else x.fillRect(-p.l / 2, -p.a / 2, p.l, p.a);
        x.restore();
      }
      if (idade < 3.4) requestAnimationFrame(quadro); else tela.remove();
    });
  }

  /* Preço e prazo */
  function montarRelogio(e, t) {
    e.setAttribute("role", "timer");
    e.dataset.timer = "relogio";
    e.replaceChildren(...["dias", "horas", "minutos", "segundos"].map((nome) =>
      el("span", { className: "placa" }, el("b", { textContent: t ? String(t[nome]).padStart(2, "0") : "" }), el("small", { textContent: nome }))));
    return e;
  }
  function iniciarPrazo(c) {
    const base = c.agora ? new Date(c.agora).getTime() : Date.now();
    const inicio = performance.now();
    const fim = new Date(c.fim);
    todos("[data-prazo]").forEach((e) => {
      e.textContent = diaMes(fim);
    });
    todos('[data-timer="relogio"]').forEach((e) => montarRelogio(e));
    let estado;
    function atualizar() {
      const t = Oferta.tempoRestante(c.fim, base + performance.now() - inicio);
      todos("[data-timer]").forEach((e) => {
        if (e.dataset.timer !== "relogio") return void (e.textContent = t.texto);
        [t.dias, t.horas, t.minutos, t.segundos].forEach((v, i) => {
          const b = e.children[i].firstChild, novo = String(v).padStart(2, "0");
          if (b.textContent === novo) return;
          b.textContent = novo;
          if (!calmo) b.animate(
            [{ transform: "rotateX(70deg)", opacity: 0.4 }, { transform: "none", opacity: 1 }],
            { duration: 260, easing: "cubic-bezier(.22,1,.36,1)" });
        });
      });
      if (estado !== t.ativo) {
        estado = t.ativo;
        todos("[data-valor]").forEach((e) => {
          const valor = t.ativo || !e.dataset.depois ? e.dataset.valor : e.dataset.depois;
          e.textContent = reais(Number(valor));
        });
        todos("[data-ativa]").forEach((e) => (e.hidden = !t.ativo));
        todos("[data-encerrada]").forEach((e) => (e.hidden = t.ativo));
        pintarPreco(t.ativo);
      }
      const fase = Oferta.fasePrazo(c.fim, base + performance.now() - inicio);
      document.body.dataset.fase = fase.nome;
      todos("[data-fase-texto]").forEach((e) => { const novo = fase.texto || e.dataset.faseTexto; if (e.textContent !== novo) e.textContent = novo; });
      if (!t.ativo) clearInterval(ciclo);
    }
    const ciclo = setInterval(atualizar, 1000);
    atualizar();
  }

  /* Bloco de preço */
  // Preço anterior riscado, % de desconto e preço atual grande.
  // riscado: { valor, rotulo? }. Sem ele, mostra só o preço atual.
  function blocoPreco(precoFinal, riscado) {
    const [inteiro, resto] = reais(precoFinal).replace(/^R\$\s/, "").split(",");
    const linha = el("p", { className: "ancora" });
    if (riscado?.valor > precoFinal) {
      const antes = el("s", { textContent: curto(riscado.valor) });
      antes.setAttribute("aria-label", `De ${curto(riscado.valor)}`);
      if (riscado.rotulo) linha.append(riscado.rotulo);
      linha.append(antes, el("em", { textContent: `${Math.floor((1 - precoFinal / riscado.valor) * 100 + 1e-9)}% off` }));
    }
    return [linha, el("p", { className: "grande" }, el("small", { textContent: "R$ " }), resto === "00" ? inteiro : `${inteiro},${resto}`)];
  }
  let pintarPreco = () => {};
  // Três preços:
  //   1. riscado na página: precoOriginal, se o histórico comprovar que já foi cobrado,
  //      ou a soma de comprar o produto e os bônus separados
  //   2. grande na página: precoPagina, o que o checkout cobra sem cupom
  //   3. grande no pop-up de saída: o preço com o cupom, com o 2 riscado
  // relampago: { precoDepois, vendidos?, total? } põe a faixa com contador no cartão.
  //   No fim do prazo, a página passa a cobrar precoDepois por checkoutUrlDepois.
  //   vendidos e total vêm do seu sistema e mostram a barra de vendas.
  // modoBonus: "junto" (padrão), "separado" ou "prazo". Veja separarPacote em scripts/oferta.js.
  // oferta: { precoPagina, precoOriginal?, relampago?, inicio?, historico?, modoBonus?, principal?, itens }
  function iniciarOferta(c) {
    const f = c.oferta;
    if (!f) return;
    const pacote = (ativa) => Oferta.separarPacote(f.itens || [], { modo: f.modoBonus, principal: f.principal, ativa });
    const p = pacote(true);
    if (c.checkoutUrl && f.modoBonus === "separado" && !p.totalAvulso) {
      throw new Error("Bônus separado pede precoAvulso e avulsoUrl no principal e em cada bônus");
    }
    if (c.checkoutUrl && f.modoBonus === "prazo" && !c.checkoutUrlDepois) {
      throw new Error("Bônus só no prazo pede checkoutUrlDepois, com a venda sem os bônus");
    }
    const cobrado = Boolean(f.historico?.length) && Oferta.validarPrecoDe({
      historico: f.historico, precoDe: f.precoOriginal, precoPor: f.precoPagina, inicioPromo: f.inicio }).valido;
    const original = cobrado ? { valor: f.precoOriginal } : p.totalAvulso ? { valor: p.totalAvulso, rotulo: "Separado" } : null;
    const raio = f.relampago;
    if (raio && c.checkoutUrl && !c.checkoutUrlDepois) throw new Error("Oferta relâmpago pede checkoutUrlDepois, com o preço que vale após o prazo");
    todos("[data-relampago]").forEach((e) => {
      e.hidden = !raio;
      if (!raio) return;
      const simbolo = svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
      simbolo.append(svg("path", { d: "M13.5 1.5 4 13.6h6.2L9 22.5l10.5-13h-6.7z", fill: "currentColor" }));
      const relogio = el("span");
      const rotulo = el("span", { textContent: "Oferta relâmpago" });
      rotulo.dataset.faseTexto = "Oferta relâmpago"; // perto do fim vira "Últimas 5 horas"
      e.replaceChildren(el("p", {}, simbolo, rotulo), montarRelogio(relogio));
      if (raio.total) {
        const barra = el("div", { className: "vendas" });
        barra.dataset.estoque = JSON.stringify({ vendidos: raio.vendidos, total: raio.total });
        e.append(barra);
      }
    });
    pintarPreco = (ativa) => {
      const g = ativa ? guardado() : null, agora = ativa || !raio ? f.precoPagina : raio.precoDepois;
      todos("[data-relampago]").forEach((e) => (e.hidden = !raio || !ativa));
      todos("[data-preco]").forEach((e) => e.replaceChildren(...(g?.precoFinal
        ? blocoPreco(g.precoFinal, { valor: f.precoPagina }) : blocoPreco(agora, original))));
      todos("[data-barra-preco]").forEach((e) => {
        const antes = g?.precoFinal ? f.precoPagina : original?.valor > agora ? original.valor : null;
        e.replaceChildren(...(antes ? [el("s", { textContent: curto(antes) }), " "] : []), el("b", { textContent: curto(g?.precoFinal || agora) }),
          el("small", { textContent: g?.precoFinal ? "com seu cupom" : "pagamento único" }));
      });
      const { principais, bonus } = pacote(ativa);
      const perda = ativa && raio && Oferta.custoDeEsperar({ precoAgora: g?.precoFinal || agora, precoDepois: raio.precoDepois, bonus: f.modoBonus === "prazo" ? bonus.length : 0 });
      todos("[data-perda]").forEach((e) => { e.hidden = !perda; e.textContent = perda ? perda.texto : ""; });
      todos("[data-bonus]").forEach((e) => (e.hidden = !bonus.length));
      todos("[data-itens]").forEach((e) => {
        e.replaceChildren(...principais.map((i) => el("li", {}, el("span", {}, i.nome, i.detalhe ? `: ${i.detalhe}` : ""))),
          ...(f.modoBonus === "prazo" && bonus.length ? [el("li", { className: "so-prazo", textContent: `Só para quem compra até ${diaMes(c.fim)}` })] : []),
          ...bonus.map((i) => {
            const texto = el("span", {}, el("b", { textContent: `Bônus: ${i.nome}` }), i.detalhe ? `, ${i.detalhe}` : "");
            if (i.valor) texto.append(" (avulso: ", el("a", { href: i.avulsoUrl, textContent: curto(i.valor) }), ")");
            return el("li", { className: "bonus" }, texto);
          }),
          ...(g?.brinde ? [el("li", { className: "brinde" }, el("b", { textContent: `Brinde: ${g.brinde}` }))] : []));
      });
    };
  }

  // Barra de compra fixa: aparece depois da capa e some perto do cartão de preço.
  function iniciarBarra() {
    const barra = document.querySelector("[data-barra]");
    if (!barra) return;
    const vistos = new Set();
    const o = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target)));
      barra.classList.toggle("visivel", !vistos.size);
      barra.inert = Boolean(vistos.size);
    });
    todos(barra.dataset.barra).forEach((e) => o.observe(e));
  }

  function iniciarEstoque() {
    todos("[data-estoque]").forEach((e) => {
      const r = Oferta.rotuloEstoque(JSON.parse(e.dataset.estoque));
      const nivel = el("i");
      nivel.style.transform = `scaleX(${r.pct / 100})`;
      e.append(el("span", { className: "nivel" }, nivel), el("small", { textContent: r.texto }));
    });
  }

  /* Roleta */
  // Som curto feito no navegador. O visitante desliga no botão do pop-up.
  const SOM = "oferta-som";
  let audio = null, mudo = false;
  try { mudo = localStorage.getItem(SOM) === "0"; } catch { /* sem armazenamento */ }
  function nota(freq, dura = 0.03, volume = 0.05, espera = 0) {
    if (mudo) return;
    try {
      audio ||= new AudioContext();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + espera;
      o.type = "triangle"; o.frequency.value = freq;
      g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dura);
    } catch { /* navegador sem áudio */ }
  }
  function botaoDeSom() {
    const b = el("button", { className: "som", type: "button" });
    const pintar = () => {
      b.setAttribute("aria-label", mudo ? "Ligar o som" : "Desligar o som");
      b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="${mudo ? "m17 10 4 4m0-4-4 4" : "M17 9a4 4 0 0 1 0 6"}"/></svg>`;
    };
    b.onclick = () => { mudo = !mudo; try { localStorage.setItem(SOM, mudo ? "0" : "1"); } catch { /* vale só agora */ } pintar(); nota(660); };
    pintar();
    return b;
  }

  // As fatias são proporcionais aos pesos, para o desenho não contradizer o sorteio.
  // Para fatias iguais, repita os prêmios com o mesmo peso.
  // aoPuxar: chamado quando a pessoa arrasta o disco ou toca no centro.
  function desenharRoleta(alvo, premios, aoPuxar) {
    const lista = Oferta.calcularChances(premios), n = lista.length;
    const ponto = (pct, raio) => {
      const a = (pct / 100) * 2 * Math.PI - Math.PI / 2;
      return [Math.cos(a) * raio, Math.sin(a) * raio].map((v) => v.toFixed(2)).join(" ");
    };
    const bola = (pct, raio, r, classe) => { const [cx, cy] = ponto(pct, raio).split(" "); return svg("circle", { cx, cy, r, class: classe }); };
    const cena = svg("svg", { viewBox: "-124 -134 248 258", class: "maquina", "aria-hidden": "true" });
    const disco = svg("g", { class: "disco" }), pinos = [];
    let soma = 0;
    lista.forEach((p, i) => {
      // Cores alternadas. A casa em que todo giro cai fica dourada: o destaque é verdadeiro.
      const cor = p.vence ? 0 : n % 2 && i === n - 1 && n > 1 ? 2 : i % 2 ? 3 : 1;
      const fatia = svg("g", { class: `casa c${cor}` });
      fatia.append(n === 1 ? svg("circle", { r: 98, class: "fatia" }) : svg("path", {
        class: "fatia",
        d: `M0 0L${ponto(soma, 98)}A98 98 0 ${p.chance > 50 ? 1 : 0} 1 ${ponto(soma + p.chance, 98)}Z`,
      }));
      // Fatia larga leva o texto deitado perto da borda. Fatia estreita, no sentido do raio.
      const meio = (soma + p.chance / 2) * 3.6, largo = p.chance >= 12, valor = /^R\$\s(\d[\d.]*)$/.exec(p.nome);
      const texto = svg("text", largo
        ? { class: "rotulo", "text-anchor": "middle", transform: `rotate(${meio})` }
        : { class: "rotulo", x: 86, y: 4, "text-anchor": "end", transform: `rotate(${meio - 90})` });
      if (largo && valor) {
        const cifra = svg("tspan", { x: 0, y: -71 }, "R$"), numero = svg("tspan", { x: 0, y: -47 }, valor[1]);
        cifra.style.fontSize = "10px"; numero.style.fontSize = `${Math.min(26, 74 / valor[1].length)}px`;
        texto.append(cifra, numero);
      } else {
        const linhas = largo && p.nome.length > 8 ? p.nome.split(" ") : [p.nome];
        const corpo = Math.min(14, 90 / Math.max(...linhas.map((l) => l.length)));
        texto.style.fontSize = `${corpo}px`;
        if (largo) texto.append(...linhas.map((l, k) => svg("tspan", { x: 0, y: -74 + k * corpo * 1.1 }, l)));
        else texto.textContent = p.nome;
      }
      fatia.append(texto);
      disco.append(fatia);
      pinos.push(soma * 3.6);
      soma += p.chance;
    });
    disco.append(...(n > 1 ? pinos.map((g) => bola(g / 3.6, 94, 2.4, "pino")) : []));
    const luzes = svg("g", { class: "luzes" });
    for (let i = 0; i < 24; i++) luzes.append(bola((i + 0.5) / 0.24, 109, 3.4, `lampada l${i % 2}`));
    const ponteiro = svg("g", { class: "ponteiro" });
    ponteiro.append(svg("path", { d: "M0 27-12.5 4A14 14 0 1 1 12.5 4Z" }), svg("circle", { cy: -2, r: 4.5 }));
    const suporte = svg("g", { transform: "translate(0 -114)" });
    suporte.append(ponteiro);
    cena.append(svg("circle", { r: 119, class: "aro" }), svg("circle", { r: 98, class: "fundo" }), disco, svg("circle", { r: 98, class: "friso" }), luzes, suporte);
    const miolo = el("span", { className: "miolo-roda", textContent: aoPuxar ? "Girar" : "" });
    miolo.setAttribute("aria-hidden", "true"); // o botão do pop-up faz o mesmo pelo teclado
    alvo.classList.remove("girando", "parou");
    alvo.replaceChildren(cena, miolo);

    let angulo = 0, ocupado = false;
    const pintar = (g) => { angulo = g; disco.setAttribute("transform", `rotate(${g.toFixed(3)})`); };
    // Pinos que passaram pelo ponteiro até o ângulo g.
    const batidas = (g) => (n > 1 ? pinos.reduce((t, p) => t + Math.floor((g + p) / 360), 0) : 0);
    const curva = (u) => { // arranca, atinge a velocidade máxima e freia aos poucos
      const a = 0.12, k = 3.4, total = a / 2 + (1 - a) / k;
      return (u < a ? (u * u) / (2 * a) : a / 2 + ((1 - a) / k) * (1 - ((1 - u) / (1 - a)) ** k)) / total;
    };

    if (aoPuxar) {
      let antes = null, andou = 0;
      const mira = (e) => { const r = cena.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height * 0.52, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
      alvo.classList.add("puxavel");
      alvo.onpointerdown = (e) => { if (ocupado || e.button) return; antes = mira(e); andou = 0; alvo.setPointerCapture(e.pointerId); };
      alvo.onpointermove = (e) => {
        if (antes === null) return;
        const agora = mira(e), d = ((agora - antes + 540) % 360) - 180;
        antes = agora; andou += Math.abs(d); pintar(angulo + d);
      };
      alvo.onpointercancel = () => { antes = null; };
      alvo.onpointerup = (e) => {
        if (antes === null) return;
        antes = null;
        const r = miolo.getBoundingClientRect(), noMiolo = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width / 2;
        if (andou > 12 || noMiolo) aoPuxar();
      };
    }
    const alvoDe = (i) => {
      const antes = lista.slice(0, i).reduce((s, p) => s + p.chance, 0);
      // Para perto do meio da fatia, sem fingir que quase caiu na vizinha.
      return (antes + lista[i].chance * (0.3 + Math.random() * 0.4)) * 3.6;
    };
    return {
      lista,
      destacar(i) {
        alvo.classList.remove("girando");
        alvo.classList.add("parou");
        disco.children[i].classList.add("ganha");
        if (aoPuxar) miolo.textContent = "";
        [523, 659, 784, 1047].forEach((f, k) => nota(f, 0.22, 0.06, k * 0.09));
      },
      // Mostra um resultado já sorteado, sem girar.
      fixar(i) { ocupado = true; pintar(-alvoDe(i)); alvo.classList.add("parou"); disco.children[i].classList.add("ganha"); miolo.textContent = ""; },
      girarAte(i) {
        alvo.classList.remove("parou");
        disco.querySelectorAll(".ganha").forEach((e) => e.classList.remove("ganha"));
        ocupado = true;
        const de = angulo, ate = Math.ceil(angulo / 360) * 360 + 7 * 360 - alvoDe(i), DURA = calmo ? 0 : 5600;
        if (!calmo) alvo.classList.add("girando");
        const inicio = performance.now();
        let batidasAntes = batidas(de), tique = 0, desvio = 0, quadroAntes = inicio, fim = false;
        const quadro = (agora) => {
          if (fim) return;
          const u = Math.min(1, Math.max(0, (agora - inicio) / DURA)), dt = Math.max(0, (agora - quadroAntes) / 1000);
          quadroAntes = agora;
          pintar(de + (ate - de) * curva(u));
          const b = batidas(angulo);
          desvio *= Math.exp(-13 * dt);
          if (b !== batidasAntes) {
            batidasAntes = b; desvio = -26;
            if (agora - tique > 45) { tique = agora; nota(1150 - 350 * u); }
          }
          ponteiro.setAttribute("transform", `rotate(${desvio.toFixed(2)})`);
          requestAnimationFrame(quadro);
        };
        if (!calmo) requestAnimationFrame(quadro);
        // O fim não depende da animação: vale também com a aba em segundo plano.
        return new Promise((ok) => setTimeout(() => { fim = true; pintar(ate); ponteiro.removeAttribute("transform"); ocupado = false; ok(); }, DURA));
      },
    };
  }

  /* Cupom de saída */
  let cofre = null; // localStorage com ganchos.guardar, sessionStorage sem ele
  function guardado() {
    try {
      const g = JSON.parse((cofre || sessionStorage).getItem(CHAVE));
      return g && (!g.ate || Date.parse(g.ate) > Date.now()) ? g : null;
    } catch { return null; }
  }
  function guardar(g) {
    try { (cofre || sessionStorage).setItem(CHAVE, JSON.stringify(g)); } catch { /* navegador sem armazenamento */ }
  }
  function mostrarCupom(cupom) {
    todos("[data-cupom]").forEach((e) => {
      e.hidden = !cupom;
      if (cupom) e.textContent = cupom.codigo
        ? `${CONVITE} Use o código ${cupom.codigo} no pagamento.`
        : "Oferta especial resgatada. Ela já está no preço.";
    });
  }
  function textoChances(premios) {
    const chances = new Map();
    Oferta.calcularChances(premios).forEach((p) => chances.set(p.nome, (chances.get(p.nome) || 0) + p.chance));
    return [...chances].map(([nome, chance]) =>
      `${nome}: ${chance.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`).join(". ") + ".";
  }
  const nomear = (casas) => casas.map((c) => ({ ...c, nome: curto(c.desconto) }));

  // Envelope com um bilhete de cupom que sobe ao abrir.
  function desenharEnvelope() {
    const caixa = el("div", { className: "envelope" });
    caixa.setAttribute("aria-hidden", "true");
    caixa.innerHTML = `<svg viewBox="0 0 420 188">
      <g class="env-traco"><path d="M48 74h34M30 98h40M338 58h38M352 84h42"/></g>
      <path class="env-fundo" d="M112 92 210 26l98 66v96H112z"/>
      <g class="env-bilhete"><path class="env-papel" d="M138 30h144a8 8 0 0 1 8 8v24a10 10 0 0 0 0 20v74H130V82a10 10 0 0 0 0-20V38a8 8 0 0 1 8-8z"/>
        <path class="env-picote" d="M150 72h120"/><circle class="env-furo" cx="196" cy="47" r="6"/><circle class="env-furo" cx="224" cy="59" r="6"/><path class="env-risco" d="m222 42-24 22"/>
        <path class="env-linha" d="M168 90h84"/></g>
      <path class="env-lado" d="M112 92l98 58 98-58v96H112z"/><path class="env-dobra" d="m112 188 82-48M308 188l-82-48"/>
    </svg>`;
    return caixa;
  }

  // Pop-up de saída. O lojista escolhe em saida.mecanica:
  //   "roleta"  gira uma roleta
  //   "cupom"   abre um cartão com o cupom
  //   "email"   pede o email e envia o cupom, com a configuração "captacao"
  // O desconto de "roleta" e "cupom" vem do preço:
  //   { precoCheio, precoVenda, codigos, margem?, descontoFixo?, precoAtual? }
  //   Sem margem, todo giro cai na maior casa e o pop-up avisa. Com margem, há sorteio.
  //   brinde: "nome", item extra só para quem resgata. Precisa ser entregue de verdade.
  // Ou de prêmios prontos: { premios } na roleta, { cupom: { nome, codigo } } no cartão.
  function iniciarSaida(c) {
    const s = c.saida;
    if (!s) return mostrarCupom(guardado());
    if (!["roleta", "cupom", "email"].includes(s.mecanica)) throw new Error('saida.mecanica precisa ser "roleta", "cupom" ou "email"');
    const porEmail = s.mecanica === "email", roleta = s.mecanica === "roleta";
    const calculado = !porEmail && !s.premios && !s.cupom;
    const conta = calculado && Oferta.calcularDesconto(s);
    const varia = calculado && conta.menorPreco < conta.maiorPreco;
    const premios = calculado ? nomear((roleta ? Oferta.casasDaRoleta : Oferta.casasDeDesconto)(s)) : s.premios || [{ ...s.cupom, peso: 1 }];
    const certa = premios.findIndex((p) => p.vence); // casa em que todo giro cai
    const sorteia = roleta ? certa < 0 : varia;
    // Sem código, o checkout cobraria o preço da página e não o prometido.
    if (calculado && premios.some((p) => p.precoFinal && !p.codigo && p.precoFinal !== s.precoAtual)) {
      throw new Error("Defina 'codigos' em saida. O painel gera um para cada desconto");
    }
    // Desconto calculado e email pertencem à oferta: acabam junto com ela.
    const acabou = () => (calculado || porEmail) && !Oferta.tempoRestante(c.fim, c.agora || Date.now()).ativo;
    // Cupom guardado de uma campanha com outros valores não vale mais.
    const velho = calculado && guardado();
    if (velho && !premios.some((p) => p.codigo === velho.codigo && p.precoFinal === velho.precoFinal)) {
      cofre.removeItem(CHAVE);
      pintarPreco(!acabou());
    }
    mostrarCupom(acabou() ? null : guardado());

    const titulo = el("h2", { id: "saida-titulo", tabIndex: -1, autofocus: true, textContent: s.titulo || (roleta ? "Antes de ir: gire a roleta" : CONVITE) });
    const resultado = el("p", { className: "resultado" });
    resultado.setAttribute("role", "status");
    const chamada = roleta ? "Girar a roleta" : "Abrir cupom";
    const acao = el("button", { className: "botao", textContent: chamada });
    const fechar = el("button", { className: "fechar", textContent: "×", onclick: () => d.close() });
    fechar.setAttribute("aria-label", "Fechar");
    const d = el("dialog", { className: "saida" }, fechar);
    // Na roleta, o disco fica em um painel próprio e continua à vista depois da vitória.
    const lado = roleta ? el("div", { className: "lado-jogo" }) : d;
    lado.append(titulo);
    d.setAttribute("aria-labelledby", "saida-titulo");

    let palco, bilhete;
    if (porEmail) {
      const area = el("div");
      montarCaptacao(area, c.captacao);
      d.classList.add("carta");
      titulo.before(desenharEnvelope());
      d.append(area);
    } else {
      if (roleta) {
        const area = el("div", { className: "roda" });
        palco = desenharRoleta(area, premios, () => { if (!acao.disabled) acao.click(); });
        d.classList.add("jogo");
        d.append(el("div", { className: "painel-roda" }, area, botaoDeSom()), lado);
        const texto = el("p", { textContent: CONVITE });
        // Sem este aviso, as casas menores prometeriam um sorteio que não existe.
        if (!sorteia) texto.append(el("br"), el("b", { textContent: "Todo giro cai na maior oferta da roleta." }));
        lado.append(texto);
        if (calculado) lado.append(montarRelogio(el("div", { className: "tijolos" }), Oferta.tempoRestante(c.fim, c.agora || Date.now())));
      } else {
        bilhete = el("div", { className: "bilhete" }, el("strong"), el("span"));
        d.append(el("p", { textContent: sorteia ? "Seu cupom é sorteado ao abrir." : "O mesmo cupom para todos os visitantes desta campanha." }), bilhete);
      }
      lado.append(resultado, acao);
      if (sorteia) lado.append(el("details", { className: "regras" }, el("summary", { textContent: "Regras e chances" }),
        el("p", { textContent: "Um cupom por pessoa. " + textoChances(premios) })));
    }
    document.body.append(d);

    // Pop-up de vitória, igual para a roleta e o cartão.
    function vitoria(g) {
      const nota = !g.codigo ? "O desconto já está no preço."
        : c.parametroCupom ? "O cupom já vai aplicado no pagamento." : `Use o código ${g.codigo} no pagamento.`;
      const comprar = el("button", { className: "botao", textContent: g.precoFinal ? `Garantir por ${curto(g.precoFinal)}` : "Usar meu cupom" });
      comprar.onclick = () => {
        d.close();
        const alvo = document.querySelector("[data-comprar]");
        if (!alvo) return;
        alvo.scrollIntoView({ block: "center" });
        if (g.precoFinal) alvo.click();
      };
      d.setAttribute("aria-labelledby", "vitoria-titulo");
      d.classList.add("ganhou");
      lado.replaceChildren(...(roleta ? [] : [fechar]), el("h2", { id: "vitoria-titulo", tabIndex: -1, textContent: `Você ganhou ${g.nome}${g.precoFinal ? " de desconto" : ""}` }),
        ...(g.precoFinal ? blocoPreco(g.precoFinal, { valor: s.precoAtual ?? s.precoCheio }) : []),
        ...(g.brinde ? [el("p", { className: "presente" }, el("b", { textContent: "+ Brinde: " }), g.brinde)] : []),
        ...(calculado ? [montarRelogio(el("div", { className: "tijolos" }), Oferta.tempoRestante(c.fim, c.agora || Date.now()))] : []),
        comprar, el("p", { className: "nota" }, `${nota} Você tem 7 dias para pedir reembolso.`));
      d.querySelector("h2").focus();
    }
    acao.onclick = async () => {
      acao.disabled = true;
      let cupom;
      try {
        // Em produção, o servidor sorteia, grava o resultado e devolve o índice.
        const i = certa >= 0 ? certa : s.sortear ? await s.sortear() : Oferta.girarRoleta(premios);
        cupom = premios[i];
        if (roleta) {
          acao.textContent = "Girando";
          await palco.girarAte(i);
          palco.destacar(i);
        } else {
          bilhete.firstChild.textContent = cupom.nome;
          bilhete.lastChild.textContent = cupom.codigo || "";
          d.classList.add("aberto");
        }
      } catch {
        resultado.textContent = "Algo falhou. Tente de novo.";
        acao.disabled = false;
        acao.textContent = chamada;
        return;
      }
      await new Promise((ok) => setTimeout(ok, calmo ? 0 : 1400));
      const g = { nome: cupom.nome, codigo: cupom.codigo, precoFinal: cupom.precoFinal, brinde: s.brinde, ...(calculado && { ate: c.fim }) };
      guardar(g);
      mostrarCupom(g);
      pintarPreco(true);
      vitoria(g);
      confete();
    };
    const abrir = (nome) => {
      if (d.open || acabou()) return;
      if (roleta && !s.titulo && !guardado()) titulo.textContent = typeof nome === "string" ? nome : "Antes de ir: gire a roleta";
      d.showModal();
      if (guardado() && !porEmail) {
        const i = premios.findIndex((p) => p.codigo === guardado().codigo && p.nome === guardado().nome);
        if (roleta && i >= 0 && !d.classList.contains("ganhou")) palco.fixar(i);
        vitoria(guardado());
      }
    };
    todos("[data-abrir-cupom]").forEach((b) => {
      b.onclick = abrir;
      if (!b.textContent.trim()) b.textContent = CONVITE;
    });
    if (c.previa) return abrir;
    if (c.ganchos && c.ganchos.lembrete !== false) iniciarLembrete(d, abrir, acabou);

    // Abre sozinho uma vez por sessão, quando a pessoa dá sinal de que vai sair.
    const sair = () => {
      if (guardado() || sessionStorage.getItem(VISTA) || document.querySelector("dialog[open]")) return;
      sessionStorage.setItem(VISTA, "1");
      abrir();
    };
    // Com mouse: ele deixou a janela pelo topo.
    document.documentElement.addEventListener("mouseleave", (e) => { if (e.clientY <= 0) sair(); });
    // Sem mouse: leu metade da página e voltou uma tela para cima.
    if (matchMedia("(hover: none)").matches) {
      let fundo = 0;
      addEventListener("scroll", () => {
        fundo = Math.max(fundo, scrollY);
        if (fundo > document.documentElement.scrollHeight / 2 && fundo - scrollY > innerHeight) sair();
      }, { passive: true });
    }
    return abrir;
  }

  /* Ganchos: só repetem o que já é verdade na oferta */
  function iniciarLembrete(d, abrir, acabou) {
    const b = el("button", { className: "lembrete", onclick: () => { b.classList.remove("visivel"); abrir("Gire a roleta"); } });
    document.body.append(b);
    const chamar = (texto) => {
      if (acabou()) return;
      b.textContent = texto;
      b.classList.add("visivel");
    };
    // O bilhete cobriria o cartão de compra: some enquanto o preço ou o botão está na tela.
    const perto = new Set();
    const o = new IntersectionObserver((es) => {
      es.forEach((e) => perto[e.isIntersecting ? "add" : "delete"](e.target));
      b.classList.toggle("perto", perto.size > 0);
    });
    todos("[data-preco], [data-comprar]").filter((e) => !e.closest("[data-barra]")).forEach((e) => o.observe(e));
    b.inert = true;
    new MutationObserver(() => { b.inert = !b.classList.contains("visivel"); }).observe(b, { attributeFilter: ["class"] });
    // Fechou sem resgatar: o convite espera no canto.
    d.addEventListener("close", () => { if (!guardado() && !d.classList.contains("foi")) chamar(CONVITE); });
    // Voltou outro dia: o cupom continua valendo até o fim.
    const g = guardado();
    if (g?.precoFinal && !sessionStorage.getItem(VISTA)) {
      sessionStorage.setItem(VISTA, "1");
      setTimeout(() => chamar(`Seu preço de ${curto(g.precoFinal)} ainda vale`), 1500);
    }
  }
  function iniciarAba(c) {
    const titulo = document.title;
    document.addEventListener("visibilitychange", () => {
      const agora = c.agora || Date.now(), t = Oferta.tempoRestante(c.fim, agora), g = guardado();
      if (!document.hidden || !t.ativo) return void (document.title = titulo);
      const falta = Oferta.fasePrazo(c.fim, agora).texto || `Faltam ${t.dias} dias`;
      const preco = g?.precoFinal || c.oferta?.precoPagina;
      document.title = preco ? `${falta} para levar por ${curto(preco)}` : falta;
    });
  }
  // Cada passo cumprido enche a barra. No fim, o convite abre o mesmo pop-up da saída.
  let cumprir = () => {};
  function iniciarMissoes(c, abrir) {
    const missoes = c.ganchos?.missoes || [], caixas = todos("[data-missoes]");
    if (!missoes.length || !abrir) return caixas.forEach((e) => (e.hidden = true));
    const ids = missoes.map((m) => m.id);
    let feitos = [];
    try { feitos = JSON.parse(sessionStorage.getItem(PASSOS)) || []; } catch { /* começa do zero */ }
    const pintar = () => {
      const p = Oferta.progresso(ids, feitos), g = guardado();
      caixas.forEach((e) => {
        const nivel = el("i"), topo = p.completo
          ? el("button", { className: "botao", textContent: g ? "Ver minha oferta especial" : CONVITE, onclick: () => abrir("Você liberou a roleta") })
          : el("p", { textContent: p.texto });
        nivel.style.transform = `scaleX(${Math.max(0.04, p.pct / 100)})`;
        e.classList.toggle("completo", p.completo);
        e.replaceChildren(topo, el("span", { className: "nivel" }, nivel),
          el("ol", {}, ...missoes.map((m) => {
            const li = el("li", { textContent: m.nome });
            if (feitos.includes(m.id)) { li.className = "feito"; li.append(el("span", { className: "so-leitor", textContent: " (feito)" })); }
            return li;
          })));
      });
    };
    cumprir = (id) => {
      if (!ids.includes(id) || feitos.includes(id)) return;
      feitos.push(id);
      try { sessionStorage.setItem(PASSOS, JSON.stringify(feitos)); } catch { /* segue só nesta visita */ }
      pintar();
    };
    caixas.forEach((e) => e.setAttribute("aria-live", "polite"));
    pintar();
    todos("[data-missao]").forEach((e) => ["click", "input"].forEach((tipo) => e.addEventListener(tipo, () => cumprir(e.dataset.missao))));
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { cumprir(e.target.dataset.missaoVer); o.unobserve(e.target); } }), { threshold: 0.5 });
    todos("[data-missao-ver]").forEach((e) => o.observe(e));
  }

  /* Cupom por email */
  // captacao: { url, precoCheio, precoVenda, margem?, descontoFixo?, cupomAte, privacidadeUrl }
  // O navegador só pede o envio. Quem escolhe e manda o cupom é servidor/cupom-email.js.
  function montarCaptacao(alvo, c) {
    if (!c) throw new Error("Defina 'captacao' para pedir o email");
    const f = Oferta.calcularDesconto(c), varia = f.menorPreco < f.maiorPreco;
    const ate = diaMes(c.cupomAte);
    const email = el("input", { type: "email", name: "email", required: true, maxLength: 254, autocomplete: "email", placeholder: "voce@email.com" });
    const novidades = el("input", { type: "checkbox", name: "marketing" });
    // Campo invisível: só robô preenche.
    const isca = el("input", { name: "site", tabIndex: -1, autocomplete: "off", className: "isca" });
    isca.setAttribute("aria-hidden", "true");
    const enviar = el("button", { className: "botao", textContent: "Enviar meu cupom" });
    const aviso = el("p", { className: "aviso-email" });
    aviso.setAttribute("role", "status");
    const uso = el("small", { textContent: `O cupom vale até ${ate}. Usamos seu email para enviá-lo. ` });
    if (c.privacidadeUrl) uso.append(el("a", { href: c.privacidadeUrl, textContent: "Política de privacidade" }));
    const form = el("form", { className: "captacao" },
      el("p", { textContent: varia ? "Diga para onde mandar seu cupom sorteado." : "Diga para onde mandar seu cupom." }),
      el("label", {}, "Seu email", email), isca, enviar, aviso,
      el("label", { className: "marcar" }, novidades, "Quero também novidades e ofertas (opcional)"), uso);
    if (varia) form.append(el("details", { className: "regras" }, el("summary", { textContent: "Regras e chances" }),
      el("p", { textContent: "Um cupom por email. " + textoChances(nomear(Oferta.casasDeDesconto(c))) })));
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!c.url) return void (aviso.textContent = "Modelo sem envio. Defina captacao.url para mandar o cupom.");
      enviar.disabled = true;
      enviar.textContent = "Enviando";
      try {
        const r = await fetch(c.url, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.value, marketing: novidades.checked, site: isca.value }),
        });
        const corpo = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(corpo.erro);
        sessionStorage.setItem(VISTA, "1");
        const feito = el("p", { className: "enviado", tabIndex: -1, textContent: corpo.simulado ? "Simulação concluída" : "Cupom a caminho" });
        form.replaceChildren(feito, el("p", { textContent: corpo.simulado
          ? "Nenhum email saiu do servidor."
          : `Enviamos para ${email.value}. Se não chegar em alguns minutos, olhe o spam.` }));
        form.closest("dialog")?.classList.add("foi");
        feito.focus();
      } catch (erro) {
        // TypeError é falha de rede. O resto traz a mensagem do servidor.
        aviso.textContent = (!(erro instanceof TypeError) && erro.message) || "O envio falhou. Tente de novo em instantes.";
        enviar.disabled = false;
        enviar.textContent = "Enviar meu cupom";
      }
    };
    alvo.replaceChildren(form);
  }

  /* Pedidos reais */
  // Com demo: true usa pedidosExemplo, sempre com o selo "Exemplo".
  // Com demo: false usa só o que pedidosUrl devolver. Sem pedido, sem aviso.
  async function iniciarPedidos(c) {
    let pedidos = [];
    if (c.demo) pedidos = c.pedidosExemplo || [];
    else if (c.pedidosUrl) {
      try {
        const r = await fetch(c.pedidosUrl);
        if (r.ok) pedidos = await r.json();
      } catch { return; }
    }
    const fila = Oferta.avisosDePedidos({ pedidos, agora: c.agora || Date.now() });
    if (!fila.length) return;
    const caixa = el("div", { className: "pedido" });
    caixa.setAttribute("role", "status");
    document.body.append(caixa);
    let parar = false;
    const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
    await esperar(4000);
    for (const aviso of fila) {
      if (parar) break;
      const x = el("button", { textContent: "×", onclick: () => { parar = true; caixa.classList.remove("visivel"); } });
      x.setAttribute("aria-label", "Fechar avisos de pedidos");
      const quando = el("small", { textContent: aviso.quando });
      if (c.demo) quando.prepend(el("em", { textContent: "Exemplo" }));
      caixa.replaceChildren(el("div", {}, el("b", { textContent: aviso.texto }), quando), x);
      caixa.classList.add("visivel");
      await esperar(6000);
      caixa.classList.remove("visivel");
      await esperar(9000);
    }
  }

  /* Compra e rolagem */
  function iniciarCompra(c) {
    todos("[data-comprar]").forEach((b) => (b.onclick = () => {
      const acabou = !Oferta.tempoRestante(c.fim, c.agora || Date.now()).ativo;
      const g = acabou ? null : guardado();
      // checkoutUrlCupom é opcional: a venda que entrega também o brinde da saída.
      const destino = (acabou && c.checkoutUrlDepois) || (g && c.checkoutUrlCupom) || c.checkoutUrl;
      if (destino) {
        const url = new URL(destino, location.href);
        if (b.dataset.comprar) url.searchParams.set("item", b.dataset.comprar);
        // Nome do parâmetro que o seu checkout usa para aplicar cupom pelo link.
        const cupom = c.parametroCupom && g?.codigo;
        if (cupom) url.searchParams.set(c.parametroCupom, cupom);
        location.href = url;
        return;
      }
      let nota = b.parentElement.querySelector(".nota-checkout");
      if (!nota) {
        nota = el("p", { className: "nota-checkout" });
        nota.setAttribute("role", "status");
        b.after(nota);
      }
      nota.textContent = "Modelo sem pagamento. Defina checkoutUrl para vender.";
    }));
  }
  function iniciarRolagem() {
    todos("[data-frase]").forEach((f) => {
      const palavras = f.textContent.trim().split(/\s+/);
      f.replaceChildren(...palavras.flatMap((p, i) => {
        const s = el("span", { textContent: p });
        s.style.transitionDelay = `${(i % 6) * 70}ms`;
        return [s, " "];
      }));
    });
    const alvos = todos("[data-surge], [data-frase] span");
    if (calmo) return alvos.forEach((a) => a.classList.add("visto"));
    const o = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visto"); o.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    alvos.forEach((a) => o.observe(a));
  }

  function iniciar(c) {
    if (!c.fim) throw new Error("Defina 'fim' com a data real de encerramento");
    try { cofre = c.ganchos && c.ganchos.guardar !== false ? localStorage : sessionStorage; } catch { /* sem armazenamento */ }
    iniciarRolagem();
    iniciarOferta(c);
    iniciarPrazo(c);
    iniciarEstoque();
    iniciarBarra();
    iniciarCompra(c);
    todos("[data-captacao]").forEach((e) => montarCaptacao(e, c.captacao));
    const abrir = iniciarSaida(c);
    iniciarMissoes(c, abrir);
    if (c.ganchos && c.ganchos.aba !== false) iniciarAba(c);
    iniciarPedidos(c);
    if (c.demo) document.body.append(el("div", { className: "selo-demo", textContent: "Modelo com dados fictícios" }));
  }

  // Abre o pop-up de saída como o cliente vê, para o painel.
  function previa(c) {
    todos("dialog.saida").forEach((e) => e.remove());
    sessionStorage.removeItem(CHAVE);
    iniciarSaida({ ...c, previa: true })();
  }

  globalThis.OfertaUI = { iniciar, cumprir: (id) => cumprir(id), previa, desenharRoleta, textoChances, nomear, fimDeExemplo, reais, curto };
})();
