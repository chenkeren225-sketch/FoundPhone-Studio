import { describe, expect, it } from "vitest";
import { dayElevenChatIds, orderDayElevenChat, dayElevenChatGap } from "./dayElevenChat";
describe("D11 conversation ordering",()=>{
  it("repairs existing saves with after-midnight replies sorted ahead of the intro",()=>{
    const ids=["d10-shiyu-5",...dayElevenChatIds.slice(2),"d11-intro-1","d11-intro-2","d12-intro-1"];
    expect(orderDayElevenChat(ids.map(id=>({id}))).map(item=>item.id)).toEqual(["d10-shiyu-5",...dayElevenChatIds,"d12-intro-1"]);
  });
  it("preserves partial conversations without adding unavailable messages",()=>{
    const ids=["d11-player-1","d11-intro-1","d11-intro-2"];
    expect(orderDayElevenChat(ids.map(id=>({id}))).map(item=>item.id)).toEqual(["d11-intro-1","d11-intro-2","d11-player-1"]);
  });
  it("calculates an overnight gap without changing other dates",()=>{
    expect(dayElevenChatGap({id:"d11-intro-2"},{id:"d11-player-1"},-961)).toBe(479);
    expect(dayElevenChatGap({id:"d10-shiyu-5"},{id:"d11-intro-1"},-961)).toBe(-961);
  });
});
