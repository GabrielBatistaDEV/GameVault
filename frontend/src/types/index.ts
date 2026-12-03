export type GameStatus = 'BACKLOG' | 'PLAYING' | 'COMPLETED' | 'DROPPED';

export type LibrarySortBy = 'RECENT' | 'PLAYTIME_DESC' | 'PLAYTIME_ASC';

export const GAME_STATUS_LABELS: Record<GameStatus, string> = {
  BACKLOG: 'Backlog',
  PLAYING: 'Jogando',
  COMPLETED: 'Zerado',
  DROPPED: 'Dropado',
};

export interface User {
  id: string;
  name: string;
  email: string;
  steamId: string | null;
  steamPersonaName: string | null;
  steamAvatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Game {
  id: string;
  steamAppId: number | null;
  title: string;
  coverUrl: string | null;
  iconUrl: string | null;
  isManual: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserGame {
  id: string;
  userId: string;
  gameId: string;
  game: Game;
  status: GameStatus;
  playtimeMinutes: number;
  rating: number | null;
  review: string | null;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LibrarySummary {
  totalGames: number;
  backlog: number;
  playing: number;
  completed: number;
  dropped: number;
}

export interface LibraryResponse {
  items: UserGame[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  summary: LibrarySummary;
}

export interface SyncSteamResponse {
  imported: number;
  updated: number;
  total: number;
  syncedAt: string;
}
