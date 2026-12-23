import type { ActiveTab } from '../types';

export const DEFAULT_TAB: ActiveTab = 'mapa';

export const TAB_TO_PATH: Record<ActiveTab, string> = {
  gestao_contratual: '/gestao-contratual',
  mapa: '/monitoramento',
  indicadores: '/indicadores',
  tabela: '/lista-equipamentos',
  relatorios: '/relatorios',
  afericoes: '/afericoes',
  registro_objeto: '/registro-objeto',
  interrupcoes: '/controle-oficios',
  bhdigital: '/bhdigital',
  legislacao: '/legislacao',
  outros: '/monitoramento',
};

const PATH_TO_TAB: Record<string, ActiveTab> = {
  '/gestao-contratual': 'gestao_contratual',
  '/monitoramento': 'mapa',
  '/indicadores': 'indicadores',
  '/lista-equipamentos': 'tabela',
  '/relatorios': 'relatorios',
  '/afericoes': 'afericoes',
  '/registro-objeto': 'registro_objeto',
  '/controle-oficios': 'interrupcoes',
  '/bhdigital': 'bhdigital',
  '/legislacao': 'legislacao',
};

export function normalizePathname(pathname: string): string {
  const cleaned = (pathname || '/').trim().replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned.toLowerCase();
}

export function resolveTabFromPath(pathname: string): {
  tab: ActiveTab;
  isKnownRoute: boolean;
} {
  const normalized = normalizePathname(pathname);
  if (normalized === '/') {
    return { tab: DEFAULT_TAB, isKnownRoute: true };
  }
  const matched = PATH_TO_TAB[normalized];
  if (matched) {
    return { tab: matched, isKnownRoute: true };
  }
  return { tab: DEFAULT_TAB, isKnownRoute: false };
}

export function getPathForTab(tab: ActiveTab): string {
  return TAB_TO_PATH[tab] || TAB_TO_PATH[DEFAULT_TAB];
}
