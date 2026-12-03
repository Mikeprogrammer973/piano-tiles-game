# IVORY — Sistema mobile de habilidade

## Loop de jogo

O IVORY é somente para celulares iOS/Android. Cada tentativa começa no Normal, com uma sequência finita de tiles; ao limpar essa sequência, o jogo transita automaticamente — sem tela intermediária nem botão — para Challenge. O Challenge termina no primeiro miss ou quando o jogador alcança cinco coroas. A duração declarada da música não determina o resultado.

Easy/Normal/Hard controlam densidade e mistura de tiles, não as janelas de julgamento. A hitbox do tap é o retângulo visível do tile na lane correta — não apenas uma lane com janela temporal invisível. O offset em relação à linha de impacto gradua PERFECT/GOOD e EARLY/LATE; tocar espaço vazio ou lane errada causa MISS. O prazo de miss de um tile ignorado é calculado com a mesma geometria de renderização (altura do tabuleiro/tile e velocidade ativa) e só ocorre quando o retângulo sai do campo, inclusive no Challenge acelerado. Hold aceita toque breve ou pressão parcial com pontos proporcionais; completar a cauda dá a pontuação máxima e uma barra no tile mostra o progresso. Deslizar segue as lanes e checkpoints de um slide. Toques simultâneos são rastreados por dedo, sem compartilhar um único estado de lane. Score, combo, precisão, perfect/good/misses, velocidade e coroas ficam legíveis; haptics seguem as preferências locais. O indicador de progresso conta notas, não segundos de música. Desktop/teclado não são alvos do produto.

O Normal usa charts seedados com extensão e padrões específicos da música; a rodada não termina por relógio nem por `Song.duration`. Clear sem miss grava estrelas, combo, precisão e desbloqueia Challenge localmente. Challenge continua o mesmo round e score/combo: cada coroa é uma repetição completa do chart Normal da música, cada replay mais rápido que o anterior, até cinco. Um miss termina a tentativa, mas preserva o clear/estrelas Normal e as coroas Challenge já obtidas. Recordes Normal/Challenge ficam separados. Migrar perfil existente sem perder histórico, bests, favoritos ou configurações.

Ratings são relativos ao chart gerado para cada música/dificuldade: estrelas refletem precisão e combo no trecho Normal, em metas proporcionais às notas daquela faixa; cada uma das cinco coroas equivale a completar uma repetição integral no Challenge. Não há alvo universal de notas nem crown rating comprado/online.

## Direção visual do gameplay

Refazer a tela de partida como uma arena retrato full-screen, sem navegação do catálogo nem cartão de jogo. Usar quatro lanes de altura total com tons atmosféricos azul/ciano/violeta e divisórias estreitas; manter o fundo estável quando há acertos. Tiles tap são blocos pretos, retos e exatamente da largura da lane. O hold é um tile comprido da mesma largura: enquanto o dedo o mantém, o próprio corpo se torna ciano sólido de baixo para cima, com a frente arredondada subindo; não adicionar cabeçalho, barra interna ou flash de lane. Slides usam trilha/checkpoints legíveis sem moldura de card.

O HUD segue a composição compacta das capturas oficiais de Magic Tiles 3: saída, som e pausa discretos no topo; progresso de estrelas no Normal ou coroas no Challenge numa faixa fina; score grande e combo abaixo; o alvo fica na parte inferior do tabuleiro e recebe feedback curto e localizado (PERFECT/GOOD/COOL/MISS, EARLY/LATE). Nenhum rótulo ou painel deve cobrir tiles ativos. Ready, paused e result mantêm a arena como pano de fundo e usam uma única hierarquia curta de título, resultado e ações; sem uma segunda tela genérica de catálogo ou scroll card. Interface em inglês, controles acessíveis e safe areas respeitadas.

## Charts e trilha de acompanhamento

Os charts seguem uma grade de compassos (4 unidades rítmicas), não um espaçamento fixo: semínimas, colcheias (só quando o intervalo fica ≥ 0,2 s), figuras pontuadas, pausas e tiles longos em notas sustentadas. A dificuldade define a unidade (Easy 1, Normal 0,72, Hard 0,5 batida) e as chances de hold, slide e tile duplo. Tile duplo = duas notas tap no mesmo instante em lanes diferentes, julgadas separadamente (um dedo cada); não existe no Easy, nunca em sequência, e nunca repete uma lane do instante anterior. A última nota do Normal é sempre um hold na tônica.

`chart.accompaniment` guarda eventos de baixo/arpejo (padrão por gênero, acordes iguais aos da melodia). `use-game-session.ts` os toca pelo relógio do jogo, com o volume do usuário, pulando eventos atrasados mais de 0,25 s; nas repetições do Challenge os eventos acompanham a velocidade dos tiles.

## Interface

Visual identidade "Neon Tiles": palco índigo em gradiente (`gradients.stage`), ciano para ação, rosa para combo e tiles duplos, dourado para estrelas, fonte sans pesada única. Botões são pílulas com borda inferior "pressionável". Gradientes usam `react-native-svg` (`Gradient` em `primitives.tsx`), sem dependência nova. Home = destaque + estatísticas + prateleira + lista; cada música mostra estrelas e recorde (`lib/ui/song-stats.ts`). Na arena, as estrelas da barra de progresso vêm de `getLiveStars` (progresso limita, precisão reduz, mesmos limiares de `getStars`).

### Dinâmica da arena

Toda animação é função do relógio da rodada (`lib/ui/board-fx.ts`), sem timers: congela na pausa e fica sincronizada com os tiles. Hold: a parte do tile que já passou da linha de acerto acende (`getHoldFill`; preencher pela base ficava fora da tela, pois a base desce) e a lane ganha brilho pulsante enquanto segurada. Toque certeiro: o tile vira um fantasma que some, anel e faíscas na linha, placar com "pop" (`getTapEffect`). Slides têm trilha ligando os pontos. Lanes seguradas acendem, o fundo pulsa na batida (`getBeatPulse`) e um erro dá flash vermelho.

## Estrutura

- `lib/game/types.ts` e `engine.ts`: notas tap/hold/slide, chart Normal+Challenge, press/release/slide, timing, scoring, coroas e ratings puros.
- `hooks/use-game-session.ts`: relógio pausável, toque/haptics/áudio, transição de fase automática e gravação de clear Normal e resultado Challenge.
- `components/ivory/game.tsx`: arena touch, feedback e estado contínuo das fases.
- `lib/storage/repository.ts` e `profile-context.tsx`: compatibilidade do perfil e recordes/unlocks locais; `components/ivory/progress.tsx`: rating e progresso.
- `tests/game.test.ts` e `tests/storage.test.ts`: julgamentos, gestos, transição, coroas, persistência e migração.

## Velocidade de Challenge

Cada marco de coroa cobre todas as notas de um replay completo do trecho Normal gerado para aquela música. A próxima repetição acelera progressivamente, limitada a 2×. A quinta coroa encerra com Challenge Complete; qualquer miss encerra antes.
