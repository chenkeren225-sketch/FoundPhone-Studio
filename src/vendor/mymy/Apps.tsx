/* React/data adapters for dudwo5/Mymy UI templates: kt/ktn/KHD/bub,
 * igHome/igProfile/igDM/igSheet, xHome. See NOTICE.txt for permission.
 * Author content, DOM globals, timers and media dependencies are excluded. */
import { useContext, useEffect, useRef, useState } from "react";
import { KeyboardContext } from "../../DeviceSystem";
import {
  ArrowLeft,
  Search,
  Plus,
  Settings,
  Users,
  MessageCircle,
  MoreHorizontal,
  Heart,
  Home,
  Grid,
  Send,
  Bookmark,
  Repeat2,
  BarChart2,
  Share,
  User,
  Bell,
  X,
  Smile,
  Menu,
  Compass,
} from "lucide-react";
import type { SkinProps } from "../../AppSkins";
import { Avatar, Media } from "../../skins/shared";
import { useSkinState } from "../../skinState";
import { makeItem, safeMedia, type Item } from "../../schema";
import { observeStoryViews, storyViewKey } from "../../storyView";
import { orderStoryChat, storyChatGap } from "../../storyChatOrder";
import "./ui.css";
import "./adapter.css";
function grouped(items: Item[]) {
  return [...new Set(items.map((i) => i.title))].map((title) => ({
    title,
    items: items.filter((i) => i.title === title),
  }));
}
function shuffleDailyVideos(items: Item[], day: number) {
  const isVideo = (item: Item) => /^ig-tws-video-\d+$/.test(item.id);
  const videos = items.filter(isVideo);
  if (videos.length < 2) return items;
  const rotation = [...videos].sort((a, b) => a.id.localeCompare(b.id));
  const first = rotation[(day - 1) % rotation.length];
  const rest = rotation.filter((item) => item.id !== first.id);
  let seed = Math.imul(day, 2654435761);
  for (let index = rest.length - 1; index > 0; index--) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    const swap = (seed >>> 0) % (index + 1);
    [rest[index], rest[swap]] = [rest[swap], rest[index]];
  }
  const shuffled = [first, ...rest];
  let videoIndex = 0;
  return items.map((item) => isVideo(item) ? shuffled[videoIndex++] : item);
}
export function messageRun(items: Item[], index: number) {
  const m = items[index],
    previous = items[index - 1],
    next = items[index + 1];
  return {
    first:
      !previous ||
      previous.outgoing !== m.outgoing ||
      previous.sender !== m.sender,
    last: !next || next.outgoing !== m.outgoing || next.sender !== m.sender,
  };
}
const read = (p: SkinProps, i: Item) =>
  p.creator || i.password ? p.onItem(i) : p.onRead(i.id);
function Blank() {
  return <p className="mymy-empty">暂无内容</p>;
}
function Back({ onClick }: { onClick: () => void }) {
  return (
    <button aria-label="返回" onClick={onClick}>
      <ArrowLeft size={22} />
    </button>
  );
}
function clockMinutes(value: string) {
  const match = /^(?:(\d{4}-\d{2}-\d{2}) )?(\d{2}):(\d{2})$/.exec(value);
  if (!match) return 0;
  return Number(match[2]) * 60 + Number(match[3]);
}
function clockStamp(template: string, minutes: number) {
  const date = /^(\d{4}-\d{2}-\d{2}) /.exec(template)?.[1] || "2026-01-31";
  const value = ((minutes % 1440) + 1440) % 1440;
  return date + " " + String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");
}
export function MymyKakao(p: SkinProps) {
  const [tab, setTab] = useSkinState<string>(p, "mymyTab", "聊天"),
    [sent, setSent] = useSkinState<string[]>(p, "mymyKktSent", []),
    [draft, setDraft] = useState(""),
    [query, setQuery] = useState(""),
    [menu, setMenu] = useState(false);
  const openKeyboard = useContext(KeyboardContext);
  const scriptedReplies = [
    "对不起…我好像不记得你了",
    "车祸？我出车祸了？",
    "已经起来了",
    "刚刚医生来过了，说没有什么问题",
    "就是让我开始写日记",
    "说对我恢复记忆有帮助",
    "真的吗？",
    "你每天都这么忙，还要过来吗？",
  ];
  const replyIndex = Number(p.ui?.replyCount ?? 0);
  const dayTwoReplyEnabled = p.items.some((item) => item.id === "d2-shiyu-01");
  const d2Active = p.virtualTime?.startsWith("2026-02-01") === true;
  const d2ExtraIndex = Number(p.ui?.d2ExtraCount??0);
  const d2Extras = ["知道了","？？？","你刚刚来过了吗","我怎么一点都不知道","对不起TT","做完检查太困了","忘记给你发信息了","你是不是很担心我啊"];
  const d2Has = (id:string)=>p.items.some(i=>i.id===id);
  const d2ExtraActive = d2Active && replyIndex>=6;
  const d2ExtraMax = !d2Has("d2-shiyu-reply-04")?0:!d2Has("d2-afternoon-11")?1:d2ExtraIndex<4?4:d2ExtraIndex<7?(d2Has("d2-extra-answer-4-2")?7:4):d2ExtraIndex===7?(d2Has("d2-extra-answer-7-2")?8:7):8;
  const dayThreeReplyEnabled = p.items.some((item) => item.id === "d3-shiyu-01");
  const dayFourChatEnabled = p.virtualTime?.startsWith("2026-02-03") === true;
  const dayFourReplyIndex=Number(p.ui?.d4ReplyCount??0);
  const dayFourReplies=["哥哥今天几点过来呀","是有什么事情吗","？？","韩贞仙？","你真去买了？","我只是随口一提","明天一整天都不过来吗？"];
  const d4Has=(id:string)=>p.items.some(item=>item.id===id);
  const dayFourMaxReplies=dayFourReplyIndex===0?1:dayFourReplyIndex===1?(d4Has("d4-shiyu-01")?2:1):dayFourReplyIndex<6?(d4Has("d4-shiyu-photo")?6:2):dayFourReplyIndex===6?(d4Has("d4-shiyu-06")?7:6):7;
  const dayFiveChatEnabled = p.virtualTime?.startsWith("2026-02-04") === true;
  const dayFiveReplyIndex = Number(p.ui?.d5ReplyCount ?? 0);
  const dayFiveReplies = ["我们之前有一起去过环球影城吗？", "那", "我们之前关系很好吗？", "？"];
  const dayFiveFirstReplyReady = p.items.some((item) => item.id === "d5-shiyu-02");
  const dayFiveFinalReplyReady = p.items.some((item) => item.id === "d5-shiyu-04");
  const daySixChatEnabled = p.virtualTime?.startsWith("2026-02-05") === true;
  const daySixReplyIndex = Number(p.ui?.d6ReplyCount ?? 0);
  const daySixReplies = ["不知道","今天不用来了","我自己一个人呆着也挺好的","哦","随便你","到家了跟我说一声","你之前一直对我这么好吗？","不是说我们之前关系一般吗？"];
  const daySixEveningStarted = p.items.some((item) => item.id === "d6-msg-09");
  const daySixAnswerIds = ["d6-msg-02","d6-msg-04","d6-msg-06","d6-msg-07b","d6-msg-07e","d6-msg-11","d6-msg-11b","d6-msg-13"];
  const daySixCanReply = daySixReplyIndex < daySixAnswerIds.length && p.items.some(item=>item.id===daySixAnswerIds[daySixReplyIndex]);
  const daySixFinalAnswered = p.items.some((item) => item.id === "d6-msg-15");
  const daySevenChatEnabled = p.virtualTime?.startsWith("2026-02-06") === true;
  const daySevenReplyIndex = Number(p.ui?.d7ReplyCount ?? 0);
  const daySevenReplies = ["太好了TT", "这一个星期我都快无聊死了", "还好有哥哥^^", "我想吃水果捞"];
  const daySevenFirstMessagesReady = p.items.some((item) => item.id === "d7-msg-04");
  const daySevenStickerReady = p.items.some((item) => item.id === "d7-sticker");
  const dayEightChatEnabled = p.virtualTime?.startsWith("2026-02-07") === true;
  const dayEightReplyIndex = Number(p.ui?.d8ReplyCount ?? 0);
  const dayEightReplies = [
    "哥哥", "我做完检查啦", "护士说报告晚点送到病房",
    "还有，楼下有个人遛狗，走两步就得把狗抱起来", "也不知道谁遛谁。",
    "报告拿到了！下周出院哦！", "医生说我恢复的很快呢", "快夸我",
  ];
  const dayEightStickerReady = !p.creator && dayEightChatEnabled && dayEightReplyIndex === 8 && p.ui?.d8AfterDiary === true;
  const dayNineChatEnabled = p.virtualTime?.startsWith("2026-02-08") === true;
  const dayNineReplyIndex = Number(p.ui?.d9ReplyCount ?? 0);
  const dayNineReplies = ["申惟","我失忆之前和现在区别大吗","好奇啊","比如呢？","那最后都是谁先道歉的","ㅋㅋㅋㅋㅋㅋ","那我以前过得还挺好的嘛","穿来医院的时候那套不就好了","哇","哥哥买单吗","哥哥全世界第一好"];
  const dayNineAnswerReady = (i: number) => p.items.some((item) => item.id === "d9-shiyu-" + i);
  const shopAnswerReady = (i:number)=>p.items.some(item=>item.id==="d9-shop-shiyu-"+i);
  const dayNineMaxReplies = p.ui?.d9AfterDiary !== true ? 0 :
    dayNineReplyIndex < 2 ? 2 :
    dayNineReplyIndex === 2 ? (dayNineAnswerReady(1) ? 3 : 2) :
    dayNineReplyIndex === 3 ? (dayNineAnswerReady(3) ? 4 : 3) :
    dayNineReplyIndex === 4 ? (dayNineAnswerReady(4) ? 5 : 4) :
    dayNineReplyIndex < 7 ? (dayNineAnswerReady(5) ? 7 : 5) :
    dayNineReplyIndex === 7 ? (shopAnswerReady(1) ? 8 : 7) :
    dayNineReplyIndex < 10 ? (shopAnswerReady(3) ? 10 : 8) :
    dayNineReplyIndex === 10 ? (shopAnswerReady(6) ? 11 : 10) : 11;
  const lateChatDay = ["2026-02-09","2026-02-10","2026-02-11","2026-02-12","2026-02-13"].indexOf(p.virtualTime?.slice(0,10) || "") + 10;
  const lateChat = lateChatDay >= 10;
  const lateReplies: Record<number,string[]> = {"10":["妈妈没说现在就要来吧？","可是我现在这样，妈妈看见了不会哭吧","啊啊啊我最受不了她哭了","好吧","还好我没有把爸爸妈妈也忘掉"],"11":["原来有事是要陪人吃饭啊","跟我解释干什么，吃饭就吃饭呗","我有什么好生气的？","哥哥，难道我以前喜欢你吗？"],"12":[],"13":["哥哥","明天就可以回家啦！！！","终于不用吃医院的饭了","当然啦","等我出院了我也给哥哥做顿饭吧","这几天都是你给我带吃的","呀","我会下毒的你给我等着^^","哥哥","我刚刚想了想","我刚醒过来的时候居然还跟你说对不起ㅋㅋㅋ","那时候你是不是很难过啊","我居然一点都不记得你了","不过我这几天真的过得很开心","哥哥呢？","^^","那明天见！"],"14":["那你不跟我一起回家啊","好吧","知道啦","哥哥，你的ig主页怎么清空了","？","怎么回事？"]};
  const lateIndex = Number(p.ui?.[`d${lateChatDay}ReplyCount`] ?? 0);
  const latePhase = p.ui?.[`d${lateChatDay}Phase`];
  const hasAnswer = (i: number) => p.items.some(item => item.id === `d${lateChatDay}-shiyu-${i}`);
  const lateMax = lateChatDay === 10 ? (latePhase === "diary" || latePhase === "explore" ? 0 : lateIndex === 0 ? (p.items.some(item => item.id === "d10-intro-2") ? 1 : 0) : lateIndex === 1 ? (hasAnswer(2) ? 2 : 1) : lateIndex === 2 ? (hasAnswer(3) ? 3 : 2) : lateIndex === 3 ? (hasAnswer(4) ? 5 : 3) : 5) :
    lateChatDay === 11 ? (latePhase === "chat" ? (lateIndex === 0 ? 1 : lateIndex === 1 ? (hasAnswer(1) ? 2 : 1) : lateIndex === 2 ? (hasAnswer(2) ? 3 : 2) : 3) : latePhase === "final" ? 4 : 0) :
    lateChatDay === 13 ? (latePhase === "evening" ? (lateIndex<13?13:lateIndex<15?(hasAnswer(10)?15:13):hasAnswer(12)?17:15) : !latePhase||latePhase==="morning" ? (lateIndex<3?3:lateIndex<6?(hasAnswer(2)?6:3):hasAnswer(5)?8:6) : 0) :
    lateChatDay === 14 ? (latePhase === "failed" ? 6 : latePhase === "free" || latePhase === "profile" ? 3 : lateIndex === 0 ? 1 : hasAnswer(3) ? 3 : 1) : 0;
  const activeReplyIndex = d2ExtraActive ? d2ExtraIndex : lateChat ? lateIndex : dayNineChatEnabled ? dayNineReplyIndex : dayEightChatEnabled ? dayEightReplyIndex : daySevenChatEnabled ? daySevenReplyIndex : daySixChatEnabled ? daySixReplyIndex
    : dayFourChatEnabled ? dayFourReplyIndex : dayFiveChatEnabled ? dayFiveReplyIndex : replyIndex;
  const maxReplies = d2ExtraActive ? d2ExtraMax : lateChat ? lateMax : dayNineChatEnabled ? dayNineMaxReplies : dayEightChatEnabled ? (p.ui?.d8AfterDiary === true ? 8 : 5)
    : daySevenChatEnabled ? (!daySevenFirstMessagesReady ? 0 : daySevenStickerReady ? (daySevenReplyIndex<3?3:p.items.some(item=>item.id==="d7-middle-2")?4:3) : 2)
    : daySixChatEnabled ? (daySixFinalAnswered || (daySixReplyIndex >= 5 && !daySixEveningStarted) ? daySixReplyIndex : daySixCanReply ? daySixReplyIndex+1 : daySixReplyIndex)
    : dayFourChatEnabled ? dayFourMaxReplies : dayFiveChatEnabled
    ? dayFiveReplyIndex === 0 ? 1 : dayFiveReplyIndex < 3 ? (dayFiveFirstReplyReady ? 3 : 1) : dayFiveReplyIndex === 3 ? (dayFiveFinalReplyReady ? 4 : 3) : 4
    : dayThreeReplyEnabled ? 8 : dayTwoReplyEnabled ? 6 : 2;
  const fixedReply = (d2ExtraActive ? d2Extras[d2ExtraIndex] : lateChat ? lateReplies[lateChatDay]?.[lateIndex] : dayNineChatEnabled ? dayNineReplies[dayNineReplyIndex] : dayEightChatEnabled ? dayEightReplies[dayEightReplyIndex] : daySevenChatEnabled ? daySevenReplies[daySevenReplyIndex]
    : daySixChatEnabled ? daySixReplies[daySixReplyIndex]
    : dayFourChatEnabled ? dayFourReplies[dayFourReplyIndex] : dayFiveChatEnabled ? dayFiveReplies[dayFiveReplyIndex] : scriptedReplies[replyIndex]) || "";
  const sendDayEight = () => {
    const reply = dayEightReplyIndex + 1;
    p.onUi?.(`d8Sent-${reply}`, p.virtualTime || "2026-02-07 15:00");
    p.onUi?.("d8ReplyCount", reply);
    setDraft("");
    openKeyboard(false);
  };
  const submitReply = () => {
    if (p.creator) {
      if (!draft.trim()) return;
      setSent([...sent, JSON.stringify([p.thread, draft.trim(), p.virtualTime || "11:00"])]);
      setDraft("");
      return;
    }
    if (p.appId !== "kakao" || activeReplyIndex >= maxReplies || draft !== fixedReply) return;
    if(d2ExtraActive){
      const reply=d2ExtraIndex+1;
      p.onUi?.(`d2ExtraSent-${reply}`,p.virtualTime||"2026-02-01 17:00");
      p.onUi?.("d2ExtraCount",reply);
      setDraft("");openKeyboard(false);return;
    }
    if (lateChat) {
      const reply = lateIndex + 1;
      p.onUi?.(`d${lateChatDay}Sent-${reply}`, p.virtualTime || "");
      p.onUi?.(`d${lateChatDay}ReplyCount`, reply);
      setDraft("");
      openKeyboard(false);
      return;
    }
    if (dayNineChatEnabled) {
      const reply = dayNineReplyIndex + 1;
      p.onUi?.(`d9Sent-${reply}`, p.virtualTime || "2026-02-08 11:00");
      p.onUi?.("d9ReplyCount", reply);
      setDraft("");
      openKeyboard(false);
      return;
    }
    if (dayEightChatEnabled) {
      sendDayEight();
      return;
    }
    if (dayFourChatEnabled) {
      const reply=dayFourReplyIndex+1;
      p.onUi?.(`d4Sent-${reply}`,p.virtualTime||"2026-02-03 13:00");
      p.onUi?.("d4ReplyCount",reply);
      setDraft("");openKeyboard(false);return;
    }
    if (daySixChatEnabled) {
      p.onUi?.(`d6Sent-${daySixReplyIndex+1}`, p.virtualTime || "2026-02-05 11:00");
      p.onUi?.("d6ReplyCount", daySixReplyIndex + 1);
      setDraft("");
      openKeyboard(false);
      return;
    }
    const activeDate = daySevenChatEnabled ? "2026-02-06" : dayFiveChatEnabled ? "2026-02-04" : dayThreeReplyEnabled ? "2026-02-02" : dayTwoReplyEnabled ? "2026-02-01" : "2026-01-31";
    if (dayFiveChatEnabled) {
      const now = clockMinutes(p.virtualTime || "11:00");
      const previousDayFiveSent = sent.reduce((latest, raw) => {
        try {
          const entry = JSON.parse(raw) as unknown[];
          return typeof entry[2] === "string" && entry[2].startsWith(activeDate)
            ? Math.max(latest, clockMinutes(entry[2].slice(-5)))
            : latest;
        } catch { return latest; }
      }, 0);
      const offsets = [10, 13, 14, 17];
      const sentMinute = Math.max(now, 15 * 60 + offsets[dayFiveReplyIndex], previousDayFiveSent + 1);
      const sentTime = clockStamp(activeDate + " 11:00", sentMinute);
      if (dayFiveReplyIndex === 3) {
        p.onUi?.("d5ThirdSentTime", sentTime);
      } else {
        setSent([...sent, JSON.stringify([p.thread, fixedReply, sentTime])]);
        if (dayFiveReplyIndex !== 1) p.onUi?.(dayFiveReplyIndex === 0 ? "d5FirstSentTime" : "d5SecondSentTime", sentTime);
      }
      p.onUi?.("d5ReplyCount", Math.min(4, dayFiveReplyIndex + 1));
      setDraft("");
      openKeyboard(false);
      return;
    }
    const latestIncoming = p.items
      .filter((item) => item.title === p.thread && item.time.startsWith(activeDate) && !(dayThreeReplyEnabled && ["d3-shiyu-04", "d3-shiyu-05"].includes(item.id)))
      .reduce((latest, item) => Math.max(latest, clockMinutes(item.time.slice(-5))), 0);
    const latestSent = sent.reduce((latest, raw) => {
      try {
        const entry = JSON.parse(raw) as unknown[];
        if (typeof entry[2] !== "string" || !entry[2].startsWith(activeDate)) return latest;
        return Math.max(latest, clockMinutes(entry[2].slice(-5)));
      } catch { return latest; }
    }, 0);
    const now = clockMinutes(p.virtualTime || "11:00");
    const sentTime = clockStamp(
      activeDate + " 11:00",
      Math.max(now, latestIncoming, latestSent + (daySevenChatEnabled && daySevenReplyIndex === 2 ? 1 : 0)) + 1,
    );
    setSent([...sent, JSON.stringify([p.thread, fixedReply, sentTime])]);
    if (daySevenChatEnabled) {
      if (daySevenReplyIndex === 1) p.onUi?.("d7StickerAfter", sentTime);
      if (daySevenReplyIndex === 2) p.onUi?.("d7MiddleAfter", sentTime);
      if (daySevenReplyIndex === 3) p.onUi?.("d7FinalAfter", sentTime);
      p.onUi?.("d7ReplyCount", daySevenReplyIndex + 1);
      setDraft("");
      openKeyboard(false);
      return;
    }
    if (replyIndex === 1) p.onUi?.("replyTime", sentTime);
    if (replyIndex === 5) p.onUi?.("day2ReplyTime", sentTime);
    if (replyIndex === 6) p.onUi?.("day3FirstReplyTime", sentTime);
    if (replyIndex === 7) p.onUi?.("day3SecondReplyTime", sentTime);
    p.onUi?.("replyCount", Math.min(maxReplies, replyIndex + 1));
    setDraft("");
    openKeyboard(false);
  };
  const showReplyKeyboard = () => {
    if (p.creator || p.appId !== "kakao" || activeReplyIndex >= maxReplies || draft === fixedReply) return;
    const prefix = fixedReply.startsWith(draft) ? draft : "";
    openKeyboard(true, fixedReply.slice(prefix.length), value => setDraft(prefix + value));
  };
  const replyTime = typeof p.ui?.replyTime === "string" ? p.ui.replyTime : "";
  const day2ReplyTime = typeof p.ui?.day2ReplyTime === "string" ? p.ui.day2ReplyTime : "";
  const replyOffsets = [1, 4, 7, 10];
  const list = grouped(p.items),
    messages = orderStoryChat([
      ...p.items.filter((i) => i.title === p.thread && i.meta.threadOnly !== "true").map((item) => {
        const d4Players=["d4-player-01","d4-player-03","d4-player-04","d4-player-05","d4-player-06","d4-player-07","d4-player-08"];
        const d4Index=d4Players.indexOf(item.id);
        if(d4Index>=0&&typeof p.ui?.[`d4Sent-${d4Index+1}`]==="string")return {...item,time:String(p.ui?.[`d4Sent-${d4Index+1}`])};
        const d4Anchors:Record<string,number>={"d4-shiyu-01":1,"d4-shiyu-02":2,"d4-shiyu-03":6,"d4-shiyu-04":6,"d4-shiyu-05":6,"d4-shiyu-06":6,"d4-shiyu-08":7,"d4-shiyu-10":7};
        const d4Stamp=p.ui?.[`d4Sent-${d4Anchors[item.id]}`];
        if(typeof d4Stamp==="string")return {...item,time:clockStamp(d4Stamp,clockMinutes(d4Stamp.slice(-5))+1)};
        const latePlayer = /^d(1[0134])-player-(\d+)$/.exec(item.id);
        if (latePlayer) {
          const stamp = p.ui?.[`d${latePlayer[1]}Sent-${latePlayer[2]}`];
          if (typeof stamp === "string" && stamp) return { ...item, time: stamp };
        }
        const lateAnswer = /^d(1[0134])-shiyu-(\d+)$/.exec(item.id);
        if (lateAnswer) {
          const anchors: Record<number, number[]> = {10:[1,1,2,3,5],11:[1,2,3,3,4,4],13:[3,3,6,6,6,8,8,8,13,13,15,15,17,17],14:[1,1,1]};
          const stamp = p.ui?.[`d${lateAnswer[1]}Sent-${anchors[Number(lateAnswer[1])][Number(lateAnswer[2])-1]}`];
          if (typeof stamp === "string" && stamp) return { ...item, time: stamp };
        }
        if (item.id.startsWith("d9-player-")) {
          const stamp = p.ui?.[`d9Sent-${item.id.slice(10)}`];
          if (typeof stamp === "string") return { ...item, time: stamp };
        }
        const dayNineAnswer = /^d9-shiyu-([1-7])$/.exec(item.id);
        if (dayNineAnswer) {
          const anchor=p.ui?.[`d9Sent-${[2,3,3,4,5,7,7][Number(dayNineAnswer[1])-1]}`];
          if (typeof anchor === "string") return { ...item, time: clockStamp(anchor, clockMinutes(anchor.slice(-5)) + 1) };
        }
        const shopPlayer=/^d9-shop-player-(\d+)$/.exec(item.id);
        if(shopPlayer){const stamp=p.ui?.[`d9Sent-${7+Number(shopPlayer[1])}`];if(typeof stamp==="string")return {...item,time:stamp};}
        const shopAnswer=/^d9-shop-shiyu-(\d+)$/.exec(item.id);
        if(shopAnswer){const i=Number(shopAnswer[1]);const stamp=i===5||i===6?p.ui?.d9OrderTime:p.ui?.[`d9Sent-${[7,8,8,10,0,0,11][i-1]}`];if(typeof stamp==="string")return {...item,time:clockStamp(stamp,clockMinutes(stamp.slice(-5))+1)};}
        if (item.id.startsWith("d8-player-")) {
          const stamp = p.ui?.[`d8Sent-${item.id.slice(10)}`];
          if (typeof stamp === "string") return { ...item, time: stamp };
        }
        const dayEightAnswer = /^d8-shiyu-([1-6])$/.exec(item.id);
        if (dayEightAnswer) {
          const index = Number(dayEightAnswer[1]);
          const anchor = p.ui?.[index <= 3 ? "d8Sent-5" : "d8Sent-9"];
          if (typeof anchor === "string")
            return { ...item, time: clockStamp(anchor, clockMinutes(anchor.slice(-5)) + (index <= 3 ? 5 : 1)) };
        }
        const groups = [["d6-msg-03","d6-msg-04"],["d6-msg-05","d6-msg-06"],["d6-msg-07","d6-msg-07a","d6-msg-07b"],["d6-msg-07c","d6-msg-07d","d6-msg-07e"],["d6-msg-07f","d6-msg-07g","d6-msg-08"],["d6-msg-11a","d6-msg-11b"],["d6-msg-12","d6-msg-13"],["d6-msg-14","d6-msg-15"]];
        const gi=groups.findIndex(g=>g.includes(item.id));
        if(gi>=0){const stamp=p.ui?.[`d6Sent-${gi+1}`];if(typeof stamp==="string"){const offset=groups[gi].indexOf(item.id);return {...item,time:offset===0?stamp:clockStamp(stamp,clockMinutes(stamp.slice(-5))+(item.id==="d6-msg-15"?5:offset))};}}
        if (item.id === "d7-sticker" && typeof p.ui?.d7StickerAfter === "string")
          return { ...item, time: clockStamp(p.ui.d7StickerAfter, clockMinutes(p.ui.d7StickerAfter.slice(-5)) + 1) };
        const middle=/^d7-middle-([12])$/.exec(item.id);
        if(middle&&typeof p.ui?.d7MiddleAfter==="string")return {...item,time:clockStamp(p.ui.d7MiddleAfter,clockMinutes(p.ui.d7MiddleAfter.slice(-5))+Number(middle[1]))};
        const daySevenFinal = /^d7-final-([1-3])$/.exec(item.id);
        if (daySevenFinal && typeof p.ui?.d7FinalAfter === "string")
          return { ...item, time: clockStamp(p.ui.d7FinalAfter, clockMinutes(p.ui.d7FinalAfter.slice(-5)) + 1) };
        if (["d5-shiyu-01","d5-shiyu-02"].includes(item.id) && typeof p.ui?.d5FirstSentTime === "string")
          return { ...item, time: clockStamp(p.ui.d5FirstSentTime, clockMinutes(p.ui.d5FirstSentTime.slice(-5)) + (item.id==="d5-shiyu-02"?2:1)) };
        if (item.id === "d5-shiyu-03" && typeof p.ui?.d5SecondSentTime === "string")
          return { ...item, time: clockStamp(p.ui.d5SecondSentTime, clockMinutes(p.ui.d5SecondSentTime.slice(-5)) + 1) };
        if (item.id === "d5-shiyu-withdrawn" && typeof p.ui?.d5SecondSentTime === "string")
          return { ...item, time: clockStamp(p.ui.d5SecondSentTime, clockMinutes(p.ui.d5SecondSentTime.slice(-5)) + 2) };
        if (item.id === "d5-shiyu-04" && typeof p.ui?.d5SecondSentTime === "string")
          return { ...item, time: clockStamp(p.ui.d5SecondSentTime, clockMinutes(p.ui.d5SecondSentTime.slice(-5)) + 3) };
        if (item.id === "d5-player-04" && typeof p.ui?.d5ThirdSentTime === "string")
          return { ...item, time: p.ui.d5ThirdSentTime };
        const match = /d1-shiyu-reply-0([1-4])$/.exec(item.id);
        if (match && replyTime)
          return { ...item, time: clockStamp(replyTime, clockMinutes(replyTime.slice(-5)) + replyOffsets[Number(match[1]) - 1]) };
        const d2ExtraPlayer=/^d2-extra-player-(\d+)$/.exec(item.id);
        const d2ExtraAnswer=/^d2-extra-answer-(\d+)-(\d+)$/.exec(item.id);
        if(d2ExtraPlayer||d2ExtraAnswer){
          const stamp=p.ui?.["d2ExtraSent-"+(d2ExtraPlayer||d2ExtraAnswer)?.[1]];
          if(typeof stamp==="string")return {...item,time:d2ExtraPlayer?stamp:clockStamp(stamp,clockMinutes(stamp.slice(-5))+Number(d2ExtraAnswer?.[2]||1))};
        }
        const day2Match = /d2-shiyu-reply-0([1-4])$/.exec(item.id);
        if (day2Match && day2ReplyTime)
          return { ...item, time: clockStamp(day2ReplyTime, clockMinutes(day2ReplyTime.slice(-5)) + replyOffsets[Number(day2Match[1]) - 1]) };
        if (item.id === "d3-shiyu-04" && typeof p.ui?.day3SecondReplyTime === "string")
          return { ...item, time: clockStamp(p.ui.day3SecondReplyTime, clockMinutes(p.ui.day3SecondReplyTime.slice(-5)) + 1) };
        if (item.id === "d3-shiyu-05" && typeof p.ui?.day3SecondReplyTime === "string")
          return { ...item, time: clockStamp(p.ui.day3SecondReplyTime, clockMinutes(p.ui.day3SecondReplyTime.slice(-5)) + 2) };
        return item;
      }),
      ...sent.flatMap((raw, index) => {
        try {
          const entry: unknown = JSON.parse(raw);
          if (
            !Array.isArray(entry) ||
            entry.length !== 3 ||
            !entry.every((v) => typeof v === "string") ||
            entry[0] !== p.thread
          )
            return [];
          return [
            makeItem({
              id: "local-kkt-" + index,
              title: entry[0],
              body: entry[1],
              time: entry[2],
              sender: p.owner || "机主",
              outgoing: true,
              meta: { local: "true" },
            }),
          ];
        } catch {
          return [];
        }
      }),
    ].sort((a, b) => {
      const stamp = (value: string) =>
        /^\d{2}:\d{2}$/.test(value) ? "2026-01-31 " + value : value;
      return stamp(a.time).localeCompare(stamp(b.time));
    })),
    scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = scroll.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [p.thread, messages.length]);
  useEffect(() => {
    const node = scroll.current;
    if (!node || !p.thread) return;
    const resize = new ResizeObserver(() => { node.scrollTop = node.scrollHeight; });
    resize.observe(node);
    return () => resize.disconnect();
  }, [p.thread]);
  const chatViewCallbacks = useRef({ onUi: p.onUi, onRead: p.onRead });
  chatViewCallbacks.current = { onUi: p.onUi, onRead: p.onRead };
  const today = p.virtualTime?.slice(0, 10) || "";
  const requiredChatViews: Record<string, string[]> = {
    "2026-02-02": ["d3-shiyu-evening-03"],
    "2026-02-03": ["d4-shiyu-02","d4-shiyu-10"],
    "2026-02-05": ["d6-msg-15"],
    "2026-02-07": ["d8-shiyu-3","d8-shiyu-6"],
    "2026-02-08": ["d9-shiyu-7","d9-shop-shiyu-7"],
    "2026-02-09": ["d10-shiyu-5"],
    "2026-02-10": ["d11-intro-1","d11-intro-2","d11-shiyu-4","d11-shiyu-6"],
    "2026-02-11": ["d12-intro-14","d12-night-9"],
    "2026-02-12": ["d13-shiyu-8","d13-shiyu-14"],
  };
  const pendingChatViews = (requiredChatViews[today] || [])
    .filter(id => messages.some(m => m.id === id) && p.ui?.[storyViewKey(id)] !== true)
    .join("|");
  useEffect(() => {
    if (p.creator || !p.thread || !pendingChatViews || !scroll.current) return;
    const root = scroll.current;
    const targets = pendingChatViews.split("|").flatMap(id => {
      const el = root.querySelector('[data-story-message="' + id + '"]');
      return el ? [el] : [];
    });
    return observeStoryViews(targets, element => {
      const id = element.getAttribute("data-story-message");
      if (!id) return;
      chatViewCallbacks.current.onUi?.(storyViewKey(id), true);
      chatViewCallbacks.current.onRead(id);
    }, root);
  }, [p.creator, p.thread, pendingChatViews]);
  return (
    <div className="mymy-ui mymy-kakao" data-mymy="kakao">
      {p.thread ? (
        <>
          <header className="kzth">
            <Back onClick={() => p.onThread("")} />
            <span className="kzname">{p.thread}</span>
            <span className="kzpill">
              <button aria-label="聊天菜单" onClick={() => setMenu(!menu)}>
                <Menu size={21} />
              </button>
            </span>
          </header>
          <div className="msgs kk" ref={scroll}>
            {messages.map((m, i) => {
              const run = messageRun(messages, i);
              const quoted = m.meta.replyTo ? messages.find((message) => message.id === m.meta.replyTo) : undefined;
              return (
                <div key={m.id} style={{ display: "contents" }}>
                  {(i === 0 || messages[i - 1].time.slice(0, 10) !== m.time.slice(0, 10) ||
                    m.id.startsWith("d2-afternoon-") || storyChatGap(messages[i - 1], m, clockMinutes(m.time.slice(-5)) - clockMinutes(messages[i - 1].time.slice(-5))) >= 60) && (
                    <div style={{ textAlign: "center", color: "#999", fontSize: 11, margin: "14px 0", padding: "5px 12px", borderRadius: 14, background: "rgba(0,0,0,.045)", width: "fit-content", marginLeft: "auto", marginRight: "auto" }}>
                      {i === 0 || messages[i - 1].time.slice(0, 10) !== m.time.slice(0, 10) ? m.time.slice(0, 10) : "— " + m.time.slice(-5) + " —"}
                    </div>
                  )}
                  {m.id === "d5-shiyu-withdrawn" ? (
                    <div style={{ textAlign: "center", color: "#999", fontSize: 12, margin: "8px auto", padding: "4px 12px", borderRadius: 12, background: "rgba(0,0,0,.045)", width: "fit-content" }}>已撤回</div>
                  ) : <div
                    className={
                      "kzm " +
                      (m.outgoing ? "kzmy" : "kzot") +
                      (run.first ? " first" : "")
                    }
                  >
                  {!m.outgoing && run.first && (
                    <>
                      <div className="kzmav">
                        <Avatar name={m.sender} src={m.avatar} />
                      </div>
                      <div className="kzmn">{m.sender}</div>
                    </>
                  )}
                  {m.outgoing && (run.last || m.meta.failed === "true") && (
                    <span className="kzt">
                      {m.meta.failed === "true" ? <span style={{color:"#c83737"}}>! 无法发送</span> : m.meta.unread || ""}
                      <br />
                      {m.time.slice(-5)}
                    </span>
                  )}
                  <button
                    className={"kzbub" + (m.media ? " kzimg" : "")}
                    data-story-message={m.id}
                    onClick={() => m.meta.local !== "true" && read(p, m)}
                  >
                    {quoted && (
                      <span className="kkt-quoted-message">
                        <strong>回复 {quoted.sender}</strong>
                        <span>{quoted.body}</span>
                      </span>
                    )}
                    {m.media ? <Media item={m} /> : quoted ? <span className="kkt-quoted-answer">{m.body}</span> : m.body}
                  </button>
                  {!m.outgoing && run.last && (
                    <span className="kzt">{m.time.slice(-5)}</span>
                  )}
                  </div>}
                </div>
              );
            })}
            {!messages.length && <Blank />}
          </div>
          <form
            className="kzinp"
            onSubmit={(e) => {
              e.preventDefault();
              if (p.creator || draft === fixedReply) submitReply();
              else showReplyKeyboard();
            }}
          >
            <button
              type="button"
              aria-label="添加聊天内容"
              onClick={() => (p.creator ? p.onAdd() : setMenu(!menu))}
            >
              <Plus size={21} />
            </button>
            {p.creator ? (
              <textarea
                rows={Math.max(1, Math.min(3, Math.ceil(Array.from(draft).length / 12)))}
                aria-label="KKT消息"
                placeholder="请输入信息"
                value={draft}
                maxLength={2000}
                onChange={(e) => setDraft(e.target.value)}
              />
            ) : (
              <button
                type="button"
                className="kkt-scripted-input"
                aria-label="KKT消息"
                disabled={p.appId !== "kakao" || activeReplyIndex >= maxReplies}
                onClick={showReplyKeyboard}
              >
                {draft || <span className="kkt-input-placeholder">{dayEightStickerReady ? "点击笑脸发送表情包" : p.appId === "kakao" && activeReplyIndex < maxReplies ? "请输入信息" : ""}</span>}
              </button>
            )}
            {dayEightStickerReady ? (
              <button type="button" aria-label="发送表情包" title="发送表情包" onClick={sendDayEight}><Smile size={22} /></button>
            ) : <Smile size={22} />}
            <button
              type="button"
              className={(p.creator ? draft.trim() : activeReplyIndex < maxReplies && draft === fixedReply) ? "go" : ""}
              aria-label="发送KKT消息"
              disabled={p.creator ? !draft.trim() : activeReplyIndex >= maxReplies || draft !== fixedReply}
              onClick={submitReply}
            >
              ↑
            </button>
          </form>
          {menu && (
            <div className="mymy-local-menu">
              <strong>{p.thread}</strong>
              <p>
                群成员：{[...new Set(messages.map((m) => m.sender))].join("、")}
              </p>
              <button onClick={() => setMenu(false)}>完成</button>
            </div>
          )}
        </>
      ) : (
        <div className="kzkk">
          <div className="kzhd">
            <header className="kzkh">
              <b className="kzti">
                {tab === "好友" ? p.owner || "好友" : "聊天"}
              </b>
              <span className="kzic">
                <button
                  aria-label="搜索聊天"
                  onClick={() => setQuery(query ? "" : " ")}
                >
                  <Search size={21} />
                </button>
                {p.creator && (
                  <button aria-label="新增内容" onClick={p.onAdd}>
                    <Plus />
                  </button>
                )}
                <button aria-label="KKT设置" onClick={() => setMenu(!menu)}>
                  <Settings size={21} />
                </button>
              </span>
            </header>
            <div className="kzkc2">
              {["好友", "聊天"].map((t) => (
                <button
                  key={t}
                  className={
                    "kzkpl " +
                    (t === tab || (t === "为你推荐" && tab === "推荐")
                      ? "on"
                      : "")
                  }
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {query !== "" && (
              <input
                className="mymy-search"
                aria-label="搜索KKT"
                value={query.trimStart()}
                onChange={(e) => setQuery(e.target.value || " ")}
                placeholder="搜索"
              />
            )}
          </div>
          <div className="kzkb">
            <div className="kzksec">
              {tab === "好友" ? "好友" : "全部聊天"} {list.length}
            </div>
            {list
              .filter((g) => g.title.includes(query.trim()))
              .map((g) => {
                const last = g.items.at(-1)!;
                return (
                  <button
                    className="kzkr kzkcr"
                    key={g.title}
                    onClick={() => {
                      g.items.filter((message) => !message.outgoing).forEach((message) => read(p, message));
                      p.onThread(g.title);
                    }}
                  >
                    <Avatar name={last.sender || g.title} src={last.avatar} />
                    <span className="kzkn">
                      <b>{g.title}</b>
                      <small>{tab === "好友" ? last.sender : last.body}</small>
                    </span>
                    <span className="kzkmt">
                      {last.time.slice(-5)}
                      {g.items.some((message) => !message.outgoing && !message.read && !p.readIds?.includes(message.id)) &&
                        <i aria-label="未读消息" title="未读消息" style={{ display: "block", width: 9, minWidth: 9, height: 9, borderRadius: "50%", backgroundColor: "#f6c343", opacity: 1, visibility: "visible", flex: "0 0 9px" }} />}
                      {last.meta.unread && (
                        <i className="kzkbd">{last.meta.unread}</i>
                      )}
                    </span>
                  </button>
                );
              })}
            {!list.length && <Blank />}
          </div>
          <nav className="kzknv">
            {[Users, MessageCircle, Compass, Grid, MoreHorizontal].map(
              (Icon, i) => (
                <button
                  key={i}
                  aria-label={["好友", "聊天", "发现", "更多功能", "设置"][i]}
                  className={(tab === "好友" ? 0 : 1) === i ? "on" : ""}
                  onClick={() =>
                    i < 2 ? setTab(["好友", "聊天"][i]) : setMenu(true)
                  }
                >
                  <Icon />
                </button>
              ),
            )}
          </nav>
          {menu && (
            <div className="mymy-local-menu">
              <strong>KakaoTalk</strong>
              <p>作品内聊天</p>
              <button onClick={() => setMenu(false)}>完成</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
export function MymyInstagram(p: SkinProps) {
  const [storedTab, setStoredTab] = useSkinState<string>(p, "mymyTab", "主页");
  const endingAvailable = !p.creator && p.ui?.endingAvailable === true;
  const [endingTab,setEndingTab] = useState("主页");
  const tab = endingAvailable ? endingTab : storedTab;
  const setTab = endingAvailable ? setEndingTab : setStoredTab;
  const [liked, setLiked] = useSkinState<string[]>(p, "mymyLiked", []),
    [saved, setSaved] = useSkinState<string[]>(p, "mymySaved", []),
    [replies, setReplies] = useSkinState<string[]>(p, "mymyReplies", []),
    [seen, setSeen] = useSkinState<string[]>(p, "mymySeen", []);
  const [sheet, setSheet] = useState<Item | null>(null),
    [selected, setSelected] = useState<Item | null>(null),
    [story, setStory] = useState(0),
    [draft, setDraft] = useState(""),
    [pop, setPop] = useState("");
  const [selectedProfile, setSelectedProfile] = useState(p.ui?.d14ProfileCleared === true && !endingAvailable ? "shinyu1107" : "");
  const [likesSheet, setLikesSheet] = useState<Item | null>(null);
  const [followingOpen, setFollowingOpen] = useState(false);
  const [followersOpen,setFollowersOpen] = useState(false);
  const currentDate = p.virtualTime?.slice(0, 10) || "2026-01-31";
  const parsedDate = Date.parse(currentDate + "T00:00:00Z");
  const startDate = Date.UTC(2026, 0, 31);
  const currentDay = Number.isFinite(parsedDate)
    ? Math.max(1, Math.floor((parsedDate - startDate) / 86400000) + 1)
    : 1;
  const allPosts = p.items.filter((i) => i.folder !== "私信" && i.meta.story !== "true" &&
    !(p.ui?.d14ProfileCleared === true && [i.meta.profileKey,i.meta.handle,i.sender].some(value => value === "shinyu1107" || value === "shinyu1109")));
  useEffect(() => {
    if (endingAvailable) {
      setSelectedProfile("");
      setEndingTab("主页");
      setSelected(null);
    } else if (p.ui?.d14ProfileCleared === true) {
      setSelectedProfile("shinyu1107");
      setStoredTab("个人主页");
    }
  }, [p.ui?.d14ProfileCleared,endingAvailable]);

  const unlockedPosts = allPosts.filter((i) => Number(i.meta.unlockDay || 1) <= currentDay);
  // The player's complete posting history is always visible; only external accounts unlock by day.
  const homePosts = shuffleDailyVideos((p.creator
      ? unlockedPosts.filter((i) => i.meta.owner !== "true")
      : allPosts.filter((i) => i.meta.endingAccount !== "true" && i.meta.owner !== "true" && !/^ig-tws-video-\d+$/.test(i.id) && Number(i.meta.unlockDay || 1) === currentDay)
    ).sort((a, b) => a.id === "d11-dinner-post" ? 1 : b.id === "d11-dinner-post" ? -1 : b.time.localeCompare(a.time)), currentDay),
    profilePosts = shuffleDailyVideos((selectedProfile
      ? allPosts.filter((i) => (i.meta.profileKey || i.meta.handle || i.sender) === selectedProfile)
      : allPosts.filter((i) => i.meta.owner === "true")
    ).sort((a, b) => b.time.localeCompare(a.time)), currentDay),
    selectedPosts = selected
      ? shuffleDailyVideos(allPosts
          .filter((i) => (i.meta.profileKey || i.meta.handle || i.sender) === (selected.meta.profileKey || selected.meta.handle || selected.sender))
          .sort((a, b) => b.time.localeCompare(a.time)), currentDay)
      : [],
    searchablePosts = unlockedPosts.filter((i) => /^ig-tws-video-\d+$/.test(i.id) && i.kind === "video"),
    stories = p.items.filter((i) => i.meta.story === "true"),
    dms = p.items.filter((i) => i.folder === "私信"),
    active = stories[story - 1];
  const igScroll = useRef<HTMLDivElement>(null);
  const igViewCallbacks = useRef({ onUi: p.onUi, onRead: p.onRead });
  igViewCallbacks.current = { onUi: p.onUi, onRead: p.onRead };
  useEffect(() => {
    if (!endingAvailable || p.ui?.endingOwnProfileViewed === true || selected || selectedProfile || tab !== "个人主页") return;
    if (igScroll.current?.querySelector("[data-ending-owner-profile]")) igViewCallbacks.current.onUi?.("endingOwnProfileViewed",true);
  }, [endingAvailable,p.ui?.endingOwnProfileViewed,selected,selectedProfile,tab]);
  const igGate = currentDay === 2 ? "d2-instagram" :
    currentDay === 11 ? "d11-dinner-post" :
    currentDay === 14 && p.ui?.d14ProfileCleared === true && !endingAvailable ? "d14-cleared-profile" : "";
  const igGateDone = !!igGate && p.ui?.[storyViewKey(igGate)] === true;
  const igRenderKey = [tab, selected?.id, selectedProfile, homePosts.length, profilePosts.length, allPosts.length].join("|");
  useEffect(() => {
    if (p.creator || !igGate || igGateDone || !igScroll.current) return;
    const root = igScroll.current;
    const selector = igGate === "d2-instagram" ? "[data-story-ig-media]" :
      igGate === "d11-dinner-post" ? '[data-story-ig-media="d11-dinner-post"]' : "[data-cleared-profile]";
    let marked = false;
    return observeStoryViews(root.querySelectorAll(selector), () => {
      if (marked) return;
      marked = true;
      igViewCallbacks.current.onUi?.(storyViewKey(igGate), true);
      if (igGate === "d11-dinner-post") igViewCallbacks.current.onRead(igGate);
    }, root, 0.3, igGate==="d2-instagram"?5000:650);
  }, [p.creator, igGate, igGateDone, igRenderKey]);
  // Visiting the hidden profile or its full posts starts an independent 30-second gate.
  const hiddenAccountActive = endingAvailable && (selected?.meta.endingAccount === "true" || (!selected && tab === "个人主页" && selectedProfile === "egegia5"));
  const wasHiddenAccountActive = useRef(false);
  useEffect(() => {
    if (hiddenAccountActive) {
      wasHiddenAccountActive.current = true;
      igViewCallbacks.current.onUi?.("endingHiddenAccountOpened",true);
      const timer = window.setTimeout(() => igViewCallbacks.current.onUi?.("endingHiddenAccountReady",true),30000);
      return () => window.clearTimeout(timer);
    }
    if (wasHiddenAccountActive.current) {
      wasHiddenAccountActive.current = false;
      igViewCallbacks.current.onUi?.("endingHiddenAccountReady",true);
    }
  }, [hiddenAccountActive]);
  // Track optional post reading progress independently of the confession gate.
  const endingReading = endingAvailable && selected?.meta.endingAccount === "true";
  useEffect(() => {
    if (!endingReading || !selected || !igScroll.current) return;
    const target = igScroll.current.querySelector(`[data-ending-post-id="${selected.id}"]`);
    if (target) target.scrollIntoView({block:"start"});
  }, [endingReading,selected?.id]);
  useEffect(() => {
    if (!endingReading || !igScroll.current) return;
    const root = igScroll.current;
    return observeStoryViews(root.querySelectorAll("[data-ending-caption-end]"), element => {
      const id = element.getAttribute("data-ending-caption-end");
      if (id) igViewCallbacks.current.onUi?.("endingPostRead",id);
    }, root, 0.95);
  }, [endingReading,igRenderKey]);
  const ownerProfile = selectedProfile ? undefined : profilePosts.find((item) => item.meta.followingAccounts)?.meta;
  const followingAccounts = ownerProfile?.followingAccounts?.split("|").filter(Boolean) ?? [];
  const followingProfile = ownerProfile?.followingProfile;
  const followingAvatar = allPosts.find((item) => item.avatar &&
    (item.meta.profileKey || item.meta.handle || item.sender) === followingProfile)?.avatar;
  const toggle = (id: string, values: string[], set: (v: string[]) => void) =>
    set(values.includes(id) ? values.filter((v) => v !== id) : [...values, id]);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(
      () => setStory((n) => (n < stories.length ? n + 1 : 0)),
      5000,
    );
    return () => clearTimeout(t);
  }, [active, stories.length]);
  const openStory = (i: number) => {
    const m = stories[i];
    setSeen([...new Set([...seen, m.id])]);
    read(p, m);
    setStory(i + 1);
  };
  const openPost = (i: Item) => {
    if (p.creator || i.password) p.onItem(i);
    else {
      read(p, i);
      setSelected(i);
    }
  };
  const openProfile = (i: Item) => {
    setSelectedProfile(i.meta.profileKey || i.meta.handle || i.sender);
    setSelected(null);
    setTab("个人主页");
  };
  const renderDatedPosts = (items: Item[]) => {
    let previousDate = "";
    return items.map((item) => {
      const date = item.time.slice(0, 10);
      const showDate = date !== previousDate;
      previousDate = date;
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
      const label = match ? (item.meta.endingAccount === "true" ? `${match[1]}年${Number(match[2])}月${Number(match[3])}日` : `${Number(match[2])}月${Number(match[3])}日`) : date;
      return (
        <div className="ig-day-group" key={item.id}>
          {showDate && <div className="ig-date-divider">{label}</div>}
          {post(item, !selected && tab === "主页")}
        </div>
      );
    });
  };
  const postMedia = (item: Item, homeFeed: boolean) => {
    const firstPhoto = item.kind === "image" ? safeMedia(item.media) : "";
    const secondPhoto = firstPhoto ? safeMedia(item.meta.media2) : "";
    const loading = homeFeed ? "eager" : "lazy";
    if (!secondPhoto) return <Media item={item} className={homeFeed && firstPhoto ? "ig-feed-photo" : ""} imageLoading={loading} />;
    return (
      <div className="ig-photo-slides" role="region" aria-label="左右滑动查看两张配图" tabIndex={0}>
        <img loading={loading} src={firstPhoto} alt={item.title + "（第 1 张）"} />
        <img loading={loading} src={secondPhoto} alt={item.title + "（第 2 张）"} />
      </div>
    );
  };
  const post = (i: Item, homeFeed: boolean) => (
    <article className="igp" key={i.id} data-ending-post-id={i.meta.endingAccount === "true" ? i.id : undefined} data-dinner-post={i.id === "d11-dinner-post" ? "true" : undefined}>
      <header className="igph">
        <button className="ig-profile-avatar" aria-label={"打开" + i.sender + "的主页"} onClick={() => openProfile(i)}><Avatar name={i.sender} src={i.avatar} /></button>
        <div className="igpn">
          <button onClick={() => openProfile(i)}>
            <b>{i.sender}</b>
          </button>
          <small>{i.meta.location || i.time}</small>
        </div>
        <button aria-label="帖子详情" onClick={() => openPost(i)}>
          <MoreHorizontal />
        </button>
      </header>
      <div
        className="carw"
        data-story-ig-media={i.id}
        onDoubleClick={() => {
          if (!liked.includes(i.id)) setLiked([...liked, i.id]);
          setPop(i.id);
        }}
      >
        {postMedia(i, homeFeed)}
        {pop === i.id && (
          <Heart
            className="mymy-heart-pop"
            fill="white"
            onAnimationEnd={() => setPop("")}
          />
        )}
      </div>
      <div className="iga">
        <button
          aria-label={"点赞" + i.title}
          aria-pressed={liked.includes(i.id)}
          onClick={() => toggle(i.id, liked, setLiked)}
        >
          <Heart
            fill={liked.includes(i.id) ? "#ff3040" : "none"}
            color={liked.includes(i.id) ? "#ff3040" : "currentColor"}
          />
        </button>
        <button
          aria-label={"评论" + i.title}
          onClick={() => {
            read(p, i);
            setSheet(i);
          }}
        >
          <MessageCircle />
        </button>
        <button aria-label="分享帖子" onClick={() => setTab("私信")}>
          <Send />
        </button>
        <button
          className="mymy-save"
          aria-label={"收藏" + i.title}
          aria-pressed={saved.includes(i.id)}
          onClick={() => toggle(i.id, saved, setSaved)}
        >
          <Bookmark fill={saved.includes(i.id) ? "currentColor" : "none"} />
        </button>
      </div>
      {i.meta.owner === "true" ? <button className="lk2" onClick={() => setLikesSheet(i)}>{i.likes + (liked.includes(i.id) ? 1 : 0)} 次赞</button> : <p className="lk2">{i.likes + (liked.includes(i.id) ? 1 : 0)} 次赞</p>}
      {i.meta.endingAccount === "true" ? (
        <div className="igc" style={{whiteSpace:"pre-wrap",overflow:"visible",display:"block",maxHeight:"none",height:"auto",textAlign:"left",lineHeight:1.55}}>
          <b>{i.sender}</b> {i.body}
          <span data-ending-caption-end={i.id} style={{display:"block",height:8}} />
        </div>
      ) : (
        <button className="igc" onClick={() => openPost(i)}>
          <b>{i.sender}</b> {i.body}
        </button>
      )}
      <button className="cmall" onClick={() => setSheet(i)}>
        查看评论{" "}
        {i.comments.length +
          replies.filter((r) => r.startsWith(i.id + "\t")).length}
      </button>
      <p className="igt">{i.time}</p>
    </article>
  );
  return (
    <div className="mymy-ui mymy-instagram" data-mymy="instagram">
      <div className="ig">
        <header className="igh">
          <button
            aria-label={selected ? "返回Instagram动态" : "关闭当前App"}
            onClick={() => (selected ? setSelected(null) : p.onBack())}
          >
            <ArrowLeft />
          </button>
          <span className="igl2">
            {selected ? "帖子" : tab === "主页" || tab === "个人主页" ? "Instagram" : tab}
          </span>
          <button aria-label="打开私信" onClick={() => setTab("私信")}>
            <Send />
          </button>
        </header>
        <div className="igb" ref={igScroll}>
          {selected && renderDatedPosts(selectedPosts)}
          {!selected && tab === "主页" && (
            <>
              <div className="sts">
                {stories.map((s, n) => (
                  <button
                    className="st"
                    key={s.id}
                    onClick={() => openStory(n)}
                  >
                    <span
                      className={"sr on " + (seen.includes(s.id) ? "seen" : "")}
                    >
                      <Avatar name={s.sender} src={s.avatar} />
                    </span>
                    <small>{s.sender}</small>
                  </button>
                ))}
              </div>
              {renderDatedPosts(homePosts)}
              {!homePosts.length && <Blank />}
            </>
          )}
          {!selected && tab === "个人主页" && (
            <>
              <div className="pf" data-ending-owner-profile={endingAvailable && !selectedProfile ? "true" : undefined} data-cleared-profile={selectedProfile === "shinyu1107" && p.ui?.d14ProfileCleared === true && profilePosts.length === 0 ? "true" : undefined}>
                <Avatar name={selectedProfile || p.owner || "机主"} src={profilePosts.find((item) => item.avatar)?.avatar || (selectedProfile === "shinyu1107" ? p.items.find(item => item.meta.profileKey === "shinyu1107" && item.avatar)?.avatar : undefined)} />
                <div className="ps">
                  <div>
                    <b>{profilePosts.length}</b>
                    <small>帖子</small>
                  </div>
                  {endingAvailable && !selectedProfile ? (
                    <button type="button" className="ig-following-count" aria-label="查看粉丝列表" onClick={() => setFollowersOpen(true)}>
                      <b>{ownerProfile?.followersCount ?? "—"}</b><small>粉丝</small>
                    </button>
                  ) : <div><b>{ownerProfile?.followersCount ?? "—"}</b><small>粉丝</small></div>}
                  {followingAccounts.length ? (
                    <button type="button" className="ig-following-count" aria-label={`查看关注列表，共 ${followingAccounts.length} 个账号`}
                      onClick={() => setFollowingOpen(true)}>
                      <b>{followingAccounts.length}</b>
                      <small>关注</small>
                    </button>
                  ) : (
                    <div>
                      <b>—</b>
                      <small>关注</small>
                    </div>
                  )}
                </div>
              </div>
              <p className="pn">{selectedProfile || p.owner}</p>
              <div className="ptab">
                <div className="on">
                  <Grid />
                </div>
              </div>
              <div className="ig-profile-grid">
                {profilePosts.map((item) => (
                  <button className="ig-profile-tile" key={item.id} data-story-ig-media={item.id} aria-label={"打开帖子：" + item.title} onClick={() => openPost(item)}>
                    <Media item={item} />
                  </button>
                ))}
              </div>
            </>
          )}
          {!selected && tab === "私信" && (
            <>
              {dms.map((i) => (
                <button className="kzkr" key={i.id} onClick={() => openPost(i)}>
                  <Avatar name={i.sender} src={i.avatar} />
                  <span className="kzkn">
                    <b>{i.title}</b>
                    <small>{i.body}</small>
                  </span>
                </button>
              ))}
              {!dms.length && <Blank />}
            </>
          )}
          {!selected && tab === "搜索" && (
            <>
              <input
                className="mymy-search"
                aria-label="搜索Instagram"
                placeholder="搜索"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              {renderDatedPosts(shuffleDailyVideos(searchablePosts
                .filter((i) => (i.title + i.body + i.sender).includes(draft))
                .sort((a, b) => b.time.localeCompare(a.time)), currentDay))}
            </>
          )}
        </div>
        <nav className="mymy-ig-nav">
          {[Home, Search, Send, User].map((Icon, n) => (
            <button
              key={n}
              aria-label={["主页", "搜索", "私信", "个人主页"][n]}
              aria-pressed={
                !selected && tab === ["主页", "搜索", "私信", "个人主页"][n]
              }
              onClick={() => {
                setSelected(null);
                if (n === 3) setSelectedProfile("");
                setTab(["主页", "搜索", "私信", "个人主页"][n]);
              }}
            >
              <Icon />
            </button>
          ))}
        </nav>
      </div>
      {followersOpen && endingAvailable && (
        <div className="kzcs">
          <button className="kzbk" aria-label="关闭粉丝列表背景" onClick={()=>setFollowersOpen(false)}/>
          <section className="kzsh" role="dialog" aria-modal="true" aria-label="粉丝列表">
            <div className="mymy-sheet-handle"/>
            <header><b>粉丝</b><button aria-label="关闭粉丝列表" onClick={()=>setFollowersOpen(false)}><X/></button></header>
            <ul className="mymy-comments ig-following-list"><li><button className="ig-following-row" type="button" onClick={()=>{setSelected(null);setSelectedProfile("egegia5");setFollowersOpen(false);setTab("个人主页");}}><Avatar name="egegia5"/><b>egegia5</b></button></li></ul>
          </section>
        </div>
      )}
      {followingOpen && (
        <div className="kzcs" onKeyDown={(event) => {
          if (event.key === "Escape") setFollowingOpen(false);
        }}>
          <button className="kzbk" tabIndex={-1} aria-label="关闭关注列表背景" onClick={() => setFollowingOpen(false)} />
          <section className="kzsh" role="dialog" aria-modal="true" aria-label="关注列表">
            <div className="mymy-sheet-handle" />
            <header>
              <b>关注</b>
              <button type="button" autoFocus aria-label="关闭关注列表" onClick={() => setFollowingOpen(false)}><X /></button>
            </header>
            <ul className="mymy-comments ig-following-list">
              {followingAccounts.map((account) => (
                <li key={account}>
                  {account === followingProfile ? (
                    <button className="ig-following-row" type="button" onClick={() => {
                      setSelectedProfile(account);
                      setFollowingOpen(false);
                    }}>
                      <Avatar name={account} src={followingAvatar} />
                      <b>{account}</b>
                    </button>
                  ) : (
                    <span className="ig-following-row">
                      <Avatar name={account} />
                      <b>{account}</b>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      {likesSheet && (
        <div className="kzcs">
          <button className="kzbk" aria-label="关闭点赞列表" onClick={() => setLikesSheet(null)} />
          <section className="kzsh" role="dialog" aria-label="Instagram点赞列表">
            <div className="mymy-sheet-handle" />
            <header><b>赞</b><button aria-label="关闭点赞列表" onClick={() => setLikesSheet(null)}><X /></button></header>
            <div className="mymy-comments">
              {(likesSheet.meta.likedBy || likesSheet.comments.map((comment) => comment.split(":")[0]).join("|"))
                .split("|").map((name) => name.trim()).filter(Boolean).map((name) => (
                  <p key={name}><Avatar name={name} /><b>{name}</b></p>
                ))}
              {!likesSheet.meta.likedBy && !likesSheet.comments.length && <p>暂时没有点赞记录</p>}
            </div>
          </section>
        </div>
      )}
      {sheet && (
        <div className="kzcs">
          <button
            className="kzbk"
            aria-label="关闭评论"
            onClick={() => setSheet(null)}
          />
          <section className="kzsh" role="dialog" aria-label="Instagram评论">
            <div className="mymy-sheet-handle" />
            <header>
              <b>评论</b>
              <button aria-label="关闭评论面板" onClick={() => setSheet(null)}>
                <X />
              </button>
            </header>
            <div className="mymy-comments">
              {[
                ...sheet.comments,
                ...replies
                  .filter((r) => r.startsWith(sheet.id + "\t"))
                  .map((r) => r.split("\t").slice(1).join("\t")),
              ].map((c, n) => (
                <p key={n}>
                  <Avatar name={c.split(":")[0]} />
                  {c}
                </p>
              ))}
            </div>
            <form
              className="cmb2"
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim()) {
                  setReplies([...replies, sheet.id + "\t" + draft.trim()]);
                  setDraft("");
                }
              }}
            >
              <input
                aria-label="添加评论"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="添加评论"
                maxLength={500}
              />
              <button>发布</button>
            </form>
          </section>
        </div>
      )}
      {active && (
        <div
          className="mymy-story"
          onPointerDown={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const next =
              e.clientX - box.left < box.width * 0.3 ? story - 1 : story + 1;
            setStory(next > stories.length ? 0 : Math.max(0, next));
          }}
        >
          <div className="mymy-story-bars">
            {stories.map((s, n) => (
              <i key={s.id} className={n < story ? "seen" : ""} />
            ))}
          </div>
          <header>
            <Avatar name={active.sender} src={active.avatar} />
            <b>{active.sender}</b>
            <button
              aria-label="关闭快拍"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setStory(0)}
            >
              <X />
            </button>
          </header>
          <Media item={active} />
          <p>{active.body}</p>
        </div>
      )}
    </div>
  );
}
export function MymyX(p: SkinProps) {
  const [dark, setDark] = useSkinState<boolean>(p, "x-dark", true);
  const [tab, setTab] = useSkinState<string>(p, "mymyTab", "推荐"),
    [likes, setLikes] = useSkinState<string[]>(p, "mymyXLikes", []),
    [reposts, setReposts] = useSkinState<string[]>(p, "mymyXReposts", []),
    [marks, setMarks] = useSkinState<string[]>(p, "mymyXMarks", []),
    [query, setQuery] = useState("");
  const gameDate = p.virtualTime?.slice(0, 10) || "2026-01-31";
  const gameStart = Date.UTC(2026, 0, 31);
  const gameStamp = Date.parse(gameDate + "T00:00:00Z");
  const currentDay = Number.isFinite(gameStamp) ? Math.max(1, Math.floor((gameStamp - gameStart) / 86400000) + 1) : 1;
  const visibleItems = [...p.items]
    .filter((i) => p.creator || !i.meta.unlockDay || Number(i.meta.unlockDay) === currentDay)
    .sort((a, b) => Number(b.meta.unlockDay || 1) - Number(a.meta.unlockDay || 1));
  const xFeed = useRef<HTMLDivElement>(null);
  const xOnView = useRef(p.onUi);
  xOnView.current = p.onUi;
  const dayFiveXViewed = p.ui?.[storyViewKey("d5-x")] === true;
  const xViewKey = [tab,query,visibleItems.map(i=>i.id).join(",")].join("|");
  useEffect(() => {
    if (p.creator || currentDay !== 5 || dayFiveXViewed || !xFeed.current) return;
    const root = xFeed.current;
    let marked = false;
    return observeStoryViews(root.querySelectorAll(".kzxt .kzxx"), () => {
      if (marked) return;
      marked = true;
      xOnView.current?.(storyViewKey("d5-x"), true);
    }, root, 0.4, 2000);
  }, [p.creator,currentDay,dayFiveXViewed,xViewKey]);
  const isLiked = (id: string) =>
    typeof p.ui?.["liked-" + id] === "boolean"
      ? Boolean(p.ui["liked-" + id])
      : likes.includes(id);
  const isSaved = (id: string) =>
    typeof p.ui?.["saved-" + id] === "boolean"
      ? Boolean(p.ui["saved-" + id])
      : marks.includes(id);
  const toggle = (id: string, v: string[], set: (x: string[]) => void) =>
    set(v.includes(id) ? v.filter((x) => x !== id) : [...v, id]);
  return (
    <div
      className={"mymy-ui mymy-x " + (dark ? "x-reference-dark" : "")}
      data-mymy="twitter"
    >
      <div className="kzxw">
        <header className="kzxh">
          <button aria-label="关闭当前App" onClick={p.onBack}>
            <ArrowLeft />
          </button>
          <div className="kzxlg">𝕏</div>
          <button aria-label="切换X外观" onClick={() => setDark(!dark)}>
            <User />
          </button>
        </header>
        <div className="kzxtb">
          {["为你推荐", "正在关注", "添加 +", "时间"].map((t) => (
            <button
              className={t === tab ? "on" : ""}
              key={t}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "搜索" && (
          <input
            className="mymy-search"
            aria-label="搜索X"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索"
          />
        )}
        <div className="kzxfd" ref={xFeed}>
          {visibleItems
            .filter((i) => (i.title + i.body).includes(query))
            .map((i) => (
              <article className="kzxt" key={i.id}>
                <Avatar name={i.sender} src={i.avatar} />
                <div className="kzxb">
                  <div className="kzxn">
                    <b>{i.sender}</b>
                    <small>
                      @{i.meta.handle || "user"} · {i.time.slice(-5)}
                    </small>
                    <em>
                      <MoreHorizontal size={18} />
                    </em>
                  </div>
                  <button
                    className="kzxx"
                    onClick={() => {
                      read(p, i);
                      p.onItem(i);
                    }}
                  >
                    {i.body}
                  </button>
                  {i.media && (
                    <button
                      className="kzxv"
                      aria-label="打开媒体"
                      onClick={() => p.onItem(i)}
                    >
                      <Media item={i} />
                    </button>
                  )}
                  <div className="kzxac">
                    <button
                      aria-label={"评论" + i.title}
                      onClick={() => p.onItem(i)}
                    >
                      <MessageCircle />
                      {i.comments.length}
                    </button>
                    <button
                      aria-label={"转发" + i.title}
                      aria-pressed={reposts.includes(i.id)}
                      onClick={() => toggle(i.id, reposts, setReposts)}
                    >
                      <Repeat2 />
                      {reposts.includes(i.id) ? 1 : 0}
                    </button>
                    <button
                      aria-label={"点赞" + i.title}
                      aria-pressed={isLiked(i.id)}
                      onClick={() => {
                        toggle(i.id, likes, setLikes);
                        p.onUi?.("liked-" + i.id, !isLiked(i.id));
                      }}
                    >
                      <Heart fill={isLiked(i.id) ? "#f91880" : "none"} />
                      {i.likes + (isLiked(i.id) ? 1 : 0)}
                    </button>
                    <span>
                      <BarChart2 />
                      {i.meta.views || "—"}
                    </span>
                    <button
                      aria-label={"收藏" + i.title}
                      aria-pressed={isSaved(i.id)}
                      onClick={() => {
                        toggle(i.id, marks, setMarks);
                        p.onUi?.("saved-" + i.id, !isSaved(i.id));
                      }}
                    >
                      <Bookmark />
                    </button>
                    <button aria-label="分享" onClick={() => p.onItem(i)}>
                      <Share />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          {!p.items.length && <Blank />}
        </div>
        <nav className="kzxnav">
          {[Home, Search, Bell, MessageCircle].map((Icon, n) => (
            <button
              key={n}
              aria-label={["时间线", "搜索", "通知", "私信"][n]}
              onClick={() => n < 2 && setTab(n ? "搜索" : "推荐")}
              disabled={n > 1}
            >
              <Icon />
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
