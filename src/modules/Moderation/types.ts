export type BanMatchType = "id" | "name";

export interface BanEntry {
  id: string;
  matchType: BanMatchType;
  name: string;
  reason: string;
  bannedBy: string;
  bannedAt: number;
}

export interface BanStoreData {
  version: 1;
  entries: Record<string, BanEntry>;
}
