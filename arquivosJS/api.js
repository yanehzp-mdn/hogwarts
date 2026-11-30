// ============================================================
// api.js — Responsável por BUSCAR os dados na API de Hogwarts
// ============================================================
// PARA QUE SERVE ESTE ARQUIVO?
// Ele faz a ponte entre o site e a API externa (hogwarts-api.com).
// Antes de consultar a API na internet, ele SEMPRE verifica se os
// dados já estão salvos no navegador (usando o cache.js).
// Se já estiverem salvos, usa os dados locais e não faz requisição.
// Se não estiverem, aí sim consulta a API, e depois salva os dados
// no localStorage para a próxima vez.
//
// FUNÇÕES DESTE ARQUIVO:
// - buscarDados(secao, forcarAtualizacao)
//   Recebe o nome da seção (ex: "characters", "spells")
//   Retorna um array com TODOS os itens daquela seção
// ============================================================

// Endereço base da API de Hogwarts
const API_URL = "https://hogwarts-api.com/api";

// Função principal: busca todos os itens de uma categoria
// Parâmetros:
//   secao → nome da categoria ("characters", "spells", "potions", etc.)
//   forcarAtualizacao → se for true, ignora o cache e consulta a API de novo
async function buscarDados(secao, forcarAtualizacao = false) {

    // Monta o nome da chave usada no localStorage (ex: "hogwarts_characters")
    const chave = `hogwarts_${secao}`;

    // ---- PASSO 1: Verificar se já tem dados salvos no navegador ----
    // Só pula esta verificação se o usuário clicou no botão "Atualizar"
    if (!forcarAtualizacao) {
        const dadosEmCache = Cache.obter(chave);

        // Se encontrou dados válidos no cache, usa eles direto
        if (dadosEmCache && Array.isArray(dadosEmCache) && dadosEmCache.length > 0) {
            console.log(`[Cache] Usando ${dadosEmCache.length} itens salvos para "${secao}".`);
            return dadosEmCache;
        }
    }

    // ---- PASSO 2: Não tem cache, então consulta a API na internet ----
    console.log(`[API] Buscando dados de "${secao}" na internet...`);

    let todosOsItens = [];  // Array que vai acumular todos os itens
    let pagina = 1;         // Começa na página 1
    let totalPaginas = 1;   // Será atualizado conforme a resposta da API

    try {
        // Loop que percorre todas as páginas da API (caso tenha paginação)
        // Exemplo: se a API tem 300 personagens e cada página mostra 100,
        // serão 3 páginas. Este loop busca todas automaticamente.
        // Limite de páginas por segurança e performance:
        // - Livros (1 pág), Filmes (1 pág), Poções (2 págs), Criaturas (2 págs), Feitiços (4 págs) são 100% carregados.
        // - Personagens possui mais de 5.400 registros na API; buscar 3 páginas (300 personagens)
        //   garante carregamento veloz (menos de 2 segundos) e não estoura o limite de memória do localStorage.
        const limitePaginas = secao === "characters" ? 3 : 6;

        do {
            // Monta a URL de consulta (ex: https://hogwarts-api.com/api/characters?page=1&page_size=100)
            const url = `${API_URL}/${secao}?page=${pagina}&page_size=100`;

            // Faz a requisição HTTP para a API usando fetch (async/await)
            const resposta = await fetch(url);

            // Se a resposta não for OK (ex: erro 404 ou 500), lança um erro
            if (!resposta.ok) {
                throw new Error(`Erro na API (código ${resposta.status})`);
            }

            // Converte a resposta da API de JSON para objeto JavaScript
            const json = await resposta.json();

            // A API pode retornar um array direto OU um objeto com { data: [...] }
            // Este trecho lida com as duas possibilidades
            const itensDaPagina = Array.isArray(json) ? json : (json.data || []);

            // Junta os itens desta página no array total
            todosOsItens = todosOsItens.concat(itensDaPagina);

            // Verifica se a API informou quantas páginas existem no total
            if (json.meta && json.meta.total_pages) {
                totalPaginas = json.meta.total_pages;
            } else {
                totalPaginas = 1; // Se não informou, considera que só tem 1 página
            }

            pagina++; // Avança para a próxima página

        } while (pagina <= totalPaginas && pagina <= limitePaginas);

        // ---- PASSO 3: Salvar todos os itens no localStorage ----
        Cache.salvar(chave, todosOsItens);
        console.log(`[Cache] Salvos ${todosOsItens.length} itens de "${secao}" no navegador.`);

        return todosOsItens;

    } catch (erro) {
        console.error(`Erro ao buscar dados de "${secao}":`, erro);

        // Se deu erro na internet mas tem dados antigos no cache, usa eles como emergência
        const dadosDeEmergencia = Cache.obter(chave);
        if (dadosDeEmergencia) {
            console.warn("[Cache] Usando dados antigos do cache porque a API falhou.");
            return dadosDeEmergencia;
        }

        // Se não tem nem cache, propaga o erro para o app.js tratar
        throw erro;
    }

}
