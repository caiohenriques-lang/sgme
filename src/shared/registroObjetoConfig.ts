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

export function buildInmetroRegistroUrl(numero: MonitoredRegistroNumero): string {
  return `${INMETRO_DETALHE_BASE_URL}${numero}`;
}

export const MONITORED_REGISTRO_ITEMS: ReadonlyArray<{
  numero: MonitoredRegistroNumero;
  url: string;
}> = MONITORED_REGISTROS.map((numero) => ({
  numero,
  url: buildInmetroRegistroUrl(numero),
}));

export function isMonitoredRegistro(value: string): value is MonitoredRegistroNumero {
  return (MONITORED_REGISTROS as readonly string[]).includes(value);
}

export type RegistroStatusTone = 'green' | 'amber' | 'red' | 'neutral';

export interface InmetroDiagnosticResult {
  reachable: boolean;
  httpStatus: number | null;
  elapsedMs: number;
  errorCode: string | null;
}

export interface RegistroObjetoItem {
  numero: MonitoredRegistroNumero;
  url: string;
  status: string;
  concessao: string;
  marcaModelo: string;
  empresa: string;
  checkedAt: string | null;
  lastSuccessAt: string | null;
  ok: boolean;
  errorMessage?: string;
}

export interface RegistroStatusChange {
  numero: MonitoredRegistroNumero;
  url: string;
  previousStatus: string;
  currentStatus: string;
  changedAt: string;
  isCriticalAlert: boolean;
}

export interface RegistroEmailDeliveryResult {
  sent: boolean;
  skipped: boolean;
  reason?: string;
  sentAt?: string;
  isAlert?: boolean;
  recipientCount?: number;
}

export interface RegistroObjetoSnapshot {
  version: 1;
  lastCheckAt: string | null;
  lastWeeklyRunKey: string | null;
  serviceUnavailable?: boolean;
  hasValidSnapshot?: boolean;
  records: RegistroObjetoItem[];
  lastChanges: RegistroStatusChange[];
  lastEmailResult?: RegistroEmailDeliveryResult;
  schedule: {
    timezone: string;
    dayOfWeek: string;
    time: string;
    description: string;
  };
}

export const REGISTRO_SCHEDULE_INFO = {
  timezone: 'America/Sao_Paulo',
  dayOfWeek: 'Segunda-feira',
  time: '08:00',
  description: 'Toda segunda-feira às 08:00 (horário de Brasília)',
} as const;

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
  return (
    !norm ||
    norm === '-' ||
    norm === '—' ||
    norm === '–' ||
    norm.includes('aguardando consulta') ||
    norm.includes('erro de consulta') ||
    norm.includes('indisponivel')
  );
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
    norm.includes('revogado') ||
    norm.includes('vencido') ||
    norm.includes('indeferido') ||
    norm.includes('encerrado') ||
    norm.includes('reprovado')
  ) {
    return 'red';
  }

  if (
    norm === 'ativo' ||
    norm.includes('concedido') ||
    norm.includes('vigente') ||
    norm.includes('deferido') ||
    (norm.includes('ativo') && !norm.includes('inativo') && !norm.includes('desativ'))
  ) {
    return 'green';
  }

  return 'amber';
}

export function createInitialRegistroRecords(): RegistroObjetoItem[] {
  return MONITORED_REGISTRO_ITEMS.map(({ numero, url }) => ({
    numero,
    url,
    status: '—',
    concessao: '—',
    marcaModelo: '—',
    empresa: '—',
    checkedAt: null,
    lastSuccessAt: null,
    ok: false,
  }));
}

export function createInitialSnapshot(): RegistroObjetoSnapshot {
  return {
    version: 1,
    lastCheckAt: null,
    lastWeeklyRunKey: null,
    serviceUnavailable: false,
    hasValidSnapshot: false,
    records: createInitialRegistroRecords(),
    lastChanges: [],
    schedule: { ...REGISTRO_SCHEDULE_INFO },
  };
}
