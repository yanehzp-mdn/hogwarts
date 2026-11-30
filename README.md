# 🏰 Biblioteca Mágica de Hogwarts

Projeto acadêmico prático de desenvolvimento web consumindo a **Hogwarts API** (`https://hogwarts-api.com`). O sistema apresenta um catálogo interativo com busca em tempo real, visualização detalhada em modais, sistema de cache local com recarregamento sob demanda e layout totalmente responsivo.

---

## 🚀 Tecnologias Utilizadas

- **HTML5 Semântico**: Estruturação completa com `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>` e boas práticas de acessibilidade (`aria-label`, `role`, atributos semânticos).
- **CSS3 & Bootstrap 5.3.3**: Estilização moderna, sistema de grid responsivo com `row-cols`, componentes (Navbar, Cards, Modais, Spinners, Alertas).
- **JavaScript Moderno (ES6+)**:
  - `fetch` com `async/await` para consumo assíncrono da API.
  - Manipulação dinâmica do DOM (`document.createElement`).
  - `localStorage` para persistência dos dados no navegador.
  - Filtragem local sem re-requisições (o cache atua como fonte de dados real da pesquisa).

---

## 📁 Estrutura de Pastas e Arquivos

```text
hogwarts/
├── arquivosHTML/          # Páginas HTML do projeto
│   ├── Main.html          # Página inicial com destaques e carrossel
│   ├── personagens.html   # Catálogo de Personagens (characters)
│   ├── criaturas.html     # Catálogo de Criaturas (creatures)
│   ├── feiticos.html      # Catálogo de Feitiços (spells)
│   ├── pocoes.html        # Catálogo de Poções (potions)
│   ├── livros.html        # Catálogo de Livros (books)
│   └── filmes.html        # Catálogo de Filmes (movies)
├── arquivosCSS/
│   └── style.css          # Estilos customizados e regras visuais
├── arquivosJS/
│   ├── cache.js           # Gerenciador de cache no localStorage
│   ├── api.js             # Comunicação assíncrona com a API externa
│   └── app.js             # Orquestrador do DOM, busca, cards e modais
└── README.md              # Documentação do projeto
```

---

## ⚙️ Arquitetura do JavaScript

1. **`cache.js`**:
   - Salva coleções completas no `localStorage` com timestamp.
   - Valida a expiração dos dados (24 horas).
   - Fornece métodos `salvar()`, `obter()` e `remover()`.

2. **`api.js`**:
   - Verifica primeiro se os dados já existem no cache local antes de disparar qualquer requisição de rede.
   - Em caso de ausência no cache (ou ao clicar em **Atualizar**), faz a requisição paginada completa (`do-while` percorrendo todas as páginas da API).
   - Salva a coleção integral no cache local.
   - Possui mecanismo de contingência: se a API falhar mas houver dados antigos no cache, recupera-os automaticamente.

3. **`app.js`**:
   - Identifica a categoria a carregar via parâmetro da URL (`?secao=...`) ou inferência pelo nome do arquivo HTML.
   - Mantém uma lista completa na memória (`todosOsDados`).
   - **Busca em tempo real**: Conforme o usuário digita no campo de pesquisa, filtra o array localmente via `.filter()` — **não sobrecarrega a API externa com requisições a cada tecla**.
   - **Responsividade (Forma B)**: Constrói cards com `<div class="col">`, delegando a distribuição ao container pai (`row-cols-1 row-cols-sm-2 row-cols-lg-3 g-4`).
   - **Modais Dinâmicos**: Exibe todas as propriedades detalhadas de cada item em um modal Bootstrap rolável (`modal-dialog-scrollable`).
   - **Botão 🔄 Atualizar**: Permite forçar a limpeza do cache e re-sincronizar os dados com a API.

---

## 📱 Responsividade

- **Mobile (< 576px)**: 1 coluna de cards, menu hambúrguer colapsável.
- **Tablet (≥ 576px)**: 2 colunas de cards.
- **Desktop (≥ 992px)**: 3 colunas de cards, menu expandido.

---

## 🧪 Como Executar

1. Clone o repositório ou baixe os arquivos:
   ```bash
   git clone https://github.com/yanehzp-mdn/hogwarts.git
   ```
2. Abra o projeto no **VS Code**.
3. Clique com o botão direito no arquivo `arquivosHTML/Main.html` e selecione **"Open with Live Server"** (ou abra diretamente no navegador).
4. Navegue pelos itens do menu (**Personagens**, **Feitiços**, **Poções**, etc.) para consultar a API em tempo real com suporte a cache local.
