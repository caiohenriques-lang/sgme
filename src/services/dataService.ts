import Papa from 'papaparse';
import { EquipmentRecord } from '../types';

export const SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTMqNFwW7A6_F2X16VVXddLQgovMI5sEAbUq1cgT0vF3CDGL1dGjYn5nciuxPpZCiF-_hyXHi8k-Bgt/pub?gid=226357776&single=true&output=csv';

export const ALL_SHEET_HEADERS = [
  'CONTRATO',
  'CONTRATADA',
  'Nº DE SÉRIE',
  'CÓDIGO',
  'COD LOG',
  'CORREDOR',
  'ENDEREÇOS DOS EQUIPAMENTOS',
  'SENTIDO',
  'BAIRRO',
  'REGIONAL',
  'ENDEREÇO COMPLETO',
  'FAIXAS',
  'TIPO',
  'Velocidade Fiscalizada',
  'OS',
  'Situação',
  'ANO',
  'Data início operação',
  'Data de aceite',
  'Data da Aferição',
  'Data de Vencimento da Aferição',
  'Data de Desligamento',
  'CONDIÇÃO',
  'DIF Pareado',
  'Observações',
  'Plano de Operação',
  'COORD_LAT_LONG',
  'Código Sem Faixa (kopp)',
  'REG. OBJ'
];

export function parseCoordinates(coordStr?: string): { lat?: number; lng?: number; hasValidCoord: boolean } {
  if (!coordStr || typeof coordStr !== 'string') {
    return { lat: undefined, lng: undefined, hasValidCoord: false };
  }

  const clean = coordStr.trim().replace(/[()[\]{}]/g, '');
  if (!clean) {
    return { lat: undefined, lng: undefined, hasValidCoord: false };
  }

  let pLat: number | undefined;
  let pLng: number | undefined;

  // Split por ';' ou vírgula única
  const commaCount = (clean.match(/,/g) || []).length;
  if (clean.includes(';')) {
    const parts = clean.split(';').map((p) => p.trim());
    if (parts.length === 2) {
      const parsed0 = parseFloat(parts[0].replace(',', '.'));
      const parsed1 = parseFloat(parts[1].replace(',', '.'));
      if (!isNaN(parsed0) && !isNaN(parsed1)) {
        pLat = parsed0;
        pLng = parsed1;
      }
    }
  } else if (commaCount === 1) {
    const parts = clean.split(',').map((p) => p.trim());
    if (parts.length === 2) {
      const parsed0 = parseFloat(parts[0].trim());
      const parsed1 = parseFloat(parts[1].trim());
      if (!isNaN(parsed0) && !isNaN(parsed1)) {
        pLat = parsed0;
        pLng = parsed1;
      }
    }
  }

  // Se não foi identificado pelo split, usa regex para extrair os 2 valores decimais
  if (pLat === undefined || pLng === undefined) {
    const matches = clean.match(/-?\d+(?:[.,]\d+)?/g);
    if (matches && matches.length >= 2) {
      const latVal = parseFloat(matches[0].replace(',', '.'));
      const lngVal = parseFloat(matches[1].replace(',', '.'));
      if (!isNaN(latVal) && !isNaN(lngVal)) {
        pLat = latVal;
        pLng = lngVal;
      }
    }
  }

  if (
    pLat !== undefined &&
    pLng !== undefined &&
    typeof pLat === 'number' &&
    typeof pLng === 'number' &&
    !isNaN(pLat) &&
    !isNaN(pLng) &&
    isFinite(pLat) &&
    isFinite(pLng) &&
    Math.abs(pLat) <= 90 &&
    Math.abs(pLng) <= 180 &&
    (pLat !== 0 || pLng !== 0)
  ) {
    return { lat: pLat, lng: pLng, hasValidCoord: true };
  }

  return { lat: undefined, lng: undefined, hasValidCoord: false };
}

export async function fetchEquipmentData(): Promise<{
  records: EquipmentRecord[];
  lastUpdated: Date;
  isOfflineFallback?: boolean;
}> {
  let csvText = '';
  const cacheBust = Date.now();
  const bustedSheetUrl = SHEET_CSV_URL.includes('?')
    ? `${SHEET_CSV_URL}&_cb=${cacheBust}`
    : `${SHEET_CSV_URL}?_cb=${cacheBust}`;
  const urls = [
    bustedSheetUrl,
    `https://corsproxy.io/?${encodeURIComponent(bustedSheetUrl)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(bustedSheetUrl)}`
  ];

  for (const url of urls) {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (response.ok) {
        const text = await response.text();
        if (text && text.includes('CONTRATO')) {
          csvText = text;
          break;
        }
      }
    } catch (err) {
      console.warn(`Attempt failed for ${url}:`, err);
    }
  }

  if (!csvText) {
    // Attempt to load from localStorage cache if fetch failed
    const cachedData = localStorage.getItem('geapi_equipment_data_cache_v2') || localStorage.getItem('geapi_equipment_data_cache');
    if (cachedData) {
      try {
        const parsed = JSON.parse(cachedData);
        if (parsed && Array.isArray(parsed.records) && parsed.records.length > 0) {
          return {
            records: parsed.records,
            lastUpdated: new Date(parsed.lastUpdated || Date.now()),
            isOfflineFallback: true,
          };
        }
      } catch (cacheErr) {
        console.error('Failed to parse cache:', cacheErr);
      }
    }
    throw new Error('Não foi possível carregar a planilha do Google Sheets. Verifique a conexão com a internet ou permissões de acesso.');
  }

  return new Promise((resolve, reject) => {
    Papa.parse(csvText, {
      header: true,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        const records: EquipmentRecord[] = (results.data as Record<string, string>[]).map(
          (row, index) => {
            const coordStr = (row['COORD_LAT_LONG'] || '').trim();
            const { lat, lng, hasValidCoord } = parseCoordinates(coordStr);

            const faixasRaw = row['FAIXAS'] || '0';
            const faixas = parseInt(faixasRaw, 10) || 0;

            const regObjVal = (
              row['REG. OBJ.'] ||
              row['REG. OBJ'] ||
              row['REG.OBJ'] ||
              row['REG OBJ'] ||
              row['REG_OBJ'] ||
              row['Registro do Objeto'] ||
              ''
            ).trim();

            const planoOperacaoVal = (
              row['Plano de Operação'] ||
              row['Plano de Operacao'] ||
              row['PLANO DE OPERAÇÃO'] ||
              row['PLANO DE OPERACAO'] ||
              row['Plano de operação'] ||
              row['Plano de operacao'] ||
              row['Plano de Operação '] ||
              row['PLANO DE OPERAÇÃO '] ||
              ''
            ).trim();

            const rawFields: Record<string, string> = {};
            ALL_SHEET_HEADERS.forEach((header) => {
              let val = '';
              if (header === 'Data início operação') {
                val = row['Data de Início  da Operação'] ?? row['Data de Início da Operação'] ?? row['Data início operação'] ?? '';
              } else if (header === 'Data de aceite') {
                val = row['Data de Aceite'] ?? row['Data de aceite'] ?? '';
              } else if (header === 'Data de Desligamento') {
                val = row['Data de Desligamento'] ?? row['Data de desligamento'] ?? row['Data Desligamento'] ?? row['DATA DE DESLIGAMENTO'] ?? row['Data de Desligamento '] ?? '';
              } else if (header === 'REG. OBJ' || header === 'Registro do Objeto') {
                val = regObjVal;
              } else if (header === 'Plano de Operação') {
                val = planoOperacaoVal;
              } else {
                val = row[header] !== undefined ? String(row[header]) : '';
              }

              val = String(val).trim();
              if (val.toUpperCase().includes('#VALUE')) {
                val = 'Em implantação';
              }
              rawFields[header] = val;
            });

            let anoStr = (row['ANO'] || '').trim();
            if (anoStr.toUpperCase().includes('#VALUE')) {
              anoStr = 'Em implantação';
            }

            return {
              CONTRATO: (row['CONTRATO'] || '').trim(),
              CONTRATADA: (row['CONTRATADA'] || '').trim(),
              'Nº DE SÉRIE': (row['Nº DE SÉRIE'] || '').trim(),
              CÓDIGO: (row['CÓDIGO'] || '').trim(),
              'COD LOG': (row['COD LOG'] || '').trim(),
              CORREDOR: (row['CORREDOR'] || '').trim(),
              'ENDEREÇOS DOS EQUIPAMENTOS': (row['ENDEREÇOS DOS EQUIPAMENTOS'] || '').trim(),
              SENTIDO: (row['SENTIDO'] || '').trim(),
              BAIRRO: (row['BAIRRO'] || '').trim(),
              REGIONAL: (row['REGIONAL'] || '').trim(),
              'ENDEREÇO COMPLETO': (row['ENDEREÇO COMPLETO'] || '').trim(),
              FAIXAS: faixas,
              FAIXAS_RAW: faixasRaw,
              TIPO: (row['TIPO'] || '').trim(),
              'Velocidade Fiscalizada': (row['Velocidade Fiscalizada'] || '').trim(),
              OS: (row['OS'] || '').trim(),
              Situação: (row['Situação'] || '').trim(),
              ANO: anoStr,
              'Data início operação': (row['Data de Início  da Operação'] || row['Data de Início da Operação'] || row['Data início operação'] || '').trim(),
              'Data de aceite': (row['Data de Aceite'] || row['Data de aceite'] || '').trim(),
              'Data da Aferição': (row['Data da Aferição'] || '').trim(),
              'Data de Vencimento da Aferição': (row['Data de Vencimento da Aferição'] || '').trim(),
              'Data de Desligamento': (row['Data de Desligamento'] || row['Data de desligamento'] || row['Data Desligamento'] || row['DATA DE DESLIGAMENTO'] || row['Data de Desligamento '] || '').trim(),
              CONDIÇÃO: (row['CONDIÇÃO'] || '').trim(),
              'DIF Pareado': (row['DIF Pareado'] || '').trim(),
              Observações: (row['Observações'] || '').trim(),
              'Plano de Operação': planoOperacaoVal,
              COORD_LAT_LONG: coordStr,
              'Código Sem Faixa (kopp)': (row['Código Sem Faixa (kopp)'] || '').trim(),
              'REG. OBJ': regObjVal,
              
              lat,
              lng,
              hasValidCoord,
              id: `eq-${index}-${row['CÓDIGO'] || index}`,
              rawFields
            };
          }
        );

        // Cache successful records in localStorage
        try {
          localStorage.setItem(
            'geapi_equipment_data_cache_v2',
            JSON.stringify({ records, lastUpdated: new Date().toISOString() })
          );
        } catch (e) {
          console.warn('Could not save data to localStorage cache:', e);
        }

        resolve({
          records,
          lastUpdated: new Date(),
          isOfflineFallback: false,
        });
      },
      error: (error: Error) => {
        reject(error);
      }
    });
  });
}

/**
 * Helper to parse BR date strings (DD/MM/YYYY) into Date objects for comparisons
 */
export function parseBRDate(dateStr: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.trim().split('/');
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    if (
      !isNaN(day) &&
      !isNaN(month) &&
      !isNaN(year) &&
      day >= 1 &&
      day <= 31 &&
      month >= 0 &&
      month <= 11 &&
      year >= 1900 &&
      year <= 2100
    ) {
      const date = new Date(year, month, day);
      if (
        date.getFullYear() === year &&
        date.getMonth() === month &&
        date.getDate() === day
      ) {
        return date;
      }
    }
  }
  return null;
}
