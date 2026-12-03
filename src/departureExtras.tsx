import { useEffect, useState } from "react";
import { Phone, PhoneOff, MicOff, Volume2, Grid3X3, UserRound } from "lucide-react";
import type { Runtime } from "./schema";
export const dischargeDate = "2026-02-13";
export const dischargeTitle = "出院啦！！！";
export const dischargeChecklist = [
  {text:"确认检查报告",day:9,automatic:true},
  {text:"问医生回家以后有什么注意事项",day:10,automatic:false},
  {text:"确认出院时间",day:11,automatic:true},
  {text:"收拾衣服和充电器",day:12,automatic:false},
  {text:"拿上新买的衣服",day:13,automatic:false},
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
export function DepartureCall({phase,onMissed,onDone,voice}:{phase:string;onMissed:()=>void;onDone:()=>void;voice?:string}) {
  const [line,setLine]=useState(0);
  useEffect(()=>{
    if(phase==="ringing"){const t=window.setTimeout(onMissed,4000);return()=>window.clearTimeout(t);}
    if(phase==="talk"){const t=window.setInterval(()=>setLine(n=>Math.min(n+1,callLines.length)),2200);return()=>window.clearInterval(t);}
  // Callbacks refer to the latest runtime via refs in the parent.
  },[phase]);
  useEffect(()=>{if(phase==="talk"&&line===callLines.length)onDone();
  },[phase,line]);
  return <div className="incoming-call-screen departure-call-screen">
    <small>{phase==="ringing"?"来电":"正在通话"}</small>
    <div className="departure-call-avatar"><img src="./photos/ig-avatar-shinyu.jpg" alt="" /></div><h2>申惟</h2>
    <small>{phase==="ringing"?"手机":("00:"+String(Math.min(15,line*2)).padStart(2,"0"))}</small>
    {phase==="talk"&&<>{voice&&<audio src={voice} autoPlay/>}<p className="departure-call-caption">{callLines[Math.min(line,callLines.length-1)][0]}：{callLines[Math.min(line,callLines.length-1)][1]}</p><div className="departure-call-controls">{[[MicOff,"静音"],[Grid3X3,"键盘"],[Volume2,"扬声器"],[UserRound,"联系人"]].map(([Icon,label])=>{const C=Icon as typeof Phone;return <span key={String(label)}><i><C size={25}/></i><small>{String(label)}</small></span>;})}</div></>}
    <div className="departure-call-bottom">{phase==="ringing"?<><button className="departure-call-red" onClick={onMissed}><PhoneOff size={30}/></button><small>拒接</small><span className="departure-call-ring-note">对方正在呼叫…</span></>:<><button className="departure-call-red" onClick={onDone}><PhoneOff size={30}/></button><small>挂断</small></>}</div>
  </div>;
}

const dayFiveLines = [["我","干嘛？"],["哥哥","还在生气吗？"],["我","没有啊"],["哥哥","ㅋㅋㅋ语气怎么这样"],["我","你不是很忙吗"],["哥哥","再忙也得听听你的声音吧"],["",""],["哥哥","吃饭了吗？"],["我","嗯，早就吃过了"],["哥哥","嗯"],["哥哥","那好好休息"],["哥哥","明天见"]] as const;
export function DayFiveCall({phase,onAnswer,onDone}:{phase:string;onAnswer:()=>void;onDone:()=>void}) {
  const [line,setLine]=useState(0);
  useEffect(()=>{if(phase!=="talk")return;const t=window.setTimeout(()=>{if(line>=dayFiveLines.length-1)onDone();else setLine(v=>v+1)},line===6?2500:Math.max(3000,dayFiveLines[line][1].length*220+1200));return()=>window.clearTimeout(t);},[phase,line,onDone]);
  const caption=dayFiveLines[line];
  return <div className="incoming-call-screen departure-call-screen"><small>{phase==="ringing"?"来电":"正在通话"}</small><div className="departure-call-avatar"><img src="./photos/ig-avatar-shinyu.jpg" alt=""/></div><h2>申惟</h2><small>{phase==="ringing"?"手机":"00:"+String(Math.min(59,line*2)).padStart(2,"0")}</small>{phase==="talk"&&<p className="departure-call-caption">{caption[0]&&caption[0]+"："+caption[1]}</p>}<div className="departure-call-bottom">{phase==="ringing"?<><button className="departure-call-red departure-call-answer" onClick={onAnswer}><Phone size={30}/></button><small>接听</small></>:<><button className="departure-call-red" onClick={onDone}><PhoneOff size={30}/></button><small>挂断</small></>}</div></div>;
}
