const containerObras = document.getElementById("obras");
const campoPesquisa = document.getElementById("pesquisa");
const filtroStatus = document.getElementById("status");
const filtroTipo = document.getElementById("tipo");
const mensagemVazia = document.querySelector(".lista_vazia");

// URLs e imagem padrão geradas pelo Django no template minha_lista.html.
const URL_API_MINHA_LISTA = containerObras?.dataset.apiMinhaListaUrl;
const URL_DETALHES = containerObras?.dataset.detalhesUrl;
const CAPA_PADRAO = containerObras?.dataset.capaPadraoUrl || "";

let obrasSalvas = [];

function calcularProgresso(obra) {
    const episodiosAssistidos = obra.progress?.watchedEpisodes || [];
    const capitulosLidos = obra.progress?.readChapters || [];
    const totalConcluido = obra.type === "ANIME"
        ? episodiosAssistidos.length
        : capitulosLidos.length;
    const totalItens = Number(
        obra.type === "ANIME" ? obra.episodes : obra.chapters
    ) || 0;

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

    return {
        totalConcluido,
        totalItens,
        porcentagem: totalItens > 0
            ? Math.min((totalConcluido / totalItens) * 100, 100)
            : 0,
        status,
        nomeStatus
    };
}

function montarUrlDetalhes(obra) {
    const url = new URL(URL_DETALHES, window.location.origin);
    url.searchParams.set("id", obra.id);
    url.searchParams.set("tipo", obra.type);
    return url.toString();
}

function criarCard(obra) {
    const progresso = calcularProgresso(obra);
    const tipoTexto = obra.type === "ANIME" ? "Anime" : "Mangá";
    const progressoTexto = progresso.totalItens > 0
        ? `${progresso.totalConcluido} / ${progresso.totalItens}`
        : `${progresso.totalConcluido} / Não informado`;

    const card = document.createElement("a");
    card.href = montarUrlDetalhes(obra);
    card.className = "card-obra";

    const imagem = document.createElement("img");
    imagem.src = obra.coverImage || CAPA_PADRAO;
    imagem.alt = `Capa de ${obra.title}`;
    imagem.loading = "lazy";
    imagem.addEventListener("error", () => {
        if (CAPA_PADRAO && imagem.src !== new URL(CAPA_PADRAO, window.location.origin).href) {
            imagem.src = CAPA_PADRAO;
        }
    }, { once: true });

    const informacoes = document.createElement("div");
    informacoes.className = "informacoes";

    const titulo = document.createElement("h2");
    titulo.textContent = obra.title;
    const tipo = document.createElement("p");
    tipo.textContent = tipoTexto;
    const status = document.createElement("span");
    status.className = `status ${progresso.status}`;
    status.textContent = progresso.nomeStatus;

    const progressoTextoElemento = document.createElement("div");
    progressoTextoElemento.className = "progresso-texto";
    const rotuloProgresso = document.createElement("span");
    rotuloProgresso.textContent = "Progresso";
    const quantidadeProgresso = document.createElement("span");
    quantidadeProgresso.textContent = progressoTexto;
    progressoTextoElemento.append(rotuloProgresso, quantidadeProgresso);

    const barraContainer = document.createElement("div");
    barraContainer.className = "barra-progresso";
    const barra = document.createElement("div");
    barra.className = progresso.status === "concluido"
        ? "progresso concluido-barra"
        : "progresso";
    barra.style.width = `${progresso.porcentagem}%`;
    barraContainer.appendChild(barra);

    informacoes.append(titulo, tipo, status, progressoTextoElemento, barraContainer);
    card.append(imagem, informacoes);
    return card;
}

function mostrarMensagem(titulo, texto) {
    mensagemVazia.hidden = false;
    mensagemVazia.querySelector("h2").textContent = titulo;
    mensagemVazia.querySelector("p").textContent = texto;
    containerObras.style.display = "none";
}

function mostrarObras() {
    const pesquisa = campoPesquisa.value.toLowerCase().trim();
    const statusSelecionado = filtroStatus.value;
    const tipoSelecionado = filtroTipo.value.toLowerCase();

    const filtradas = obrasSalvas.filter(obra => {
        const progresso = calcularProgresso(obra);
        const correspondeNome = obra.title.toLowerCase().includes(pesquisa);
        const correspondeStatus = statusSelecionado === "todos" ||
            progresso.status === statusSelecionado;
        const correspondeTipo = tipoSelecionado === "todos" ||
            obra.type.toLowerCase() === tipoSelecionado;
        return correspondeNome && correspondeStatus && correspondeTipo;
    });

    containerObras.innerHTML = "";
    if (!filtradas.length) {
        mostrarMensagem(
            obrasSalvas.length ? "Nenhuma obra encontrada" : "Sua lista está vazia",
            obrasSalvas.length
                ? "Altere os filtros ou a pesquisa."
                : "Adicione animes ou mangás pela página de detalhes."
        );
        return;
    }

    mensagemVazia.hidden = true;
    containerObras.style.display = "grid";
    filtradas.forEach(obra => containerObras.appendChild(criarCard(obra)));
}

async function carregarLista() {
    if (!URL_API_MINHA_LISTA || !URL_DETALHES) {
        mostrarMensagem(
            "Configuração incompleta",
            "Confira os atributos data-api-minha-lista-url e data-detalhes-url no elemento #obras."
        );
        return;
    }

    containerObras.innerHTML = "<p>Carregando sua lista...</p>";
    try {
        const resposta = await fetch(URL_API_MINHA_LISTA, {
            method: "GET",
            headers: { "Accept": "application/json" },
            credentials: "same-origin"
        });
        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.erro || "Não foi possível carregar sua lista.");
        }

        obrasSalvas = dados.obras || [];
        mostrarObras();
    } catch (erro) {
        console.error("Erro ao carregar a lista:", erro);
        mostrarMensagem("Não foi possível carregar sua lista", erro.message);
    }
}

campoPesquisa.addEventListener("input", mostrarObras);
filtroStatus.addEventListener("change", mostrarObras);
filtroTipo.addEventListener("change", mostrarObras);
carregarLista();
