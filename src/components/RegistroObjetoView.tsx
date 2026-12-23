import React, { useEffect, useState } from 'react';
import { AlertCircle, Clock, ExternalLink, FileCheck2, Loader2 } from 'lucide-react';
import {
  RegistroObjetoData,
  createEmptyRegistroData,
  getRegistroStatusTone,
  isUnavailableStatus,
} from '../shared/registroObjetoConfig';
import { fetchRegistroObjetoData } from '../services/registroObjetoService';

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

export const RegistroObjetoView: React.FC = () => {
  const [data, setData] = useState<RegistroObjetoData>(() => createEmptyRegistroData());
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      try {
        const result = await fetchRegistroObjetoData();
        if (active) {
          setData(result);
        }
      } catch {
        if (active) {
          setData({
            ...createEmptyRegistroData(),
            error: 'Falha de conexão ao carregar os dados publicados do Registro de Objeto.',
          });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const renderStatusCell = (statusRaw: string) => {
    if (isUnavailableStatus(statusRaw)) {
      return <span className="text-slate-400 font-medium">—</span>;
    }
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${getStatusBadgeClasses(
          statusRaw
        )}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotClass(statusRaw)}`} />
        {statusRaw}
      </span>
    );
  };

  const renderMarcaModelo = (items: string[], centered = false) => {
    if (!items || items.length === 0) {
      return <span className="text-slate-400 font-medium">—</span>;
    }
    return (
      <div className={`flex flex-wrap gap-1.5 ${centered ? 'justify-center' : ''}`}>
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
          </div>
        </div>
      </div>

      {/* Erro de leitura da fonte publicada */}
      {!loading && data.error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 flex items-center gap-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="font-medium">{data.error}</span>
        </div>
      )}

      {/* Estado inicial antes da primeira coleta automática */}
      {!loading && !data.error && !data.hasData && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-center gap-2 text-xs text-slate-700">
          <Clock className="w-4 h-4 text-slate-500 shrink-0" />
          <span className="font-medium">Aguardando primeira coleta automática.</span>
        </div>
      )}

      {/* Tabela Principal (Desktop) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4 text-center whitespace-nowrap">PORTARIA</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">STATUS</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">CONCESSÃO</th>
                <th className="py-3 px-4 text-center">MARCA/MODELO</th>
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
                    <td className="py-3 px-4 text-center font-bold whitespace-nowrap">
                      <a
                        href={record.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 text-blue-700 hover:text-blue-900 hover:underline"
                        title={`Abrir registro ${record.numeroRegistro} no portal oficial do Inmetro`}
                      >
                        <span className="tabular-nums">{record.numeroRegistro}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {renderStatusCell(record.status)}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-700 whitespace-nowrap tabular-nums">
                      {record.concessao || '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {renderMarcaModelo(record.marcaModelo, true)}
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
                    <span className="text-slate-800 tabular-nums">{record.concessao || '—'}</span>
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
