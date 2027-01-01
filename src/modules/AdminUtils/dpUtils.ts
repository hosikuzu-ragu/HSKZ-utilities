const CHUNK_KEY_PATTERN = /^(.+):(__count|__chunk_\d+)$/;

export interface WorldDpEntry {
  key: string;
  rawKeys: string[];
  isChunked: boolean;
}

export function groupWorldDpEntries(ids: readonly string[]): WorldDpEntry[] {
  const map = new Map<string, WorldDpEntry>();

  for (const rawKey of ids) {
    const match = CHUNK_KEY_PATTERN.exec(rawKey);
    const logicalKey = match ? match[1] : rawKey;
    const isChunkPart = match !== null;

    const existing = map.get(logicalKey);
    if (existing) {
      existing.rawKeys.push(rawKey);
      if (isChunkPart) existing.isChunked = true;
    } else {
      map.set(logicalKey, {
        key: logicalKey,
        rawKeys: [rawKey],
        isChunked: isChunkPart,
      });
    }
  }

  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
