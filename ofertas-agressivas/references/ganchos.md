# Ganchos

O gancho faz a pessoa parar, ficar e decidir hoje. A oferta (veja `catalogo.md`) dá o motivo para comprar. Um gancho sem oferta real vira reclamação e reembolso.

**Regra:** a pressão pode ir ao máximo. O fato por trás dela precisa existir.

## Intensidade

Pergunte qual o usuário quer. Sem resposta, use **máxima**.

| Nível | O que entra |
|---|---|
| Direta | Título de dor, preço com data, garantia |
| Forte | Tudo acima, mais custo de esperar, pop-up de saída, barra de compra e bônus no prazo |
| Máxima | Tudo acima, mais passos que liberam a oferta, cupom guardado, lembrete, aba que chama, reta final e sequência de mensagens |

## A linha da página

Monte nesta ordem. Cada parte termina deixando uma pergunta que a próxima responde.

1. **Isca.** Título que cutuca uma dor ou contraria uma crença. Até 8 palavras.
2. **Fisgada.** Algo para mexer na primeira tela, com o caso da própria pessoa. Quem digita o próprio produto ou objetivo já começou a comprar.
3. **Puxão.** O que ela perde se não agir, em reais, horas ou resultado.
4. **Prova.** Demonstração, amostra ou resultado verificado. Sem prova ainda, abra uma parte do produto.
5. **Rede.** Preço, bônus no prazo, garantia e um botão só.
6. **Volta.** Pop-up de saída, cupom guardado e mensagens para quem não decidiu.

## Títulos que param o dedo

Escreva 10, corte para 3 e escolha o que a pessoa diria em voz alta.

| Fórmula | Exemplo |
|---|---|
| Consequência | Quem deixa para depois paga mais. |
| Acusação amigável | Seu violão está virando cabide. |
| Crença contrariada | Você não precisa de mais seguidores para vender. |
| Diagnóstico | Seu curso não está caro. Falta motivo para comprar hoje. |
| Antes e depois | De travar no primeiro acorde a tocar na roda de sábado. |
| Custo escondido | Cada mês sem planilha de preço é lucro que você não vê. |
| Convite com filtro | Só entre se for treinar 20 minutos por dia. |
| Pergunta incômoda | Quantas vezes você já recomeçou o inglês? |
| Prazo | Domingo, às 23h59, este preço acaba. |
| Atalho honesto | Copie os 12 contratos que eu uso com meus clientes. |

Números e resultados do título precisam de comprovação. Sem ela, use consequência, diagnóstico ou pergunta.

## Ganchos prontos no código

Ligue com `ganchos: { missoes: [...] }` em `OfertaUI.iniciar`.

| Gancho | Como age | Onde | Dado que ele usa |
|---|---|---|---|
| Custo de esperar | "Deixar para depois custa R$ 42,10 a mais e 2 bônus a menos." | `data-perda` | `relampago.precoDepois` e bônus no modo `prazo` |
| Reta final | A faixa muda para "Últimos 3 dias", "Últimas 5 horas" e "Última hora" | `data-relampago`, `data-fase-texto` | `fim` |
| Passos que liberam a oferta | Barra que enche conforme a pessoa usa a página | `data-missoes`, `data-missao`, `data-missao-ver`, `OfertaUI.cumprir(id)` | `ganchos.missoes` |
| Cupom guardado | O preço conquistado espera até o fim da oferta | automático | cupom do checkout válido até `fim` |
| Lembrete | Quem fecha o pop-up sem resgatar vê um bilhete no canto | automático | nenhum |
| Aba que chama | O título muda quando a pessoa troca de aba | automático | `fim` e preço |

Nos passos, use de 2 a 4 ações que já ajudam a decidir: testar, ver um exemplo, conferir o que vem. O último pode ser chegar ao preço.

O estilo pode mudar conforme a fase: `body[data-fase="ultimaHora"]`.

## Sequência de lançamento

Troque os colchetes. Envie só para quem aceitou receber.

| Quando | Assunto | Miolo |
|---|---|---|
| 3 dias antes | O que eu faria diferente em [assunto] | Um erro comum e a correção. Sem venda. |
| 1 dia antes | Amanhã às [hora] | O que abre, para quem é e quanto custa. |
| Abertura | Abriu: [produto] por R$ [preço] | Oferta, bônus, data e link. |
| Dia 2 | "Não tenho tempo" | A maior objeção, respondida com um exemplo. |
| Meio | Por dentro de [produto] | Uma aula ou página aberta. |
| Véspera | Amanhã o preço vira R$ [preço novo] | Custo de esperar e garantia. |
| Último dia, manhã | Hoje, 23h59 | Resumo em 5 linhas. |
| Último dia, 3 horas antes | Últimas 3 horas | Uma frase e o link. |
| Depois do fim | Fechou | Agradeça e diga o preço atual. Não reabra o prazo. |

Para quem abandonou o pagamento, veja a oferta 16 do catálogo.

## Objeções viradas em gancho

| A pessoa pensa | Escreva |
|---|---|
| Está caro | Compare com o custo de continuar sem resolver, usando a conta da própria pessoa |
| Depois eu compro | "Depois de [data], custa R$ [preço novo]." |
| Será que serve para mim? | "Não serve se..." antes de "Serve se..." |
| E se eu não gostar? | "[número] dias. Pediu, devolvemos." |
| Não tenho tempo | Mostre a menor primeira ação, com duração real |

## Escada para não perder a venda

1. Oferta principal na página.
2. Saída: cupom com brinde.
3. Recusou: versão menor do produto, só o essencial, por menos.
4. Recusou de novo: amostra grátis em troca do email.
5. Comprou: um extra no pagamento e uma única oferta depois dele.

Cada degrau muda o que é entregue ou exige uma ação. Baixar o mesmo produto três vezes ensina a pessoa a esperar.

## O que quebra a venda

- Botão de recusa que humilha ("Não, prefiro continuar pobre"). Escreva "Agora não".
- Fechar escondido, atrasado ou que abre outro pop-up.
- Pessoa inventada comprando, vaga inventada, prazo que renasce.
- Cobrança que a pessoa não marcou.

Além do risco legal em `legal.md`, isso volta como contestação no cartão, e a plataforma pode bloquear a conta.
