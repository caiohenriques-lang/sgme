/**
 * GEAPI — Registro de Objeto (INMETRO) — Google Apps Script (Cliente Cloud Run/SP)
 *
 * Planilha vinculada (já existente):
 * https://docs.google.com/spreadsheets/d/1C3FrkRmuJHdnf9WAejP2U_cHC-tWEKJn-jPjYwdTfGc/edit
 *
 * CONFIGURAÇÃO (Script Properties):
 * Extensões -> Apps Script -> Configurações do projeto -> Propriedades do script:
 * - INMETRO_READER_PREFIX : URL base do serviço Cloud Run (ex.: https://geapi-inmetro-reader-xxxx.a.run.app)
 * - INMETRO_READER_TOKEN  : Mesmo segredo configurado na variável INMETRO_READER_TOKEN do Cloud Run
 *
 * USO (apenas 1 função):
 * Execute `configurarRegistroObjeto()`.
 *
 * O que ela faz automaticamente:
 * 1. Cria a aba `REGISTRO_OBJETO` se ainda não existir (sem alterar nenhuma aba existente).
 * 2. Cria os 7 cabeçalhos (A–G) e inicializa as 6 Portarias oficiais.
 * 3. Consulta `007549/2013` via Cloud Run/SP (Authorization: Bearer <token>).
 * 4. Se HTTP 200 e campos válidos: consulta os outros 5 registros.
 * 5. Preenche a tabela com comparação STATUS ANTERIOR x ATUAL, ALTERADO? e cores.
 * 6. Oculta a aba `REGISTRO_OBJETO` e registra o `gid` exclusivo (NÃO usar 226357776).
 * 7. Instala automaticamente o gatilho semanal (segunda-feira ~08:00, America/Sao_Paulo).
 *
 * Se INMETRO_READER_PREFIX / TOKEN estiverem ausentes ou 007549/2013 falhar:
 * PARA sem instalar o gatilho e registra mensagem clara no Logger.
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
 * FUNÇÃO ÚNICA PRINCIPAL:
 * Prepara e oculta REGISTRO_OBJETO, valida 007549/2013 no Cloud Run/SP,
 * atualiza os 6 registros e instala o gatilho semanal somente após sucesso real.
 */
function configurarRegistroObjeto() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Este script precisa estar vinculado à planilha existente (Extensões -> Apps Script).');
  }

  // 1. Cria (se não existir), estrutura e oculta a aba sem tocar em nenhuma aba existente
  const sheetInfo = prepararAbaOculta_(ss);
  const sheet = sheetInfo.sheet;

  Logger.log('=== ABA REGISTRO_OBJETO PREPARADA ===');
  Logger.log('Criada agora? ' + (sheetInfo.createdNow ? 'SIM' : 'NÃO (já existia)'));
  Logger.log('GID exclusivo (NÃO usar 226357776): ' + sheet.getSheetId());
  Logger.log('URL base da planilha: ' + ss.getUrl());
  Logger.log('Oculta: ' + (sheet.isSheetHidden() ? 'SIM' : 'NÃO'));

  // 2. Valida Script Properties obrigatórias do endpoint brasileiro
  const config = obterConfigCloudRun_();
  if (!config.prefix || !config.token) {
    Logger.log(
      'PARADO: Configure as Propriedades do Script INMETRO_READER_PREFIX e INMETRO_READER_TOKEN antes de continuar.'
    );
    Logger.log('Gatilho semanal NÃO instalado.');
    return;
  }

  // 3. Primeiro teste obrigatório: 007549/2013
  const testNumero = '007549/2013';
  let firstData;
  try {
    firstData = consultarRegistroCloudRun_(testNumero, config);
    Logger.log(
      'OK teste 007549/2013 | Status=' +
        firstData.status +
        ' | Concessão=' +
        firstData.concessao +
        ' | Marca/Modelo=' +
        firstData.marcaModelo.join('; ')
    );
  } catch (err) {
    Logger.log('PARADO: Falha ao consultar 007549/2013 via Cloud Run/SP.');
    Logger.log('Detalhe: ' + (err && err.message ? err.message : String(err)));
    Logger.log('Gatilho semanal NÃO instalado.');
    return;
  }

  // 4. Consulta os outros 5 registros e grava tudo na aba oculta
  atualizarTabela_(sheet, firstData, config);

  // 5. Instala gatilho semanal automaticamente somente após sucesso real
  instalarGatilhoSemanal_();
  Logger.log(
    'CONCLUÍDO: 6 registros atualizados, aba oculta e gatilho semanal instalado (segunda-feira ~08:00 ' +
      TIMEZONE +
      ').'
  );
  Logger.log('GID para publicação CSV: ' + sheet.getSheetId());
}

/**
 * Função acionada semanalmente pelo gatilho instalável.
 */
function atualizarRegistroObjeto() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Planilha ativa não encontrada.');
  }
  const sheet = prepararAbaOculta_(ss).sheet;
  const config = obterConfigCloudRun_();
  if (!config.prefix || !config.token) {
    throw new Error('Propriedades INMETRO_READER_PREFIX / INMETRO_READER_TOKEN não configuradas.');
  }
  atualizarTabela_(sheet, null, config);
}

/* ==================== HELPERS ==================== */

function obterConfigCloudRun_() {
  const props = PropertiesService.getScriptProperties();
  const prefixRaw = String(props.getProperty('INMETRO_READER_PREFIX') || '').trim();
  const token = String(props.getProperty('INMETRO_READER_TOKEN') || '').trim();
  return {
    prefix: prefixRaw.replace(/\/+$/, ''),
    token: token,
  };
}

function consultarRegistroCloudRun_(numero, config) {
  const url = config.prefix + '/registro?numero=' + encodeURIComponent(numero);
  const response = UrlFetchApp.fetch(url, {
    method: 'get',
    muteHttpExceptions: true,
    followRedirects: false,
    headers: {
      Authorization: 'Bearer ' + config.token,
      Accept: 'application/json',
    },
  });

  const code = response.getResponseCode();
  const text = response.getContentText('UTF-8');

  if (code !== 200) {
    throw new Error('HTTP ' + code + ' ao consultar ' + numero + ' no Cloud Run.');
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
    checkedAt: data.checkedAt ? String(data.checkedAt) : '',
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
    const item = i === 0 && firstData ? firstData : consultarRegistroCloudRun_(numero, config);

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
