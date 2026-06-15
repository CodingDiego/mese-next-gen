export interface LoginCredentials {
  user: string;
  password: string;
}

export interface Subscribes {
  [game: string]: boolean;
}

/** HTTP payloads for MESE classic / realtime report views */
export interface MeseReportPayload {
  game: string;
  uid: number;
  players: string[];
  player_count?: number;
  now_period?: number;
  status?: number;
  settings?: Record<string, unknown>;
  data?: Record<string, unknown>;
  data_public?: Record<string, unknown>;
  decisions?: Record<string, unknown>;
  data_early?: Record<string, unknown>;
  next_settings?: Record<string, unknown>;
  last_data?: Record<string, unknown>;
  last_data_public?: Record<string, unknown>;
  progress?: number;
  playing?: boolean;
  delay?: number;
}
