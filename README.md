# Linha Viva · Demos dos Desafios CEMIG

Demonstrações clicáveis de soluções para os desafios de inovação da CEMIG (Anexo II), com uma identidade visual própria. Todos os dados são fictícios.

> Proposta conceitual, não oficial. As cores se baseiam no Pantone 349 C e 130 C; o uso da marca CEMIG depende de validação.

## O que tem aqui

| Caminho | O que é |
| --- | --- |
| `index.html` | Menu inicial: escolha um desafio e a demo abre em outra aba, em tela cheia |
| `identidade/` | A identidade visual Linha Viva: motivo, cores, tipografia, interface |
| `demos/05/` | Desafio 5 · Previsão de restabelecimento de energia num temporal na Grande BH |
| `demos/09/` | Desafio 9 · Estudos ambientais redigidos dos dados de campo e atualizados quando o traçado muda |
| `demos/12/` | Desafio 12 · Ações de regresso de seguradoras: triagem, proposta de acordo e causas na rede |
| `shared/` | Estilos, utilidades, gráficos e mapas comuns às demos |
| `assets/` | Fotografias com licença livre (créditos abaixo) |

## Ver online

https://romuload.github.io/cemig/

## Como abrir localmente

As páginas precisam ser servidas por um servidor local (abrir o arquivo direto quebra as imagens):

```bash
python3 -m http.server 4321
```

Depois acesse http://127.0.0.1:4321/. Em cada demo, o botão "Iniciar em tela cheia" entra em tela cheia; a tecla F alterna. Para pular a abertura, acrescente `?direto` ao endereço da demo.

## Créditos

- Fotografias via Wikimedia Commons, com autoria e licença registradas em `assets/credits.json` e exibidas nas páginas: HVL (CC BY 4.0), Sudhertzen (CC BY-SA 4.0), Henrique Pinto (CC0), Benjamin Thompson (CC BY-SA 2.0), ricardobc (CC BY 3.0), André Koehne (CC BY-SA 4.0), Alexandre Marino (CC BY-SA 2.0), James Deann (CC BY-SA 4.0), Bageense (CC BY 4.0), DiogoKanouté (CC BY-SA 4.0), Kleber Zaninella de Oliveira (CC BY-SA 4.0), Marciovinicius (CC BY-SA 4.0), Western Area Power (CC BY 2.0), FranHogan (CC BY-SA 4.0); foto de Três Marias nos anos 1960 em domínio público.
- Contornos de Minas Gerais e da Grande BH: malhas do IBGE.
- Fontes Barlow e Barlow Condensed (Google Fonts, SIL Open Font License).
