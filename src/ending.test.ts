import { describe, expect, it } from "vitest";
import { makeItem, type Runtime } from "./schema";
import { endingAvailable, recordOwnerProfile, recordHiddenAccountOpened, recordEndingPost, endingPostIds, allEndingPostsRead, recordIgExit, revealConfession, endingDiaryItems, endingDiaryIds, recordEndingDiary, recordEndingNotesExit, allEndingDiariesRead, preserveFinalDayNote } from "./ending";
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
  it("unlocks Notes after visiting the hidden account, even without reading every post",()=>{
    const s=recordOwnerProfile(state(),"instagram");
    expect(recordIgExit(s,"instagram")).toBe(s);
    expect(recordHiddenAccountOpened(s,"notes")).toBe(s);
    const visited=recordHiddenAccountOpened(s,"instagram");
    expect(allEndingPostsRead(visited)).toBe(false);
    expect(revealConfession(visited,"notes")).toBe(visited);
    const restored=JSON.parse(JSON.stringify(visited)) as Runtime;
    expect(recordIgExit(restored,"twitter")).toBe(restored);
    const ready=recordIgExit(restored,"instagram");
    expect(ready.variables.endingNotesReady).toBe(true);
    expect(recordIgExit(ready,"instagram")).toBe(ready);
    expect(revealConfession(ready,"instagram")).toBe(ready);
    const revealed=revealConfession(ready,"notes");
    expect(revealed.variables.endingConfessionRevealed).toBe(true);
    expect(revealed.variables.endingRoute).toBe("pseudo");
    const oldSave=recordEndingPost(s,"instagram",endingPostIds[0]);
    expect(recordIgExit(oldSave,"instagram").variables.endingNotesReady).toBe(true);
  });
  it("keeps all previously written notes visible on Day 14 but does not reveal future notes early",()=>{
    const final = state();
    for(let day=2;day<=13;day++) {
      const item=makeItem({id:"d"+day+"-diary",hidden:true});
      expect(preserveFinalDayNote(final,item)).toBe(true);
      expect(preserveFinalDayNote({...final,date:"2026-02-04"},item)).toBe(false);
    }
    expect(preserveFinalDayNote(final,makeItem({id:"ending-pseudo-2026-02-13"}))).toBe(false);
  });
  it("finishes only after all matching-route diaries have been viewed and Notes is exited",()=>{
    for (const route of ["true","pseudo"] as const) {
      const base = {...state(),variables:{...state().variables,endingRoute:route,endingNotesReady:true,endingConfessionRevealed:true}};
      const ids=endingDiaryIds(base);
      expect(ids).toHaveLength(9);
      expect(recordEndingNotesExit(base,"notes")).toBe(base);
      expect(recordEndingDiary(base,"instagram",ids[0])).toBe(base);
      expect(recordEndingDiary(base,"notes","d13-diary")).toBe(base);
      expect(recordEndingDiary(base,"notes",ids[0].replace(route+"-", (route==="true"?"pseudo":"true")+"-"))).toBe(base);
      const eight=ids.slice(0,-1).reduce<Runtime>((s,id)=>recordEndingDiary(s,"notes",id),base);
      expect(recordEndingNotesExit(eight,"notes")).toBe(eight);
      const restored=JSON.parse(JSON.stringify(eight)) as Runtime;
      const nine=recordEndingDiary(restored,"notes",ids[ids.length-1]);
      expect(allEndingDiariesRead(nine)).toBe(true);
      expect(nine.variables.endingGameFinished).not.toBe(true);
      expect(recordEndingNotesExit(nine,"instagram")).toBe(nine);
      const done=recordEndingNotesExit(nine,"notes");
      expect(done.variables.endingGameFinished).toBe(true);
      expect(recordEndingNotesExit(done,"notes")).toBe(done);
    }
  });
  it("isolates the two diary branches and interpolates the player name",()=>{
    const a=endingDiaryItems("true","测试"); const b=endingDiaryItems("pseudo","测试");
    expect(a).toHaveLength(9); expect(b).toHaveLength(9);
    expect(a[0].time).toContain("2025-12-25");
    expect(b[0].time).toContain("2025-12-25");
    expect(a.some(x=>x.body.includes("私生子"))).toBe(false);
    expect(b.some(x=>x.body.includes("私生子"))).toBe(true);
    expect(a.find(x=>x.time.startsWith("2026-01-30"))?.body).toContain("测试");
    expect(a.at(-1)?.body.endsWith("再见。对不起。我爱你。")).toBe(true);
    expect(b.at(-1)?.body.endsWith("我爱你，对不起，离开我吧。")).toBe(true);
  });
});
