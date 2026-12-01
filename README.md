# Banca: gestão de TCCs

Trabalho prático de GAC116 (Programação Web): frontend em **SvelteKit + JavaScript** para a API REST de gestão de TCCs (Django REST Framework). O backend foi fornecido pelo professor e está em `backend/`, sem alterações.

## Integrantes

- Gustavo Figueiredo de Oliveira
- Leonardo Carvalho Silva

## Estrutura

```
backend/    API Django REST Framework (fornecida, intocada)
frontend/   SvelteKit 3 + Svelte 5 (runes) + Tailwind CSS 4, JavaScript com JSDoc
```

## Como rodar

Requisitos: **Python 3.12+** (exigido pelo Django 6) e **Node 22.17+**.

### 1. Backend (porta 8000)

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations core
python manage.py migrate
python load.py                  # dados de exemplo
python manage.py runserver
```

### 2. Frontend (porta 5173)

```bash
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173. A URL da API pode ser trocada com `VITE_API_URL` (padrão `http://127.0.0.1:8000/api`).

## Funcionalidades

- **Visão geral**: a esteira de status (uma casa por TCC), a fila "aguardando decisão da banca" com aprovar/reprovar em um clique e gráficos do endpoint `/api/tccs/estatisticas/` (semestres, orientadores, curso, tipo, idioma, unidade).
- **TCCs**: listagem com busca no servidor (`?search=`), abas de status com contagem, filtros por tipo, semestre, curso e orientador (guardados na URL), ordenação, paginação e exportação em CSV.
- **Alterar status**: pela pílula na própria linha da lista, pela fila do painel ou pela linha do tempo na página do TCC.
- **Cadastro e edição de TCC**: busca de alunos e professores, validação da banca (três professores diferentes) e upload do PDF via `FormData` (`multipart/form-data`), com arrastar e soltar e validação de tipo e tamanho.
- **PDF**: link para abrir/baixar na listagem e visualização embutida na página do TCC.
- **Cadastros**: CRUD completo de alunos, professores, cursos, departamentos e unidades acadêmicas, com busca e aviso do que a exclusão apaga em cascata.
- **Detalhes**: páginas de aluno (TCC, banca, outros orientandos) e de professor (papéis em cada TCC).
- Responsivo (menu recolhido no celular), estados de carregamento, vazio e erro, e avisos (toasts).
