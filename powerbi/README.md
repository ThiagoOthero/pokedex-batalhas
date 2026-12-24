# Pokédex no Power BI

A Pokédex de Kanto como relatório do Power BI: Power Query, modelo, DAX e visuais padrão, sem visual personalizado.

![Ficha do Charizard](../imagens/powerbi-pokedex.jpg)

## Páginas

**Pokédex.** Os 151 Pokémon numa grade de botões, com busca e filtro por tipo. Ao escolher um, aparecem tipos, linha evolutiva, atributos comparados com a média de Kanto, fraquezas, resistências, imunidades e golpes que aprende.

**Tipos.** A tabela de tipos e, para cada tipo, quantos Pokémon têm fraqueza a ele e quantos resistem ou são imunes.

![Tabela de tipos e alcance de cada tipo](../imagens/powerbi-tipos.jpg)

**Números.** Quem lidera cada atributo, a média por tipo e a dispersão entre ataque e defesa.

![Gráficos de atributos](../imagens/powerbi-numeros.jpg)

## Como foi feito

- **Dados:** o Power Query lê o [`dados.json`](../docs/dados.json) deste repositório, gerado a partir da PokéAPI, e separa em tabelas de Pokémon, tipos, atributos, golpes e evoluções.
- **Modelo:** um Pokémon pode ter dois tipos, então a ligação entre os dois passa por uma tabela intermediária, `Tipos do Pokemon`.
- **Fraquezas:** o DAX multiplica a eficácia contra o primeiro e o segundo tipo. É assim que Pedra causa 4x no Charizard, que é Fogo e Voador.
- **Cabeçalho da ficha:** uma medida que devolve um SVG com nome, tipos, altura e peso.

| Arquivo | O que tem |
|---|---|
| [`Medidas.tmdl`](pokedex.SemanticModel/definition/tables/Medidas.tmdl) | Medidas |
| [`tables/`](pokedex.SemanticModel/definition/tables) | Tabelas, com a consulta de cada uma em Power Query |
| [`pokedex.Report/`](pokedex.Report) | Páginas, visuais e tema |

## Abrir

1. Baixe o repositório e abra `powerbi/pokedex.pbip` no Power BI Desktop.
2. Clique em **Atualizar agora** no aviso que aparece.
3. No Desktop, use Ctrl + clique para trocar de página pelo menu do relatório.
