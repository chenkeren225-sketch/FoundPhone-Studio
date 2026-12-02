import { useEffect, useState } from "react";
import type { Runtime } from "./schema";
export const dischargeDate = "2026-02-13";
export const dischargeTitle = "出院啦！！！";
export const dischargeChecklist = [
  {text:"确认检查报告",day:9,automatic:true},
  {text:"问医生回家以后有什么注意事项",day:10,automatic:false},
  {text:"确认出院时间",day:11,automatic:true},
  {text:"收拾衣服和充电器",day:12,automatic:false},
  {text:"整理出院当天的衣服",day:13,automatic:false},
  {text:"回家吃饭",day:14,automatic:false},
] as const;
export const rainLines = [
  ["哥哥","睡了吗"],["哥哥","外面打雷了"],["我","还没"],["我","刚刚被雷声吓到了"],["哥哥","窗户关好了吗"],["我","关了"],["我","但是好吵"],["哥哥","把手机放旁边吧"],["哥哥","放点音乐会好一点"],
] as const;
export const callLines = [
  ["哥哥","吃饭了吗？"],["我","吃了呀"],["我","你刚刚给我打电话干嘛？"],["哥哥","看看你在干嘛。"],["我","那你怎么又挂了？"],["哥哥","以为你睡着了。"],["哥哥","好了，没事就好。"],
] as const;
export function storyDateDay(date?:string):number {
  if(date==="2026-01-31")return 1;
  return /^2026-02-(0[1-9]|1[0-3])$/.test(date||"")?Number(date!.slice(-2))+1:0;
}
export function checklistChecked(state:Runtime,index:number):boolean {
  const item=dischargeChecklist[index];
  if(!item || index===5 || storyDateDay(state.date)<item.day)return false;
  return item.automatic || state.ui?.notes?.["dischargeCheck"+index]===true;
}
export function elapsedSince(start:number,minute:number){return (minute-start+1440)%1440;}
export function DepartureCall({phase,onMissed,onAnswer,onDone,voice}:{phase:string;onMissed:()=>void;onAnswer:()=>void;onDone:()=>void;voice?:string}) {
  const [line,setLine]=useState(0);
  useEffect(()=>{
    if(phase==="ringing"){const t=window.setTimeout(onMissed,4000);return()=>window.clearTimeout(t);}
    if(phase==="talk"){const t=window.setInterval(()=>setLine(n=>Math.min(n+1,callLines.length)),2200);return()=>window.clearInterval(t);}
  // Callbacks refer to the latest runtime via refs in the parent.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[phase]);
  useEffect(()=>{if(phase==="talk"&&line===callLines.length)onDone();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[phase,line]);
  return <div className="incoming-call-screen" style={{zIndex:180}}>
    <small>{phase==="ringing"?"来电":"正在通话"} · 作品内模拟</small>
    <div className="incoming-avatar">哥</div><h2>哥哥</h2>
    {phase==="talk"&&<><small>00:{String(Math.min(15,line*2)).padStart(2,"0")}</small>
      {voice&&<audio src={voice} autoPlay/>}
      <p style={{minHeight:70,textAlign:"center",padding:"0 20px",fontSize:18}}>{callLines[Math.min(line,callLines.length-1)][0]}：{callLines[Math.min(line,callLines.length-1)][1]}</p></>}
    <div className="incoming-actions"><button className="decline-call" onClick={phase==="ringing"?onMissed:onDone}>{phase==="ringing"?"拒接":"挂断"}</button>{phase==="ringing"&&<button className="accept-call" onClick={onAnswer}>接听</button>}</div>
  </div>;
}
export function RainScene({onContinue}:{onContinue:()=>void}) {
  const [index,setIndex]=useState(0);
  useEffect(()=>{const t=window.setInterval(()=>setIndex(n=>Math.min(n+1,rainLines.length-1)),1400);return()=>window.clearInterval(t);},[]);
  return <div className="incoming-call-screen" style={{zIndex:180,background:"linear-gradient(160deg,#131e30,#080d17)",color:"white",padding:"55px 24px",justifyContent:"flex-start"}}>
    <small>00:47 · 窗外下着雨</small><h2>深夜</h2>
    <div style={{width:"100%",maxHeight:"55%",overflowY:"auto",display:"flex",flexDirection:"column",gap:8}}>{rainLines.slice(0,index+1).map(([who,body],i)=><div key={i} style={{alignSelf:who==="我"?"flex-end":"flex-start",background:who==="我"?"#fbe34d":"#344356",color:who==="我"?"#222":"#fff",borderRadius:12,padding:"9px 12px",maxWidth:"90%"}}>{body}</div>)}</div>
    {index===rainLines.length-1&&<button className="catalog-add" style={{marginTop:20}} onClick={onContinue}>打开音乐软件</button>}
  </div>;
}
