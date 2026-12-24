# Pokédex e batalha no Power BI

A Pokédex de Kanto como relatório do Power BI, com uma batalha de 3 contra 3 jogável. Tudo é nativo: Power Query, modelo, DAX e visuais padrão, sem visual personalizado, sem Python e sem R.

![Fim de uma batalha contra o Blaine, com os golpes escolhidos em cada turno](../imagens/powerbi-batalha.jpg)

## Páginas

**Pokédex.** Os 151 Pokémon numa grade de botões. Ao escolher um, aparecem tipos, linha evolutiva, atributos comparados com a média de Kanto, fraquezas, resistências, imunidades e golpes que aprende.

![Ficha do Charizard](../imagens/powerbi-pokedex.jpg)

**Batalha.** Você escolhe três Pokémon e um dos 13 treinadores, e clica no golpe de cada turno. Dá para usar poção e trocar de Pokémon.

**Confrontos.** Os melhores Pokémon contra cada treinador e a tabela de tipos.

![Quem levar contra o Brock e a tabela de tipos](../imagens/powerbi-confrontos.jpg)

**Números.** Quem lidera cada atributo, a média por tipo e a dispersão entre ataque e defesa.

![Gráficos de atributos](../imagens/powerbi-numeros.jpg)

## Como a batalha funciona

O Power BI não guarda variável entre um clique e outro. Aqui, quem guarda a partida são os filtros: há uma segmentação por turno, e o estado do turno 7 é calculado a partir do estado do 6, que vem do 5, até o começo.

- **Estado:** um texto com HP dos seis Pokémon, quem está em campo, poções e o último lance. A função `JogaTurno` recebe o estado e a ação e devolve o próximo.
- **Dano:** a fórmula dos jogos, com tipos, precisão, golpe crítico e variação. Os 22.801 confrontos possíveis são calculados na atualização dos dados, em `Confrontos`.
- **Sorte:** o DAX não sorteia um número e o mantém. Os valores saem de uma conta com o número da partida e o turno, então a mesma partida com os mesmos golpes dá sempre o mesmo resultado.
- **Rival:** usa o golpe com maior dano esperado contra quem estava em campo antes da troca. Trocar na hora certa faz ele errar a escolha.
- **Arena:** uma medida que devolve um SVG animado, mostrado num visual de imagem.

O resultado de 30 batalhas sorteadas foi comparado com as mesmas regras escritas em Python, e as 30 bateram.

| Arquivo | O que tem |
|---|---|
| [`functions.tmdl`](pokedex.SemanticModel/definition/functions.tmdl) | Funções DAX: dano, turno, sorteio e desenho da arena |
| [`Medidas.tmdl`](pokedex.SemanticModel/definition/tables/Medidas.tmdl) | Medidas |
| [`tables/`](pokedex.SemanticModel/definition/tables) | Tabelas, com a consulta de cada uma em Power Query |
| [`pokedex.Report/`](pokedex.Report) | Páginas, visuais e tema |

## Abrir

1. Baixe o repositório e abra `powerbi/pokedex.pbip` no Power BI Desktop. Ele usa funções DAX, então precisa ser uma versão recente.
2. Clique em **Atualizar agora** no aviso que aparece. Os dados vêm do `dados.json` deste repositório.
3. No Desktop, use Ctrl + clique para trocar de página pelo menu e no botão **Nova batalha**.

## O que ficou de fora

Todos lutam no nível 50, com três Pokémon por time, no máximo 12 turnos e duas poções. Não há paralisia e outras condições, habilidades, itens nem dano de recuo. A versão completa é o [jogo no navegador](https://thiagoothero.github.io/pokedex-batalhas/).
