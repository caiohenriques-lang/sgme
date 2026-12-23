import Papa from 'papaparse';
import {
  MONITORED_REGISTROS,
  RegistroObjetoData,
  RegistroObjetoRecord,
  buildInmetroRegistroUrl,
  createEmptyRegistroData,
  isMonitoredRegistro,
} from '../shared/registroObjetoConfig';

/**
 * URL pública SOMENTE da aba oculta `REGISTRO_OBJETO` (gid=611440111, na planilha
 * 1C3FrkRmuJHdnf9WAejP2U_cHC-tWEKJn-jPjYwdTfGc) publicada como CSV.
 *
 * ATENÇÃO: NÃO usar o gid=226357776 (ele pertence à aba principal da planilha).
 */
export const REGISTRO_OBJETO_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTMqNFwW7A6_F2X16VVXddLQgovMI5sEAbUq1cgT0vF3CDGL1dGjYn5nciuxPpZCiF-_hyXHi8k-Bgt/pub?gid=611440111&single=true&output=csv';

function normalizeHeaderKey(raw?: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function getColumnValue(row: Record<string, string>, matchers: string[]): string {
  const entries = Object.entries(row);
  for (const matcher of matchers) {
    const found = entries.find(([key]) => normalizeHeaderKey(key) === matcher);
    if (found && found[1] !== undefined) {
      return String(found[1]).trim();
    }
  }
  return '';
}

function normalizeDisplayValue(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-' || trimmed === '–') return '—';
  return trimmed;
}

function parseMarcaModeloList(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-' || trimmed === '—' || trimmed === '–') return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of trimmed.split(/\s*[;|\n]\s*/)) {
    const item = part.trim();
    if (!item || item === '-' || item === '—') continue;
    const key = normalizeHeaderKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }

  return result;
}

export function parseRegistroObjetoCsv(csvText: string): RegistroObjetoData {
  if (!csvText || !csvText.trim()) {
    return createEmptyRegistroData();
  }

  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
  });

  if (!parsed.data || parsed.data.length === 0) {
    return createEmptyRegistroData();
  }

  const byPortaria = new Map<string, RegistroObjetoRecord>();

  for (const row of parsed.data) {
    const portaria = getColumnValue(row, ['portaria', 'numero', 'numeroregistro', 'numero registro']);
    if (!isMonitoredRegistro(portaria)) continue;
    if (byPortaria.has(portaria)) continue;

    // Lê apenas as 4 colunas exibidas na interface.
    // ÚLTIMA VERIFICAÇÃO, STATUS ANTERIOR e ALTERADO? são ignoradas na UI (controle interno).
    const status = normalizeDisplayValue(getColumnValue(row, ['status', 'situacao']));
    const concessao = normalizeDisplayValue(getColumnValue(row, ['concessao', 'data de concessao']));
    const marcaModelo = parseMarcaModeloList(
      getColumnValue(row, ['marca/modelo', 'marca / modelo', 'modelo'])
    );

    byPortaria.set(portaria, {
      numeroRegistro: portaria,
      status,
      concessao,
      marcaModelo,
      url: buildInmetroRegistroUrl(portaria),
    });
  }

  const hasValidRow = Array.from(byPortaria.values()).some(
    (rec) => rec.status !== '—' || rec.concessao !== '—' || rec.marcaModelo.length > 0
  );

  if (!hasValidRow) {
    return createEmptyRegistroData();
  }

  const ordered: RegistroObjetoRecord[] = MONITORED_REGISTROS.map((numeroRegistro) => {
    return (
      byPortaria.get(numeroRegistro) || {
        numeroRegistro,
        status: '—',
        concessao: '—',
        marcaModelo: [],
        url: buildInmetroRegistroUrl(numeroRegistro),
      }
    );
  });

  return {
    checkedAt: null,
    hasData: true,
    records: ordered,
    error: null,
  };
}

/**
 * Busca os dados da aba publicada como CSV no Google Sheets usando cache: 'no-store'
 * e cache-buster (_cb), seguindo o padrão do Portal GEAPI.
 */
export async function fetchRegistroObjetoData(): Promise<RegistroObjetoData> {
  const baseUrl = REGISTRO_OBJETO_CSV_URL.trim();
  if (!baseUrl) {
    return createEmptyRegistroData();
  }

  try {
    const cacheBust = Date.now();
    const url = baseUrl.includes('?') ? `${baseUrl}&_cb=${cacheBust}` : `${baseUrl}?_cb=${cacheBust}`;
    const response = await fetch(url, { cache: 'no-store' });

    if (!response.ok) {
      return {
        ...createEmptyRegistroData(),
        error: `Não foi possível carregar os dados publicados do Registro de Objeto (HTTP ${response.status}).`,
      };
    }

    const csvText = await response.text();
    if (!csvText || /<!doctype html/i.test(csvText.slice(0, 120))) {
      return {
        ...createEmptyRegistroData(),
        error: 'A fonte publicada do Registro de Objeto não retornou um CSV válido.',
      };
    }

    return parseRegistroObjetoCsv(csvText);
  } catch {
    return {
      ...createEmptyRegistroData(),
      error: 'Falha de conexão ao carregar os dados publicados do Registro de Objeto.',
    };
  }
}
