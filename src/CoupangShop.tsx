import { useState } from "react";
import { ChevronLeft, Search, ShoppingCart, UserRound, Home, Minus, CheckCircle2 } from "lucide-react";
import type { Runtime } from "./schema";
import type { SkinProps } from "./AppSkins";
export const coupangGoods = [["奶油白针织开衫","软糯细针织，宽松版型，奶油白",34900],["浅蓝色直筒牛仔裤","高腰直筒，水洗浅蓝",39900],["深灰色连帽卫衣","加绒宽松，落肩设计",29900],["黑色阔腿休闲裤","垂坠面料，弹力腰围",25900],["燕麦色圆领毛衣","柔软混纺，罗纹袖口",32900],["藏蓝色短款羽绒服","轻便保暖，短款",79900],["白色长袖打底衫","亲肤棉质，合身版型",15900],["灰色百褶半身裙","中长款，冬季厚面料",35900],["浅粉色拉链针织外套","柔和粉色，双向拉链",38900],["米色羊羔绒外套","宽松舒适，立领保暖",59900],...[["雾蓝色羊毛围巾","柔软保暖，流苏设计",19900],["黑色短款针织开衫","修身圆领，纽扣设计",28900],["米白色帆布托特包","轻便大容量，可肩背",21900],["深蓝色牛仔半身裙","中长直筒，水洗面料",35900],["淡紫色连帽卫衣","宽松加绒，柔软内里",31900],["黑色乐福鞋","圆头低跟，软底",49900],["浅灰色西装外套","宽松直肩，日常通勤",64900],["奶咖色针织背心","叠穿款，柔软混纺",22900],["白色运动鞋","轻便缓震，系带",45900],["粉色保温杯","500mL，不锈钢内胆",24900]]] as const;
export const validCart=(value:unknown):string[]=>Array.isArray(value)?[...new Set(value.filter((x):x is string=>typeof x==="string"&&/^(?:0|[1-9]\d?)$/.test(x)&&Number(x)<coupangGoods.length))]:[];
const won=(n:number)=>n.toLocaleString("ko-KR")+"원";
export function CoupangShop({state,onBack,onCart,onOrder}:{state:Pick<Runtime,"date"|"ui"|"unlocked">;onBack:()=>void;onCart:(ids:string[])=>void;onOrder:(ids:string[])=>void}){
 const [tab,setTab]=useState<"home"|"cart"|"checkout"|"orders">("home");
 const [q,setQ]=useState("");
 const cart=validCart(state.ui?.coupang?.cart), ordered=validCart(state.ui?.coupang?.order);
 const history=Array.isArray(state.ui?.coupang?.orderHistory)?state.ui.coupang.orderHistory.flatMap(value=>{try{const item=JSON.parse(value);return [{ids:validCart(item.ids),date:String(item.date||"2026-02-08")}];}catch{return [];}}):ordered.length?[{ids:ordered,date:"2026-02-08"}]:[];
 const paid=ordered.length>0, delivered=paid&&(state.date||"")>="2026-02-12";
 const unlocked=(state.date||"")>="2026-02-08"&&(state.unlocked.includes("d9-shop-shiyu-4")||paid||(state.date||"")>"2026-02-08");
 const [paidToast,setPaidToast]=useState(false);
 const total=(ids:string[])=>ids.reduce((sum,id)=>sum+coupangGoods[Number(id)][2],0);
 const add=(id:string)=>{if(!cart.includes(id))onCart([...cart,id]);};
 return <div className="catalog-skin coupang-shop">
  <header className="cp-head"><button onClick={onBack} aria-label="返回"><ChevronLeft/></button><strong aria-label="Coupang">{["c","o","u","p","a","n","g"].map((l,i)=><span key={i} style={{color:["#b36d30","#e73531","#f3aa21","#6ca845","#3d9fca","#377ec6","#7a5941"][i]}}>{l}</span>)}</strong><button onClick={()=>setTab("cart")} aria-label="购物车"><ShoppingCart size={22}/>{cart.length>0&&<b>{cart.length}</b>}</button></header>
  <div className="catalog-scroll cp-scroll">
   {tab==="home"&&<><label className="cp-search"><Search size={18}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="쿠팡에서 검색 · 搜索商品"/></label><div className="cp-categories"><span>时尚</span><span>生活</span><span>美妆</span><span>食品</span></div><div className="cp-promo"><strong>冬季好物推荐</strong><small>每日精选 · 轻松购物</small></div><h2>为你推荐</h2><p className="cp-sub">冬季新品 · 火箭配送</p>{coupangGoods.map(([name,desc,price],i)=>({name,desc,price,id:String(i)})).filter(g=>q?(g.name+g.desc).includes(q):Number(g.id)>=((history.length%2)*10)&&Number(g.id)<((history.length%2)*10+10)).map(g=><article className="cp-product" key={g.id}><strong>{g.name}</strong><small>{g.desc}</small><b>{won(g.price)}</b><small className="cp-delivery">2月12日（周四）预计送达</small><button disabled={cart.includes(g.id)} onClick={()=>add(g.id)}>{cart.includes(g.id)?"已加入购物车":"장바구니 담기 · 加入购物车"}</button></article>)}</>}
   {tab==="cart"&&<><h2>장바구니 · 购物车</h2>{cart.length===0?<p>购物车是空的</p>:cart.map(id=><article className="cp-product" key={id}><strong>{coupangGoods[Number(id)][0]}</strong><b>{won(coupangGoods[Number(id)][2])}</b><span>数量 1 <button aria-label="移除商品" onClick={()=>onCart(cart.filter(x=>x!==id))}><Minus size={16}/></button></span></article>)}<p>商品合计 <b>{won(total(cart))}</b></p><button className="cp-primary" disabled={!unlocked||!cart.length} onClick={()=>setTab("checkout")}>주문하기 · 结算</button></>}
   {tab==="checkout"&&<><h2>주문 / 결제 · 订单 / 结算</h2><article className="cp-product"><strong>收货地点</strong><small>住院病房 · 由收件人签收</small><strong>预计送达：2026年2月12日</strong></article>{cart.map(id=><article className="cp-product" key={id}>{coupangGoods[Number(id)][0]}<b>{won(coupangGoods[Number(id)][2])}</b></article>)}<p>合计 {won(total(cart))}</p><p>支付方式：他人代付</p><button className="cp-primary" disabled={!unlocked||!cart.length} onClick={()=>{onOrder(cart);setPaidToast(true);setTab("orders");}}>确认订单</button><small>游戏内模拟订单，不产生真实支付。</small></>}
   {tab==="orders"&&<>{paidToast&&<p className="cp-delivery" role="status">支付成功 · 已由他人代付</p>}<h2>주문목록 / 배송조회</h2><p>我的订单 · 物流查询</p>{paid?<><article className="cp-product"><CheckCircle2 color="#168848"/><strong>已由他人代付</strong><small>全部订单均已代付</small><strong className="cp-delivery">{delivered?"配送完成 · 已签收":"支付完成 · 待配送"}</strong><small>{delivered?"2026年2月12日 已送达":"预计 2026年2月12日 送达"}</small></article>{history.map((entry,index)=><section key={index}><h3>订单 {index+1} · {entry.date}</h3>{entry.ids.map(id=><article className="cp-product" key={id}><strong>{coupangGoods[Number(id)][0]}</strong><small>{coupangGoods[Number(id)][1]}</small><b>{won(coupangGoods[Number(id)][2])}</b></article>)}<p>订单合计：{won(total(entry.ids))}</p><p>实付：0원（他人代付）</p></section>)}</>:<p>暂无订单</p>}</>}
  </div><nav className="cp-tabs"><button onClick={()=>setTab("home")}><Home size={21}/>首页</button><button onClick={()=>setTab("orders")}><UserRound size={21}/>我的订单</button><button onClick={()=>setTab("cart")}><ShoppingCart size={21}/>购物车 {cart.length||""}</button></nav>
 </div>;
}

// Catalog fallback for authored works and the editor. The main story uses the
// same shop with its runtime callbacks to trigger the scripted checkout event.
export function CoupangSkin(p: SkinProps) {
  const [local,setLocal]=useState<{cart:string[];order:string[]}>({cart:[],order:[]});
  const cart=p.onUi?validCart(p.ui?.cart):local.cart;
  const order=p.onUi?validCart(p.ui?.order):local.order;
  return <CoupangShop state={{date:p.virtualTime?.slice(0,10)||"2026-02-08",ui:{coupang:{cart,order}},unlocked:["d9-shop-shiyu-4"]}} onBack={p.onBack} onCart={ids=>{if(p.onUi)p.onUi("cart",ids);else setLocal(old=>({...old,cart:ids}));}} onOrder={ids=>{if(p.onUi){p.onUi("cart",[]);p.onUi("order",ids);}else setLocal({cart:[],order:ids});}}/>;
}
