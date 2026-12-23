import type { VercelRequest, VercelResponse } from '@vercel/node';

const ALLOWED_REGISTROS = new Set<string>([
  '007549/2013',
  '009561/2014',
  '006306/2017',
  '003527/2014',
  '010129/2013',
  '009846/2019',
]);

const INMETRO_HOST = 'registro.inmetro.gov.br';
const REQUEST_TIMEOUT_MS = 18_000;
const MAX_REDIRECTS = 5;

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  aacute: 'á',
  agrave: 'à',
  acirc: 'â',
  atilde: 'ã',
  eacute: 'é',
  ecirc: 'ê',
  iacute: 'í',
  oacute: 'ó',
  ocirc: 'ô',
  otilde: 'õ',
  uacute: 'ú',
  uuml: 'ü',
  ccedil: 'ç',
  Aacute: 'Á',
  Agrave: 'À',
  Acirc: 'Â',
  Atilde: 'Ã',
  Eacute: 'É',
  Ecirc: 'Ê',
  Iacute: 'Í',
  Oacute: 'Ó',
  Ocirc: 'Ô',
  Otilde: 'Õ',
  Uacute: 'Ú',
  Uuml: 'Ü',
  Ccedil: 'Ç',
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&([a-zA-Z]+);/g, (full, name: string) => NAMED_ENTITIES[name] ?? full);
}

function cleanText(input: string): string {
  return decodeHtmlEntities(input)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function htmlToLines(html: string): string[] {
  const withoutNoise = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, '\n')
    .replace(/<style[\s\S]*?<\/style>/gi, '\n')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '\n')
    .replace(/<(?:br|\/p|\/div|\/tr|\/li|\/h[1-6]|\/td|\/th)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  return decodeHtmlEntities(withoutNoise)
    .split(/\r?\n/)
    .map((line) => line.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function extractById(html: string, idPattern: string): string | null {
  const regex = new RegExp(
    `id=["'][^"']*${idPattern}[^"']*["'][^>]*>([\\s\\S]*?)<\\/`,
    'i'
  );
  const match = regex.exec(html);
  if (!match) return null;
  const value = cleanText(match[1]);
  return value || null;
}

function sliceDetalhesSection(html: string): string {
  const startMatch = /detalhes?\s+do\s+registro/i.exec(html);
  if (!startMatch || startMatch.index === undefined) return html;

  const afterStart = html.slice(startMatch.index);
  const endMatch =
    /(?:hist[oó]rico\s+d[eo]\s+|ocorr[eê]ncias|altera[cç][oõ]es|documentos?\s+relacionados|marca\s*\/\s*modelo)/i.exec(
      afterStart.slice(40)
    );
  if (!endMatch || endMatch.index === undefined) {
    return afterStart.slice(0, 20_000);
  }
  return afterStart.slice(0, endMatch.index + 40);
}

function normalizeExtractedStatus(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.replace(/^[:\-\s]+/, '').replace(/\s+/g, ' ').trim();
  if (!trimmed || trimmed.length > 60) return null;
  if (/^(?:data|n[uú]mero|marca|modelo|empresa|cnpj|portaria|concess[aã]o)$/i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function extractStatus(html: string): string | null {
  const section = sliceDetalhesSection(html);

  // Try explicit ASP.NET label IDs inside the details section first
  const byId = extractById(section, 'lbl(?:Situacao|Status)');
  const normalizedById = normalizeExtractedStatus(byId);
  if (normalizedById) return normalizedById;

  // Try table row label-value pair inside Detalhes do Registro
  const rowRegex =
    /<t[hd][^>]*>[^<]*\b(?:status|situa[cç][aã]o)(?:\s+do\s+registro)?\b\s*:?\s*<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/i;
  const rowMatch = rowRegex.exec(section);
  if (rowMatch) {
    const candidate = normalizeExtractedStatus(cleanText(rowMatch[1]));
    if (candidate) return candidate;
  }

  // Fallback to text lines strictly within Detalhes do Registro
  const lines = htmlToLines(section);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const inlineMatch = /^(?:status|situa[cç][aã]o)(?:\s+do\s+registro)?\s*:\s*(.+)$/i.exec(line);
    if (inlineMatch) {
      const candidate = normalizeExtractedStatus(inlineMatch[1]);
      if (candidate) return candidate;
    }
    if (/^(?:status|situa[cç][aã]o)(?:\s+do\s+registro)?\s*:?$/i.test(line) && i + 1 < lines.length) {
      const candidate = normalizeExtractedStatus(lines[i + 1]);
      if (candidate) return candidate;
    }
  }

  return null;
}

function extractDate(raw: string | null): string | null {
  if (!raw) return null;
  const match = /\b(\d{2}\/\d{2}\/\d{4})\b/.exec(raw);
  return match ? match[1] : null;
}

function extractConcessao(html: string): string | null {
  const section = sliceDetalhesSection(html);

  const byId = extractById(section, 'lbl(?:Data)?Concessao');
  const dateById = extractDate(byId);
  if (dateById) return dateById;

  const rowRegex =
    /<t[hd][^>]*>[^<]*\b(?:data\s+d[ea]\s+)?concess[aã]o\b\s*:?\s*<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/i;
  const rowMatch = rowRegex.exec(section);
  if (rowMatch) {
    const date = extractDate(cleanText(rowMatch[1]));
    if (date) return date;
  }

  const lines = htmlToLines(section);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const inlineMatch = /(?:data\s+d[ea]\s+)?concess[aã]o\s*:?\s*(.+)$/i.exec(line);
    if (inlineMatch) {
      const date = extractDate(inlineMatch[1]);
      if (date) return date;
    }
    if (/^(?:data\s+d[ea]\s+)?concess[aã]o\s*:?$/i.test(line) && i + 1 < lines.length) {
      const date = extractDate(lines[i + 1]);
      if (date) return date;
    }
  }

  return null;
}

function normalizeLookupKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function htmlToSearchableText(html: string): string {
  const withoutNoise = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, '\n')
    .replace(/<style[\s\S]*?<\/style>/gi, '\n')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '\n')
    .replace(/<(?:br|\/p|\/div|\/tr|\/li|\/h[1-6]|\/td|\/th)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  return decodeHtmlEntities(withoutNoise).replace(/\u00a0/g, ' ');
}

function cleanMarcaModeloToken(raw: string | null | undefined): string | null {
  if (!raw) return null;

  let value = raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:;.,|/\-\u2013\u2014"'“”‘’]+/, '')
    .replace(/[\s:;.,|/\-\u2013\u2014"'“”‘’]+$/, '')
    .trim();

  // Remove unmatched trailing ')' or leading '('
  while (value.endsWith(')') && (value.match(/\(/g) || []).length < (value.match(/\)/g) || []).length) {
    value = value.slice(0, -1).trim();
  }
  while (value.startsWith('(') && (value.match(/\)/g) || []).length < (value.match(/\(/g) || []).length) {
    value = value.slice(1).trim();
  }

  if (!value || value.length < 2 || value.length > 80) return null;

  const key = normalizeLookupKey(value);
  if (
    !key ||
    key === '-' ||
    key === 'n/a' ||
    key === 'na' ||
    key === 'ni' ||
    key === 'nao informado' ||
    key === 'sem informacao' ||
    key === 'nao aplicavel' ||
    key === 'marca' ||
    key === 'modelo'
  ) {
    return null;
  }

  // Rejeita campos genéricos / não relacionados
  if (
    /^(?:sensor(?:es)?|intrusiv[oa]s?|n[aã]o\s+intrusiv[oa]s?|n(?:[uú]mero|\.?|º|°)?\s*(?:de\s+)?s[eé]rie|portaria|equipamento|sanmft|descri[cç][aã]o|tipo\b|do\s+tipo\b|faixas?\b|observa[cç]|status\b|situa[cç][aã]o\b|concess[aã]o\b|empresa\b|cnpj\b|fabricante\b|validade\b|vig[eê]ncia\b)/i.test(
      value
    )
  ) {
    return null;
  }

  // Rejeita datas ou números de portaria isolados
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value) || /^\d{5,7}\/\d{4}$/.test(value)) {
    return null;
  }

  // Rejeita vazamento de outro rótulo dentro do valor
  if (/\b(?:marca|modelo)\s*:/i.test(value)) {
    return null;
  }

  return value;
}

function cutBeforeTrailingMetadata(raw: string): string {
  const stopRegex =
    /(?:[;|\r\n]+|\s+(?:sensor(?:es)?|n(?:[uú]mero|\.?|º|°)?\s*(?:de\s+)?s[eé]rie|portaria|observa[cç][oõ]es?|vig[eê]ncia|validade|descri[cç][aã]o|altera[cç][aã]o|faixas?|capacidade|classe|processo|protocolo|requerente|empresa|cnpj|status|situa[cç][aã]o|concess[aã]o|data)\s*[:\-])/i;
  const match = stopRegex.exec(raw);
  return match ? raw.slice(0, match.index) : raw;
}

function pushUnique(target: string[], seen: Set<string>, candidate: string | null): void {
  if (!candidate) return;
  const key = normalizeLookupKey(candidate);
  if (!key || seen.has(key)) return;
  seen.add(key);
  target.push(candidate);
}

function extractPairsFromFullHtml(html: string): string[] {
  const text = htmlToSearchableText(html);
  const results: string[] = [];
  const seen = new Set<string>();

  // Padrões no HTML completo (inclui histórico / coluna Descrição):
  // - Marca: <valor> | Modelo: <valor>
  // - Marca: <valor>; Modelo: <valor>
  // - Marca: <valor> Modelo: <valor>
  // - Marca: <valor> - Modelo: <valor>
  // - Marca: <valor><br>Modelo: <valor>
  const pairRegex =
    /\bmarca\s*:\s*([^;|:\r\n]{1,90}?)(?:[ \t]*[|;,\-\/\u2013\u2014][ \t]*|[ \t]*\r?\n[ \t]*|[ \t]+)modelo\s*:\s*([^;|\r\n]{1,120})/gi;

  let match: RegExpExecArray | null;
  while ((match = pairRegex.exec(text)) !== null) {
    const marca = cleanMarcaModeloToken(match[1]);
    const modeloRaw = cutBeforeTrailingMetadata(match[2]);
    const modelo = cleanMarcaModeloToken(modeloRaw);
    if (marca && modelo) {
      pushUnique(results, seen, `${marca} / ${modelo}`);
    }
  }

  return results;
}

function extractStructuredTopFields(html: string): string[] {
  const section = sliceDetalhesSection(html);
  const results: string[] = [];
  const seen = new Set<string>();

  // 2a. IDs explícitos de Marca e Modelo no bloco superior
  const idMarca = cleanMarcaModeloToken(extractById(section, 'lblMarca'));
  const idModelo = cleanMarcaModeloToken(extractById(section, 'lblModelo'));
  if (idMarca && idModelo) {
    pushUnique(results, seen, `${idMarca} / ${idModelo}`);
    return results;
  }

  // 2b. Pares de linha <th>Marca</th><td>...</td> e <th>Modelo</th><td>...</td> no bloco superior
  const rowMarcaMatch =
    /<t[hd][^>]*>[^<]*\bmarca\b\s*:?\s*<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/i.exec(section);
  const rowModeloMatch =
    /<t[hd][^>]*>[^<]*\bmodelo\b\s*:?\s*<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/i.exec(section);
  if (rowMarcaMatch && rowModeloMatch) {
    const rowMarca = cleanMarcaModeloToken(cleanText(rowMarcaMatch[1]));
    const rowModelo = cleanMarcaModeloToken(cleanText(rowModeloMatch[1]));
    if (rowMarca && rowModelo) {
      pushUnique(results, seen, `${rowMarca} / ${rowModelo}`);
      return results;
    }
  }

  // 2c. Campo combinado "Marca/Modelo:" no bloco superior
  const combinedRowMatch =
    /<t[hd][^>]*>[^<]*\bmarca\s*\/\s*modelo\b\s*:?\s*<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/i.exec(
      section
    );
  if (combinedRowMatch) {
    const combinedRaw = cutBeforeTrailingMetadata(cleanText(combinedRowMatch[1]));
    const combined = cleanMarcaModeloToken(combinedRaw);
    if (combined) {
      pushUnique(results, seen, combined);
    }
  }

  return results;
}

function extractNomeFamiliaFallback(html: string): string[] {
  const section = sliceDetalhesSection(html);
  const results: string[] = [];
  const seen = new Set<string>();

  const byId = cleanMarcaModeloToken(extractById(section, 'lbl(?:Nome)?Familia'));
  if (byId) {
    pushUnique(results, seen, byId);
    return results;
  }

  const rowRegex =
    /<t[hd][^>]*>[^<]*\b(?:nome\s+(?:de|da)\s+)?fam[ií]lia\b\s*:?\s*<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/i;
  const rowMatch = rowRegex.exec(section) || rowRegex.exec(html);
  if (rowMatch) {
    const candidate = cleanMarcaModeloToken(cutBeforeTrailingMetadata(cleanText(rowMatch[1])));
    if (candidate) {
      pushUnique(results, seen, candidate);
      return results;
    }
  }

  const lines = htmlToLines(section);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const inlineMatch = /^(?:nome\s+(?:de|da)\s+)?fam[ií]lia\s*:\s*(.+)$/i.exec(line);
    if (inlineMatch) {
      const candidate = cleanMarcaModeloToken(cutBeforeTrailingMetadata(inlineMatch[1]));
      if (candidate) {
        pushUnique(results, seen, candidate);
        break;
      }
    }
    if (/^(?:nome\s+(?:de|da)\s+)?fam[ií]lia\s*:?$/i.test(line) && i + 1 < lines.length) {
      const candidate = cleanMarcaModeloToken(cutBeforeTrailingMetadata(lines[i + 1]));
      if (candidate) {
        pushUnique(results, seen, candidate);
        break;
      }
    }
  }

  return results;
}

function extractMarcaModelo(html: string): string[] {
  // Prioridade 1: Marca/Modelo explícitos nas descrições/histórico (HTML completo)
  const fromFullHtml = extractPairsFromFullHtml(html);
  if (fromFullHtml.length > 0) return fromFullHtml;

  // Prioridade 2: Campos estruturados do bloco superior
  const fromTopFields = extractStructuredTopFields(html);
  if (fromTopFields.length > 0) return fromTopFields;

  // Prioridade 3: Nome de Família como fallback útil
  const fromFamilia = extractNomeFamiliaFallback(html);
  if (fromFamilia.length > 0) return fromFamilia;

  // Prioridade 4: Nenhum dado válido encontrado
  return [];
}

function decodeBody(buffer: ArrayBuffer, contentType: string | null): string {
  const bytes = new Uint8Array(buffer);
  const headerCharsetMatch = contentType?.match(/charset=([\w-]+)/i);
  const declaredCharset = headerCharsetMatch?.[1]?.toLowerCase() ?? '';

  if (declaredCharset === 'iso-8859-1' || declaredCharset === 'latin1' || declaredCharset === 'windows-1252') {
    return new TextDecoder('iso-8859-1').decode(bytes);
  }

  const utf8Text = new TextDecoder('utf-8').decode(bytes);
  const metaCharsetMatch = utf8Text
    .slice(0, 2048)
    .match(/<meta[^>]+charset=["']?\s*(iso-8859-1|latin1|windows-1252)\b/i);

  if (metaCharsetMatch) {
    return new TextDecoder('iso-8859-1').decode(bytes);
  }

  return utf8Text;
}

function sanitizeErrorCode(err: unknown): string {
  if (!err || typeof err !== 'object') return 'FETCH_FAILED';

  const maybeErr = err as { name?: unknown; code?: unknown; cause?: { code?: unknown } };
  if (maybeErr.name === 'AbortError' || maybeErr.name === 'TimeoutError') {
    return 'TIMEOUT';
  }

  const rawCode =
    typeof maybeErr.cause?.code === 'string'
      ? maybeErr.cause.code
      : typeof maybeErr.code === 'string'
        ? maybeErr.code
        : '';

  const upper = rawCode.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  if (/^[A-Z0-9_]{2,40}$/.test(upper)) {
    return upper;
  }

  return 'NETWORK_ERROR';
}

function readNumeroParam(raw: string | string[] | undefined): string {
  if (Array.isArray(raw)) {
    return (raw[0] ?? '').trim();
  }
  return typeof raw === 'string' ? raw.trim() : '';
}

interface FetchResult {
  ok: boolean;
  httpStatus: number | null;
  html: string;
  htmlLength: number;
  errorCode: string | null;
}

async function fetchInmetroHtml(numero: string): Promise<FetchResult> {
  let currentUrl = new URL(
    `https://${INMETRO_HOST}/consulta/detalhe.aspx?pag=1&NumeroRegistro=${encodeURIComponent(numero)}`
  );

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      if (currentUrl.protocol !== 'https:' || currentUrl.hostname.toLowerCase() !== INMETRO_HOST) {
        return { ok: false, httpStatus: null, html: '', htmlLength: 0, errorCode: 'REDIRECT_BLOCKED' };
      }

      const response = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.7,en;q=0.5',
          'Cache-Control': 'no-cache',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          return {
            ok: false,
            httpStatus: response.status,
            html: '',
            htmlLength: 0,
            errorCode: 'REDIRECT_WITHOUT_LOCATION',
          };
        }
        if (hop === MAX_REDIRECTS) {
          return {
            ok: false,
            httpStatus: response.status,
            html: '',
            htmlLength: 0,
            errorCode: 'TOO_MANY_REDIRECTS',
          };
        }
        const nextUrl = new URL(location, currentUrl);
        if (nextUrl.protocol !== 'https:' || nextUrl.hostname.toLowerCase() !== INMETRO_HOST) {
          return {
            ok: false,
            httpStatus: response.status,
            html: '',
            htmlLength: 0,
            errorCode: 'REDIRECT_BLOCKED',
          };
        }
        currentUrl = nextUrl;
        continue;
      }

      const buffer = await response.arrayBuffer();
      const html = decodeBody(buffer, response.headers.get('content-type'));

      if (!response.ok) {
        return {
          ok: false,
          httpStatus: response.status,
          html: '',
          htmlLength: html.length,
          errorCode: `UPSTREAM_HTTP_${response.status}`,
        };
      }

      return { ok: true, httpStatus: response.status, html, htmlLength: html.length, errorCode: null };
    }

    return { ok: false, httpStatus: null, html: '', htmlLength: 0, errorCode: 'TOO_MANY_REDIRECTS' };
  } catch (err) {
    return {
      ok: false,
      httpStatus: null,
      html: '',
      htmlLength: 0,
      errorCode: sanitizeErrorCode(err),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const region = process.env.VERCEL_REGION || 'unknown';

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({
      ok: false,
      numero: null,
      httpStatus: null,
      htmlLength: 0,
      status: null,
      concessao: null,
      marcaModelo: [],
      errorCode: 'METHOD_NOT_ALLOWED',
      region,
    });
  }

  const numero = readNumeroParam(req.query?.numero);
  if (!ALLOWED_REGISTROS.has(numero)) {
    return res.status(400).json({
      ok: false,
      numero: numero || null,
      httpStatus: null,
      htmlLength: 0,
      status: null,
      concessao: null,
      marcaModelo: [],
      errorCode: 'INVALID_NUMERO',
      region,
    });
  }

  const result = await fetchInmetroHtml(numero);
  if (!result.ok) {
    return res.status(502).json({
      ok: false,
      numero,
      httpStatus: result.httpStatus,
      htmlLength: result.htmlLength,
      status: null,
      concessao: null,
      marcaModelo: [],
      errorCode: result.errorCode,
      region,
    });
  }

  return res.status(200).json({
    ok: true,
    numero,
    httpStatus: result.httpStatus,
    htmlLength: result.html.length,
    status: extractStatus(result.html),
    concessao: extractConcessao(result.html),
    marcaModelo: extractMarcaModelo(result.html),
    region,
  });
}
