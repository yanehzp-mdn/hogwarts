// ============================================================
// app.js — Controlador Principal do Site (orquestra tudo)
// ============================================================
// PARA QUE SERVE ESTE ARQUIVO?
// É o "cérebro" do site. Ele:
//   1. Detecta qual página o usuário abriu (Personagens? Feitiços? Poções?)
//   2. Pede os dados para o api.js (que verifica o cache antes)
//   3. Monta os cards do Bootstrap na tela com as informações resumidas
//   4. Filtra os cards em tempo real quando o usuário digita na busca
//   5. Abre o modal com os detalhes completos ao clicar em "Ver detalhes"
//   6. Permite forçar atualização dos dados pelo botão "Atualizar"
//
// COMO A BUSCA FUNCIONA (importante para a apresentação):
//   - Quando a página carrega, TODOS os itens da categoria são baixados
//     e ficam guardados na variável "todosOsDados" (array na memória).
//   - Quando o usuário digita no campo de pesquisa, o JavaScript filtra
//     esse array local usando .filter() — NÃO faz nova requisição à API!
//   - Isso é o que o professor chama de "cache como fonte de dados".
//
// COMO A RESPONSIVIDADE DOS CARDS FUNCIONA (Forma B):
//   - No HTML, o container dos cards tem a classe:
//     "row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-4"
//   - Cada card criado aqui é apenas uma <div class="col">
//   - O Bootstrap distribui automaticamente:
//     * Celular (< 576px): 1 card por fileira
//     * Tablet (>= 576px): 2 cards por fileira
//     * Desktop (>= 992px): 3 cards por fileira
// ============================================================

// Dicionário que traduz o nome da seção da API para português
// A chave é o valor que vem na URL (ex: ?secao=characters)
// O valor é o que aparece como título na tela
const categorias = {
    characters: "Personagens",
    spells: "Feitiços",
    potions: "Poções",
    creatures: "Criaturas",
    books: "Livros",
    movies: "Filmes"
};

// --- Variáveis globais de controle ---
let secaoAtual = "";         // Qual seção está aberta agora (ex: "characters")
let todosOsDados = [];       // Array com TODOS os itens baixados da API/cache
let dadosFiltrados = [];     // Array com os itens que passaram no filtro de busca
let modal = null;            // Referência ao componente Modal do Bootstrap


// ============================================================
// INICIALIZAÇÃO — Roda quando a página termina de carregar
// ============================================================
document.addEventListener("DOMContentLoaded", () => {

    // Prepara o modal do Bootstrap (a janela que mostra os detalhes)
    // Pega o elemento HTML do modal pelo id="modalDetalhes"
    const elementoModal = document.getElementById("modalDetalhes");
    if (elementoModal) {
        modal = new bootstrap.Modal(elementoModal);
    }

    // Lê qual seção o usuário quer ver a partir da URL
    // Exemplo: personagens.html?secao=characters → secaoAtual = "characters"
    const parametros = new URLSearchParams(window.location.search);
    secaoAtual = parametros.get("secao") || "";

    // Se não tiver na URL (?secao=...), identifica pelo nome do arquivo HTML aberto
    if (!secaoAtual) {
        const caminho = window.location.pathname.toLowerCase();
        if (caminho.includes("personagens")) secaoAtual = "characters";
        else if (caminho.includes("criaturas")) secaoAtual = "creatures";
        else if (caminho.includes("feiticos")) secaoAtual = "spells";
        else if (caminho.includes("pocoes")) secaoAtual = "potions";
        else if (caminho.includes("livros")) secaoAtual = "books";
        else if (caminho.includes("filmes")) secaoAtual = "movies";
    }

    // Se a seção existe no nosso dicionário, atualiza o título e carrega os dados
    if (categorias[secaoAtual]) {

        // Atualiza o título (h1) e a descrição (p) da página
        const elementoTitulo = document.getElementById("titulo");
        const elementoDescricao = document.getElementById("descricao");

        if (elementoTitulo) elementoTitulo.textContent = categorias[secaoAtual];
        if (elementoDescricao) elementoDescricao.textContent = "Explore os registros disponíveis nesta coleção.";

        // Carrega todos os dados da seção (primeiro tenta o cache, depois a API)
        carregar();
    }

    // Configura o campo de busca: a cada letra digitada, filtra os cards
    const campoPesquisa = document.getElementById("pesquisa");
    if (campoPesquisa) {
        campoPesquisa.addEventListener("input", (evento) => {
            // Pega o texto digitado, remove espaços extras e deixa minúsculo
            const termo = evento.target.value.trim().toLowerCase();
            // Filtra os dados locais (NÃO consulta a API de novo!)
            filtrarEExibir(termo);
        });
    }

    // Configura o botão "Atualizar" que limpa o cache e busca dados novos
    const btnAtualizar = document.getElementById("btnAtualizarCache");
    if (btnAtualizar) {
        btnAtualizar.addEventListener("click", () => {
            // O parâmetro true faz o api.js ignorar o cache e consultar a API
            carregar(true);
        });
    }

});


// ============================================================
// CARREGAR — Busca todos os dados da seção e exibe na tela
// ============================================================
// Parâmetro:
//   forcarAtualizacao → se true, ignora o cache e busca da API
async function carregar(forcarAtualizacao = false) {

    // Pega os elementos da tela que vamos manipular
    const carregando = document.getElementById("carregando"); // Spinner de loading
    const catalogo = document.getElementById("catalogo");     // Div onde ficam os cards
    const mensagem = document.getElementById("mensagem");     // Div de mensagens/alertas

    // Mostra o spinner de carregamento e esconde mensagens anteriores
    if (carregando) carregando.classList.remove("d-none");
    if (mensagem) mensagem.classList.add("d-none");
    if (catalogo) catalogo.innerHTML = ""; // Limpa os cards antigos

    try {

        // Chama o api.js para buscar os dados (ele verifica o cache primeiro)
        todosOsDados = await buscarDados(secaoAtual, forcarAtualizacao);

        // Faz uma cópia do array completo para usar no filtro
        dadosFiltrados = [...todosOsDados];

        // Esconde o spinner de carregamento
        if (carregando) carregando.classList.add("d-none");

        // Se o usuário já tinha digitado algo na busca, reaplica o filtro
        const campoPesquisa = document.getElementById("pesquisa");
        const termoAtual = campoPesquisa ? campoPesquisa.value.trim().toLowerCase() : "";

        if (termoAtual) {
            filtrarEExibir(termoAtual);
        } else {
            // Se não tem busca ativa, mostra todos os itens
            renderizarCatalogo(dadosFiltrados);
        }

    } catch (erro) {

        // Se deu erro, esconde o spinner e mostra mensagem de erro
        if (carregando) carregando.classList.add("d-none");

        if (mensagem) {
            mensagem.textContent = "Não foi possível carregar os dados. Verifique sua conexão e tente novamente.";
            mensagem.className = "alert alert-danger text-center";
            mensagem.classList.remove("d-none");
        }

        console.error("Erro no carregamento:", erro);
    }

}


// ============================================================
// FILTRAR E EXIBIR — Filtra os dados LOCAIS pelo nome digitado
// ============================================================
// Esta função NÃO faz requisição à API!
// Ela percorre o array "todosOsDados" (que já está na memória)
// e seleciona apenas os itens cujo nome contém o texto digitado.
//
// Parâmetro:
//   termo → texto que o usuário digitou no campo de busca
function filtrarEExibir(termo) {

    if (!termo) {
        // Se o campo de busca está vazio, mostra todos os itens
        dadosFiltrados = [...todosOsDados];
    } else {
        // Filtra: mantém apenas os itens cujo nome inclui o texto digitado
        dadosFiltrados = todosOsDados.filter(item => {
            const nome = (item.name || item.title || "").toLowerCase();
            return nome.includes(termo);
        });
    }

    // Redesenha os cards na tela com os itens filtrados
    renderizarCatalogo(dadosFiltrados);

}


// ============================================================
// RENDERIZAR CATÁLOGO — Desenha os cards na tela
// ============================================================
// Recebe um array de itens e cria um card do Bootstrap para cada um.
// Se o array estiver vazio, mostra a mensagem "Nenhum resultado encontrado".
//
// Parâmetro:
//   lista → array de itens a serem exibidos
function renderizarCatalogo(lista) {

    const catalogo = document.getElementById("catalogo");   // Container dos cards
    const mensagem = document.getElementById("mensagem");   // Div de alertas
    const paginacao = document.getElementById("paginacao"); // Barra de paginação

    if (!catalogo) return;

    // Limpa os cards e a paginação anteriores
    catalogo.innerHTML = "";
    if (paginacao) paginacao.innerHTML = "";

    // Se a lista está vazia, mostra mensagem de alerta do Bootstrap
    if (!lista || lista.length === 0) {
        if (mensagem) {
            mensagem.textContent = "Nenhum resultado encontrado para a sua busca.";
            mensagem.className = "alert alert-warning text-center";
            mensagem.classList.remove("d-none");
        }
        return;
    }

    // Se tem resultados, esconde qualquer mensagem de alerta
    if (mensagem) {
        mensagem.classList.add("d-none");
    }

    // Para cada item da lista, cria um card e adiciona na tela
    lista.forEach(item => {
        criarCard(item);
    });

}


// ============================================================
// CRIAR CARD — Monta um card individual do Bootstrap
// ============================================================
// Cada card mostra apenas informações RESUMIDAS do item (nome + 1 campo extra).
// Os dados completos só aparecem quando o usuário clica em "Ver detalhes" (no modal).
//
// Parâmetro:
//   item → objeto com os dados de um personagem/feitiço/criatura/etc.
function criarCard(item) {

    const catalogo = document.getElementById("catalogo");
    if (!catalogo) return;

    // Pega o nome do item (alguns usam "name", outros usam "title")
    const nome = item.name || item.title || "Sem nome";

    // Pega UMA informação extra para mostrar no card (varia conforme a categoria)
    // Personagens → casa (house), Feitiços → efeito (effect),
    // Criaturas → espécie (species), Livros → autor (author), etc.
    const descricao =
        item.house ||
        item.effect ||
        item.species ||
        item.author ||
        item.release_date ||
        "Registro do universo mágico.";

    // Pega a URL da imagem (se existir)
    const imagem = item.image || item.cover || "";

    // --- Montagem do card usando createElement (DOM) ---

    // Div da coluna — apenas "col" porque quem controla quantos cabem
    // por fileira é o "row-cols" do container pai no HTML (Forma B)
    const coluna = document.createElement("div");
    coluna.className = "col";

    // Div do card — "h-100" faz todos os cards terem a mesma altura na fileira
    // "shadow-sm" adiciona uma sombra suave
    const card = document.createElement("div");
    card.className = "card h-100 shadow-sm";

    // Se o item tem imagem, cria o elemento <img> e coloca no topo do card
    if (imagem) {
        const img = document.createElement("img");
        img.src = imagem;                    // URL da imagem
        img.alt = nome;                      // Texto alternativo (acessibilidade)
        img.className = "card-img-top";      // Classe do Bootstrap para imagem no card
        img.loading = "lazy";                // Carrega a imagem só quando ficar visível
        img.onerror = () => img.remove();    // Se a imagem não carregar, remove ela
        card.appendChild(img);
    }

    // Corpo do card com o nome, descrição e botão
    // "d-flex flex-column" ativa o Flexbox em coluna vertical
    const corpo = document.createElement("div");
    corpo.className = "card-body d-flex flex-column";

    // Título do card (nome do item)
    const titulo = document.createElement("h5");
    titulo.className = "card-title fw-bold";
    titulo.textContent = nome;

    // Texto resumido (1 campo extra)
    const texto = document.createElement("p");
    texto.className = "card-text text-secondary";
    texto.textContent = descricao;

    // Botão "Ver detalhes" — "mt-auto" empurra ele para o final do card
    // Isso funciona porque o corpo usa Flexbox (d-flex flex-column)
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "btn btn-warning mt-auto fw-medium";
    botao.textContent = "Ver detalhes";

    // Quando o usuário clicar no botão, abre o modal com os dados completos
    botao.addEventListener("click", () => {
        abrirModal(item);
    });

    // Junta todas as peças: texto no corpo → corpo no card → card na coluna → coluna no catálogo
    corpo.append(titulo, texto, botao);
    card.appendChild(corpo);
    coluna.appendChild(card);
    catalogo.appendChild(coluna);

}


// ============================================================
// ABRIR MODAL — Exibe os detalhes completos do item clicado
// ============================================================
// Preenche o modal do Bootstrap com TODAS as informações do item.
// Cada campo do objeto vira uma linha dentro do modal.
//
// Parâmetro:
//   item → objeto com todos os dados do personagem/feitiço/criatura/etc.
function abrirModal(item) {

    if (!modal) return;

    // Pega os elementos do modal
    const titulo = document.getElementById("modalTitulo"); // Título no cabeçalho do modal
    const corpo = document.getElementById("modalCorpo");   // Corpo onde ficam os detalhes

    // Define o título do modal como o nome do item
    titulo.textContent = item.name || item.title || "Detalhes";

    // Limpa o conteúdo anterior do modal
    corpo.innerHTML = "";

    // Se o item tem imagem, mostra ela no topo do modal
    const imagem = item.image || item.cover || "";
    if (imagem) {
        const divImagem = document.createElement("div");
        divImagem.className = "text-center mb-3";

        const imgModal = document.createElement("img");
        imgModal.src = imagem;
        imgModal.alt = item.name || item.title || "Imagem";
        imgModal.className = "img-fluid rounded shadow-sm"; // Responsiva e com bordas arredondadas
        imgModal.style.maxHeight = "280px";

        divImagem.appendChild(imgModal);
        corpo.appendChild(divImagem);
    }

    // Percorre TODOS os campos do objeto e cria uma linha para cada um
    // Object.entries transforma { nome: "Harry", casa: "Gryffindor" }
    // em [ ["nome", "Harry"], ["casa", "Gryffindor"] ]
    Object.entries(item).forEach(([chave, valor]) => {

        // Pula campos vazios/nulos e os campos de imagem (já mostrada acima)
        if (valor === null || valor === "" || chave === "image" || chave === "cover") {
            return;
        }

        // Cria uma linha com o nome do campo e seu valor
        const linha = document.createElement("div");
        linha.className = "border-bottom py-2 d-flex justify-content-between flex-wrap gap-2";

        // Nome do campo em negrito (ex: "house:", "wand:", "patronus:")
        // O replaceAll("_", " ") troca underscores por espaços (ex: "date_of_birth" → "date of birth")
        const nomeCampo = document.createElement("strong");
        nomeCampo.className = "text-capitalize text-secondary";
        nomeCampo.textContent = chave.replaceAll("_", " ") + ": ";

        // Valor do campo formatado de forma limpa
        const valorCampo = document.createElement("span");
        valorCampo.className = "text-end";

        if (typeof valor === "boolean") {
            valorCampo.textContent = valor ? "Sim" : "Não";
        } else if (Array.isArray(valor)) {
            valorCampo.textContent = valor.length > 0 ? valor.join(", ") : "Nenhum";
        } else if (typeof valor === "object") {
            valorCampo.textContent = JSON.stringify(valor);
        } else {
            valorCampo.textContent = String(valor);
        }

        linha.append(nomeCampo, valorCampo);
        corpo.appendChild(linha);
    });

    // Exibe o modal na tela
    modal.show();

}
