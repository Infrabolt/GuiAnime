const API_URL = "https://graphql.anilist.co";

const capa = document.getElementById("capa");
const titulo = document.getElementById("titulo");
const status = document.getElementById("status");
const tipo = document.getElementById("tipo");
const generos = document.getElementById("generos");
const ano = document.getElementById("ano");
const progressoTexto = document.querySelector(".dados_obra #progresso");
const sinopse = document.getElementById("sinopse");
const temporadas = document.getElementById("temporadas");
const botoesTemp = document.getElementById("botoes_temp");
const tituloProgresso = document.querySelector(".episodios h2");
const listaEp = document.getElementById("lista_ep");
const contadorEp = document.getElementById("contador_ep");
const anterior = document.getElementById("anterior");
const proximo = document.getElementById("proximo");
const salvarProgresso = document.getElementById("salvar-progresso");
const adicionarLista = document.getElementById("adicionar-lista");
const popup = document.getElementById("popup");
const popupTitulo = document.getElementById("popup_titulo");
const popupMensagem = document.getElementById("popup_mensagem");
const fecharPopup = document.getElementById("fechar_popup");

// O template Django fornece estas URLs por data attributes.
const integracaoDjango = document.getElementById("integracao-django");
const URL_API_LISTA = integracaoDjango?.dataset.apiListaUrl;
const URL_API_PROGRESSO = integracaoDjango?.dataset.apiProgressoUrl;

const parametros = new URLSearchParams(window.location.search);
const idObra = Number(parametros.get("id"));
const tipoObra = (parametros.get("tipo") || "ANIME").toUpperCase();

let obraAtual = null;
let listaTemporadas = [];
let temporadaSelecionada = 0;
let episodiosSelecionados = new Set();
let paginaAtual = 0;
let filaProgresso = Promise.resolve();
const ITENS_POR_PAGINA = 6;

function obterCookie(nome) {
    const cookies = document.cookie ? document.cookie.split(";") : [];
    for (const cookie of cookies) {
        const item = cookie.trim();
        if (item.startsWith(`${nome}=`)) {
            return decodeURIComponent(item.substring(nome.length + 1));
        }
    }
    return null;
}

async function requisicaoDjango(url, opcoes = {}) {
    const metodo = (opcoes.method || "GET").toUpperCase();
    const headers = {
        "Accept": "application/json",
        ...(opcoes.headers || {})
    };

    if (["POST", "PUT", "PATCH", "DELETE"].includes(metodo)) {
        headers["Content-Type"] = "application/json";
        const csrfToken = obterCookie("csrftoken");
        if (csrfToken) headers["X-CSRFToken"] = csrfToken;
    }

    const resposta = await fetch(url, {
        ...opcoes,
        method: metodo,
        headers,
        credentials: "same-origin"
    });

    let dados = {};
    try {
        dados = await resposta.json();
    } catch {
        dados = {};
    }

    if (resposta.status === 403) {
        const erro = new Error(
            "O Django recusou a requisição (CSRF). Atualize a página e tente novamente."
        );
        erro.status = 403;
        throw erro;
    }
    if (!resposta.ok) {
        const erro = new Error(dados.erro || "Não foi possível comunicar com o servidor.");
        erro.status = resposta.status;
        throw erro;
    }
    return dados;
}

function montarUrlProgresso(id, tipoMedia) {
    const url = new URL(URL_API_PROGRESSO, window.location.origin);
    url.searchParams.set("id", id);
    url.searchParams.set("tipo", tipoMedia);
    return url.toString();
}

function dadosDaObraParaDjango(obra) {
    const total = ehManga(obra) ? obra.chapters : obra.episodes;
    return {
        id: obra.id,
        type: obra.type,
        title: obterTitulo(obra),
        coverImage: obra.coverImage?.extraLarge || obra.coverImage?.large || "",
        genres: obra.genres || [],
        total_items: total || null,
        year: obra.seasonYear || obra.startDate?.year || null
    };
}

async function carregarProgresso(id, tipoMedia) {
    try {
        const dados = await requisicaoDjango(
            montarUrlProgresso(id, tipoMedia),
            { method: "GET" }
        );
        return new Set(dados.itens || []);
    } catch (erro) {
        throw erro;
    }
}

function enfileirarSalvamento(operacao) {
    // Mantém a ordem dos cliques e evita gravações concorrentes no SQLite.
    const proxima = filaProgresso.catch(() => {}).then(operacao);
    filaProgresso = proxima;
    return proxima;
}

function sincronizarItemComDjango(numero, marcado) {
    if (!obraAtual) return Promise.resolve();
    const payload = {
        ...dadosDaObraParaDjango(obraAtual),
        number: numero,
        watched: marcado
    };

    // POST altera somente o item clicado; a fila preserva a ordem das mudanças.
    return enfileirarSalvamento(() => requisicaoDjango(URL_API_PROGRESSO, {
        method: "POST",
        body: JSON.stringify(payload)
    }));
}

async function consultarAniList(query, variables = {}) {
    const resposta = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
        },
        body: JSON.stringify({ query, variables })
    });

    const resultado = await resposta.json();
    if (!resposta.ok || resultado.errors) {
        throw new Error(
            resultado.errors?.[0]?.message || "Não foi possível consultar o AniList."
        );
    }
    return resultado.data;
}

async function buscarObra(id) {
    const query = `
        query ($id: Int) {
            Media(id: $id) {
                id
                type
                format
                title { romaji english native }
                coverImage { large extraLarge }
                genres
                episodes
                chapters
                status
                seasonYear
                startDate { year }
                description
                relations {
                    edges {
                        relationType
                        node {
                            id
                            type
                            format
                            title { romaji english native }
                            coverImage { large }
                            episodes
                            chapters
                            seasonYear
                            startDate { year }
                        }
                    }
                }
            }
        }
    `;

    const dados = await consultarAniList(query, { id });
    if (!dados.Media) throw new Error("Obra não encontrada no AniList.");
    return dados.Media;
}

function obterTitulo(obra) {
    if (!obra?.title) return "Título não informado";
    return obra.title.english || obra.title.romaji ||
        obra.title.native || "Título não informado";
}

function formatarStatus(valor) {
    const statusMap = {
        FINISHED: "Finalizado",
        RELEASING: "Em andamento",
        NOT_YET_RELEASED: "Não lançado",
        CANCELLED: "Cancelado",
        HIATUS: "Em pausa"
    };
    return statusMap[valor] || "Não informado";
}

function ehManga(obra) {
    return obra?.type === "MANGA";
}

function mostrarInformacoes(obra) {
    obraAtual = obra;
    capa.src = obra.coverImage?.extraLarge || obra.coverImage?.large || "";
    capa.alt = obterTitulo(obra);
    titulo.textContent = obterTitulo(obra);
    status.textContent = formatarStatus(obra.status);
    tipo.textContent = ehManga(obra) ? "Mangá" : "Anime";
    generos.textContent = obra.genres?.length
        ? obra.genres.join(" / ")
        : "Não informado";
    ano.textContent = obra.seasonYear || obra.startDate?.year || "Não informado";
    sinopse.textContent = obra.description
        ? obra.description.replace(/<[^>]*>/g, "")
        : "Sinopse não disponível.";

    atualizarProgressoTexto();
    tituloProgresso.textContent = ehManga(obra)
        ? "Capítulos lidos"
        : "Episódios assistidos";
}

function obterTemporadas(obra) {
    const relacionadas = [];
    if (obra.relations?.edges) {
        obra.relations.edges.forEach(edge => {
            const relacionada = edge.node;
            const relacao = edge.relationType;
            if (
                (relacao === "PREQUEL" || relacao === "SEQUEL") &&
                relacionada.type === "ANIME" &&
                relacionada.id !== obra.id
            ) {
                relacionadas.push(relacionada);
            }
        });
    }

    const todas = [...relacionadas, obra];
    todas.sort((a, b) => {
        const anoA = a.seasonYear || a.startDate?.year || 9999;
        const anoB = b.seasonYear || b.startDate?.year || 9999;
        if (anoA !== anoB) return anoA - anoB;
        return a.id - b.id;
    });
    return [...new Map(todas.map(item => [item.id, item])).values()];
}

function mostrarTemporadas() {
    botoesTemp.innerHTML = "";
    if (ehManga(obraAtual) || listaTemporadas.length <= 1) {
        temporadas.hidden = true;
        return;
    }

    temporadas.hidden = false;
    listaTemporadas.forEach((obra, indice) => {
        const botao = document.createElement("button");
        botao.textContent = `${indice + 1}ª temporada`;
        if (indice === temporadaSelecionada) botao.classList.add("ativo");

        botao.addEventListener("click", async () => {
            temporadaSelecionada = indice;
            document.querySelectorAll(".botoes_temp button")
                .forEach(item => item.classList.remove("ativo"));
            botao.classList.add("ativo");
            await selecionarTemporada(obra.id);
        });
        botoesTemp.appendChild(botao);
    });
}

async function selecionarTemporada(id) {
    try {
        obraAtual = await buscarObra(id);
        episodiosSelecionados = await carregarProgresso(obraAtual.id, obraAtual.type);
        mostrarInformacoes(obraAtual);
        paginaAtual = 0;
        mostrarEpisodios();
    } catch (erro) {
        console.error("Erro ao selecionar temporada:", erro);
        mostrarPopup("Não foi possível carregar o progresso", erro.message);
    }
}

function atualizarProgressoTexto() {
    if (!obraAtual) return;
    const total = ehManga(obraAtual) ? obraAtual.chapters : obraAtual.episodes;
    progressoTexto.textContent =
        `${episodiosSelecionados.size}/${total || "?"} ` +
        `${ehManga(obraAtual) ? "capítulos" : "episódios"}`;
}

function mostrarEpisodios() {
    listaEp.innerHTML = "";
    const total = ehManga(obraAtual) ? obraAtual.chapters : obraAtual.episodes;
    const inicio = paginaAtual * ITENS_POR_PAGINA + 1;
    const fim = total
        ? Math.min(inicio + ITENS_POR_PAGINA - 1, total)
        : inicio + ITENS_POR_PAGINA - 1;

    for (let numero = inicio; numero <= fim; numero++) {
        const botao = document.createElement("button");
        botao.textContent = numero;
        botao.setAttribute("aria-pressed", episodiosSelecionados.has(numero) ? "true" : "false");
        if (episodiosSelecionados.has(numero)) botao.classList.add("ativo");

        botao.addEventListener("click", async () => {
            if (botao.disabled) return;
            const estavaMarcado = episodiosSelecionados.has(numero);
            const novoEstado = !estavaMarcado;

            if (novoEstado) episodiosSelecionados.add(numero);
            else episodiosSelecionados.delete(numero);

            botao.classList.toggle("ativo", novoEstado);
            botao.setAttribute("aria-pressed", novoEstado ? "true" : "false");
            atualizarProgressoTexto();
            atualizarContador();
            botao.disabled = true;

            try {
                // Cada clique é enviado imediatamente ao Django.
                // O endpoint também cria a obra na lista, se ainda não existir.
                await sincronizarItemComDjango(numero, novoEstado);
            } catch (erro) {
                // Reverte a interface se o servidor não confirmar a alteração.
                if (estavaMarcado) episodiosSelecionados.add(numero);
                else episodiosSelecionados.delete(numero);
                botao.classList.toggle("ativo", estavaMarcado);
                botao.setAttribute("aria-pressed", estavaMarcado ? "true" : "false");
                atualizarProgressoTexto();
                atualizarContador();
                mostrarPopup("Não foi possível salvar", erro.message);
            } finally {
                botao.disabled = false;
            }
        });

        listaEp.appendChild(botao);
    }

    atualizarContador();
    anterior.disabled = paginaAtual === 0;
    proximo.disabled = total ? fim >= total : false;
}

function atualizarContador() {
    const total = ehManga(obraAtual) ? obraAtual.chapters : obraAtual.episodes;
    const inicio = paginaAtual * ITENS_POR_PAGINA + 1;
    const fim = total
        ? Math.min(inicio + ITENS_POR_PAGINA - 1, total)
        : inicio + ITENS_POR_PAGINA - 1;
    contadorEp.textContent =
        `Exibindo ${ehManga(obraAtual) ? "capítulos" : "episódios"} ` +
        `${inicio}–${fim} de ${total || "quantidade não informada"}`;
}

anterior.addEventListener("click", () => {
    if (paginaAtual > 0) {
        paginaAtual--;
        mostrarEpisodios();
    }
});

proximo.addEventListener("click", () => {
    const total = ehManga(obraAtual) ? obraAtual.chapters : obraAtual.episodes;
    if (total && (paginaAtual + 1) * ITENS_POR_PAGINA >= total) return;
    paginaAtual++;
    mostrarEpisodios();
});

salvarProgresso.addEventListener("click", async () => {
    if (!obraAtual) return;
    salvarProgresso.disabled = true;
    try {
        const payload = {
            ...dadosDaObraParaDjango(obraAtual),
            itens: [...episodiosSelecionados].sort((a, b) => a - b)
        };
        await enfileirarSalvamento(() => requisicaoDjango(URL_API_PROGRESSO, {
            method: "PUT",
            body: JSON.stringify(payload)
        }));
        atualizarProgressoTexto();
        mostrarPopup("Progresso salvo!", "Seu progresso foi sincronizado com o banco de dados.");
    } catch (erro) {
        mostrarPopup("Erro ao salvar progresso", erro.message);
    } finally {
        salvarProgresso.disabled = false;
    }
});

adicionarLista.addEventListener("click", async () => {
    if (!obraAtual) return;
    adicionarLista.disabled = true;
    try {
        const dados = await requisicaoDjango(URL_API_LISTA, {
            method: "POST",
            body: JSON.stringify(dadosDaObraParaDjango(obraAtual))
        });
        mostrarPopup(
            dados.criada ? "Obra adicionada!" : "Obra já adicionada!",
            dados.criada
                ? "A obra foi adicionada à sua lista pessoal."
                : "Essa obra já estava na sua lista."
        );
    } catch (erro) {
        mostrarPopup("Não foi possível adicionar", erro.message);
    } finally {
        adicionarLista.disabled = false;
    }
});

function mostrarPopup(tituloTexto, mensagem) {
    popupTitulo.textContent = tituloTexto;
    popupMensagem.textContent = mensagem;
    popup.hidden = false;
}

fecharPopup.addEventListener("click", () => {
    popup.hidden = true;
});

async function iniciarDetalhes() {
    try {
        if (!URL_API_LISTA || !URL_API_PROGRESSO) {
            throw new Error(
                "URLs da API do Django ausentes. Confira o elemento #integracao-django no template."
            );
        }
        if (!Number.isInteger(idObra) || idObra <= 0) {
            throw new Error("ID da obra não encontrado na URL.");
        }
        if (!["ANIME", "MANGA"].includes(tipoObra)) {
            throw new Error("Tipo de obra inválido na URL.");
        }

        obraAtual = await buscarObra(idObra);
        if (tipoObra !== obraAtual.type) {
            throw new Error("O tipo informado não corresponde à obra encontrada.");
        }

        episodiosSelecionados = await carregarProgresso(obraAtual.id, obraAtual.type);
        mostrarInformacoes(obraAtual);

        if (ehManga(obraAtual)) {
            temporadas.hidden = true;
        } else {
            listaTemporadas = obterTemporadas(obraAtual);
            temporadaSelecionada = listaTemporadas.findIndex(
                item => item.id === obraAtual.id
            );
            if (temporadaSelecionada < 0) temporadaSelecionada = 0;
            mostrarTemporadas();
        }
        mostrarEpisodios();
    } catch (erro) {
        console.error("Erro ao carregar detalhes:", erro);
        titulo.textContent = "Não foi possível carregar a obra.";
        sinopse.textContent = erro.message;
    }
}

iniciarDetalhes();
