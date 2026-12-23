"""Baixa os 151 primeiros Pokémon da PokéAPI e grava só o que o site usa em docs/dados.json.

As respostas ficam em .cache, então rodar de novo não repete as chamadas.
"""
import json
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

API = "https://pokeapi.co/api/v2/"
RAIZ = Path(__file__).resolve().parents[1]
CACHE = RAIZ / ".cache"
VERSAO = "firered-leafgreen"
ATRIBUTOS = {"hp": "hp", "attack": "ataque", "defense": "defesa", "special-attack": "ataqueEsp",
             "special-defense": "defesaEsp", "speed": "velocidade", "accuracy": "precisao", "evasion": "evasao"}
CATEGORIAS = {"damage", "ailment", "net-good-stats", "heal", "damage-ailment", "damage-lower", "damage-raise", "damage-heal"}
ESTADOS = {"paralysis", "sleep", "freeze", "burn", "poison", "confusion"}
# Golpes com regra própria que a batalha não reproduz: carregar por um turno, descansar, travar, explodir etc.
FORA = {"solar-beam", "fly", "dig", "dive", "bounce", "razor-wind", "sky-attack", "skull-bash", "hyper-beam",
        "blast-burn", "hydro-cannon", "frenzy-plant", "self-destruct", "explosion", "dream-eater", "focus-punch",
        "snore", "future-sight", "fake-out", "outrage", "thrash", "petal-dance", "uproar", "rollout", "ice-ball",
        "eruption", "water-spout", "spit-up", "swallow", "stockpile", "rest", "memento", "curse", "charge", "false-swipe"}


def buscar(caminho):
    """Lê do cache ou da API. A API às vezes responde 200 com um erro no corpo, então só guarda o que tem id."""
    arquivo = CACHE / (caminho.strip("/").replace("/", "_") + ".json")
    if arquivo.exists():
        return json.loads(arquivo.read_text(encoding="utf-8"))
    for tentativa in range(4):
        pedido = urllib.request.Request(f"{API}{caminho}/", headers={"User-Agent": "pokedex-etl"})
        with urllib.request.urlopen(pedido, timeout=30) as resposta:
            dados = json.load(resposta)
        if "id" in dados:
            arquivo.write_text(json.dumps(dados), encoding="utf-8")
            return dados
        time.sleep(2 ** tentativa)
    raise RuntimeError(f"{caminho}: {dados}")


def numero(url):
    return int(url.rstrip("/").split("/")[-1])


def familia(elo):
    """Transforma a cadeia de evolução em pares [de, para]."""
    de = numero(elo["species"]["url"])
    pares = []
    for proximo in elo["evolves_to"]:
        pares.append([de, numero(proximo["species"]["url"])])
        pares += familia(proximo)
    return pares


def resumir_golpe(golpe):
    """Fica só com os golpes que a batalha sabe executar; os outros viram None."""
    meta, nome = golpe["meta"], golpe["name"]
    if nome == "transform":
        efeito = {"transformar": True}
    elif nome in FORA or not meta or meta["category"]["name"] not in CATEGORIAS:
        return None
    else:
        categoria, estado = meta["category"]["name"], meta["ailment"]["name"]
        if categoria.startswith("damage") and not golpe["power"]:
            return None
        if categoria == "ailment" and estado not in ESTADOS:
            return None
        efeito = {}
        if estado in ESTADOS:
            efeito["estado"] = [estado, meta["ailment_chance"] or 100]
        if golpe["stat_changes"]:
            proprio = categoria == "damage-raise" or golpe["target"]["name"] in ("user", "users-field", "user-and-allies")
            efeito["atributos"] = {"alvo": "proprio" if proprio else "rival", "chance": meta["stat_chance"] or 100,
                                   "mudancas": [[ATRIBUTOS[m["stat"]["name"]], m["change"]] for m in golpe["stat_changes"]]}
        for chave, campo in (("dreno", "drain"), ("cura", "healing"), ("critico", "crit_rate"), ("recuo", "flinch_chance")):
            if meta[campo]:
                efeito[chave] = meta[campo]
        if meta["max_hits"]:
            efeito["vezes"] = [meta["min_hits"], meta["max_hits"]]
        if categoria in ("net-good-stats", "heal") and not (efeito.get("atributos") or efeito.get("cura")):
            return None
    return {"nome": next(n["name"] for n in golpe["names"] if n["language"]["name"] == "en"), "tipo": golpe["type"]["name"],
            "classe": golpe["damage_class"]["name"], "poder": golpe["power"] or 0, "precisao": golpe["accuracy"],
            "pp": golpe["pp"], "prioridade": golpe["priority"], "efeito": efeito}


def aprendizado(pokemon):
    """Golpes por nível ([nível, golpe]) e por máquina ou tutor em FireRed e LeafGreen."""
    nivel, outros = [], set()
    for item in pokemon["moves"]:
        for versao in item["version_group_details"]:
            if versao["version_group"]["name"] != VERSAO:
                continue
            golpe = numero(item["move"]["url"])
            if versao["move_learn_method"]["name"] == "level-up":
                nivel.append([versao["level_learned_at"], golpe])
            elif versao["move_learn_method"]["name"] in ("machine", "tutor"):
                outros.add(golpe)
    return sorted(nivel), sorted(outros)


def main():
    CACHE.mkdir(exist_ok=True)
    with ThreadPoolExecutor(8) as fila:
        varios = lambda caminhos: list(fila.map(buscar, caminhos))
        pokemon = varios(f"pokemon/{n}" for n in range(1, 152))
        especies = varios(f"pokemon-species/{n}" for n in range(1, 152))
        cadeias = varios(f"evolution-chain/{n}" for n in sorted({numero(e["evolution_chain"]["url"]) for e in especies}))
        aprendidos = [aprendizado(p) for p in pokemon]
        ids = sorted({g for nivel, outros in aprendidos for g in outros + [x[1] for x in nivel]})
        golpes = {i: r for i, g in zip(ids, varios(f"move/{i}" for i in ids)) if (r := resumir_golpe(g))}
        tipos = varios(f"type/{n}" for n in range(1, 19))

    tabela = {}
    for tipo in tipos:
        relacoes = tipo["damage_relations"]
        tabela[tipo["name"]] = {alvo["name"]: valor for campo, valor in
                                (("double_damage_to", 2), ("half_damage_to", 0.5), ("no_damage_to", 0)) for alvo in relacoes[campo]}
    evolucoes = [par for c in cadeias for par in familia(c["chain"]) if max(par) <= 151]
    saida = {"tipos": tabela, "golpes": golpes, "evolucoes": evolucoes, "pokemon": []}
    for p, especie, (nivel, outros) in zip(pokemon, especies, aprendidos):
        saida["pokemon"].append({
            "id": p["id"], "nome": next(n["name"] for n in especie["names"] if n["language"]["name"] == "en"),
            "tipos": [t["type"]["name"] for t in p["types"]], "altura": p["height"] / 10, "peso": p["weight"] / 10,
            "base": {ATRIBUTOS[s["stat"]["name"]]: s["base_stat"] for s in p["stats"]},
            "nivel": [x for x in nivel if x[1] in golpes], "outros": [g for g in outros if g in golpes]})
    destino = RAIZ / "docs" / "dados.json"
    destino.write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print(f"{len(saida['pokemon'])} Pokémon, {len(golpes)} golpes, {destino.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
