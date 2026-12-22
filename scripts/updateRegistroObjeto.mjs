import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import * as cheerio from 'cheerio';

export const ALLOWED_INMETRO_HOST = 'registro.inmetro.gov.br';
export const INMETRO_DETALHE_BASE_URL =
  'https://registro.inmetro.gov.br/consulta/detalhe.aspx?pag=1&NumeroRegistro=';

export const MONITORED_REGISTROS = [
  '007549/2013',
  '009561/2014',
  '006306/2017',
  '003527/2014',
  '010129/2013',
  '009846/2019',
];

const REQUEST_TIMEOUT_MS = 20000;
const MAX_REDIRECTS = 5;
const OUTPUT_DIR = path.resolve(process.cwd(), 'public', 'data');
const OUTPUT_FILE = path.resolve(OUTPUT_DIR, 'registro-objeto.json');

function ensureSafeOutputPath(targetPath) {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(OUTPUT_DIR + path.sep)) {
    throw new Error('Caminho de saída inválido.');
  }
  return resolved;
}

export function buildInmetroRegistroUrl(numero) {
  return `${INMETRO_DETALHE_BASE_URL}${numero}`;
}

function normalizeText(raw) {
  return String(raw || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKey(raw) {
  return normalizeText(raw)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[:*]+$/g, '')
    .trim();
}

function isPlaceholderValue(raw) {
  const key = normalizeKey(raw);
  return (
    !key ||
    key === '-' ||
    key === '—' ||
    key === '–' ||
    key === 'n/a' ||
    key === 'na' ||
    key === 'nao aplicavel' ||
    key === 'não aplicável' ||
    key === 'nao cadastrado' ||
    key === 'não cadastrado' ||
    key === 'nao informado' ||
    key === 'não informado' ||
    key === 'nao consta' ||
    key === 'sem informacao' ||
    key === 'sem registro' ||
    key === 'null'
  );
}

function decodeHtmlBuffer(buffer, contentType = '') {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('iso-8859-1') || ct.includes('latin1') || ct.includes('windows-1252')) {
    return new TextDecoder('iso-8859-1').decode(buffer);
  }
  const head = new TextDecoder('latin1').decode(buffer.slice(0, 1024)).toLowerCase();
  if (head.includes('charset=iso-8859-1') || head.includes('charset=windows-1252')) {
    return new TextDecoder('iso-8859-1').decode(buffer);
  }
  return new TextDecoder('utf-8').decode(buffer);
}

function addUniqueItem(list, seen, candidate) {
  const clean = normalizeText(candidate)
    .replace(/^[,;/\-\s]+|[,;/\-\s]+$/g, '')
    .trim();
  if (isPlaceholderValue(clean) || clean.length < 2 || clean.length > 140) {
    return;
  }
  const dedupKey = normalizeKey(clean).replace(/[\s\-_]+/g, ' ');
  if (seen.has(dedupKey)) return;
  seen.add(dedupKey);
  list.push(clean);
}

function splitCandidateModels(rawValue) {
  const clean = normalizeText(rawValue);
  if (isPlaceholderValue(clean)) return [];

  // Preserve compound codes like "PUMATRONIX/ITSCAMPRO-NM1" (no spaces around "/")
  return clean
    .split(/\s*(?:\||;|\r?\n|\s+\/\s+)\s*/)
    .map((part) => part.trim())
    .filter((part) => !isPlaceholderValue(part));
}

function extractModelFromFamilia(familiaRaw) {
  const clean = normalizeText(familiaRaw);
  if (isPlaceholderValue(clean)) return [];

  // Examples:
  // "Marca: Perkons Modelo: SmartPK ProD" -> ["SmartPK ProD"]
  // "BRI 7000" -> ["BRI 7000"]
  const modeloMatch = clean.match(/modelo\s*:\s*([^;|]+)$/i);
  if (modeloMatch && modeloMatch[1]) {
    return splitCandidateModels(modeloMatch[1]);
  }

  return splitCandidateModels(clean);
}

function extractLabelValuesFromScope($, rootEl) {
  const pairs = [];

  // 1) Table rows (th/td or td/td)
  $(rootEl)
    .find('tr')
    .each((_, tr) => {
      const cells = $(tr).children('th, td');
      if (cells.length >= 2) {
        const label = normalizeText($(cells[0]).text());
        const value = normalizeText($(cells[1]).text());
        if (label && value) {
          pairs.push({ label, value });
        }
      }
    });

  // 2) Definition lists (dt/dd)
  $(rootEl)
    .find('dt')
    .each((_, dt) => {
      const dd = $(dt).next('dd');
      if (dd.length > 0) {
        const label = normalizeText($(dt).text());
        const value = normalizeText(dd.text());
        if (label && value) {
          pairs.push({ label, value });
        }
      }
    });

  // 3) Label / strong / b / span immediately followed by sibling value element
  $(rootEl)
    .find('label, strong, b, span, div, p')
    .each((_, el) => {
      const $el = $(el);
      if ($el.children('table, tr, div').length > 0) return;
      const label = normalizeText($el.text());
      if (!label || label.length > 60) return;
      const next = $el.next('span, div, p, td');
      if (next.length > 0 && next.children('table').length === 0) {
        const value = normalizeText(next.text());
        if (value && value !== label && value.length <= 240) {
          pairs.push({ label, value });
        }
      }
    });

  return pairs;
}

function findValueByLabels(pairs, matchers) {
  for (const matcher of matchers) {
    for (const pair of pairs) {
      const key = normalizeKey(pair.label);
      if (matcher.test(key) && !isPlaceholderValue(pair.value)) {
        return pair.value;
      }
    }
  }
  return null;
}

function findDetailsScope($, numero) {
  // Prefer the section/container explicitly titled "Detalhes do Registro XXXXX/XXXX"
  const headingCandidates = $('h1, h2, h3, h4, legend, div, span').filter((_, el) => {
    const txt = normalizeKey($(el).text());
    return txt.includes('detalhes do registro') && txt.includes(numero.toLowerCase()) && txt.length < 120;
  });

  if (headingCandidates.length > 0) {
    const heading = headingCandidates.first();
    const container = heading.closest('fieldset, section, form, .panel, .card, .box, .container, div');
    if (container.length > 0 && container.text().length > 40) {
      return container;
    }
  }

  return $.root();
}

function extractModelsFromHistory($) {
  const models = [];
  const seen = new Set();

  $('table').each((_, table) => {
    const rows = $(table).find('tr');
    if (rows.length < 2) return;

    // Identify header row containing Data + (Alteração / Marca / Modelo / Descrição)
    let headerIdx = -1;
    let colIndices = { data: -1, alteracao: -1, marca: -1, modelo: -1, descricao: -1 };

    rows.each((idx, row) => {
      if (headerIdx !== -1) return;
      const cells = $(row).children('th, td');
      if (cells.length < 3) return;

      const candidate = { data: -1, alteracao: -1, marca: -1, modelo: -1, descricao: -1 };
      cells.each((cIdx, cell) => {
        const key = normalizeKey($(cell).text());
        if (key === 'data' || key.startsWith('data ')) candidate.data = cIdx;
        else if (key.includes('alteracao')) candidate.alteracao = cIdx;
        else if (key === 'marca' || key.includes('marca/modelo') || key.includes('marca / modelo')) candidate.marca = cIdx;
        else if (key === 'modelo' || key.includes('modelo')) candidate.modelo = cIdx;
        else if (key.includes('descricao') || key.includes('observacao')) candidate.descricao = cIdx;
      });

      if (candidate.data !== -1 && (candidate.modelo !== -1 || candidate.marca !== -1 || candidate.alteracao !== -1)) {
        headerIdx = idx;
        colIndices = candidate;
      }
    });

    if (headerIdx === -1) return;

    rows.slice(headerIdx + 1).each((_, row) => {
      const cells = $(row).children('td');
      if (cells.length < 2) return;

      const getCellText = (colIdx) =>
        colIdx >= 0 && colIdx < cells.length ? normalizeText($(cells[colIdx]).text()) : '';

      const rawModelo = getCellText(colIndices.modelo);
      const rawDescricao = getCellText(colIndices.descricao);

      if (!isPlaceholderValue(rawModelo)) {
        for (const part of splitCandidateModels(rawModelo)) {
          addUniqueItem(models, seen, part);
        }
        return;
      }

      // Fallback when Modelo column is empty: look for explicit "Modelo:" or "Marca/Modelo:" inside Descrição
      if (!isPlaceholderValue(rawDescricao)) {
        const descMatches = rawDescricao.matchAll(/(?:marca\s*\/\s*modelo|modelo)\s*:\s*([^.;\n|]{2,120})/gi);
        for (const m of descMatches) {
          for (const part of splitCandidateModels(m[1])) {
            addUniqueItem(models, seen, part);
          }
        }
      }
    });
  });

  return models;
}

/**
 * Parses an official INMETRO detail HTML page extracting strictly:
 * - status (from Detalhes do Registro)
 * - concessao (from Detalhes do Registro)
 * - marcaModelo (string[] from Nome de Família + Histórico when applicable)
 * Intentionally does NOT extract or return Empresa.
 */
export function parseInmetroRegistroHtml(numero, html) {
  const $ = cheerio.load(html);
  $('script, style, noscript').remove();

  // Extract Status and Concessão strictly from "Detalhes do Registro"
  const detailsScope = findDetailsScope($, numero);
  const detailsPairs = extractLabelValuesFromScope($, detailsScope);
  const allPairs = detailsScope.is($.root())
    ? detailsPairs
    : [...detailsPairs, ...extractLabelValuesFromScope($, $.root())];

  // Fallback pairs from plain text strictly around "Detalhes do Registro"
  const detailsText = normalizeText(detailsScope.text());

  let status = findValueByLabels(detailsPairs, [/^status$/, /^status\s+do\s+registro$/, /^situacao$/, /^situacao\s+do\s+registro$/]);
  if (!status) {
    status = findValueByLabels(allPairs, [/^status$/, /^status\s+do\s+registro$/, /^situacao$/, /^situacao\s+do\s+registro$/]);
  }
  if (!status) {
    const statusMatch = detailsText.match(
      /(?:Status|Situa[cç][aã]o)(?:\s+do\s+Registro)?\s*[:\-]?\s*(Ativo|Inativo|Exclu[ií]do|Cancelado|Revogado|Suspenso|Vencido|Em\s+an[aá]lise|Pendente|Indeferido|Deferido|Encerrado)\b/i
    );
    if (statusMatch && statusMatch[1]) {
      status = normalizeText(statusMatch[1]);
    }
  }

  let concessao = findValueByLabels(detailsPairs, [/^concessao$/, /^data\s+de\s+concessao$/, /^data\s+da\s+concessao$/]);
  if (!concessao) {
    concessao = findValueByLabels(allPairs, [/^concessao$/, /^data\s+de\s+concessao$/, /^data\s+da\s+concessao$/]);
  }
  if (concessao) {
    const dateMatch = concessao.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
    if (dateMatch) concessao = dateMatch[1];
  } else {
    const concMatch = detailsText.match(/Concess[aã]o\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4})/i);
    if (concMatch && concMatch[1]) {
      concessao = concMatch[1];
    }
  }

  // Extract Marca/Modelo: start with Nome de Família; also enrich / fall back using Histórico
  const familiaRaw =
    findValueByLabels(detailsPairs, [/^nome\s+de\s+familia$/, /^nome\s+da\s+familia$/]) ||
    findValueByLabels(allPairs, [/^nome\s+de\s+familia$/, /^nome\s+da\s+familia$/]);

  const marcaModelo = [];
  const seenModels = new Set();

  if (familiaRaw && !isPlaceholderValue(familiaRaw)) {
    for (const part of extractModelFromFamilia(familiaRaw)) {
      addUniqueItem(marcaModelo, seenModels, part);
    }
  }

  const historyModels = extractModelsFromHistory($);
  for (const model of historyModels) {
    addUniqueItem(marcaModelo, seenModels, model);
  }

  // If neither Nome de Família nor Histórico table yielded models, check explicit Marca/Modelo label
  if (marcaModelo.length === 0) {
    const fallbackLabel =
      findValueByLabels(detailsPairs, [/^marca\s*\/\s*modelo$/, /^modelo$/]) ||
      findValueByLabels(allPairs, [/^marca\s*\/\s*modelo$/, /^modelo$/]);
    if (fallbackLabel && !isPlaceholderValue(fallbackLabel)) {
      for (const part of splitCandidateModels(fallbackLabel)) {
        addUniqueItem(marcaModelo, seenModels, part);
      }
    }
  }

  if (!status || !concessao) {
    throw new Error(
      `Campos obrigatórios ausentes para ${numero} (status=${status || 'vazio'}, concessao=${concessao || 'vazio'}).`
    );
  }

  return {
    numeroRegistro: numero,
    status,
    concessao,
    marcaModelo,
    url: buildInmetroRegistroUrl(numero),
  };
}

async function fetchInmetroHtml(targetUrl, redirectsLeft = MAX_REDIRECTS) {
  const parsed = new URL(targetUrl);
  if (parsed.protocol !== 'https:' || parsed.hostname !== ALLOWED_INMETRO_HOST) {
    throw new Error('URL não permitida para coleta.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location || redirectsLeft <= 0) {
        throw new Error(`Redirecionamento inválido (HTTP ${res.status}).`);
      }
      const nextUrl = new URL(location, parsed).toString();
      return fetchInmetroHtml(nextUrl, redirectsLeft - 1);
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ao acessar ${parsed.pathname}${parsed.search}`);
    }

    const arrayBuf = await res.arrayBuffer();
    return decodeHtmlBuffer(Buffer.from(arrayBuf), res.headers.get('content-type') || '');
  } finally {
    clearTimeout(timer);
  }
}

function loadExistingJson(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function runCollector() {
  const safePath = ensureSafeOutputPath(OUTPUT_FILE);
  const records = [];

  for (const numero of MONITORED_REGISTROS) {
    const url = buildInmetroRegistroUrl(numero);
    const startedAt = Date.now();
    console.log(`[INMETRO] Consultando ${numero}...`);
    const html = await fetchInmetroHtml(url);
    const parsed = parseInmetroRegistroHtml(numero, html);
    records.push(parsed);
    console.log(
      `[INMETRO] OK ${numero} (${Date.now() - startedAt}ms): status="${parsed.status}", concessao="${parsed.concessao}", marcaModelo=${JSON.stringify(parsed.marcaModelo)}`
    );
  }

  const existing = loadExistingJson(safePath);
  const recordsChanged =
    !existing ||
    !Array.isArray(existing.records) ||
    JSON.stringify(existing.records) !== JSON.stringify(records);

  if (!recordsChanged) {
    console.log('[INMETRO] Nenhuma alteração real detectada nos 6 registros. JSON mantido intacto.');
    return { updated: false, records };
  }

  const payload = {
    checkedAt: new Date().toISOString(),
    records,
  };

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const tmpPath = ensureSafeOutputPath(`${OUTPUT_FILE}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2) + '\n', 'utf-8');
  fs.renameSync(tmpPath, safePath);

  console.log(`[INMETRO] Arquivo atualizado com sucesso: public/data/registro-objeto.json (${records.length} registros).`);
  return { updated: true, payload };
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  runCollector().catch((err) => {
    console.error('[INMETRO] Falha na coleta:', err?.message || err);
    process.exit(1);
  });
}
