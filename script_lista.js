

// OBRAS DE EXEMPLO
// Depois substituiremos esses dados pelos dados da API AniList.

const obras = [
    {
        anilistId: 16498,
        titulo: "Shingeki no Kyojin",
        tipo: "anime",
        genero: "Ação, Drama",
        capa: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/b16498.jpg",
        assistidos: 25,
        total: 25
    },
    {
        anilistId: 101922,
        titulo: "Kimetsu no Yaiba",
        tipo: "anime",
        genero: "Ação, Fantasia",
        capa: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/b101922.jpg",
        assistidos: 12,
        total: 26
    },
    {
        anilistId: 113415,
        titulo: "Jujutsu Kaisen",
        tipo: "anime",
        genero: "Ação, Sobrenatural",
        capa: "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/b113415.jpg",
        assistidos: 0,
        total: 24
    },
    {
        anilistId: 30002,
        titulo: "Berserk",
        tipo: "manga",
        genero: "Ação, Fantasia",
        capa: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/b30002.jpg",
        assistidos: 0,
        total: 0
    },
    {
        anilistId: 30013,
        titulo: "One Piece",
        tipo: "manga",
        genero: "Aventura, Fantasia",
        capa: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/b30013.jpg",
        assistidos: 50,
        total: 100
    }
];


// ELEMENTOS DO HTML

const areaObras = document.getElementById("obras");
const campoPesquisa = document.getElementById("pesquisa");
const filtroStatus = document.getElementById("status");
const filtroTipo = document.getElementById("tipo");
const mensagemVazia = document.querySelector(".lista_vazia");


// IDENTIFICAR O STATUS DA OBRA

function identificarStatus(obra) {

    if (obra.assistidos === 0) {
        return {
            texto: "Na lista",
            classe: "planejado"
        };
    }

    if (obra.total > 0 && obra.assistidos >= obra.total) {
        return {
            texto: "Finalizado",
            classe: "concluido"
        };
    }

    return {
        texto: "Maratonando",
        classe: "andamento"
    };
}


// CRIAR O CARD DE CADA OBRA

function criarCard(obra) {

    const status = identificarStatus(obra);

    const porcentagem = obra.total > 0
        ? Math.min((obra.assistidos / obra.total) * 100, 100)
        : 0;

    const restante = obra.total > 0
        ? Math.max(obra.total - obra.assistidos, 0)
        : "Não informado";

    const unidade = obra.tipo === "anime"
        ? "episódios"
        : "capítulos";

    const nomeTipo = obra.tipo === "anime"
        ? "Anime"
        : "Mangá";

    const classeBarra = status.classe === "concluido"
        ? "progresso concluido-barra"
        : "progresso";

    return `
        <a href="detalhes.html?id=${obra.anilistId}&tipo=${obra.tipo}"
            class="card-obra">

            <img src="${obra.capa}"
                alt="Capa de ${obra.titulo}">

            <div class="informacoes">

                <h2>${obra.titulo}</h2>

                <p>${nomeTipo}</p>

                <p>${obra.genero}</p>

                <span class="status ${status.classe}">
                    ${status.texto}
                </span>

                <div class="progresso-texto">
                    <span>${obra.assistidos}/${obra.total || "?"}</span>
                    <span>${Math.round(porcentagem)}%</span>
                </div>

                <div class="barra-progresso">
                    <div class="${classeBarra}"
                        style="width: ${porcentagem}%">
                    </div>
                </div>

                <p>
                    Restam ${restante} ${unidade}
                </p>

            </div>

        </a>
    `;
}


// EXIBIR AS OBRAS NA TELA

function mostrarObras(lista) {

    areaObras.innerHTML = lista
        .map(obra => criarCard(obra))
        .join("");

    if (lista.length === 0) {
        mensagemVazia.hidden = false;
    } else {
        mensagemVazia.hidden = true;
    }
}


// PESQUISAR E FILTRAR AS OBRAS

function filtrarObras() {

    const pesquisa = campoPesquisa.value.toLowerCase().trim();

    const statusSelecionado = filtroStatus.value;
    const tipoSelecionado = filtroTipo.value;

    const resultado = obras.filter(obra => {

        const nomeCorresponde = obra.titulo
            .toLowerCase()
            .includes(pesquisa);

        const status = identificarStatus(obra);

        const statusCorresponde =
            statusSelecionado === "todos" ||
            status.classe === statusSelecionado;

        const tipoCorresponde =
            tipoSelecionado === "todos" ||
            obra.tipo === tipoSelecionado;

        return nomeCorresponde &&
            statusCorresponde &&
            tipoCorresponde;
    });

    mostrarObras(resultado);
}


// EVENTOS DOS FILTROS

campoPesquisa.addEventListener("input", filtrarObras);

filtroStatus.addEventListener("change", filtrarObras);

filtroTipo.addEventListener("change", filtrarObras);


// MOSTRAR AS OBRAS AO ABRIR A PÁGINA

mostrarObras(obras);

