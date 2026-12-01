import { describe, expect, it } from "vitest";
import { safeMedia } from "./schema";

describe("hidden Instagram original photos", () => {
  it("accepts all sixteen numbered, cache-versioned original media paths", () => {
    for (let i = 1; i <= 16; i++) {
      const number = String(i).padStart(2, "0");
      const path = "./photos/egegia5/egegia5-" + number + "-012345abcdef.jpeg";
      expect(safeMedia(path)).toBe(path);
    }
    expect(safeMedia("./photos/egegia5/egegia5-16.jpeg")).toBe("./photos/egegia5/egegia5-16.jpeg");
    expect(safeMedia("./photos/d11-dinner-original.png")).toBe("./photos/d11-dinner-original.png");
  });
  it("still rejects unapproved subdirectories, traversal and remote URLs", () => {
    for (const path of ["./photos/egegia5/../secret.jpeg","./photos/egegia5/egegia5-17.jpeg","./photos/untrusted/photo.jpeg","https://example.com/photo.jpeg","javascript:alert(1)"]) {
      expect(safeMedia(path)).toBe("");
    }
  });
});
