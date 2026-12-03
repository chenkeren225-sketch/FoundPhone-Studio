import { describe,it,expect } from "vitest";
import { gameMinuteMs,protectsDayTransition,explorationTimeMet,DAY10_CALL_MINUTES,DAY_EXPLORATION_MINUTES } from "./storyTiming";
describe("story exploration timing",()=>{
 it("preserves D1–D7 and slows D8 onward",()=>{
  expect(gameMinuteMs(7,"")).toBe(200);
  expect(gameMinuteMs(2,"",true)).toBe(333);
  expect(gameMinuteMs(2,"kakao",true)).toBe(1000);
  expect(gameMinuteMs(8,"")).toBe(333);
  expect(gameMinuteMs(9,"coupang")).toBe(1000);
  expect(gameMinuteMs(7,"delivery")).toBe(200);
  expect(gameMinuteMs(9,"delivery")).toBe(333);
  expect(gameMinuteMs(8,"calendar")).toBe(1000);
  expect(gameMinuteMs(13,"notes")).toBe(1000);
 });
 it("defers transition in important apps and keeps the time-met latch across midnight",()=>{
  expect(protectsDayTransition("coupang")).toBe(true);
  expect(protectsDayTransition("")).toBe(false);
  expect(explorationTimeMet(1400,80,false)).toBe(true);
  expect(explorationTimeMet(1400,1401,true)).toBe(true);
  expect(explorationTimeMet(undefined,100,true)).toBe(false);
  expect(DAY10_CALL_MINUTES).toBe(30);
  expect(DAY_EXPLORATION_MINUTES).toBe(120);
 });
});
