import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { ActiveTab, EquipmentRecord, FilterState } from './types';
import { fetchEquipmentData, parseBRDate } from './services/dataService';
import { DEFAULT_TAB, getPathForTab, normalizePathname, resolveTabFromPath } from './utils/routes';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { MapView, MapViewHandle, isValidLatLng } from './components/MapView';
import { IndicatorsView } from './components/IndicatorsView';
import { TableView } from './components/TableView';
import { GestaoContratualView } from './components/GestaoContratualView';
import { InterrupcoesView } from './components/InterrupcoesView';
import { InterrupcoesAuth } from './components/InterrupcoesAuth';
import { AfericoesView } from './components/AfericoesView';
import { RegistroObjetoView } from './components/RegistroObjetoView';
import { BHDigitalView } from './components/BHDigitalView';
import { LegislacaoView } from './components/LegislacaoView';
import { OutrosView } from './components/OutrosView';
import { EquipmentDetailModal } from './components/EquipmentDetailModal';
import { ReportView } from './components/ReportView';
import { FooterLegend } from './components/FooterLegend';
import { MobileBottomNav } from './components/MobileBottomNav';
import { VercelGuideModal } from './components/VercelGuideModal';
import { SmartphoneInstallPrompt } from './components/SmartphoneInstallPrompt';
import { AIAssistantModal } from './components/AIAssistantModal';
import { AIAssistantButton } from './components/AIAssistantButton';
import { Loader2, AlertTriangle, RefreshCw, WifiOff } from 'lucide-react';

const initialFilters: FilterState = {
  contrato: 'PRESET_NOVOS',
  contratos: ['2740/24', '2741/24', '2742/24'],
  regional: 'ALL',
  bairro: 'ALL',
  tipo: 'ALL',
  regionais: [],
  bairros: [],
  tipos: [],
  situacao: 'ALL',
  statusEmOperacao: false,
  statusEmImplantacao: false,
  statusRelocacao: false,
  condicao: 'ALL',
  os: 'ALL',
  codigos: [],
  dataInicioStart: '',
  dataInicioEnd: '',
  dataAceiteStart: '',
  dataAceiteEnd: '',
  searchQuery: '',
};

const emptyFilters: FilterState = {
  contrato: 'PRESET_NOVOS', // Mantém seleção dos contratos 2740/24, 2741/24 e 2742/24
  contratos: ['2740/24', '2741/24', '2742/24'],
  regional: 'ALL',
  bairro: 'ALL',
  tipo: 'ALL',
  regionais: [],
  bairros: [],
  tipos: [],
  situacao: 'ALL',
  statusEmOperacao: false,
  statusEmImplantacao: false,
  statusRelocacao: false,
  condicao: 'ALL',
  os: 'ALL',
  codigos: [],
  dataInicioStart: '',
  dataInicioEnd: '',
  dataAceiteStart: '',
  dataAceiteEnd: '',
  searchQuery: '',
};

export default function App() {
  useEffect(() => {
    document.title = "GEAPI-FE";
  }, []);

  const [records, setRecords] = useState<EquipmentRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | undefined>(undefined);
  const [isOfflineData, setIsOfflineData] = useState<boolean>(false);

  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => {
    if (typeof window === 'undefined') return DEFAULT_TAB;
    return resolveTabFromPath(window.location.pathname).tab;
  });

  const setActiveTab = useCallback((tab: ActiveTab) => {
    setActiveTabState(tab);
    if (typeof window === 'undefined') return;
    const nextPath = getPathForTab(tab);
    const currentPath = normalizePathname(window.location.pathname);
    if (currentPath !== nextPath) {
      window.history.pushState({ tab }, '', nextPath);
    }
  }, []);

  useEffect(() => {
    const { isKnownRoute } = resolveTabFromPath(window.location.pathname);
    if (!isKnownRoute) {
      window.history.replaceState({ tab: DEFAULT_TAB }, '', '/');
    }

    const handlePopState = () => {
      const { tab, isKnownRoute: known } = resolveTabFromPath(window.location.pathname);
      setActiveTabState(tab);
      if (!known) {
        window.history.replaceState({ tab: DEFAULT_TAB }, '', '/');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  const [isInterrupcoesAuthorized, setIsInterrupcoesAuthorized] = useState<boolean>(
    () => sessionStorage.getItem('geapi_interrupcoes_auth') === 'GEAPI_INTERRUPCOES_AUTHORIZED'
  );
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [resetSignal, setResetSignal] = useState<number>(0);
  
  const [selectedRecord, setSelectedRecord] = useState<EquipmentRecord | null>(null);
  const mapViewRef = useRef<MapViewHandle | null>(null);
  const [isVercelGuideOpen, setIsVercelGuideOpen] = useState<boolean>(false);
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState<boolean>(false);
  
  const showAIControls = true;

  // Load data from published Google Sheet CSV
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchEquipmentData();
      setRecords(data.records);
      setLastUpdated(data.lastUpdated);
      setIsOfflineData(Boolean(data.isOfflineFallback));
    } catch (err) {
      console.error('Failed to load Google Sheet:', err);
      setError('Não foi possível carregar os dados da planilha do Google. Verifique a conexão com a internet.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Atualização automática em segundo plano a cada 3 minutos
    const interval = setInterval(() => {
      loadData();
    }, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Helper function for crossed filters
  const recordMatchesFilters = (r: EquipmentRecord, currentFilters: FilterState, excludeKey?: string): boolean => {
    const novosContratos = ['2740/24', '2741/24', '2742/24'];
    const antigosContratos = ['2586/20', '2585/20', '2587/20'];

    // 1. Contrato
    if (excludeKey !== 'contrato') {
      if (currentFilters.contratos !== undefined) {
        if (currentFilters.contratos.length === 0) {
          return false;
        }
        const itemContrato = r.CONTRATO?.trim() || '';
        const match = currentFilters.contratos.some(
          (c) => itemContrato.includes(c) || c.includes(itemContrato)
        );
        if (!match) return false;
      } else if (currentFilters.contrato === 'PRESET_NOVOS') {
        if (!novosContratos.some((c) => r.CONTRATO?.includes(c))) return false;
      } else if (currentFilters.contrato === 'PRESET_ANTIGOS') {
        if (!antigosContratos.some((c) => r.CONTRATO?.includes(c))) return false;
      } else if (currentFilters.contrato !== 'ALL') {
        if (r.CONTRATO !== currentFilters.contrato) return false;
      }
    }

    // 2. Regional (Caixa de Seleção Múltipla)
    if (excludeKey !== 'regional') {
      if (currentFilters.regionais && currentFilters.regionais.length > 0) {
        if (!r.REGIONAL || !currentFilters.regionais.includes(r.REGIONAL.trim())) return false;
      } else if (currentFilters.regional && currentFilters.regional !== 'ALL') {
        if (r.REGIONAL?.trim() !== currentFilters.regional) return false;
      }
    }

    // 3. Bairro (Caixa de Seleção Múltipla)
    if (excludeKey !== 'bairro') {
      if (currentFilters.bairros && currentFilters.bairros.length > 0) {
        if (!r.BAIRRO || !currentFilters.bairros.includes(r.BAIRRO.trim())) return false;
      } else if (currentFilters.bairro && currentFilters.bairro !== 'ALL') {
        if (r.BAIRRO?.trim() !== currentFilters.bairro) return false;
      }
    }

    // 4. Tipo (Caixa de Seleção Múltipla)
    if (excludeKey !== 'tipo') {
      if (currentFilters.tipos && currentFilters.tipos.length > 0) {
        if (!r.TIPO || !currentFilters.tipos.includes(r.TIPO.trim())) return false;
      } else if (currentFilters.tipo && currentFilters.tipo !== 'ALL') {
        if (r.TIPO !== currentFilters.tipo) return false;
      }
    }

    // 5. Status do Equipamento (3 Checkboxes: Em Operação, Em Implantação, Relocação)
    if (excludeKey !== 'situacao' && excludeKey !== 'status') {
      const op = !!currentFilters.statusEmOperacao;
      const imp = !!currentFilters.statusEmImplantacao;
      const rel = !!currentFilters.statusRelocacao;

      if (op || imp || rel) {
        if (!(op && imp && rel)) {
          const sit = (r.Situação || '').toLowerCase().trim();
          const isOp = sit.includes('operação') || sit.includes('operacao');
          const isRel = sit.includes('relocação') || sit.includes('relocacao');
          const isImp = !isOp && !isRel;

          let match = false;
          if (op && isOp) match = true;
          if (imp && isImp) match = true;
          if (rel && isRel) match = true;

          if (!match) return false;
        }
      } else if (currentFilters.situacao && currentFilters.situacao !== 'ALL') {
        if (r.Situação !== currentFilters.situacao) return false;
      }
    }

    // 6. Condição
    if (excludeKey !== 'condicao') {
      if (currentFilters.condicao !== 'ALL' && (r.CONDIÇÃO || '').trim() !== currentFilters.condicao) return false;
    }

    // 7. OS
    if (excludeKey !== 'os') {
      if (currentFilters.os && currentFilters.os !== 'ALL' && r.OS?.trim() !== currentFilters.os) return false;
    }

    // 8. Codigos Multi-Selection
    if (excludeKey !== 'codigos') {
      if (currentFilters.codigos && currentFilters.codigos.length > 0) {
        if (!r.CÓDIGO || !currentFilters.codigos.includes(r.CÓDIGO.trim())) return false;
      }
    }

    // 10. Data início operação Range
    if (excludeKey !== 'dataInicio') {
      if (currentFilters.dataInicioStart || currentFilters.dataInicioEnd) {
        const itemDate = parseBRDate(r['Data início operação']);
        if (!itemDate) return false;
        if (currentFilters.dataInicioStart) {
          const startDate = parseBRDate(currentFilters.dataInicioStart);
          if (startDate && itemDate < startDate) return false;
        }
        if (currentFilters.dataInicioEnd) {
          const endDate = parseBRDate(currentFilters.dataInicioEnd);
          if (endDate && itemDate > endDate) return false;
        }
      }
    }

    // 11. Data de aceite Range
    if (excludeKey !== 'dataAceite') {
      if (currentFilters.dataAceiteStart || currentFilters.dataAceiteEnd) {
        const itemDate = parseBRDate(r['Data de aceite']);
        if (!itemDate) return false;
        if (currentFilters.dataAceiteStart) {
          const startDate = parseBRDate(currentFilters.dataAceiteStart);
          if (startDate && itemDate < startDate) return false;
        }
        if (currentFilters.dataAceiteEnd) {
          const endDate = parseBRDate(currentFilters.dataAceiteEnd);
          if (endDate && itemDate > endDate) return false;
        }
      }
    }

    // 12. Quick Search
    if (excludeKey !== 'searchQuery') {
      if (currentFilters.searchQuery) {
        const q = currentFilters.searchQuery.toLowerCase();
        const searchTarget = [
          r['ENDEREÇO COMPLETO'],
          r['ENDEREÇOS DOS EQUIPAMENTOS'],
          r.BAIRRO,
          r.CORREDOR,
          r.REGIONAL,
          r.CÓDIGO,
          r['Nº DE SÉRIE'],
          r.CONTRATADA,
          r.CONTRATO,
          r.TIPO,
          r.OS,
          r.Observações
        ]
          .join(' ')
          .toLowerCase();

        if (!searchTarget.includes(q)) return false;
      }
    }

    return true;
  };

  // Extract crossed-filtered unique values for filter dropdowns
  const availableContratos = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (recordMatchesFilters(r, filters, 'contrato')) {
        if (r.CONTRATO && r.CONTRATO.trim()) set.add(r.CONTRATO.trim());
      }
    });
    return Array.from(set).sort();
  }, [records, filters]);

  const availableRegionais = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (recordMatchesFilters(r, filters, 'regional')) {
        if (r.REGIONAL && r.REGIONAL.trim()) set.add(r.REGIONAL.trim());
      }
    });
    return Array.from(set).sort();
  }, [records, filters]);

  const availableBairros = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (recordMatchesFilters(r, filters, 'bairro')) {
        if (r.BAIRRO && r.BAIRRO.trim()) set.add(r.BAIRRO.trim());
      }
    });
    return Array.from(set).sort();
  }, [records, filters]);

  const availableTipos = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (recordMatchesFilters(r, filters, 'tipo')) {
        if (r.TIPO && r.TIPO.trim()) set.add(r.TIPO.trim());
      }
    });
    return Array.from(set).sort();
  }, [records, filters]);

  const availableSituacoes = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (recordMatchesFilters(r, filters, 'situacao')) {
        if (r.Situação && r.Situação.trim()) set.add(r.Situação.trim());
      }
    });
    return Array.from(set).sort();
  }, [records, filters]);

  const allKnownCondicoes = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      const val = (r.CONDIÇÃO || '').trim();
      if (val) set.add(val);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [records]);

  const condicaoFacet = useMemo(() => {
    const counts: Record<string, number> = {};
    allKnownCondicoes.forEach((c) => {
      counts[c] = 0;
    });

    let total = 0;
    records.forEach((r) => {
      if (recordMatchesFilters(r, filters, 'condicao')) {
        total += 1;
        const val = (r.CONDIÇÃO || '').trim();
        if (val) {
          counts[val] = (counts[val] || 0) + 1;
        }
      }
    });

    return {
      total,
      counts,
      options: allKnownCondicoes,
    };
  }, [records, filters, allKnownCondicoes]);

  const availableCondicoes = condicaoFacet.options;

  const availableOS = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (recordMatchesFilters(r, filters, 'os')) {
        if (r.OS && r.OS.trim()) set.add(r.OS.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [records, filters]);

  const availableCodigos = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (recordMatchesFilters(r, filters, 'codigos')) {
        if (r.CÓDIGO && r.CÓDIGO.trim()) set.add(r.CÓDIGO.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [records, filters]);

  // Clean up selected filter values if they become unavailable due to cross-filtering
  useEffect(() => {
    setFilters((prev) => {
      let updated = false;
      const next = { ...prev };

      // Clean selected codigos
      if (next.codigos && next.codigos.length > 0) {
        const validCodesSet = new Set(availableCodigos);
        const validCodigos = next.codigos.filter((code) => validCodesSet.has(code));
        if (validCodigos.length !== next.codigos.length) {
          next.codigos = validCodigos;
          updated = true;
        }
      }

      // Clean selected regionais
      if (next.regionais && next.regionais.length > 0) {
        const validRegionaisSet = new Set(availableRegionais);
        const validRegionais = next.regionais.filter((r) => validRegionaisSet.has(r));
        if (validRegionais.length !== next.regionais.length) {
          next.regionais = validRegionais;
          updated = true;
        }
      }

      // Clean selected bairros
      if (next.bairros && next.bairros.length > 0) {
        const validBairrosSet = new Set(availableBairros);
        const validBairros = next.bairros.filter((b) => validBairrosSet.has(b));
        if (validBairros.length !== next.bairros.length) {
          next.bairros = validBairros;
          updated = true;
        }
      }

      // Clean selected tipos
      if (next.tipos && next.tipos.length > 0) {
        const validTiposSet = new Set(availableTipos);
        const validTipos = next.tipos.filter((t) => validTiposSet.has(t));
        if (validTipos.length !== next.tipos.length) {
          next.tipos = validTipos;
          updated = true;
        }
      }

      // Reset single select dropdowns if selected value is no longer available
      if (next.regional !== 'ALL' && !availableRegionais.includes(next.regional)) {
        next.regional = 'ALL';
        updated = true;
      }
      if (next.bairro !== 'ALL' && !availableBairros.includes(next.bairro)) {
        next.bairro = 'ALL';
        updated = true;
      }
      if (next.tipo !== 'ALL' && !availableTipos.includes(next.tipo)) {
        next.tipo = 'ALL';
        updated = true;
      }
      if (next.situacao !== 'ALL' && !availableSituacoes.includes(next.situacao)) {
        next.situacao = 'ALL';
        updated = true;
      }
      if (next.condicao !== 'ALL' && !availableCondicoes.includes(next.condicao)) {
        next.condicao = 'ALL';
        updated = true;
      }
      if (next.os !== 'ALL' && !availableOS.includes(next.os)) {
        next.os = 'ALL';
        updated = true;
      }

      return updated ? next : prev;
    });
  }, [
    availableCodigos,
    availableRegionais,
    availableBairros,
    availableTipos,
    availableSituacoes,
    availableCondicoes,
    availableOS,
  ]);

  // Apply filters to records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => recordMatchesFilters(r, filters));
  }, [records, filters]);

  // Count items with coordinates in total dataset
  const coordCount = useMemo(() => {
    return records.filter((r) => r.hasValidCoord).length;
  }, [records]);

  const handleResetFilters = () => {
    setFilters(initialFilters);
  };

  const handleClearAllFilters = () => {
    setFilters(emptyFilters);
    setResetSignal((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-slate-900 font-sans antialiased">
      
      {/* Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        totalRecords={records.length}
        coordRecords={coordCount}
        loading={loading}
        onRefresh={loadData}
        lastUpdated={lastUpdated}
        onOpenAI={showAIControls ? () => setIsAIAssistantOpen(true) : undefined}
        isInterrupcoesAuthorized={isInterrupcoesAuthorized}
      />

      {/* Filter Bar - Hidden in Gestão Contratual, Interrupções, Aferições, Registro de Objeto, BHDIGITAL, Legislação, Outros and Relatórios */}
      {activeTab !== 'relatorios' && activeTab !== 'gestao_contratual' && activeTab !== 'interrupcoes' && activeTab !== 'afericoes' && activeTab !== 'registro_objeto' && activeTab !== 'bhdigital' && activeTab !== 'legislacao' && activeTab !== 'outros' && (
        <FilterBar
          activeTab={activeTab}
          filters={filters}
          setFilters={setFilters}
          availableContratos={availableContratos}
          availableRegionais={availableRegionais}
          availableBairros={availableBairros}
          availableTipos={availableTipos}
          availableSituacoes={availableSituacoes}
          availableCondicoes={availableCondicoes}
          condicaoTotalCount={condicaoFacet.total}
          condicaoCounts={condicaoFacet.counts}
          availableOS={availableOS}
          availableCodigos={availableCodigos}
          totalFiltered={filteredRecords.length}
          totalRecords={records.length}
          onReset={handleResetFilters}
          onClearAll={handleClearAllFilters}
        />
      )}

      {/* Main Container Content */}
      <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-3 sm:pb-4">
        
        {isOfflineData && records.length > 0 && (
          <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs text-amber-900 shadow-2xs">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Dados offline / última atualização conhecida:</strong> sem conexão com o Google Sheets
                {lastUpdated ? ` (${lastUpdated.toLocaleString('pt-BR')})` : ''}.
              </span>
            </div>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold px-2.5 py-1 rounded-lg border border-amber-300 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Tentar novamente</span>
            </button>
          </div>
        )}

        {loading && records.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-4 my-8 shadow-xs">
            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto" />
            <div>
              <h3 className="text-base font-bold text-slate-800">Carregando dados da Planilha GEAPI...</h3>
              <p className="text-xs text-slate-500 mt-1">
                Conectando à origem dos dados no Google Sheets ({records.length} equipamentos processados)
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center space-y-4 my-8 shadow-xs">
            <AlertTriangle className="w-12 h-12 text-rose-600 mx-auto" />
            <div>
              <h3 className="text-base font-bold text-rose-900">Erro ao Conectar à Planilha</h3>
              <p className="text-xs text-rose-700 mt-1 max-w-md mx-auto">{error}</p>
            </div>
            <button
              onClick={loadData}
              className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs px-4 py-2 rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Tentar Novamente</span>
            </button>
          </div>
        ) : (
          <>
            {/* Tab 1: Map View com Tabela Lista de Equipamentos Integrada Abaixo */}
            {activeTab === 'mapa' && (
              <div className="space-y-6">
                <MapView
                  ref={mapViewRef}
                  records={filteredRecords}
                  filters={filters}
                  onSelectRecord={(rec) => setSelectedRecord(rec)}
                />
                <TableView
                  records={filteredRecords}
                  onSelectRecord={(rec) => setSelectedRecord(rec)}
                  onRowClick={(rec) => {
                    if (rec && isValidLatLng(rec.lat, rec.lng)) {
                      mapViewRef.current?.focusEquipment(rec.lat!, rec.lng!, 18);
                    }
                  }}
                />
              </div>
            )}

            {/* Tab 2: Indicators Dashboard */}
            {activeTab === 'indicadores' && (
              <IndicatorsView
                records={filteredRecords}
                onSelectRecord={(rec) => setSelectedRecord(rec)}
                resetSignal={resetSignal}
                onClearAllFilters={handleClearAllFilters}
              />
            )}

            {/* Tab 3: Full Table View */}
            {activeTab === 'tabela' && (
              <TableView
                records={filteredRecords}
                onSelectRecord={(rec) => setSelectedRecord(rec)}
              />
            )}

            {/* Tab 4: Gestao Contratual (Replica Oficial da aba CONTROLE GERAL CTs) - Proteção Compartilhada */}
            {activeTab === 'gestao_contratual' && (
              isInterrupcoesAuthorized ? (
                <GestaoContratualView records={records} lastUpdated={lastUpdated} />
              ) : (
                <InterrupcoesAuth
                  title="Gestão Contratual"
                  themeColor="red"
                  onSuccess={() => setIsInterrupcoesAuthorized(true)}
                  onFailure={() => setActiveTab('mapa')}
                />
              )
            )}

            {/* Tab 5: Interrupções de Equipamentos (EQUIPAMENTOS OFF) - Proteção Exclusiva */}
            {activeTab === 'interrupcoes' && (
              isInterrupcoesAuthorized ? (
                <InterrupcoesView equipmentRecords={records} />
              ) : (
                <InterrupcoesAuth
                  onSuccess={() => setIsInterrupcoesAuthorized(true)}
                  onFailure={() => setActiveTab('mapa')}
                />
              )
            )}

            {/* Tab: Controle de Aferições - Mesma Proteção Compartilhada de Controle de Ofícios */}
            {activeTab === 'afericoes' && (
              isInterrupcoesAuthorized ? (
                <AfericoesView
                  records={records}
                  onSelectRecord={(rec) => setSelectedRecord(rec)}
                  lastUpdated={lastUpdated}
                  loading={loading}
                  onRefresh={loadData}
                />
              ) : (
                <InterrupcoesAuth
                  title="Controle de Aferições"
                  themeColor="blue"
                  onSuccess={() => setIsInterrupcoesAuthorized(true)}
                  onFailure={() => setActiveTab('mapa')}
                />
              )
            )}

            {/* Tab: Registro de Objeto (Inmetro) — 6 registros monitorados */}
            {activeTab === 'registro_objeto' && (
              <RegistroObjetoView />
            )}

            {/* Tab 6: BHDIGITAL */}
            {activeTab === 'bhdigital' && (
              <BHDigitalView />
            )}

            {/* Tab 7: Legislação */}
            {activeTab === 'legislacao' && (
              <LegislacaoView />
            )}

            {/* Tab 8: OUTROS */}
            {activeTab === 'outros' && (
              <OutrosView />
            )}
            
            {/* Tab 9: Relatorios */}
            {activeTab === 'relatorios' && (
              <ReportView records={records} />
            )}
          </>
        )}

      </main>

      {/* Footer Legend */}
      <FooterLegend
        loading={loading}
        onRefresh={loadData}
        lastUpdated={lastUpdated}
      />

      {/* Fixed Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        totalRecords={records.length}
        coordRecords={coordCount}
        isInterrupcoesAuthorized={isInterrupcoesAuthorized}
      />

      {/* Smartphone (Android & iOS) PWA Add to Home Screen Prompt */}
      <SmartphoneInstallPrompt />

      {/* Modals and Overlays */}
      <EquipmentDetailModal
        record={selectedRecord}
        allRecords={records}
        onSelectRecord={(rec) => setSelectedRecord(rec)}
        onClose={() => setSelectedRecord(null)}
      />

      <VercelGuideModal
        isOpen={isVercelGuideOpen}
        onClose={() => setIsVercelGuideOpen(false)}
      />

      {/* Floating AI Assistant Trigger Button (Oculto temporariamente) */}
      {showAIControls && (
        <AIAssistantButton
          onClick={() => setIsAIAssistantOpen(true)}
          isOpen={isAIAssistantOpen}
        />
      )}

      {/* AI Assistant Modal Window */}
      {showAIControls && (
        <AIAssistantModal
          isOpen={isAIAssistantOpen}
          onClose={() => setIsAIAssistantOpen(false)}
          records={records}
          filters={filters}
          setFilters={setFilters}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onSelectRecord={(rec) => setSelectedRecord(rec)}
        />
      )}

    </div>
  );
}
