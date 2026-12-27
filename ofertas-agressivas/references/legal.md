# Base legal (Brasil)

Resumo de trabalho, não é parecer jurídico. Pesquisa feita em 27/12/2026. Confirme com um advogado antes de campanhas grandes ou com sorteio.

## Código de Defesa do Consumidor (Lei 8.078/90)

| Artigo | O que diz | Impacto na oferta |
|---|---|---|
| 30 e 35 | A oferta obriga quem anuncia | Preço e prazo anunciados precisam ser cumpridos |
| 31 | Informação correta, clara e ostensiva | Regras do cupom visíveis antes da compra |
| 37 | Proíbe publicidade enganosa, inclusive sobre preço e por omissão | "De" inflado, timer falso, estoque falso |
| 49 | 7 dias de arrependimento em compra fora da loja física | Vale também para item em promoção |
| 56 e 57 | Sanções administrativas, inclusive multa | Procon pode autuar |
| 67 | Publicidade enganosa ou abusiva: detenção de 3 meses a 1 ano e multa | Risco pessoal, não só da empresa |

Texto oficial: https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm

O Procon-MG já analisou anúncio em marketplace com aumento fictício do preço anterior durante uma Cyber Week (Parecer 16/22).

## Preço de referência

A pesquisa não encontrou um prazo fixo na lei brasileira para o preço "de". Esta skill adota uma regra conservadora, inspirada na diretiva europeia: o **menor preço cobrado nos 30 dias anteriores à promoção**.

Guarde a prova: histórico de preços com data e pedidos feitos naquele valor.

## Sorteios e roletas

A Lei 5.768/71 exige autorização prévia para distribuir prêmios como propaganda por sorteio, vale-brinde, concurso ou operação assemelhada. A autorização cabe hoje à Secretaria de Prêmios e Apostas do Ministério da Fazenda (SPA/MF).

**Ponto em aberto:** a pesquisa não encontrou fonte que diga se uma roleta que sorteia apenas descontos se enquadra. Consulte um advogado ou a SPA/MF antes de publicar. O cupom revelado, igual para todos, evita o sorteio.

- Lei: https://www.planalto.gov.br/ccivil_03/leis/l5768compilado.htm
- Autorização: https://www.gov.br/pt-br/servicos/obter-autorizacao-para-atividades-de-distribuicao-gratuita-de-premios-a-titulo-de-propaganda-ou-de-captacao-de-poupanca-popular

O mesmo ponto em aberto vale para a roleta com margem e para o cupom por email com margem, porque os dois sorteiam. Com margem zero não há sorteio.

## Email e dados pessoais (LGPD, Lei 13.709/2018)

- Peça só o email e diga para que ele serve ao lado do campo.
- O envio do cupom atende ao pedido da pessoa. Novidades exigem consentimento separado, em caixa desmarcada (art. 8).
- Todo email traz o link para cancelar. O cancelamento é gratuito (art. 8, § 5).
- Se a pessoa pedir a exclusão, apague as linhas dela em `servidor/contatos.jsonl` (art. 18).
- Lei: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm

## Pesquisa sobre padrões enganosos

Um estudo de Princeton e da Universidade de Chicago analisou cerca de 11 mil lojas e achou mais de 1.800 ocorrências de padrões manipulativos. Entre os casos enganosos estavam timers que reiniciavam ao recarregar a página: https://webtransparency.cs.princeton.edu/dark-patterns
