# Aventura de Letilça

Jogo de sobrevivência 2D para navegador, com identidade visual, personagens, monstros e referências próprias. Este projeto é independente do Compasso e tem repositório próprio.

## Executar localmente

Abra `index.html` no navegador. O jogo usa HTML, CSS e JavaScript puro; não requer instalação de dependências nem servidor para a execução básica.

## Controles

- **WASD / setas:** movimentar Letilça.
- **Mouse pressionado:** mirar e disparar.
- **Espaço:** disparar na direção do último apontamento.
- **P / Esc:** pausar.
- **Botão rosa:** ativar o poder especial equipado.
- **Celular:** toque na metade esquerda do campo para movimentar e na metade direita para mirar/disparar.

## Estrutura

- `index.html` — página principal.
- `game.css` — estilos e interface.
- `game.js` — lógica, combate, inimigos, chefes, habilidades, loja e progresso.
- `IDEIAS_DE_PODERES.md` — propostas de habilidades futuras.

## Progresso

A progressão do jogo é salva no `localStorage` do navegador. Nesta versão, moedas, recordes e desbloqueios ficam armazenados localmente no dispositivo e navegador usados.

## Arte integral do chão da Praia do Sossego

A arte completa atual está no arquivo `Gemini_Generated_Image_e64de10fcbf9f3b7.jpeg`, com **2342 × 1728 px** e proporção **1,3553:1**, compatível com a proporção do terreno. O jogo posiciona essa imagem uma única vez no mundo, alinhada aos limites atuais da areia seca (`x: -2388`, `y: -1948`, largura `5064`, altura `3736`), e a câmera revela partes diferentes da mesma arte durante a partida. A imagem é recortada pelo contorno orgânico da praia; água, faixa úmida, espuma, objetos, sombras e personagens continuam sendo desenhados pelo jogo. Para maior definição, uma futura versão pode ser exportada em **5064 × 3736 px** mantendo a mesma proporção.

## Publicação

O repositório pode ser conectado a um projeto Vercel independente, usando a raiz como diretório de implantação. O jogo não precisa mais compartilhar a estrutura do Compasso Agenda.
