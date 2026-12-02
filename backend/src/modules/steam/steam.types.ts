export interface SteamPlayerSummary {
  steamId: string;
  personaName: string;
  avatarUrl: string | null;
  profileUrl: string;
  communityVisibilityState: number;
}

export interface SteamOwnedGame {
  appId: number;
  title: string;
  playtimeMinutes: number;
  coverUrl: string;
  iconUrl: string | null;
}
