import type { Item } from "./schema";

// The authored D11 sequence spans midnight while its story date remains fixed.
// Reorder only these messages, preserving the positions/order of all other days.
export const dayElevenChatIds = [
  "d11-intro-1", "d11-intro-2",
  "d11-player-1", "d11-shiyu-1",
  "d11-player-2", "d11-shiyu-2",
  "d11-player-3", "d11-shiyu-3", "d11-shiyu-4",
  "d11-player-4", "d11-shiyu-5", "d11-shiyu-6",
];
const rank = new Map(dayElevenChatIds.map((id,i) => [id,i]));
export function orderDayElevenChat<T extends Pick<Item,"id">>(items: T[]): T[] {
  const ordered=items.filter(item=>rank.has(item.id)).sort((a,b)=>rank.get(a.id)!-rank.get(b.id)!);
  let index=0;
  return items.map(item=>rank.has(item.id)?ordered[index++]:item);
}
export function dayElevenChatGap(previous: Pick<Item,"id">, current: Pick<Item,"id">, rawMinutes: number): number {
  return rank.has(previous.id) && rank.has(current.id) ? (rawMinutes + 1440) % 1440 : rawMinutes;
}
