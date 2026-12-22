/**
 * GEAPI — Registro de Objeto (INMETRO) — Google Apps Script Consolidado
 *
 * Planilha vinculada (já existente):
 * https://docs.google.com/spreadsheets/d/1C3FrkRmuJHdnf9WAejP2U_cHC-tWEKJn-jPjYwdTfGc/edit
 *
 * FLUXO:
 * INMETRO -> ponte externa simples de leitura -> Google Apps Script
 *         -> aba oculta REGISTRO_OBJETO -> Portal GEAPI lê CSV dessa aba
 *
 * PROPRIEDADES DO SCRIPT (Extensões -> Apps Script -> Configurações do projeto):
 * - REGISTRO_OBJETO_API_URL   (obrigatória): URL base da ponte externa de leitura
 *   Ex.: https://sua-ponte-externa.exemplo.br
 * - REGISTRO_OBJETO_API_TOKEN (opcional): Token Bearer, se a ponte exigir autenticação
 *
 * COMO USAR (apenas 1 função):
 * Execute `configurarRegistroObjeto()`.
 *
 * O que ela faz automaticamente:
 * 1. Verifica/cria a aba `REGISTRO_OBJETO` (sem alterar nenhuma aba existente).
 * 2. Cria os 7 cabeçalhos (A–G) e inicializa as 6 Portarias oficiais.
 * 3. Consulta a ponte externa configurada em REGISTRO_OBJETO_API_URL.
 *    (O Apps Script NÃO acessa mais registro.inmetro.gov.br diretamente.)
 * 4. Preenche os 6 registros com comparação STATUS ANTERIOR x ATUAL, ALTERADO? e cores.
 * 5. Oculta a aba `REGISTRO_OBJETO`.
 * 6. Instala gatilho semanal (segunda-feira ~08:00, America/Sao_Paulo) SOMENTE após sucesso.
 * 7. Registra no Logger o `gid` exclusivo da aba (NÃO usar 226357776).
 *
 * Formato JSON esperado da ponte externa (GET {API_URL}/registro?numero={PORTARIA}):
 * {
 *   "numeroRegistro": "007549/2013",
 *   "status": "Ativo",
 *   "concessao": "10/09/2013",
 *   "marcaModelo": ["Consilux Speed Control II", "CSC-II", "CSC IV"]
 * }
 */

const SHEET_NAME = 'REGISTRO_OBJETO';
const TIMEZONE = 'America/Sao_Paulo';

const MONITORED_REGISTROS = [
  '007549/2013',
  '009561/2014',
  '006306/2017',
  '003527/2014',
  '010129/2013',
  '009846/2019',
];

const SHEET_HEADERS = [
  'PORTARIA',
  'STATUS',
  'CONCESSÃO',
  'MARCA/MODELO',
  'ÚLTIMA VERIFICAÇÃO',
  'STATUS ANTERIOR',
  'ALTERADO?',
];

/**
 * FUNÇÃO PRINCIPAL ÚNICA:
 * Prepara e oculta REGISTRO_OBJETO, consulta a ponte externa para os 6 registros,
 * atualiza a aba, registra o gid e instala o gatilho semanal somente após sucesso real.
 */
function configurarRegistroObjeto() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Este script precisa estar vinculado à planilha existente (Extensões -> Apps Script).');
  }

  // 1. Verifica/cria, inicializa cabeçalhos + 6 Portarias e oculta a aba
  const sheetInfo = prepararAbaOculta_(ss);
  const sheet = sheetInfo.sheet;

  Logger.log('=== ABA REGISTRO_OBJETO PREPARADA ===');
  Logger.log('Criada agora? ' + (sheetInfo.createdNow ? 'SIM' : 'NÃO (já existia)'));
  Logger.log('GID exclusivo (NÃO usar 226357776): ' + sheet.getSheetId());
  Logger.log('URL base da planilha: ' + ss.getUrl());
  Logger.log('Oculta: ' + (sheet.isSheetHidden() ? 'SIM' : 'NÃO'));

  // 2. Valida configuração da ponte externa
  const config = obterConfigPonte_();
  if (!config.apiUrl) {
    Logger.log(
      'PARADO: Configure a Propriedade do Script REGISTRO_OBJETO_API_URL antes de continuar.'
    );
    Logger.log('Gatilho semanal NÃO instalado.');
    return;
  }

  // 3. Consulta primeiro 007549/2013 via ponte externa
  const testNumero = '007549/2013';
  let firstData;
  try {
    firstData = consultarPonteExterna_(testNumero, config);
    Logger.log(
      'OK teste ' +
        testNumero +
        ' | Status=' +
        firstData.status +
        ' | Concessão=' +
        firstData.concessao +
        ' | Marca/Modelo=' +
        firstData.marcaModelo.join('; ')
    );
  } catch (err) {
    Logger.log('PARADO: Falha ao consultar ' + testNumero + ' pela ponte externa.');
    Logger.log('Detalhe: ' + (err && err.message ? err.message : String(err)));
    Logger.log('Gatilho semanal NÃO instalado.');
    return;
  }

  // 4. Consulta os outros 5 registros e atualiza a planilha
  atualizarTabela_(sheet, firstData, config);

  // 5. Instala gatilho semanal somente após sucesso real
  instalarGatilhoSemanal_();
  Logger.log(
    'CONCLUÍDO: 6 registros atualizados, aba oculta e gatilho semanal instalado (segunda-feira ~08:00 ' +
      TIMEZONE +
      ').'
  );
  Logger.log('GID para publicação CSV: ' + sheet.getSheetId());
}

/**
 * Função acionada pelo gatilho semanal toda segunda-feira ~08:00 (America/Sao_Paulo).
 */
function atualizarRegistroObjeto() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Planilha ativa não encontrada.');
  }
  const sheet = prepararAbaOculta_(ss).sheet;
  const config = obterConfigPonte_();
  if (!config.apiUrl) {
    throw new Error('Propriedade REGISTRO_OBJETO_API_URL não configurada.');
  }
  atualizarTabela_(sheet, null, config);
}

/* ==================== HELPERS ==================== */

function obterConfigPonte_() {
  const props = PropertiesService.getScriptProperties();
  const apiUrlRaw = String(props.getProperty('REGISTRO_OBJETO_API_URL') || '').trim();
  const apiToken = String(props.getProperty('REGISTRO_OBJETO_API_TOKEN') || '').trim();
  return {
    apiUrl: apiUrlRaw.replace(/\/+$/, ''),
    apiToken: apiToken,
  };
}

function consultarPonteExterna_(numero, config) {
  const endpoint = config.apiUrl + '/registro?numero=' + encodeURIComponent(numero);
  const headers = { Accept: 'application/json' };
  if (config.apiToken) {
    headers.Authorization = 'Bearer ' + config.apiToken;
  }

  const response = UrlFetchApp.fetch(endpoint, {
    method: 'get',
    muteHttpExceptions: true,
    followRedirects: false,
    headers: headers,
  });

  const code = response.getResponseCode();
  const text = response.getContentText('UTF-8');

  if (code !== 200) {
    throw new Error('HTTP ' + code + ' ao consultar ' + numero + ' na ponte externa.');
  }

  const data = JSON.parse(text);
  if (!data || !data.status || !data.concessao) {
    throw new Error('Resposta JSON incompleta para ' + numero + '.');
  }

  return {
    numeroRegistro: String(data.numeroRegistro || numero),
    status: String(data.status).trim(),
    concessao: String(data.concessao).trim(),
    marcaModelo: Array.isArray(data.marcaModelo)
      ? data.marcaModelo.map(function (m) { return String(m || '').trim(); }).filter(Boolean)
      : [],
  };
}

function prepararAbaOculta_(ss) {
  let sheet = ss.getSheetByName(SHEET_NAME);
  let createdNow = false;

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    createdNow = true;
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setValues([SHEET_HEADERS]).setFontWeight('bold');
    const neutralRows = MONITORED_REGISTROS.map(function (numero) {
      return [numero, '—', '—', '—', '', '', 'NÃO'];
    });
    sheet.getRange(2, 1, neutralRows.length, SHEET_HEADERS.length).setValues(neutralRows);
    sheet.autoResizeColumns(1, SHEET_HEADERS.length);
  }

  if (!sheet.isSheetHidden()) {
    sheet.hideSheet();
  }

  return { sheet: sheet, createdNow: createdNow };
}

function atualizarTabela_(sheet, firstData, config) {
  const existingMap = readExistingStatusMap_(sheet);
  const checkedAtStr = Utilities.formatDate(new Date(), TIMEZONE, 'dd/MM/yyyy HH:mm:ss');
  const rows = [];
  const statusList = [];

  for (let i = 0; i < MONITORED_REGISTROS.length; i++) {
    const numero = MONITORED_REGISTROS[i];
    const prevStatus = existingMap[numero] || '';
    const item = i === 0 && firstData ? firstData : consultarPonteExterna_(numero, config);

    const isFirstRunForRow = !prevStatus || prevStatus === '—' || prevStatus === '-';
    const changed = !isFirstRunForRow && normalizeKey_(prevStatus) !== normalizeKey_(item.status);

    rows.push([
      numero,
      item.status,
      item.concessao,
      item.marcaModelo.join('; '),
      checkedAtStr,
      isFirstRunForRow ? '' : prevStatus,
      isFirstRunForRow ? 'NÃO' : changed ? 'SIM' : 'NÃO',
    ]);
    statusList.push(item.status);

    Logger.log(
      'OK ' +
        numero +
        ' | Status=' +
        item.status +
        ' | Concessão=' +
        item.concessao +
        ' | Marca/Modelo=' +
        item.marcaModelo.join('; ') +
        ' | Alterado=' +
        (changed ? 'SIM' : 'NÃO')
    );
  }

  sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setValues([SHEET_HEADERS]).setFontWeight('bold');
  sheet.getRange(2, 1, rows.length, SHEET_HEADERS.length).setValues(rows);
  applyStatusColors_(sheet, statusList);
  sheet.autoResizeColumns(1, SHEET_HEADERS.length);

  if (!sheet.isSheetHidden()) {
    sheet.hideSheet();
  }
}

function instalarGatilhoSemanal_() {
  const handlerName = 'atualizarRegistroObjeto';
  const existing = ScriptApp.getProjectTriggers();
  for (let i = 0; i < existing.length; i++) {
    if (existing[i].getHandlerFunction() === handlerName) {
      ScriptApp.deleteTrigger(existing[i]);
    }
  }
  ScriptApp.newTrigger(handlerName)
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(8)
    .inTimezone(TIMEZONE)
    .create();
}

function readExistingStatusMap_(sheet) {
  const map = {};
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return map;

  const values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  for (let i = 0; i < values.length; i++) {
    const portaria = String(values[i][0] || '').trim();
    const status = String(values[i][1] || '').trim();
    if (portaria) map[portaria] = status;
  }
  return map;
}

function applyStatusColors_(sheet, statusList) {
  for (let i = 0; i < statusList.length; i++) {
    const cell = sheet.getRange(i + 2, 2);
    const norm = normalizeKey_(statusList[i]);
    if (
      norm.indexOf('inativo') !== -1 ||
      norm.indexOf('excluido') !== -1 ||
      norm.indexOf('cancelado') !== -1 ||
      norm.indexOf('revogado') !== -1
    ) {
      cell.setBackground('#fee2e2').setFontColor('#991b1b');
    } else if (norm === 'ativo' || (norm.indexOf('ativo') !== -1 && norm.indexOf('inativo') === -1)) {
      cell.setBackground('#dcfce7').setFontColor('#166534');
    } else {
      cell.setBackground('#fef3c7').setFontColor('#92400e');
    }
  }
}

function normalizeKey_(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
