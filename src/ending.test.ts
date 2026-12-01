import { describe, expect, it } from "vitest";
import { makeItem, type Runtime } from "./schema";
import { endingAvailable, recordOwnerProfile, recordEndingPost, endingPostIds, allEndingPostsRead, recordIgExit, revealConfession, endingDiaryItems, endingDiaryIds, recordEndingDiary, recordEndingNotesExit, allEndingDiariesRead, preserveFinalDayNote } from "./ending";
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
  it("requires all sixteen distinct posts, then IG exit, across saved progress",()=>{
    const s=recordOwnerProfile(state(),"instagram");
    expect(recordIgExit(s,"instagram")).toBe(s);
    expect(recordEndingPost(s,"twitter",endingPostIds[0])).toBe(s);
    expect(recordEndingPost(s,"instagram","d11-dinner-post")).toBe(s);
    const fifteen=endingPostIds.slice(0,15).reduce((v,id)=>recordEndingPost(v,"instagram",id),s);
    expect(allEndingPostsRead(fifteen)).toBe(false);
    expect(recordEndingPost(fifteen,"instagram",endingPostIds[0])).toBe(fifteen);
    expect(recordIgExit(fifteen,"instagram")).toBe(fifteen);
    const restored=JSON.parse(JSON.stringify(fifteen)) as Runtime;
    expect(recordIgExit(restored,"twitter")).toBe(restored);
    const complete=recordEndingPost(restored,"instagram",endingPostIds[15]);
    expect(allEndingPostsRead(complete)).toBe(true);
    expect(complete.variables.endingNotesReady).not.toBe(true);
    expect(revealConfession(complete,"notes")).toBe(complete);
    const ready=recordIgExit(complete,"instagram");
    expect(ready.variables.endingNotesReady).toBe(true);
    expect(recordIgExit(ready,"instagram")).toBe(ready);
    expect(revealConfession(ready,"instagram")).toBe(ready);
    const revealed=revealConfession(ready,"notes");
    expect(revealed.variables.endingConfessionRevealed).toBe(true);
    expect(revealConfession(revealed,"notes")).toBe(revealed);
    expect(revealed.variables.endingRoute).toBe("pseudo");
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
  it("finishes only after the ten matching-route diaries have been viewed and Notes is exited",()=>{
    for (const route of ["true","pseudo"] as const) {
      const base = {...state(),variables:{...state().variables,endingRoute:route,endingNotesReady:true,endingConfessionRevealed:true}};
      const ids=endingDiaryIds(base);
      expect(ids).toHaveLength(10);
      expect(recordEndingNotesExit(base,"notes")).toBe(base);
      expect(recordEndingDiary(base,"instagram",ids[0])).toBe(base);
      expect(recordEndingDiary(base,"notes","d13-diary")).toBe(base);
      expect(recordEndingDiary(base,"notes",ids[0].replace(route+"-", (route==="true"?"pseudo":"true")+"-"))).toBe(base);
      const nine=ids.slice(0,9).reduce<Runtime>((s,id)=>recordEndingDiary(s,"notes",id),base);
      expect(recordEndingNotesExit(nine,"notes")).toBe(nine);
      const restored=JSON.parse(JSON.stringify(nine)) as Runtime;
      const ten=recordEndingDiary(restored,"notes",ids[9]);
      expect(allEndingDiariesRead(ten)).toBe(true);
      expect(ten.variables.endingGameFinished).not.toBe(true);
      expect(recordEndingNotesExit(ten,"instagram")).toBe(ten);
      const done=recordEndingNotesExit(ten,"notes");
      expect(done.variables.endingGameFinished).toBe(true);
      expect(recordEndingNotesExit(done,"notes")).toBe(done);
    }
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
