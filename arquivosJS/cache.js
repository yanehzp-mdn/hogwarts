const Cache = {

    salvar(chave, dados) {

        const registro = {
            data: dados,
            horario: Date.now()
        };

        localStorage.setItem(
            chave,
            JSON.stringify(registro)
        );
    },

    obter(chave) {

        const registro = localStorage.getItem(chave);

        if (!registro) {
            return null;
        }

        const dados = JSON.parse(registro);

        // Cache válido durante 24 horas
        const validade = 24 * 60 * 60 * 1000;

        if (Date.now() - dados.horario > validade) {
            localStorage.removeItem(chave);
            return null;
        }

        return dados.data;
    }

};