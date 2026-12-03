import type { Item } from "./schema";

// Authored order is independent of HH:mm, which wraps at midnight while the story date stays fixed.
// Local scripted messages are identified by their saved day and original insertion order.
export const storyChatOrder: Record<number,string[]> = {
  1: ["d1-shiyu-01","d1-shiyu-02","d1-shiyu-03","d1-shiyu-04","local:1","local:2","d1-shiyu-reply-01","d1-shiyu-reply-02","d1-shiyu-reply-03","d1-shiyu-reply-04","d1-shared-note-message"],
  2: ["d2-shiyu-01","local:1","local:2","local:3","local:4","d2-shiyu-reply-01","d2-shiyu-reply-02","d2-shiyu-reply-03","d2-shiyu-reply-04","d2-extra-player-1","d2-afternoon-1","d2-afternoon-2","d2-afternoon-3","d2-afternoon-4","d2-afternoon-5","d2-afternoon-6","d2-afternoon-7","d2-afternoon-8","d2-afternoon-9","d2-afternoon-10","d2-afternoon-11","d2-extra-player-2","d2-extra-player-3","d2-extra-player-4","d2-extra-answer-4-1","d2-extra-answer-4-2","d2-extra-player-5","d2-extra-player-6","d2-extra-player-7","d2-extra-answer-7-1","d2-extra-answer-7-2","d2-extra-player-8","d2-extra-answer-8-1"],
  3: ["d3-shiyu-01","d3-shiyu-02","d3-shiyu-03","local:1","local:2","d3-shiyu-04","d3-shiyu-05","d3-shiyu-evening-01","d3-shiyu-evening-02","d3-shiyu-evening-03"],
  4: ["d4-player-01","d4-shiyu-01","d4-player-03","d4-shiyu-02","d4-shiyu-photo","d4-player-04","d4-player-05","d4-player-06","d4-player-07","d4-shiyu-03","d4-shiyu-04","d4-shiyu-05","d4-shiyu-06","d4-player-08","d4-shiyu-08","d4-shiyu-10"],
  5: ["local:1","d5-shiyu-01","d5-shiyu-02","local:2","local:3","d5-shiyu-03","d5-shiyu-withdrawn","d5-shiyu-04","d5-player-04"],
  6: ["d6-msg-01","d6-msg-02","d6-msg-03","d6-msg-04","d6-msg-05","d6-msg-06","d6-msg-07","d6-msg-07a","d6-msg-07b","d6-msg-07c","d6-msg-07d","d6-msg-07e","d6-msg-07f","d6-msg-07g","d6-msg-08","d6-msg-09","d6-msg-10","d6-msg-11","d6-msg-11a","d6-msg-11b","d6-msg-12","d6-msg-13","d6-msg-14","d6-msg-15"],
  7: ["d7-msg-01","d7-msg-02","d7-msg-03","d7-msg-04","local:1","local:2","d7-sticker","local:3","d7-middle-1","d7-middle-2","local:4","d7-final-1","d7-final-2","d7-final-3"],
  8: ["d8-player-1","d8-player-2","d8-player-3","d8-player-4","d8-player-5","d8-shiyu-1","d8-shiyu-2","d8-shiyu-3","d8-player-6","d8-player-7","d8-player-8","d8-player-9","d8-shiyu-4","d8-shiyu-5","d8-shiyu-6"],
  9: ["d9-player-1","d9-player-2","d9-shiyu-1","d9-player-3","d9-shiyu-2","d9-shiyu-3","d9-player-4","d9-shiyu-4","d9-player-5","d9-shiyu-5","d9-player-6","d9-player-7","d9-shiyu-6","d9-shiyu-7","d9-shop-shiyu-1","d9-shop-player-1","d9-shop-shiyu-2","d9-shop-shiyu-3","d9-shop-player-2","d9-shop-player-3","d9-shop-shiyu-4","d9-shop-shiyu-5","d9-shop-shiyu-6","d9-shop-player-4","d9-shop-shiyu-7"],
  10: ["d10-intro-1","d10-intro-2","d10-player-1","d10-shiyu-1","d10-shiyu-2","d10-player-2","d10-shiyu-3","d10-player-3","d10-shiyu-4","d10-player-4","d10-player-5","d10-shiyu-5"],
  11: ["d11-intro-1","d11-intro-2","d11-player-1","d11-shiyu-1","d11-player-2","d11-shiyu-2","d11-player-3","d11-shiyu-3","d11-shiyu-4","d11-player-4","d11-shiyu-5","d11-shiyu-6"],
  12: ["d12-intro-1","d12-intro-2","d12-intro-3","d12-intro-4","d12-intro-5","d12-intro-6","d12-intro-7","d12-intro-8","d12-intro-9","d12-intro-10","d12-intro-11","d12-intro-12","d12-intro-13","d12-intro-14","d12-night-1","d12-night-2","d12-night-3","d12-night-4","d12-night-5","d12-night-6","d12-night-7","d12-night-8","d12-night-9"],
  13: ["d13-player-1","d13-player-2","d13-player-3","d13-shiyu-1","d13-shiyu-2","d13-player-4","d13-player-5","d13-player-6","d13-shiyu-3","d13-shiyu-4","d13-shiyu-5","d13-player-7","d13-player-8","d13-shiyu-6","d13-shiyu-7","d13-shiyu-8","d13-player-9","d13-player-10","d13-player-11","d13-player-12","d13-player-13","d13-shiyu-9","d13-shiyu-10","d13-player-14","d13-player-15","d13-shiyu-11","d13-shiyu-12","d13-player-16","d13-player-17","d13-shiyu-13","d13-shiyu-14"],
  14: ["d14-intro-1","d14-player-1","d14-shiyu-1","d14-shiyu-2","d14-shiyu-3","d14-player-2","d14-player-3","d14-player-4","d14-player-5","d14-player-6"],
};
type ChatItem = Pick<Item,"id"|"time">;
function storyDay(time: string): number {
  const date = time.slice(0,10);
  if (date === "2026-01-31") return 1;
  const match = /^2026-02-(0[1-9]|1[0-3])$/.exec(date);
  return match ? Number(match[1])+1 : 0;
}
const rank = new Map<string,{day:number;index:number}>();
for(const [day,ids] of Object.entries(storyChatOrder)) {
  ids.forEach((id,index)=>{if(!id.startsWith("local:"))rank.set(id,{day:Number(day),index});});
}
// Older saves can use the pre-authored D5 player IDs instead of local keyboard IDs.
for (const [id,slot] of [["d5-player-01","local:1"],["d5-player-then","local:2"],["d5-player-02","local:3"]]) {
  rank.set(id,{day:5,index:storyChatOrder[5].indexOf(slot)});
}
export function orderStoryChat<T extends ChatItem>(items:T[]):T[] {
  const locations = new Map(rank);
  const local = items.filter(i=>/^local-kkt-\d+$/.test(i.id))
    .sort((a,b)=>Number(a.id.slice(10))-Number(b.id.slice(10)));
  const counts:Record<number,number>={};
  for(const item of local){
    const day=storyDay(item.time);
    const number=counts[day]=(counts[day]??0)+1;
    const index=storyChatOrder[day]?.indexOf("local:"+number)??-1;
    if(index>=0)locations.set(item.id,{day,index});
  }
  const ordered=items.filter(item=>locations.has(item.id)).sort((a,b)=>{
    const x=locations.get(a.id)!,y=locations.get(b.id)!;
    return x.day-y.day||x.index-y.index;
  });
  let index=0;
  return items.map(item=>locations.has(item.id)?ordered[index++]:item);
}
export function storyChatGap(previous:ChatItem,current:ChatItem,rawMinutes:number):number {
  const previousDay=rank.get(previous.id)?.day??storyDay(previous.time);
  const currentDay=rank.get(current.id)?.day??storyDay(current.time);
  // A large backwards clock jump within the same authored day is midnight, not reordering.
  return previousDay>0&&previousDay===currentDay&&rawMinutes < -720 ? rawMinutes+1440 : rawMinutes;
}
