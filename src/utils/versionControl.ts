export interface VersionRelease {
  version: string;
  date: string;
  tag: string;
  isLatest?: boolean;
  changes: string[];
}

export const APP_VERSION = 'v3.7.127';
export const BUILD_DATE = '23/12/2026';

export const VERSION_HISTORY: VersionRelease[] = [
  {
    version: 'v3.7.127',
    date: '23/12/2026',
    tag: 'URLs Compartilháveis por Módulo',
    isLatest: true,
    changes: [
      'Roteamento por Módulo via History API (src/utils/routes.ts, src/App.tsx): Criadas URLs individuais e compartilháveis sem dependências extras para todos os módulos ativos (/gestao-contratual, /monitoramento, /indicadores, /lista-equipamentos, /relatorios, /afericoes, /registro-objeto, /controle-oficios, /bhdigital e /legislacao), mantendo / abrindo o módulo padrão (mapa).',
      'Acesso Direto e Histórico: A aba inicial é resolvida diretamente da URL antes da primeira renderização (sem passar pelo módulo padrão), com suporte a F5, abertura em nova aba, botões Voltar/Avançar (popstate) e redirecionamento seguro de rotas inválidas para /.',
      'Preservação Integral: Mantida proteção por senha nos módulos Gestão Contratual, Controle de Aferições e Controle de Ofícios, layout desktop/mobile intacto, filtros, fontes de dados e vercel.json (com /api/* preservado sem interceptação pelo SPA).'
    ]
  },
  {
    version: 'v3.7.126',
    date: '23/12/2026',
    tag: 'Chips Compactos de Municípios no Quadro de Táxis',
    changes: [
      'Compactação Visual em Legislação (src/components/LegislacaoView.tsx): Substituídos os cards grandes dos municípios por chips compactos em fluxo responsivo (flex-wrap), mantendo Belo Horizonte discretamente destacado com badge "Sistema Municipal", removendo a repetição "Município conveniado" em cada chip e reduzindo o espaçamento vertical da seção, sem alterar conteúdos, links ou listas de vias.'
    ]
  },
  {
    version: 'v3.7.125',
    date: '23/12/2026',
    tag: 'Táxis Autorizados nas Pistas e Faixas Exclusivas',
    changes: [
      'Novo Quadro na Área Legislação (src/components/LegislacaoView.tsx): Adicionado ao final da página o bloco institucional "Táxis autorizados nas pistas e faixas exclusivas" referente à Portaria Conjunta SUMOB/BHTRANS nº 004/2026, com link externo oficial para o DOM/PBH (ato/484129).',
      'Municípios e Corredores Autorizados: Exibidos Belo Horizonte (distinguido com badge "Sistema Municipal"), os 8 municípios conveniados (Betim, Contagem, Confins, Esmeraldas, Ibirité, Lagoa Santa, Ribeirão das Neves e Sabará) e as listas responsivas de pistas exclusivas do MOVE e faixas exclusivas de ônibus, sem alterar os cards existentes nem outros módulos.'
    ]
  },
  {
    version: 'v3.7.124',
    date: '23/12/2026',
    tag: 'Layout Simplificado e Centralizado no Registro de Objeto',
    changes: [
      'Remoção de Cards Superiores (src/components/RegistroObjetoView.tsx): Removidos os 4 cards de resumo (Monitorados, Ativos, Inativos / Excluídos e Pendentes / Outros), mantendo apenas o título "Registro de Objeto — Inmetro" e a tabela.',
      'Centralização da Tabela (src/components/RegistroObjetoView.tsx): Cabeçalhos e conteúdos das 4 colunas (PORTARIA, STATUS, CONCESSÃO e MARCA/MODELO) centralizados horizontalmente, preservando links oficiais do INMETRO, ícone externo, badge de status e responsividade mobile.',
      'Preservação Integral: API, Apps Script, CSV publicado, regras de atualização e demais módulos mantidos sem alterações.'
    ]
  },
  {
    version: 'v3.7.123',
    date: '23/12/2026',
    tag: 'MARCA/MODELO Manual no Registro de Objeto',
    changes: [
      'Preservação Manual da Coluna D (scripts/apps-script-registro-objeto.gs): A atualização automática deixou de consumir e sobrescrever marcaModelo da API. Nas linhas existentes, atualizarTabela_() atualiza exclusivamente B:C (STATUS, CONCESSÃO) e E:G (ÚLTIMA VERIFICAÇÃO, STATUS ANTERIOR, ALTERADO?), mantendo A (PORTARIA) e D (MARCA/MODELO) intactas. Os 6 valores manuais corretos constam como referência apenas para inicialização de aba vazia.',
      'Preservação Integral do Portal e da API: api/registro-objeto.ts, leitura CSV do Portal (src/services/registroObjetoService.ts) e demais módulos mantidos sem alterações.'
    ]
  },
  {
    version: 'v3.7.122',
    date: '23/12/2026',
    tag: 'Extração de Marca/Modelo no Histórico do INMETRO',
    changes: [
      'Parser de Marca/Modelo (api/registro-objeto.ts): Passou a varrer o HTML completo da página (incluindo tabelas inferiores, histórico e coluna Descrição), extraindo pares explícitos Marca/Modelo em variações de separadores (|, ;, espaço, quebra de linha e tags HTML), removendo duplicatas e ignorando ruídos (sensores, número de série, tipo de equipamento e portaria).',
      'Prioridade de Fallback sem Hardcode: (1) pares Marca/Modelo nas descrições/histórico; (2) campos estruturados do bloco superior; (3) Nome de Família; (4) vazio quando inexistente. Resposta padronizada com marcaModelo em array de strings ("Marca / Modelo"), compatível com o contrato do Apps Script atual.'
    ]
  },
  {
    version: 'v3.7.121',
    date: '23/12/2026',
    tag: 'Registro de Objeto com Dados Reais do INMETRO',
    changes: [
      'Fonte Real CSV Publicada (src/services/registroObjetoService.ts): Configurada REGISTRO_OBJETO_CSV_URL com a aba oculta REGISTRO_OBJETO (gid=611440111), mantendo cache: "no-store" e cache-buster (_cb), preservação de zeros à esquerda, deduplicação por Portaria e leitura exclusiva de PORTARIA, STATUS, CONCESSÃO e MARCA/MODELO (ignorando ÚLTIMA VERIFICAÇÃO, STATUS ANTERIOR e ALTERADO? na interface).',
      'KPIs e Tratamento de Erros (src/components/RegistroObjetoView.tsx, src/shared/registroObjetoConfig.ts): Adicionada exibição explícita de erro quando a leitura do CSV falha (sem mascarar falhas como primeira coleta nem manter dados antigos como atuais) e ajustado o cálculo de KPIs para não contabilizar linhas inválidas em Pendentes / Outros.',
      'Preservação Integral: Botão Registro de Objeto mantido visível no desktop (10 colunas) e mobile, endpoint api/registro-objeto.ts em gru1 e scripts/apps-script-registro-objeto.gs mantidos intactos.'
    ]
  },
  {
    version: 'v3.7.120',
    date: '23/12/2026',
    tag: 'Reativação do Botão Registro de Objeto',
    changes: [
      'Navegação Desktop e Mobile (src/components/Header.tsx, src/components/MobileBottomNav.tsx): Botão "Registro de Objeto" reexibido (showRegistroObjetoTab = true), retornando automaticamente a grade desktop para 10 colunas.'
    ]
  },
  {
    version: 'v3.7.119',
    date: '22/12/2026',
    tag: 'Ocultação Temporária do Botão Registro de Objeto',
    changes: [
      'Navegação Desktop e Mobile (src/components/Header.tsx, src/components/MobileBottomNav.tsx): Botão "Registro de Objeto" ocultado temporariamente via flag showRegistroObjetoTab = false (seguindo o padrão de showOutrosTab), com ajuste estático da grade desktop para 9 colunas.',
      'Preservação de Código e Diagnóstico: Módulo RegistroObjetoView, endpoint api/registro-objeto.ts e configuração vercel.json (gru1) mantidos intactos para reativação após o próximo commit e validação em produção.'
    ]
  },
  {
    version: 'v3.7.118',
    date: '22/12/2026',
    tag: 'Teste INMETRO via Vercel São Paulo',
    changes: [
      'Endpoint Mínimo de Diagnóstico (api/registro-objeto.ts): Criada função serverless GET /api/registro-objeto?numero=... sem dependências extras, com whitelist estrita dos 6 registros oficiais, host fixo registro.inmetro.gov.br (redirecionamentos travados em HTTPS no mesmo domínio), timeout de 18s, decodificação UTF-8/ISO-8859-1, extração leve de Status (restrita à seção Detalhes do Registro) e Concessão, além de resposta JSON sanitizada informando a região efetiva de execução (VERCEL_REGION).',
      'Região Dedicada no Vercel (vercel.json): Configurado functions["api/registro-objeto.ts"].regions = ["gru1"] (São Paulo, Brasil) sem alterar a região global do Portal nem outros módulos.',
      'Preservação de Arquitetura: Apps Script (scripts/apps-script-registro-objeto.gs), RegistroObjetoView e registroObjetoService mantidos inalterados até a validação real do endpoint publicado em gru1.'
    ]
  },
  {
    version: 'v3.7.117',
    date: '22/12/2026',
    tag: 'Consolidação do Registro de Objeto',
    changes: [
      'Remoção de Arquiteturas Descontinuadas: Excluída a pasta cloud-run/inmetro-reader/ (package.json, server.js, Dockerfile e README.md) e removida a dependência sem uso cheerio do package.json.',
      'Apps Script Consolidado (scripts/apps-script-registro-objeto.gs): Substituídas as propriedades antigas de Cloud Run por REGISTRO_OBJETO_API_URL (obrigatória) e REGISTRO_OBJETO_API_TOKEN (opcional). O script não tenta mais acessar registro.inmetro.gov.br diretamente e mantém configurarRegistroObjeto() como função única (cria/oculta REGISTRO_OBJETO, atualiza os 6 registros, registra o gid exclusivo e instala o gatilho semanal somente após sucesso).',
      'Preservação Integral do Portal: RegistroObjetoView e registroObjetoService mantidos lendo CSV publicado da aba REGISTRO_OBJETO em estado inicial neutro (Monitorados = 6, demais KPIs "—" e "Aguardando primeira coleta automática."), sem botão "Verificar agora" e sem alterar nenhum outro módulo.'
    ]
  },
  {
    version: 'v3.7.116',
    date: '22/12/2026',
    tag: 'Coletor INMETRO com Saída no Brasil',
    changes: [
      'Microsserviço Independente Cloud Run (cloud-run/inmetro-reader/): Criado serviço Node.js sem dependências externas para região southamerica-east1 (São Paulo) com Dockerfile não-root, GET /health, GET /registro?numero=... e /registro/:numero, whitelist estrita dos 6 registros oficiais, host fixo registro.inmetro.gov.br (sem proxy aberto), timeout de 18s, proteção Bearer via INMETRO_READER_TOKEN e parser de Status, Concessão e Marca/Modelo (sem Empresa e filtrando descrições de infração).',
      'Apps Script Simplificado (scripts/apps-script-registro-objeto.gs): Ajustado para consumir o JSON do endpoint brasileiro via Script Properties (INMETRO_READER_PREFIX e INMETRO_READER_TOKEN), mantendo configurarRegistroObjeto() como função única que cria/oculta a aba REGISTRO_OBJETO, valida 007549/2013 primeiro, atualiza os 6 registros, registra o gid exclusivo e instala o gatilho semanal somente após sucesso real.'
    ]
  },
  {
    version: 'v3.7.115',
    date: '22/12/2026',
    tag: 'Função Única configurarRegistroObjeto no Apps Script',
    changes: [
      'Simplificação em Função Única (scripts/apps-script-registro-objeto.gs): Consolidado o fluxo em configurarRegistroObjeto(), que cria automaticamente a aba oculta REGISTRO_OBJETO (com cabeçalhos A–G e as 6 Portarias neutras, registrando o novo gid e sem alterar abas existentes), testa 007549/2013 primeiro e só instala o gatilho semanal quando a coleta real funcionar.',
      'Auditoria de Leitores HTTP Confiáveis: Testados Jina Reader (r.jina.ai — HTTP 422 / timeout em modo direto e navegador) e Microlink (api.microlink.io — HTTP 424 / EUNREACHABLE). Sem uso de proxies gratuitos inseguros; mantido suporte opcional à propriedade de script INMETRO_READER_PREFIX para endpoint próprio com saída no Brasil.'
    ]
  },
  {
    version: 'v3.7.114',
    date: '22/12/2026',
    tag: 'Log da URL Base da Planilha no Apps Script',
    changes: [
      'Auxiliar obterInfoAbaRegistroObjeto (scripts/apps-script-registro-objeto.gs): Incluído o log da URL base da planilha (SpreadsheetApp.getActiveSpreadsheet().getUrl()) junto ao nome da aba REGISTRO_OBJETO, seu gid exclusivo e status de visibilidade (oculta), mantendo inalteradas as demais abas e o fluxo do Portal.'
    ]
  },
  {
    version: 'v3.7.113',
    date: '22/12/2026',
    tag: 'Aba Oculta REGISTRO_OBJETO na Planilha Existente',
    changes: [
      'Google Apps Script Vinculado à Planilha Existente (scripts/apps-script-registro-objeto.gs): Ajustado getOrInitSheet_ para usar insertSheet("REGISTRO_OBJETO") e hideSheet() em vez de renomear a primeira aba existente, protegendo integralmente as demais abas da planilha 1C3FrkRmuJHdnf9WAejP2U_cHC-tWEKJn-jPjYwdTfGc. Adicionada a função obterInfoAbaRegistroObjeto() e log automático do novo gid exclusivo da aba oculta (sem usar o gid 226357776).',
      'Proteção de Escopo do CSV (src/services/registroObjetoService.ts): Mantido REGISTRO_OBJETO_CSV_URL pronto para receber exclusivamente a URL CSV publicada com o novo gid da aba oculta REGISTRO_OBJETO, preservando o estado inicial neutro enquanto não publicada.'
    ]
  },
  {
    version: 'v3.7.112',
    date: '22/12/2026',
    tag: 'Coleta do Registro de Objeto via Google Apps Script',
    changes: [
      'Google Apps Script Pronto para Validação (scripts/apps-script-registro-objeto.gs): Criado script completo para Google Sheets com estrutura de 7 colunas (PORTARIA, STATUS, CONCESSÃO, MARCA/MODELO, ÚLTIMA VERIFICAÇÃO, STATUS ANTERIOR, ALTERADO?), teste inicial obrigatório isolado para 007549/2013 (testePrimeiroRegistro), coleta dos 6 registros sem EMPRESA, simulação de mudança de status (simularMudancaStatus) e criação de gatilho semanal toda segunda-feira ~08:00 (America/Sao_Paulo).',
      'Leitura via CSV Publicado do Google Sheets (src/services/registroObjetoService.ts, src/components/RegistroObjetoView.tsx, src/shared/registroObjetoConfig.ts): Portal deixou de buscar /data/registro-objeto.json e passou a ler a aba publicada como CSV com Papa.parse, cache: "no-store" e cache-buster (_cb). Enquanto a URL publicada não for preenchida ou a planilha estiver vazia, exibe Monitorados = 6, demais KPIs "—", tabela neutra e "Aguardando primeira coleta automática.".',
      'Remoção da Coleta via GitHub Actions: Descontinuados e removidos .github/workflows/registro-objeto.yml e scripts/updateRegistroObjeto.mjs para evitar rotinas concorrentes.'
    ]
  },
  {
    version: 'v3.7.111',
    date: '22/12/2026',
    tag: 'Estado Inicial do Registro de Objeto',
    changes: [
      'KPIs Neutros Antes da Primeira Coleta (src/components/RegistroObjetoView.tsx): Enquanto ainda não há dados coletados, os cards exibem Monitorados = 6 e Ativos, Inativos / Excluídos e Pendentes / Outros como "—" (evitando indicar 0/0/6 antes da primeira consulta real). Assim que os dados forem disponibilizados, os totais, status, concessões, marcas/modelos e última verificação são exibidos automaticamente.',
      'Mensagem Inicial Institucional e Sem Loading Infinito (src/components/RegistroObjetoView.tsx): Quando o arquivo ainda não existe, o carregamento é encerrado imediatamente após uma única requisição (cache: "no-store"), exibindo somente "Aguardando primeira coleta automática." e as 6 Portarias com "—" nas demais colunas, sem termos técnicos e sem loop de requisições.'
    ]
  },
  {
    version: 'v3.7.110',
    date: '22/12/2026',
    tag: 'Coleta Externa do Registro de Objeto via GitHub Actions',
    changes: [
      'Coletor Externo e Workflow Semanal (scripts/updateRegistroObjeto.mjs, .github/workflows/registro-objeto.yml): Criado script Node.js com fetch e cheerio restrito aos 6 registros oficiais do INMETRO para extrair diretamente Status, Concessão (seção Detalhes do Registro) e Marca/Modelo (Nome de Família e tabela de Histórico quando aplicável), gravando public/data/registro-objeto.json. Workflow configurado para segunda-feira às 11:00 UTC (08:00 BRT) e workflow_dispatch, com commit automático somente quando houver mudança real no JSON.',
      'Frontend Simplificado (src/components/RegistroObjetoView.tsx, src/shared/registroObjetoConfig.ts): Passou a ler exclusivamente /data/registro-objeto.json com cache: "no-store". Removida a coluna EMPRESA (tabela final com PORTARIA, STATUS, CONCESSÃO e MARCA/MODELO) e removido temporariamente o botão "Verificar agora". Quando o JSON ainda não existir, exibe apenas "Aguardando primeira verificação.". Preservados cards de resumo, cores de status, última verificação em America/Sao_Paulo e layout responsivo.',
      'Limpeza da Arquitetura Anterior (server.ts, vercel.json): Removidos src/server/registroObjetoService.ts, api/registro-objeto/diagnostic.ts, api/registro-objeto/cron.ts, as rotas /api/registro-objeto/* do Express, o agendador em memória e o cron da Vercel. Nenhuma variável de e-mail ou cron é exigida.'
    ]
  },
  {
    version: 'v3.7.109',
    date: '22/12/2026',
    tag: 'Desacoplamento do Ambiente de Consulta ao INMETRO',
    changes: [
      'Remoção da Obrigatoriedade de Variáveis Opcionais (.env.example): Removidas as declarações RESEND_API_KEY, RESEND_FROM_EMAIL, REGISTRO_OBJETO_EMAIL_TO e CRON_SECRET do .env.example para eliminar a solicitação obrigatória na inicialização. O suporte permanece 100% opcional no servidor apenas quando o envio de e-mail ou cron protegido for efetivamente acionado.',
      'Banner Único e Linhas Neutras no Registro de Objeto (src/components/RegistroObjetoView.tsx, src/shared/registroObjetoConfig.ts, src/server/registroObjetoService.ts): Eliminada a repetição de 6 badges "Erro de consulta". Quando o INMETRO não responde neste ambiente sem snapshot válido anterior, é exibido um único aviso acima da tabela ("Não foi possível consultar o INMETRO neste ambiente.") e linhas neutras com "—"; quando há snapshot válido anterior, exibe "Exibindo última verificação disponível." preservando os dados.',
      'Endpoint Temporário de Diagnóstico (api/registro-objeto/diagnostic.ts, server.ts): Criado GET /api/registro-objeto/diagnostic testando exclusivamente o registro 007549/2013 e retornando apenas { reachable, httpStatus, elapsedMs, errorCode }, sem stack trace nem dados sensíveis, além de tratamento seguro para filesystem somente leitura na Vercel.'
    ]
  },
  {
    version: 'v3.7.108',
    date: '22/12/2026',
    tag: 'Correção da Consulta ao Registro de Objeto do INMETRO',
    changes: [
      'Cliente HTTP Backend Robusto (src/server/registroObjetoService.ts): Substituído fetch nativo/Undici por https.request (family: 4, redirect restrito ao host registro.inmetro.gov.br, timeout controlado de 15s, detecção automática de charset UTF-8/ISO-8859-1 e cabeçalhos de navegador), com diagnóstico completo (code, errno, syscall, address, port, cause, tempo) registrado apenas no log do servidor.',
      'Interface Simplificada e Sem Erro Cru (src/components/RegistroObjetoView.tsx): Removido o subtítulo superior e os textos técnicos do rodapé; removida a exibição de "fetch failed" na tabela/cards (mantendo apenas o badge discreto "Erro de consulta" quando necessário) e adicionados segundos em "Última verificação".',
      'Desacoplamento de Variáveis Opcionais e Parser Refinado (src/server/registroObjetoService.ts): E-mail e cron permanecem 100% opcionais e não bloqueiam a aba nem a consulta manual dos 6 registros. Parser ampliado para variações de rótulos de Marca/Modelo, mantendo os últimos dados válidos em caso de falha temporária.'
    ]
  },
  {
    version: 'v3.7.107',
    date: '22/12/2026',
    tag: 'Módulo Registro de Objeto (Inmetro) — 6 Registros Monitorados',
    changes: [
      'Nova Aba Registro de Objeto (src/components/RegistroObjetoView.tsx, Header.tsx, MobileBottomNav.tsx, App.tsx): Posicionada imediatamente ao lado de Controle de Aferições no desktop e no mobile, com layout responsivo, cards de resumo, última verificação, links clicáveis para o portal oficial do Inmetro e badges de status (verde, âmbar e vermelho).',
      'Escopo Restrito a Exatamente 6 Registros (src/shared/registroObjetoConfig.ts): Allowlist estrita contendo somente 007549/2013, 009561/2014, 006306/2017, 003527/2014, 010129/2013 e 009846/2019 (sem qualquer inclusão, consulta, snapshot ou alerta para 006715/2020 e 005387/2020).',
      'Backend, Snapshot e Rotina Semanal (src/server/registroObjetoService.ts, server.ts, api/registro-objeto/cron.ts, vercel.json): Consultas realizadas exclusivamente no servidor com parser HTML, snapshot persistente em data/registro_objeto_snapshot.json, detecção de mudança de status, alertas e envio semanal por e-mail (toda segunda-feira às 08:00, horário de Brasília) via credenciais de ambiente (RESEND_API_KEY, REGISTRO_OBJETO_EMAIL_TO, CRON_SECRET).'
    ]
  },
  {
    version: 'v3.7.106',
    date: '22/12/2026',
    tag: 'Declutter de Equipamentos Restrito ao Zoom Aproximado',
    changes: [
      'Limiar Simples de Dois Estados (src/utils/mapDeclutter.ts): Adicionada a constante compartilhada DECLUTTER_MIN_ZOOM = 16, definida após simulação na base real de BH (650 equipamentos): em zoom < 16 os badges permanecem nas coordenadas naturais com sobreposição permitida, e em zoom ≥ 16 o declutter elimina todas as colisões residuais.',
      'Monitoramento Espacial Sem Clusters (src/components/MapView.tsx): Garantida ausência total de bolas pretas, círculos agregados ou contadores numéricos. Abaixo de zoom 16, o algoritmo de colisão não é executado, leader lines e bolinhas de âncora são removidas e todos os offsets retornam a (0, 0). A partir de zoom 16 (incluindo flyTo zoom 18 ao clicar na tabela), o declutter/spiderfy ativa com separação determinística, leader line (1.8px slate-600) e bolinha do ponto real (6.4px slate-900).',
      'Coerência na Exportação PDF (src/utils/mapExport.ts): Reutilizado o mesmo limiar DECLUTTER_MIN_ZOOM sem lógica de cluster e sem alterar fitBounds, mantendo comportamento natural em zoom aberto e declutter ativo em zoom aproximado.'
    ]
  },
  {
    version: 'v3.7.105',
    date: '22/12/2026',
    tag: 'Reforço Visual da Leader Line e do Ponto Real no Mapa',
    changes: [
      'Leader Line Mais Evidente (src/utils/mapDeclutter.ts): Espessura aumentada de 1px para 1.8px em slate-600 (#475569) com opacidade 0.84, extremidades arredondadas, sem seta e halo branco sutil (3.2px, opacidade 0.6) para manter leitura limpa sobre vias e rótulos do mapa.',
      'Bolinha do Local Real Destacada (src/utils/mapDeclutter.ts): Marcador de âncora ampliado para ~6.4px de diâmetro (r=3.2px) com preenchimento sólido slate-900 (#0f172a), contorno branco de 1.5px e halo externo sutil (r=5.5px, opacidade 0.16), exibido somente quando há deslocamento visual.',
      'Consistência e Preservação: Atualização refletida automaticamente tanto no Monitoramento Espacial (MapView.tsx) quanto na exportação PDF (mapExport.ts, escala 1.5x), preservando integralmente o algoritmo de declutter, coordenadas reais, cliques, popups e filtros.'
    ]
  },
  {
    version: 'v3.7.104',
    date: '22/12/2026',
    tag: 'Desaglomeração Visual de Equipamentos no Mapa',
    changes: [
      'Algoritmo Compartilhado de Declutter / Spiderfy Visual (src/utils/mapDeclutter.ts): Criado motor determinístico baseado em coordenadas projetadas em tela (latLngToLayerPoint) com hash espacial e estimativa real de largura/altura dos badges. Detecta colisões visuais (AABB com margem e limiar de 38px) e distribui equipamentos sem alterar lat/lng: 2 em lados opostos, 3 a ~120°, 4 a ~90° (45° rotacionado) e 5+ em anéis concêntricos, com retorno progressivo a offset (0, 0) quando há espaço físico.',
      'Monitoramento Espacial Individualizado (src/components/MapView.tsx): Cada equipamento com coordenadas válidas passa a exibir seu próprio badge colorido (sem clusters numéricos nem contadores), mantendo âncora geográfica original e linha de conexão SVG discreta (1px, slate, baixa opacidade) em shadowPane somente quando deslocado. Popups, cliques, chips de co-localizados e reutilização de markers (sem fechar popups em zoomend/moveend/resize) foram preservados integralmente.',
      'Coerência na Exportação PDF (src/utils/mapExport.ts): Reutilizado o mesmo helper computeDeclutterLayout (escala 1.5x compatível com badges de exportação 1920x1080) após definição de bounds/zoom, garantindo consistência visual entre mapa interativo e PDF gerado.'
    ]
  },
  {
    version: 'v3.7.103',
    date: '18/12/2026',
    tag: 'Ocultação Temporária da Aba Outros',
    changes: [
      'Navegação Desktop (src/components/Header.tsx): Ocultado temporariamente o botão da aba OUTROS por meio da flag showOutrosTab = false e ajustada a grade do menu de grid-cols-10 para grid-cols-9 para evitar espaço vazio.',
      'Navegação Mobile (src/components/MobileBottomNav.tsx): Ocultado temporariamente o botão da aba Outros por meio da flag showOutrosTab = false, redistribuindo automaticamente os demais módulos na barra inferior.',
      'Preservação Integral do Módulo: Mantidos intactos OutrosView.tsx, ETransitoChartCard.tsx, eTransitoService.ts, tipagem ActiveTab, renderização condicional em App.tsx e a ordem relativa de todas as demais abas para facilitar reativação futura.'
    ]
  },
  {
    version: 'v3.7.102',
    date: '10/12/2026',
    tag: 'Correção da Primeira Carga de Dados e Contagens Dinâmicas de Condição',
    changes: [
      'Gestão Contratual Sem Dados Antigos na Primeira Carga (src/components/GestaoContratualView.tsx & src/services/contractService.ts): Removida a inicialização síncrona com o snapshot estático INITIAL_CONTROLE_GERAL_DATA (que exibia valores anteriores como 71 / AGUARDANDO na 6ª OS do CT 2740/2024 e totalizadores antigos antes da resposta da planilha). Na primeira carga da sessão, os cards e tabelas exibem placeholders neutros ("—") e skeleton até o recebimento dos dados atuais.',
      'Preservação da Atualização em Segundo Plano e Modo Offline Explícito: Após a primeira carga concluída, novas atualizações mantêm os dados em tela com o indicador "Atualizando..." e substituem silenciosamente. Em caso de falha de rede com uso de fallback/cache local, é exibido aviso explícito de "Dados offline / última atualização conhecida" (aplicado também em dataService.ts com cache-busting e ETransitoChartCard.tsx).',
      'Contagens Dinâmicas no Filtro Compartilhado CONDIÇÃO (src/App.tsx & src/components/FilterBar.tsx): O seletor de Condição (rotulado SITUAÇÃO) agora calcula contagens facetadas em tempo real respeitando todos os demais filtros ativos (exceto a própria condição), exibindo "Todas (N)" e cada condição real descoberta na planilha com sua contagem atual, preservando inclusive opções com "(0)" no recorte.'
    ]
  },
  {
    version: 'v3.7.101',
    date: '09/12/2026',
    tag: 'Controle de Aferições Restrito a Equipamentos em Operação',
    changes: [
      'Filtro Estrutural Fixo no Controle de Aferições (src/components/AfericoesView.tsx): Adicionada a restrição permanente e interna para considerar exclusivamente equipamentos com Situação "Em operação", em conjunto com TIPO = CEV e CONTRATO = 2740/24, reutilizando a regra oficial de normalização adotada no restante do Portal ((r.Situação || "").toLowerCase().trim() com inclusão de "operação" ou "operacao").',
      'Isolamento de Equipamentos Fora de Operação: Registros em implantação, relocação ou outros status distintos de Em operação são descartados na formação da base inicial da aba, refletindo automaticamente nos contadores, paginação e listagem sem exibição de controles adicionais na interface.',
      'Preservação Integral: Mantidas intactas a lógica de cálculo e classificação de Prazo, badges de vencimento, destaque de linha vermelha para vencidos, busca geral, ordenação, paginação, colunas e modal de ficha do equipamento.'
    ]
  },
  {
    version: 'v3.7.100',
    date: '23/11/2026',
    tag: 'Ajuste Visual da Coluna Condição',
    changes: [
      'PDF do Monitoramento Espacial (src/utils/pdfExport.ts): Reduzido discretamente o tamanho da fonte da coluna CONDIÇÃO para 4.6pt (com largura de 16mm e padding horizontal de 0.8mm) e reforçada a centralização horizontal e vertical (halign: center, valign: middle) no cabeçalho e nas células, garantindo a exibição integral de termos como "SUBSTITUIÇÃO" em uma única linha sem quebras nem truncamento.',
      'Tabela Abaixo do Mapa (src/components/TableView.tsx): Removido o truncamento (truncate) da coluna CONDIÇÃO, ajustada a fonte para 9px (8.5px no selo de Relocação), largura para 7.5% (min-w-[78px]) com padding horizontal enxuto (px-0.5), centralização completa (text-center align-middle) e whitespace-nowrap no cabeçalho e nas células para exibir "SUBSTITUIÇÃO" por completo em linha única.',
      'Preservação Estrita: Mantidos inalterados o mapa, zoom, foco cartográfico, filtros, dados, exportações diversas, modal e demais colunas da tabela.'
    ]
  },
  {
    version: 'v3.7.99',
    date: '26/10/2026',
    tag: 'Foco Cartográfico pela Lista do Monitoramento Espacial',
    changes: [
      'Foco Cartográfico Automático pela Tabela Abaixo do Mapa (MapView.tsx & TableView.tsx & App.tsx): Ao clicar em qualquer linha da tabela Lista de Equipamentos integrada no Monitoramento Espacial, caso o registro possua coordenadas geográficas válidas, o mapa realiza um deslocamento e aproximação suave (flyTo) em zoom 18 com animação fluida (0.8s) diretamente para a localização do equipamento selecionado.',
      'Abertura Concomitante da Ficha e Preservação de Posição: A abertura do modal de ficha completa do equipamento (EquipmentDetailModal) ocorre normalmente em conjunto com a animação cartográfica. Ao fechar a ficha, o mapa preserva com fidelidade a posição e o nível de zoom focado, sem reset indevido para a visão geral.',
      'Validação Robusta de Coordenadas e Tratamento Silencioso: Registros sem coordenadas ou com dados inválidos abrem a ficha cadastral sem tentar deslocar o mapa e sem lançar erros no console.',
      'Isolamento Estrito de Instâncias: O comportamento de foco no mapa é exclusivo da instância de TableView do Monitoramento Espacial; a aba independente Lista de Equipamentos permanece 100% inalterada, sem acoplamento à instância do Leaflet.',
      'Preservação de Ações Internas da Tabela: Mantidos com stopPropagation intactos o popover de Plano de Operação (DIF/DTLP), o botão de visualização de ficha e o exportador de PDF individual.'
    ]
  },
  {
    version: 'v3.7.98',
    date: '25/10/2026',
    tag: 'Ocultação Temporária do Card SISTEMAS do Menu',
    changes: [
      'Ocultação do Card SISTEMAS (Header.tsx & MobileBottomNav.tsx): O atalho externo para o portal SISTEMAS foi temporariamente ocultado tanto na barra de módulos desktop quanto na barra de navegação inferior mobile (PWA), conforme diretriz operacional.',
      'Rebalanceamento da Grade de Navegação Desktop (Header.tsx): A grade do menu principal foi recalculada de grid-cols-11 para grid-cols-10, mantendo o espaçamento uniforme, proporção simétrica e alinhamento visual exato dos 10 módulos ativos.',
      'Preservação Integral de Fluxos e Módulos: Preservados intactos a ordem relativa dos demais módulos (Gestão Contratual, Monitoramento Espacial, Indicadores, Lista de Equipamentos, Relatórios, Controle de Aferições, Controle de Ofícios, BHDIGITAL, Legislação e OUTROS), bem como o sistema de autenticação, filtros compartilhados e exportações.'
    ]
  },
  {
    version: 'v3.7.97',
    date: '23/10/2026',
    tag: 'Integração da Gestão Contratual ao Sistema de Autenticação Compartilhada',
    changes: [
      'Autenticação Unificada dos Módulos Sensíveis (App.tsx & server.ts): A aba Gestão Contratual foi integrada ao mesmo sistema de autenticação segura compartilhado por Controle de Aferições e Controle de Ofícios. A autorização é única por sessão (sessionStorage "geapi_interrupcoes_auth"): desbloquear qualquer uma das três abas libera imediatamente todas as três sem necessidade de reinserção de credencial.',
      'Reutilização Parametrizada da Tela de Acesso Restrito (InterrupcoesAuth.tsx): A tela de bloqueio adota a identidade visual nativa da Gestão Contratual com tema vermelho-escuro (red-800 / red-900), mantendo título "Gestão Contratual", validação contra o endpoint existente (/api/interrupcoes/auth), feedback imediato de senha incorreta e botão de retorno direto ao Monitoramento Espacial.',
      'Indicadores de Cadeado Dinâmicos (Header.tsx & MobileBottomNav.tsx): Adicionado o selo de status no canto inferior direito do botão da aba Gestão Contratual no desktop e na navegação mobile, exibindo cadeado fechado cinza (Lock) quando bloqueado e cadeado aberto verde esmeralda (Unlock) quando liberado na sessão, preservando estritamente a ordem oficial do menu.',
      'Segurança e Isolamento Estrito: Validação de credencial mantida 100% no servidor Express (server.ts), sem segredos no bundle do cliente, sem persistência em localStorage e com integridade total dos dados, filtros e cálculos das quatro tabelas da Gestão Contratual.'
    ]
  },
  {
    version: 'v3.7.96',
    date: '15/10/2026',
    tag: 'Auditoria Global e Remoção de E-mail nos Geradores de PDF',
    changes: [
      'Auditoria Global de Geradores de PDF (src/utils/pdfExport.ts): Removido o e-mail pessoal/institucional do desenvolvedor (caiohenriques@pbh.gov.br) do rodapé padrão (addCustomFooter), unificando a identificação autoral exclusivamente para "Desenvolvido por Caio Henriques de O. L. Cordeiro".',
      'Preservação da URL e Metadados do Portal: Mantido intacto o link institucional do portal (https://geapife.vercel.app/), numeração de páginas, cabeçalhos, títulos oficiais e layout de todos os relatórios PDF.',
      'Validação Exhaustiva do Código-fonte: Confirmada a ausência total da ocorrência caiohenriques@pbh.gov.br em todos os arquivos de script, estilos e componentes do projeto.'
    ]
  },
  {
    version: 'v3.7.95',
    date: '06/10/2026',
    tag: 'Consulta de Endereço no Histórico de Ofícios',
    changes: [
      'Consulta Rápida de Endereço no Relatório Histórico de Parada e Retorno (InterrupcoesView.tsx): Reutilizado o componente unificado EquipmentCodeWithAddress na coluna CÓDIGO da tabela de histórico, exibindo via popover compacto (createPortal) o endereço completo do equipamento acionado por hover no desktop, toque no mobile/tablet ou navegação por teclado.',
      'Resolução 100% em Memória via Lookup Compartilhado: O endereço é obtido diretamente dos registros já carregados na sessão (InterrupcaoRecord.enderecoCompleto com fallback em memória para a Lista Geral) através da mesma estrutura addressByCodeMap, sem requisições adicionais de rede.',
      'Preservação Estrita de Exportações, Filtros e Cálculos: Mantidas 100% inalteradas todas as exportações de CSV e PDF (sem alteração de colunas ou inclusão indevida de campos), bem como ordenações, busca, paginação, filtros e cálculo de Dias de Interrupção.'
    ]
  },
  {
    version: 'v3.7.94',
    date: '06/10/2026',
    tag: 'Ajustes Cirúrgicos no Acumulado de Interrupções por Mês (Subtítulo e Endereço no Código)',
    changes: [
      'Remoção do Subtítulo da Tabela "Acumulado de Interrupções de Equipamentos por Mês": Removido o texto descritivo auxiliar abaixo do título principal da matriz mensal em Controle de Ofícios (InterrupcoesView.tsx), mantendo exclusivamente o título oficial e o indicador de CT selecionado.',
      'Endereço Completo ao Passar o Mouse no Código (Matriz Mensal): Implementado popover compacto e discreto via Portal na coluna CÓDIGO da tabela "Acumulado de Interrupções de Equipamentos por Mês", acionado por hover (desktop), toque (mobile/tablet) ou foco de teclado, exibindo literalmente o Endereço Completo já carregado em memória sem novas requisições.',
      'Preservação Integral das Regras de Cálculo: Mantidas inalteradas a consolidação da matriz mensal por equipamento, destaques de reincidência (>= 3), totais gerais por coluna, ordenação, busca, paginação e filtro de CT.'
    ]
  },
  {
    version: 'v3.7.93',
    date: '06/10/2026',
    tag: 'Consulta Rápida do Plano de Operação na Lista de Equipamentos',
    changes: [
      'Consulta Rápida do Plano de Operação na Coluna TIPO (TableView.tsx): Implementado popover compacto e discreto acionado por hover (desktop), toque (mobile/tablet) ou foco de teclado na coluna TIPO das tabelas "Lista Completa de Equipamentos" (Monitoramento Espacial e Lista de Equipamentos) exclusivamente para registros que contenham DIF ou DTLP (isolados ou em composições como DAS+DIF, DAS+DCP+DIF, CEV+DIF, DAS+DTLP) e possuam Plano de Operação preenchido.',
      'Fidelidade Integral ao Conteúdo da Planilha (LISTA GERAL): Exibição literal e inalterada do campo "Plano de Operação" já carregado via dataService no EquipmentRecord, preservando quebras de linha (whitespace-pre-wrap), horários, abreviações e pontuação sem nenhuma requisição adicional por hover.',
      'Preservação Visual e Comportamental: Registros sem DIF/DTLP ou com Plano de Operação vazio permanecem inalterados sem popover ou textos inventados; posicionamento inteligente via Portal com ajuste automático na viewport e preservação do clique em "Ver Ficha".'
    ]
  },
  {
    version: 'v3.7.92',
    date: '05/10/2026',
    tag: 'Reordenação de Navegação e Centralização da Gestão Contratual',
    changes: [
      'Reordenação do Módulo "Controle de Aferições": Reposicionado o módulo "Controle de Aferições" para a 6ª posição da barra de navegação no desktop (Header.tsx) e mobile (MobileBottomNav.tsx), posicionando-o entre "Relatórios" (5ª posição) e "Controle de Ofícios" (7ª posição), preservando integralmente o ícone Gauge, estado de bloqueio/cadeado, autorização por senha na sessão, sessionStorage e o componente AfericoesView.',
      'Centralização Rigorosa de Todas as Tabelas da Gestão Contratual: Auditadas e calibradas as 4 tabelas oficiais do módulo Gestão Contratual (1. Quantidade de Faixas por Ordem de Serviço, 2. Quantidade de Relocações, 3. Custo por Faixa e por Contrato, 4. Custo por Relocação e por Contrato) com alinhamento centralizado obrigatório em todos os <th>, <td>, badges de contrato, datas de OS/reajuste, valores em moeda, percentuais e wrappers internos (flex/inline-flex com mx-auto e justify-center).'
    ]
  },
  {
    version: 'v3.7.91',
    date: '05/10/2026',
    tag: 'Limpeza do Subtítulo das Tabelas e Remoção do Filtro de Coordenadas',
    changes: [
      'Remoção Completa do Subtítulo da Tabela "Lista Completa de Equipamentos": Removida a linha de subtítulo/descrição informativa com contadores de itens do componente compartilhado TableView.tsx, mantendo exclusivamente o título oficial "Lista Completa de Equipamentos" no Monitoramento Espacial e na Lista de Equipamentos.',
      'Remoção Visual do Checkbox "Apenas com Coordenadas": Eliminado 100% o campo de seleção manual de coordenadas do painel de filtros compartilhados FilterBar.tsx em todas as abas do portal.',
      'Ajuste da Lógica de Filtragem e Distribuição de Colunas: No Monitoramento Espacial, o Mapa Leaflet preserva a filtragem técnica de coordenadas para plotagem dos marcadores, enquanto a Tabela Integrada, Indicadores e Lista de Equipamentos exibem a totalidade dos registros atendendo aos demais filtros ativos; Terceira linha de filtros rebalanceada para proporção simétrica de 4 colunas desktop (4 colunas Status / 4 colunas Início de Operação / 4 colunas Aceite).'
    ]
  },
  {
    version: 'v3.7.90',
    date: '05/10/2026',
    tag: 'Padronização Visual dos Campos de Data dos Filtros',
    changes: [
      'Padronização Visual Determinística dos Grupos de Data: Ajustadas as dimensões externas dos grupos "Início de Operação" e "Aceite" no painel de filtros compartilhados para utilizarem col-span simétrico e idêntico no desktop (lg:col-span-3).',
      'Uniformização dos Quatro Inputs de Período: Todos os quatro campos de data foram calibrados com altura explícita de 34px (h-[34px]), largura fluida com min-w-0 (w-full min-w-0), mesmo padding (px-2), bordas arredondadas (rounded-lg), tipografia (text-[11px] font-medium) e gap interno harmônico (gap-1.5).',
      'Preservação Integral de Funcionalidades e Regras: Mantidas 100% intactas todas as máscaras de digitação (DD/MM/AAAA), validações civis, parsing sem deslocamento por timezone, estado compartilhado e comportamento responsivo.'
    ]
  },
  {
    version: 'v3.7.89',
    date: '05/10/2026',
    tag: 'Tabela Integrada ao Monitoramento e Filtros Compartilhados por Status',
    changes: [
      'Tabela "Lista de Equipamentos" Incorporada ao Monitoramento Espacial: Adicionada a tabela oficial completa e interativa do módulo Lista de Equipamentos diretamente abaixo do mapa no Monitoramento Espacial, com sincronização em tempo real dos filtros compartilhados, paginação/ordenação local, mesmo modal de ficha técnica e sem fetch duplicado de dados.',
      'Reformulação dos Filtros de Status por Checkboxes: Substituído o antigo dropdown de Status do Equipamento por três checkboxes independentes (Em Operação, Em Implantação e Relocação) operando em lógica OR interna (combinação de status) e lógica AND acumulativa com os demais filtros do painel.',
      'Organização Visual em 3 Linhas Conceituais: Reestruturado o painel de filtros em 3 linhas de alta legibilidade no desktop (Linha 1: Pesquisa Rápida, Contrato, Regional, Bairro; Linha 2: Tipo de Equipamento, Número da OS, Seleção de Equipamentos, Situação; Linha 3: Checkboxes de Status, Início de Operação, Aceite e Apenas com Coordenadas).',
      'Máscara Automática e Validação Civil de Datas: Adicionada máscara automática de digitação (DD/MM/AAAA) nos campos de período com limite de 10 caracteres, aceitação exclusiva de numéricos e validação civil imune a distorções de timezone.'
    ]
  },
  {
    version: 'v3.7.88',
    date: '05/10/2026',
    tag: 'Redistribuição Proporcional e Exibição do Eixo X no Controle de Ofícios',
    changes: [
      'Redistribuição Proporcional dos 3 Cards Analíticos: Ajustado o grid responsivo do Controle de Ofícios no desktop de proporções iguais para a distribuição privilegiada 3 / 4 / 5 colunas (~25%, ~33% e ~42%), reduzindo a largura do card de contratos, ajustando levemente o card de pizza e expandindo o card de tipos.',
      'Correção do Eixo X do Gráfico por Tipo de Equipamento: Configurado o XAxis com exibição forçada de todos os ticks (interval={0}), altura e margens otimizadas, garantindo que todas as 5 categorias (CEV, DAS, DAS+DCP, DAS+DIF e DAS+DCP+DIF) apareçam integralmente sem omissão.',
      'Harmonização do Título e Preservação de Regras: Título do gráfico ajustado para o singular ("Quantidade de Interrupções por Tipo de Equipamento") com preservação de 100% dos dados, tabelas históricas, matrizes e regras de negócio.'
    ]
  },
  {
    version: 'v3.7.87',
    date: '05/10/2026',
    tag: 'Remoção da Tabela na Aba Indicadores e Nova Ordem dos Módulos',
    changes: [
      'Remoção da Tabela "Lista de Equipamentos" na Aba Indicadores: Eliminado o card/tabela incorporado ao final da aba Indicadores com limpeza de estados, handlers de busca, paginação e ordenação locais, preservando 100% dos indicadores analíticos, gráficos, filtros dinâmicos e o módulo independente Lista de Equipamentos.',
      'Nova Sequência Canônica dos Módulos de Navegação: Reordenados os módulos do menu principal (desktop e mobile) na sequência oficial: 1. Gestão Contratual, 2. Monitoramento Espacial, 3. Indicadores, 4. Controle de Aferições, 5. Lista de Equipamentos, 6. Relatórios, 7. Controle de Ofícios, 8. BHDIGITAL, 9. Legislação, 10. SISTEMAS, 11. OUTROS.',
      'Preservação de Regras e Exportações: Mantidos intactos todos os recursos institucionais de emissão de PDF de Indicadores, gestão de sessões autorizadas, filtros globais e atalhos rápidos.'
    ]
  },
  {
    version: 'v3.7.86',
    date: '05/10/2026',
    tag: 'Filtro de Retornados e Refinamentos no Histórico de Ofícios',
    changes: [
      'Novo Filtro de Status "Retornados": Adicionado checkbox complementar ao lado de "Em aberto", permitindo filtrar exclusivamente eventos com data de retorno concluída, eventos em aberto, ambos (combinação completa) ou todos os registros (ambos desmarcados), com integração total aos filtros de CT, Mês, Motivo e Busca Geral.',
      'Harmonização do Nome da Coluna: Rótulo da 9ª coluna atualizado para "Dias de Interrupção" na tabela interativa, no arquivo CSV ("DIAS DE INTERRUPÇÃO") e no PDF institucional, preservando o cálculo exato em dias corridos, ordenação numérica e formatação segura.',
      'Limpeza Visual do Cabeçalho do Histórico: Removido o subtítulo com contador de eventos abaixo do título principal da tabela, proporcionando uma interface mais limpa e foco direto na barra de ações e filtros.'
    ]
  },
  {
    version: 'v3.7.85',
    date: '05/10/2026',
    tag: 'Número de Dias de Interrupção no Histórico de Ofícios',
    changes: [
      'Coluna Calculada "Nº de Dias de Interrupção": Adicionada a 9ª coluna ao Relatório Histórico de Parada e Retorno de Equipamentos, calculando a diferença exata em dias corridos (Data Retorno - Data Parada) via Date.UTC civil, com formatação singular/plural ("0 dias", "1 dia", "5 dias") e exibição segura de traço ("-") para eventos em aberto ou datas inválidas.',
      'Ordenação Numérica e Busca Integrada: A nova coluna suporta ordenação crescente e decrescente por valor numérico real (alocando registros em aberto e nulos sempre ao final) e participa da busca global em todas as colunas.',
      'Integração Completa em CSV e PDF: A coluna foi incluída no arquivo CSV (com valores numéricos puros para manipulação em planilhas) e no PDF institucional gerado via jsPDF / autoTable com cabeçalhos e larguras perfeitamente balanceadas em modo paisagem.'
    ]
  },
  {
    version: 'v3.7.84',
    date: '30/09/2026',
    tag: 'Reorganização Analítica do Controle de Ofícios',
    changes: [
      'Reorganização em Linha Única Analítica: A primeira seção analítica do Controle de Ofícios foi reestruturada em 3 cards harmonizados lado a lado no desktop (Acumulado de Interrupções por Contrato, % Acumulado por Contrato e Quantidade de Interrupções por Tipo), otimizando o aproveitamento vertical da tela.',
      'Remoção da Tabela de Inoperantes Temporários: Eliminado o card/tabela de "Equipamentos Inoperantes Temporariamente" e removido código morto exclusivo, mantendo 100% íntegro o cálculo e a exibição do indicador "Inoperantes Hoje" no painel superior.',
      'Posicionamento Imediato do Relatório Histórico: O "Relatório Histórico de Parada e Retorno de Equipamentos" passa a figurar em largura total imediatamente abaixo da linha analítica, seguido pela matriz mensal acumulada, preservando todos os filtros compartilhados, exportações CSV/PDF e ordenações.'
    ]
  },
  {
    version: 'v3.7.83',
    date: '29/09/2026',
    tag: 'Correção da Exportação Direta do PDF do Histórico de Ofícios',
    changes: [
      'Exportação Direta de PDF Sem Diálogo de Impressão: Ajustado o fluxo de exportação do "Relatório Histórico de Parada e Retorno de Equipamentos" para realizar exclusivamente a geração e o download direto do arquivo PDF institucional via jsPDF (doc.save), suprimindo qualquer abertura automática de janelas, previews ou diálogos de impressão.',
      'Renomeação e Harmonização Visual: O botão passa a se chamar formalmente "Exportar PDF" com o ícone FileDown da biblioteca lucide-react e acessibilidade aprimorada, mantendo o padrão executivo e visual do portal.',
      'Preservação Integral do Documento Institucional: Mantidos 100% intactos o layout oficial timbrado (logo PBH/BHTRANS, identificação GEAPI, título, metadados, filtros ativos, 8 colunas da tabela, destaque em âmbar para eventos em aberto e paginação dinâmica "Página X de Y").'
    ]
  },
  {
    version: 'v3.7.82',
    date: '29/09/2026',
    tag: 'Impressão Institucional em PDF e Reordenação de Filtros no Histórico',
    changes: [
      'Impressão no Padrão Institucional dos PDFs do Portal GEAPI: O botão "Imprimir" do Relatório Histórico de Parada e Retorno passa a utilizar a engine oficial de PDF do portal (jsPDF / autoTable) com cabeçalho timbrado completo, logotipo oficial PBH/BHTRANS, identificação institucional GEAPI, divisor visual, data/hora de emissão e metadados de totalização.',
      'Bloco Elegante de Filtros Aplicados e Tabela Formatada: Exibição estruturada dos filtros efetivamente ativos (CT, Mês, Motivo, Em aberto, Busca) e tabela em modo paisagem com colunas alinhadas, cabeçalhos em cinza/slate claro com texto escuro, zebrado suave, destaque em tom âmbar e itálico para registros "Em aberto", e rodapé oficial em todas as páginas com numeração dinâmica ("Página X de Y").',
      'Inversão da Ordem dos Filtros: Reordenados os dropdowns de seleção na barra de controles do Histórico, posicionando "Todos os meses" antes de "Todos os motivos", harmonizando o fluxo de recorte temporal antecedendo a categorização do evento.',
      'Preservação Total de Regras: Mantidos 100% íntegros todos os filtros compartilhados, paginações, buscas em todas as colunas, ordenações cronológicas e exportação CSV.'
    ]
  },
  {
    version: 'v3.7.81',
    date: '29/09/2026',
    tag: 'Reorganização de Tabelas e Impressão Integrada no Histórico de Ofícios',
    changes: [
      'Inversão Estrutural de Tabelas: A tabela "Relatório Histórico de Parada e Retorno de Equipamentos" passa a figurar como Seção 02 (imediatamente abaixo do painel de inoperantes e gráficos), enquanto a matriz "Acumulado de Interrupções de Equipamentos por Mês" foi reposicionada como Seção 03, otimizando o fluxo de consulta operacional.',
      'Botão Imprimir Institucional: Adicionado o botão "Imprimir" no cabeçalho do Relatório Histórico ao lado de "Exportar CSV", estilizado no padrão claro do portal (fundo branco, borda azul suave, texto azul-700 e ícone Printer da biblioteca lucide-react).',
      'Impressão Formatada em Modo Paisagem com Filtros Ativos: O recurso de impressão gera visualização estruturada com todos os registros resultantes dos filtros ativos (CT, Motivo, Mês/Ano, Em aberto e Busca Geral), metadados institucionais com data/hora de emissão e sem limitação de paginação em tela.',
      'Preservação Integral de Regras e Funcionalidades: Mantidos 100% intactos todos os cálculos de interrupções, exportações CSV, paginações independentes, ordenações por coluna, busca em todas as colunas e autenticação restrita de acesso.'
    ]
  },
  {
    version: 'v3.7.80',
    date: '28/09/2026',
    tag: 'Filtros de Mês e Registros em Aberto no Histórico de Ofícios',
    changes: [
      'Filtro Dinâmico de Mês/Ano: Adicionado dropdown de período ("Todos os meses", "Setembro/2026", "Agosto/2026"...) gerado dinamicamente a partir das Datas de Parada dos registros históricos e ordenado cronologicamente do mais recente ao mais antigo.',
      'Checkbox "Em aberto": Adicionado controle discreto para filtrar eventos de equipamentos ainda sem retorno, reutilizando estritamente a regra real do módulo (isInoperante / ausência de data de retorno).',
      'Busca Geral em Todas as 9 Colunas com Suporte a Datas: O campo de busca do Histórico agora inclui explicitamente CT, Código, Tipo, Motivo, Ofício de Parada, Data de Parada, Ofício de Retorno, Data de Retorno e Endereço Completo, permitindo pesquisas literais por datas no formato DD/MM/AAAA.',
      'Conjunção em Lógica AND e Botão Limpar Filtros: Todos os 5 filtros (CT + Motivo + Mês/Ano + Em aberto + Busca) operam cumulativamente em lógica AND, com botão discreto "Limpar filtros", reset automático de paginação para página 1 e exportação CSV abrangente de todos os registros resultantes.'
    ]
  },
  {
    version: 'v3.7.79',
    date: '28/09/2026',
    tag: 'Sistema de Filtros Compartilhados no Controle de Ofícios',
    changes: [
      'Filtro de Contrato (CT) Compartilhado: Implementado dropdown dinâmico de CT ("Todos os CTs", "2740/24", "2741/24", "2742/24"...) no cabeçalho do Relatório Histórico, integrando e sincronizando todas as tabelas do Controle de Ofícios (Equipamentos Inoperantes, Matriz Mensal e Histórico de Paradas e Retornos).',
      'Harmonização do Cabeçalho de Filtros: Reorganizada a área de controles do Relatório Histórico na ordem conceitual [Exportar CSV] [Todos os CTs] [Todos os motivos] [Buscar em todas as colunas...], com layout responsivo e tags visuais indicativas de contrato ativo nas tabelas.',
      'Preservação Total de Regras: Mantidas intactas as regras de negócio, ordenações, paginações, exportações CSV, gráficos analíticos (Pizza e Barras) e autenticação de segurança compartilhada com Controle de Aferições.'
    ]
  },
  {
    version: 'v3.7.78',
    date: '28/09/2026',
    tag: 'Padronização do Badge de Prazo em Duas Linhas Estruturadas',
    changes: [
      'Padronização do Badge de Prazo em 2 Linhas: O badge da coluna "PRAZO" no Controle de Aferições passa a ser renderizado de forma estruturada e determinística em duas linhas perfeitamente centralizadas ("Vence em" / "X dias", "Vence" / "hoje", "Vencido há" / "X dias" e "-" neutro para datas vazias).',
      'Harmonia Visual e Compactação: Dimensões otimizadas (max-w-[85px] na pílula e min-w-[76px] max-w-[95px] na coluna) com leading compacto e padding suave, eliminando qualquer quebra de linha irregular e preservando o respiro da tabela.',
      'Preservação Total de Regras: Mantidos o padrão cromático estabelecido (vermelho para vencidos e vence hoje, âmbar até 20 dias, verde acima de 20 dias), a ordenação cronológica por prazo, a busca universal, o modal de detalhes do radar e a segurança compartilhada com Controle de Ofícios.'
    ]
  },
  {
    version: 'v3.7.77',
    date: '28/09/2026',
    tag: 'Cadeado Azul na Tela de Autenticação do Controle de Aferições',
    changes: [
      'Cadeado Azul na Autenticação de Aferições: O ícone superior principal da tela de autenticação restrita de "Controle de Aferições" foi atualizado para um cadeado (Lock) em tom azul (text-blue-600) sobre container suave (bg-blue-50 border border-blue-200), harmonizando com o padrão de autenticação do portal.',
      'Preservação do Ícone Gauge no Menu: O ícone da aba "Controle de Aferições" na barra de navegação superior desktop (Header) e na barra inferior mobile (MobileBottomNav) permanece estritamente como Gauge, mantendo a identidade visual da navegação.',
      'Preservação Total de Regras e Segurança: Mantidos a mesma senha de acesso, endpoint seguro /api/interrupcoes/auth, compartilhamento de autorização com Controle de Ofícios, selo de Acesso Restrito e integridade de todos os módulos.'
    ]
  },
  {
    version: 'v3.7.76',
    date: '28/09/2026',
    tag: 'Padronização Visual dos Cadeados e Harmonização das Telas de Autenticação',
    changes: [
      'Padronização Visual dos Cadeados das Abas Protegidas: Ajustados os ícones de cadeado de "Controle de Aferições" e "Controle de Ofícios" tanto no Header desktop quanto no MobileBottomNav, ficando rigorosamente no mesmo tom de cinza (text-slate-400) quando bloqueados e no mesmo tom de verde (text-emerald-600) quando liberados.',
      'Harmonização Visual em Azul para Autenticação de Aferições: A tela de acesso restrito de "Controle de Aferições" agora adota a identidade visual azul do módulo (ícone Gauge em container azul, badge de Acesso Restrito azul, botão principal em blue-600 e focus ring em blue-500).',
      'Remoção Completa dos Textos Explicativos: Eliminados os parágrafos descritivos das telas de autenticação de ambos os módulos protegidos ("Controle de Aferições" e "Controle de Ofícios"), proporcionando uma experiência de login limpa, direta e minimalista.',
      'Preservação Integral de Segurança e Sessão: Mantidos a mesma senha segura, endpoint /api/interrupcoes/auth, compartilhamento de autorização em sessionStorage, botão de retorno e todos os fluxos das demais abas do portal.'
    ]
  },
  {
    version: 'v3.7.75',
    date: '28/09/2026',
    tag: 'Status Crítico para Vencimento no Dia e Quebra de Linha na Coluna Prazo',
    changes: [
      'Status Crítico em Vermelho para "Vence hoje": Registros com vencimento na data atual (diffDays === 0) passam a receber coloração vermelha nos badges de "Vencimento da Aferição" (bg-red-50 text-red-700) e "Prazo" (bg-red-100 text-red-700).',
      'Preservação do Fundo da Linha para Vencidos: O fundo vermelho suave (bg-red-50/60) e a tipografia em negrito da linha inteira permanecem exclusivos para equipamentos efetivamente vencidos (diffDays < 0), sem poluir as linhas de vencimento no dia.',
      'Badge de Prazo com Quebra em 2 Linhas: Ajustado o badge da coluna Prazo com classes text-center, leading-tight, whitespace-normal, break-words e largura máxima controlada (max-w-[88px]), permitindo quebra suave em até 2 linhas e liberando respiro na tabela.',
      'Compactação da Coluna Prazo: Largura da coluna Prazo otimizada para min-w-[80px] max-w-[100px] com padding horizontal suave, mantendo perfeita centralização e legibilidade.',
      'Preservação Integral do Módulo: Mantidos a ordenação cronológica por prazo, busca universal, modal Eye de ficha técnica completa e autenticação compartilhada com Controle de Ofícios.'
    ]
  },
  {
    version: 'v3.7.74',
    date: '28/09/2026',
    tag: 'Compactação da Tabela de Aferições e Renomeação da Coluna de Prazo',
    changes: [
      'Renomeação Visual da Coluna Prazo: Rótulo da 8ª coluna simplificado no cabeçalho de "Status Prazo" para "Prazo", tornando a interface mais concisa e elegante.',
      'Compactação Horizontal da Tabela: Reduzidos os paddings horizontais (px-2 a px-3 em th/td) e refinadas as larguras mínimas/máximas das colunas, eliminando respiros excessivos e prevenindo estouros visuais.',
      'Hierarquia Racional de Larguras: Estabelecida a prioridade visual com Endereço Completo (mais larga: min-w-[200px] max-w-[340px]), Bairro (média: 105px), Vencimento da Aferição (125px), Prazo (110px), Aferição (85px), Nº de Série (85px), Velocidade (75px), Código (75px) e Ações (estreita: w-12 min-w-[50px]).',
      'Badges Compactos e Elegantes: Pílula de Prazo ajustada para dimensões equilibradas (px-2 py-0.5 rounded-full text-[11px]), otimizando a densidade de informação sem comprometer a legibilidade.',
      'Preservação Total de Funcionalidades: Mantidos a ordenação interativa de Prazo por diferença real de dias, a busca universal, a centralização de todas as colunas, o destaque das linhas vencidas em vermelho claro/negrito e o botão de ficha completa (Eye).'
    ]
  },
  {
    version: 'v3.7.73',
    date: '28/09/2026',
    tag: 'Inclusão da Coluna Status Prazo e Ajustes de Cabeçalho nas Aferições',
    changes: [
      'Nova Coluna STATUS PRAZO: Adicionada entre "Vencimento da Aferição" e "Ações" (8ª posição), exibindo pílulas arredondadas (rounded-full) com contagem precisa de dias.',
      'Cálculo Preciso e Unificado de Prazo: Reutilizada a mesma diferença em dias da aferição — "Vencido há 1 dia / X dias" (bg-red-100/text-red-700), "Vence hoje" e "Vence em 1 dia / X dias" até 20 dias (bg-amber-100/text-amber-700), "Vence em X dias" acima de 20 dias (bg-emerald-100/text-emerald-700) e "-" neutro para datas vazias.',
      'Coluna STATUS PRAZO Ordenável: Suporte completo à ordenação cronológica/numérica por prazo de vencimento (vencidos antigos primeiro em ASC, maior prazo restante primeiro em DESC, com vazios no final).',
      'Renomeação Visual de Cabeçalhos: Atualizados os títulos de colunas para "Aferição" (anteriormente "Data Aferição") e "Vencimento da Aferição" (anteriormente "Vencimento Aferição").',
      'Preservação e Centralização Geral: Mantidas todas as colunas centralizadas, ordenação inicial por vencimento ASC, fundo suave vermelho nas linhas vencidas, botão de visualização da ficha completa e autorização compartilhada com Controle de Ofícios.'
    ]
  },
  {
    version: 'v3.7.72',
    date: '28/09/2026',
    tag: 'Refinamento Visual e Inclusão do Número de Série nas Aferições',
    changes: [
      'Fundo Vermelho Muito Suave nas Linhas Vencidas: Adicionada coloração de fundo suave (bg-red-50/60 com hover:bg-red-100/60) exclusivamente para equipamentos com aferição vencida (< hoje), harmonizando com o texto em negrito e o badge vermelho.',
      'Destaque no Título Controle de Aferições: Ampliação de aproximadamente 2px no título do cabeçalho da tabela (text-lg sm:text-xl font-bold text-slate-900), mantendo o alinhamento e o layout compacto do card.',
      'Nova Coluna Nº de Série: Inserida na 2ª posição da tabela (imediatamente à direita de Código), mapeando os dados reais da fonte ("Nº DE SÉRIE"), com centralização e fallback para "-" quando vazio.',
      'Busca e Ordenação Completa do Nº de Série: O número de série foi integrado à caixa de busca geral em tempo real e dotado de ordenação alfanumérica natural (ASC/DESC), mantendo valores vazios ao final.',
      'Preservação Total de Funcionalidades: Ordenação inicial padrão por Vencimento ASC preservada, botão de visualização da ficha completa (Eye -> EquipmentDetailModal) intacto e autorização compartilhada com Controle de Ofícios 100% mantida.'
    ]
  },
  {
    version: 'v3.7.71',
    date: '28/09/2026',
    tag: 'Refinamento do Controle de Aferições e Integração com Ficha de Equipamentos',
    changes: [
      'Reposicionamento da Aba no Menu: Módulo "Controle de Aferições" movido no menu desktop e no menu inferior mobile para a 5ª posição, ficando à direita de "Relatórios" e à esquerda de "Lista de Equipamentos".',
      'Ordenação Inicial Padrão por Vencimento ASC: Tabela abre ordenada cronologicamente de forma crescente pela "Data de Vencimento da Aferição" (vencidos mais antigos primeiro, datas próximas e futuras em seguida, e registros sem data posicionados ao final).',
      'Cabeçalho Unificado e Minimalista: Removidos o card superior (contador e subtítulo) e o card de legenda; o título "Controle de Aferições" e o campo de busca geral foram integrados diretamente no topo do card da tabela.',
      'Nova Coluna AÇÕES com Ficha do Equipamento: Adicionado botão com ícone de olho (Eye) que reutiliza o modal oficial existente (EquipmentDetailModal), exibindo a ficha completa e dados geográficos do radar selecionado.',
      'Centralização Completa da Tabela: Todos os cabeçalhos e todas as células de dados centralizados (Código, Endereço Completo, Bairro, Velocidade, Data Aferição, Vencimento e Ações).',
      'Destaque em Negrito para Aferições Vencidas: Linha inteira formatada em negrito quando a data de vencimento for anterior ao dia atual (< hoje), preservando a badge vermelha suave na coluna de vencimento.',
      'Preservação e Estabilidade Geral: Mantidos a autorização compartilhada única com Controle de Ofícios (sessionStorage geapi_interrupcoes_auth), os filtros fixos CEV + CT 2740/24 e os demais 10 módulos.'
    ]
  },
  {
    version: 'v3.7.70',
    date: '28/09/2026',
    tag: 'Controle de Aferições e Autorização Compartilhada',
    changes: [
      'Novo Módulo Controle de Aferições: Criada nova aba e componente independente AfericoesView posicionado estrategicamente entre "Controle de Ofícios" e "BHDIGITAL" no menu desktop (grid-cols-11) e no menu inferior mobile com ícone Gauge.',
      'Autorização Compartilhada Única: Integração de controle de acesso compartilhado com "Controle de Ofícios" utilizando a mesma sessão segura (geapi_interrupcoes_auth) e endpoint existente. A liberação de um módulo autoriza instantaneamente o outro sem necessidade de redigitar a senha.',
      'Listagem Fixo-Dedicada dos CEV do CT 2740/24: Visualização independente dos 347 registros de radares do tipo CEV do contrato 2740/24, reutilizando o dataset da Lista Geral da planilha (gid 226357776) sem redundância de fetch ou interferência de filtros globais.',
      'Controle Cromático de Vencimento de Aferição: Destaque visual por status temporal (Vermelho para aferições vencidas, Âmbar/Amarelo para vencimento em até 20 dias e Verde para mais de 20 dias, com traço neutro para registros sem data).',
      'Busca e Ordenação Completa: Caixa de busca única em tempo real sobre todas as 6 colunas (Código, Endereço, Bairro, Velocidade, Data Aferição e Vencimento), ordenação alfanumérica natural, cronológica e numérica em todos os cabeçalhos e paginação integrada.',
      'Preservação Total do Sistema: Manutenção integral e sem regressões de todos os módulos analíticos anteriores, layouts responsivos e ausência de exportações no novo módulo conforme especificação.'
    ]
  },
  {
    version: 'v3.7.69',
    date: '16/09/2026',
    tag: 'Integração do Portal de Sistemas à Navegação GEAPI',
    changes: [
      'Nova Aba de Navegação SISTEMAS: Inserida no menu de navegação do Header desktop e na barra inferior mobile (MobileBottomNav) posicionada estrategicamente entre "Legislação" e "OUTROS".',
      'Navegação e Redirecionamento Direto: Configurado o clique na aba para navegar na mesma página do navegador para https://geapife-sistemas.vercel.app/ sem abrir nova guia e sem criar views ou rotas internas.',
      'Identidade Visual Coesa: Ícone PanelsTopLeft da biblioteca lucide-react em tom índigo suave, acompanhado de padronização rigorosa de altura, bordas, espaçamento e tipografia no grid desktop (grid-cols-10).',
      'Preservação Total do Sistema: Acessibilidade configurada (title e aria-label) com manutenção integral das demais 9 abas do portal e seus recursos analíticos.'
    ]
  },
  {
    version: 'v3.7.68',
    date: '16/09/2026',
    tag: 'Harmonização da Lista de Equipamentos e Refinamento de Campos de Busca',
    changes: [
      'Harmonização Visual da Lista de Equipamentos (Indicadores): Remoção do cabeçalho dark antigo e substituição por padrão claro e institucional (bg-white, border border-slate-200, ícone azul em container bg-blue-50 e título text-slate-900).',
      'Refino do Botão Exportar PDF: Botão de exportação atualizado para padrão azul institucional integrado (bg-blue-600, hover:bg-blue-700, text-white e cantos rounded-lg).',
      'Correção do Campo de Busca no Relatório Histórico (Controle de Ofícios/Interrupções): Expansão da largura para lg:w-72 (288px) com min-w-[260px] e shrink-0 no desktop, garantindo visualização integral do placeholder "Buscar código ou logradouro...".',
      'Preservação Total de Funcionalidades: Filtros de motivos, buscas, paginação, exportações em PDF e CSV e dados analíticos 100% mantidos e responsivos.'
    ]
  },
  {
    version: 'v3.7.67',
    date: '16/09/2026',
    tag: 'Linha de Tendência no BHDIGITAL e Refino Visual do Botão Exportar',
    changes: [
      'Linha de Tendência Analítica no Gráfico Anual: Integração de linha de tendência linear (Mínimos Quadrados) com traço tracejado suave em azul institucional (#3b82f6), pontos discretos e leitura clara no tooltip.',
      'Preservação Total de Recursos: Barras anuais, rótulos de valores, seleção interativa por ano, eixos X e Y e comportamento responsivo 100% mantidos.',
      'Refino Visual do Botão Exportar: Botão de exportação da tabela de logradouros atualizado para estilo verde clarinho (bg-emerald-50, border-emerald-200, text-emerald-700, hover:bg-emerald-100), elegante e institucional.',
      'Harmonia de Layout: Perfeito alinhamento entre busca e exportação, ícone coordenado em verde esmeralda e integridade absoluta de todas as métricas.'
    ]
  },
  {
    version: 'v3.7.66',
    date: '16/09/2026',
    tag: 'Refinamento de Proporções do BHDIGITAL e Compactação do Layout Global',
    changes: [
      'Otimização de Proporção no BHDIGITAL: Segunda linha reestruturada em grid de 12 colunas no desktop, alocando ~42% (lg:col-span-5) para "Nº de Solicitações por Ano" e ~58% (lg:col-span-7) para "Nº de Pedidos por Regional".',
      'Maior Conforto Visual para as Regionais: Gráfico de pedidos por regional com área horizontal expandida, proporcionando leitura fluida das 9 regionais sem sensação de aperto nos rótulos do eixo X.',
      'Ajuste Refinado das Barras: Largura máxima das barras calibrada para 48px com espaçamento harmônico, preservando eixos, tooltips, filtros interativos e ordenação oficial.',
      'Compactação Global de Espaçamento Vertical: Redução centralizada do espaçamento entre o conteúdo final das abas e a legenda/rodapé no container principal (pb-3 sm:pb-4 e mt-3 sm:mt-4).',
      'Harmonia em Todas as Telas e Abas: Espaço discreto e elegante em todos os módulos sem conteúdo colado, mantendo o GEAPINHO e a barra mobile perfeitamente calibrados.'
    ]
  },
  {
    version: 'v3.7.65',
    date: '16/09/2026',
    tag: 'Reorganização Analítica do BHDIGITAL e Harmonização da Legislação',
    changes: [
      'Nova Organização dos Indicadores BHDIGITAL: Estruturação dos elementos analíticos em duas linhas de alta legibilidade e proporção no desktop.',
      'Primeira Linha em 3 Colunas: Situação, Solicitações por Equipamento e Pedidos Qualificados para Implantação dispostos lado a lado.',
      'Segunda Linha em 2 Colunas: Gráficos de Nº de Solicitações por Ano e Nº de Pedidos por Regional em distribuição equilibrada 50% / 50%.',
      'Card Independente de Atualização: Botão de recarga agora em card quadrado independente (w-12 h-12) à direita de "Tempo médio de resposta", eliminando espaçadores artificiais.',
      'Modernização do Cabeçalho Legislação Vigente: Remoção do bloco marrom escuro e adoção de card claro e minimalista com badge âmbar sutil e tipografia institucional.'
    ]
  },
  {
    version: 'v3.7.64',
    date: '16/09/2026',
    tag: 'Refinamento Visual do Painel BHDIGITAL: Otimização de Espaço e Reposicionamento da Atualização',
    changes: [
      'Remoção do Painel Superior: Eliminado o banner redundante "Painel Gerencial BHDIGITAL", permitindo que os gráficos e indicadores subam naturalmente sem vácuos na tela.',
      'Botão de Atualização Integrado: Ação de recarga dos dados movida para o card "Tempo médio de resposta", posicionada à direita com design discreto e elegante em formato de ícone exclusivo (RefreshCw).',
      'Feedback de Carregamento e Acessibilidade: Ícone animado (animate-spin) durante a sincronização, proteção contra múltiplos cliques e tags title/aria-label dedicadas.',
      'Preservação Funcional: Mantida integralmente a sincronização em tempo real com o Google Sheets, filtros interativos, cálculos estatísticos e exportação.'
    ]
  },
  {
    version: 'v3.7.63',
    date: '16/09/2026',
    tag: 'Atualização de Nomenclatura: Renomeação da Aba para Controle de Ofícios',
    changes: [
      'Renomeação da Aba: Atualizado o nome do módulo de "Interrupções de Equipamentos" para "Controle de Ofícios" no cabeçalho desktop e na barra de navegação móvel.',
      'Ajustes Visuais no Módulo: Adequados os títulos no cabeçalho do painel interno e na tela de autorização restrita por senha.',
      'Preservação Funcional Integral: Mantidas todas as funcionalidades de monitoramento de inoperâncias temporárias, tabelas históricas de ofícios, matriz mensal e métricas contratuais.'
    ]
  },
  {
    version: 'v3.7.62',
    date: '15/09/2026',
    tag: 'Remoção da Autenticação Inicial do Portal: Acesso Direto com Proteção Preservada em Interrupções',
    changes: [
      'Acesso Direto ao Portal: Removida definitivamente a tela de autenticação inicial (LockScreen) e validação por palavra-passe geral, permitindo entrada imediata na aplicação.',
      'Limpeza Estrutural: Excluído o componente LockScreen.tsx e descontinuada a chave de sessão geapi_portal_auth, eliminando código morto e simplificando a inicialização do sistema.',
      'Preservação Integral de Interrupções: Mantida intacta a proteção de acesso exclusiva da aba Interrupções de Equipamentos (InterrupcoesAuth.tsx, geapi_interrupcoes_auth e validação segura no backend).'
    ]
  },
  {
    version: 'v3.7.61',
    date: '12/09/2026',
    tag: 'Usabilidade na Autenticação: Alternância de Visualização da Senha de Autorização',
    changes: [
      'Visualizar / Ocultar Senha: Adicionado botão interativo com ícones dinâmicos Eye e EyeOff alinhado à direita no campo de Senha de Autorização do módulo de Interrupções.',
      'Acessibilidade e Usabilidade: Rótulos aria-label dinâmicos ("Mostrar senha" / "Ocultar senha"), botão com type="button" evitando submit acidental e padding lateral adequado.',
      'Preservação de Estado: O valor digitado permanece intacto ao alternar entre visível e oculto, mantendo padrão mascarado inicial e suporte a tecla Enter.'
    ]
  },
  {
    version: 'v3.7.60',
    date: '12/09/2026',
    tag: 'Consolidação Geral: Header Estável, Autenticação Refinada, Layout 58/42 e Correção do Geapinho',
    changes: [
      'Estabilidade do Header: Removidos listeners JS e oscilação visual de scroll; cabeçalho institucional em fluxo normal e barra de módulos com fixação nativa (sticky top-0).',
      'Refinamento da Autenticação de Interrupções: Removido redirecionamento automático forçado em caso de senha incorreta ou falhas de rede, permitindo nova tentativa ou navegação manual pelo usuário.',
      'Novo Layout Proporcional 58/42 (7/5 colunas): Ajustada a aba de Interrupções para 58% na tabela principal e 42% no painel analítico direito, com alinhamento vertical contínuo (items-stretch / flex-1) eliminando vácuos inferiores.',
      'Card de Resumo Compacto: Reduzido o volume do card superior de Interrupções com dimensões enxutas integradas à interface.',
      'Paginação Otimizada: Tabela de inoperantes configurada para 22 registros por página; tabelas de matriz mensal e histórico geral ajustadas para 10 registros por página.',
      'Correção de Hitbox e Hover do Geapinho: Isolamento de ponteiro com pointer-events-none no wrapper e tooltip absoluto, eliminando área invisível e acionamentos acidentais.'
    ]
  },
  {
    version: 'v3.7.59',
    date: '11/09/2026',
    tag: 'Evolução Controlada: Cabeçalho Retrátil, Proteção de Acesso e Layout de Interrupções',
    changes: [
      'Cabeçalho Principal Retrátil: Implementado recolhimento suave da barra institucional ao rolar a página para baixo, mantendo fixa no topo a barra de módulos.',
      'Proteção Exclusiva da Aba Interrupções: Adicionada autenticação via senha (backend /api/interrupcoes/auth e sessionStorage) com redirecionamento para o Mapa em caso de falha.',
      'Reorganização da Tela de Interrupções: Ajustada a tabela de inoperantes para 10 linhas por página e criada a coluna de Painel Analítico à direita (Tabela de Acumulado, Gráfico de Pizza e Gráfico de Barras por Tipo).',
      'Indicador Visual de Cadeado: Adicionado ícone dinâmico de cadeado (trancado/destrancado) na aba Interrupções do cabeçalho desktop e menu mobile.'
    ]
  },
  {
    version: 'v3.7.58',
    date: '11/09/2026',
    tag: 'Destaque Sutil no Botão de Legenda do Rodapé',
    changes: [
      'Estilizado o botão de expandir/recolher a legenda no rodapé como um micro-badge pílula com borda suave e fundo sutil.',
      'Aumentado levemente o peso visual e adicionado efeito hover com destaque em azul corporativo ao interagir com o botão.'
    ]
  },
  {
    version: 'v3.7.57',
    date: '10/09/2026',
    tag: 'Harmonização do Painel Executivo de Indicadores',
    changes: [
      'Removido o banner escuro (slate-900) da seção "Painel Executivo de Indicadores" na aba de Indicadores, substituindo-o por um layout claro institucional (white) integrado.',
      'Ajustadas as fontes, ícones e subtextos para cinza escuro e azul corporativo de alto contraste.',
      'Otimizados os botões e caixas de seleção de exportação do painel para o esquema cromático claro e limpo do portal.'
    ]
  },
  {
    version: 'v3.7.56',
    date: '10/09/2026',
    tag: 'Aba Lista Completa de Equipamentos Reestilizada',
    changes: [
      'Removido o cabeçalho escuro (slate-900) da aba "Lista Completa de Equipamentos" (TableView), substituindo-o por um fundo claro institucional (slate-50).',
      'Harmonizado o título e o ícone de tabela para azul corporativo, trazendo coesão cromática absoluta em relação às demais abas claras do portal.',
      'Ajustada a barra de paginação e os controles de tabela para um fundo branco minimalista, deixando a interface leve e elegante.'
    ]
  },
  {
    version: 'v3.7.55',
    date: '10/09/2026',
    tag: 'Otimização do Comportamento Inicial da Legenda',
    changes: [
      'Simplificado o título da seção de "Legenda dos Contratos e Detectores" para apenas "Legenda", mantendo o rodapé mais limpo.',
      'Ajustado o comportamento padrão inicial da legenda para começar recolhida (fechada), otimizando o espaço útil de tela nas primeiras visitas.'
    ]
  },
  {
    version: 'v3.7.54',
    date: '10/09/2026',
    tag: 'Caixa de Legenda do Rodapé 100% Recolhível',
    changes: [
      'Adicionado suporte a recolhimento dinâmico (collapsible) no card de legenda dos contratos e detectores no rodapé.',
      'Implementado estado React local persistido automaticamente no localStorage para lembrar a preferência de exibição/recolhimento do usuário.',
      'Adicionado indicador visual com ícone de seta interativo (Chevron) com rotação suave e animações de transição fluida.'
    ]
  },
  {
    version: 'v3.7.53',
    date: '10/09/2026',
    tag: 'Harmonização Cromática e Reestilização Clara do Rodapé',
    changes: [
      'Totalmente reformulado o design do rodapé do portal (FooterLegend) para adotar a identidade visual clara, limpa e oficial adotada nas demais seções da GEAPI.',
      'Substituídos os fundos escuros do rodapé e da caixa de legenda por tons elegantes de cinza claro (slate-50) e branco (white) com bordas suaves e sombras refinadas.',
      'Reestilizado o modal de histórico de controle de versões com um tema inteiramente claro, trazendo timeline minimalista azul-celeste e botões institucionais polidos.'
    ]
  },
  {
    version: 'v3.7.52',
    date: '10/09/2026',
    tag: 'Aumento da Logo Oficial PBH / BHTRANS no Ambiente Web',
    changes: [
      'Aumentada a escala do logotipo oficial institucional BHTRANS / Prefeitura de Belo Horizonte na tela inicial de bloqueio (LockScreen) em mais de 65% (de h-10/sm:h-12 para h-16/sm:h-20/md:h-[82px]), garantindo máxima nitidez e imponência institucional.',
      'Ampliadas as dimensões da logo no cabeçalho principal do portal (Header) para telas maiores (de md:h-14 para md:h-16/lg:h-[68px]), otimizando a presença da marca em resoluções web e desktop.'
    ]
  },
  {
    version: 'v3.7.51',
    date: '10/09/2026',
    tag: 'Remoção da Tag Redundante "Mesmo Ponto" nos Popups do Mapa',
    changes: [
      'Removida a etiqueta/card "Mesmo Ponto" do cabeçalho da seção de equipamentos co-localizados no popup do mapa.',
      'A informação de contagem e ícone ("N equipamentos neste ponto:") agora é exibida de forma direta e limpa sem elementos redundantes.'
    ]
  },
  {
    version: 'v3.7.50',
    date: '10/09/2026',
    tag: 'Seleção em Toda a Linha nos Filtros e Otimização da Largura do Modal',
    changes: [
      'Ajustada a interação dos filtros múltiplos (tipo, contratos, regionais, bairros, etc.): o clique em qualquer parte da linha (nome da opção, área em branco ou caixa) agora seleciona e desseleciona a checkbox instantaneamente.',
      'Corrigido o comportamento em que o clique no texto/espaço em branco do rótulo gerava um duplo acionamento no navegador, garantindo resposta imediata e intuitiva.',
      'Otimizada a largura horizontal máxima do modal de detalhes de max-w-3xl para max-w-2xl, tornando a janela mais compacta, equilibrada e elegante sem quebrar linhas nos cabeçalhos e seções.'
    ]
  },
  {
    version: 'v3.7.49',
    date: '10/09/2026',
    tag: 'Remoção de Link no Título do Modal e Limpeza do Aviso de Origem de Dados',
    changes: [
      'Removido o hyperlink do código do equipamento no título do modal de detalhes, mantendo-o como texto estático em destaque sem interferir nos links técnicos internos das seções de dados.',
      'Eliminado o bloco de aviso técnico redundante ("Exibindo dados do equipamento obtidos da planilha de origem. ID: ...") do corpo do modal, proporcionando uma visualização mais direta, limpa e profissional das fichas.'
    ]
  },
  {
    version: 'v3.7.48',
    date: '10/09/2026',
    tag: 'Ordenação Crescente, Destaque da Situação e Reposicionamento nos Popups do Mapa',
    changes: [
      'Implementada ordenação crescente (alfanumérica natural) dos equipamentos co-localizados nos chips dos popups do mapa e no modal de detalhes.',
      'Reposicionado o quadro de equipamentos co-localizados para ficar posicionado abaixo do botão "Ver Ficha Completa", priorizando as informações do equipamento principal.',
      'Substituído o ícone de lupa emoji no botão "Ver Ficha Completa" por uma lupa vetorial SVG em branco nítido, perfeitamente harmônica com o fundo azul institucional.',
      'Adicionado destaque visual colorido para a Situação em todos os popups do mapa (Em operação em verde, Relocação em roxo, Implantação em laranja/âmbar e Desligado em vermelho), idêntico ao padrão adotado no modal e tabelas.',
      'Harmonizada a paleta de cores do quadro de co-localizados e chips com o padrão claro e elegante do portal GEAPI.'
    ]
  },
  {
    version: 'v3.7.47',
    date: '10/09/2026',
    tag: 'Harmonização Visual e Estrutural do Modal de Equipamentos com o Portal',
    changes: [
      'Alinhado integralmente o esquema de cores e a estrutura do modal de detalhes (EquipmentDetailModal) à identidade visual institucional clara do portal GEAPI.',
      'Substituído o ícone dissonante pelo ícone oficial da GEAPI (/icon.svg) em moldura institucional com bordas sutis.',
      'Refatorado o cabeçalho do modal para fundo claro (bg-white), tipografia contrastante em ardósia escura (slate-900), badge de tipo em azul suave e botões de ação consistentes.',
      'Padronizados a barra de navegação de equipamentos co-localizados, as divisórias de seções e o rodapé com botão de fechar consistente com o sistema de design.'
    ]
  },
  {
    version: 'v3.7.46',
    date: '10/09/2026',
    tag: 'Navegação entre Equipamentos Co-localizados na Mesma Coordenada',
    changes: [
      'Implementada detecção automática de equipamentos sobrepostos que compartilham a exata mesma coordenada geográfica na base de dados.',
      'Desenvolvida barra amigável de navegação no topo do modal de detalhes (EquipmentDetailModal) com ícone de camadas (Layers), contagem de equipamentos, paginação rápida e chips seletivos de CÓDIGO (TIPO).',
      'Permitida a alternância instantânea e fluida entre todos os equipamentos do mesmo ponto geográfico sem necessidade de fechar a tela, voltar ao mapa ou filtrar a tabela.',
      'Aprimorado o popup dos marcadores no mapa (MapView) para sinalizar pontos com múltiplos equipamentos e fornecer atalhos diretos para cada ficha, mantendo os pinos do mapa limpos sem contadores.'
    ]
  },
  {
    version: 'v3.7.45',
    date: '09/09/2026',
    tag: 'Sincronização PWA, Ativos de Mídia e Otimização de Cache Offline',
    changes: [
      'Configurado e verificado o manifesto de instalação PWA (manifest.json) com suporte multi-plataforma e resoluções completas (any e maskable).',
      'Sincronizados e limpos todos os 42 novos ativos de imagem e ícones na pasta "/public", removendo arquivos de rascunho redundantes.',
      'Aprimorado o Service Worker (sw.js) com cache otimizado das novas imagens, favicon e ativos estáticos da Identidade Digital.',
      'Sustentada a Identidade Digital GEAPI no cabeçalho do portal, garantindo excelente experiência visual e renderização impecável.'
    ]
  },
  {
    version: 'v3.7.44',
    date: '09/09/2026',
    tag: 'Modo Local Permanente e Unificação das Regras do GEAPINHO',
    changes: [
      'Garantida a disponibilidade permanente do GEAPINHO na interface do usuário, impedindo a ocultação do botão flutuante ou modal em caso de cota esgotada (HTTP 429).',
      'Configurado o assistente para alternar instantaneamente para o motor analítico local em caso de erros de rede, cota de API do Gemini esgotada ou indisponibilidades gerais.',
      'Evoluído o serviço de IA para identificar com precisão a origem de cada resposta através do campo "source: gemini | local".',
      'Adicionado um indicador de status visual discreto ("● Gemini" ou "● Modo local") no cabeçalho do painel do modal do GEAPINHO.',
      'Garantida a conformidade de segurança e corrigidas referências da palavra-passe de acesso local para "GEAPIFE" na documentação do projeto.'
    ]
  },
  {
    version: 'v3.7.43',
    date: '03/09/2026',
    tag: 'Associação Automática de Consultas de Conversão Proibida ao Tipo DCP no GEAPINHO',
    changes: [
      'Configurado o GEAPINHO para associar imediatamente qualquer pergunta sobre "equipamentos de conversão", "radares de conversão proibida", "manobra proibida" ou "movimento proibido" à tecnologia DCP (Detector de Conversão Proibida).',
      'Estruturada resposta explicativa e precisa detalhando o total de faixas/equipamentos DCP em operação e em implantação/projetados nos contratos vigentes.',
      'Sincronizadas as regras de associação e filtragem tanto no modelo em nuvem (Gemini) quanto no motor de fallback analítico local.',
      'Disponibilizados botões interativos de ação rápida para visualizar os radares DCP no Mapa e na Tabela com 1 clique.'
    ]
  },
  {
    version: 'v3.7.42',
    date: '03/09/2026',
    tag: 'Associação Automática de Consultas de Caminhão e Veículos Pesados ao Tipo DTLP no GEAPINHO',
    changes: [
      'Configurado o GEAPINHO para associar de forma imediata e inteligente qualquer pergunta sobre "equipamentos de caminhão", "radares de caminhão", "veículos pesados" ou "tráfego pesado" à tecnologia DTLP (Detector de Tráfego de Locais Proibidos).',
      'Estruturada resposta explicativa e direta informando o papel da fiscalização de locais proibidos e restrição de caminhões em BH, detalhando o total de faixas/equipamentos DTLP em operação e em implantação.',
      'Sincronizadas as regras de associação tanto no modelo em nuvem (Gemini) quanto no motor analítico local de alta velocidade.',
      'Inseridas ações rápidas para visualização e filtragem imediata dos radares DTLP no Mapa e na Tabela.'
    ]
  },
  {
    version: 'v3.7.41',
    date: '03/09/2026',
    tag: 'Ocultação 100% Automática do GEAPINHO em caso de Esgotamento de Cota/Tokens',
    changes: [
      'Implementada detecção proativa e reativa de cota da API de IA: se a cota de tokens do Gemini estiver esgotada (Erro 429 / RESOURCE_EXHAUSTED), o ícone flutuante do GEAPINHO e sua interface de chat desaparecem 100% do portal.',
      'Criado endpoint backend `/api/gemini/status` e mecanismo de persistência com expiração temporizada para evitar tentativas falhas enquanto a cota estiver esgotada.',
      'Disparo de eventos em tempo real (`geapi_ai_quota_status_changed`) que sincronizam instantaneamente a remoção/restauração do assistente na tela do usuário.',
      'Garantida navegação limpa e fluida no portal sem exibir erros ou botões inoperantes ao usuário.'
    ]
  },
  {
    version: 'v3.7.40',
    date: '03/09/2026',
    tag: 'Memória Contextual Inteligente para Perguntas Sucessoras (Follow-up) no GEAPINHO',
    changes: [
      'Implementada inteligência contextual e memória de continuidade no GEAPINHO para perguntas sucessoras e elípticas (ex: "e em 2025?", "e no contrato 2741?", "e quantos DAS?").',
      'Quando o usuário pergunta "quantos equipamentos entraram em operação no mês de setembro de 2026?" e em seguida pergunta "e em 2025?", o GEAPINHO agora herda o contexto ("mês de setembro" e "entrada em operação"), respondendo cirurgicamente sobre Setembro de 2025 em vez de listar o ano de 2025 inteiro.',
      'Sincronizada a interpretação contextual de follow-up tanto no modelo em nuvem (Gemini) quanto no motor analítico ultrarrápido local.',
      'Mantida velocidade máxima de resposta instantânea sem impacto de latência.'
    ]
  },
  {
    version: 'v3.7.39',
    date: '03/09/2026',
    tag: 'Filtro Temporal Estrito por Ano em Consultas Delimitadas no GEAPINHO',
    changes: [
      'Implementada filtragem temporal estrita por ano quando o usuário delimitar o período na pergunta (ex: "agosto de 2026"), exibindo exclusivamente os dados do ano solicitado sem misturar históricos anteriores.',
      'Mantida a capacidade de consolidação histórica multianual caso o usuário faça perguntas genéricas sem especificar o ano (ex: "mês de setembro").',
      'Estruturada resposta direta com título contextualizado (ex: "📍 4 faixas (4 equipamentos) entraram em operação no mês de Agosto de 2026:") e totalização precisa em locais.',
      'Sincronizado no backend Gemini e no motor analítico local preservando a máxima velocidade de resposta.'
    ]
  },
  {
    version: 'v3.7.38',
    date: '03/09/2026',
    tag: 'Padronização da Nomenclatura ("Locais") e Formatação Mensal das Respostas do GEAPINHO',
    changes: [
      'Refinada a apresentação de consultas mensais de ativação para exibir apenas o nome do mês na saudação (ex: "mês de Setembro:"), removendo o sufixo de ano redundante.',
      'Substituído o termo "postos" pela denominação técnica oficial "locais" nas linhas de totalização (ex: "• Total do Mês: 187 faixas em 187 locais.").',
      'Harmonizadas as diretrizes sistêmicas do modelo de IA e do motor analítico ultrarrápido para preservar velocidade máxima e coerência terminológica.'
    ]
  },
  {
    version: 'v3.7.37',
    date: '03/09/2026',
    tag: 'Otimização de Respostas Diretas e Análise Temporal de Ativações no GEAPINHO',
    changes: [
      'Aprimorado o motor de inteligência analítica do GEAPINHO para responder de forma direta e cirúrgica sobre entradas em operação por mês, dia, tipo (CEV, DAS, DIF) e contrato.',
      'Consultas como "quantas faixas CEV entraram em operação no mês de setembro?" agora informam o total exato e a data na primeira linha (ex: "141 faixas (em 97 equipamentos CEV) no dia 02/09/2026").',
      'Estruturada agregação cronológica de ativações diárias e mensais no backend e no motor analítico ultrarrápido.',
      'Mantida velocidade máxima de resposta instantânea sem sobrecarga de processamento.'
    ]
  },
  {
    version: 'v3.7.36',
    date: '03/09/2026',
    tag: 'Atualização Textual do Cabeçalho e Saudação Inicial do GEAPINHO',
    changes: [
      'Atualizado o subtítulo do cabeçalho no popup do GEAPINHO para: "Inteligência Artificial interativa da Fiscalização Eletrônica".',
      'Personalizada a frase de abertura da mensagem inicial para: "Olá! Eu sou o GEAPINHO, a Inteligência Artificial da FE.".',
      'Mantida toda a estrutura de tópicos explicativos com atalhos de consulta rápida e ações interativas.'
    ]
  },
  {
    version: 'v3.7.35',
    date: '03/09/2026',
    tag: 'Oficialização da Identidade do Assistente de Inteligência Artificial: "GEAPINHO"',
    changes: [
      'Oficializado o nome e a identidade "Geapinho" para o Assistente Inteligente oficial do Portal GEAPI.',
      'Atualizado o botão flutuante, tooltips e indicadores de estado com a marca "Geapinho".',
      'Personalizada a mensagem de boas-vindas, cabeçalho do chat e instruções de sistema do modelo de IA.',
      'Sincronizada a persona amigável e de alta precisão analítica em todos os canais de interação do portal.'
    ]
  },
  {
    version: 'v3.7.34',
    date: '03/09/2026',
    tag: 'Diferenciação Visual de Cor para o Badge de "Relocação" nas Tabelas e Fichas',
    changes: [
      'Implementada cor exclusiva e de alto contraste (púrpura/violeta suave com texto roxo escuro e borda delicada) para o badge de "Relocação".',
      'Diferenciada a situação/condição "Relocação" das situações "Em implantação" (âmbar/dourado) e "Em operação" (verde esmeralda).',
      'Aplicada a nova padronização visual em todas as tabelas do portal (Tabela Geral de Equipamentos, Lista Espelho de Indicadores e Modal de Detalhes).'
    ]
  },
  {
    version: 'v3.7.33',
    date: '03/09/2026',
    tag: 'Sincronização Completa das Fichas e Relatórios em PDF com a Reestruturação do Modal',
    changes: [
      'Sincronizada a estrutura dos relatórios e fichas em PDF na aba "Relatórios" (exportação customizada por filtros e demandas).',
      'Reposicionado o campo "Observações" para o bloco "Especificações Técnicas e Operação" como último item em todos os PDFs gerados.',
      'Reposicionado o campo "Registro de Objeto" (REG. OBJ) para "Identificação & Contrato" como último item em todos os relatórios.',
      'Incluído o campo "Plano de Operação" logo acima de "ORDEM DE SERVIÇO" em todas as fichas geradas a partir da aba Relatórios.',
      'Garantida total consistência entre a visualização do modal na tela e todos os formatos de relatórios impressos/exportados.'
    ]
  },
  {
    version: 'v3.7.32',
    date: '03/09/2026',
    tag: 'Inclusão da Coluna Plano de Operação, Reestruturação e Padronização dos Campos no Modal e Exportação PDF',
    changes: [
      'Removido o botão de Assistente IA do topo/cabeçalho do portal, mantendo a interface superior mais limpa.',
      'Integrada a nova coluna "Plano de Operação" da planilha oficial ao modal de detalhes e ficha técnica do equipamento.',
      'Posicionado o campo "Plano de Operação" dentro da seção "Especificações Técnicas e Operação", exibido quando houver informação preenchida logo acima de "ORDEM DE SERVIÇO".',
      'Movido o campo "Observações" para o subitem "Especificações Técnicas e Operação" como último item.',
      'Movido o campo "Registro de Objeto" (REG. OBJ) para o subitem "Identificação & Contrato" como último item.',
      'Renomeado o campo "OS" para "ORDEM DE SERVIÇO" tanto na visualização do modal quanto no relatório/ficha exportado em PDF.',
      'Sincronizada toda a reorganização estrutural do modal na exportação da Ficha do Equipamento em formato PDF.'
    ]
  },
  {
    version: 'v3.7.31',
    date: '02/09/2026',
    tag: 'Otimização de Velocidade do Assistente IA (Resposta Instantânea com Timeout & Fallback Dinâmico)',
    changes: [
      'Configurado timeout de resposta máxima de 6 segundos com AbortController no cliente de IA, impedindo travamentos ou espera prolongada.',
      'Aprimorado o motor analítico local embutido para responder em milissegundos a perguntas sobre ativação diária ("quantas faixas entraram em operação hoje"), contratos, tipos, status e equipamentos com alta precisão e ações interativas.',
      'Eliminada qualquer lentidão no fluxo do assistente virtual, garantindo resposta imediata aos usuários.'
    ]
  },
  {
    version: 'v3.7.30',
    date: '02/09/2026',
    tag: 'Tratamento de Contingência e Motor Analítico Local do Assistente IA',
    changes: [
      'Adicionado motor analítico e semântico local de contingência para o Assistente GEAPI, garantindo respostas instantâneas, precisas e estruturadas (com botões de ação e navegação) mesmo se a chave do Gemini estiver temporariamente ausente no ambiente.',
      'Corrigido tratamento de erros e exceções de rede no fluxo do chatbot de inteligência artificial.'
    ]
  },
  {
    version: 'v3.7.29',
    date: '02/09/2026',
    tag: 'Reativação do Assistente de Inteligência Artificial GEAPI',
    changes: [
      'Reativado o Assistente Inteligente GEAPI (alimentado por Gemini) tanto pelo botão de acesso rápido no cabeçalho superior quanto pelo botão flutuante no canto inferior da tela.',
      'Janela modal do assistente IA totalmente integrada com a base de dados oficial, permitindo consultas instantâneas de radares, coordenadas geográficas, contratos, situações operacionais, prazos de aferição e geração de relatórios.'
    ]
  },
  {
    version: 'v3.7.28',
    date: '02/09/2026',
    tag: 'Limpeza Visual dos Cabeçalhos dos Gráficos de Contrato e Tipo na Aba Indicadores',
    changes: [
      'Removidos os badges duplicados ao lado do título dos gráficos "Consolidação por Contrato" e "Consolidação por Tipo de Equipamento", mantendo a identificação das séries na legenda interativa inferior do Recharts.',
      'Aprimorada a clareza e elegância visual dos cabeçalhos dos cards de gráficos no dashboard.'
    ]
  },
  {
    version: 'v3.7.27',
    date: '02/09/2026',
    tag: 'Disposição Lado a Lado dos Gráficos de Contrato e Tipo + Simplificação de Legendas',
    changes: [
      'Organizados os gráficos de "Consolidação por Contrato" e "Consolidação por Tipo de Equipamento" em grid responsivo de 2 colunas lado a lado no desktop (com empilhamento automático em telas menores), proporcionando visão executiva panorâmica sem rolagem excessiva.',
      'Simplificada a nomenclatura do badge, barras, legenda e tooltip de "Locais Únicos" para "Locais" no gráfico de tipos de equipamento, garantindo consistência visual com os demais gráficos.',
      'Ajustadas as proporções, margens e inclinação das legendas dos eixos dos dois gráficos para sincronia e legibilidade perfeita em qualquer resolução.'
    ]
  },
  {
    version: 'v3.7.26',
    date: '02/09/2026',
    tag: 'Interatividade Cruzada Bidirecional Total entre Gráficos, Tabelas e Filtros da Aba Indicadores',
    changes: [
      'Implementada reatividade bidirecional completa: o clique em qualquer barra dos gráficos ou em qualquer linha das tabelas (Contratos, Tipos, Ano, Mês, Corredores e Situação) filtra instantaneamente todos os demais gráficos, tabelas e a lista de equipamentos.',
      'Criada filtragem cruzada independente por dimensão com useMemo e recordMatchesIndicatorsFilters, permitindo que cada tabela e gráfico mantenha seu contexto dimensional enquanto recalcula dinamicamente em relação aos outros filtros ativos.',
      'Adicionado feedback visual com destaque de linha selecionada, badges de filtro no topo com botão individual de remoção e botão "Restaurar Filtros" para reset global.',
      'Tornados interativos também os cards de KPI (Em Operação, Em Implantação e Em Relocação) com clique direto nas métricas para filtragem imediata por situação.'
    ]
  },
  {
    version: 'v3.7.25',
    date: '02/09/2026',
    tag: 'Unificação Consolidada do Gráfico por Tipo de Equipamento (Faixas e Locais)',
    changes: [
      'Unificados os gráficos de "Faixas por Tipo de Equipamento" e "Locais Fiscalizados por Tipo" em um único card panorâmico consolidado na aba Indicadores.',
      'Implementada comparação visual direta entre Faixas (verde esmeralda) e Locais Únicos (roxo violeta) por tecnologia, com barras agrupadas, legendas interativas e rótulos numéricos no topo.',
      'Integrado o novo gráfico unificado por tipo na rotina de exportação em PDF oficial, com proporção automática e alta fidelidade.'
    ]
  },
  {
    version: 'v3.7.24',
    date: '02/09/2026',
    tag: 'Suporte Nativo a Cores Modernas (OKLCH) na Captura dos Gráficos para PDF',
    changes: [
      'Substituído o motor de renderização gráfica por html2canvas-pro com suporte total a funções de cor modernas (oklch, oklab, color spaces e variáveis CSS do Tailwind v4).',
      'Resolvido o erro "Attempting to parse an unsupported color function oklch" durante a captura dos cards de gráficos dos Indicadores.',
      'Garantida a exportação completa, nítida e sem falhas dos 3 gráficos no PDF gerado da aba Indicadores.'
    ]
  },
  {
    version: 'v3.7.23',
    date: '02/09/2026',
    tag: 'Correção Definitiva de Renderização e Escala dos Gráficos no PDF',
    changes: [
      'Eliminada a distorção e corte no Gráfico 1 (Consolidação por Contrato) através da captura completa do card com html2canvas sanitizado para cores Tailwind.',
      'Implementado cálculo dinâmico da proporção natural (aspect ratio via doc.getImageProperties) para todos os gráficos no PDF, impedindo qualquer achatamento ou esticamento visual.',
      'Preservados cabeçalho, badges, eixos, barras coloridas, rótulos de valores e legendas exatamente como aparecem na interface web.'
    ]
  },
  {
    version: 'v3.7.22',
    date: '02/09/2026',
    tag: 'Correção de Renderização Integral do Gráfico Consolidado por Contrato no PDF',
    changes: [
      'Corrigida a proporção e preservação de coordenadas (viewBox e width/height) na extração SVG dos gráficos para o relatório PDF, solucionando o corte/zoom de barras.',
      'Desativadas as animações transitórias (isAnimationActive={false}) nos gráficos de barras da aba Indicadores para garantir geometria estática imediata e fiel durante a captura.',
      'Expandidos os clip-paths e ajustado o dimensionamento do card consolidado no PDF para visualização nítida e completa de todas as séries (Faixas, Equipamentos e Locais).'
    ]
  },
  {
    version: 'v3.7.21',
    date: '02/09/2026',
    tag: 'Correção na Captura e Inclusão dos 3 Gráficos no PDF do Painel Executivo',
    changes: [
      'Reformulada a rotina de captura de gráficos do Painel Executivo para renderização direta via SVG/XMLSerializer e Canvas 2D de alta definição, eliminando falhas de compatibilidade com CSS moderno.',
      'Garantida a inclusão completa dos 3 gráficos no PDF exportado da aba Indicadores: 1) Consolidação por Contrato (Faixas, Equipamentos e Locais), 2) Faixas por Tipo de Equipamento, e 3) Locais Fiscalizados por Tipo.'
    ]
  },
  {
    version: 'v3.7.20',
    date: '02/09/2026',
    tag: 'Ajustes no Gráfico Consolidado, Tabela de Indicadores e Exportação PDF',
    changes: [
      'Renomeado o badge e o rótulo do gráfico consolidado de "Locais Únicos" para "Locais" na aba Indicadores.',
      'Reordenada a coluna "Situação" para ser exibida após a coluna "Bairro" na tabela Lista de Equipamentos da aba Indicadores.',
      'Aprimorada a captura e renderização do gráfico "Consolidação por Contrato (Faixas, Equipamentos e Locais)" garantindo sua perfeita inclusão no PDF exportado.'
    ]
  },
  {
    version: 'v3.7.19',
    date: '02/09/2026',
    tag: 'Unificação dos Gráficos por Contrato em Gráfico Consolidado Único',
    changes: [
      'Unificados os três gráficos de Contrato (Faixas, Equipamentos e Locais Únicos) em um único gráfico consolidado comparativo na aba Indicadores.',
      'Configuradas barras agrupadas com cores temáticas (Azul para Faixas, Roxo para Equipamentos e Laranja para Locais Únicos), legendas interativas, tooltips completos e filtragem dinâmica ao clicar nas barras.',
      'Atualizada a exportação de relatórios PDF de Indicadores para incluir a captura em largura total do novo gráfico consolidado por contrato.'
    ]
  },
  {
    version: 'v3.7.18',
    date: '02/09/2026',
    tag: 'Centralização dos Dados da Tabela Lista de Equipamentos na Aba Indicadores',
    changes: [
      'Centralizados todos os cabeçalhos, colunas e células de dados (Código, Contrato, Tipo, Faixas, Situação, Endereço Completo, Bairro e Ações) na tabela Lista de Equipamentos da aba Indicadores.'
    ]
  },
  {
    version: 'v3.7.17',
    date: '02/09/2026',
    tag: 'Padronização de Relatórios PDF: Centralização de Dados e Ajuste de Fonte na Coluna Condição',
    changes: [
      'Centralizados todos os dados e cabeçalhos de todas as tabelas exportadas em relatórios PDF no portal (exceto na Ficha Individual do Equipamento, que mantém o alinhamento de propriedades).',
      'Configurado tamanho de fonte ligeiramente reduzido para a coluna "CONDIÇÃO" em todas as tabelas exportadas em PDF (Tabela Geral de Equipamentos, Relação Sintética em Indicadores e Relação Nominal do Mapa).'
    ]
  },
  {
    version: 'v3.7.16',
    date: '01/09/2026',
    tag: 'Atualização do Acervo Legal: Remoção da Portaria INMETRO Nº 258/2020',
    changes: [
      'Removido o card e todas as referências à Portaria INMETRO Nº 258/2020 na aba Legislação (seção Não Metrológico: DIF, DAS e DCP).'
    ]
  },
  {
    version: 'v3.7.15',
    date: '01/09/2026',
    tag: 'Exibição e Otimização do Rodapé Mobile (Versão, Atualizar e Desenvolvedor)',
    changes: [
      'Ajustada a exibição no rodapé abaixo da caixa de legenda no mobile, organizando em destaque o botão de Versão (com modal de histórico), botão Atualizar dados e créditos do desenvolvedor (Caio Henriques de O. L. Cordeiro).',
      'Adicionado espaçamento inferior seguro (pb-20) no mobile para garantir visibilidade total e impedir sobreposição pela barra de navegação inferior fixa.'
    ]
  },
  {
    version: 'v3.7.14',
    date: '01/09/2026',
    tag: 'Remoção do Botão "Instalar WebApp" do Cabeçalho',
    changes: [
      'Removido o botão de atalho "Instalar WebApp" do cabeçalho superior do portal, preservando toda a infraestrutura e recursos de PWA.'
    ]
  },
  {
    version: 'v3.7.13',
    date: '01/09/2026',
    tag: 'Filtro de Contrato com Seleção Múltipla por Checkbox e Presets Rápidos',
    changes: [
      'Transformado o campo de filtro CONTRATO em seleção múltipla com caixas de marcação (checkboxes) nas abas Monitoramento Espacial, Indicadores e Lista de Equipamentos.',
      'Preservado o filtro padrão ativo com os novos contratos vigentes (2740/24, 2741/24 e 2742/24) pré-selecionados ao carregar e ao limpar filtros.',
      'Adicionados atalhos rápidos destacados no dropdown: "★ Atuais (2740, 2741, 2742)", "Anteriores (2586, 2585, 2587)", "Marcar Todos", "Limpar" e campo de busca rápida.',
      'Compatibilidade total implementada na exportação de relatórios PDF com os contratos selecionados.'
    ]
  },
  {
    version: 'v3.7.12',
    date: '01/09/2026',
    tag: 'Correção do Ícone de Radar na Área de Trabalho do iOS (PWA/Safari)',
    changes: [
      'Corrigida a compatibilidade com o iOS Safari removendo a declaração SVG indevida em apple-touch-icon que impedia a exibição do ícone.',
      'Gerados ícones PNG dedicados em alta resolução e fundo sólido (180x180, 167x167, 152x152, 120x120) com enquadramento otimizado para a máscara nativa do iOS (squircle).',
      'Atualizado o Service Worker com cache v2 para propagação imediata dos novos ícones.'
    ]
  },
  {
    version: 'v3.7.11',
    date: '31/08/2026',
    tag: 'Inclusão da Portaria DENATRAN Nº 1.113/2011 na Aba Legislação',
    changes: [
      'Adicionada a "PORTARIA DENATRAN Nº 1.113, DE 21 DE DEZEMBRO DE 2011" à lista de normativos de equipamentos não metrológicos (DIF • DAS • DCP), com link oficial do SENATRAN.'
    ]
  },
  {
    version: 'v3.7.10',
    date: '31/08/2026',
    tag: 'Padronização do Título da Portaria DENATRAN Nº 27/2005 na Aba Legislação',
    changes: [
      'Atualizado o título do normativo para "PORTARIA DENATRAN Nº 27, DE 30 DE JUNHO DE 2005", padronizando a identificação do órgão emissor na lista de não metrológicos.'
    ]
  },
  {
    version: 'v3.7.9',
    date: '31/08/2026',
    tag: 'Limpeza Visual e Simplificação dos Cabeçalhos das Seções de Legislação',
    changes: [
      'Removido o texto complementar "— Cinemômetros com aferição e aprovação metrológica compulsória" da seção do CEV.',
      'Removidos os cards/badges descritivos "Medição de Velocidade" e "Detecção por Imagem & Vídeo" dos títulos das seções.'
    ]
  },
  {
    version: 'v3.7.8',
    date: '31/08/2026',
    tag: 'Remoção dos Contadores Numéricos na Aba Legislação',
    changes: [
      'Removida a contagem numérica de itens do botão de filtro "Todos".',
      'Removidos os cards de contagem numérica de normativos dos cabeçalhos das seções Metrológico (CEV) e Não Metrológico (DIF / DAS / DCP / DTLP).'
    ]
  },
  {
    version: 'v3.7.7',
    date: '31/08/2026',
    tag: 'Ajuste Tipográfico no Cabeçalho de Legislação Vigente',
    changes: [
      'Ajustado o título principal para "Legislação Vigente".',
      'Refinado o subtítulo para "Normas, resoluções e portarias."'
    ]
  },
  {
    version: 'v3.7.6',
    date: '31/08/2026',
    tag: 'Ajuste do Cabeçalho da Aba Legislação Vigente',
    changes: [
      'Atualizado o título principal para "Legislação vigente".',
      'Removido o badge "Fiscalização Eletrônica de Trânsito" do cabeçalho.',
      'Ajustado o subtítulo para "Normas, resoluções, e portarias."'
    ]
  },
  {
    version: 'v3.7.5',
    date: '31/08/2026',
    tag: 'Aba Legislação: Identidade Visual Wheat (#F5DEB3) e Botão de Ação "LINK"',
    changes: [
      'Atualizada a identidade visual da aba "Legislação" e seus componentes internos para o tom palha / trigo sofisticado (#F5DEB3).',
      'Substituído o texto dos botões de ação de todos os cards de legislação de "Acessar Normativo" para "LINK".'
    ]
  },
  {
    version: 'v3.7.4',
    date: '31/08/2026',
    tag: 'Ajuste no Rótulo dos Cards de Legislação para DTLP',
    changes: [
      'Atualizado o rótulo descritivo do rodapé dos cards de legislação de restrição de tráfego de caminhões para exibir a sigla "DTLP" à esquerda do botão "Acessar Normativo".'
    ]
  },
  {
    version: 'v3.7.3',
    date: '31/08/2026',
    tag: 'Ajuste no Rótulo de Tipo de Equipamento nos Cards de Legislação (CEV)',
    changes: [
      'Atualizado o rótulo descritivo do rodapé dos cards de legislação metrológica para exibir a sigla "CEV" à esquerda do botão "Acessar Normativo".'
    ]
  },
  {
    version: 'v3.7.2',
    date: '31/08/2026',
    tag: 'Ajuste Textual dos Subtítulos da Aba Legislação',
    changes: [
      'Ajustado o subtítulo da seção de equipamentos Não Metrológicos para especificar "restrição de tráfego (caminhões)".',
      'Refinado o cabeçalho da subseção DTLP para "DETECTOR DE TRÁFEGO EM LOCAL PROIBIDO (DTLP) — FISCALIZAÇÃO DE CAMINHÕES (BHTRANS / PBH)".'
    ]
  },
  {
    version: 'v3.7.1',
    date: '31/08/2026',
    tag: 'Ajustes na Aba Legislação: Tema Lilás, Filtro Unificado e Limpeza Visual',
    changes: [
      'Atualizada a identidade visual da aba "Legislação" para o tema lilás / roxo no menu superior, navegação mobile e componentes internos.',
      'Unificados os submenus de Não Metrológico (DIF / DAS / DCP e DTLP Caminhão) em um único botão de filtro dinâmico "Não Metrológico (DIF / DAS / DCP / DTLP)".',
      'Removidos os cards numéricos de contagem de documentos (Metrológicos e Não Metrológicos) no topo do cabeçalho da visão de legislação.'
    ]
  },
  {
    version: 'v3.7.0',
    date: '31/08/2026',
    tag: 'Nova Aba Legislação com Marco Regulatório Metrológico e Não Metrológico',
    changes: [
      'Criada a nova aba "Legislação" posicionada entre "BHDIGITAL" e "OUTROS".',
      'Estruturada a seção METROLÓGICO dedicada ao Controlador Eletrônico de Velocidade (CEV) com Resoluções CONTRAN 798/2020 e 804/2020, Portaria INMETRO 158/2022 e Levantamentos Técnicos da PBH.',
      'Estruturada a seção NÃO METROLÓGICO com duas subseções: DIF, DAS e DCP (Resolução CONTRAN 920/2022, Portarias DENATRAN 16/2004, 27/2005, 85/2014, 263/2007 e Portarias INMETRO 258/2020 e 492/2021) e DTLP Caminhão (Portarias BHTRANS DPR 138/2009, 139/2013, 077/2014 e 004/2019).',
      'Implementada barra dinâmica de filtros rápidos e busca em tempo real com direcionamento direto para os atos oficiais publicados na íntegra.'
    ]
  },
  {
    version: 'v3.6.3',
    date: '31/08/2026',
    tag: 'Hiperlink de Levantamentos Técnicos nos Equipamentos CEV no Modal',
    changes: [
      'Adicionado hiperlink oficial de Levantamentos Técnicos da PBH/BHTRANS no código dos equipamentos do tipo CEV dentro do modal de detalhes (cabeçalho e campo CÓDIGO).',
      'Configurado direcionamento direto para a página oficial da PBH de levantamentos técnicos de controladores eletrônicos de velocidade.'
    ]
  },
  {
    version: 'v3.6.2',
    date: '31/08/2026',
    tag: 'Ajuste de Rótulo no Popup do Mapa (Data de Desligamento)',
    changes: [
      'Ajustado o rótulo exibido no popup interativo do mapa de "Data Desligamento" para "Data de Desligamento", padronizando com a nomenclatura oficial da planilha e dos modais.'
    ]
  },
  {
    version: 'v3.6.1',
    date: '31/08/2026',
    tag: 'Suporte à Coluna Data de Desligamento na Planilha Matriz e Exportações',
    changes: [
      'Integrada a leitura da nova coluna "Data de Desligamento" da aba Lista Geral da planilha matriz mantendo a integridade de todos os dados pré-existentes.',
      'Contemplada a exibição da "Data de Desligamento" na seção "Datas Importantes" do modal de detalhes do equipamento (ficha completa).',
      'Adicionado aviso de Data de Desligamento no popup interativo ao clicar nos marcadores do mapa.',
      'Incluída a "Data de Desligamento" nas exportações em PDF pertinentes (Ficha Individual do Equipamento e Relatório Customizado).'
    ]
  },
  {
    version: 'v3.6.0',
    date: '28/08/2026',
    tag: 'Nova Aba OUTROS (Verde Escuro) & Migração do Gráfico Sistema eTrânsito',
    changes: [
      'Criada a nova aba "OUTROS" no menu superior desktop e na barra inferior mobile, posicionada imediatamente à direita da aba BHDIGITAL.',
      'Identidade visual configurada na cor verde escuro (Emerald/Green) com destaque ativo e estados de foco/hover integrados.',
      'Transferido o gráfico "Sistema eTransito - Número médio de registros/mês recebidos em 2026" para a aba OUTROS.',
      'Removido o gráfico eTrânsito da aba Indicadores, mantendo a visualização de indicadores focada nos equipamentos e contratos de fiscalização eletrônica.'
    ]
  },
  {
    version: 'v3.5.9',
    date: '28/08/2026',
    tag: 'Hiperlinks de Reajuste (1º e 2º Reajustes) do CT 2743/24 na Gestão Contratual',
    changes: [
      'Configurado link direto para o PDF oficial do 1º Reajuste (4,75%) do CT 2743/24 (apostila01-ct2743_24.pdf).',
      'Configurado link direto para o PDF oficial do 2º Reajuste (4,68%) do CT 2743/24 (apostila02-ct2743_24.pdf).',
      'Aplicado nas tabelas "Custo por Faixa e por Contrato" e "Custo por Relocação e por Contrato" na aba Gestão Contratual.'
    ]
  },
  {
    version: 'v3.5.8',
    date: '28/08/2026',
    tag: 'Hiperlink Direto do CT 2743/24 (PDF PBH) na Gestão Contratual',
    changes: [
      'Configurado link direto e interativo para o PDF oficial do Contrato 2743/2024 (2743/24) (ct2743_24.pdf) no Portal de Transparência da PBH.',
      'Aplicado na coluna CONTRATO de todas as tabelas e cards da aba Gestão Contratual.',
      'Abertura segura em nova aba com indicador visual de link externo.'
    ]
  },
  {
    version: 'v3.5.7',
    date: '28/08/2026',
    tag: 'Hiperlink do 1º Reajuste do CT 2741/24 na Gestão Contratual',
    changes: [
      'Configurado link direto e interativo para o PDF oficial de apostilamento no valor de 1º Reajuste (4,75%) do CT 2741/24 nas tabelas "Custo por Faixa e por Contrato" e "Custo por Relocação e por Contrato".',
      'Contrato 2741/24 - 1º Reajuste (4,75%) vinculado a apostila01-ct2741_24.pdf.',
      'Abertura direta do documento de apostilamento em nova aba com segurança.'
    ]
  },
  {
    version: 'v3.5.6',
    date: '28/08/2026',
    tag: 'Hiperlinks dos Documentos de Reajuste (1º e 2º Reajustes) na Gestão Contratual',
    changes: [
      'Configurados links diretos e interativos para os PDFs oficiais de Termos Aditivos e Apostilamentos nos valores de 1º e 2º Reajustes das tabelas "Custo por Faixa e por Contrato" e "Custo por Relocação e por Contrato".',
      'Contrato 2740/24 - 1º Reajuste (4,87%) vinculado a 1ta-ct2740_24.pdf.',
      'Contrato 2740/24 - 2º Reajuste (4,46%) vinculado a apostila01-ct2740_24.pdf.',
      'Contrato 2742/24 - 1º Reajuste (4,87%) vinculado a apostila01-ct2742_24.pdf.',
      'Contrato 2742/24 - 2º Reajuste (4,46%) vinculado a apostila02-ct2742_25.pdf.',
      'Estilização dos valores clicáveis com destaque azul, sublinhado em hover e ícone discreto de documento externo.'
    ]
  },
  {
    version: 'v3.5.5',
    date: '28/08/2026',
    tag: 'Hiperlinks Diretos dos Contratos (PDF PBH) na Gestão Contratual',
    changes: [
      'Configurados links diretos e interativos para os PDFs oficiais do Portal de Transparência da PBH na coluna CONTRATO de todas as tabelas da aba Gestão Contratual.',
      'Contrato 2740/2024 (2740/24) vinculado a ct2740_24.pdf.',
      'Contrato 2741/2024 (2741/24) vinculado a ct2741_24.pdf.',
      'Contrato 2742/2024 (2742/24) vinculado a ct2742_24.pdf.',
      'Adicionado ícone indicador de link externo e abertura em nova aba com segurança.'
    ]
  },
  {
    version: 'v3.5.4',
    date: '28/08/2026',
    tag: 'Atualização de Nomenclatura para 1º Reajuste e 2º Reajuste na Gestão Contratual',
    changes: [
      'Atualizada a nomenclatura das colunas nas tabelas "Custo por Faixa e por Contrato" e "Custo por Relocação e por Contrato" de "1ª TA / 2ª TA" para "1º REAJUSTE / 2º REAJUSTE".',
      'Refatorado o parser de dados da planilha matriz de Controle Geral dos Contratos para reconhecer dinamicamente as variações de cabeçalho de reajuste.',
      'Ajustados os crachás informativos das tabelas para "Valores, BDI, 1º Reajuste e 2º Reajuste".'
    ]
  },
  {
    version: 'v3.5.3',
    date: '28/08/2026',
    tag: 'Inclusão da Tabela "Custo por Relocação e por Contrato" na Gestão Contratual',
    changes: [
      'Inserida nova tabela "CUSTO POR RELOCAÇÃO E POR CONTRATO" posicionada imediatamente após a tabela "Custo por Faixa e por Contrato" na aba Gestão Contratual.',
      'Configurada a extração e sincronização em tempo real dos dados de custos de relocação a partir da planilha matriz de Controle Geral dos Contratos.',
      'Exibição completa das colunas: Contrato, Empresa, Valor de Relocação (Contratado), BDI, 1ª TA, 2ª TA e Valor de Relocação Atual com tipografia monospace e formatação financeira.'
    ]
  },
  {
    version: 'v3.5.2',
    date: '27/08/2026',
    tag: 'Máscara Automática de Data (DD/MM/AAAA) nos Filtros de Início de Operação e Aceite',
    changes: [
      'Implementada máscara inteligente de data (DD/MM/AAAA) nos 4 campos de intervalo dos filtros "Início de Operação" e "Aceite" (Início e Fim).',
      'Adicionada inserção automática das barras "/" durante a digitação contínua (ex: "01012026" formata instantaneamente para "01/01/2026").',
      'Configurado modo numérico (inputMode="numeric") e limitação a 10 caracteres para otimização da digitação no teclado móvel e desktop.'
    ]
  },
  {
    version: 'v3.5.1',
    date: '27/08/2026',
    tag: 'Padronização da Relação "Em implantação" na Tabela de Implantações por Mês',
    changes: [
      'Ajustada a tabela "Implantações por Mês" na aba Indicadores para exibir "Em implantação" para registros sem data de início de operação (mês/ano) definida, alinhando a nomenclatura com a tabela "Implantações por Ano".',
      'Refatorada a ordenação temporal e a agregação de dados para posicionamento consistente de itens em processo de implantação.',
      'Refletida a mesma padronização e totalização nos relatórios executivos em PDF.'
    ]
  },
  {
    version: 'v3.5.0',
    date: '27/08/2026',
    tag: 'Visibilidade Direta dos Filtros de Situação, Início de Operação, Aceite e Coordenadas',
    changes: [
      'Disponibilizados diretamente na barra de filtros os campos de Situação (Condição), Intervalo de Datas de Início de Operação, Intervalo de Datas de Aceite e alternador "Apenas com Coordenadas".',
      'Eliminada a necessidade de expansão secundária ("Datas/Cond."), mantendo visualização imediata e integrada em todas as abas (Monitoramento Espacial, Indicadores e Lista de Equipamentos).',
      'Adicionados chips interativos dedicados no rodapé da barra para remoção rápida de filtros de Situação, Início de Operação, Aceite e Coordenadas.'
    ]
  },
  {
    version: 'v3.4.9',
    date: '27/08/2026',
    tag: 'Filtros com Caixa de Seleção Múltipla para Tipo, Regional e Bairro',
    changes: [
      'Implementadas caixas de seleção múltipla (checkbox com popover interativo) para os filtros Tipo de Equipamento, Regional e Bairro em todas as abas (Monitoramento Espacial, Indicadores e Lista de Equipamentos).',
      'Adicionada busca instantânea, contadores dinâmicos, ações rápidas de "Marcar Todos" e "Limpar" para cada filtro múltiplo.',
      'Criados chips informativos de filtros ativos no rodapé da barra com remoção individual e botão de limpeza rápida.'
    ]
  },
  {
    version: 'v3.4.8',
    date: '27/08/2026',
    tag: 'Correção de Proporção e Geometria do Mapa na Exportação em PDF',
    changes: [
      'Corrigida a distorção horizontal na plotagem do mapa no PDF do Monitoramento Espacial, preservando 100% da proporção original (aspect-ratio) sem esticamento.',
      'Implementado cálculo dinâmico de dimensões e centralização automática da moldura geográfica no documento A4.',
      'Ajustada a resolução de captura panorâmica (1920x1080) com renderização de alta fidelidade visual.'
    ]
  },
  {
    version: 'v3.4.7',
    date: '27/08/2026',
    tag: 'Reorganização da Sequência de Colunas no PDF do Monitoramento Espacial (Mapa)',
    changes: [
      'Reordenada a sequência exata de colunas da tabela de relação nominal de equipamentos no PDF do mapa: Código, Contrato, Endereço Completo, Bairro, Regional, Faixas, Tipo, OS, Situação e Condição.',
      'Ajustadas as larguras individuais e alinhamentos de células para acomodar a nova disposição com máxima legibilidade.'
    ]
  },
  {
    version: 'v3.4.6',
    date: '27/08/2026',
    tag: 'Inclusão da Coluna OS na Exportação de PDF do Monitoramento Espacial (Mapa)',
    changes: [
      'Adicionada a coluna OS (Ordem de Serviço) na tabela de relação nominal de equipamentos do PDF exportado pelo mapa.',
      'Ajustadas as proporções e larguras das colunas para alinhamento estético e legibilidade ideal em formato A4.'
    ]
  },
  {
    version: 'v3.4.5',
    date: '27/08/2026',
    tag: 'Aplicação do Logotipo Oficial PBH/BHTRANS na Tela de Bloqueio/Senha',
    changes: [
      'Substituído o ícone genérico de cadeado pelo logotipo oficial de timbre PBH / BHTRANS no card de autenticação da tela de senha.',
      'Ajustada a moldura e contraste do emblema sobre o fundo escuro com acabamento e sombras refinadas.'
    ]
  },
  {
    version: 'v3.4.4',
    date: '26/08/2026',
    tag: 'Ocultação Temporária dos Botões de Acesso ao Assistente de IA',
    changes: [
      'Ocultados temporariamente os botões de acionamento do Assistente de IA (cabeçalho e botão flutuante) conforme solicitado.',
      'Mantida toda a estrutura de serviços, rotas de IA e lógica de resposta preservadas para reexibição imediata sob demanda.'
    ]
  },
  {
    version: 'v3.4.3',
    date: '26/08/2026',
    tag: 'Diálogo Proativo com Sugestões de Complemento e Ações Rápidas (1-Clique)',
    changes: [
      'Implementado fluxo conversacional proativo na IA para propor desdobramentos operacionais inteligentes (por contrato, tipo ou regional) ao responder perguntas amplas.',
      'Criado o tipo de ação QUICK_PROMPT com botões interativos de 1 toque no modal de chat, agilizando consultas complementares em smartphones e desktops.',
      'Sincronizadas diretrizes de resposta concisa mantendo o número direto inicial com ofertas de aprofundamento claras.'
    ]
  },
  {
    version: 'v3.4.2',
    date: '26/08/2026',
    tag: 'Otimização com Gemini 3.7 Flash em Modo de Latência Zero (thinkingBudget: 0)',
    changes: [
      'Configurado o modelo oficial gemini-3.7-flash com thinkingBudget: 0 para desligar o ciclo de raciocínio oculto e entregar respostas instantâneas (1-3 segundos).',
      'Corrigidos os identificadores de modelo do SDK (@google/genai) para evitar quedas em cascatas de erro e timeouts.',
      'Sincronizado backend Express e rota serverless da Vercel com fallback limpo e direto.'
    ]
  },
  {
    version: 'v3.4.1',
    date: '26/08/2026',
    tag: 'Precisão Matemática por Tipo (CEV/DAS/DIF) e Respostas Ultra-Sucintas na IA',
    changes: [
      'Injetadas métricas pré-calculadas exatas por tipo de equipamento (faixas e equipamentos em operação, implantação e relocação para CEV, DAS, DIF, etc.).',
      'Configurada diretriz estrita para respostas cirúrgicas e diretas ao ponto, sem tabelas ou introduções longas não solicitadas.',
      'Diferenciação clara entre quantidade de faixas (soma) e quantidade de postos/equipamentos de fiscalização.'
    ]
  },
  {
    version: 'v3.4.0',
    date: '26/08/2026',
    tag: 'Aceleração Instantânea do Motor de IA com gemini-2.5-flash',
    changes: [
      'Configurado o modelo ultra-rápido gemini-2.5-flash com chamada direta de única etapa, eliminando loops de retentativa que causavam até 4 minutos de espera.',
      'Ajustado limite de tokens de saída (maxOutputTokens: 1000) e temperatura calibrada para respostas precisas e imediatas em 2-3 segundos.',
      'Sincronizado fallback inteligente para gemini-flash-latest e gemini-3.1-flash-lite no servidor Express e na Vercel.'
    ]
  },
  {
    version: 'v3.3.9',
    date: '26/08/2026',
    tag: 'Correção e Sincronização do Status das Faixas em Operação na IA',
    changes: [
      'Corrigida a lógica de classificação de status na IA para reconhecer "Em operação" e "Operação" exatamente como nos Indicadores do portal.',
      'Sincronizada a soma e diferenciação matemática exata de faixas em operação (~700), em implantação e em relocação.',
      'Ajustado o payload de contexto para fornecer o detalhamento fiel por contrato e corredor à IA.'
    ]
  },
  {
    version: 'v3.3.8',
    date: '26/08/2026',
    tag: 'Otimização de Latência e Resposta Ultra-Rápida do Assistente de IA',
    changes: [
      'Otimizado o tamanho do payload de contexto e dados agregados, reduzindo o tempo de processamento inicial em mais de 70%.',
      'Priorizado o modelo de baixa latência e resposta rápida (gemini-flash-latest / gemini-3.1-flash-lite) com fallback instantâneo.',
      'Eliminada sobrecarga de campos redundantes na consulta, garantindo respostas ágeis e diretas.'
    ]
  },
  {
    version: 'v3.3.7',
    date: '26/08/2026',
    tag: 'Registro de Service Worker e Banner Universal de Instalação PWA Mobile',
    changes: [
      'Implementado e registrado o Service Worker (/sw.js) com suporte offline e gatilho nativo PWA para dispositivos Android e navegadores baseados em Chromium.',
      'Criado o banner inteligente universal SmartphoneInstallPrompt que exibe automaticamente o aviso de instalação com 1 clique para smartphones Android e passo a passo para iOS (Safari).',
      'Integrado botão de instalação PWA direto no cabeçalho do portal para acesso rápido em qualquer dispositivo.'
    ]
  },
  {
    version: 'v3.3.6',
    date: '26/08/2026',
    tag: 'Especialização da IA em Locais, Equipamentos e Faixas Fiscalizadas',
    changes: [
      'Configurada instrução mandatória para máxima atenção e precisão na contagem e correlação de Locais (vias/corredores/regionais), Equipamentos (códigos/status) e Faixas.',
      'Reforçada a diferenciação matemática estrita de faixas em operação vs. em implantação vs. inoperantes para cada logradouro consultado.',
      'Aumentada a amplitude de busca contextual e tokenização inteligente para cruzamento de vias, bairros e códigos de equipamentos.'
    ]
  },
  {
    version: 'v3.3.5',
    date: '26/08/2026',
    tag: 'Otimização de Objetividade e Agregação de Faixas por Corredor na IA',
    changes: [
      'Implementada agregação matemática direta de faixas fiscalizadas (ativas, em implantação e inoperantes) por corredor de tráfego e vias principais.',
      'Refinada a instrução de sistema da IA para respostas executivas, diretas e com destaque visual numérico imediato (sem introduções prolixas).',
      'Aprimorada a busca semântica contextual para reconhecimento inteligente de nomes de avenidas, ruas e corredores de Belo Horizonte.'
    ]
  },
  {
    version: 'v3.3.4',
    date: '26/08/2026',
    tag: 'Priorização Padrão dos Contratos Vigentes (2740, 2741 e 2742) no Assistente de IA',
    changes: [
      'Configurada a priorização estrita e automática dos contratos vigentes (2740/2024, 2741/2024 e 2742/2024) para todas as consultas, estatísticas e listagens do Assistente de IA.',
      'Contratos anteriores (2585/20, 2586/20 e 2587/20) só serão incluídos caso o usuário solicite explicitamente na pergunta.',
      'Ajustado o contexto analítico enviado aos modelos para manter o foco operacional nos equipamentos atuais.'
    ]
  },
  {
    version: 'v3.3.3',
    date: '26/08/2026',
    tag: 'Atualização dos Modelos e Aliases Ativos do Gemini na API v1beta',
    changes: [
      'Corrigido o identificador dos modelos para os aliases oficiais suportados na API @google/genai (gemini-flash-latest, gemini-3.7-flash e gemini-3.1-flash-lite).',
      'Eliminado o erro 404 de modelo descontinuado, assegurando roteamento resiliente e compatibilidade total.'
    ]
  },
  {
    version: 'v3.3.2',
    date: '26/08/2026',
    tag: 'Tolerância a Falhas e Fallback Inteligente para o Assistente de IA',
    changes: [
      'Implementado mecanismo de auto-recuperação e re-tentativa automática (retry com backoff) para erros 503 (sobrecarga de servidores da API do Google).',
      'Configurado fallback dinâmico entre modelos, garantindo alta disponibilidade mesmo sob picos de demanda na cota gratuita.',
      'Melhoria nas respostas de erro amigáveis no chat em caso de instabilidade temporária na rede.'
    ]
  },
  {
    version: 'v3.3.1',
    date: '26/08/2026',
    tag: 'Suporte a Serverless Functions Vercel para o Assistente de IA',
    changes: [
      'Adicionada a estrutura de Serverless Functions (api/gemini/chat.ts) e vercel.json para suporte nativo e instantâneo à GEMINI_API_KEY na Vercel.',
      'Atualizado o Guia de Hospedagem na Vercel com instruções passo a passo para configuração da chave de API de IA.'
    ]
  },
  {
    version: 'v3.3.0',
    date: '25/08/2026',
    tag: 'Integração do Assistente Inteligente com Inteligência Artificial (IA GEAPI)',
    changes: [
      'Implementado o Assistente Inteligente IA GEAPI (Gemini), com botão flutuante e atalho rápido no cabeçalho.',
      'Suporte a perguntas e respostas em linguagem natural sobre contratos (2740/24, 2741/24, 2742/24), radares (CEV, DAS, DIF, DTLP, DCP), status operacional e aferições.',
      'Consulta e extração instantânea de coordenadas geográficas com botão interativo "Ver no Mapa" e link direto para o Google Maps.',
      'Geração e download de relatórios em PDF diretamente através do chat interativo.',
      'Navegação inteligente e aplicação automática de filtros no portal orientada por comandos de voz/texto.'
    ]
  },
  {
    version: 'v3.2.2',
    date: '23/08/2026',
    tag: 'Inclusão das Colunas Ofício de Parada e Ofício de Retorno no Histórico de Interrupções',
    changes: [
      'Adicionada a coluna "Ofício de Parada" (baseada no campo OF da aba EQUIPAMENTOS OFF) antes da data de parada na tabela de Histórico de Parada e Retorno.',
      'Adicionada a coluna "Ofício de Retorno" (baseada no campo OFÍCIO DE RETORNO da aba EQUIPAMENTOS OFF) antes da data de retorno na tabela de Histórico.',
      'Habilitada ordenação interativa e busca em tempo real por números de ofício de parada e retorno.',
      'Ajustada a exportação de dados em CSV para incluir os novos campos na ordem correta.'
    ]
  },
  {
    version: 'v3.2.1',
    date: '23/08/2026',
    tag: 'Renomeação da Coluna Contrato para CT na Lista de Equipamentos',
    changes: [
      'Cabeçalho da coluna "Contrato" renomeado para "CT" na tabela de Lista de Equipamentos para melhor aproveitamento do espaço horizontal.'
    ]
  },
  {
    version: 'v3.2.0',
    date: '23/08/2026',
    tag: 'Inclusão de Colunas de Aceite e Vencimento da Aferição na Lista de Equipamentos',
    changes: [
      'Adicionadas as colunas "Data de Aceite" e "Data de Vencimento da Aferição" na tabela da Lista de Equipamentos (dados da planilha oficial).',
      'Reordenadas as colunas conforme especificação: CONTRATO, CÓDIGO, ENDEREÇO COMPLETO, BAIRRO, REGIONAL, TIPO, FAIXAS, ACEITE, INÍCIO OP., VENC. AFERIÇÃO, CONDIÇÃO, SITUAÇÃO e AÇÕES.',
      'Ajustadas as proporções e larguras das colunas para visualização fluida e equilibrada na tela desktop e rolagem horizontal otimizada no mobile.',
      'Implementada ordenação cronológica inteligente para datas no formato brasileiro (DD/MM/AAAA).'
    ]
  },
  {
    version: 'v3.1.3',
    date: '22/08/2026',
    tag: 'Transição Fluida CSS de Expansão e Recolhimento dos Filtros',
    changes: [
      'Substituída a alternância instantânea por animações suaves em CSS com transições contínuas de max-height, opacity e padding/margin.',
      'Expansão e recolhimento fluidos tanto no Mobile quanto no Desktop, eliminando saltos visuais na renderização dos componentes.'
    ]
  },
  {
    version: 'v3.1.2',
    date: '22/08/2026',
    tag: 'Menu de Pesquisa e Filtros Sempre Recolhido por Padrão no Mobile',
    changes: [
      'Configurado para que a barra de pesquisa e filtros interativa inicie sempre recolhida por padrão em dispositivos móveis (ao carregar o portal ou alternar entre abas), liberando imediatamente o espaço visual para visualização dos mapas e dados.'
    ]
  },
  {
    version: 'v3.1.1',
    date: '22/08/2026',
    tag: 'Suavização Visual do Botão Expandir/Recolher no Mobile e Desktop',
    changes: [
      'Design do botão "Expandir / Recolher" refinado para um estilo mais suave, elegante e discreto (fundo suave, tipografia equilibrada em negrito e bordas delicadas), mantendo excelente legibilidade e usabilidade.'
    ]
  },
  {
    version: 'v3.1.0',
    date: '22/08/2026',
    tag: 'Destaque no Botão EXPANDIR, Ocultação da Legenda no Mobile e Remoção de Contadores',
    changes: [
      'Botão "EXPANDIR / RECOLHER" destacado com tipografia em negrito e contraste visual aprimorado para facilitar a identificação rápida.',
      'Removido o indicador quantitativo numérico (ex: 257/1012) tanto no Desktop quanto no Mobile, proporcionando um cabeçalho mais limpo.',
      'Ocultado o botão e painel de "Legenda" no mapa do Monitoramento Espacial em dispositivos móveis, maximizando a área de navegação cartográfica.'
    ]
  },
  {
    version: 'v3.0.0',
    date: '22/08/2026',
    tag: 'Filtros Expansíveis e Recolhíveis no Portal (Monitoramento, Indicadores e Lista)',
    changes: [
      'Interação intuitiva de expandir e recolher os campos de pesquisa e seletores de filtros disponibilizada para todo o portal (Monitoramento Espacial, Indicadores, Lista de Equipamentos e Resumo Gerencial), tanto no Desktop quanto no Mobile.',
      'Preservado o indicador quantitativo de equipamentos (ex: 657/1012) diretamente no cabeçalho dos filtros.',
      'Clique no cabeçalho ou no botão interativo "Recolher / Expandir" alterna suavemente o painel de filtros.'
    ]
  },
  {
    version: 'v2.9.3',
    date: '22/08/2026',
    tag: 'Ocultação do Texto de Contagem Total de Equipamentos na Barra de Filtros',
    changes: [
      'Removida a exibição do texto "Exibindo X de Y equipamentos" na barra de filtros principal e na aba de Resumo Gerencial, proporcionando um layout mais limpo e focado.'
    ]
  },
  {
    version: 'v2.9.2',
    date: '22/08/2026',
    tag: 'Barra Principal de Filtros e Pesquisa Recolhível no Mobile',
    changes: [
      'Barra superior de filtros e pesquisa rápida (FilterBar) adaptada para modo recolhível no mobile por padrão, exibindo cabeçalho compacto com resumo de equipamentos e status de filtros.',
      'Toque intuitivo no cabeçalho mobile ou no botão "Expandir/Recolher" para exibir ou ocultar os filtros a qualquer momento, liberando espaço visual para o mapa e tabelas.',
      'Suporte a recolhimento implementado também para os filtros do Resumo Gerencial.'
    ]
  },
  {
    version: 'v2.8.1',
    date: '22/08/2026',
    tag: 'Copiar Nº de Série em Equipamentos CEV no Modal de Detalhes',
    changes: [
      'Adicionado botão interativo de cópia rápida do "Nº DE SÉRIE" à direita do campo em equipamentos do tipo CEV no modal de detalhes.',
      'Feedback visual de cópia instantâneo ("Copiado!") integrado ao botão.'
    ]
  },
  {
    version: 'v2.8.0',
    date: '22/08/2026',
    tag: 'Hiperlink Direto Google Maps, Copiar Link no Modal & Controle de Versão no Rodapé',
    changes: [
      'Controle de versões dinâmico e interativo adicionado diretamente no rodapé à esquerda do botão "Atualizar".',
      'Coordenadas geográficas no modal de detalhes transformadas em hiperlink direto para o Google Maps (https://www.google.com/maps/place/<coordenada>).',
      'Função de copiar no modal atualizada para copiar a URL completa do Google Maps para a área de transferência com feedback visual imediato ("Link Copiado!").',
      'Padronização no relatório em PDF do Monitoramento Espacial de "Tipologia" para "Tipos de Fiscalização" nos cards e tabelas.',
      'Cálculo corrigido de locais fiscalizados distintos na exportação de relatórios em PDF do Monitoramento Espacial.'
    ]
  },
  {
    version: 'v2.7.0',
    date: '21/08/2026',
    tag: 'Exportação CSV, Ordenações Dinâmicas, Ajustes Visuais e Suporte PWA iOS',
    changes: [
      'Exportação em CSV nas tabelas "Equipamentos Inoperantes Temporariamente" e "Relatório Histórico de Parada e Retorno de Equipamentos" com suporte nativo a acentuação (BOM UTF-8).',
      'Ordenação dinâmica por clique nos cabeçalhos de coluna de todas as tabelas da aba Interrupções de Equipamentos (Inoperantes, Matriz Mensal e Histórico Geral).',
      'Centralização dos dados dos cards de métricas e renomeação do card para "Total de Interrupções" no cabeçalho de Interrupções.',
      'Ajuste visual no card "Tempo médio de resposta" da aba BHDigital com fundo branco e contraste aprimorado.',
      'Padronização do cabeçalho de KPIs nos relatórios em PDF do Monitoramento Espacial para "LOCAIS FISCALIZADOS".',
      'Implementação do modal orientativo de instalação PWA para iOS (Safari) com ícone oficial padronizado ao favicon do portal.'
    ]
  },
  {
    version: 'v2.6.0',
    date: '20/08/2026',
    tag: 'Reorganização da Navegação & Controle de Versão Automatizado',
    changes: [
      'Reorganização da ordem oficial do menu: Monitoramento Espacial, Gestão Contratual, Indicadores, Lista de Equipamentos, Relatórios, Interrupções de Equipamentos e BHDigital.',
      'Implementação da rotina automatizada de controle de versão e rastreamento de lançamentos.',
      'Sincronização bidirecional completa da aba BHDigital entre ranking de logradouros e gráficos gerenciais.',
      'Refatoração da aba Gestão Contratual com parser dinâmico resiliente e eliminação de tabelas descontinuadas na origem.',
      'Realocação e estilização contextual do botão "Atualizar Dados" no rodapé.'
    ]
  },
  {
    version: 'v2.5.0',
    date: '12/08/2026',
    tag: 'Ajustes de Tabelas, Legenda, Ficha e Google Analytics',
    changes: [
      'Centralização de colunas específicas nas tabelas das abas Indicadores, Lista de Equipamentos e Resumo.',
      'Autoajuste com quebra de linha na coluna Endereço Completo para perfeita adaptação na tela.',
      'Renomeação de colunas do Ranking TOP 20 Corredores para "Qtd. de Equipamentos" e "Qtd. de Faixas".',
      'Atualização visual da legenda do rodapé com contratos em negrito e melhor espaçamento.',
      'Ocultação de campos sem preenchimento na ficha de detalhes do equipamento.',
      'Integração da tag oficial do Google Analytics (gtag.js) para monitoramento de acessos.'
    ]
  },
  {
    version: 'v2.4.0',
    date: '11/08/2026',
    tag: 'Atualização de Interface e Relatórios',
    changes: [
      'Renomeação do filtro de múltipla seleção para "Seleção de Equipamentos".',
      'Refatoração do botão "Limpar Filtros" mantendo a seleção padrão de contratos 2740/24, 2741/24 e 2742/24.',
      'Otimização do posicionamento e estilo do botão "Atualizar Dados".',
      'Aprimoramento dos relatórios em PDF com ocultação automática de campos e seções sem dados.',
      'Ajustes finos de layout, acessibilidade e responsividade em todas as abas.'
    ]
  },
  {
    version: 'v2.3.0',
    date: '28/07/2026',
    tag: 'Dashboard de Indicadores & Exportação PDF',
    changes: [
      'Implementação do gerador de relatórios executivos em PDF com formatação GEAPI.',
      'Módulos de gráficos de pizza, barras e linha temporal com métricas agregadas.',
      'Inclusão da visão em tabela detalhada com ordenação e busca avançada.'
    ]
  },
  {
    version: 'v2.1.0',
    date: '15/06/2026',
    tag: 'Mapeamento Geográfico & Filtros Dinâmicos',
    changes: [
      'Integração com Leaflet para exibição interativa no mapa de Belo Horizonte.',
      'Filtros por Regional, Bairro, Situação, Condição Operacional e Intervalo de Datas.',
      'Identificação visual por cores de acordo com a Situação do Equipamento.'
    ]
  },
  {
    version: 'v2.0.0',
    date: '02/05/2026',
    tag: 'Lançamento Inicial da Plataforma',
    changes: [
      'Conexão contínua em tempo real com a planilha do Google Sheets.',
      'Módulo de autenticação e proteção por palavra de acesso.',
      'Filtros especiais por contrato e legenda normativa GEAPI.'
    ]
  }
];

export function getCurrentVersion(): VersionRelease {
  return VERSION_HISTORY.find((v) => v.isLatest) || VERSION_HISTORY[0];
}

export function getAllVersions(): VersionRelease[] {
  return VERSION_HISTORY;
}
