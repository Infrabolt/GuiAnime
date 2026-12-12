import json
from json import JSONDecodeError
from urllib.parse import urlparse

from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from .models import ItemConcluido, ObraNaLista


def _erro(mensagem, status=400):
    return JsonResponse({"erro": mensagem}, status=status)


def _ler_json(request):
    try:
        dados = json.loads(request.body.decode("utf-8") or "{}")
    except (JSONDecodeError, UnicodeDecodeError):
        return None, _erro("O corpo da requisição não contém um JSON válido.")

    if not isinstance(dados, dict):
        return None, _erro("O JSON enviado precisa ser um objeto.")

    return dados, None


def _validar_metadados(dados):
    """Valida e normaliza os dados recebidos do JavaScript."""
    try:
        anilist_id = int(dados.get("id", dados.get("anilist_id")))
    except (TypeError, ValueError):
        return None, _erro("ID do AniList inválido.")

    if anilist_id <= 0:
        return None, _erro("ID do AniList precisa ser positivo.")

    tipo = str(dados.get("type", dados.get("tipo", ""))).upper()
    if tipo not in (ObraNaLista.ANIME, ObraNaLista.MANGA):
        return None, _erro("Tipo de obra inválido. Use ANIME ou MANGA.")

    titulo = str(dados.get("title", dados.get("titulo", ""))).strip()
    if not titulo:
        return None, _erro("O título da obra é obrigatório.")
    if len(titulo) > 255:
        titulo = titulo[:255]

    capa = str(dados.get("coverImage", dados.get("capa", "")) or "").strip()
    if capa:
        parsed = urlparse(capa)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            capa = ""

    generos = dados.get("genres", dados.get("generos", [])) or []
    if not isinstance(generos, list):
        return None, _erro("A lista de gêneros está em formato inválido.")
    generos = [str(g)[:60] for g in generos[:30] if str(g).strip()]

    total = dados.get("total_items")
    if total is None:
        total = dados.get("episodes") if tipo == ObraNaLista.ANIME else dados.get("chapters")
    try:
        total = int(total) if total not in (None, "", 0, "0") else None
    except (TypeError, ValueError):
        return None, _erro("Quantidade total de episódios/capítulos inválida.")
    if total is not None and total < 0:
        return None, _erro("A quantidade total não pode ser negativa.")

    ano = dados.get("year", dados.get("ano"))
    try:
        ano = int(ano) if ano not in (None, "", 0, "0") else None
    except (TypeError, ValueError):
        return None, _erro("Ano da obra inválido.")
    if ano is not None and not (1900 <= ano <= 2200):
        ano = None

    return {
        "anilist_id": anilist_id,
        "tipo": tipo,
        "titulo": titulo,
        "capa": capa,
        "generos": generos,
        "total_itens": total,
        "ano": ano,
    }, None


def _obter_ou_atualizar_obra(dados):
    obra, criada = ObraNaLista.objects.get_or_create(
        anilist_id=dados["anilist_id"],
        defaults={
            "tipo": dados["tipo"],
            "titulo": dados["titulo"],
            "capa": dados["capa"],
            "generos": dados["generos"],
            "total_itens": dados["total_itens"],
            "ano": dados["ano"],
        },
    )

    if not criada:
        # Atualiza os metadados com os dados mais recentes vindos do AniList.
        obra.tipo = dados["tipo"]
        obra.titulo = dados["titulo"]
        obra.capa = dados["capa"]
        obra.generos = dados["generos"]
        if dados["total_itens"] is not None:
            obra.total_itens = dados["total_itens"]
        if dados["ano"] is not None:
            obra.ano = dados["ano"]
        obra.save()

    return obra, criada


def _serializar_obra(obra):
    numeros = list(obra.itens_concluidos.values_list("numero", flat=True))
    anime = obra.tipo == ObraNaLista.ANIME
    return {
        "id": obra.anilist_id,
        "title": obra.titulo,
        "coverImage": obra.capa,
        "type": obra.tipo,
        "genres": obra.generos or [],
        "episodes": obra.total_itens if anime else None,
        "chapters": obra.total_itens if not anime else None,
        "year": obra.ano,
        "progress": {
            "watchedEpisodes": numeros if anime else [],
            "readChapters": numeros if not anime else [],
        },
    }



@require_http_methods(["GET", "POST"])
def api_minha_lista(request):
    if request.method == "GET":
        obras = ObraNaLista.objects.prefetch_related("itens_concluidos").all()
        return JsonResponse({"obras": [_serializar_obra(obra) for obra in obras]})

    dados, erro = _ler_json(request)
    if erro:
        return erro
    metadados, erro = _validar_metadados(dados)
    if erro:
        return erro

    with transaction.atomic():
        obra, criada = _obter_ou_atualizar_obra(metadados)

    return JsonResponse({
        "mensagem": "Obra adicionada à lista." if criada else "A obra já estava na lista.",
        "criada": criada,
        "obra": _serializar_obra(obra),
    }, status=201 if criada else 200)


@require_http_methods(["GET", "POST", "PUT"])
def api_progresso(request):
    if request.method == "GET":
        try:
            anilist_id = int(request.GET.get("id", ""))
        except (TypeError, ValueError):
            return _erro("Informe um ID válido na query string.")
        if anilist_id <= 0:
            return _erro("ID do AniList inválido.")

        obra = ObraNaLista.objects.filter(
            anilist_id=anilist_id,
        ).prefetch_related("itens_concluidos").first()

        if obra is None:
            return JsonResponse({"existe": False, "itens": []})

        numeros = list(obra.itens_concluidos.values_list("numero", flat=True))
        return JsonResponse({"existe": True, "itens": numeros})

    dados, erro = _ler_json(request)
    if erro:
        return erro
    metadados, erro = _validar_metadados(dados)
    if erro:
        return erro

    # Valida a operação antes de criar/alterar a obra no banco.
    if request.method == "POST":
        try:
            numero = int(dados.get("number"))
        except (TypeError, ValueError):
            return _erro("Número do episódio/capítulo inválido.")
        if numero < 1:
            return _erro("O número do episódio/capítulo precisa ser positivo.")
        if metadados["total_itens"] is not None and numero > metadados["total_itens"]:
            return _erro("O número informado ultrapassa o total cadastrado para a obra.")
        if not isinstance(dados.get("watched"), bool):
            return _erro("O campo watched precisa ser verdadeiro ou falso.")
    else:  # PUT: substitui a lista completa de itens concluídos.
        itens = dados.get("itens", [])
        if not isinstance(itens, list):
            return _erro("O campo itens precisa ser uma lista de números.")
        if len(itens) > 3000:
            return _erro("Quantidade de itens acima do limite permitido.")
        try:
            numeros = sorted({int(item) for item in itens})
        except (TypeError, ValueError):
            return _erro("A lista contém um número inválido.")
        if any(item < 1 for item in numeros):
            return _erro("Os números dos episódios/capítulos precisam ser positivos.")
        if metadados["total_itens"] is not None and any(
            item > metadados["total_itens"] for item in numeros
        ):
            return _erro("A lista contém um item acima do total cadastrado para a obra.")

    with transaction.atomic():
        obra, _ = _obter_ou_atualizar_obra(metadados)

        if request.method == "POST":
            if dados["watched"]:
                ItemConcluido.objects.get_or_create(obra=obra, numero=numero)
            else:
                ItemConcluido.objects.filter(obra=obra, numero=numero).delete()
        else:
            obra.itens_concluidos.all().delete()
            ItemConcluido.objects.bulk_create([
                ItemConcluido(obra=obra, numero=item)
                for item in numeros
            ])

    obra.refresh_from_db()
    return JsonResponse({
        "mensagem": "Progresso sincronizado com sucesso.",
        "itens": list(obra.itens_concluidos.values_list("numero", flat=True)),
    })
