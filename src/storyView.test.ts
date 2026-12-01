import { describe, expect, it } from "vitest";
import type { Runtime } from "./schema";
import { gatedStoryNotes, hasStoryView, storyViewKey } from "./storyView";

describe("deliberate story view gates", () => {
  it("does not treat opening an app, a read receipt, or unlocking content as viewing it", () => {
    const state = { visited: ["notes", "kakao", "instagram"], read: ["d1-shared-note", "d4-shiyu-10", "d11-dinner-post"], unlocked: ["d1-shared-note"] } as unknown as Runtime;
    expect(hasStoryView(state, "notes", "d1-shared-note")).toBe(false);
    expect(hasStoryView(state, "kakao", "d4-shiyu-10")).toBe(false);
    expect(hasStoryView(state, "instagram", "d11-dinner-post")).toBe(false);
  });
  it("requires the exact content and app's persistent view flag", () => {
    const state = { ui: { notes: { [storyViewKey("d1-shared-note")]: true }, kakao: { [storyViewKey("d11-intro-1")]: true } } } as unknown as Runtime;
    expect(hasStoryView(state, "notes", "d1-shared-note")).toBe(true);
    expect(hasStoryView(state, "notes", "d4-diary")).toBe(false);
    expect(hasStoryView(state, "kakao", "d11-intro-2")).toBe(false);
    expect(hasStoryView(state, "instagram", "d1-shared-note")).toBe(false);
    expect(gatedStoryNotes.has("d7-recovery-note")).toBe(true);
  });
});
