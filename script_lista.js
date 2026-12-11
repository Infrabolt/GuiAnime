const CHAVE_STORAGE = "gaido_obras";
const containerObras = document.getElementById("obras");
const campoPesquisa = document.getElementById("pesquisa");
const filtroStatus = document.getElementById("status");
const filtroTipo = document.getElementById("tipo");
const mensagemVazia = document.querySelector(".lista_vazia");

function buscarObras() {
    const obrasSalvas = localStorage.getItem(CHAVE_STORAGE);
    return obrasSalvas ? JSON.parse(obrasSalvas) : [];
}

function calcularProgresso(obra) {
    const episodiosAssistidos = obra.progress?.watchedEpisodes || [];
    const capitulosLidos = obra.progress?.readChapters || [];
    let totalConcluido = 0;
    let totalItens = 0;
    if (obra.type === "ANIME") {
        totalConcluido = episodiosAssistidos.length;
        totalItens = Number(obra.episodes) || 0;
    } else {
        totalConcluido = capitulosLidos.length;
        totalItens = Number(obra.chapters) || 0;
    }

    let status;
    let nomeStatus;

    if (totalConcluido === 0) {
        status = "planejado";
        nomeStatus = "Na lista";
    } else if (totalItens > 0 && totalConcluido >= totalItens) {
        status = "concluido";
        nomeStatus = "Finalizado";
    } else {
        status = "andamento";
        nomeStatus = "Maratonando";
    }

    const porcentagem = totalItens > 0
        ? Math.min((totalConcluido / totalItens) * 100, 100)
        : 0;

    return {
        totalConcluido,
        totalItens,
        porcentagem,
        status,
        nomeStatus
    };
}

function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caractere => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[caractere];
    });
}

function criarCard(obra) {
    const progresso = calcularProgresso(obra);
    const tipo = obra.type === "ANIME" ? "Anime" : "Mangá";
    const progressoTexto = progresso.totalItens > 0
        ? `${progresso.totalConcluido} / ${progresso.totalItens}`
        : `${progresso.totalConcluido} / Não informado`;
    const classeBarra = progresso.status === "concluido"
        ? "progresso concluido-barra"
        : "progresso";
    return `
        <a href="detalhes.html?id=${encodeURIComponent(obra.id)}&tipo=${obra.type}"
            class="card-obra">
            <img
                src="${escaparHTML(obra.coverImage)}"
                alt="Capa de ${escaparHTML(obra.title)}"
                onerror="this.src='Assets/capa_padrao.png'"
            >

            <div class="informacoes">

                <h2>${escaparHTML(obra.title)}</h2>

                <p>${tipo}</p>

                <span class="status ${progresso.status}">
                    ${progresso.nomeStatus}
                </span>

                <div class="progresso-texto">
                    <span>Progresso</span>
                    <span>${progressoTexto}</span>
                </div>

                <div class="barra-progresso">
                    <div
                        class="${classeBarra}"
                        style="width: ${progresso.porcentagem}%"
                    ></div>
                </div>

            </div>
        </a>
    `;
}

function mostrarObras() {
    const obras = buscarObras();
    const pesquisa = campoPesquisa.value.toLowerCase().trim();
    const statusSelecionado = filtroStatus.value;
    const tipoSelecionado = filtroTipo.value;
    const obrasFiltradas = obras.filter(obra => {
        const progresso = calcularProgresso(obra);
        const correspondeNome = obra.title
            .toLowerCase()
            .includes(pesquisa);
        const correspondeStatus =
            statusSelecionado === "todos" ||
            progresso.status === statusSelecionado;
        const correspondeTipo =
            tipoSelecionado === "todos" ||
            obra.type.toLowerCase() === tipoSelecionado;
        return correspondeNome &&
            correspondeStatus &&
            correspondeTipo;
    });

    containerObras.innerHTML = "";

    if (obrasFiltradas.length === 0) {
        mensagemVazia.hidden = false;
        containerObras.style.display = "none";
        return;
    }

    mensagemVazia.hidden = true;
    containerObras.style.display = "grid";
    containerObras.innerHTML = obrasFiltradas
        .map(obra => criarCard(obra))
        .join("");
}

campoPesquisa.addEventListener("input", mostrarObras);
filtroStatus.addEventListener("change", mostrarObras);
filtroTipo.addEventListener("change", mostrarObras);
mostrarObras();

