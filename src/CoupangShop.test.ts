import { describe,expect,it } from "vitest";
import { coupangGoods,validCart } from "./CoupangShop";
describe("D9 shopping",()=>{
  it("offers two batches of ten text products and validates cart ids without duplicates",()=>{
    expect(coupangGoods).toHaveLength(20);
    expect(validCart(["1","1","9","10","19","20","bad",2])).toEqual(["1","9","10","19"]);
    expect(validCart(undefined)).toEqual([]);
  });
});
