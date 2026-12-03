import { describe, expect, it } from "vitest";
import type { Runtime } from "./schema";
import { isWorkingOnReminder, pendingStoryReminder, stepReminderClock } from "./storyReminder";
const state=(date:string,variables:Runtime["variables"]={},ui:Runtime["ui"]={},unlocked:string[]=[])=>({date,variables,ui,unlocked} as Runtime);
describe("two game hour story reminders",()=>{
  it("repeats only after 120 game minutes, including midnight",()=>{
    const first=stepReminderClock(null,"11:ig","23:30",false);
    const early=stepReminderClock(first.clock,"11:ig","01:29",false);
    expect(early.show).toBe(false);
    const due=stepReminderClock(early.clock,"11:ig","01:30",false);
    expect(due.show).toBe(true);
    expect(stepReminderClock(due.clock,"11:ig","03:30",false).show).toBe(true);
  });
  it("does not stack reminders over existing hints and resets on step change",()=>{
    const first=stepReminderClock(null,"5:social","11:00",false);
    const blocked=stepReminderClock(first.clock,"5:social","13:00",true);
    expect(blocked.show).toBe(false);
    expect(stepReminderClock(blocked.clock,"5:social","13:01",false).show).toBe(true);
    expect(stepReminderClock(blocked.clock,"5:supplement","13:01",false).show).toBe(false);
  });
  it("requires a social view only after timed exploration",()=>{
    expect(pendingStoryReminder(state("2026-02-04",{d5ExploreStarted:true}),"玩家")).toBeNull();
    expect(pendingStoryReminder(state("2026-02-04",{d5ExploreStarted:true,d5ExploreTimeMet:true}),"玩家")?.key).toBe("5:social");
    expect(pendingStoryReminder(state("2026-02-04",{d5ExploreStarted:true,d5ExploreTimeMet:true},{twitter:{"storyViewed:d5-x":true}}),"玩家")).toBeNull();
    expect(pendingStoryReminder(state("2026-02-10",{d11Phase:"explore"}),"玩家")).toBeNull();
    expect(pendingStoryReminder(state("2026-02-07",{d8ExploreStartedAt:900}),"玩家")).toBeNull();
  });
  it("Day 8 follows the diary and second chat without a mandatory calendar or extra exploration",()=>{
    const date="2026-02-07";
    expect(pendingStoryReminder(state(date),"玩家")?.key).toBe("8:chat");
    expect(pendingStoryReminder(state(date,{d8ExploreStartedAt:920},{notes:{day8DiaryReady:true}}),"玩家")?.key).toBe("8:diary");
    expect(pendingStoryReminder(state(date,{}, {kakao:{d8AfterDiary:true,d8ReplyCount:5}}),"玩家")?.key).toBe("8:report");
    expect(pendingStoryReminder(state(date,{}, {kakao:{d8AfterDiary:true,d8ReplyCount:9,"storyViewed:d8-shiyu-6":true}},["d8-shiyu-6"]),"玩家")).toBeNull();
    expect(pendingStoryReminder(state(date,{d8TransitionPending:true},{},["d8-shiyu-6"]),"玩家")).toBeNull();
  });
  it("treats viewing the video or opening the requested app as engagement", () => {
    expect(isWorkingOnReminder("3:video", "photos")).toBe(true);
    expect(isWorkingOnReminder("3:video", "")).toBe(false);
    expect(isWorkingOnReminder("3:read-chat", "kakao")).toBe(true);
    expect(isWorkingOnReminder("3:diary", "notes")).toBe(true);
    expect(isWorkingOnReminder("5:social", "threads")).toBe(true);
  });
  it("asks for the Day 3 chat before suggesting the diary", () => {
    const day = "2026-02-02";
    const unlocked = ["d3-mango-video", "d3-shiyu-evening-03"];
    const saved = { d3VideoWatched: true, d3VideoFinished: true };
    const kakao = { replyCount: 8 };
    expect(pendingStoryReminder(state(day, saved, { kakao }, unlocked), "玩家")?.key)
      .toBe("3:read-chat");
    const viewed = { ...kakao, "storyViewed:d3-shiyu-evening-03": true };
    expect(pendingStoryReminder(state(day, saved, { kakao: viewed }, unlocked), "玩家"))
      .toBeNull();
    expect(pendingStoryReminder(state(day, saved, { kakao: viewed, notes: { day3DiaryReady: true } }, unlocked), "玩家")?.key)
      .toBe("3:diary");
  });
  it("keeps Day 4 quiet after the final message until the player exits KakaoTalk",()=>{
    const day="2026-02-03";
    const ui={kakao:{"storyViewed:d4-shiyu-10":true}};
    expect(pendingStoryReminder(state(day),"玩家")?.key).toBe("4:chat");
    expect(pendingStoryReminder(state(day,{},ui,["d4-shiyu-10"]),"玩家")).toBeNull();
    expect(pendingStoryReminder(state(day,{d4KakaoExited:true},ui),"玩家")?.key).toBe("4:diary");
  });
  it("follows actual progress, including exit gates and ending reveal",()=>{
    expect(pendingStoryReminder(state("2026-02-10",{d11Phase:"ig"}),"玩家")?.key).toBe("11:ig");
    expect(pendingStoryReminder(state("2026-02-10",{d11Phase:"ig"},{instagram:{"storyViewed:d11-dinner-post":true}}),"玩家")?.key).toBe("11:exit-ig");
    expect(pendingStoryReminder(state("2026-02-10",{d11Phase:"diary"},{notes:{day11DiarySaved:true}}),"玩家")?.key).toBe("11:exit-notes");
    expect(pendingStoryReminder(state("2026-02-13",{d14Phase:"free"}),"玩家")?.key).toBe("14:free");
    expect(pendingStoryReminder(state("2026-02-13",{d14MainFinished:true}),"玩家")?.key).toBe("14:memory");
    expect(pendingStoryReminder(state("2026-02-13",{d14MainFinished:true,endingNotesReady:true}),"玩家")?.key).toBe("14:deleted");
    expect(pendingStoryReminder(state("2026-02-13",{endingGameFinished:true}),"玩家")).toBeNull();
  });
});
