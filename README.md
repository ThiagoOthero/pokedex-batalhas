# Pokédex e batalhas de Kanto

Pokédex dos 151 primeiros Pokémon, com montagem de time e batalha por turnos contra os líderes de ginásio, a Elite dos Quatro e o Blue.

**[Jogar agora](https://thiagoothero.github.io/pokedex-batalhas/)**

![Charizard usa Overheat no Ponyta do Blaine, com um vulcão ao fundo](imagens/batalha.jpg)

## O que dá para fazer

- **Jornada:** escolher o inicial, capturar Pokémon em nove lugares de Kanto, enfrentar os 13 treinadores em ordem e ver o time evoluir.
- **Pokédex:** buscar, filtrar por tipo, ordenar por atributo e ver fraquezas, resistências, imunidades e evoluções.
- **Meu time:** escolher até seis Pokémon e os quatro golpes de cada um, com sugestões de quem combina, o que está faltando e a opção de completar sozinho ou montar um time contra um treinador.
- **Batalha:** 13 treinadores ou um sorteado, quatro dificuldades, formato (completo, 3 contra 3 ou 1 contra 1), nível do time e poções. Cada tipo de treinador tem o seu cenário, e cada tipo de golpe o seu efeito. As vitórias ficam salvas no navegador.
- **Números:** média dos atributos por tipo, os maiores em cada um e os 151 Pokémon num gráfico de dispersão.

Funciona no computador e no celular, em pé ou deitado.

## A batalha

Além de escolher o golpe, dá para:

- **Encher a energia** causando e recebendo dano, e gastar tudo num golpe total, 60% mais forte e que não erra.
- **Defender**, que corta 60% do dano e carrega energia, mas não vale duas vezes seguidas.
- **Acertar o tempo:** um anel fecha sobre o alvo, e tocar na hora certa dá até 20% a mais de dano.
- **Atacar primeiro:** você abre a batalha, e depois começa quem tem mais velocidade. Ninguém começa mais de dois turnos seguidos, e a tela avisa de quem é a vez.
- **Ler o rival:** no fácil ele mostra o golpe, no normal só o plano, e no difícil e no mestre nada.

![Pokédex com a ficha do Charizard](imagens/pokedex.jpg)

## Como funciona

| Arquivo | O que faz |
|---|---|
| [`etl/baixar.py`](etl/baixar.py) | Lê a PokéAPI, guarda as respostas em cache e gera `docs/dados.json`, com 75 KB |
| [`docs/js/motor.js`](docs/js/motor.js) | Regras da batalha, sem nada de tela: recebe as ações do turno e devolve o que aconteceu |
| [`docs/js/rival.js`](docs/js/rival.js) | Decisões do treinador adversário em cada dificuldade |
| [`docs/js/times.js`](docs/js/times.js) | Sugestões de time, reforços dos rivais, capturas e evoluções |
| [`docs/js/jornada.js`](docs/js/jornada.js) | Modo Jornada |
| [`docs/js/sons.js`](docs/js/sons.js) | Efeitos sonoros gerados na hora, sem arquivo de áudio |
| [`docs/js/cenarios.js`](docs/js/cenarios.js) | Os 14 cenários, desenhados em SVG |
| [`docs/js/efeitos.js`](docs/js/efeitos.js) | Efeitos dos golpes, em canvas |
| [`docs/js/arena.js`](docs/js/arena.js) e [`app.js`](docs/js/app.js) | Telas |

O motor usa a fórmula de dano dos jogos, com tipos, golpe crítico, prioridade, precisão, estágios de atributo, paralisia, sono, congelamento, queimadura, veneno e confusão.

Na dificuldade fácil o rival usa o time original e erra bastante. Do normal para cima ele completa o time e escolhe golpes melhores. No difícil e no mestre ele também calcula o dano de cada golpe, toma poção, defende e troca de Pokémon quando o confronto está ruim.

Em 260 batalhas simuladas por dificuldade, com um time de seis equilibrado e no mesmo nível do treinador, o rival não vence nenhuma no fácil, 30% no normal, 57% no difícil e 83% no mestre. Com um time montado contra ele, cai para 10%, 37% e 64%.

## No Power BI

A pasta [`powerbi`](powerbi) tem a mesma Pokédex como relatório do Power BI, com uma batalha de 3 contra 3 feita só com DAX, os melhores Pokémon contra cada treinador e gráficos dos atributos.

[![Batalha dentro do Power BI](imagens/powerbi-batalha.jpg)](powerbi)

## O que ficou de fora

Habilidades, itens equipados, clima e golpes de dois turnos, como Solar Beam e Fly. Os golpes que cada Pokémon aprende são os de FireRed e LeafGreen, com tipos, poder e precisão atuais.

## Rodar

```
python -m http.server --directory docs   # site em http://localhost:8000
node --test                              # testes das regras
python etl/baixar.py                     # baixa os dados de novo
```

Não tem dependências: só Python 3 e Node 20.

Projeto de fã, sem fins comerciais e sem vínculo com Nintendo, Game Freak ou The Pokémon Company. Dados e imagens vêm da [PokéAPI](https://pokeapi.co).
