# 🏆 SM-COMPETITION - Sistema de Inscrições para Competições

Sistema completo para gerenciamento de inscrições em competições esportivas, com integração Firebase e Google Sheets.

---

## 📋 Índice

- [Visão Geral](#-visão-geral)
- [Funcionalidades](#-funcionalidades)
- [Tecnologias Utilizadas](#-tecnologias-utilizadas)
- [Estrutura do Projeto](#-estrutura-do-projeto)
- [Guia de Instalação](#-guia-de-instalação)
- [Configuração Firebase](#-configuração-firebase)
- [Configuração Google Sheets](#-configuração-google-sheets)
- [Configuração do Backend](#-configuração-do-backend)
- [Como Rodar o Sistema](#-como-rodar-o-sistema)
- [Personalização](#-personalização)
- [Resolução de Problemas](#-resolução-de-problemas)
- [Segurança](#-segurança)

---

## 🎯 Visão Geral

O **SM-COMPETITION** é um sistema web completo que permite:
- Cadastro e autenticação de usuários (email/senha ou Google OAuth)
- Seleção de categorias de competição com preços diferenciados
- Carrinho de compras para múltiplas inscrições
- Registro automático no Google Sheets
- Painel administrativo para gestão

---

## ✨ Funcionalidades

### Para Usuários
- ✅ Cadastro com CPF, WhatsApp, data de nascimento
- ✅ Login com email/senha ou Google
- ✅ Recuperação de senha
- ✅ Seleção de até 14 categorias diferentes
- ✅ Preços diferenciados (Masculino, Feminino, 60+)
- ✅ Carrinho de compras com cálculo automático
- ✅ Comprovante de inscrição

### Para Administradores
- ✅ Painel administrativo completo
- ✅ Listagem de todas as inscrições
- ✅ Busca por nome, CPF ou categoria
- ✅ Exportação para CSV
- ✅ Estatísticas em tempo real

---

## 🛠 Tecnologias Utilizadas

### Front-end
- **HTML5** - Estrutura das páginas
- **CSS3** - Estilos e responsividade
- **JavaScript (Vanilla)** - Lógica do cliente
- **Firebase SDK 10.7.1** - Autenticação e banco de dados

### Back-end
- **Node.js 18+** - Ambiente de execução
- **Express 4.18** - Framework web
- **Firebase Admin SDK** - Validação de tokens
- **Google Sheets API** - Integração com planilhas

### Serviços Externos
- **Firebase Authentication** - Gerenciamento de usuários
- **Firebase Firestore** - Banco de dados NoSQL
- **Google Sheets** - Armazenamento de dados

---

## 📁 Estrutura do Projeto

```
sm-competition/
│
├── index.html              # Página de login e cadastro
├── categorias.html         # Página de seleção de categorias
├── carrinho.html           # Página do carrinho
├── admin.html              # Painel administrativo
├── LOGOSM.JPG             # Logo do sistema (ADICIONAR AQUI)
│
├── function-server/        # Backend Node.js
│   ├── index.js           # Servidor principal
│   ├── package.json       # Dependências
│   ├── .env.example       # Exemplo de variáveis de ambiente
│   ├── .env               # Variáveis reais (CRIAR ESTE)
│   ├── .gitignore         # Arquivos ignorados pelo Git
│   │
│   └── credentials/        # Pasta para credenciais (CRIAR ESTA)
│       └── service-account.json  # Service account do Firebase (ADICIONAR AQUI)
│
└── README.md              # Este arquivo
```

---

## 🚀 Guia de Instalação

### Pré-requisitos

Certifique-se de ter instalado:
- ✅ **Node.js 18+** - [Download aqui](https://nodejs.org/)
- ✅ **Navegador moderno** (Chrome, Firefox, Edge)
- ✅ **Editor de código** (VS Code recomendado)
- ✅ **Conta Google** (para Firebase e Sheets)

### Verificar instalação do Node.js

```bash
node --version
# Deve mostrar v18.0.0 ou superior

npm --version
# Deve mostrar uma versão (ex: 9.5.0)
```

---

## 🔥 Configuração Firebase

### Passo 1: Criar Projeto Firebase

1. Acesse: [https://console.firebase.google.com](https://console.firebase.google.com)
2. Clique em **"Adicionar projeto"**
3. Digite um nome (ex: `sm-competition`)
4. Clique em **"Continuar"** (pode desativar Google Analytics se quiser)
5. Aguarde a criação do projeto

### Passo 2: Ativar Firebase Authentication

1. No menu lateral, clique em **"Authentication"**
2. Clique em **"Começar"**
3. Na aba **"Sign-in method"**, ative:
   - ✅ **Email/Senha** (clique em ativar e salvar)
   - ✅ **Google** (clique em ativar, configure email de suporte e salvar)

### Passo 3: Criar Banco Firestore

1. No menu lateral, clique em **"Firestore Database"**
2. Clique em **"Criar banco de dados"**
3. Escolha **"Iniciar no modo de teste"** (pode configurar regras depois)
4. Selecione uma localização (ex: `southamerica-east1` para Brasil)
5. Clique em **"Ativar"**

### Passo 4: Obter Configuração Web

1. Clique no ícone de **engrenagem** ⚙️ → **"Configurações do projeto"**
2. Role até **"Seus aplicativos"**
3. Clique no ícone **Web** (`</>`)
4. Digite um apelido (ex: `sm-competition-web`)
5. **NÃO** marque Firebase Hosting
6. Clique em **"Registrar app"**
7. **COPIE O OBJETO** `firebaseConfig` que aparece:

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "seu-projeto.firebaseapp.com",
  projectId: "seu-projeto-id",
  storageBucket: "seu-projeto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

8. **COLE ESTE OBJETO** nos seguintes arquivos:
   - `index.html` (linha ~475)
   - `categorias.html` (linha ~375)
   - `carrinho.html` (linha ~260)
   - `admin.html` (linha ~330)

### Passo 5: Gerar Service Account

1. Ainda em **"Configurações do projeto"**
2. Vá na aba **"Contas de serviço"**
3. Clique em **"Gerar nova chave privada"**
4. Clique em **"Gerar chave"** na janela de confirmação
5. Um arquivo JSON será baixado (ex: `seu-projeto-firebase-adminsdk-xxxxx.json`)
6. **RENOMEIE** este arquivo para `service-account.json`
7. **MOVA** para a pasta `function-server/credentials/`
   (Crie a pasta `credentials` se não existir)

---

## 📊 Configuração Google Sheets

### Passo 1: Criar Planilha

1. Acesse: [https://sheets.google.com](https://sheets.google.com)
2. Clique em **"Em branco"** para criar nova planilha
3. Renomeie a planilha para `SM-COMPETITION - Cadastros`

### Passo 2: Configurar Aba CADASTRO

1. Renomeie a primeira aba (Sheet1) para **`CADASTRO`** (exatamente assim)
2. Na **primeira linha**, adicione os seguintes cabeçalhos:

| A   | B    | C   | D        | E          | F    | G      | H          | I     | J    |
|-----|------|-----|----------|------------|------|--------|------------|-------|------|
| UID | Nome | CPF | WhatsApp | Nascimento | Sexo | Mais60 | Categorias | Total | Data |

3. **IMPORTANTE**: Os cabeçalhos devem estar exatamente como acima

### Passo 3: Compartilhar com Service Account

1. Abra o arquivo `service-account.json` que você baixou
2. Procure o campo `"client_email"`
3. Copie o email (será algo como: `firebase-adminsdk-xxxxx@seu-projeto.iam.gserviceaccount.com`)
4. Na planilha, clique em **"Compartilhar"** (canto superior direito)
5. Cole o email da service account
6. Selecione permissão **"Editor"**
7. **DESMARQUE** a opção "Notificar pessoas"
8. Clique em **"Compartilhar"**

### Passo 4: Obter ID da Planilha

1. Olhe a URL da sua planilha no navegador
2. A URL será parecida com:
   ```
   https://docs.google.com/spreadsheets/d/1A2B3C4D5E6F7G8H9I0J1K2L3M4N5O6P/edit#gid=0
   ```
3. O ID é a parte entre `/d/` e `/edit`:
   ```
   1A2B3C4D5E6F7G8H9I0J1K2L3M4N5O6P
   ```
4. **COPIE** este ID, você vai precisar dele

---

## ⚙️ Configuração do Backend

### Passo 1: Instalar Dependências

Abra o terminal na pasta do projeto e execute:

```bash
# Navegar para a pasta do backend
cd function-server

# Instalar dependências
npm install
```

Aguarde a instalação completar. Você verá uma pasta `node_modules` ser criada.

### Passo 2: Configurar Variáveis de Ambiente

1. Na pasta `function-server`, copie o arquivo `.env.example`:

```bash
# No Windows (Command Prompt)
copy .env.example .env

# No Mac/Linux (Terminal)
cp .env.example .env
```

2. Abra o arquivo `.env` no seu editor de código
3. Preencha os valores:

```env
# Porta do servidor (pode manter 3000)
PORT=3000

# ID do projeto Firebase (copie das configurações do projeto)
FIREBASE_PROJECT_ID=seu-projeto-id

# Caminho para o service account (já está correto se seguiu os passos)
SERVICE_ACCOUNT_PATH=./credentials/service-account.json

# ID da planilha Google Sheets (cole o ID que você copiou)
GOOGLE_SHEET_ID=1A2B3C4D5E6F7G8H9I0J1K2L3M4N5O6P

# Ambiente (pode manter development)
NODE_ENV=development
```

4. **SALVE** o arquivo `.env`

### Passo 3: Verificar Estrutura

Certifique-se de que sua pasta `function-server` está assim:

```
function-server/
├── credentials/
│   └── service-account.json    ✅ Arquivo existe
├── node_modules/               ✅ Pasta existe (após npm install)
├── index.js                    ✅ Arquivo existe
├── package.json                ✅ Arquivo existe
├── .env                        ✅ Arquivo criado e preenchido
├── .env.example
└── .gitignore
```

---

## 🎮 Como Rodar o Sistema

### Passo 1: Iniciar o Backend

No terminal, dentro da pasta `function-server`:

```bash
# Iniciar servidor
npm start
```

Você deve ver algo como:

```
═══════════════════════════════════════════════════════
   SM-COMPETITION Backend Server
═══════════════════════════════════════════════════════
✓ Firebase Admin inicializado com sucesso
✓ Servidor rodando na porta 3000
✓ URL: http://localhost:3000
✓ Health check: http://localhost:3000/health
```

**Se houver erro**, veja a seção [Resolução de Problemas](#-resolução-de-problemas).

**⚠️ IMPORTANTE**: Mantenha este terminal aberto enquanto usa o sistema!

### Passo 2: Abrir o Front-end

1. Abra o arquivo `index.html` em um navegador moderno
2. Você pode:
   - Dar duplo-clique no arquivo
   - Arrastar para o navegador
   - Clicar com botão direito → Abrir com → Navegador

**OU** use um servidor local simples:

```bash
# Se tiver Python instalado
python -m http.server 8000

# Então acesse: http://localhost:8000
```

### Passo 3: Testar o Sistema

1. **Criar conta**:
   - Clique na aba "Cadastrar"
   - Preencha todos os campos
   - Clique em "Criar Conta"

2. **Selecionar categorias**:
   - Você será redirecionado para `categorias.html`
   - Clique em "Adicionar ao Carrinho" nas categorias desejadas

3. **Finalizar inscrição**:
   - Clique no botão "Carrinho" ou "Finalizar Compra"
   - Revise os itens
   - Clique em "Finalizar Inscrição"
   - Aguarde o processamento
   - Veja o comprovante

4. **Verificar no Google Sheets**:
   - Abra sua planilha
   - Vá na aba "CADASTRO"
   - Você verá uma nova linha com os dados da inscrição!

### Passo 4: Acessar Painel Admin (Opcional)

1. Abra `admin.html` no navegador
2. Faça login com uma conta admin
3. **IMPORTANTE**: Adicione seu email na lista de admins:
   - Abra `admin.html` no editor de código
   - Procure por `ADMIN_EMAILS` (linha ~337)
   - Adicione seu email:
   ```javascript
   const ADMIN_EMAILS = [
       'admin@smcompetition.com',
       'seu-email@gmail.com'  // ← Adicione aqui
   ];
   ```
4. Salve e recarregue a página

---

## 🎨 Personalização

### Adicionar Logo

1. Coloque sua imagem `LOGOSM.JPG` na raiz do projeto
2. A logo aparecerá automaticamente em todas as páginas
3. Formatos aceitos: JPG, PNG, GIF
4. Tamanho recomendado: 200x200 pixels

### Alterar Categorias

Abra `categorias.html` e procure o array `categorias` (linha ~310):

```javascript
const categorias = [
    {
        id: 'NOVA_CATEGORIA',
        nome: 'NOVA CATEGORIA',
        descricao: 'Descrição da nova categoria',
        precoMasculino: 250.00,
        precoFeminino: 220.00,
        preco60: 180.00,
        precoUnico: false
    },
    // ... outras categorias
];
```

### Alterar Preços

Edite os valores `precoMasculino`, `precoFeminino` e `preco60` no array de categorias.

### Alterar Cores

Procure por `background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)` nos arquivos HTML e altere as cores hexadecimais.

---

## 🔧 Resolução de Problemas

### Erro: "Firebase Admin não inicializado"

**Causa**: Service account não encontrado ou inválido

**Solução**:
1. Verifique se `service-account.json` está em `function-server/credentials/`
2. Verifique se o caminho no `.env` está correto
3. Abra o JSON e verifique se está válido (deve ter `project_id`, `private_key`, etc)

### Erro: "Token inválido" ou "401 Unauthorized"

**Causa**: Token JWT expirado ou configuração Firebase incorreta

**Solução**:
1. Faça logout e login novamente
2. Verifique se `firebaseConfig` nos HTMLs está correto
3. Limpe o localStorage do navegador (F12 → Application → Local Storage → Clear)

### Erro: "Erro ao escrever no Google Sheets"

**Causa**: Planilha não compartilhada ou ID incorreto

**Solução**:
1. Verifique se o ID da planilha no `.env` está correto
2. Abra `service-account.json` e copie o `client_email`
3. Compartilhe a planilha com este email como "Editor"
4. Verifique se a aba se chama exatamente "CADASTRO"

### Erro: "Cannot GET /" no navegador

**Causa**: Acessou `http://localhost:3000` ao invés do HTML

**Solução**:
- O backend (porta 3000) é apenas API, não tem interface
- Abra os arquivos `.html` diretamente no navegador

### Página em branco após login

**Causa**: Erro de JavaScript ou configuração Firebase

**Solução**:
1. Abra o Console do navegador (F12 → Console)
2. Veja os erros em vermelho
3. Geralmente é `firebaseConfig` incorreto
4. Verifique se copiou o config completo

### "Service account não tem permissão"

**Causa**: Service account sem acesso à planilha

**Solução**:
1. Abra a planilha
2. Clique em "Compartilhar"
3. Verifique se o email da service account está listado
4. Se não estiver, adicione com permissão "Editor"

---

## 🔒 Segurança

### ⚠️ IMPORTANTE - Leia com Atenção

1. **NUNCA** comite `service-account.json` no Git
2. **NUNCA** exponha `.env` publicamente
3. **NUNCA** coloque credenciais em código front-end
4. **SEMPRE** use `.gitignore` para proteger arquivos sensíveis
5. **SEMPRE** valide dados no backend também

### Configurar .gitignore

Se usar Git, certifique-se de que `.gitignore` contém:

```gitignore
# Credenciais
credentials/
*.json
.env
.env.local

# Dependências
node_modules/

# Logs
*.log
```

### Regras de Segurança Firestore

Depois de testar, configure regras mais restritivas:

1. Acesse Firebase Console → Firestore → Regras
2. Substitua por:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Usuários podem ler/escrever apenas seus próprios dados
    match /usuarios/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Apenas usuários autenticados podem criar inscrições
    match /inscricoes/{inscricaoId} {
      allow create: if request.auth != null;
      allow read: if request.auth != null;
    }
  }
}
```

### Validação Backend

O backend já valida:
- ✅ Token JWT em todas as requisições
- ✅ UID do usuário corresponde ao token
- ✅ Campos obrigatórios preenchidos
- ✅ Formato dos dados

---

## 📞 Suporte

Se encontrar problemas não listados aqui:

1. Verifique o Console do navegador (F12 → Console)
2. Verifique os logs do servidor no terminal
3. Releia as instruções com calma
4. Certifique-se de ter seguido TODOS os passos

---

## 📄 Licença

Este projeto é fornecido como está, para uso em competições esportivas.

---

## 🎉 Pronto!

Se seguiu todos os passos, seu sistema está funcionando! 

Agora você pode:
- ✅ Receber inscrições online
- ✅ Gerenciar categorias
- ✅ Acompanhar dados no Google Sheets
- ✅ Exportar relatórios em CSV

**Boa sorte com sua competição! 🏆**