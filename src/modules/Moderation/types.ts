export interface BanEntry {
  id: string;
  name: string;
  reason: string;
  bannedBy: string;
  bannedAt: number;
}

export interface BanStoreData {
  version: 1;
  entries: Record<string, BanEntry>;
}
