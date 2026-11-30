// ============================================================
// cache.js — Responsável por SALVAR e BUSCAR dados no navegador
// ============================================================
// PARA QUE SERVE ESTE ARQUIVO?
// Ele guarda os dados que vieram da API dentro do navegador do
// usuário (no localStorage). Assim, quando a pessoa recarrega
// a página ou volta depois, os dados já estão salvos e não
// precisa consultar a API de novo. Isso economiza requisições.
//
// COMO FUNCIONA?
// - Cache.salvar("chave", dados)  → guarda os dados com a hora atual
// - Cache.obter("chave")          → busca os dados salvos (se tiver menos de 24h)
// - Cache.remover("chave")        → apaga os dados salvos (usado pelo botão Atualizar)
// ============================================================

const Cache = {

    // Salva os dados no localStorage do navegador
    // Recebe uma chave (nome identificador, ex: "hogwarts_characters")
    // e os dados que vieram da API (array de objetos)
    salvar(chave, dados) {
        try {
            // Monta um objeto com os dados + a hora em que foram salvos
            const registro = {
                data: dados,
                horario: Date.now()  // Data/hora em milissegundos
            };

            // Converte o objeto para texto JSON e salva no navegador
            localStorage.setItem(chave, JSON.stringify(registro));

        } catch (erro) {
            // Se o localStorage estiver cheio ou bloqueado, avisa no console
            console.warn("Não foi possível salvar no localStorage:", erro);
        }
    },

    // Busca os dados que foram salvos anteriormente
    // Retorna os dados se existirem e tiverem menos de 24 horas
    // Retorna null se não existirem ou se já passaram mais de 24 horas
    obter(chave) {
        try {
            // Tenta pegar o registro salvo no navegador
            const registro = localStorage.getItem(chave);

            // Se não encontrou nada, retorna null (vazio)
            if (!registro) {
                return null;
            }

            // Converte o texto JSON de volta para um objeto JavaScript
            const dados = JSON.parse(registro);

            // Verifica se os dados ainda são válidos (menos de 24 horas)
            const vinteQuatroHoras = 24 * 60 * 60 * 1000; // 86.400.000 milissegundos
            const tempoPassado = Date.now() - dados.horario;

            if (tempoPassado > vinteQuatroHoras) {
                // Dados expirados: apaga do localStorage e retorna vazio
                localStorage.removeItem(chave);
                return null;
            }

            // Dados válidos: retorna o array de itens
            return dados.data;

        } catch (erro) {
            // Se der qualquer erro ao ler, apaga o registro corrompido
            localStorage.removeItem(chave);
            return null;
        }
    },

    // Apaga uma chave específica do localStorage
    // Usado quando o usuário clica no botão "Atualizar" para forçar
    // uma nova consulta à API
    remover(chave) {
        localStorage.removeItem(chave);
    }

};
