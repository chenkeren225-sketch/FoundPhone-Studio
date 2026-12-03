import { describe,expect,it } from "vitest";
import { storyChatOrder,orderStoryChat,storyChatGap } from "./storyChatOrder";
describe("authored KKT order, all fourteen days",()=>{
  it("restores every story day even if timestamps are reversed, including saved local player messages",()=>{
    let localIndex=0;
    const sequence=Object.entries(storyChatOrder).flatMap(([day,ids])=>{
      const date=day==="1"?"2026-01-31":"2026-02-"+String(Number(day)-1).padStart(2,"0");
      return ids.map((id,i)=>({id:id.startsWith("local:")?"local-kkt-"+localIndex++:id,time:date+" "+(i%2?"00:01":"23:59")}));
    });
    expect(Object.keys(storyChatOrder)).toHaveLength(14);
    expect(orderStoryChat([...sequence].reverse()).map(x=>x.id)).toEqual(sequence.map(x=>x.id));
  });
  it("keeps D14 failed sends after the farewell and handles partial chats",()=>{
    const ids=["d14-player-4","d14-player-5","d14-player-6","d14-intro-1","d14-player-1","d14-shiyu-1","d14-shiyu-2","d14-shiyu-3","d14-player-2","d14-player-3"];
    const items=ids.map(id=>({id,time:"2026-02-13 00:18"}));
    expect(orderStoryChat(items).map(x=>x.id)).toEqual(storyChatOrder[14]);
    expect(orderStoryChat(items.slice(3,6)).map(x=>x.id)).toEqual(ids.slice(3,6));
  });
  it("preserves D8 two-stage chat and D5 withdrawal order",()=>{
    expect(storyChatOrder[8].slice(4,9)).toEqual(["d8-player-5","d8-shiyu-1","d8-shiyu-2","d8-shiyu-3","d8-player-6"]);
    expect(storyChatOrder[5]).toEqual(["local:1","d5-shiyu-01","d5-shiyu-02","local:2","local:3","d5-shiyu-03","d5-shiyu-withdrawn","d5-shiyu-04","d5-player-04"]);
  });
  it("orders legacy D5 player IDs in their authored slots",()=>{
    const expected=storyChatOrder[5].map(id=>id==="local:1"?"d5-player-01":id==="local:2"?"d5-player-then":id==="local:3"?"d5-player-02":id);
    const items=expected.map(id=>({id,time:"2026-02-04 11:00"}));
    expect(orderStoryChat([...items].reverse()).map(x=>x.id)).toEqual(expected);
  });
  it("preserves unknown items and handles midnight time gaps",()=>{
    const a={id:"d14-player-6",time:"2026-02-13 00:29"},b={id:"d14-intro-1",time:"2026-02-13 15:00"},unknown={id:"other",time:"12:00"};
    expect(orderStoryChat([a,unknown,b])).toEqual([b,unknown,a]);
    expect(storyChatGap(b,a,-871)).toBe(569);
    expect(storyChatGap({id:"d13-shiyu-1",time:"2026-02-12 23:00"},a,-1351)).toBe(-1351);
  });
});
