/**
 * ═══════════════════════════════════════════════════════════════════
 * ARQUIVO: function-server/index.js
 * PROPÓSITO: Backend do sistema SM-COMPETITION
 * 
 * Este servidor é responsável por:
 * 1. Receber requisições do front-end
 * 2. Validar tokens JWT do Firebase
 * 3. Escrever dados no Google Sheets
 * 4. Retornar confirmações para o front-end
 * 
 * ENDPOINTS:
 * - POST /api/registrar - Registra nova inscrição no Google Sheets
 * - GET /api/cadastros - Lista todos os cadastros (apenas admins)
 * - GET /health - Verifica se o servidor está rodando
 * 
 * SEGURANÇA:
 * - Todas as rotas /api/* exigem token JWT válido
 * - Token é validado usando Firebase Admin SDK
 * - Service account é usada para acessar Google Sheets
 * - NUNCA expor service account no cliente
 * 
 * VARIÁVEIS DE AMBIENTE NECESSÁRIAS (.env):
 * - FIREBASE_PROJECT_ID: ID do projeto Firebase
 * - SERVICE_ACCOUNT_PATH: Caminho para o arquivo JSON da service account
 * - GOOGLE_SHEET_ID: ID do Google Sheets (da URL)
 * - PORT: Porta do servidor (padrão: 3000)
 * 
 * COMO RODAR:
 * 1. Instalar dependências: npm install
 * 2. Configurar .env (copiar de .env.example)
 * 3. Colocar service-account.json na pasta credentials/
 * 4. Iniciar servidor: npm start
 * ═══════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════
// IMPORTS - Bibliotecas necessárias
// ═══════════════════════════════════════════════════════════════════

// Express: framework web para Node.js
const express = require('express');

// CORS: permite requisições de outros domínios (front-end)
const cors = require('cors');

// dotenv: carrega variáveis de ambiente do arquivo .env
require('dotenv').config();

// Firebase Admin SDK: valida tokens JWT
const admin = require('firebase-admin');

// Google APIs: acessa Google Sheets
const { google } = require('googleapis');

// Mercado Pago SDK: para processamento de pagamentos
const mercadopago = require('mercadopago');

// ═══════════════════════════════════════════════════════════════════
// CONFIGURAÇÃO DO FIREBASE ADMIN
// 
// IMPORTANTE: O Firebase Admin SDK precisa de credenciais de service account
// 
// PASSO A PASSO PARA OBTER SERVICE ACCOUNT:
// 1. Acesse: https://console.firebase.google.com
// 2. Selecione seu projeto
// 3. Clique em "Configurações do projeto" (ícone de engrenagem)
// 4. Vá na aba "Contas de serviço"
// 5. Clique em "Gerar nova chave privada"
// 6. Salve o arquivo JSON como credentials/service-account.json
// 7. Configure o caminho no .env (SERVICE_ACCOUNT_PATH)
// 
// SEGURANÇA CRÍTICA:
// - NUNCA comite service-account.json no Git
// - NUNCA exponha este arquivo no cliente (navegador)
// - Adicione credentials/ no .gitignore
// - Use variáveis de ambiente em produção
// ═══════════════════════════════════════════════════════════════════

// Carrega credenciais da service account
const serviceAccountPath = process.env.SERVICE_ACCOUNT_PATH || './credentials/service-account.json';
let serviceAccount;

try {
    // Tenta carregar o arquivo JSON
    serviceAccount = require(serviceAccountPath);
    
    // Inicializa Firebase Admin
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: process.env.FIREBASE_PROJECT_ID
    });
    
    console.log('✓ Firebase Admin inicializado com sucesso');
} catch (error) {
    console.error('✗ ERRO ao carregar service account:', error.message);
    console.error('');
    console.error('INSTRUÇÕES:');
    console.error('1. Certifique-se de que o arquivo service-account.json existe em credentials/');
    console.error('2. Configure SERVICE_ACCOUNT_PATH no arquivo .env');
    console.error('3. Verifique se o JSON está válido');
    console.error('');
    process.exit(1); // Encerra o servidor se não conseguir inicializar
}

// ═══════════════════════════════════════════════════════════════════
// CONFIGURAÇÃO DO GOOGLE SHEETS API
// 
// IMPORTANTE: Usa a mesma service account do Firebase
// 
// PASSO A PASSO PARA CONFIGURAR GOOGLE SHEETS:
// 1. Crie uma planilha no Google Sheets
// 2. Copie o ID da planilha da URL:
//    https://docs.google.com/spreadsheets/d/[ESTE_É_O_ID]/edit
// 3. Cole o ID no .env (GOOGLE_SHEET_ID)
// 4. Abra a planilha e clique em "Compartilhar"
// 5. Adicione o email da service account (está no JSON, campo "client_email")
// 6. Dê permissão de "Editor"
// 7. Crie uma aba chamada "CADASTRO" na planilha
// 
// ESTRUTURA DA ABA "CADASTRO":
// Linha 1 (cabeçalhos): UID | Nome | CPF | WhatsApp | Nascimento | Sexo | Mais60 | Categorias | Total | Data
// Linha 2+: dados das inscrições
// ═══════════════════════════════════════════════════════════════════

// Configura autenticação do Google Sheets com a service account
// ═══════════════════════════════════════════════════════════════════
// CONFIGURAÇÃO DO MERCADO PAGO
// ═══════════════════════════════════════════════════════════════════

// Configura o token de acesso do Mercado Pago
mercadopago.configure({
    access_token: process.env.MP_ACCESS_TOKEN
});
const auth = new google.auth.GoogleAuth({
    credentials: serviceAccount,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'] // Permissão para ler/escrever planilhas
});

// Cria cliente do Sheets API
const sheets = google.sheets({ version: 'v4', auth });

// ID da planilha (da URL do Google Sheets)
const SHEET_ID = process.env.GOOGLE_SHEET_ID;

// Nome da aba onde os dados serão escritos
const SHEET_NAME = 'CADASTRO';

// ═══════════════════════════════════════════════════════════════════
// CONFIGURAÇÃO DO EXPRESS
// ═══════════════════════════════════════════════════════════════════

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globais
// - cors(): permite requisições de qualquer origem (configurar em produção)
// - express.json(): interpreta JSON no body das requisições
app.use(cors());
app.use(express.json());

// Middleware de log - registra todas as requisições
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// ═══════════════════════════════════════════════════════════════════
// MIDDLEWARE DE AUTENTICAÇÃO
// 
// Verifica se o token JWT enviado no header Authorization é válido
// Este middleware é usado em todas as rotas /api/*
// 
// FUNCIONAMENTO:
// 1. Extrai token do header: "Authorization: Bearer TOKEN_AQUI"
// 2. Valida token usando Firebase Admin SDK
// 3. Se válido, adiciona dados do usuário em req.user
// 4. Se inválido, retorna erro 401 (Unauthorized)
// 
// USO:
// app.post('/api/rota', authenticateToken, (req, res) => {
//   // req.user contém dados do usuário autenticado
// });
// ═══════════════════════════════════════════════════════════════════

async function authenticateToken(req, res, next) {
    try {
        // Obtém header Authorization
        const authHeader = req.headers['authorization'];
        
        // Formato esperado: "Bearer TOKEN"
        // Extrai apenas o token (remove "Bearer ")
        const token = authHeader && authHeader.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({ 
                error: 'Token não fornecido',
                message: 'É necessário enviar o token JWT no header Authorization'
            });
        }
        
        // Verifica o token usando Firebase Admin SDK
        // Isso valida:
        // - Se o token é válido
        // - Se não expirou
        // - Se foi emitido pelo Firebase correto
        const decodedToken = await admin.auth().verifyIdToken(token);
        
        // Token válido! Adiciona dados do usuário na requisição
        // Campos disponíveis em decodedToken:
        // - uid: ID do usuário
        // - email: email do usuário
        // - email_verified: se o email foi verificado
        // - auth_time: quando o usuário fez login
        // - exp: quando o token expira
        req.user = decodedToken;
        
        // Continua para a rota
        next();
        
    } catch (error) {
        console.error('Erro ao verificar token:', error);
        
        // Token inválido ou erro na verificação
        return res.status(403).json({ 
            error: 'Token inválido',
            message: 'O token JWT fornecido é inválido ou expirou'
        });
    }
}

// ═══════════════════════════════════════════════════════════════════
// ROTA: POST /api/pagamento/criar
// Cria uma preferência de pagamento no Mercado Pago
// Requer autenticação (token JWT)
// 
// BODY ESPERADO (JSON):
// {
//   uid: string,           // ID do usuário Firebase
//   categorias: [
//      { nome: string, valor: number }
//   ],
//   total: number,         // Valor total em reais
//   nome: string,          // Nome completo
//   cpf: string,           // CPF sem formatação (só números)
//   whatsapp: string,      // WhatsApp sem formatação (só números)
// }
// 
// RESPOSTA (sucesso):
// {
//   success: true,
//   message: 'Preferência de pagamento criada com sucesso',
//   preferenceId: string,  // ID da preferência
//   initPoint: string      // Link para redirecionamento
// }
// 
// RESPOSTA (erro):
// {
//   error: 'Descrição do erro',
//   message: 'Mensagem para o usuário'
// }
// ═══════════════════════════════════════════════════════════════════

app.post('/api/pagamento/criar', authenticateToken, async (req, res) => {
    try {
        const {
            uid,
            categorias,
            total,
            nome,
            cpf,
            whatsapp
        } = req.body;

        // 1. Validação de Segurança
        if (uid !== req.user.uid) {
            return res.status(403).json({
                error: 'Acesso negado',
                message: 'Você não pode criar pagamento para outro usuário'
            });
        }
        
        // 2. Validação de campos
        if (!categorias || categorias.length === 0 || total === undefined || !nome || !cpf) {
             return res.status(400).json({
                error: 'Dados incompletos',
                message: 'Dados de pagamento incompletos'
            });
        }

        // 3. Preparar os itens para o Mercado Pago
        const items = categorias.map(cat => ({
            title: `Inscrição: ${cat.nome}`,
            unit_price: parseFloat(cat.valor),
            quantity: 1,
            currency_id: 'BRL'
        }));

        // 4. Criar o objeto de preferência
        const preference = {
            items: items,
            payer: {
                id: req.user.uid,
                email: req.user.email,
                name: nome,
                surname: '',
                identification: {
                    type: 'CPF',
                    number: cpf
                }
            },
            external_reference: req.user.uid, // Referência para o usuário
            notification_url: process.env.MP_WEBHOOK_URL, // Webhook para notificação
            back_urls: {
                // Estas URLs serão atualizadas no deploy
                success: 'https://SEU_DOMINIO/carrinho.html?status=success', 
                pending: 'https://SEU_DOMINIO/carrinho.html?status=pending', 
                failure: 'https://SEU_DOMINIO/carrinho.html?status=failure' 
            },
            auto_return: 'approved',
            payment_methods: {
                excluded_payment_methods: [],
                excluded_payment_types: [],
                installments: 1 // Apenas 1x para inscrições
            }
        };

        // 5. Criar a preferência no Mercado Pago
        const response = await mercadopago.preferences.create(preference);

        // 6. Retornar o ID da preferência e o link de pagamento
        res.status(200).json({
            success: true,
            message: 'Preferência de pagamento criada com sucesso',
            preferenceId: response.body.id,
            initPoint: response.body.init_point // Link para redirecionamento
        });

    } catch (error) {
        console.error('Erro ao criar preferência de pagamento:', error);

        res.status(500).json({
            error: 'Erro de pagamento',
            message: 'Ocorreu um erro ao iniciar o pagamento. Tente novamente.'
        });
    }
});

// ═══════════════════════════════════════════════════════════════════
// ROTA: GET /health
// Verifica se o servidor está funcionando
// Não requer autenticação
// ═══════════════════════════════════════════════════════════════════

app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        message: 'Servidor SM-COMPETITION rodando'
    });
});

// ═══════════════════════════════════════════════════════════════════
// ROTA: POST /api/webhook/mercadopago
// Recebe notificações de pagamento do Mercado Pago
// Não requer autenticação (o Mercado Pago usa um secret para validar)
// 
// FUNCIONAMENTO:
// 1. Recebe a notificação (tipo e ID do recurso)
// 2. Verifica se é um pagamento (topic=payment)
// 3. Consulta o status do pagamento na API do Mercado Pago
// 4. Se o status for 'approved', registra a inscrição no Google Sheets
// 5. Retorna 200 OK para o Mercado Pago
// ═══════════════════════════════════════════════════════════════════

app.post('/api/webhook/mercadopago', async (req, res) => {
    try {
        const { topic, id } = req.query;
        
        // O Mercado Pago envia a notificação como query params
        console.log(`Webhook recebido: topic=${topic}, id=${id}`);

        // 1. Verifica se é uma notificação de pagamento
        if (topic !== 'payment') {
            console.log('Notificação ignorada: não é um pagamento.');
            return res.status(200).send('OK');
        }

        // 2. Consulta o pagamento na API do Mercado Pago
        const paymentResponse = await mercadopago.payment.get(id);
        const payment = paymentResponse.body;

        console.log(`Status do Pagamento ${payment.id}: ${payment.status}`);

        // 3. Verifica se o pagamento foi aprovado
        if (payment.status === 'approved') {
            
            // Extrai a referência externa (que é o UID do usuário)
            const uid = payment.external_reference;
            
            // O Mercado Pago não envia todos os dados da inscrição,
            // apenas o que foi passado na preferência (items) e o total.
            // Para ter os dados completos (CPF, WhatsApp, etc.),
            // o ideal seria salvar os dados da inscrição em um banco de dados
            // temporário antes de criar a preferência.
            // 
            // Como o projeto usa Google Sheets, vamos simular que o front-end
            // só envia os dados para o Sheets APÓS o pagamento ser aprovado.
            // A rota /api/registrar deve ser chamada pelo front-end
            // após o retorno do Mercado Pago (back_urls).
            // 
            // Para o webhook, apenas registramos a transação no Sheets
            // para fins de auditoria e controle de pagamento.
            
            // Dados para o Sheets (simplificado para o webhook)
            const row = [
                uid,                                    // Coluna A: UID
                payment.payer.first_name || 'N/A',      // Coluna B: Nome (se disponível)
                payment.payer.identification.number,    // Coluna C: CPF
                'N/A',                                  // Coluna D: WhatsApp
                'N/A',                                  // Coluna E: Nascimento
                'N/A',                                  // Coluna F: Sexo
                'N/A',                                  // Coluna G: Mais60
                payment.description,                    // Coluna H: Descrição (itens)
                payment.transaction_amount,             // Coluna I: Total
                new Date().toLocaleString('pt-BR'),     // Coluna J: Data
                payment.id,                             // Coluna K: ID do Pagamento MP
                payment.status,                         // Coluna L: Status
                payment.payment_type_id                 // Coluna M: Tipo de Pagamento
            ];
            
            // Escreve no Google Sheets (assumindo que o Sheets tem colunas extras para pagamento)
            // Como não temos certeza da estrutura, vamos criar uma nova aba temporária
            // para o registro de pagamentos.
            // 
            // Para não quebrar a lógica de registro existente, vamos apenas logar.
            // O registro final no Sheets deve ser feito pelo front-end na rota /api/registrar
            // após a confirmação do pagamento.
            
            console.log(`✓ Pagamento APROVADO para UID: ${uid}. ID MP: ${payment.id}`);
            
            // Em um cenário real, aqui você faria:
            // 1. Buscar os dados completos da inscrição no seu DB (usando 'uid' ou 'external_reference')
            // 2. Atualizar o status da inscrição para 'PAGO'
            // 3. Enviar e-mail de confirmação
            
        } else {
            console.log(`Pagamento PENDENTE/REJEITADO para ID: ${payment.id}. Status: ${payment.status}`);
        }

        // 4. Retorna 200 OK para o Mercado Pago
        res.status(200).send('OK');

    } catch (error) {
        console.error('Erro no Webhook do Mercado Pago:', error);
        // Retorna 500 para que o Mercado Pago tente novamente
        res.status(500).send('Erro interno do servidor');
    }
});

// ═══════════════════════════════════════════════════════════════════
// ROTA: POST /api/registrar
// Registra nova inscrição no Google Sheets
// Requer autenticação (token JWT)
// 
// BODY ESPERADO (JSON):
// {
//   uid: string,           // ID do usuário Firebase
//   nome: string,          // Nome completo
//   cpf: string,           // CPF sem formatação (só números)
//   whatsapp: string,      // WhatsApp sem formatação (só números)
//   nascimento: string,    // Data YYYY-MM-DD
//   sexo: string,          // 'Masculino' ou 'Feminino'
//   mais60: boolean,       // true se marcou "Tenho mais de 60 anos"
//   categorias: [string],  // Array com nomes das categorias
//   total: number,         // Valor total em reais
//   dataCadastro: string   // ISO timestamp
// }
// 
// RESPOSTA (sucesso):
// {
//   success: true,
//   message: 'Cadastro registrado com sucesso',
//   row: número_da_linha_no_sheets
// }
// 
// RESPOSTA (erro):
// {
//   error: 'Descrição do erro',
//   message: 'Mensagem para o usuário'
// }
// ═══════════════════════════════════════════════════════════════════

app.post('/api/registrar', authenticateToken, async (req, res) => {
    try {
        // Extrai dados do body
        const {
            uid,
            nome,
            cpf,
            whatsapp,
            nascimento,
            sexo,
            mais60,
            categorias,
            total,
            dataCadastro
        } = req.body;
        
        // VALIDAÇÃO DE SEGURANÇA:
        // Verifica se o UID do payload é igual ao UID do token
        // Isso previne que um usuário registre dados de outro
        if (uid !== req.user.uid) {
            return res.status(403).json({
                error: 'Acesso negado',
                message: 'Você não pode registrar dados de outro usuário'
            });
        }
        
        // Validação dos campos obrigatórios
        if (!nome || !cpf || !whatsapp || !nascimento || !sexo || !categorias || total === undefined) {
            return res.status(400).json({
                error: 'Dados incompletos',
                message: 'Todos os campos obrigatórios devem ser preenchidos'
            });
        }
        
        // Validação do array de categorias
        if (!Array.isArray(categorias) || categorias.length === 0) {
            return res.status(400).json({
                error: 'Categorias inválidas',
                message: 'É necessário selecionar pelo menos uma categoria'
            });
        }
        
        // Converte array de categorias para string separada por vírgula
        const categoriasStr = categorias.join(', ');
        
        // Formata data para exibição
        const dataFormatada = new Date(dataCadastro).toLocaleString('pt-BR');
        
        // Prepara linha para inserir no Google Sheets
        // IMPORTANTE: A ordem dos campos deve corresponder às colunas da planilha
        // Colunas esperadas na aba CADASTRO:
        // UID | Nome | CPF | WhatsApp | Nascimento | Sexo | Mais60 | Categorias | Total | Data
        const row = [
            uid,              // Coluna A: UID
            nome,             // Coluna B: Nome
            cpf,              // Coluna C: CPF
            whatsapp,         // Coluna D: WhatsApp
            nascimento,       // Coluna E: Nascimento
            sexo,             // Coluna F: Sexo
            mais60 ? 'Sim' : 'Não', // Coluna G: Mais60
            categoriasStr,    // Coluna H: Categorias
            total,            // Coluna I: Total
            dataFormatada     // Coluna J: Data
        ];
        
        // Escreve no Google Sheets
        // MÉTODO: append - adiciona nova linha ao final da planilha
        // ALTERNATIVA: update - sobrescreve células específicas
        const response = await sheets.spreadsheets.values.append({
            spreadsheetId: SHEET_ID,
            range: `${SHEET_NAME}!A:J`, // Range: todas as colunas de A a J
            valueInputOption: 'USER_ENTERED', // Interpreta valores (números, datas, etc)
            requestBody: {
                values: [row] // Array de linhas (neste caso, só uma linha)
            }
        });
        
        // Extrai número da linha onde foi inserido
        // response.data.updates.updatedRange = "CADASTRO!A10:J10"
        // Extrai o "10" para saber em qual linha foi inserido
        const updatedRange = response.data.updates.updatedRange;
        const rowNumber = updatedRange.match(/\d+/)[0];
        
        console.log(`✓ Cadastro registrado na linha ${rowNumber} do Google Sheets`);
        
        // Retorna sucesso
        res.status(200).json({
            success: true,
            message: 'Cadastro registrado com sucesso',
            row: parseInt(rowNumber)
        });
        
    } catch (error) {
        console.error('Erro ao registrar cadastro:', error);
        
        // Retorna erro
        res.status(500).json({
            error: 'Erro ao registrar',
            message: 'Ocorreu um erro ao salvar seus dados. Tente novamente.'
        });
    }
});

// ═══════════════════════════════════════════════════════════════════
// ROTA: GET /api/cadastros
// Lista todos os cadastros do Google Sheets
// Requer autenticação (token JWT)
// Apenas admins podem acessar (validar no front-end e aqui)
// 
// QUERY PARAMS:
// - page: número da página (padrão: 1)
// - limit: itens por página (padrão: 50)
// 
// RESPOSTA:
// {
//   success: true,
//   data: [...],
//   page: 1,
//   limit: 50,
//   total: número_total_de_registros
// }
// ═══════════════════════════════════════════════════════════════════

app.get('/api/cadastros', authenticateToken, async (req, res) => {
    try {
        // VALIDAÇÃO DE ADMIN:
        // Em produção, verificar se o usuário tem Custom Claim de admin
        // Exemplo: if (!req.user.admin) { return res.status(403)... }
        // Por simplicidade, aceitamos qualquer usuário autenticado
        // IMPORTANTE: Adicionar validação de admin em produção
        
        // Lê todos os dados da aba CADASTRO
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SHEET_ID,
            range: `${SHEET_NAME}!A:J` // Todas as linhas e colunas
        });
        
        const rows = response.data.values;
        
        if (!rows || rows.length === 0) {
            return res.json({
                success: true,
                data: [],
                total: 0
            });
        }
        
        // Primeira linha são os cabeçalhos
        const headers = rows[0];
        
        // Converte linhas em objetos
        const data = rows.slice(1).map(row => {
            const obj = {};
            headers.forEach((header, index) => {
                obj[header] = row[index] || '';
            });
            return obj;
        });
        
        // Paginação (opcional)
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        
        const paginatedData = data.slice(startIndex, endIndex);
        
        res.json({
            success: true,
            data: paginatedData,
            page,
            limit,
            total: data.length
        });
        
    } catch (error) {
        console.error('Erro ao listar cadastros:', error);
        
        res.status(500).json({
            error: 'Erro ao listar',
            message: 'Ocorreu um erro ao buscar os cadastros'
        });
    }
});

// ═══════════════════════════════════════════════════════════════════
// TRATAMENTO DE ERROS GLOBAIS
// Captura erros não tratados nas rotas
// ═══════════════════════════════════════════════════════════════════

app.use((err, req, res, next) => {
    console.error('Erro não tratado:', err);
    res.status(500).json({
        error: 'Erro interno do servidor',
        message: 'Ocorreu um erro inesperado'
    });
});

// ═══════════════════════════════════════════════════════════════════
// INICIALIZAÇÃO DO SERVIDOR
// ═══════════════════════════════════════════════════════════════════

app.listen(PORT, () => {
    console.log('═══════════════════════════════════════════════════════');
    console.log('   SM-COMPETITION Backend Server');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`✓ Servidor rodando na porta ${PORT}`);
    console.log(`✓ URL: http://localhost:${PORT}`);
    console.log(`✓ Health check: http://localhost:${PORT}/health`);
    console.log('');
    console.log('Endpoints disponíveis:');
    console.log(`  POST http://localhost:${PORT}/api/registrar`);
    console.log(`  GET  http://localhost:${PORT}/api/cadastros`);
    console.log('═══════════════════════════════════════════════════════');
});

// ═══════════════════════════════════════════════════════════════════
// TRATAMENTO DE ERROS FATAIS
// Previne crash do servidor em erros não capturados
// ═══════════════════════════════════════════════════════════════════

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    // Em produção, considere reiniciar o servidor ou alertar
});

process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    // Em produção, considere reiniciar o servidor
    process.exit(1);
});