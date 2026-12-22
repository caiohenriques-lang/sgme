import React from 'react';
import { ActiveTab } from '../types';
import { Map, BarChart3, Table, Printer, FileSignature, AlertTriangle, Layers, LayoutGrid, Scale, Lock, Unlock, Gauge, FileCheck2 } from 'lucide-react';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  totalRecords: number;
  coordRecords: number;
  loading?: boolean;
  onRefresh?: () => void;
  onOpenVercelGuide?: () => void;
  onOpenAI?: () => void;
  lastUpdated?: Date;
  isInterrupcoesAuthorized?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  isInterrupcoesAuthorized = false,
}) => {
  const showRegistroObjetoTab = false;
  const showOutrosTab = false;
  const gridColsClass =
    showRegistroObjetoTab && showOutrosTab
      ? 'grid-cols-11'
      : showRegistroObjetoTab || showOutrosTab
        ? 'grid-cols-10'
        : 'grid-cols-9';

  return (
    <>
      {/* 1. Cabeçalho Institucional - Fluxo normal da página, sai naturalmente com a rolagem */}
      <div className="bg-white text-slate-900 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            
            {/* Top Right: Timbre / Logo Image */}
            <div className="flex items-center justify-center md:justify-end gap-2.5 shrink-0 w-full md:w-auto order-first md:order-last flex-wrap">
              <div className="flex items-center justify-center">
                <img
                  src="/logo_pbh_bhtrans.png"
                  alt="Timbre Oficial BHTRANS Prefeitura de Belo Horizonte"
                  className="h-11 sm:h-14 md:h-16 lg:h-[68px] w-auto object-contain transition-all"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            {/* Titles & Branding */}
            <div className="flex items-center gap-4 order-last md:order-first">
              <div className="rounded-xl shrink-0">
                <img
                  src="/icon.svg"
                  alt="Identidade Digital GEAPI"
                  className="w-[50px] h-[50px] md:w-[64px] md:h-[64px] object-contain rounded-xl"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 leading-tight">
                    GERÊNCIA DE ANÁLISE E PROCESSAMENTO DE INFRAÇÕES - GEAPI
                  </h1>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-0.5">
                  Fiscalização Eletrônica
                </p>
                <p className="text-[11px] text-slate-500 font-normal mt-0.5">
                  Desenvolvido por Caio Henriques de O. L. Cordeiro
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Barra dos Módulos - Fixa no topo durante a rolagem (sticky top-0) */}
      <header className="bg-white/95 backdrop-blur-xs text-slate-900 shadow-xs border-b border-slate-200/90 sticky top-0 z-40 transition-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
          <nav className={`hidden md:grid ${gridColsClass} w-full gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 border border-slate-200/90 shadow-2xs`}>
            
            {/* 1. Gestão Contratual - Vermelho-Escuro com indicador de cadeado */}
            <button
              onClick={() => setActiveTab('gestao_contratual')}
              className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                activeTab === 'gestao_contratual'
                  ? 'bg-red-800 border-red-800 text-white shadow-sm ring-2 ring-red-700/30'
                  : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-red-50 hover:border-red-400 hover:text-red-900 shadow-2xs'
              }`}
            >
              <FileSignature className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'gestao_contratual' ? 'text-white' : 'text-red-800 group-hover:text-red-900'}`} />
              <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                <span>Gestão</span>
                <span>Contratual</span>
              </div>

              {/* Selo do Cadeado no Canto Inferior Direito: Cinza quando bloqueado, Verde quando liberado */}
              <div className="absolute bottom-1 right-1 flex items-center justify-center">
                {!isInterrupcoesAuthorized ? (
                  <Lock className={`w-3 h-3 ${activeTab === 'gestao_contratual' ? 'text-slate-300' : 'text-slate-400'}`} title="Módulo protegido por senha" />
                ) : (
                  <Unlock className={`w-3 h-3 ${activeTab === 'gestao_contratual' ? 'text-emerald-200' : 'text-emerald-600'}`} title="Módulo autorizado na sessão" />
                )}
              </div>
            </button>

            {/* 2. Monitoramento Espacial - Azul */}
            <button
              onClick={() => setActiveTab('mapa')}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                activeTab === 'mapa'
                  ? 'bg-blue-600 border-blue-600 text-white shadow-sm ring-2 ring-blue-500/30'
                  : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 shadow-2xs'
              }`}
            >
              <Map className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'mapa' ? 'text-white' : 'text-blue-600 group-hover:text-blue-700'}`} />
              <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                <span>Monitoramento</span>
                <span>Espacial</span>
              </div>
            </button>

            {/* 3. Indicadores - Azul */}
            <button
              onClick={() => setActiveTab('indicadores')}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                activeTab === 'indicadores'
                  ? 'bg-blue-600 border-blue-600 text-white shadow-sm ring-2 ring-blue-500/30'
                  : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 shadow-2xs'
              }`}
            >
              <BarChart3 className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'indicadores' ? 'text-white' : 'text-blue-600 group-hover:text-blue-700'}`} />
              <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                <span>Indicadores</span>
              </div>
            </button>

            {/* 4. Lista de Equipamentos - Azul */}
            <button
              onClick={() => setActiveTab('tabela')}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                activeTab === 'tabela'
                  ? 'bg-blue-600 border-blue-600 text-white shadow-sm ring-2 ring-blue-500/30'
                  : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 shadow-2xs'
              }`}
            >
              <Table className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'tabela' ? 'text-white' : 'text-blue-600 group-hover:text-blue-700'}`} />
              <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                <span>Lista de</span>
                <span>Equipamentos</span>
              </div>
            </button>

            {/* 5. Relatórios - Azul */}
            <button
              onClick={() => setActiveTab('relatorios')}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                activeTab === 'relatorios'
                  ? 'bg-blue-600 border-blue-600 text-white shadow-sm ring-2 ring-blue-500/30'
                  : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 shadow-2xs'
              }`}
            >
              <Printer className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'relatorios' ? 'text-white' : 'text-blue-600 group-hover:text-blue-700'}`} />
              <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                <span>Relatórios</span>
              </div>
            </button>

            {/* 6. Controle de Aferições - Azul com indicador de cadeado */}
            <button
              onClick={() => setActiveTab('afericoes')}
              className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                activeTab === 'afericoes'
                  ? 'bg-blue-600 border-blue-600 text-white shadow-sm ring-2 ring-blue-500/30'
                  : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 shadow-2xs'
              }`}
            >
              <Gauge className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'afericoes' ? 'text-white' : 'text-blue-600 group-hover:text-blue-700'}`} />
              <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                <span>Controle de</span>
                <span>Aferições</span>
              </div>

              {/* Selo do Cadeado no Canto Inferior Direito: Cinza quando bloqueado, Verde quando liberado */}
              <div className="absolute bottom-1 right-1 flex items-center justify-center">
                {!isInterrupcoesAuthorized ? (
                  <Lock className={`w-3 h-3 ${activeTab === 'afericoes' ? 'text-slate-300' : 'text-slate-400'}`} title="Módulo protegido por senha" />
                ) : (
                  <Unlock className={`w-3 h-3 ${activeTab === 'afericoes' ? 'text-emerald-200' : 'text-emerald-600'}`} title="Módulo autorizado na sessão" />
                )}
              </div>
            </button>

            {/* 7. Registro de Objeto (Inmetro) - Azul (Oculta temporariamente) */}
            {showRegistroObjetoTab && (
              <button
                onClick={() => setActiveTab('registro_objeto')}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                  activeTab === 'registro_objeto'
                    ? 'bg-blue-600 border-blue-600 text-white shadow-sm ring-2 ring-blue-500/30'
                    : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 shadow-2xs'
                }`}
              >
                <FileCheck2 className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'registro_objeto' ? 'text-white' : 'text-blue-600 group-hover:text-blue-700'}`} />
                <div className="flex flex-col items-center text-[11.5px] font-bold leading-tight">
                  <span>Registro de</span>
                  <span>Objeto</span>
                </div>
              </button>
            )}

            {/* 8. Controle de Ofícios - Amarelo/Âmbar com indicador de cadeado */}
            <button
              onClick={() => setActiveTab('interrupcoes')}
              className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                activeTab === 'interrupcoes'
                  ? 'bg-amber-600 border-amber-600 text-white shadow-sm ring-2 ring-amber-500/30'
                  : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-amber-50 hover:border-amber-400 hover:text-amber-900 shadow-2xs'
              }`}
            >
              <AlertTriangle className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'interrupcoes' ? 'text-white' : 'text-amber-500 group-hover:text-amber-600'}`} />
              <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                <span>Controle de</span>
                <span>Ofícios</span>
              </div>

              {/* Selo do Cadeado no Canto Inferior Direito: Cinza quando bloqueado, Verde quando liberado */}
              <div className="absolute bottom-1 right-1 flex items-center justify-center">
                {!isInterrupcoesAuthorized ? (
                  <Lock className={`w-3 h-3 ${activeTab === 'interrupcoes' ? 'text-slate-300' : 'text-slate-400'}`} title="Módulo protegido por senha" />
                ) : (
                  <Unlock className={`w-3 h-3 ${activeTab === 'interrupcoes' ? 'text-emerald-200' : 'text-emerald-600'}`} title="Módulo autorizado na sessão" />
                )}
              </div>
            </button>

            {/* 8. BHDIGITAL - Amarelo/Âmbar */}
            <button
              onClick={() => setActiveTab('bhdigital')}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                activeTab === 'bhdigital'
                  ? 'bg-amber-600 border-amber-600 text-white shadow-sm ring-2 ring-amber-500/30'
                  : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-amber-50 hover:border-amber-400 hover:text-amber-900 shadow-2xs'
              }`}
            >
              <Layers className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'bhdigital' ? 'text-white' : 'text-amber-500 group-hover:text-amber-600'}`} />
              <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                <span>BHDIGITAL</span>
              </div>
            </button>

            {/* 8. Legislação - Tom #F5DEB3 (Wheat / Trigo) */}
            <button
              onClick={() => setActiveTab('legislacao')}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                activeTab === 'legislacao'
                  ? 'bg-[#F5DEB3] border-[#DEB887] text-[#45270c] font-bold shadow-sm ring-2 ring-[#DEB887]/50'
                  : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-[#F5DEB3]/30 hover:border-[#DEB887] hover:text-[#45270c] shadow-2xs'
              }`}
            >
              <Scale className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'legislacao' ? 'text-[#45270c]' : 'text-[#8B5A2B] group-hover:text-[#45270c]'}`} />
              <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                <span>Legislação</span>
              </div>
            </button>

            {/* 9. OUTROS - Verde Escuro (Oculta temporariamente) */}
            {showOutrosTab && (
              <button
                onClick={() => setActiveTab('outros')}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all duration-150 cursor-pointer min-h-[52px] text-center group ${
                  activeTab === 'outros'
                    ? 'bg-emerald-800 border-emerald-800 text-white shadow-sm ring-2 ring-emerald-700/30'
                    : 'bg-white/80 border-slate-200/80 text-slate-700 hover:bg-emerald-50 hover:border-emerald-400 hover:text-emerald-900 shadow-2xs'
                }`}
              >
                <LayoutGrid className={`w-4 h-4 shrink-0 mb-0.5 transition-colors ${activeTab === 'outros' ? 'text-white' : 'text-emerald-800 group-hover:text-emerald-900'}`} />
                <div className="flex flex-col items-center text-[12px] font-bold leading-tight">
                  <span>OUTROS</span>
                </div>
              </button>
            )}
          </nav>
        </div>
      </header>
    </>
  );
};

