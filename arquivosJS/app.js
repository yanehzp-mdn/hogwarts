const categorias = {
    characters: "Personagens",
    spells: "Feitiços",
    potions: "Poções",
    creatures: "Criaturas",
    books: "Livros",
    movies: "Filmes"
};

let secaoAtual = "";
let paginaAtual = 1;
let pesquisaAtual = "";
let modal;

document.addEventListener("DOMContentLoaded", () => {

    modal = new bootstrap.Modal(
        document.getElementById("modalDetalhes")
    );

    const parametros = new URLSearchParams(
        window.location.search
    );

    secaoAtual = parametros.get("secao") || "";

    if (categorias[secaoAtual]) {

        document.getElementById("titulo").textContent =
            categorias[secaoAtual];

        document.getElementById("descricao").textContent =
            "Explore os registros disponíveis nesta coleção.";

        carregar();

    } else {

        document.getElementById("titulo").textContent =
            "Biblioteca Mágica";

    }

    document.getElementById("pesquisa")
        .addEventListener("input", evento => {

            pesquisaAtual = evento.target.value.trim();
            paginaAtual = 1;

            if (secaoAtual) {
                carregar();
            }

        });

});


async function carregar() {

    const carregando = document.getElementById("carregando");
    const catalogo = document.getElementById("catalogo");
    const mensagem = document.getElementById("mensagem");

    carregando.classList.remove("d-none");
    mensagem.classList.add("d-none");
    catalogo.innerHTML = "";

    try {

        const resultado = await buscarDados(
            secaoAtual,
            paginaAtual,
            pesquisaAtual
        );

        carregando.classList.add("d-none");

        if (!resultado.data || resultado.data.length === 0) {

            mensagem.textContent =
                "Nenhum registro encontrado.";

            mensagem.classList.remove("d-none");

            document.getElementById("paginacao").innerHTML = "";

            return;
        }

        resultado.data.forEach(item => {
            criarCard(item);
        });

        criarPaginacao(resultado.meta);

    } catch (erro) {

        carregando.classList.add("d-none");

        mensagem.textContent =
            "Não foi possível carregar os dados. Tente novamente.";

        mensagem.classList.remove("d-none");

        console.error(erro);

    }

}


function criarCard(item) {

    const catalogo = document.getElementById("catalogo");

    const nome = item.name || item.title || "Sem nome";

    const descricao =
        item.house ||
        item.effect ||
        item.species ||
        item.author ||
        item.release_date ||
        "Registro do universo mágico.";

    const imagem = item.image || item.cover || "";

    const coluna = document.createElement("div");

    coluna.className = "col-12 col-sm-6 col-lg-4 col-xl-3";

    const card = document.createElement("div");

    card.className = "card";

    if (imagem) {

        const img = document.createElement("img");

        img.src = imagem;
        img.alt = nome;
        img.className = "card-img-top";
        img.loading = "lazy";

        img.onerror = () => img.remove();

        card.appendChild(img);

    }

    const corpo = document.createElement("div");

    corpo.className = "card-body d-flex flex-column";

    const titulo = document.createElement("h5");

    titulo.className = "card-title";
    titulo.textContent = nome;

    const texto = document.createElement("p");

    texto.className = "card-text";
    texto.textContent = descricao;

    const botao = document.createElement("button");

    botao.className = "btn btn-warning mt-auto";
    botao.textContent = "Ver detalhes";

    botao.addEventListener("click", () => {
        abrirModal(item);
    });

    corpo.append(titulo, texto, botao);

    card.appendChild(corpo);

    coluna.appendChild(card);

    catalogo.appendChild(coluna);

}


function abrirModal(item) {

    const titulo = document.getElementById("modalTitulo");

    const corpo = document.getElementById("modalCorpo");

    titulo.textContent =
        item.name || item.title || "Detalhes";

    corpo.innerHTML = "";

    Object.entries(item).forEach(([chave, valor]) => {

        if (valor === null || valor === "") {
            return;
        }

        const bloco = document.createElement("div");

        bloco.className = "border-bottom border-secondary py-2";

        const nomeCampo = document.createElement("strong");

        nomeCampo.textContent =
            chave.replaceAll("_", " ") + ": ";

        const valorCampo = document.createElement("span");

        valorCampo.textContent =
            typeof valor === "object"
                ? JSON.stringify(valor)
                : String(valor);

        bloco.append(nomeCampo, valorCampo);

        corpo.appendChild(bloco);

    });

    modal.show();

}


function criarPaginacao(meta) {

    const paginacao =
        document.getElementById("paginacao");

    paginacao.innerHTML = "";

    const total = meta.total_pages || 1;

    const inicio = Math.max(1, paginaAtual - 2);

    const fim = Math.min(total, paginaAtual + 2);

    adicionarBotao("Anterior", paginaAtual - 1, paginaAtual === 1);

    for (let i = inicio; i <= fim; i++) {

        adicionarBotao(i, i, false, i === paginaAtual);

    }

    adicionarBotao("Próxima", paginaAtual + 1, paginaAtual >= total);


    function adicionarBotao(texto, pagina, desabilitado, ativo = false) {

        const li = document.createElement("li");

        li.className = "page-item";

        if (ativo) li.classList.add("active");

        if (desabilitado) li.classList.add("disabled");

        const link = document.createElement("button");

        link.className = "page-link";
        link.textContent = texto;

        link.disabled = desabilitado;

        link.addEventListener("click", () => {

            paginaAtual = pagina;

            carregar();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

        li.appendChild(link);

        paginacao.appendChild(li);

    }

}
