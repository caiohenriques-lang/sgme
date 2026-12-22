import http from 'http';
import crypto from 'crypto';
import { pathToFileURL } from 'url';

const PORT = Number(process.env.PORT || 8080);
const REGION = process.env.CLOUD_RUN_REGION || 'southamerica-east1';
const ALLOWED_HOST = 'registro.inmetro.gov.br';
const INMETRO_BASE_URL =
  'https://registro.inmetro.gov.br/consulta/detalhe.aspx?pag=1&NumeroRegistro=';
const FETCH_TIMEOUT_MS = 18000;
const MAX_REDIRECTS = 5;

export const ALLOWED_REGISTROS = new Set([
  '007549/2013',
  '009561/2014',
  '006306/2017',
  '003527/2014',
  '010129/2013',
  '009846/2019',
]);

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function isAuthorized(req) {
  const expected = String(process.env.INMETRO_READER_TOKEN || '').trim();
  if (!expected) {
    return { configured: false, ok: false };
  }
  const authHeader = String(req.headers.authorization || '');
  const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    return { configured: true, ok: false };
  }
  return { configured: true, ok: crypto.timingSafeEqual(a, b) };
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

function decodeEntities(input) {
  return String(input || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    });
}

function normalizeText(raw) {
  return String(raw || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(raw) {
  return normalizeText(decodeEntities(String(raw || '').replace(/<[^>]+>/g, ' ')));
}

function normalizeKey(raw) {
  return normalizeText(raw)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[:*]+$/g, '')
    .trim();
}

function isPlaceholder(raw) {
  const k = normalizeKey(raw);
  return (
    !k ||
    k === '-' ||
    k === '—' ||
    k === '–' ||
    k === 'n/a' ||
    k === 'na' ||
    k === 'nao aplicavel' ||
    k === 'nao cadastrado' ||
    k === 'nao informado' ||
    k === 'nao consta' ||
    k === 'sem informacao'
  );
}

function looksLikeInfractionDescription(raw) {
  const k = normalizeKey(raw);
  return (
    k.includes('infracao') ||
    k.includes('excesso de velocidade') ||
    k.includes('avanco de sinal') ||
    k.includes('parada sobre a faixa') ||
    k.includes('conversao proibida') ||
    k.includes('faixa exclusiva') ||
    k.includes('velocidade maxima')
  );
}

function splitModels(raw) {
  return normalizeText(raw)
    .split(/\s*(?:\||;|\r?\n|\s+\/\s+)\s*/)
    .map((s) => s.trim())
    .filter((s) => !isPlaceholder(s) && !looksLikeInfractionDescription(s));
}

function addUnique(list, seen, candidate) {
  const clean = normalizeText(candidate).replace(/^[,;/\-\s]+|[,;/\-\s]+$/g, '');
  if (
    isPlaceholder(clean) ||
    looksLikeInfractionDescription(clean) ||
    clean.length < 2 ||
    clean.length > 140
  ) {
    return;
  }
  const dedupKey = normalizeKey(clean).replace(/[\s\-_]+/g, ' ');
  if (seen.has(dedupKey)) return;
  seen.add(dedupKey);
  list.push(clean);
}

function extractLabelValuePairs(html) {
  const pairs = [];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowMatch;
  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const cells = [];
    const cellRegex = /<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi;
    let cellMatch;
    while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
      cells.push(stripTags(cellMatch[1]));
    }
    if (cells.length >= 2 && cells[0] && cells[1]) {
      pairs.push({ label: cells[0], value: cells[1] });
    }
  }

  const spanRegex =
    /<(?:label|strong|b|span)[^>]*>([\s\S]{1,100}?)<\/(?:label|strong|b|span)>\s*(?::)?\s*<(?:span|div|p|td)[^>]*>([\s\S]{1,300}?)<\/(?:span|div|p|td)>/gi;
  let spMatch;
  while ((spMatch = spanRegex.exec(html)) !== null) {
    const label = stripTags(spMatch[1]);
    const value = stripTags(spMatch[2]);
    if (label && value && label !== value && label.length <= 60 && value.length <= 240) {
      pairs.push({ label, value });
    }
  }

  return pairs;
}

function findLabelValue(pairs, matchers) {
  for (const matcher of matchers) {
    for (const pair of pairs) {
      if (matcher.test(normalizeKey(pair.label)) && !isPlaceholder(pair.value)) {
        return pair.value;
      }
    }
  }
  return null;
}

function extractModelFromFamilia(raw) {
  const clean = normalizeText(raw);
  if (isPlaceholder(clean)) return [];
  const modeloMatch = clean.match(/modelo\s*:\s*([^;|]+)$/i);
  if (modeloMatch && modeloMatch[1]) {
    return splitModels(modeloMatch[1]);
  }
  return splitModels(clean);
}

function extractModelsFromHistory(html) {
  const models = [];
  const seen = new Set();
  const tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi;
  let tableMatch;

  while ((tableMatch = tableRegex.exec(html)) !== null) {
    const rows = [];
    const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let rowMatch;
    while ((rowMatch = rowRegex.exec(tableMatch[1])) !== null) {
      const cells = [];
      const cellRegex = /<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi;
      let cellMatch;
      while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
        cells.push(stripTags(cellMatch[1]));
      }
      if (cells.length >= 2) rows.push(cells);
    }

    if (rows.length < 2) continue;

    let headerIdx = -1;
    let modeloCol = -1;
    let descCol = -1;

    for (let r = 0; r < rows.length; r++) {
      let d = -1;
      let m = -1;
      let ds = -1;
      for (let c = 0; c < rows[r].length; c++) {
        const k = normalizeKey(rows[r][c]);
        if (k === 'data' || k.startsWith('data ')) d = c;
        else if (k === 'modelo' || k.includes('modelo')) m = c;
        else if (k.includes('descricao') || k.includes('observacao')) ds = c;
      }
      if (d !== -1 && (m !== -1 || ds !== -1)) {
        headerIdx = r;
        modeloCol = m;
        descCol = ds;
        break;
      }
    }

    if (headerIdx === -1) continue;

    for (let r = headerIdx + 1; r < rows.length; r++) {
      const row = rows[r];
      const rawModelo = modeloCol >= 0 && modeloCol < row.length ? row[modeloCol] : '';
      const rawDesc = descCol >= 0 && descCol < row.length ? row[descCol] : '';

      if (rawModelo && !isPlaceholder(rawModelo) && !looksLikeInfractionDescription(rawModelo)) {
        for (const part of splitModels(rawModelo)) {
          addUnique(models, seen, part);
        }
      } else if (rawDesc && !isPlaceholder(rawDesc)) {
        const descMatches = rawDesc.matchAll(/(?:marca\s*\/\s*modelo|modelo)\s*:\s*([^.;\n|]{2,120})/gi);
        for (const mm of descMatches) {
          for (const part of splitModels(mm[1])) {
            addUnique(models, seen, part);
          }
        }
      }
    }
  }

  return models;
}

export function parseInmetroHtml(numero, html) {
  const cleaned = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const pairs = extractLabelValuePairs(cleaned);
  const plain = stripTags(cleaned);

  // STATUS extraído diretamente (nunca inferido pelo histórico)
  let status = findLabelValue(pairs, [
    /^status$/,
    /^status\s+do\s+registro$/,
    /^situacao$/,
    /^situacao\s+do\s+registro$/,
  ]);
  if (!status) {
    const statusMatch = plain.match(
      /(?:Status|Situa[cç][aã]o)(?:\s+do\s+Registro)?\s*[:\-]?\s*(Ativo|Inativo|Exclu[ií]do|Cancelado|Revogado|Suspenso|Vencido|Em\s+an[aá]lise|Pendente|Indeferido|Deferido|Encerrado)\b/i
    );
    if (statusMatch && statusMatch[1]) {
      status = normalizeText(statusMatch[1]);
    }
  }

  // CONCESSÃO no formato original DD/MM/AAAA
  let concessao = findLabelValue(pairs, [
    /^concessao$/,
    /^data\s+de\s+concessao$/,
    /^data\s+da\s+concessao$/,
  ]);
  if (concessao) {
    const dtMatch = concessao.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
    if (dtMatch) concessao = dtMatch[1];
  } else {
    const dtFallback = plain.match(/Concess[aã]o\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4})/i);
    if (dtFallback && dtFallback[1]) concessao = dtFallback[1];
  }

  // MARCA/MODELO: Nome de Família + Histórico (deduplicado, sem Empresa)
  const familiaRaw = findLabelValue(pairs, [/^nome\s+de\s+familia$/, /^nome\s+da\s+familia$/]);
  const marcaModelo = [];
  const seen = new Set();

  if (familiaRaw && !isPlaceholder(familiaRaw)) {
    for (const part of extractModelFromFamilia(familiaRaw)) {
      addUnique(marcaModelo, seen, part);
    }
  }

  for (const model of extractModelsFromHistory(cleaned)) {
    addUnique(marcaModelo, seen, model);
  }

  if (marcaModelo.length === 0) {
    const fallback = findLabelValue(pairs, [/^marca\s*\/\s*modelo$/, /^modelo$/]);
    if (fallback && !isPlaceholder(fallback)) {
      for (const part of splitModels(fallback)) {
        addUnique(marcaModelo, seen, part);
      }
    }
  }

  if (!status || !concessao) {
    const err = new Error('Campos obrigatórios não encontrados na resposta oficial.');
    err.code = 'PARSE_ERROR';
    throw err;
  }

  return {
    numeroRegistro: numero,
    status,
    concessao,
    marcaModelo,
    checkedAt: new Date().toISOString(),
  };
}

async function fetchOfficialInmetroHtml(targetUrl, redirectsLeft = MAX_REDIRECTS) {
  const parsed = new URL(targetUrl);
  if (parsed.protocol !== 'https:' || parsed.hostname !== ALLOWED_HOST) {
    const err = new Error('Host não permitido.');
    err.code = 'INVALID_HOST';
    throw err;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location || redirectsLeft <= 0) {
        const err = new Error('Redirecionamento inválido.');
        err.code = 'BAD_REDIRECT';
        throw err;
      }
      const nextUrl = new URL(location, parsed).toString();
      return fetchOfficialInmetroHtml(nextUrl, redirectsLeft - 1);
    }

    if (!res.ok) {
      const err = new Error(`Resposta HTTP ${res.status} do INMETRO.`);
      err.code = `HTTP_${res.status}`;
      err.httpStatus = res.status;
      throw err;
    }

    const buf = Buffer.from(await res.arrayBuffer());
    return decodeHtmlBuffer(buf, res.headers.get('content-type') || '');
  } finally {
    clearTimeout(timer);
  }
}

function extractRequestedNumero(reqUrl) {
  // Supports both GET /registro?numero=007549/2013 and GET /registro/007549%2F2013
  if (reqUrl.pathname === '/registro') {
    return (reqUrl.searchParams.get('numero') || '').trim();
  }
  if (reqUrl.pathname.startsWith('/registro/')) {
    const rawSegment = reqUrl.pathname.slice('/registro/'.length);
    try {
      return decodeURIComponent(rawSegment).trim();
    } catch {
      return '';
    }
  }
  return null;
}

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return sendJson(res, 405, { error: 'Método não permitido.' });
      }

      const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

      // Healthcheck sem consultar o INMETRO
      if (reqUrl.pathname === '/health') {
        return sendJson(res, 200, { ok: true, region: REGION });
      }

      const numero = extractRequestedNumero(reqUrl);
      if (numero === null) {
        return sendJson(res, 404, { error: 'Rota não encontrada.' });
      }

      // Proteção por segredo Bearer (INMETRO_READER_TOKEN)
      const auth = isAuthorized(req);
      if (!auth.configured) {
        return sendJson(res, 503, { error: 'Serviço sem token configurado.' });
      }
      if (!auth.ok) {
        return sendJson(res, 401, { error: 'Não autorizado.' });
      }

      // Whitelist estrita dos 6 registros oficiais
      if (!ALLOWED_REGISTROS.has(numero)) {
        return sendJson(res, 400, { error: 'Registro não permitido.' });
      }

      const officialUrl = `${INMETRO_BASE_URL}${encodeURIComponent(numero)}`;
      const html = await fetchOfficialInmetroHtml(officialUrl);
      const data = parseInmetroHtml(numero, html);

      return sendJson(res, 200, data);
    } catch (err) {
      const code =
        err && typeof err.code === 'string' && /^[A-Z0-9_]{2,40}$/.test(err.code)
          ? err.code
          : err && err.name === 'AbortError'
          ? 'TIMEOUT'
          : 'UPSTREAM_ERROR';
      const status = code === 'PARSE_ERROR' ? 502 : code === 'TIMEOUT' ? 504 : 502;
      return sendJson(res, status, {
        error: 'Não foi possível obter os dados oficiais do INMETRO.',
        errorCode: code,
      });
    }
  });
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const server = createServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`geapi-inmetro-reader listening on :${PORT} (${REGION})`);
  });
}
