import fs from 'fs';
import https from 'https';
import path from 'path';
import {
  InmetroDiagnosticResult,
  MONITORED_REGISTRO_ITEMS,
  MONITORED_REGISTROS,
  MonitoredRegistroNumero,
  REGISTRO_SCHEDULE_INFO,
  RegistroEmailDeliveryResult,
  RegistroObjetoItem,
  RegistroObjetoSnapshot,
  RegistroStatusChange,
  buildInmetroRegistroUrl,
  createInitialSnapshot,
  getRegistroStatusTone,
  isMonitoredRegistro,
  isUnavailableStatus,
  normalizeRegistroStatus,
} from '../shared/registroObjetoConfig';

const SNAPSHOT_DIR = path.resolve(process.cwd(), 'data');
const SNAPSHOT_FILE = path.resolve(SNAPSHOT_DIR, 'registro_objeto_snapshot.json');
const ALLOWED_INMETRO_HOST = 'registro.inmetro.gov.br';
const FETCH_TIMEOUT_MS = 15000;
const MAX_REDIRECTS = 5;
const MANUAL_CHECK_COOLDOWN_MS = 30 * 1000;

let inFlightCheck: Promise<RegistroObjetoSnapshot> | null = null;
let lastManualCheckStartedAt = 0;

function ensureSafeSnapshotPath(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(SNAPSHOT_DIR + path.sep)) {
    throw new Error('Caminho de snapshot inválido.');
  }
  return resolved;
}

function decodeHtmlEntities(input: string): string {
  return input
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

function stripTagsAndNormalize(rawHtml: string): string {
  const withoutScripts = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const plain = decodeHtmlEntities(withoutScripts.replace(/<[^>]+>/g, ' '));
  return plain.replace(/\s+/g, ' ').trim();
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractLabelValuePairs(html: string): Array<{ label: string; value: string }> {
  const pairs: Array<{ label: string; value: string }> = [];
  const cleanedHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  // Pattern 1: HTML table rows with th/td or td/td
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRegex.exec(cleanedHtml)) !== null) {
    const cells: string[] = [];
    const cellRegex = /<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi;
    let cellMatch: RegExpExecArray | null;
    while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
      const text = stripTagsAndNormalize(cellMatch[1]);
      if (text) cells.push(text);
    }
    if (cells.length >= 2) {
      pairs.push({ label: cells[0], value: cells.slice(1).join(' | ') });
    }
  }

  // Pattern 2: ASP.NET WebForms <label> / <strong> / <b> followed by <span> / text
  const labelSpanRegex =
    /<(?:label|strong|b|span)[^>]*>([\s\S]{1,120}?)<\/(?:label|strong|b|span)>\s*(?::)?\s*<(?:span|div|p|td)[^>]*>([\s\S]{1,400}?)<\/(?:span|div|p|td)>/gi;
  let lsMatch: RegExpExecArray | null;
  while ((lsMatch = labelSpanRegex.exec(cleanedHtml)) !== null) {
    const label = stripTagsAndNormalize(lsMatch[1]);
    const value = stripTagsAndNormalize(lsMatch[2]);
    if (label && value && label.length <= 80 && value.length <= 300) {
      pairs.push({ label, value });
    }
  }

  return pairs;
}

function findFieldValue(
  pairs: Array<{ label: string; value: string }>,
  plainText: string,
  labelMatchers: RegExp[],
  inlineRegexes: RegExp[]
): string | null {
  for (const matcher of labelMatchers) {
    for (const pair of pairs) {
      const normLabel = pair.label
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[:*]+$/g, '')
        .trim();
      if (matcher.test(normLabel) && pair.value && pair.value !== '-') {
        return pair.value.trim();
      }
    }
  }

  for (const regex of inlineRegexes) {
    const match = plainText.match(regex);
    if (match && match[1]) {
      const candidate = match[1].trim().replace(/\s+/g, ' ');
      if (candidate && candidate !== '-') {
        return candidate;
      }
    }
  }

  return null;
}

export function parseInmetroDetailHtml(
  numero: MonitoredRegistroNumero,
  html: string
): {
  status: string;
  concessao: string;
  marcaModelo: string;
  empresa: string;
  parsedOk: boolean;
} {
  const pairs = extractLabelValuePairs(html);
  const plainText = stripTagsAndNormalize(html);

  const status = findFieldValue(
    pairs,
    plainText,
    [/^status(\s+do\s+registro)?$/i, /^situacao(\s+do\s+registro)?$/i],
    [
      /(?:Status|Situa[cç][aã]o)(?:\s+do\s+Registro)?\s*:\s*(Ativo|Inativo|Exclu[ií]do|Cancelado|Revogado|Suspenso|Vencido|Em\s+an[aá]lise|Pendente|Indeferido|Deferido|Encerrado)/i,
    ]
  );

  const concessao = findFieldValue(
    pairs,
    plainText,
    [/^(data\s+de\s+)?concessao$/i, /^data\s+do\s+registro$/i],
    [/(?:Data\s+de\s+)?Concess[aã]o\s*:\s*(\d{2}\/\d{2}\/\d{4})/i]
  );

  const marcaModelo = findFieldValue(
    pairs,
    plainText,
    [
      /^marca\s*\/\s*modelo$/i,
      /^modelo(\s*\/\s*marca)?$/i,
      /^marca$/i,
      /^descricao(\s+do\s+modelo)?$/i,
      /^objeto$/i,
      /^identificacao(\s+do\s+modelo)?$/i,
    ],
    [
      /Marca\s*\/\s*Modelo\s*:\s*([^|;\n]{2,140})/i,
      /Modelo\s*:\s*([^|;\n]{2,140})/i,
    ]
  );

  const empresa = findFieldValue(
    pairs,
    plainText,
    [/^empresa(\s+detentora)?$/i, /^detentor(a)?$/i, /^razao\s+social$/i, /^fornecedor$/i, /^titular$/i],
    [/(?:Empresa|Raz[aã]o\s+Social|Detentor[a]?)\s*:\s*([^|;\n]{2,140})/i]
  );

  const parsedOk = Boolean(status || concessao || marcaModelo || empresa);

  if (!parsedOk && !plainText.includes(numero)) {
    throw new Error('Estrutura de resposta do Inmetro não reconhecida.');
  }

  return {
    status: status || 'Indisponível',
    concessao: concessao || '-',
    marcaModelo: marcaModelo || '-',
    empresa: empresa || '-',
    parsedOk,
  };
}

function normalizeSnapshot(raw: unknown): RegistroObjetoSnapshot {
  const base = createInitialSnapshot();
  if (!raw || typeof raw !== 'object') return base;

  const obj = raw as Partial<RegistroObjetoSnapshot>;
  const existingMap = new Map<MonitoredRegistroNumero, RegistroObjetoItem>();

  if (Array.isArray(obj.records)) {
    for (const rec of obj.records) {
      if (!rec || typeof rec !== 'object' || !isMonitoredRegistro(String(rec.numero || ''))) {
        continue;
      }
      const numero = rec.numero as MonitoredRegistroNumero;
      const rawStatus = typeof rec.status === 'string' ? rec.status.trim() : '';
      const rawConcessao = typeof rec.concessao === 'string' ? rec.concessao.trim() : '';
      const rawMarcaModelo = typeof rec.marcaModelo === 'string' ? rec.marcaModelo.trim() : '';
      const rawEmpresa = typeof rec.empresa === 'string' ? rec.empresa.trim() : '';
      const cleanField = (val: string) => (!val || val === '-' || val === '–' ? '—' : val);

      existingMap.set(numero, {
        numero,
        url: buildInmetroRegistroUrl(numero),
        status: !rawStatus || isUnavailableStatus(rawStatus) ? '—' : rawStatus,
        concessao: cleanField(rawConcessao),
        marcaModelo: cleanField(rawMarcaModelo),
        empresa: cleanField(rawEmpresa),
        checkedAt: typeof rec.checkedAt === 'string' ? rec.checkedAt : null,
        lastSuccessAt: typeof rec.lastSuccessAt === 'string' ? rec.lastSuccessAt : null,
        ok: Boolean(rec.ok),
      });
    }
  }

  // Strictly enforce exact 6 monitored records in canonical order
  const records: RegistroObjetoItem[] = MONITORED_REGISTROS.map((numero) => {
    const found = existingMap.get(numero);
    if (found) return found;
    return {
      numero,
      url: buildInmetroRegistroUrl(numero),
      status: '—',
      concessao: '—',
      marcaModelo: '—',
      empresa: '—',
      checkedAt: null,
      lastSuccessAt: null,
      ok: false,
    };
  });

  const lastChanges = Array.isArray(obj.lastChanges)
    ? obj.lastChanges.filter(
        (c): c is RegistroStatusChange =>
          Boolean(c && typeof c === 'object' && isMonitoredRegistro(String((c as RegistroStatusChange).numero || '')))
      )
    : [];

  const lastCheckAt = typeof obj.lastCheckAt === 'string' ? obj.lastCheckAt : null;
  const hasValidSnapshot = records.some(
    (r) => Boolean(r.lastSuccessAt) && !isUnavailableStatus(r.status)
  );
  const serviceUnavailable =
    typeof obj.serviceUnavailable === 'boolean'
      ? obj.serviceUnavailable
      : Boolean(lastCheckAt && records.every((r) => !r.ok));

  return {
    version: 1,
    lastCheckAt,
    lastWeeklyRunKey: typeof obj.lastWeeklyRunKey === 'string' ? obj.lastWeeklyRunKey : null,
    serviceUnavailable,
    hasValidSnapshot,
    records,
    lastChanges,
    lastEmailResult: obj.lastEmailResult,
    schedule: { ...REGISTRO_SCHEDULE_INFO },
  };
}

export function loadRegistroSnapshot(): RegistroObjetoSnapshot {
  try {
    const safePath = ensureSafeSnapshotPath(SNAPSHOT_FILE);
    if (!fs.existsSync(safePath)) {
      return createInitialSnapshot();
    }
    const content = fs.readFileSync(safePath, 'utf-8');
    return normalizeSnapshot(JSON.parse(content));
  } catch (err) {
    console.warn('Falha ao ler snapshot de Registro de Objeto:', err);
    return createInitialSnapshot();
  }
}

export function saveRegistroSnapshot(snapshot: RegistroObjetoSnapshot): void {
  try {
    const safePath = ensureSafeSnapshotPath(SNAPSHOT_FILE);
    if (!fs.existsSync(SNAPSHOT_DIR)) {
      fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    }
    const normalized = normalizeSnapshot(snapshot);
    const tmpPath = ensureSafeSnapshotPath(`${SNAPSHOT_FILE}.tmp`);
    fs.writeFileSync(tmpPath, JSON.stringify(normalized, null, 2), 'utf-8');
    fs.renameSync(tmpPath, safePath);
  } catch (err) {
    // Serverless environments (e.g., Vercel) may have a read-only filesystem; do not crash response
    console.warn('[Registro de Objeto] Não foi possível persistir snapshot local:', (err as any)?.code || 'WRITE_FAILED');
  }
}

export function detectStatusChanges(
  previousRecords: RegistroObjetoItem[],
  nextRecords: RegistroObjetoItem[],
  changedAt: string
): RegistroStatusChange[] {
  const prevByNum = new Map<MonitoredRegistroNumero, RegistroObjetoItem>();
  for (const prev of previousRecords) {
    if (isMonitoredRegistro(prev.numero)) {
      prevByNum.set(prev.numero, prev);
    }
  }

  const changes: RegistroStatusChange[] = [];

  for (const next of nextRecords) {
    if (!isMonitoredRegistro(next.numero)) continue;
    if (!next.ok || isUnavailableStatus(next.status)) continue;

    const prev = prevByNum.get(next.numero);
    if (!prev || isUnavailableStatus(prev.status)) continue;

    const prevNorm = normalizeRegistroStatus(prev.status);
    const nextNorm = normalizeRegistroStatus(next.status);

    if (prevNorm !== nextNorm) {
      const wasActive = getRegistroStatusTone(prev.status) === 'green';
      const isNowNonActive = getRegistroStatusTone(next.status) !== 'green';
      changes.push({
        numero: next.numero,
        url: next.url,
        previousStatus: prev.status,
        currentStatus: next.status,
        changedAt,
        isCriticalAlert: wasActive && isNowNonActive,
      });
    }
  }

  return changes;
}

function decodeResponseBuffer(buf: Buffer, contentType?: string): string {
  const ct = (contentType || '').toLowerCase();
  if (ct.includes('iso-8859-1') || ct.includes('latin1') || ct.includes('windows-1252')) {
    return buf.toString('latin1');
  }
  const head = buf.subarray(0, 1024).toString('latin1').toLowerCase();
  if (head.includes('charset=iso-8859-1') || head.includes('charset=windows-1252')) {
    return buf.toString('latin1');
  }
  return buf.toString('utf-8');
}

function formatDiagnosticError(err: any) {
  const cause = err?.cause;
  return {
    name: err?.name,
    message: err?.message,
    code: err?.code ?? cause?.code,
    errno: err?.errno ?? cause?.errno,
    syscall: err?.syscall ?? cause?.syscall,
    hostname: err?.hostname ?? cause?.hostname,
    address: err?.address ?? cause?.address,
    port: err?.port ?? cause?.port,
    cause: cause
      ? {
          name: cause?.name,
          message: cause?.message,
          code: cause?.code,
          errno: cause?.errno,
          syscall: cause?.syscall,
          address: cause?.address,
          port: cause?.port,
        }
      : undefined,
  };
}

function fetchHtmlWithHttpsRequest(
  targetUrl: string,
  redirectsLeft = MAX_REDIRECTS
): Promise<{ statusCode: number; html: string; elapsedMs: number }> {
  return new Promise((resolve, reject) => {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(targetUrl);
    } catch {
      return reject(new Error('URL inválida do Inmetro.'));
    }

    if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== ALLOWED_INMETRO_HOST) {
      return reject(new Error('Host não permitido para consulta.'));
    }

    const startedAt = Date.now();
    const req = https.request(
      parsedUrl,
      {
        method: 'GET',
        family: 4,
        timeout: FETCH_TIMEOUT_MS,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
          Connection: 'keep-alive',
        },
      },
      (res) => {
        const statusCode = res.statusCode || 0;
        const location = res.headers.location;

        if (statusCode >= 300 && statusCode < 400 && location) {
          res.resume();
          if (redirectsLeft <= 0) {
            return reject(new Error('Limite de redirecionamentos excedido.'));
          }
          const nextUrl = new URL(location, parsedUrl).toString();
          return fetchHtmlWithHttpsRequest(nextUrl, redirectsLeft - 1)
            .then(resolve)
            .catch(reject);
        }

        const chunks: Buffer[] = [];
        res.on('data', (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          const html = decodeResponseBuffer(buffer, String(res.headers['content-type'] || ''));
          resolve({ statusCode, html, elapsedMs: Date.now() - startedAt });
        });
        res.on('error', reject);
      }
    );

    req.on('timeout', () => {
      const timeoutErr: any = new Error(
        `Connection timeout after ${FETCH_TIMEOUT_MS}ms (${parsedUrl.hostname}:443)`
      );
      timeoutErr.code = 'ETIMEDOUT';
      timeoutErr.hostname = parsedUrl.hostname;
      timeoutErr.port = 443;
      timeoutErr.timeout = FETCH_TIMEOUT_MS;
      req.destroy(timeoutErr);
    });

    req.on('error', reject);
    req.end();
  });
}

async function fetchSingleRegistro(
  numero: MonitoredRegistroNumero,
  url: string,
  previous: RegistroObjetoItem | undefined,
  checkedAt: string
): Promise<RegistroObjetoItem> {
  const startedAt = Date.now();

  try {
    const { statusCode, html, elapsedMs } = await fetchHtmlWithHttpsRequest(url);

    if (statusCode < 200 || statusCode >= 300) {
      throw new Error(`HTTP ${statusCode} ao consultar Inmetro (${elapsedMs}ms).`);
    }

    const parsed = parseInmetroDetailHtml(numero, html);

    if (!parsed.parsedOk) {
      throw new Error('Campos do registro não encontrados na resposta do Inmetro.');
    }

    return {
      numero,
      url,
      status: parsed.status,
      concessao: parsed.concessao,
      marcaModelo: parsed.marcaModelo,
      empresa: parsed.empresa,
      checkedAt,
      lastSuccessAt: checkedAt,
      ok: true,
    };
  } catch (err: any) {
    // Detailed technical diagnostics stay strictly in server logs (never shown raw to UI)
    console.warn(`[Registro de Objeto] Falha ao consultar ${numero} (${Date.now() - startedAt}ms):`, {
      url,
      elapsedMs: Date.now() - startedAt,
      timeoutMs: FETCH_TIMEOUT_MS,
      ...formatDiagnosticError(err),
    });

    // Preserve last known valid fields so temporary outages never fake a status change alert
    if (previous && previous.lastSuccessAt && !isUnavailableStatus(previous.status)) {
      return {
        ...previous,
        numero,
        url,
        checkedAt,
        ok: false,
      };
    }

    return {
      numero,
      url,
      status: '—',
      concessao: '—',
      marcaModelo: '—',
      empresa: '—',
      checkedAt,
      lastSuccessAt: previous?.lastSuccessAt ?? null,
      ok: false,
    };
  }
}

function sanitizeErrorCode(err: any): string {
  const raw = String(err?.code ?? err?.cause?.code ?? '').trim();
  if (/^[A-Z0-9_]{2,40}$/.test(raw)) {
    return raw;
  }
  return 'REQUEST_FAILED';
}

export async function diagnoseInmetroConnectivity(): Promise<InmetroDiagnosticResult> {
  const targetUrl = buildInmetroRegistroUrl('007549/2013');
  const startedAt = Date.now();

  try {
    const { statusCode, elapsedMs } = await fetchHtmlWithHttpsRequest(targetUrl);
    return {
      reachable: statusCode >= 200 && statusCode < 400,
      httpStatus: statusCode || null,
      elapsedMs,
      errorCode: statusCode >= 400 ? `HTTP_${statusCode}` : null,
    };
  } catch (err: any) {
    return {
      reachable: false,
      httpStatus: null,
      elapsedMs: Date.now() - startedAt,
      errorCode: sanitizeErrorCode(err),
    };
  }
}

export function buildWeeklyEmailHtml(
  snapshot: RegistroObjetoSnapshot,
  changes: RegistroStatusChange[]
): string {
  const hasAlert = changes.length > 0;
  const checkedFormatted = snapshot.lastCheckAt
    ? new Date(snapshot.lastCheckAt).toLocaleString('pt-BR', {
        timeZone: REGISTRO_SCHEDULE_INFO.timezone,
      })
    : 'Não realizada';

  const statusBadgeStyle = (status: string) => {
    const tone = getRegistroStatusTone(status);
    if (tone === 'green') return 'background:#dcfce7;color:#166534;border:1px solid #86efac;';
    if (tone === 'red') return 'background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;';
    return 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;';
  };

  const alertBlock = hasAlert
    ? `
      <div style="margin:16px 0;padding:12px 16px;background:#fef2f2;border:1px solid #fca5a5;border-radius:8px;color:#7f1d1d;">
        <strong>Alerta de mudança de status detectada (${changes.length}):</strong>
        <ul style="margin:8px 0 0 18px;padding:0;">
          ${changes
            .map(
              (c) =>
                `<li style="margin-bottom:4px;"><strong>${escapeHtml(c.numero)}</strong>: ${escapeHtml(
                  c.previousStatus
                )} &rarr; <strong>${escapeHtml(c.currentStatus)}</strong></li>`
            )
            .join('')}
        </ul>
      </div>
    `
    : `<p style="margin:12px 0;color:#334155;font-size:13px;">Nenhuma mudança de status detectada em relação à verificação anterior.</p>`;

  const rowsHtml = snapshot.records
    .map(
      (r) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;font-weight:700;">
          <a href="${escapeHtml(r.url)}" style="color:#1d4ed8;text-decoration:none;">${escapeHtml(r.numero)}</a>
        </td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;">
          <span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;${statusBadgeStyle(
            r.status
          )}">${escapeHtml(r.status)}</span>
        </td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;color:#334155;">${escapeHtml(r.concessao)}</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;color:#334155;">${escapeHtml(r.marcaModelo)}</td>
        <td style="padding:8px 10px;border:1px solid #e2e8f0;color:#334155;">${escapeHtml(r.empresa)}</td>
      </tr>`
    )
    .join('');

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:780px;margin:0 auto;color:#0f172a;">
      <h2 style="margin:0 0 4px 0;color:#1e3a8a;">GEAPI — Relatório Semanal: Registro de Objeto (Inmetro)</h2>
      <p style="margin:0;color:#64748b;font-size:12px;">Verificação realizada em: ${escapeHtml(
        checkedFormatted
      )} | Registros monitorados: ${MONITORED_REGISTROS.length}</p>
      ${alertBlock}
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-top:12px;">
        <thead>
          <tr style="background:#f1f5f9;text-align:left;">
            <th style="padding:8px 10px;border:1px solid #cbd5e1;">PORTARIA</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;">STATUS</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;">CONCESSÃO</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;">MARCA/MODELO</th>
            <th style="padding:8px 10px;border:1px solid #cbd5e1;">EMPRESA</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <p style="margin:14px 0 0 0;color:#94a3b8;font-size:11px;">Rotina automática programada: ${escapeHtml(
        REGISTRO_SCHEDULE_INFO.description
      )}.</p>
    </div>
  `;
}

async function sendWeeklyReportEmail(
  snapshot: RegistroObjetoSnapshot,
  changes: RegistroStatusChange[]
): Promise<RegistroEmailDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const toRaw = process.env.REGISTRO_OBJETO_EMAIL_TO?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim() || 'GEAPI Monitoramento <onboarding@resend.dev>';

  if (!apiKey || !toRaw) {
    console.warn('[Registro de Objeto] Envio de e-mail ignorado: variáveis opcionais de e-mail não configuradas.');
    return {
      sent: false,
      skipped: true,
      isAlert: changes.length > 0,
      reason: 'E-mail não configurado no ambiente.',
    };
  }

  const recipients = toRaw
    .split(',')
    .map((e) => e.trim())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));

  if (recipients.length === 0) {
    return {
      sent: false,
      skipped: true,
      isAlert: changes.length > 0,
      reason: 'Nenhum destinatário de e-mail válido configurado.',
    };
  }

  const isAlert = changes.length > 0;
  const subject = isAlert
    ? `[ALERTA GEAPI] Mudança de Status — Registro de Objeto Inmetro (${changes.length})`
    : `[GEAPI] Relatório Semanal — Registro de Objeto Inmetro (${MONITORED_REGISTROS.length} registros)`;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: recipients,
        subject,
        html: buildWeeklyEmailHtml(snapshot, changes),
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return {
        sent: false,
        skipped: false,
        isAlert,
        reason: `Falha no envio de e-mail (HTTP ${response.status}): ${errText.slice(0, 200)}`,
      };
    }

    return {
      sent: true,
      skipped: false,
      isAlert,
      recipientCount: recipients.length,
      sentAt: new Date().toISOString(),
    };
  } catch (err: any) {
    return {
      sent: false,
      skipped: false,
      isAlert,
      reason: err?.message || 'Erro de rede ao enviar e-mail.',
    };
  }
}

export function getBrasiliaScheduleParts(date = new Date()): {
  dateKey: string;
  weekday: string;
  hour: number;
  minute: number;
} {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: REGISTRO_SCHEDULE_INFO.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value || '';
  return {
    dateKey: `${pick('year')}-${pick('month')}-${pick('day')}`,
    weekday: pick('weekday'),
    hour: parseInt(pick('hour'), 10),
    minute: parseInt(pick('minute'), 10),
  };
}

export interface RunCheckOptions {
  sendEmail?: boolean;
  weeklyRunKey?: string;
  isManual?: boolean;
}

export async function runRegistroObjetoCheck(
  options: RunCheckOptions = {}
): Promise<RegistroObjetoSnapshot> {
  if (options.isManual) {
    const now = Date.now();
    if (now - lastManualCheckStartedAt < MANUAL_CHECK_COOLDOWN_MS && !inFlightCheck) {
      const current = loadRegistroSnapshot();
      const waitSec = Math.ceil((MANUAL_CHECK_COOLDOWN_MS - (now - lastManualCheckStartedAt)) / 1000);
      const err: any = new Error(`Aguarde ${waitSec}s antes de realizar uma nova consulta manual ao Inmetro.`);
      err.statusCode = 429;
      err.snapshot = current;
      throw err;
    }
    lastManualCheckStartedAt = now;
  }

  if (inFlightCheck) {
    return inFlightCheck;
  }

  inFlightCheck = (async () => {
    const previous = loadRegistroSnapshot();
    const prevMap = new Map(previous.records.map((r) => [r.numero, r]));
    const checkedAt = new Date().toISOString();

    // Consult ONLY the 6 allowlisted registration records (in parallel to keep worst-case timeout bounded)
    const nextRecords: RegistroObjetoItem[] = await Promise.all(
      MONITORED_REGISTRO_ITEMS.map((item) =>
        fetchSingleRegistro(item.numero, item.url, prevMap.get(item.numero), checkedAt)
      )
    );

    const changes = detectStatusChanges(previous.records, nextRecords, checkedAt);

    const serviceUnavailable = nextRecords.every((r) => !r.ok);
    const hasValidSnapshot = nextRecords.some(
      (r) => Boolean(r.lastSuccessAt) && !isUnavailableStatus(r.status)
    );

    const nextSnapshot: RegistroObjetoSnapshot = {
      version: 1,
      lastCheckAt: checkedAt,
      lastWeeklyRunKey: options.weeklyRunKey ?? previous.lastWeeklyRunKey,
      serviceUnavailable,
      hasValidSnapshot,
      records: nextRecords,
      lastChanges: changes,
      lastEmailResult: previous.lastEmailResult,
      schedule: { ...REGISTRO_SCHEDULE_INFO },
    };

    if (options.sendEmail) {
      nextSnapshot.lastEmailResult = await sendWeeklyReportEmail(nextSnapshot, changes);
    }

    saveRegistroSnapshot(nextSnapshot);
    return nextSnapshot;
  })();

  try {
    return await inFlightCheck;
  } finally {
    inFlightCheck = null;
  }
}

let schedulerTimer: NodeJS.Timeout | null = null;

/**
 * Starts a lightweight background scheduler checking every minute for Monday 08:00 (America/Sao_Paulo).
 * Runs at most once per Monday using lastWeeklyRunKey persisted in the snapshot file.
 */
export function startRegistroObjetoWeeklyScheduler(): void {
  if (schedulerTimer) return;

  schedulerTimer = setInterval(() => {
    const { dateKey, weekday, hour, minute } = getBrasiliaScheduleParts(new Date());
    if (weekday !== 'Mon' || hour !== 8 || minute > 15) return;

    const current = loadRegistroSnapshot();
    if (current.lastWeeklyRunKey === dateKey) return;

    console.log(`[Registro de Objeto] Executando rotina semanal (${dateKey} 08:00 BRT) para ${MONITORED_REGISTROS.length} registros...`);
    runRegistroObjetoCheck({ sendEmail: true, weeklyRunKey: dateKey })
      .then((snap) => {
        console.log(
          `[Registro de Objeto] Rotina semanal concluída. Alterações: ${snap.lastChanges.length}. E-mail: ${
            snap.lastEmailResult?.sent ? 'enviado' : snap.lastEmailResult?.reason || 'ignorado'
          }`
        );
      })
      .catch((err) => {
        console.error('[Registro de Objeto] Erro na rotina semanal:', err);
      });
  }, 60 * 1000);

  if (typeof schedulerTimer.unref === 'function') {
    schedulerTimer.unref();
  }
}
