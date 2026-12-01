<div align="center">

<img src="docs/img/logo.svg" width="88" alt="Logo da Banca: um capelo de formatura">

# Banca

### Gestão de Trabalhos de Conclusão de Curso

*Do cadastro à decisão da banca, em uma interface só.*

<br>

![Svelte](https://img.shields.io/badge/Svelte%205-FF3E00?style=for-the-badge&logo=svelte&logoColor=white)
![SvelteKit](https://img.shields.io/badge/SvelteKit%203-FF3E00?style=for-the-badge&logo=svelte&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS%204-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite%208-646CFF?style=for-the-badge&logo=vite&logoColor=white)

![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django%206-092E20?style=for-the-badge&logo=django&logoColor=white)
![Django REST Framework](https://img.shields.io/badge/Django%20REST%20Framework-A30000?style=for-the-badge&logo=django&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)

<br>

![Disciplina](https://img.shields.io/badge/UFLA-GAC116%20Programa%C3%A7%C3%A3o%20Web-1B6C80?style=flat-square)
![Período](https://img.shields.io/badge/per%C3%ADodo-2026%2F2-lightgrey?style=flat-square)
![Backend](https://img.shields.io/badge/backend-fornecido%2C%20sem%20altera%C3%A7%C3%B5es-6D4C41?style=flat-square)

<br>

[Teste rápido](#teste-rápido) •
[Sobre](#sobre-o-projeto) •
[Telas](#telas) •
[Funcionalidades](#funcionalidades) •
[Como funciona](#como-funciona) •
[Decisões técnicas](#decisões-técnicas) •
[Estrutura](#estrutura) •
[Autores](#autores)

</div>

---

## Teste rápido

Requisitos: **Python 3.12+** (exigido pelo Django 6) e **Node 22.17+**. São dois terminais, um para cada parte.

### 1. Clonar

```bash
git clone https://github.com/0GustavoFigueiredo/projeto-gestao-tccs.git
cd projeto-gestao-tccs
```

### 2. Backend (porta 8000)

**Linux ou macOS:**

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python load.py
python manage.py runserver
```

**Windows (Prompt de Comando):**

```bat
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python load.py
python manage.py runserver
```

O `load.py` **apaga os dados existentes** e cria os de exemplo: 100 TCCs, 100 alunos, 20 professores, 4 cursos, 7 departamentos e 9 unidades acadêmicas.

### 3. Frontend (porta 5173)

Em outro terminal, a partir da raiz do projeto:

```bash
cd frontend
npm install
npm run dev
```

Abra **http://localhost:5173**. Se a porta estiver ocupada, o Vite mostra no terminal a que escolheu.

> A API padrão é `http://127.0.0.1:8000/api`. Para usar outra, crie `frontend/.env` com `VITE_API_URL=http://seu-servidor/api`.

### O que olhar

| Requisito | Onde testar |
|---|---|
| Listagem e busca | **TCCs**, **Alunos**, **Professores**, **Cursos**, **Departamentos** e **Unidades acadêmicas** |
| Cadastro de TCC | Botão **Novo TCC**, no topo de qualquer tela |
| Alterar o status | Na linha da lista, na página do TCC ou na fila da **Visão geral** |
| Upload de PDF | No cadastro, na edição ou na página do TCC |
| Link do PDF na listagem | Coluna **PDF** em **TCCs** |
| Painel de estatísticas | **Visão geral** |

---

## Sobre o projeto

A **Banca** é o frontend de um sistema de gestão de TCCs: reúne trabalhos, alunos, orientadores e bancas de defesa, acompanha cada TCC da elaboração à decisão e guarda o PDF final.

O projeto é o trabalho prático de **GAC116 (Programação Web)**. A API REST em Django REST Framework foi fornecida pela disciplina e está em [`backend/`](backend), **sem alterações**. Todo o frontend, em [`frontend/`](frontend), foi desenvolvido em **SvelteKit com JavaScript**.

---

## Telas

<p align="center">
  <img src="docs/img/visao-geral.png" width="860" alt="Visão geral: quantidade de TCCs por status, fila da banca e gráficos">
  <br><em>Visão geral: cada quadrado da esteira é um TCC</em>
</p>

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/img/tccs.png" alt="Lista de TCCs com busca, filtros e status"><br><em>Lista com busca, filtros e status</em></td>
    <td width="50%" align="center"><img src="docs/img/detalhe.png" alt="Página de um TCC com etapas, resumo e banca"><br><em>Página do TCC</em></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/img/novo-tcc.png" alt="Formulário de cadastro de TCC"><br><em>Cadastro de TCC</em></td>
    <td width="50%" align="center"><img src="docs/img/professores.png" alt="Lista de professores com orientações e bancas"><br><em>Professores, com orientações e bancas</em></td>
  </tr>
</table>

<p align="center">
  <img src="docs/img/celular-visao-geral.png" width="220" alt="Visão geral no celular">
  &nbsp;&nbsp;
  <img src="docs/img/celular-detalhe.png" width="220" alt="Página do TCC no celular">
  &nbsp;&nbsp;
  <img src="docs/img/celular-novo-tcc.png" width="220" alt="Cadastro de TCC no celular">
  <br><em>As mesmas telas no celular</em>
</p>

---

## Funcionalidades

| Área | O que faz |
|---|---|
| **Visão geral** | Esteira de status, fila da banca com aprovar e reprovar em um clique, e gráficos a partir de `/api/tccs/estatisticas/` |
| **Lista de TCCs** | Busca no servidor, abas de status com contagem, filtros por tipo, semestre, curso e orientador, ordenação, paginação e exportação em CSV |
| **Cadastro e edição** | Seleção de pessoas com busca, prévia da banca, validação dos campos e upload do PDF por `FormData` |
| **PDF** | Arrastar e soltar, validação de tipo e tamanho (até 20 MB), visualização na página, abrir e baixar |
| **Status** | Troca pela lista, pela página do TCC ou pela fila da visão geral |
| **Cadastros** | Criar, editar, buscar e excluir alunos, professores, cursos, departamentos e unidades acadêmicas |
| **Detalhes** | Página do aluno, com seus TCCs e a banca, e do professor, com os trabalhos em que participa |
| **Exclusão segura** | Confirmação que informa o que o backend apaga em cascata, com as quantidades |
| **Interface** | Responsiva, com estados de carregamento, lista vazia e erro, e avisos a cada ação |

---

## Como funciona

```mermaid
flowchart LR
    U([Navegador]) --> R[Rotas SvelteKit<br>páginas]
    R --> C[Componentes<br>formulários, tabelas, gráficos]
    R --> D[db.svelte.js<br>cache das coleções]
    C --> D
    D --> A[api.js<br>cliente REST]
    C --> A
    A -- JSON e FormData --> DRF[Django REST<br>Framework]
    DRF --> S[(SQLite)]
    DRF --> M[(media/<br>PDFs)]
```

### O caminho de um TCC

```mermaid
stateDiagram-v2
    direction LR
    state "Em elaboração" as E
    state "Enviado" as N
    state "Aprovado" as P
    state "Reprovado" as X
    [*] --> E
    E --> N: enviar para a banca
    N --> P: aprovar
    N --> X: reprovar
    P --> N: reabrir avaliação
    X --> N: reabrir avaliação
    X --> E: voltar para elaboração
```

Esses são os próximos passos sugeridos na página do TCC. Pela lista, é possível escolher qualquer status.

### API

| Recurso | Endpoint | Busca |
|---|---|---|
| TCCs | `/api/tccs/` | servidor: título e resumo |
| Alunos | `/api/alunos/` | servidor: nome e matrícula |
| Professores | `/api/professores/` | servidor: nome |
| Cursos | `/api/cursos/` | no cliente |
| Departamentos | `/api/departamentos/` | no cliente |
| Unidades acadêmicas | `/api/unidades-academicas/` | no cliente |
| Estatísticas | `/api/tccs/estatisticas/` | não se aplica |

---

## Decisões técnicas

| Situação | Solução |
|---|---|
| A API devolve chaves estrangeiras só como id | Cache compartilhado das coleções, que resolve os nomes em qualquer tela |
| A API não pagina | Ordenação, paginação e filtros no cliente; a busca usa `?search=` onde o backend oferece |
| Os filtros de TCC se perderiam ao recarregar | Ficam na URL: o link reabre a mesma lista filtrada |
| O backend bloqueia a mídia em `iframe` (`X-Frame-Options: DENY`) | O PDF é baixado e exibido a partir de uma URL `blob` local |
| O backend não valida o arquivo enviado | Extensão, tipo e tamanho são conferidos no navegador |
| Erros de validação do DRF vêm por campo | São exibidos junto do campo correspondente do formulário |
| Cinco cadastros com a mesma forma | Uma página genérica (`EntityPage`) guiada por configuração (`entities.js`) |
| Gráficos simples e com a identidade do site | Desenhados com componentes próprios, sem biblioteca de gráficos |

<details>
<summary><b>Limitações conhecidas</b></summary>
<br>

- Não há login nem controle de permissão, como definido no enunciado.
- A busca do servidor depende do SQLite e pode diferenciar maiúsculas de minúsculas em letras acentuadas.
- Substituir um PDF ou excluir um TCC não remove o arquivo antigo de `backend/media/`, porque o backend não faz essa limpeza.

</details>

---

## Tecnologias

| Categoria | Tecnologia |
|---|---|
| Linguagem | JavaScript, com tipos anotados em JSDoc |
| Frontend | Svelte 5 (runes) e SvelteKit 3, como aplicação de página única |
| Estilo | Tailwind CSS 4 |
| Ferramentas | Vite 8 e svelte-check |
| Backend (fornecido) | Django 6 e Django REST Framework |
| Banco de dados | SQLite |

---

## Estrutura

```
backend/                     API fornecida, sem alterações
frontend/
  src/lib/
    api.js                   cliente REST e tratamento de erros
    db.svelte.js             cache das coleções
    entities.js              configuração dos cinco cadastros
    constants.js             status, tipos, idiomas e semestres
    tcc.js, csv.js           troca de status e exportação
    components/              formulários, tabelas, modais e PDF
    components/charts/       gráficos
  src/routes/
    +page.svelte             visão geral
    tccs/                    lista, cadastro, página e edição
    alunos/, professores/    lista e página de cada pessoa
    cursos/, departamentos/, unidades/
docs/img/                    imagens deste README
```

Para verificar o código e gerar o build:

```bash
cd frontend
npm run check
npm run build
```

---

## Autores

<table>
  <tr>
    <td align="center">
      <b>Gustavo Figueiredo de Oliveira</b><br>
      <a href="https://github.com/0GustavoFigueiredo">
        <img src="https://img.shields.io/badge/GitHub-0GustavoFigueiredo-181717?style=flat-square&logo=github" alt="GitHub de Gustavo">
      </a>
    </td>
    <td align="center">
      <b>Leonardo Carvalho Silva</b><br>
      <a href="https://github.com/leonardocnl">
        <img src="https://img.shields.io/badge/GitHub-leonardocnl-181717?style=flat-square&logo=github" alt="GitHub de Leonardo">
      </a>
    </td>
  </tr>
</table>

---

<div align="center">

Trabalho prático da disciplina **GAC116 · Programação Web**<br>
Universidade Federal de Lavras (UFLA) · 2026/2

</div>
