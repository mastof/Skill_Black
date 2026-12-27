# Skill_Black

Skill do Claude Code que cria ofertas agressivas e verdadeiras para vender conteúdo digital: curso, e-book, apostila, mentoria. Ela escolhe a oferta, escreve o texto, monta a página e confere a margem.

## O que tem aqui

| Pasta | Conteúdo |
|---|---|
| [`ofertas-agressivas/`](ofertas-agressivas) | A skill: instruções, catálogo de ofertas, guia de ganchos, código do contador, da roleta e do cupom, e 4 páginas de venda |
| [`produto/pagina/`](produto/pagina) | Página que vende a própria skill, com personagens em 3D |
| [`produto/`](produto) | Pacotes `.zip` prontos para entregar e o brinde com 20 textos |

## Instalar

Copie a pasta `ofertas-agressivas` para a pasta de skills do Claude Code:

- Windows: `%USERPROFILE%\.claude\skills`
- Mac e Linux: `~/.claude/skills`

Depois, no Claude Code, escreva o que você vende:

```
/ofertas-agressivas faça a oferta do meu curso de violão, quero receber 97
```

## Ver a página

Ela usa módulos JavaScript, então precisa de um servidor local:

```
cd produto/pagina
npx http-server -p 8766
```

Abra `http://localhost:8766`.

Antes de publicar, preencha no `index.html` os links de pagamento e os campos `{{...}}` do rodapé, e crie no checkout o cupom usado pela roleta.

## Testes

```
cd ofertas-agressivas
node --test
```

## Regra da skill

Pressione com fatos. Prazo, estoque, preço riscado e avisos de compra saem de dados reais. O guia está em [`references/legal.md`](ofertas-agressivas/references/legal.md).

## Créditos

- Bonecos: [estilo-mongarde](https://github.com/xCONEx/estilo-mongarde), de Matheus Mongarde, licença MIT. A licença está em [`assets/vendor/mongarde/LICENSE`](ofertas-agressivas/assets/vendor/mongarde/LICENSE).
- 3D: [Three.js](https://threejs.org), carregado do jsDelivr.
