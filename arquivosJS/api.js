const API_URL = "https://hogwarts-api.com/api";

async function buscarDados(secao, pagina, pesquisa) {

    const chave = `hogwarts_${secao}_${pagina}_${pesquisa}`;

    // Primeiro verifica o localStorage
    const cache = Cache.obter(chave);

    if (cache) {
        return cache;
    }

    let url = `${API_URL}/${secao}?page=${pagina}&page_size=100`;

    if (pesquisa) {
        url += `&search=${encodeURIComponent(pesquisa)}`;
    }

    const resposta = await fetch(url);

    if (!resposta.ok) {
        throw new Error("Erro ao consultar a API.");
    }

    const resultado = await resposta.json();

    Cache.salvar(chave, resultado);

    return resultado;
}