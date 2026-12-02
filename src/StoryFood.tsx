import { useEffect,useState } from "react";
import { ChevronLeft,ShoppingCart,Receipt,Search,Utensils,CheckCircle2,Download } from "lucide-react";
import type { Runtime } from "./schema";
export const FOOD_SHOPS=[
 {name:"暖暖韩餐",menu:[["石锅拌饭",9500],["泡菜汤套餐",10000],["牛肉汤饭",12000],["辣炒猪肉盖饭",10500]]},
 {name:"金色炸鸡",menu:[["原味炸鸡",19000],["酱油炸鸡",21000],["芝士球",5000],["薯条",4000]]},
 {name:"中华小馆",menu:[["炸酱面",7500],["海鲜面",9500],["糖醋肉",18000],["炒饭",8500]]},
 {name:"午后咖啡",menu:[["冰美式",3500],["拿铁",4500],["草莓牛奶",5500],["抹茶拿铁",5500]]},
 {name:"甜甜烘焙",menu:[["芒果蛋糕",7500],["华夫饼",6500],["提拉米苏",6800],["奶油面包",3800]]},
 {name:"温粥小铺",menu:[["南瓜粥",8500],["鲍鱼粥",14000],["蔬菜粥",8000],["鸡肉粥",10000]]}
] as const;
export const FOOD_GOODS=FOOD_SHOPS.flatMap((store,i)=>store.menu.map(([name,price],j)=>({id:i+"-"+j,name,price,store:store.name})));
export type FoodOrder={id:string;items:string[];date:string;time:string;remaining:number};
export function foodCart(raw:unknown):string[]{return Array.isArray(raw)?raw.filter((x):x is string=>typeof x==="string"&&FOOD_GOODS.some(g=>g.id===x)).slice(0,40):[];}
export function foodOrders(raw:unknown):FoodOrder[]{return Array.isArray(raw)?raw.flatMap(x=>{try{const o=JSON.parse(x);if(typeof o.id!=="string"||typeof o.date!=="string"||typeof o.time!=="string"||typeof o.remaining!=="number")return [];return [{id:o.id,items:foodCart(o.items),date:o.date,time:o.time,remaining:Math.max(0,o.remaining)}];}catch{return [];}}):[];}
export function tickFoodOrders(state:Runtime,minutes:number):Runtime{
 const orders=foodOrders(state.ui?.delivery?.orders);if(!orders.some(o=>o.remaining>0))return state;
 const notices:string[]=[];
 const next=orders.map(o=>{if(o.remaining<=0)return o;const remaining=o.date!==state.date?0:Math.max(0,o.remaining-minutes);if(remaining===0)notices.push("外卖民族:您的外卖已送达病房");return {...o,remaining};});
 if(!minutes&&!notices.length)return state;
 return {...state,ui:{...state.ui,delivery:{...state.ui?.delivery,orders:next.map(o=>JSON.stringify(o))}},notifications:[...state.notifications,...notices]};
}
const money=(n:number)=>n.toLocaleString("ko-KR")+"원";
const total=(ids:string[])=>ids.reduce((sum,id)=>sum+(FOOD_GOODS.find(g=>g.id===id)?.price||0),0);
export function FoodDelivery({state,onBack,onCart,onOrder}:{state:Runtime;onBack:()=>void;onCart:(ids:string[])=>void;onOrder:(ids:string[])=>void}){
 const [tab,setTab]=useState("home"),[query,setQuery]=useState(""),[store,setStore]=useState(-1),[paid,setPaid]=useState(false);
 const cart=foodCart(state.ui?.delivery?.cart),orders=foodOrders(state.ui?.delivery?.orders);
 return <div className="catalog-skin food-delivery">
 <header className="food-header"><button onClick={onBack} aria-label="返回"><ChevronLeft/></button><strong>배달의민족</strong><button onClick={()=>setTab("cart")} aria-label="购物车"><ShoppingCart size={22}/> {cart.length||""}</button></header>
 <div className="food-scroll">
 {tab==="home"&&<><p className="food-address">配送至 · 住院病房</p><label className="food-search"><Search size={18}/><input value={query} onChange={e=>{setQuery(e.target.value);setStore(-1);}} placeholder="想吃什么？"/></label><div className="food-promo"><strong>今天吃点什么？</strong><small>为你推荐附近的餐厅</small></div><div className="food-categories">{["全部","韩餐","炸鸡","中餐","咖啡","甜品","粥"].map((n,i)=><button key={n} className={store===i-1?"selected":""} onClick={()=>{setStore(i-1);setQuery("");}}>{n}</button>)}</div>{FOOD_SHOPS.map((shop,i)=>({shop,i})).filter(({shop,i})=>(store===-1||store===i)&&(!query||shop.name.includes(query)||shop.menu.some(([n])=>n.includes(query)))).map(({shop,i})=><section className="food-store" key={shop.name}><h3><Utensils size={17}/> {shop.name}</h3><small>配送约35分钟 · 配送费0원</small>{shop.menu.map(([name,price],j)=><article key={name}><div><b>{name}</b><small>{money(price)}</small></div><button disabled={cart.length>=40} onClick={()=>onCart([...cart,i+"-"+j])}>＋</button></article>)}</section>)}</>}
 {tab==="cart"&&<><h2>购物车</h2>{!cart.length&&<p>还没有选择餐品</p>}{cart.map((id,i)=>{const g=FOOD_GOODS.find(x=>x.id===id)!;return <article className="food-order-item" key={i}><div><b>{g.name}</b><small>{g.store} · {money(g.price)}</small></div><button onClick={()=>onCart(cart.filter((_,j)=>i!==j))}>移除</button></article>;})}<p>合计：{money(total(cart))}</p><button className="food-pay" disabled={!cart.length} onClick={()=>setTab("checkout")}>结算</button></>}
 {tab==="checkout"&&<><h2>确认订单</h2><p>收货地址：住院病房</p><p>预计35分钟送达</p><p>支付方式：他人代付</p><p>合计：{money(total(cart))}</p><button className="food-pay" disabled={!cart.length} onClick={()=>{onOrder(cart);setPaid(true);setTab("orders");}}>确认下单</button></>}
 {tab==="orders"&&<><h2>我的订单</h2>{paid&&<p className="food-success"><CheckCircle2 size={18}/> 支付成功 · 已由他人代付</p>}{!orders.length&&<p>暂无订单</p>}{[...orders].reverse().map(o=><article className="food-history" key={o.id}><b>{o.remaining>0?"配送中 · 预计还需"+o.remaining+"分钟":"已送达"}</b><small>{o.date} {o.time}</small>{o.items.map((id,i)=><p key={i}>{FOOD_GOODS.find(g=>g.id===id)?.name}</p>)}<p>合计 {money(total(o.items))} · 已代付</p></article>)}</>}
 </div><nav className="food-nav"><button onClick={()=>setTab("home")}><Utensils size={20}/> 首页</button><button onClick={()=>setTab("orders")}><Receipt size={20}/> 订单</button><button onClick={()=>setTab("cart")}><ShoppingCart size={20}/> 购物车</button></nav></div>;
}
export function StoryStore({available,installed,onInstall,onBack,onOpen}:{available:boolean;installed:boolean;onInstall:()=>void;onBack:()=>void;onOpen:()=>void}){
 const [downloading,setDownloading]=useState(false);
 useEffect(()=>{if(!downloading||installed||!available)return;const timer=window.setTimeout(onInstall,3000);return()=>window.clearTimeout(timer);},[downloading,installed,available]);
 return <div className="catalog-skin story-store"><header><button onClick={onBack} aria-label="返回"><ChevronLeft/></button><strong>App Store</strong></header>{available&&<div className="story-store-row"><div className="story-store-icon"><strong style={{color:"#bd7333"}}>cou<span style={{color:"#2786b8"}}>pang</span></strong></div><div><b>Coupang</b><small>쿠팡 · 购物</small></div><button disabled={downloading&&!installed} onClick={()=>installed?onOpen():setDownloading(true)}>{installed?"打开":downloading?"下载中…":<><Download size={15}/> 获取</>}</button></div>}</div>;
}
