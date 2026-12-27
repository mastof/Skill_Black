---
name: ofertas-agressivas
description: "Cria ofertas agressivas e verdadeiras, com ganchos que fisgam o comprador, para vender conteúdo digital (curso, videoaula, e-book, apostila, mentoria, modelo, comunidade) e a página de venda: preço de lançamento com timer, de/por, turma e lote, pacote separado em produto e bônus, order bump, garantia, roleta por valor com margem, pop-up de saída, captação de email com cupom. Também serve para loja física. Use quando pedirem oferta, promoção, desconto, urgência, escassez, timer, contador, roleta, pop-up, cupom, bônus, brinde, captação de email, ancoragem de preço, landing page de infoproduto, gancho, copy agressiva, texto que fisga, título de venda, sequência de lançamento, 'oferta irresistível' ou para aumentar a conversão ou o ticket médio."
---

# Ofertas agressivas

Seu trabalho é fisgar: parar a pessoa, fazê-la mexer na oferta com o caso dela, mostrar o que perde se esperar e dar um motivo para comprar hoje. Venda como quem quer fechar. Nada de texto morno.

Regra central: **pressione com fatos.** Todo número, prazo ou rótulo que o cliente vê precisa sair de um dado real. O desconto pode ser enorme e o prazo curtíssimo, desde que existam.

## 1. Colete os dados

Pergunte de uma vez só o que faltar:

- O que é entregue, item por item (videoaulas, apostilas, comunidade, aula ao vivo)
- Preço cobrado hoje, histórico dos últimos 30 dias e o preço cheio fora da oferta
- Como vender os bônus: junto, separado ou só para quem compra no prazo
- Quanto quer receber por venda e a margem aceita, em reais
- Custos por venda: taxa da plataforma, imposto, anúncio, suporte
- O que é limitado de verdade: vagas de turma, correções, horas de mentoria. Arquivo digital não acaba
- Plataforma de pagamento, origem do tráfego e principal objeção
- O que a pessoa perde, sente ou paga hoje por não ter o produto, nas palavras dela
- Intensidade: direta, forte ou máxima (padrão)

Sem histórico de preço, não escreva "de/por". Use uma oferta que não dependa dele, como preço de lançamento ou kit.

## 2. Escolha a oferta

| Objetivo | Oferta principal | Reforço |
|---|---|---|
| Primeira venda, produto barato | Preço de lançamento que sobe em data marcada | Garantia forte |
| Dar mais valor ao mesmo preço | Pacote separado em produto e bônus | Garantia forte |
| Ticket médio | Kit em 3 níveis | Order bump, oferta pós-compra |
| Fechar turma | Preço por lote com vagas contadas | Barra de vagas real |
| Recuperar quem vai sair | Roleta por valor ou cupom revelado na saída | Cupom por email |
| Recompra | Moedas ou cashback com validade clara | Aviso antes de vencer |

Use **uma** oferta principal e no máximo **dois** reforços. Os ganchos entram por cima e não contam como reforço. Detalhes, textos e contas em [references/catalogo.md](references/catalogo.md).

### Ponha os ganchos

Leia [references/ganchos.md](references/ganchos.md) antes de escrever qualquer texto. Depois:

1. Escreva 10 títulos com as fórmulas, mostre os 3 melhores e use o mais forte.
2. Ponha na primeira tela algo que a pessoa mexe com o próprio caso.
3. Mostre o custo de esperar em reais, com `data-perda`.
4. Na intensidade máxima, ligue `ganchos` com 2 a 4 `missoes`, o pop-up de saída e a barra de compra.
5. Entregue junto a sequência de mensagens do lançamento, já preenchida.

Corte toda frase que serviria para qualquer produto.

## 3. Confira a margem

Calcule o pior caso, com todos os descontos acumulados:

`lucro = preço final - custo total por venda`

Se ficar abaixo da margem mínima, reduza o desconto ou proíba o acúmulo de cupons. Só aceite prejuízo na primeira venda se o usuário confirmar que há recompra que o cubra.

## 4. Implemente

Use as funções de [scripts/oferta.js](scripts/oferta.js):

- `validarPrecoDe`: libera o "de/por" só quando o histórico sustenta
- `tempoRestante`: conta até uma data fixa, igual para todos
- `rotuloEstoque`: escolhe o texto a partir de vendas e estoque reais
- `calcularDesconto` e `casasDeDesconto`: partem do valor a receber e da margem e chegam a descontos inteiros
- `calcularChances` e `girarRoleta`: sorteiam com os pesos que o vendedor escolher
- `separarPacote`: divide a entrega em produto e bônus, no modo que o usuário escolher
- `avisosDePedidos`: transforma pedidos pagos em avisos de compra
- `fasePrazo`, `custoDeEsperar` e `progresso`: alimentam os ganchos de reta final, perda e passos

[assets/oferta-ui.js](assets/oferta-ui.js) e [assets/base.css](assets/base.css) montam timer, cupom, roleta e avisos na página. Os atributos `data-*` aceitos estão no topo do arquivo JS.

### Landing pages

Parta do modelo mais próximo do produto e troque cena, texto e dados. Não copie marca, texto nem arte de páginas de referência.

| Modelo | Melhor para | Elemento interativo |
|---|---|---|
| [digital.html](assets/paginas/digital.html) | Curso, e-book, skill, conteúdo digital | Montador de oferta, bônus, roleta, email |
| [vitrine.html](assets/paginas/vitrine.html) | Assinatura e serviço para lojas | Catálogo que vira pedido, conta de economia |
| [jardim.html](assets/paginas/jardim.html) | Produto físico | Demo de costura, bonecos em 3D, kits, roleta |
| [mural.html](assets/paginas/mural.html) | Evento, turma ou venda por lote | Relógio de placas, bilhetes por lote, colagem |

O que esses modelos têm em comum: uma cena própria ocupa a primeira tela, o título é curto, há uma ação principal, e a redução de risco fica ao lado do botão.

Os bonecos vêm de [assets/turma.js](assets/turma.js) e do motor em `assets/vendor/mongarde`, de Matheus Mongarde, licença MIT. Mantenha o arquivo `LICENSE`. O Three.js carrega do jsDelivr.

### Preço e bônus

A oferta usa três preços. Peça os três ao usuário:

| Preço | Onde aparece | De onde vem |
|---|---|---|
| 1. Riscado | Página, acima do preço 2 | `precoOriginal` comprovado por `historico`, ou a soma de comprar o produto e os bônus separados, com `modoBonus: "separado"` |
| 2. Página | Grande, na página | `precoPagina`: o que o checkout cobra sem cupom |
| 3. Saída | Grande, no pop-up, com o preço 2 riscado | `precoVenda` em `saida`, com um `brinde` opcional |

Sem fonte para o preço 1, a página mostra só o preço 2. O caminho mais rápido é a soma: crie no checkout a venda avulsa do produto e de cada bônus e preencha os `avulsoUrl`.

O usuário decide como vender os bônus, em `oferta.modoBonus`. Pergunte, não escolha por ele:

| `modoBonus` | O que a página mostra | O que ele precisa ter |
|---|---|---|
| `junto` (padrão) | Bônus incluídos, sem valor | Nada além da entrega |
| `separado` | Valor de cada bônus e a soma riscada | Produto e bônus à venda sozinhos, com `precoAvulso` e `avulsoUrl` |
| `prazo` | "Só para quem compra até" a data. Depois, os bônus somem | `checkoutUrlDepois` com a venda sem os bônus |

No modo `prazo`, a exclusividade é uma promessa: não ofereça os mesmos bônus depois. Marque com `data-bonus` todo trecho da página que cite um bônus.

O brinde da saída é um item extra que só quem resgata recebe. Confirme que ele existe e como será entregue. Para entregar sozinho, crie no checkout uma venda com o brinde e preencha `checkoutUrlCupom`: quem resgata vai para ela.

Preencha `oferta` na página:

- `itens`: o que é entregue. Marque com `bonus: true` o que complementa o principal. Exemplo: videoaulas são o produto, apostilas são o bônus.
- `precoAvulso` e `avulsoUrl`: usados no modo `separado`. O valor do bônus só aparece quando os dois existem, porque o item precisa estar à venda sozinho por aquele preço. Sugira ao usuário criar essa oferta avulsa no checkout.

### Oferta relâmpago

`oferta.relampago: { precoDepois }` põe a faixa com contador no cartão. No fim do prazo, a página troca o preço e usa `checkoutUrlDepois`. Sem esse link, ela não abre com checkout ativo. Para a barra de vendas, inclua `vendidos` e `total` vindos do sistema. O mapa das táticas de marketplace está no fim do catálogo.

### Roleta e pop-up de saída

Abra [assets/roleta-painel.html](assets/roleta-painel.html), informe os valores e cole o resultado em `saida`.

O pop-up abre quando o mouse sai da tela, uma vez por sessão. Pergunte ao usuário qual dos três ele quer:

| `mecanica` | Comportamento |
|---|---|
| `roleta` | Sem `margem`, a oferta é a maior casa e todo giro cai nela. Com `margem`, sorteia entre os valores da faixa. Aceita também `premios` com pesos |
| `cupom` | Cartão que abre com o cupom |
| `email` | Pede o email e envia o cupom. Usa `captacao` |

No celular, abre quando a pessoa lê metade da página e volta uma tela para cima. Um botão `data-abrir-cupom` é opcional.

- Descontos em reais são sempre inteiros. Use os mesmos centavos nos preços 2 e 3: R$ 57,90 e R$ 19,90.
- A maior casa fica dourada quando todo giro cai nela. O disco gira pelo botão, pelo centro ou arrastando, e o visitante pode desligar o som.
- Todo prêmio abre o pop-up de vitória, com o preço final e o botão de compra.
- Todo convite de cupom diz "Resgate uma oferta especial!", sem o valor. O valor aparece nas casas da roleta, no pop-up de vitória e em "Regras e chances". O email mostra o preço final.
- Cada desconto precisa de um cupom igual no checkout. O painel lista os códigos.
- `precoAtual` impede que o giro dê um preço pior que o da página.
- Sem margem, o pop-up diz "Todo giro cai na maior oferta da roleta". Não remova: sem o aviso, as casas menores simulam um sorteio.
- As chances ficam em "Regras e chances". Não as remova nem use fatias iguais com chances diferentes.

### Cupom por email

1. Use `mecanica: "email"` e preencha `captacao`. Para um formulário fixo na página, use `<div data-captacao></div>`.
2. Cole os cupons do painel em `servidor/campanha.json` e ajuste prazos e links.
3. Copie `servidor/.env.exemplo` para `servidor/.env`. O usuário preenche a chave da Resend.
4. Teste com `SIMULAR=1`, que grava o email em `servidor/enviados` sem enviar.
5. Rode `node --env-file=servidor/.env servidor/cupom-email.js` e aponte `captacao.url` para `/cupom`.

`cupomAte` não pode passar de `fim` quando o preço sobe no fim da oferta: o cupom tiraria o mesmo valor de um preço maior, e o email prometeria um preço errado.

O mesmo email recebe sempre o mesmo cupom. Os contatos ficam em `servidor/contatos.jsonl`: não publique esse arquivo.

### Avisos de compra

Com `demo: false`, os avisos vêm só de `pedidosUrl`. O endpoint devolve pedidos pagos com `nome`, `cidade`, `pagoEm`, `cancelado`, `descontoPct` e `autorizaNome`. Envie o nome só quando `autorizaNome` for verdadeiro. Sem pedido real, nada aparece.

### Para publicar

1. Troque `demo` para `false` e `fim` por uma data fixa.
2. Preencha `checkoutUrl`, `parametroCupom`, `pedidosUrl`, `captacao` e todos os campos `{{...}}`.
3. Confirme cada afirmação do texto com o usuário: garantia, prazo, itens e preços.
4. Teste a página com `fim` no passado e confira os preços novos.

Preço, prazo, estoque e sorteio são decididos **no servidor**. O navegador só exibe.

## 5. Não faça

| Pedido | Problema | Faça no lugar |
|---|---|---|
| Subir de 9,99 para 49,90 e "descontar" até 9,99 | Preço "de" nunca praticado | Lançamento a 9,99 com aumento real em data marcada |
| Timer que reinicia por visita | Prazo falso | Data final fixa. Quando acaba, o preço sobe |
| Preço 1 inventado e riscado | Referência falsa | Riscar a soma dos itens vendidos separados, ou um preço com histórico |
| Valor inventado para o bônus | Referência falsa | Pôr o bônus à venda sozinho e mostrar esse preço |
| Roleta que sempre cai no planejado sem avisar, ou que finge quase parar em outro valor | Sorteio encenado | `roleta` sem margem com o aviso de que todo giro cai na maior oferta, ou margem com sorteio real |
| "Vendendo rápido" com zero venda | Prova social falsa | "Novidade" ou "Seja o primeiro a avaliar" |
| Barra de estoque com piso artificial | Escassez falsa | Barra proporcional às vendas do lote |
| Botão de recusa que humilha ou fechar escondido | Coação, e a venda volta como contestação | "Agora não" e um X visível. O lembrete no canto traz a pessoa de volta |
| Aviso de compra ou avaliação inventada | Prova social falsa | Avisos de pedidos pagos e avaliações verificadas |

Se o usuário pedir um item da primeira coluna, explique o problema em uma frase e entregue a alternativa pronta.

## 6. Revise antes de publicar

- [ ] O preço "de" foi cobrado de verdade nos últimos 30 dias
- [ ] O checkout cobra o preço 2 de quem não usa cupom
- [ ] O preço 1 tem histórico, ou os itens estão à venda separados
- [ ] O brinde da saída chega a quem resgata
- [ ] O título cutuca uma dor específica e não serviria para outro produto
- [ ] O custo de esperar bate com o preço e os bônus de depois do prazo
- [ ] O cupom do checkout vale até `fim`, porque a página o guarda até lá
- [ ] O preço muda mesmo quando o timer zera
- [ ] As vagas exibidas vêm do sistema
- [ ] No modo `prazo`, a venda depois do fim não promete nem entrega os bônus
- [ ] Cada bônus com valor está à venda sozinho por esse preço
- [ ] Todos os cupons existem no checkout, com o mesmo valor e prazo
- [ ] A caixa de novidades vem desmarcada e há política de privacidade
- [ ] As regras do cupom aparecem antes da compra
- [ ] O pop-up fecha com um clique e aparece uma vez por sessão
- [ ] O total com frete aparece antes do pagamento
- [ ] Nenhum item extra vem pré-marcado
- [ ] Li [references/legal.md](references/legal.md), principalmente se houver sorteio ou captação de email
