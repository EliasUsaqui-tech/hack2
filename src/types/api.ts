// Enums del backend (de la doc oficial)
export type Species = 'BLOBITO' | 'CHISPA' | 'GRUNON' | 'DORMILON' | 'GLITCHY';
export type VitalState = 'ESTABLE' | 'HAMBRIENTO' | 'AGITADO' | 'MUTANDO' | 'CRITICO';
export type SignalType =
  | 'HAMBRE' | 'ABANDONO' | 'MUTACION' | 'FUGA'
  | 'CONFLICTO' | 'REPRODUCCION_MASIVA' | 'SENAL_CORRUPTA';
export type Severity = 'LEVE' | 'MODERADO' | 'GRAVE' | 'CRITICO';
export type SignalStatus = 'RECIBIDA' | 'PROCESANDO' | 'ATENDIDA';
export type UpdatableStatus = 'PROCESANDO' | 'ATENDIDA';
export type Climate = 'PIXEL_FOREST' | 'NEON_CAVE' | 'CLOUD_AQUARIUM' | 'RETRO_ARCADE';
export type SortKey = 'name,asc' | 'updatedAt,desc' | 'chaosIndex,desc';

// Auth
export interface User {
  id: string;
  displayName: string;
  email: string;
  teamCode: string;
  role: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: User;
}

// Dashboard
export interface DashboardSummary {
  totalTropels: number;
  criticalTropels: number;
  openSignals: number;
  sectorStabilityAvg: number;
  signalsBySeverity: Record<Severity, number>;
  generatedAt: string;
}

// Tropel
export interface SectorRef {
  id: string;
  name: string;
  sectorCode: string;
}

export interface Tropel {
  id: string;
  name: string;
  species: Species;
  vitalState: VitalState;
  energyLevel: number;
  chaosIndex: number;
  mutationStage: number;
  guardianName: string;
  sector: SectorRef;
  createdAt: string;
  updatedAt: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  size: number;
}

// Signals
export interface TropelRef {
  id: string;
  name: string;
  species: Species;
}

export interface Signal {
  id: string;
  signalType: SignalType;
  severity: Severity;
  status: SignalStatus;
  rawContent: string;
  tropel: TropelRef;
  createdAt: string;
  updatedAt: string;
}

export interface SignalFeed {
  items: Signal[];
  nextCursor: string | null;
  hasMore: boolean;
  totalEstimate: number;
}

// Sectors
export interface Sector {
  id: string;
  sectorCode: string;
  name: string;
  climate: Climate;
  capacity: number;
  currentLoad: number;
  stabilityLevel: number;
}

export interface SectorListResponse {
  items: Sector[];
}

export interface StageMetrics {
  stability: number;
  energy: number;
  alerts: number;
}

export interface SectorStage {
  id: string;
  order: number;
  title: string;
  narrative: string;
  dominantEvent: string;
  metrics: StageMetrics;
  assetKey: string;
  colorToken: string;
  progress: number;
}

export interface SectorStoryResponse {
  sector: {
    id: string;
    name: string;
    climate: Climate;
  };
  stages: SectorStage[];
}

// Constantes para filtros
export const SPECIES_VALUES: Species[] = ['BLOBITO', 'CHISPA', 'GRUNON', 'DORMILON', 'GLITCHY'];
export const VITAL_STATE_VALUES: VitalState[] = ['ESTABLE', 'HAMBRIENTO', 'AGITADO', 'MUTANDO', 'CRITICO'];
export const SIGNAL_TYPE_VALUES: SignalType[] = [
  'HAMBRE', 'ABANDONO', 'MUTACION', 'FUGA', 'CONFLICTO', 'REPRODUCCION_MASIVA', 'SENAL_CORRUPTA',
];
export const SEVERITY_VALUES: Severity[] = ['LEVE', 'MODERADO', 'GRAVE', 'CRITICO'];
export const STATUS_VALUES: SignalStatus[] = ['RECIBIDA', 'PROCESANDO', 'ATENDIDA'];
export const SORT_VALUES: SortKey[] = ['name,asc', 'updatedAt,desc', 'chaosIndex,desc'];
export const SIZE_VALUES = [10, 20, 50] as const;
