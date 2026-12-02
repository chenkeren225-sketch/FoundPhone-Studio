import { describe, expect, it } from "vitest";
import type { Runtime } from "./schema";
import { storyDateDay, checklistChecked, elapsedSince } from "./departureExtras";
describe("departure extras",()=>{
  it("keeps the final meal unchecked, respects day gates and persists checked items",()=>{
    const state={date:"2026-02-08",ui:{notes:{dischargeCheck1:true,dischargeCheck5:true}}} as unknown as Runtime;
    expect(checklistChecked(state,0)).toBe(true);
    expect(checklistChecked(state,1)).toBe(false);
    expect(checklistChecked({...state,date:"2026-02-09"},1)).toBe(true);
    expect(checklistChecked({...state,date:"2026-02-13"},5)).toBe(false);
  });
  it("keeps the story day and elapsed time correct across midnight",()=>{
    expect(storyDateDay("2026-02-13")).toBe(14);
    expect(storyDateDay("2026-01-31")).toBe(1);
    expect(elapsedSince(1430,20)).toBe(30);
  });
});
