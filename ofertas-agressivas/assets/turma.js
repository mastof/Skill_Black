// Bonecos em 3D na página. Motor em vendor/mongarde (MIT).
// O Three.js só baixa quando o desfile ou um retrato chega perto da tela.
// Turma.iniciar({ itens, chao: ["#111", "#333"], vazio: { nome, texto } })
//   item: { id, nome, texto, cor, forma, rosto, acessorio }
//   <img data-boneco="0" alt="" hidden>  retrato do item 0
//   #palco3d > canvas + #rotulos, #guia-nome, #guia-texto, [data-anda="-1|1"]
(function () {
  const $ = (id) => document.getElementById(id);

  function perto(alvo, f, sempre) {
    const o = new IntersectionObserver((es) => {
      const visivel = es.some((e) => e.isIntersecting);
      if (visivel || sempre) f(visivel);
      if (visivel && !sempre) o.disconnect();
    }, { rootMargin: "400px" });
    o.observe(alvo);
  }

  function iniciar({ itens, chao, vazio }) {
    document.querySelectorAll("[data-boneco]").forEach((img) => perto(img.parentElement, async () => {
      try {
        img.src = await MongardeDesfile.retrato(itens[img.dataset.boneco], { feliz: true });
        img.hidden = false;
      } catch { /* sem WebGL ou sem internet: a página segue sem o boneco */ }
    }));

    const palco = $("palco3d");
    if (!palco) return;
    const mostrar = (item = vazio) => { $("guia-nome").textContent = item.nome; $("guia-texto").textContent = item.texto; };
    let desfile = null, criado = false, atual = -1;
    mostrar();
    perto(palco, async (visivel) => {
      if (desfile) return desfile.ligar(visivel);
      if (!visivel || criado) return;
      criado = true;
      try {
        desfile = await MongardeDesfile.criar({ canvas: palco.querySelector("canvas"), rotulos: $("rotulos"), itens, chao, aoEscolher: mostrar, aoSoltar: () => mostrar() });
        desfile.ligar(true);
      } catch { // vira lista de botões
        palco.classList.add("sem3d");
        $("rotulos").replaceChildren(...itens.map((item) => {
          const b = Object.assign(document.createElement("button"), { className: "vt-rotulo", textContent: item.nome });
          b.onclick = () => mostrar(item);
          return b;
        }));
      }
    }, true);
    document.querySelectorAll("[data-anda]").forEach((b) => (b.onclick = () => {
      if (desfile) return desfile.vizinho(-b.dataset.anda);
      atual = (atual + Number(b.dataset.anda) + itens.length) % itens.length;
      mostrar(itens[atual]);
    }));
  }

  globalThis.Turma = { iniciar };
})();
