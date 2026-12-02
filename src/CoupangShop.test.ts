import { describe,expect,it } from "vitest";
import { coupangGoods,validCart } from "./CoupangShop";
describe("D9 shopping",()=>{
  it("offers ten text products and validates cart ids without duplicates",()=>{
    expect(coupangGoods).toHaveLength(10);
    expect(validCart(["1","1","9","10","bad",2])).toEqual(["1","9"]);
    expect(validCart(undefined)).toEqual([]);
  });
});
