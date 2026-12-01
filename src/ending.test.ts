import { describe, expect, it } from "vitest";
import type { Runtime } from "./schema";
import { endingAvailable, recordOwnerProfile, recordIgExit, revealConfession, endingDiaryItems } from "./ending";
const state = (finished = true) => ({date:"2026-02-13",variables:{d14MainFinished:finished,endingRoute:"pseudo"}} as unknown as Runtime);
describe("D14 ending exploration gates", () => {
  it("does not advance before main completion or from another app",()=>{
    const early=state(false);
    expect(endingAvailable(early)).toBe(false);
    expect(recordOwnerProfile(early,"instagram")).toBe(early);
    const s=state();
    for(const app of ["twitter","threads","kakao","notes"]) expect(recordOwnerProfile(s,app)).toBe(s);
    expect(recordIgExit(s,"instagram")).toBe(s);
    expect(revealConfession(s,"notes")).toBe(s);
  });
  it("persists actual owner-profile progress and prompts once after IG exit",()=>{
    const s=recordOwnerProfile(state(),"instagram");
    const restored=JSON.parse(JSON.stringify(s)) as Runtime;
    expect(recordIgExit(restored,"twitter")).toBe(restored);
    const ready=recordIgExit(restored,"instagram");
    expect(ready.variables.endingNotesReady).toBe(true);
    expect(recordIgExit(ready,"instagram")).toBe(ready);
    expect(revealConfession(ready,"instagram")).toBe(ready);
    const revealed=revealConfession(ready,"notes");
    expect(revealed.variables.endingConfessionRevealed).toBe(true);
    expect(revealConfession(revealed,"notes")).toBe(revealed);
    expect(revealed.variables.endingRoute).toBe("pseudo");
  });
  it("isolates the two diary branches and interpolates the player name",()=>{
    const a=endingDiaryItems("true","测试"); const b=endingDiaryItems("pseudo","测试");
    expect(a).toHaveLength(10); expect(b).toHaveLength(10);
    expect(a[0].time).toContain("2026-01-30");
    expect(b[0].time).toContain("2025-12-30");
    expect(a.some(x=>x.body.includes("私生子"))).toBe(false);
    expect(b.some(x=>x.body.includes("私生子"))).toBe(true);
    expect(a[0].body).toContain("测试");
    expect(a.at(-1)?.body.endsWith("再见。对不起。我爱你。")).toBe(true);
    expect(b.at(-1)?.body.endsWith("我爱你，对不起，离开我吧。")).toBe(true);
  });
});
