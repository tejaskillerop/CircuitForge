import { PartCategory, PartDefinition } from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const partRegistry = new Map<string, PartDefinition<any>>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerPart(def: PartDefinition<any>): void {
  partRegistry.set(def.id, def);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getPartDefinition(partId: string): PartDefinition<any> | undefined {
  return partRegistry.get(partId);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getAllParts(): PartDefinition<any>[] {
  return Array.from(partRegistry.values());
}

export function searchParts(query: string, category: PartCategory | 'all' = 'all') {
  const normalized = query.trim().toLowerCase();
  return getAllParts().filter((part) => {
    if (category !== 'all' && part.category !== category) {
      return false;
    }
    if (!normalized) return true;
    return (
      part.name.toLowerCase().includes(normalized) ||
      part.description.toLowerCase().includes(normalized) ||
      part.tags.some((t) => t.toLowerCase().includes(normalized))
    );
  });
}
