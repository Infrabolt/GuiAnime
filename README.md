## **Gaidö (ガイド)** 

**Guia de Animes & Mangás**

O Gaidö (ガイド = "Guia") é uma aplicação web desenvolvida para Guiar e organizaçar animes e mangás em uma biblioteca pessoal, permitindo ao usuário cadastrar obras, acompanhar o progresso de episódios ou capítulos e controlar o que está na lista, Maratonando ou Finalizado.
O projeto foi desenvolvido como parte da avaliação AV2 da disciplina de Programação Web.


## Objetivo do projeto:

Guiar de maneira simples e organizada o consumo de animes e mangás, reunindo as obras cadastradas em um único ambiente.
Com a aplicação, o usuário consegue organizar sua lista de animes ou mangás, consultar informações das obras e acompanhar seu progresso referente a obra.

## Funcionalidades

- **Página inicial:** apresentação do sistema e indicadores da biblioteca.
- **Lista** exibição dos animes e mangás cadastrados.
- **Detalhes:** visualização das informações individuais de cada anime ou mangá.
- **Edição de obras:** atualização das informações cadastradas.
- **Acompanhamento de progresso:** controle de episódios assistidos ou capítulos lidos.
- **Controle de status:** classificação das obras em Na lista, Maratonando ou Finalizado.
- **Tipos:** organização das obras por categorias.
- **Busca e filtros:** localização de obras pelo título, status ou tipo (anime ou mangá).

## Status das obras

O Gaidö utiliza três status para acompanhar o progresso:

| Status | Descrição |
|---|---|
| Na lista | Obra que o usuário pretende assistir ou ler. |
| Maratonando | Obra que está sendo acompanhada atualmente. |
| Finalizado | Obra que já teve seu conteúdo finalizado. |

## Tecnologias utilizadas

As tecnologias previstas para o desenvolvimento são:

- **Python:** linguagem utilizada no desenvolvimento do backend.
- **Django:** framework responsável pela estrutura e funcionamento da aplicação.
- **SQLite:** banco de dados utilizado para armazenar as informações.
- **HTML5:** estruturação das páginas.
- **CSS3:** estilização e responsividade da interface.
- **JavaScript:** interações e funcionalidades adicionais da interface e do desafio de API.

## Estrutura do projeto

```text
AniTrack/
│
├── app/
│   ├── migrations/
│   ├── templates/
│   │   └── app/
│   │       ├── base.html
│   │       ├── inicio.html
│   │       ├── lista.html
│   │       ├── detalhe.html
│   │       └── formulario.html
│   │
│   ├── static/
│   │   └── app/
│   │       ├── css/
│   │       ├── js/
│   │       └── img/
│   │
│   ├── admin.py
│   ├── apps.py
│   ├── forms.py
│   ├── models.py
│   ├── urls.py
│   └── views.py
│
├── config/
│   ├── settings.py
│   ├── urls.py
│   ├── asgi.py
│   └── wsgi.py
│
├── manage.py
├── requirements.txt
├── .gitignore
└── README.md
```

## Modelagem do banco de dados

O sistema utiliza dois modelos principais:

### Gênero (Genero)

Responsável pelo cadastro das categorias das obras.

- `nome`: nome do gênero.
- `descricao`: descrição opcional.

### Obra

Responsável pelo armazenamento dos animes e mangás.

- `titulo`: título da obra.
- `tipo`: identifica se é Anime ou Mangá.
- `total_unidades`: quantidade total de episódios ou capítulos.
- `unidades_consumidas`: quantidade de episódios assistidos ou capítulos lidos.
- `status`: situação atual da obra.
- `data_cadastro`: data de registro.
- `data_conclusao`: data de conclusão.
- `genero`: relacionamento com o modelo Gênero.

### Relacionamento

Um gênero pode estar associado a várias obras, enquanto cada obra possui um gênero principal.
O relacionamento é do tipo **1:N (um para muitos)**, utilizando `ForeignKey`. 
Foi definido `on_delete=models.PROTECT` para impedir a exclusão de gêneros que estejam vinculados a obras cadastradas.

## Regras de negócio

O sistema possui regras para garantir a consistência das informações:

1. **Progresso válido:** a quantidade de unidades consumidas não pode ser negativa nem superior ao total de episódios ou capítulos.

2. **Conclusão válida:** uma obra só pode receber o status Concluído quando todas as suas unidades tiverem sido consumidas.

3. **Data automática de conclusão:** ao concluir uma obra, o sistema deve registrar automaticamente a data de conclusão.

## Consultas ORM

As consultas ao banco de dados são realizadas utilizando o ORM do Django.

Entre as consultas previstas estão:

- Contagem total de obras cadastradas.
- Contagem de obras planejadas.
- Contagem de obras em andamento.
- Contagem de obras concluídas.
- Busca parcial pelo título.
- Filtro por status.
- Filtro por gênero.
- Ordenação das obras pela data de cadastro.

Os resultados são utilizados para alimentar os indicadores e as listagens da aplicação.

## Como executar o projeto

### 1. Pré-requisitos

Antes de começar, é necessário ter instalado:

- Python
- Git
- Visual Studio Code (ou outro editor de código).

### 2. Clonar o repositório

```bash
git clone URL_DO_REPOSITORIO
```

Entre na pasta do projeto:

```bash
cd AniTrack
```

### 3. Criar o ambiente virtual

```bash
python -m venv venv
```

### 4. Ativar o ambiente virtual

No Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 5. Instalar as dependências

```bash
pip install -r requirements.txt
```

### 6. Aplicar as migrations

```bash
python manage.py migrate
```

### 7. Executar o servidor

```bash
python manage.py runserver
```

Após iniciar o servidor, acesse:

http://127.0.0.1:8000/

## Dados para demonstração

Para demonstrar o funcionamento da aplicação, devem ser cadastrados:

- Pelo menos 15 obras entre animes e mangás.
- Pelo menos 3 gêneros diferentes.

Os dados podem ser inseridos por meio dos formulários da aplicação ou pelo painel administrativo do Django.

## Organização do desenvolvimento

O desenvolvimento foi organizado utilizando Git e GitHub, com branches destinadas às diferentes etapas do projeto.

| Branch | Responsabilidade |
|---|---|
| `main` | Versão principal e integrada do projeto. |
| `feature/models` | Criação dos modelos e migrations. |
| `feature/crud` | Operações de cadastro, consulta, edição e exclusão. |
| `feature/consultas` | Indicadores, buscas e filtros. |
| `feature/api` | Implementação do desafio extra de API. |
| `develop/design` | Desenvolvimento e ajustes da interface visual. |

Os commits seguem uma convenção de identificação:

- `feat:` novas funcionalidades.
- `fix:` correções.
- `docs:` documentação.
- `style:` alterações visuais.
- `chore:` configurações e manutenção.

## Uso de Inteligência Artificial

Durante o desenvolvimento, ferramentas de inteligência artificial podem ser utilizadas como apoio para:

- Esclarecimento de dúvidas sobre as tecnologias.
- Auxílio na identificação e correção de erros.
- Sugestões de organização e estruturação do código.
- Apoio na documentação e compreensão de funcionalidades.

Os códigos e sugestões utilizados devem ser revisados, testados e adaptados pela equipe.

## ⚠️ Limitações e possibilidades futuras

O Gaidö possui como foco principal a organização de uma biblioteca pessoal de animes e mangás.

Como possibilidades de evolução, podem ser considerados:

- Implementação de autenticação e perfis individuais.
- Integração com APIs externas de catálogos de animes e mangás.
- Sistema de avaliações e recomendações.
- Favoritos e listas personalizadas.
- Novos indicadores de acompanhamento.

Essas funcionalidades não fazem parte do escopo obrigatório inicial do projeto.

## Equipe de desenvolvimento

**Alunos:** Beatriz Araújo Gomes Pereira & José Mateus Gouveia Da Silva

**Instituição:** Centro Universitário Tiradentes

**Curso:** Ciência da Computação 6 período

**Disciplina:** Programação Web — Unidade II

**Projeto:** Avaliação AV2 - Gaidö (ガイド) Guia de Animes & Mangás
