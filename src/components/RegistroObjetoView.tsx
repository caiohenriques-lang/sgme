import React, { useEffect, useMemo, useState } from 'react';
import { Clock, ExternalLink, FileCheck2, Loader2 } from 'lucide-react';
import {
  MONITORED_REGISTROS,
  REGISTRO_OBJETO_JSON_URL,
  REGISTRO_TIMEZONE,
  RegistroObjetoJson,
  RegistroObjetoRecord,
  buildInmetroRegistroUrl,
  createEmptyRegistroJson,
  getRegistroStatusTone,
  isMonitoredRegistro,
  isUnavailableStatus,
} from '../shared/registroObjetoConfig';

function formatDateTimeBR(iso?: string | null): string | null {
  if (!iso) return null;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleString('pt-BR', {
    timeZone: REGISTRO_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function getStatusBadgeClasses(status: string): string {
  const tone = getRegistroStatusTone(status);
  if (tone === 'green') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (tone === 'red') {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  if (tone === 'neutral') {
    return 'bg-slate-50 text-slate-500 border-slate-200';
  }
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

function getStatusDotClass(status: string): string {
  const tone = getRegistroStatusTone(status);
  if (tone === 'green') return 'bg-emerald-500';
  if (tone === 'red') return 'bg-rose-500';
  if (tone === 'neutral') return 'bg-slate-400';
  return 'bg-amber-500';
}

function normalizeDisplayValue(value?: string): string {
  const trimmed = (value || '').trim();
  if (!trimmed || trimmed === '-' || trimmed === '–') return '—';
  return trimmed;
}

function normalizeMarcaModeloList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item || '').trim())
      .filter((item) => item.length > 0 && item !== '-' && item !== '—');
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed && trimmed !== '-' && trimmed !== '—') {
      return [trimmed];
    }
  }
  return [];
}

function normalizePayloadRecords(raw: unknown): RegistroObjetoJson | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as { checkedAt?: unknown; records?: unknown };
  if (!Array.isArray(obj.records) || obj.records.length === 0) return null;

  const byNumero = new Map<string, RegistroObjetoRecord>();
  for (const item of obj.records) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const num = String(rec.numeroRegistro || rec.numero || '').trim();
    if (!isMonitoredRegistro(num)) continue;

    byNumero.set(num, {
      numeroRegistro: num,
      status: normalizeDisplayValue(typeof rec.status === 'string' ? rec.status : ''),
      concessao: normalizeDisplayValue(typeof rec.concessao === 'string' ? rec.concessao : ''),
      marcaModelo: normalizeMarcaModeloList(rec.marcaModelo),
      url: buildInmetroRegistroUrl(num),
    });
  }

  if (byNumero.size === 0) return null;

  const ordered: RegistroObjetoRecord[] = MONITORED_REGISTROS.map((numeroRegistro) => {
    return (
      byNumero.get(numeroRegistro) || {
        numeroRegistro,
        status: '—',
        concessao: '—',
        marcaModelo: [],
        url: buildInmetroRegistroUrl(numeroRegistro),
      }
    );
  });

  return {
    checkedAt: typeof obj.checkedAt === 'string' ? obj.checkedAt : null,
    records: ordered,
  };
}

export const RegistroObjetoView: React.FC = () => {
  const [data, setData] = useState<RegistroObjetoJson>(() => createEmptyRegistroJson());
  const [hasJsonData, setHasJsonData] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    async function loadJson() {
      setLoading(true);
      try {
        const res = await fetch(`${REGISTRO_OBJETO_JSON_URL}?t=${Date.now()}`, {
          cache: 'no-store',
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || !contentType.includes('application/json')) {
          if (active) {
            setData(createEmptyRegistroJson());
            setHasJsonData(false);
          }
          return;
        }

        const raw = await res.json();
        const normalized = normalizePayloadRecords(raw);
        if (active) {
          if (normalized) {
            setData(normalized);
            setHasJsonData(true);
          } else {
            setData(createEmptyRegistroJson());
            setHasJsonData(false);
          }
        }
      } catch {
        if (active) {
          setData(createEmptyRegistroJson());
          setHasJsonData(false);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadJson();
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo<{
    total: number;
    ativos: number | null;
    alerta: number | null;
    pendentes: number | null;
  }>(() => {
    if (loading || !hasJsonData) {
      return {
        total: MONITORED_REGISTROS.length,
        ativos: null,
        alerta: null,
        pendentes: null,
      };
    }

    let ativos = 0;
    let alerta = 0;
    let pendentes = 0;

    for (const r of data.records) {
      if (isUnavailableStatus(r.status)) {
        pendentes += 1;
      } else {
        const tone = getRegistroStatusTone(r.status);
        if (tone === 'green') ativos += 1;
        else if (tone === 'red') alerta += 1;
        else pendentes += 1;
      }
    }

    return {
      total: MONITORED_REGISTROS.length,
      ativos,
      alerta,
      pendentes,
    };
  }, [data.records, hasJsonData, loading]);

  const formattedCheckedAt = formatDateTimeBR(data.checkedAt);

  const renderStatusCell = (statusRaw: string) => {
    const display = normalizeDisplayValue(statusRaw);
    if (isUnavailableStatus(display)) {
      return <span className="text-slate-400 font-medium">—</span>;
    }
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${getStatusBadgeClasses(
          display
        )}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotClass(display)}`} />
        {display}
      </span>
    );
  };

  const renderMarcaModelo = (items: string[]) => {
    if (!items || items.length === 0) {
      return <span className="text-slate-400 font-medium">—</span>;
    }
    return (
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <span
            key={item}
            className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800 text-[11px] font-medium"
          >
            {item}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header do Módulo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-5 h-5 text-blue-700" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
              Registro de Objeto — Inmetro
            </h2>
            {formattedCheckedAt && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Última verificação:{' '}
                  <strong className="text-slate-700 tabular-nums">{formattedCheckedAt}</strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Cards de Resumo */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-slate-500">Monitorados</div>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {summary.total}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-emerald-700">Ativos</div>
            <div className="text-xl font-extrabold text-emerald-800 tabular-nums mt-0.5">
              {summary.ativos ?? '—'}
            </div>
          </div>
          <div className="rounded-xl bg-rose-50/70 border border-rose-200 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-rose-700">Inativos / Excluídos</div>
            <div className="text-xl font-extrabold text-rose-800 tabular-nums mt-0.5">
              {summary.alerta ?? '—'}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-amber-800">Pendentes / Outros</div>
            <div className="text-xl font-extrabold text-amber-900 tabular-nums mt-0.5">
              {summary.pendentes ?? '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Estado inicial antes da primeira coleta automática */}
      {!loading && !hasJsonData && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-center gap-2 text-xs text-slate-700">
          <Clock className="w-4 h-4 text-slate-500 shrink-0" />
          <span className="font-medium">Aguardando primeira coleta automática.</span>
        </div>
      )}

      {/* Tabela Principal (Desktop) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4 whitespace-nowrap">PORTARIA</th>
                <th className="py-3 px-4 whitespace-nowrap">STATUS</th>
                <th className="py-3 px-4 whitespace-nowrap">CONCESSÃO</th>
                <th className="py-3 px-4">MARCA/MODELO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin text-blue-600 mx-auto mb-2" />
                    Carregando registros...
                  </td>
                </tr>
              ) : (
                data.records.map((record) => (
                  <tr key={record.numeroRegistro} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold whitespace-nowrap">
                      <a
                        href={record.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-blue-700 hover:text-blue-900 hover:underline"
                        title={`Abrir registro ${record.numeroRegistro} no portal oficial do Inmetro`}
                      >
                        <span className="tabular-nums">{record.numeroRegistro}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {renderStatusCell(record.status)}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap tabular-nums">
                      {normalizeDisplayValue(record.concessao)}
                    </td>
                    <td className="py-3 px-4">{renderMarcaModelo(record.marcaModelo)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Visualização Mobile (Cards) */}
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600 mx-auto mb-2" />
              Carregando registros...
            </div>
          ) : (
            data.records.map((record) => (
              <div key={record.numeroRegistro} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={record.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline"
                  >
                    <span className="tabular-nums">{record.numeroRegistro}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  {renderStatusCell(record.status)}
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-xs">
                  <div>
                    <span className="text-slate-500 font-medium">Concessão: </span>
                    <span className="text-slate-800 tabular-nums">
                      {normalizeDisplayValue(record.concessao)}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 font-medium block">Marca/Modelo:</span>
                    {renderMarcaModelo(record.marcaModelo)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
