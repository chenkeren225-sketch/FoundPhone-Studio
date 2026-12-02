import {describe,it,expect} from "vitest";
import {foodCart,foodOrders,tickFoodOrders,FOOD_GOODS} from "./StoryFood";
import type {Runtime} from "./schema";
describe("optional food orders",()=>{
 it("has six menus, accepts repeat items and ignores invalid ids",()=>{
 expect(FOOD_GOODS).toHaveLength(24);expect(foodCart(["0-1","0-1","bad"])).toEqual(["0-1","0-1"]);
 });
 it("delivers independently of story events and notifies once",()=>{
 const state={date:"2026-02-01",ui:{delivery:{orders:[JSON.stringify({id:"food-1",items:["0-0"],date:"2026-02-01",time:"15:00",remaining:35})]}},notifications:[]} as unknown as Runtime;
 const mid=tickFoodOrders(state,30);expect(foodOrders(mid.ui?.delivery?.orders)[0].remaining).toBe(5);
 const done=tickFoodOrders(mid,5);expect(foodOrders(done.ui?.delivery?.orders)[0].remaining).toBe(0);expect(done.notifications).toHaveLength(1);expect(tickFoodOrders(done,10)).toBe(done);
 });
});
