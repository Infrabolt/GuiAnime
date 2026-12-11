const API_URL = "https://graphql.anilist.co";
const obras = document.getElementById("obras");
const pesquisa = document.getElementById("pesquisa");
const botoes = document.querySelectorAll(".botao");
const listaVazia = document.querySelector(".lista_vazia");
const POR_PAGINA = 5;

let paginaAtual = 1;
let tipoAtual = "ANIME";
let pesquisaAtual = "";
let existeProximaPagina = false;
let totalObras = 0;
let requisicaoAtual = 0;
let temporizador;

const paginacao = document.createElement("div");
paginacao.className = "paginacao";
paginacao.innerHTML = `
    <button id="anterior" aria-label="Página anterior">
        &#8249;
    </button>

    <span id="numeroPagina">Página 1</span>

    <button id="proximo" aria-label="Próxima página">
        &#8250;
    </button>
`;

obras.insertAdjacentElement("afterend", paginacao);

const botaoAnterior = document.getElementById("anterior");
const botaoProximo = document.getElementById("proximo");
const numeroPagina = document.getElementById("numeroPagina");

async function carregarObras() {

    const idRequisicao = ++requisicaoAtual;
    obras.innerHTML = "<p>Carregando obras...</p>";
    listaVazia.hidden = true;
    paginacao.hidden = true;
    const query = `
        query (
            $page: Int,
            $perPage: Int,
            $type: MediaType,
            $search: String,
            $sort: [MediaSort]
        ) {
            Page(page: $page, perPage: $perPage) {

                pageInfo {
                    currentPage
                    hasNextPage
                    total
                }

                media(
                    type: $type,
                    search: $search,
                    sort: $sort
                ) {
                    id

                    title {
                        romaji
                        english
                        native
                    }

                    coverImage {
                        large
                    }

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
        sort: pesquisaAtual
            ? ["SEARCH_MATCH"]
            : ["POPULARITY_DESC"]
    };

    try {
        const resposta = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({
                query: query,
                variables: variaveis
            })
        });

        if (!resposta.ok) {
            throw new Error("Erro ao consultar a API.");
        }

        const dados = await resposta.json();

        if (dados.errors) {
            throw new Error(dados.errors[0].message);
        }

        if (idRequisicao !== requisicaoAtual) {
            return;
        }

        const resultado = dados.data.Page;
        const lista = resultado.media;
        existeProximaPagina = resultado.pageInfo.hasNextPage;
        totalObras = resultado.pageInfo.total;
        paginaAtual = resultado.pageInfo.currentPage;
        mostrarObras(lista);
        atualizarPaginacao();

    } catch (erro) {

        if (idRequisicao !== requisicaoAtual) {
            return;
        }

        console.error("Erro:", erro);
        obras.innerHTML = "";
        listaVazia.hidden = false;
        listaVazia.querySelector("h2").textContent =
            "Não foi possível carregar as obras";
        listaVazia.querySelector("p").textContent =
            "Verifique sua conexão e tente novamente.";

    }
}

function mostrarObras(lista) {
    obras.innerHTML = "";
    if (lista.length === 0) {
        listaVazia.hidden = false;
        listaVazia.querySelector("h2").textContent =
            "Nenhuma obra encontrada";
        listaVazia.querySelector("p").textContent =
            "Tente pesquisar outro título.";
        return;
    }

    listaVazia.hidden = true;

    lista.forEach(obra => {
        const titulo =
            obra.title.english ||
            obra.title.romaji ||
            obra.title.native ||
            "Título não informado";
        const generos = obra.genres.length
            ? obra.genres.slice(0, 3).join(", ")
            : "Gênero não informado";
        const tipo = obra.type === "ANIME"
            ? "Anime"
            : "Mangá";
        const quantidade = obra.type === "ANIME"
            ? obra.episodes
            : obra.chapters;
        const unidade = obra.type === "ANIME"
            ? "episódios"
            : "capítulos";
        const quantidadeTexto = quantidade
            ? `${quantidade} ${unidade}`
            : `Quantidade não informada de ${unidade}`;

        const card = document.createElement("a");
        card.className = "card-obra";
        card.href =
            `detalhes.html?id=${obra.id}&tipo=${obra.type}`;
        const imagem = document.createElement("img");
        imagem.src = obra.coverImage.large;
        imagem.alt = `Capa de ${titulo}`;
        imagem.loading = "lazy";
        const informacoes = document.createElement("div");
        informacoes.className = "informacoes";
        const nome = document.createElement("h2");
        nome.textContent = titulo;
        const tipoObra = document.createElement("p");
        tipoObra.className = "tipo-obra";
        tipoObra.textContent = tipo;
        const genero = document.createElement("p");
        genero.textContent = generos;
        const quantidadeObra = document.createElement("p");
        quantidadeObra.textContent = quantidadeTexto;

        informacoes.appendChild(nome);
        informacoes.appendChild(tipoObra);
        informacoes.appendChild(genero);
        informacoes.appendChild(quantidadeObra);
        card.appendChild(imagem);
        card.appendChild(informacoes);
        obras.appendChild(card);
    });
}

function atualizarPaginacao() {
    const totalPaginas = Math.ceil(totalObras / POR_PAGINA);
    numeroPagina.textContent =
        `Página ${paginaAtual} de ${totalPaginas}`;
    botaoAnterior.disabled = paginaAtual === 1;
    botaoProximo.disabled = !existeProximaPagina;
    paginacao.hidden = totalPaginas <= 1;
}

botaoAnterior.addEventListener("click", () => {
    if (paginaAtual > 1) {
        paginaAtual--;
        carregarObras();
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }
});

botaoProximo.addEventListener("click", () => {
    if (existeProximaPagina) {
        paginaAtual++;
        carregarObras();
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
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
        botoes.forEach(b => b.classList.remove("ativo"));
        botao.classList.add("ativo");
        if (botao.textContent.trim().toLowerCase() === "animes") {
            tipoAtual = "ANIME";
        } else {
            tipoAtual = "MANGA";
        }
        paginaAtual = 1;
        carregarObras();
    });
});

if (botoes.length > 0) {
    botoes[0].classList.add("ativo");
}
carregarObras();
