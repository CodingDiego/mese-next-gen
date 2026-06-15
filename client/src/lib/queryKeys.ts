export const queryKeys = {
  session: ['session'] as const,
  games: {
    all: ['games'] as const,
  },
  messages: {
    all: ['messages'] as const,
    list: (after = 0) => ['messages', 'list', { after }] as const,
  },
  mese: {
    all: ['mese'] as const,
    reports: ['mese', 'reports'] as const,
    report: (game: string) => ['mese', 'reports', game] as const,
  },
  rtmese: {
    all: ['rtmese'] as const,
    reports: ['rtmese', 'reports'] as const,
    report: (game: string) => ['rtmese', 'reports', game] as const,
  },
  admin: {
    all: ['admin'] as const,
    list: ['admin', 'list'] as const,
    meseReports: ['admin', 'mese', 'reports'] as const,
    meseReport: (game: string) => ['admin', 'mese', 'reports', game] as const,
    rtmeseReports: ['admin', 'rtmese', 'reports'] as const,
    rtmeseReport: (game: string) => ['admin', 'rtmese', 'reports', game] as const,
  },
};
