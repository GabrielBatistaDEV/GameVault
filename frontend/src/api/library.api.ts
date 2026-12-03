import {
  GameStatus,
  LibraryResponse,
  LibrarySortBy,
  SyncSteamResponse,
  UserGame,
} from '../types';
import { http } from './http';

export interface LibraryFilters {
  status?: GameStatus | '';
  search?: string;
  minRating?: number | '';
  sortBy?: LibrarySortBy;
  page?: number;
  limit?: number;
}

export interface AddManualPayload {
  title: string;
  steamAppId?: number;
  coverUrl?: string;
  status: GameStatus;
  playtimeMinutes?: number;
  rating?: number;
  review?: string;
}

export interface UpdateLibraryPayload {
  status?: GameStatus;
  rating?: number | null;
  review?: string | null;
  playtimeMinutes?: number;
}

export const libraryApi = {
  async list(filters: LibraryFilters = {}): Promise<LibraryResponse> {
    const params: Record<string, string | number> = {
      page: filters.page ?? 1,
      limit: filters.limit ?? 12,
    };
    if (filters.status) params.status = filters.status;
    if (filters.search?.trim()) params.search = filters.search.trim();
    if (filters.minRating) params.minRating = filters.minRating;
    if (filters.sortBy) params.sortBy = filters.sortBy;

    const { data } = await http.get<LibraryResponse>('/library', { params });
    return data;
  },

  async syncSteam(): Promise<SyncSteamResponse> {
    const { data } = await http.post<SyncSteamResponse>('/library/sync');
    return data;
  },

  async addManual(payload: AddManualPayload): Promise<UserGame> {
    const { data } = await http.post<UserGame>('/library/manual', payload);
    return data;
  },

  async update(id: string, payload: UpdateLibraryPayload): Promise<UserGame> {
    const { data } = await http.patch<UserGame>(`/library/${id}`, payload);
    return data;
  },

  async remove(id: string): Promise<void> {
    await http.delete(`/library/${id}`);
  },
};
