const API_URL = "https://graphql.anilist.co";
const CHAVE_STORAGE = "gaido_obras";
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

const parametros = new URLSearchParams(window.location.search);
const idObra = Number(parametros.get("id"));
const tipoObra = (parametros.get("tipo") || "ANIME").toUpperCase();

let obraAtual = null;
let obraPrincipal = null;
let listaTemporadas = [];
let temporadaSelecionada = 0;
let episodiosSelecionados = new Set();
let paginaAtual = 0;

const ITENS_POR_PAGINA = 6;
function obterLista() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_STORAGE)) || [];
    } catch {
        return [];
    }
}

function salvarLista(lista) {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(lista));
}

async function consultarAniList(query, variables = {}) {
    const resposta = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
        },
        body: JSON.stringify({
            query,
            variables
        })
    });

    if (!resposta.ok) {
        throw new Error("Não foi possível consultar a AniList.");
    }

    const resultado = await resposta.json();

    if (resultado.errors) {
        throw new Error(resultado.errors[0].message);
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
                title {
                    romaji
                    english
                    native
                }
                coverImage {
                    large
                    extraLarge
                }
                genres
                episodes
                chapters
                status
                seasonYear
                startDate {
                    year
                }
                description
                relations {
                    edges {
                        relationType
                        node {
                            id
                            type
                            format
                            title {
                                romaji
                                english
                                native
                            }
                            coverImage {
                                large
                                extraLarge
                            }
                            episodes
                            chapters
                            status
                            seasonYear
                            startDate {
                                year
                            }
                        }
                    }
                }
            }
        }
    `;

    const dados = await consultarAniList(query, { id });

    if (!dados.Media) {
        throw new Error("Obra não encontrada.");
    }

    return dados.Media;
}

function obterTitulo(obra) {
    return obra?.title?.english ||
        obra?.title?.romaji ||
        obra?.title?.native ||
        "Título não informado";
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
    return obra.type === "MANGA";
}

function obterAno(obra) {
    return obra.seasonYear ||
        obra.startDate?.year ||
        "Não informado";
}

function mostrarInformacoes(obra) {
    obraAtual = obra;

    capa.src = obra.coverImage?.extraLarge ||
        obra.coverImage?.large ||
        "";

    capa.alt = obterTitulo(obra);

    titulo.textContent = obterTitulo(obra);
    status.textContent = formatarStatus(obra.status);
    tipo.textContent = ehManga(obra) ? "Mangá" : "Anime";

    generos.textContent = obra.genres?.length
        ? obra.genres.join(" / ")
        : "Não informado";

    ano.textContent = obterAno(obra);

    sinopse.textContent = obra.description
        ? obra.description.replace(/<[^>]*>/g, "")
        : "Sinopse não disponível.";

    tituloProgresso.textContent = ehManga(obra)
        ? "Capítulos lidos"
        : "Episódios assistidos";

    atualizarProgressoTexto();
}

function obterTemporadas(obra) {
    const relacionadas = [];

    if (obra.relations?.edges) {
        obra.relations.edges.forEach(edge => {
            const relacionada = edge.node;

            if (
                (edge.relationType === "PREQUEL" ||
                    edge.relationType === "SEQUEL") &&
                relacionada.type === "ANIME"
            ) {
                relacionadas.push(relacionada);
            }
        });
    }

    const todas = [...relacionadas, obra];

    const unicas = [
        ...new Map(
            todas.map(item => [item.id, item])
        ).values()
    ];

    unicas.sort((a, b) => {
        const anoA = a.seasonYear || a.startDate?.year || 9999;
        const anoB = b.seasonYear || b.startDate?.year || 9999;
        return anoA - anoB || a.id - b.id;
    });

    return unicas;
}

function mostrarTemporadas() {
    botoesTemp.innerHTML = "";

    if (ehManga(obraPrincipal) || listaTemporadas.length <= 1) {
        temporadas.hidden = true;
        return;
    }

    temporadas.hidden = false;

    listaTemporadas.forEach((obra, indice) => {
        const botao = document.createElement("button");
        botao.textContent = `${indice + 1}ª temporada`;

        if (indice === temporadaSelecionada) {
            botao.classList.add("ativo");
        }

        botao.addEventListener("click", async () => {
            temporadaSelecionada = indice;
            document.querySelectorAll(".botoes_temp button")
                .forEach(b => b.classList.remove("ativo"));
            botao.classList.add("ativo");
            await selecionarTemporada(obra.id);
        });
        botoesTemp.appendChild(botao);
    });
}

function obterProgresso(id) {
    const lista = obterLista();

    const obra = lista.find(item =>
        Number(item.id) === Number(id)
    );

    if (!obra?.progress) {
        return [];
    }

    return ehManga(obraAtual)
        ? obra.progress.readChapters || []
        : obra.progress.watchedEpisodes || [];
}

async function selecionarTemporada(id) {
    try {
        obraAtual = await buscarObra(id);
        episodiosSelecionados = new Set(obterProgresso(id));
        mostrarInformacoes(obraAtual);
        paginaAtual = 0;
        mostrarEpisodios();

    } catch (erro) {
        console.error(erro);
    }
}

function atualizarProgressoTexto() {
    if (!obraAtual) return;
    const total = ehManga(obraAtual)
        ? obraAtual.chapters
        : obraAtual.episodes;

    const quantidade = episodiosSelecionados.size;

    progressoTexto.textContent =
        `${quantidade}/${total || "?"} ${
            ehManga(obraAtual) ? "capítulos" : "episódios"
        }`;
}

function mostrarEpisodios() {
    listaEp.innerHTML = "";
    const total = ehManga(obraAtual)
        ? obraAtual.chapters
        : obraAtual.episodes;

    const inicio = paginaAtual * ITENS_POR_PAGINA + 1;

    const fim = total
        ? Math.min(inicio + ITENS_POR_PAGINA - 1, total)
        : inicio + ITENS_POR_PAGINA - 1;

    for (let numero = inicio; numero <= fim; numero++) {
        const botao = document.createElement("button");

        botao.textContent = numero;

        if (episodiosSelecionados.has(numero)) {
            botao.classList.add("ativo");
        }

        botao.addEventListener("click", () => {
            if (episodiosSelecionados.has(numero)) {
                episodiosSelecionados.delete(numero);
            } else {
                episodiosSelecionados.add(numero);
            }

            botao.classList.toggle("ativo");
            atualizarProgressoTexto();
            atualizarContador();
        });

        listaEp.appendChild(botao);
    }

    atualizarContador();
    anterior.disabled = paginaAtual === 0;
    proximo.disabled = total
        ? fim >= total
        : false;
}

function atualizarContador() {
    const total = ehManga(obraAtual)
        ? obraAtual.chapters
        : obraAtual.episodes;

    const inicio = paginaAtual * ITENS_POR_PAGINA + 1;

    const fim = total
        ? Math.min(inicio + ITENS_POR_PAGINA - 1, total)
        : inicio + ITENS_POR_PAGINA - 1;

    contadorEp.textContent =
        `Exibindo ${ehManga(obraAtual) ? "capítulos" : "episódios"} ${inicio}–${fim} de ${total || "quantidade não informada"}`;
}

anterior.addEventListener("click", () => {
    if (paginaAtual > 0) {
        paginaAtual--;
        mostrarEpisodios();
    }
});

proximo.addEventListener("click", () => {
    const total = ehManga(obraAtual)
        ? obraAtual.chapters
        : obraAtual.episodes;

    if (total && (paginaAtual + 1) * ITENS_POR_PAGINA >= total) {
        return;
    }

    paginaAtual++;
    mostrarEpisodios();
});

salvarProgresso.addEventListener("click", () => {
    if (!obraAtual) return;
    const lista = obterLista();
    const indice = lista.findIndex(item =>
        Number(item.id) === Number(obraAtual.id)
    );

    if (indice === -1) {
        mostrarPopup(
            "Adicione a obra primeiro!",
            "Adicione esta obra à sua lista antes de salvar o progresso."
        );
        return;
    }

    if (!lista[indice].progress) {
        lista[indice].progress = {
            watchedEpisodes: [],
            readChapters: []
        };
    }

    const valores = [...episodiosSelecionados].sort((a, b) => a - b);

    if (ehManga(obraAtual)) {
        lista[indice].progress.readChapters = valores;
    } else {
        lista[indice].progress.watchedEpisodes = valores;
    }
    salvarLista(lista);
    atualizarProgressoTexto();
    mostrarPopup(
        "Progresso salvo!",
        "Seu progresso foi atualizado com sucesso."
    );
});

adicionarLista.addEventListener("click", () => {
    if (!obraPrincipal) return;
    const lista = obterLista();
    const jaExiste = lista.some(item =>
        Number(item.id) === Number(obraPrincipal.id)
    );
    if (jaExiste) {
        mostrarPopup(
            "Obra já adicionada!",
            "Essa obra já está na sua lista."
        );
        return;
    }
    const novaObra = {
        id: obraPrincipal.id,
        title: obterTitulo(obraPrincipal),
        coverImage: obraPrincipal.coverImage?.large || "",
        type: obraPrincipal.type,
        episodes: obraPrincipal.episodes,
        chapters: obraPrincipal.chapters,
        genres: obraPrincipal.genres || [],
        status: obraPrincipal.status,
        seasonYear: obterAno(obraPrincipal),
        progress: {
            watchedEpisodes: [],
            readChapters: []
        }
    };

    lista.push(novaObra);
    salvarLista(lista);
    mostrarPopup(
        "Obra adicionada!",
        "A obra foi adicionada com sucesso à sua lista!"
    );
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
        if (!idObra) {
            throw new Error("ID da obra não encontrado na URL.");
        }
        obraPrincipal = await buscarObra(idObra);
        if (tipoObra === "MANGA" && obraPrincipal.type !== "MANGA") {
            throw new Error("A obra informada não é um mangá.");
        }
        if (tipoObra === "ANIME" && obraPrincipal.type !== "ANIME") {
            throw new Error("A obra informada não é um anime.");
        }

        obraAtual = obraPrincipal;
        episodiosSelecionados = new Set(
            obterProgresso(obraAtual.id)
        );

        mostrarInformacoes(obraAtual);

        if (ehManga(obraAtual)) {
            temporadas.hidden = true;
        } else {
            listaTemporadas = obterTemporadas(obraAtual);
            temporadaSelecionada = listaTemporadas.findIndex(
                item => item.id === obraAtual.id
            );
            if (temporadaSelecionada < 0) {
                temporadaSelecionada = 0;
            }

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
