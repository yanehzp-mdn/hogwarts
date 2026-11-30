// ============================================================
// app.js — Controlador Principal do Site (orquestra tudo)
// ============================================================
// PARA QUE SERVE ESTE ARQUIVO?
// É o "cérebro" do site. Ele:
//   1. Detecta qual página o usuário abriu (Personagens? Feitiços? Poções?)
//   2. Pede os dados para o api.js (que verifica o cache antes)
//   3. Monta os cards do Bootstrap na tela com as informações resumidas
//   4. Filtra os cards em tempo real quando o usuário digita na busca
//   5. Divide os cards em páginas (12 por vez) e monta a barra de paginação
//   6. Abre o modal com os detalhes completos ao clicar em "Ver detalhes"
//   7. Permite forçar atualização dos dados pelo botão "Atualizar"
//
// COMO A BUSCA FUNCIONA (importante para a apresentação):
//   - Quando a página carrega, TODOS os itens da categoria são baixados
//     e ficam guardados na variável "todosOsDados" (array na memória).
//   - Quando o usuário digita no campo de pesquisa, o JavaScript filtra
//     esse array local usando .filter() — NÃO faz nova requisição à API!
//   - Isso é o que o professor chama de "cache como fonte de dados".
//
// COMO A PAGINAÇÃO FUNCIONA:
//   - O array filtrado (dadosFiltrados) tem TODOS os resultados da busca.
//   - Só uma "fatia" dele é desenhada por vez, usando .slice().
//   - Exemplo: página 2 com 12 itens por página → slice(12, 24).
//   - Assim a tela nunca tem mais de 12 cards, mesmo com milhares de itens.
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

// Quantos cards aparecem em cada página
// (12 combina bem com a grade: 12 é divisível por 1, 2 e 3 colunas)
const ITENS_POR_PAGINA = 12;

// --- Variáveis globais de controle ---
let secaoAtual = "";         // Qual seção está aberta agora (ex: "characters")
let todosOsDados = [];       // Array com TODOS os itens baixados da API/cache
let dadosFiltrados = [];     // Array com os itens que passaram no filtro de busca
let paginaAtual = 1;         // Número da página de cards que está sendo exibida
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
    const paginacao = document.getElementById("paginacao");   // Barra de paginação

    // Mostra o spinner de carregamento e esconde mensagens anteriores
    if (carregando) carregando.classList.remove("d-none");
    if (mensagem) mensagem.classList.add("d-none");
    if (catalogo) catalogo.innerHTML = ""; // Limpa os cards antigos
    if (paginacao) paginacao.innerHTML = ""; // Limpa a paginação antiga

    try {

        // Chama o api.js para buscar os dados (ele verifica o cache primeiro)
        todosOsDados = await buscarDados(secaoAtual, forcarAtualizacao);

        // Faz uma cópia do array completo para usar no filtro
        dadosFiltrados = [...todosOsDados];

        // Sempre volta para a primeira página quando os dados são recarregados
        paginaAtual = 1;

        // Esconde o spinner de carregamento
        if (carregando) carregando.classList.add("d-none");

        // Se o usuário já tinha digitado algo na busca, reaplica o filtro
        const campoPesquisa = document.getElementById("pesquisa");
        const termoAtual = campoPesquisa ? campoPesquisa.value.trim().toLowerCase() : "";

        if (termoAtual) {
            filtrarEExibir(termoAtual);
        } else {
            // Se não tem busca ativa, mostra todos os itens (página 1)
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

        // O erro real aparece no Console (F12) — é aqui que se descobre a causa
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

    // Toda nova busca começa na primeira página dos resultados
    paginaAtual = 1;

    // Redesenha os cards na tela com os itens filtrados
    renderizarCatalogo(dadosFiltrados);

}


// ============================================================
// RENDERIZAR CATÁLOGO — Desenha os cards da página atual
// ============================================================
// Recebe o array completo (já filtrado), recorta só a fatia da
// página atual e cria um card do Bootstrap para cada item dela.
// Se o array estiver vazio, mostra a mensagem "Nenhum resultado encontrado".
//
// Parâmetro:
//   lista → array de itens (todos os resultados, não só os da página)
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

    // Calcula quantas páginas existem (arredonda para cima)
    // Exemplo: 25 itens / 12 por página = 2,08 → 3 páginas
    const totalPaginas = Math.ceil(lista.length / ITENS_POR_PAGINA);

    // Segurança: se a página atual ficou maior que o total, volta para a última
    if (paginaAtual > totalPaginas) {
        paginaAtual = totalPaginas;
    }

    // Calcula onde a fatia da página atual começa e termina no array
    // Página 1 → de 0 a 12 | Página 2 → de 12 a 24 | ...
    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
    const fim = inicio + ITENS_POR_PAGINA;

    // Recorta só os itens da página atual
    const itensDaPagina = lista.slice(inicio, fim);

    // Para cada item da fatia, cria um card e adiciona na tela
    itensDaPagina.forEach(item => {
        criarCard(item);
    });

    // Monta os botões de paginação (só se tiver mais de uma página)
    renderizarPaginacao(totalPaginas);

}


// ============================================================
// RENDERIZAR PAGINAÇÃO — Monta a barra de páginas do Bootstrap
// ============================================================
// Mostra: Anterior | 1 ... 4 5 [6] 7 8 ... 125 | Próxima
// Para não criar 125 botões, mostra só as páginas perto da atual
// (duas para cada lado), além da primeira e da última.
//
// Parâmetro:
//   totalPaginas → quantas páginas de cards existem no total
function renderizarPaginacao(totalPaginas) {

    const paginacao = document.getElementById("paginacao");
    if (!paginacao) return;

    // Com apenas uma página não precisa de barra de paginação
    if (totalPaginas <= 1) return;

    // Botão "Anterior" (desativado na primeira página)
    paginacao.appendChild(criarItemPaginacao("Anterior", paginaAtual - 1, paginaAtual === 1, false));

    // Guarda o último número desenhado, para saber se precisa colocar "..."
    let ultimoDesenhado = 0;

    for (let numero = 1; numero <= totalPaginas; numero++) {

        // Só desenha: a primeira, a última e as vizinhas da página atual
        const ehPrimeira = numero === 1;
        const ehUltima = numero === totalPaginas;
        const ehVizinha = Math.abs(numero - paginaAtual) <= 2;

        if (ehPrimeira || ehUltima || ehVizinha) {

            // Se pulou algum número desde o último desenhado, coloca reticências
            if (numero - ultimoDesenhado > 1) {
                const reticencias = document.createElement("li");
                reticencias.className = "page-item disabled";
                reticencias.innerHTML = '<span class="page-link">…</span>';
                paginacao.appendChild(reticencias);
            }

            // Botão numerado (destacado se for a página atual)
            paginacao.appendChild(criarItemPaginacao(String(numero), numero, false, numero === paginaAtual));
            ultimoDesenhado = numero;
        }
    }

    // Botão "Próxima" (desativado na última página)
    paginacao.appendChild(criarItemPaginacao("Próxima", paginaAtual + 1, paginaAtual === totalPaginas, false));

}


// ============================================================
// CRIAR ITEM DE PAGINAÇÃO — Monta um único botão da barra
// ============================================================
// Parâmetros:
//   texto → o que aparece no botão ("Anterior", "3", "Próxima")
//   pagina → para qual página o botão leva ao ser clicado
//   desativado → true deixa o botão cinza e sem clique
//   ativo → true destaca o botão (indica a página atual)
function criarItemPaginacao(texto, pagina, desativado, ativo) {

    // <li> é o item da lista; as classes do Bootstrap definem o visual
    const item = document.createElement("li");
    item.className = "page-item";
    if (desativado) item.classList.add("disabled");
    if (ativo) item.classList.add("active");

    // <button> com a classe page-link (estilo de botão de paginação)
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "page-link";
    botao.textContent = texto;

    // Ao clicar: troca a página, redesenha os cards e volta para o topo
    botao.addEventListener("click", () => {
        paginaAtual = pagina;
        renderizarCatalogo(dadosFiltrados);
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    item.appendChild(botao);
    return item;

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
