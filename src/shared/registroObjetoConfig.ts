export const MONITORED_REGISTROS = [
  '007549/2013',
  '009561/2014',
  '006306/2017',
  '003527/2014',
  '010129/2013',
  '009846/2019',
] as const;

export type MonitoredRegistroNumero = (typeof MONITORED_REGISTROS)[number];

export const INMETRO_DETALHE_BASE_URL =
  'https://registro.inmetro.gov.br/consulta/detalhe.aspx?pag=1&NumeroRegistro=';

export const REGISTRO_OBJETO_JSON_URL = '/data/registro-objeto.json';

export const REGISTRO_TIMEZONE = 'America/Sao_Paulo';

export function buildInmetroRegistroUrl(numero: MonitoredRegistroNumero): string {
  return `${INMETRO_DETALHE_BASE_URL}${numero}`;
}

export function isMonitoredRegistro(value: string): value is MonitoredRegistroNumero {
  return (MONITORED_REGISTROS as readonly string[]).includes(value);
}

export type RegistroStatusTone = 'green' | 'amber' | 'red' | 'neutral';

export interface RegistroObjetoRecord {
  numeroRegistro: MonitoredRegistroNumero;
  status: string;
  concessao: string;
  marcaModelo: string[];
  url: string;
}

export interface RegistroObjetoJson {
  checkedAt: string | null;
  records: RegistroObjetoRecord[];
}

export function normalizeRegistroStatus(statusRaw?: string): string {
  return (statusRaw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function isUnavailableStatus(statusRaw?: string): boolean {
  const norm = normalizeRegistroStatus(statusRaw);
  return !norm || norm === '-' || norm === '—' || norm === '–' || norm.includes('aguardando');
}

export function getRegistroStatusTone(statusRaw?: string): RegistroStatusTone {
  if (isUnavailableStatus(statusRaw)) {
    return 'neutral';
  }

  const norm = normalizeRegistroStatus(statusRaw);

  if (
    norm.includes('inativo') ||
    norm.includes('excluido') ||
    norm.includes('cancelado') ||
    norm.includes('revogado')
  ) {
    return 'red';
  }

  if (norm === 'ativo' || (norm.includes('ativo') && !norm.includes('inativo') && !norm.includes('desativ'))) {
    return 'green';
  }

  return 'amber';
}

export function createEmptyRegistroJson(): RegistroObjetoJson {
  return {
    checkedAt: null,
    records: MONITORED_REGISTROS.map((numeroRegistro) => ({
      numeroRegistro,
      status: '—',
      concessao: '—',
      marcaModelo: [],
      url: buildInmetroRegistroUrl(numeroRegistro),
    })),
  };
}
