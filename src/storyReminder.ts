import type { Runtime } from "./schema";
import { hasStoryView, hasDayFiveSocialView } from "./storyView";
import { allEndingDiariesRead } from "./ending";

export type StoryReminder = { key: string; text: string; detail: string };

// Derive the still-pending step, never dispatch any story event.
export function pendingStoryReminder(s: Runtime, owner: string): StoryReminder | null {
  const v=s.variables, n=s.ui?.notes, k=s.ui?.kakao;
  if(v.endingGameFinished===true) return null;
  const day=["2026-01-31",...Array.from({length:13},(_,i)=>"2026-02-"+String(i+1).padStart(2,"0"))].indexOf(s.date||"")+1;
  const has=(id:string)=>s.unlocked.includes(id);
  const count=(key:string)=>Number(k?.[key]??0);
  const viewed=(app:string,id:string)=>hasStoryView(s,app,id);
  const hint=(step:string,text:string,detail=""):StoryReminder=>({key:day+":"+step,text,detail});
  const chat=(step="chat")=>hint(step,"请打开 KakaoTalk，给申惟发信息。","请点击键盘输入消息。");
  const readChat=()=>hint("read-chat","请打开 KakaoTalk，查看和申惟的聊天记录。","这段聊天只要看看就好。");
  const diary=()=>hint("diary","请完成今日日记。","打开备忘录，添加并保存日记。");
  const exitNotes=()=>hint("exit-notes","看完后，可以回到手机桌面。");
  const phase=String(v["d"+day+"Phase"]||"");
  switch(day){
    case 1:
      if(count("replyCount")<2)return chat();
      if(has("d1-shared-note"))return viewed("notes","d1-shared-note")?exitNotes():hint("shared","请打开备忘录，查看共享备忘录。");
      return null;
    case 2:
      if(v.d2CheckPending===true)return null;
      if(v.d2AfternoonReady===true){
        if(!has("d2-extra-answer-8-1"))return chat();
        if(v.d2AfternoonExited!==true)return null;
        if(n?.diarySaved===true)return exitNotes();
        return v.d2InstagramExplored===true?diary():hint("ig-diary","请探索 Instagram 内容。");
      }
      if(v.d2MorningExplore===true)return null;
      if(count("replyCount")<6||count("d2ExtraCount")<1)return chat();
      return null;
    case 3:
      if(count("replyCount")<8)return chat();
      if(n?.day3DiarySaved===true)return exitNotes();
      if(n?.day3DiaryReady===true)return diary();
      if(has("d3-mango-video")&&v.d3VideoFinished!==true)return v.d3VideoWatched===true?hint("exit-photo","看完视频后，可以退出相册。"):hint("video","请打开相册，看看新收到的视频。");
      if(has("d3-shiyu-evening-03")&&!viewed("kakao","d3-shiyu-evening-03"))return readChat();
      return null;
    case 4:
      if(v.d4KakaoExited===true)return n?.day4DiarySaved===true?exitNotes():diary();
      if(v.d4ExploreStarted===true)return null;
      if(has("d4-shiyu-10")||has("d4-shiyu-02")&&!has("d4-shiyu-photo"))return null;
      return chat();
    case 5:
      if(v.d5SupplementExited===true||v.d5CallPhase)return null;
      if(v.d5ExploreCompleted===true)return n?.d5DiarySupplement==="大胆申惟居然敢不回信息，那好啊那就不要说话了反正之前关系一般。\n手机推送到底在抽什么风，我怎么会喜欢我哥哥呢"?exitNotes():hint("supplement","请打开备忘录，补充今天的日记。","打开今天的日记继续填写。");
      if(v.d5ExploreStarted===true)return v.d5ExploreTimeMet===true&&!hasDayFiveSocialView(s)?hint("social","请打开 X 或 Threads，浏览任意一条动态。"):null;
      if(v.d5NotesExited!==true)return n?.day5DiarySaved===true?exitNotes():hint("first-diary","请先完成日记。");
      return count("d5ReplyCount")<4?chat():null;
    case 6:
      if(v.d6ExploreCompleted===true||v.d6MorningExplore===true||v.d6MorningVisitPending===true)return null;
      if(v.d6KakaoExited===true)return n?.day6DiarySaved===true?exitNotes():diary();
      if(has("d6-msg-15"))return null;
      if(v.d6MorningVisitDone===true&&count("d6ReplyCount")<8)return hint("evening","哥哥已经回家了，给他发信息关心一下吧","请点击键盘输入消息。");
      return has("d6-msg-08")?null:chat();
    case 7:
      if(n?.day7DiarySaved===true)return exitNotes();
      if(n?.day7DiaryReady===true)return diary();
      if(typeof v.d7ExploreStartedAt==="number")return null;
      if(has("d7-recovery-note"))return viewed("notes","d7-recovery-note")?exitNotes():hint("recovery","请查看共享备忘录。","康复评估的注意事项已更新。");
      return count("d7ReplyCount")<4?chat():null;
    case 8:
      if(typeof v.d8FinalExploreStartedAt==="number")return null;
      if(has("d8-shiyu-6")&&s.ui?.calendar?.dischargeSaved!==true)return hint("calendar","请打开日历，添加出院日程。");
      if(k?.d8AfterDiary===true)return count("d8ReplyCount")<9?hint("report","请打开 KakaoTalk，把报告的好消息告诉申惟。","检查报告已经送到病房。"):null;
      if(n?.day8DiarySaved===true)return exitNotes();
      if(n?.day8DiaryReady===true)return diary();
      if(typeof v.d8ExploreStartedAt==="number")return null;
      return count("d8ReplyCount")<5?chat():null;
    case 9:
      if(typeof v.d9ExploreStartedAt==="number")return null;
      if(has("d9-shop-shiyu-4")&&v.d9ShopPaid!==true)return v.coupangInstalled===true||Array.isArray(s.ui?.coupang?.order)&&s.ui.coupang.order.length>0?hint("shop","请打开 Coupang，挑选出院当天的衣服。"):hint("store","请打开 App Store，下载 Coupang。");
      if(v.d9ChatReady===true)return count("d9ReplyCount")<11?chat():null;
      return n?.day9DiarySaved===true?exitNotes():diary();
    case 10:
      if(phase==="explore")return null;
      if(phase==="diary")return n?.day10DiarySaved===true?exitNotes():diary();
      return count("d10ReplyCount")<5?chat():null;
    case 11:
      if(phase==="explore")return null;
      if(phase==="ig")return viewed("instagram","d11-dinner-post")?hint("exit-ig","看完这条动态后，可以回到手机桌面。"):hint("ig","请打开 Instagram，查看动态。","浏览主页的帖子。");
      if(phase==="diary")return n?.day11DiarySaved===true?exitNotes():diary();
      if(phase==="chat")return count("d11ReplyCount")<3?chat():null;
      if(phase==="final")return count("d11ReplyCount")<4?chat("final-chat"):null;
      return readChat();
    case 12:
      if(v.departureRain==="music")return hint("music","请打开音乐软件，播放睡前歌单。");
      if(v.departureRain==="night")return hint("read-chat","请打开 KakaoTalk，查看新消息。");
      if(v.departureRain==="playing"||v.departureRain==="done")return null;
      if(phase==="explore")return null;
      return phase==="diary"?(n?.day12DiarySaved===true?exitNotes():diary()):readChat();
    case 13:
      if(["morningExplore","visit","done"].includes(phase))return null;
      if(phase==="diary")return n?.day13DiarySaved===true?exitNotes():diary();
      if(phase==="evening")return count("d13ReplyCount")<17?chat():null;
      return count("d13ReplyCount")<8?chat():null;
    case 14:
      if(v.d14MainFinished===true){
        if(v.endingConfessionRevealed===true)return allEndingDiariesRead(s)?exitNotes():hint("confession","请继续查看备忘录的最近删除。");
        if(v.endingNotesReady===true)return hint("deleted","还有一些关于哥哥的事，你没有想起来。","试着查看备忘录中的「最近删除」吧。");
        return hint("memory",owner+"，再找找你忘记的那些事吧。","可以自己翻翻手机，也可以先看看提醒事项。");
      }
      if(phase==="profile")return viewed("instagram","d14-cleared-profile")?hint("exit-profile","可以退出 Instagram，看看手机里还有什么。"):hint("free","此段为自由时间，请自由探索手机中的其他软件。");
      if(phase==="free")return hint("free","此段为自由时间，请自由探索手机中的其他软件。");
      if(phase==="failed")return count("d14ReplyCount")<6?chat("failed-chat"):null;
      return count("d14ReplyCount")<3?chat():null;
    default:return null;
  }
}

export function isWorkingOnReminder(key: string, app: string): boolean {
  if (!app) return false;
  const step = key.split(":")[1];
  switch (step) {
    case "chat":
    case "evening":
    case "final-chat":
    case "failed-chat":
    case "read-chat":
    case "report":
      return app === "kakao";
    case "first-diary":
    case "diary":
    case "shared":
    case "read-diary":
    case "recovery":
    case "supplement":
    case "deleted":
    case "confession":
      return app === "notes";
    case "store": return app==="appstore";
    case "shop": return app==="coupang";
    case "calendar": return app==="calendar";
    case "callback": return app==="phone";
    case "music": return app==="music";
    case "video":
      return app === "photos";
    case "ig":
    case "ig-diary":
      return app === "instagram";
    case "social":
      return app === "twitter" || app === "threads";
    case "memory":
      return ["instagram", "notes", "reminders"].includes(app);
    case "free":
      return true;
    default:
      return false;
  }
}

export const STORY_REMINDER_MINUTES=120;
export type ReminderClock={key:string;minute:number;elapsed:number};
export function stepReminderClock(previous:ReminderClock|null,key:string,time:string,blocked:boolean):{clock:ReminderClock;show:boolean}{
  const [h,m]=time.split(":").map(Number);
  const minute=h*60+m;
  if(!key||!previous||previous.key!==key)return {clock:{key,minute,elapsed:0},show:false};
  const delta=(minute-previous.minute+1440)%1440;
  const elapsed=previous.elapsed+delta;
  const show=elapsed>=STORY_REMINDER_MINUTES&&!blocked;
  return {clock:{key,minute,elapsed:show?0:elapsed},show};
}
