const API_URL = "https://graphql.anilist.co";
const obras = document.getElementById("obras");
const pesquisa = document.getElementById("pesquisa");
const botoes = document.querySelectorAll(".botao");
const listaVazia = document.querySelector(".lista_vazia");

// A URL de detalhes é gerada pelo Django no atributo data-detalhes-url do HTML.
const URL_DETALHES = obras?.dataset.detalhesUrl;
const POR_PAGINA = 5;

let paginaAtual = 1;
let tipoAtual = "ANIME";
let pesquisaAtual = "";
let existeProximaPagina = false;
let totalObras = 0;
let requisicaoAtual = 0;
let temporizador;

if (!obras || !pesquisa || !listaVazia || !URL_DETALHES) {
    console.error(
        "AniTrack: confira os elementos #obras, #pesquisa, .lista_vazia " +
        "e o atributo data-detalhes-url no template explorar.html."
    );
} else {
    const paginacao = document.createElement("div");
    paginacao.className = "paginacao";
    paginacao.innerHTML = `
        <button id="anterior" aria-label="Página anterior">&#8249;</button>
        <span id="numeroPagina">Página 1</span>
        <button id="proximo" aria-label="Próxima página">&#8250;</button>
    `;
    obras.insertAdjacentElement("afterend", paginacao);

    const botaoAnterior = document.getElementById("anterior");
    const botaoProximo = document.getElementById("proximo");
    const numeroPagina = document.getElementById("numeroPagina");

    async function consultarAniList(query, variables) {
        const resposta = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({ query, variables })
        });

        const dados = await resposta.json();
        if (!resposta.ok || dados.errors) {
            throw new Error(
                dados.errors?.[0]?.message || "Erro ao consultar o AniList."
            );
        }
        return dados;
    }

    async function carregarObras() {
        const idRequisicao = ++requisicaoAtual;
        obras.innerHTML = "<p>Carregando obras...</p>";
        listaVazia.hidden = true;
        paginacao.hidden = true;

        const query = `
            query ($page: Int, $perPage: Int, $type: MediaType,
                   $search: String, $sort: [MediaSort]) {
                Page(page: $page, perPage: $perPage) {
                    pageInfo {
                        currentPage
                        hasNextPage
                        total
                    }
                    media(type: $type, search: $search, sort: $sort) {
                        id
                        title { romaji english native }
                        coverImage { large }
                        genres
                        type
                        episodes
                        chapters
                        format
                    }
                }
            }
        `;

        const variaveis = {
            page: paginaAtual,
            perPage: POR_PAGINA,
            type: tipoAtual,
            search: pesquisaAtual || null,
            sort: pesquisaAtual ? ["SEARCH_MATCH"] : ["POPULARITY_DESC"]
        };

        try {
            const dados = await consultarAniList(query, variaveis);
            if (idRequisicao !== requisicaoAtual) return;

            const resultado = dados.data.Page;
            existeProximaPagina = resultado.pageInfo.hasNextPage;
            totalObras = resultado.pageInfo.total;
            paginaAtual = resultado.pageInfo.currentPage;
            mostrarObras(resultado.media);
            atualizarPaginacao();
        } catch (erro) {
            if (idRequisicao !== requisicaoAtual) return;
            console.error("Erro ao carregar obras:", erro);
            obras.innerHTML = "";
            listaVazia.hidden = false;
            listaVazia.querySelector("h2").textContent =
                "Não foi possível carregar as obras";
            listaVazia.querySelector("p").textContent = erro.message;
        }
    }

    function montarUrlDetalhes(obra) {
        const url = new URL(URL_DETALHES, window.location.origin);
        url.searchParams.set("id", obra.id);
        url.searchParams.set("tipo", obra.type);
        return url.toString();
    }

    function mostrarObras(lista) {
        obras.innerHTML = "";

        if (!lista.length) {
            listaVazia.hidden = false;
            listaVazia.querySelector("h2").textContent = "Nenhuma obra encontrada";
            listaVazia.querySelector("p").textContent =
                "Tente pesquisar outro título.";
            return;
        }

        listaVazia.hidden = true;
        lista.forEach(obra => {
            const titulo = obra.title?.english || obra.title?.romaji ||
                obra.title?.native || "Título não informado";
            const generos = obra.genres?.length
                ? obra.genres.slice(0, 3).join(", ")
                : "Gênero não informado";
            const ehAnime = obra.type === "ANIME";
            const tipoTexto = ehAnime ? "Anime" : "Mangá";
            const quantidade = ehAnime ? obra.episodes : obra.chapters;
            const unidade = ehAnime ? "episódios" : "capítulos";

            const card = document.createElement("a");
            card.className = "card-obra";
            card.href = montarUrlDetalhes(obra);

            const imagem = document.createElement("img");
            imagem.src = obra.coverImage?.large || "";
            imagem.alt = `Capa de ${titulo}`;
            imagem.loading = "lazy";

            const informacoes = document.createElement("div");
            informacoes.className = "informacoes";

            const nome = document.createElement("h2");
            nome.textContent = titulo;
            const tipoElemento = document.createElement("p");
            tipoElemento.className = "tipo-obra";
            tipoElemento.textContent = tipoTexto;
            const genero = document.createElement("p");
            genero.textContent = generos;
            const quantidadeObra = document.createElement("p");
            quantidadeObra.textContent = quantidade
                ? `${quantidade} ${unidade}`
                : `Quantidade não informada de ${unidade}`;

            informacoes.append(nome, tipoElemento, genero, quantidadeObra);
            card.append(imagem, informacoes);
            obras.appendChild(card);
        });
    }

    function atualizarPaginacao() {
        const totalPaginas = Math.ceil(totalObras / POR_PAGINA);
        numeroPagina.textContent = `Página ${paginaAtual} de ${totalPaginas}`;
        botaoAnterior.disabled = paginaAtual === 1;
        botaoProximo.disabled = !existeProximaPagina;
        paginacao.hidden = totalPaginas <= 1;
    }

    botaoAnterior.addEventListener("click", () => {
        if (paginaAtual > 1) {
            paginaAtual--;
            carregarObras();
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    });

    botaoProximo.addEventListener("click", () => {
        if (existeProximaPagina) {
            paginaAtual++;
            carregarObras();
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    });

    pesquisa.addEventListener("input", () => {
        clearTimeout(temporizador);
        temporizador = setTimeout(() => {
            pesquisaAtual = pesquisa.value.trim();
            paginaAtual = 1;
            carregarObras();
        }, 500);
    });

    botoes.forEach(botao => {
        botao.addEventListener("click", () => {
            botoes.forEach(item => item.classList.remove("ativo"));
            botao.classList.add("ativo");
            tipoAtual = botao.textContent.trim().toLowerCase() === "animes"
                ? "ANIME"
                : "MANGA";
            paginaAtual = 1;
            carregarObras();
        });
    });

    if (botoes.length) botoes[0].classList.add("ativo");
    carregarObras();
}
