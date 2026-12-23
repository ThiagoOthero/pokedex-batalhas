// Times de Kanto no formato [número da Pokédex, nível]. O último é o principal.
export const TREINADORES = [
  { id: "brock", nome: "Brock", local: "Ginásio de Pewter", tipo: "rock", time: [[74, 12], [95, 14]] },
  { id: "misty", nome: "Misty", local: "Ginásio de Cerulean", tipo: "water", time: [[120, 18], [121, 21]] },
  { id: "surge", nome: "Lt. Surge", local: "Ginásio de Vermilion", tipo: "electric", time: [[100, 21], [25, 18], [26, 24]] },
  { id: "erika", nome: "Erika", local: "Ginásio de Celadon", tipo: "grass", time: [[71, 29], [114, 24], [45, 29]] },
  { id: "koga", nome: "Koga", local: "Ginásio de Fuchsia", tipo: "poison", time: [[109, 37], [89, 39], [109, 37], [110, 43]] },
  { id: "sabrina", nome: "Sabrina", local: "Ginásio de Saffron", tipo: "psychic", time: [[64, 38], [122, 37], [49, 38], [65, 43]] },
  { id: "blaine", nome: "Blaine", local: "Ginásio de Cinnabar", tipo: "fire", time: [[58, 42], [77, 40], [78, 42], [59, 47]] },
  { id: "giovanni", nome: "Giovanni", local: "Ginásio de Viridian", tipo: "ground", time: [[111, 45], [51, 42], [31, 44], [34, 45], [112, 50]] },
  { id: "lorelei", nome: "Lorelei", local: "Elite dos Quatro", tipo: "ice", time: [[87, 52], [91, 51], [80, 52], [124, 54], [131, 54]] },
  { id: "bruno", nome: "Bruno", local: "Elite dos Quatro", tipo: "fighting", time: [[95, 51], [107, 53], [106, 53], [95, 54], [68, 56]] },
  { id: "agatha", nome: "Agatha", local: "Elite dos Quatro", tipo: "ghost", time: [[94, 54], [42, 54], [93, 53], [24, 56], [94, 58]] },
  { id: "lance", nome: "Lance", local: "Elite dos Quatro", tipo: "dragon", time: [[130, 56], [148, 54], [148, 54], [142, 58], [149, 60]] },
  { id: "blue", nome: "Blue", local: "Campeão da Liga", tipo: "normal", time: [[18, 59], [65, 57], [112, 59], [59, 61], [130, 61], [3, 63]] },
];

/** Onde dá para capturar na Jornada, antes de cada treinador. A Elite dos Quatro é seguida, sem parada no meio. */
export const LUGARES = [
  { nome: "Floresta de Viridian", cena: "grass", tipos: ["bug", "grass", "electric", "flying"] },
  { nome: "Mt. Moon", cena: "rock", tipos: ["rock", "ground", "poison", "fairy"] },
  { nome: "Rota 6", cena: "grass", tipos: ["normal", "grass", "psychic", "flying"] },
  { nome: "Túnel Rochoso", cena: "ground", tipos: ["rock", "ground", "fighting"] },
  { nome: "Zona do Safári", cena: "grass", tipos: ["normal", "bug", "grass", "ground"] },
  { nome: "Torre Pokémon", cena: "ghost", tipos: ["ghost", "psychic"] },
  { nome: "Ilhas Seafoam", cena: "ice", tipos: ["water", "ice"] },
  { nome: "Mansão Pokémon", cena: "fire", tipos: ["fire", "poison"] },
  { nome: "Estrada da Vitória", cena: "rock", tipos: ["fighting", "rock", "ground", "flying"] },
];
