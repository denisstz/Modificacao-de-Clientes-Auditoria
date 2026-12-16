# 🔎 Auditoria de Contratos — Clientes, Plantas e SAP

Sistema de auditoria automatizada desenvolvido com **Google Apps Script**, JavaScript e HTML, destinado à análise e validação de informações entre contratos, plantas arquitetônicas e dados provenientes do SAP.

O objetivo é reduzir processos manuais de conferência, identificar inconsistências cadastrais e facilitar o acompanhamento de divergências por empreendimento.

## 📌 Sobre o projeto

A aplicação realiza o cruzamento de informações de diferentes documentos para verificar se os dados registrados no SAP correspondem às informações presentes nos contratos e nas plantas arquitetônicas.

Por meio da extração e interpretação de documentos PDF, o sistema identifica informações relevantes, compara os dados e classifica os resultados de acordo com sua conformidade.

Além da auditoria, a aplicação mantém registros históricos, permite o acompanhamento de pendências e organiza evidências relacionadas às divergências encontradas.

## ⚙️ Funcionalidades

- **Auditoria automatizada:** comparação de informações entre contratos, plantas arquitetônicas e SAP.
- **Extração de dados PDF:** identificação de informações relevantes nos documentos, como espécie do contrato e quantidade de dormitórios.
- **Processamento de arquivos ZIP:** análise de documentos agrupados em arquivos compactados.
- **Validação de informações:** identificação de divergências entre os dados do SAP, contratos e plantas.
- **Classificação de resultados:** identificação de registros conformes, não conformes e que necessitam de verificação.
- **Dashboard gerencial:** visualização de indicadores e resultados das auditorias.
- **Histórico de auditorias:** armazenamento dos resultados de cada processamento.
- **Controle de vistorias:** acompanhamento das divergências identificadas.
- **Registro de evidências:** armazenamento de arquivos relacionados às verificações.
- **Organização por empreendimento:** separação dos dados e resultados de acordo com cada empresa.
- **Identificação de alterações:** acompanhamento de registros regularizados, divergências novas e pendências persistentes.

## 🧠 Lógica de auditoria

O processo de auditoria considera três fontes principais de informação:

| Fonte | Informações analisadas |
|---|---|
| Contrato | Espécie e identificação contratual |
| Planta arquitetônica | Quantidade de quartos e suítes |
| SAP | Torre, apartamento, contrato, tipo e quantidade de dormitórios |

### Fluxo de processamento

1. Seleção do empreendimento.
2. Importação da base de dados do SAP.
3. Envio dos documentos correspondentes.
4. Extração das informações dos arquivos.
5. Identificação dos dados contratuais e arquitetônicos.
6. Comparação entre as informações extraídas e a base do SAP.
7. Classificação dos resultados.
8. Armazenamento dos registros e atualização do histórico.

### Critérios de validação

O sistema verifica principalmente três condições:

- **Contrato:** validação da correspondência entre o contrato e o registro analisado.
- **Tipo de unidade:** comparação entre a espécie identificada no contrato e o tipo registrado no SAP.
- **Dormitórios:** comparação entre a quantidade de quartos e suítes identificada na planta e a quantidade registrada no SAP.

Os resultados são classificados como:

- 🟢 **Conforme:** informações compatíveis entre as fontes.
- 🔴 **Não conforme:** uma ou mais divergências identificadas.
- 🟡 **Verificar:** informações insuficientes ou que exigem análise manual.

## 🛠️ Tecnologias utilizadas

| Tecnologia | Aplicação |
|---|---|
| JavaScript | Lógica de processamento e auditoria |
| Google Apps Script | Backend e integração com serviços Google |
| HTML5 | Estrutura da interface |
| CSS3 | Estilização e responsividade |
| PDF.js | Extração de texto dos documentos PDF |
| JSZip | Leitura de arquivos compactados |
| SheetJS (XLSX) | Processamento de planilhas |
| Google Sheets | Armazenamento dos resultados e históricos |
| Google Drive | Gerenciamento de documentos e evidências |

## 🏗️ Arquitetura do projeto

O projeto utiliza uma arquitetura baseada nos serviços do Google Apps Script.

```text
Modificacao-de-Clientes-Auditoria/
│
├── Code.js             # Backend e regras de auditoria
│
├── Index.html          # Interface da aplicação
│
├── appsscript.json     # Configurações do Apps Script
│
├── .clasp.json         # Configuração de integração com CLASP
│
└── README.md           # Documentação do projeto
```

### Responsabilidades dos componentes

**Code.js**
- Processamento e validação dos dados.
- Comunicação com Google Sheets e Google Drive.
- Extração e interpretação das informações recebidas.
- Comparação dos registros.
- Gerenciamento do histórico e das vistorias.

**Index.html**
- Interface de interação com o usuário.
- Importação e leitura dos documentos.
- Exibição dos resultados da auditoria.
- Visualização dos indicadores e divergências.

## 🚀 Execução e implantação

O projeto foi desenvolvido para execução no ambiente Google Apps Script.

Para utilizar a aplicação:

1. Acesse o [Google Apps Script](https://script.google.com/).
2. Crie um projeto ou importe os arquivos do repositório.
3. Configure os arquivos `Code.js` e `Index.html`.
4. Verifique as configurações do manifesto `appsscript.json`.
5. Autorize as permissões necessárias para Google Drive e Google Sheets.
6. Implante a aplicação como um aplicativo da Web.
7. Acesse a URL disponibilizada pelo Google Apps Script.

**Observação:** a aplicação utiliza serviços do Google para armazenamento e processamento. É necessário autorizar as permissões solicitadas durante a implantação.

## 🎯 Objetivo e aplicação

O projeto busca demonstrar como a automação e a análise de dados podem ser aplicadas em processos administrativos e operacionais.

A solução foi desenvolvida para tornar a conferência documental mais eficiente, reduzir a possibilidade de erros humanos e proporcionar maior rastreabilidade das informações.

Também representa uma aplicação prática de integração entre diferentes fontes de dados, processamento de documentos e automação de processos.

## 👨‍💻 Desenvolvedor

**Denis**

Estudante de Sistemas de Informação, com interesse em desenvolvimento de software, automação de processos, análise de dados e soluções tecnológicas aplicadas a problemas reais.

---

⭐ Se este projeto despertou seu interesse, considere deixar uma estrela no repositório!
