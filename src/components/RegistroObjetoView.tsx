import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  MONITORED_REGISTROS,
  REGISTRO_SCHEDULE_INFO,
  RegistroObjetoItem,
  RegistroObjetoSnapshot,
  createInitialSnapshot,
  getRegistroStatusTone,
  isUnavailableStatus,
} from '../shared/registroObjetoConfig';

function formatDateTimeBR(iso?: string | null): string {
  if (!iso) return 'Ainda não realizada';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'Ainda não realizada';
  return dt.toLocaleString('pt-BR', {
    timeZone: REGISTRO_SCHEDULE_INFO.timezone,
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

function normalizeDisplayStatus(status?: string): string {
  if (isUnavailableStatus(status)) return '—';
  return (status || '').trim();
}

export const RegistroObjetoView: React.FC = () => {
  const [snapshot, setSnapshot] = useState<RegistroObjetoSnapshot>(() => createInitialSnapshot());
  const [loading, setLoading] = useState<boolean>(true);
  const [checking, setChecking] = useState<boolean>(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackInfo, setFeedbackInfo] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setFeedbackError(null);
    try {
      const res = await fetch('/api/registro-objeto', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data: RegistroObjetoSnapshot = await res.json();
      const byNum = new Map((data.records || []).map((r) => [r.numero, r]));
      const orderedRecords: RegistroObjetoItem[] = MONITORED_REGISTROS.map((numero) => {
        const found = byNum.get(numero);
        if (found) {
          return {
            ...found,
            status: normalizeDisplayStatus(found.status),
            concessao: normalizeDisplayValue(found.concessao),
            marcaModelo: normalizeDisplayValue(found.marcaModelo),
            empresa: normalizeDisplayValue(found.empresa),
          };
        }
        return {
          numero,
          url: `https://registro.inmetro.gov.br/consulta/detalhe.aspx?pag=1&NumeroRegistro=${numero}`,
          status: '—',
          concessao: '—',
          marcaModelo: '—',
          empresa: '—',
          checkedAt: null,
          lastSuccessAt: null,
          ok: false,
        };
      });
      setSnapshot({
        ...createInitialSnapshot(),
        ...data,
        records: orderedRecords,
      });
    } catch {
      setFeedbackError('Não foi possível carregar os registros no momento.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  const handleManualCheck = async () => {
    if (checking) return;
    setChecking(true);
    setFeedbackError(null);
    setFeedbackInfo(null);
    try {
      const res = await fetch('/api/registro-objeto/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const payload = await res.json().catch(() => null);
      if (res.status === 429) {
        setFeedbackError(payload?.error || 'Aguarde alguns segundos antes de consultar novamente.');
        if (payload?.snapshot) setSnapshot(payload.snapshot);
        return;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      if (payload) {
        const normalizedRecords: RegistroObjetoItem[] = (payload.records || []).map(
          (r: RegistroObjetoItem) => ({
            ...r,
            status: normalizeDisplayStatus(r.status),
            concessao: normalizeDisplayValue(r.concessao),
            marcaModelo: normalizeDisplayValue(r.marcaModelo),
            empresa: normalizeDisplayValue(r.empresa),
          })
        );
        setSnapshot({
          ...createInitialSnapshot(),
          ...payload,
          records: normalizedRecords,
        });

        const failCount = normalizedRecords.filter((r) => !r.ok).length;
        if (failCount === 0) {
          setFeedbackInfo('Consulta concluída para os 6 registros.');
        } else if (failCount < MONITORED_REGISTROS.length) {
          setFeedbackInfo(
            `${MONITORED_REGISTROS.length - failCount} de ${MONITORED_REGISTROS.length} registros atualizados.`
          );
        }
        // When all 6 fail, the single environment banner above the table communicates it cleanly
      }
    } catch {
      setFeedbackError('Não foi possível realizar a consulta no momento.');
    } finally {
      setChecking(false);
    }
  };

  const hasValidRecords = useMemo(
    () =>
      Boolean(
        snapshot.hasValidSnapshot ||
          snapshot.records.some((r) => Boolean(r.lastSuccessAt) && !isUnavailableStatus(r.status))
      ),
    [snapshot.hasValidSnapshot, snapshot.records]
  );

  const isServiceUnavailable = useMemo(
    () =>
      Boolean(
        snapshot.serviceUnavailable ||
          (snapshot.lastCheckAt && snapshot.records.every((r) => !r.ok))
      ),
    [snapshot.serviceUnavailable, snapshot.lastCheckAt, snapshot.records]
  );

  const summary = useMemo(() => {
    let ativos = 0;
    let alerta = 0;
    let pendentes = 0;

    for (const r of snapshot.records) {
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
  }, [snapshot.records]);

  const renderStatusCell = (statusRaw: string) => {
    const display = normalizeDisplayStatus(statusRaw);
    if (display === '—') {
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

  return (
    <div className="space-y-4">
      {/* Header do Módulo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5 text-blue-700" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                Registro de Objeto — Inmetro
              </h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Última verificação:{' '}
                  <strong className="text-slate-700 tabular-nums">
                    {formatDateTimeBR(snapshot.lastCheckAt)}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualCheck}
            disabled={checking}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            {checking ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Verificando...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Verificar agora</span>
              </>
            )}
          </button>
        </div>

        {/* Cards de Resumo */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-slate-500">Monitorados</div>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">{summary.total}</div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-emerald-700">Ativos</div>
            <div className="text-xl font-extrabold text-emerald-800 tabular-nums mt-0.5">{summary.ativos}</div>
          </div>
          <div className="rounded-xl bg-rose-50/70 border border-rose-200 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-rose-700">Inativos / Excluídos</div>
            <div className="text-xl font-extrabold text-rose-800 tabular-nums mt-0.5">{summary.alerta}</div>
          </div>
          <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-amber-800">Pendentes / Outros</div>
            <div className="text-xl font-extrabold text-amber-900 tabular-nums mt-0.5">{summary.pendentes}</div>
          </div>
        </div>
      </div>

      {/* Alertas de Mudança de Status */}
      {snapshot.lastChanges.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-900">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">
              Mudança de status detectada ({snapshot.lastChanges.length}):
            </div>
            <ul className="space-y-0.5">
              {snapshot.lastChanges.map((change) => (
                <li key={change.numero}>
                  <strong>{change.numero}</strong>: {change.previousStatus} →{' '}
                  <strong>{change.currentStatus}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Aviso único de indisponibilidade do ambiente ou fallback de última verificação */}
      {!loading && isServiceUnavailable && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-slate-700">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="font-medium">
            {hasValidRecords
              ? 'Exibindo última verificação disponível.'
              : 'Não foi possível consultar o INMETRO neste ambiente.'}
          </span>
        </div>
      )}

      {/* Feedback de Ações */}
      {feedbackInfo && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackInfo}</span>
        </div>
      )}

      {feedbackError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{feedbackError}</span>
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
                <th className="py-3 px-4">EMPRESA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin text-blue-600 mx-auto mb-2" />
                    Carregando registros...
                  </td>
                </tr>
              ) : (
                snapshot.records.map((record) => (
                  <tr key={record.numero} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold whitespace-nowrap">
                      <a
                        href={record.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-blue-700 hover:text-blue-900 hover:underline"
                        title={`Abrir registro ${record.numero} no portal oficial do Inmetro`}
                      >
                        <span className="tabular-nums">{record.numero}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">{renderStatusCell(record.status)}</td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap tabular-nums">
                      {normalizeDisplayValue(record.concessao)}
                    </td>
                    <td className="py-3 px-4 text-slate-800 font-medium">
                      {normalizeDisplayValue(record.marcaModelo)}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {normalizeDisplayValue(record.empresa)}
                    </td>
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
            snapshot.records.map((record) => (
              <div key={record.numero} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={record.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline"
                  >
                    <span className="tabular-nums">{record.numero}</span>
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
                  <div>
                    <span className="text-slate-500 font-medium">Marca/Modelo: </span>
                    <span className="text-slate-800 font-medium">
                      {normalizeDisplayValue(record.marcaModelo)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Empresa: </span>
                    <span className="text-slate-800">{normalizeDisplayValue(record.empresa)}</span>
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
