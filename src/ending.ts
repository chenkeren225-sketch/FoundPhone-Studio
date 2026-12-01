import { makeItem, type Item, type Runtime } from "./schema";

export type EndingRoute = "true" | "pseudo";
export function endingAvailable(state: Runtime): boolean {
  return state.date === "2026-02-13" && state.variables.d14MainFinished === true;
}
export function recordOwnerProfile(state: Runtime, app: string): Runtime {
  if (!endingAvailable(state) || app !== "instagram" || state.variables.endingOwnProfileViewed === true) return state;
  return {...state,variables:{...state.variables,endingOwnProfileViewed:true}};
}
export const endingPostIds = Array.from({length:16},(_,i)=>"egegia5-"+String(i+1).padStart(2,"0"));
export function allEndingPostsRead(state: Runtime): boolean {
  return endingPostIds.every(id=>state.variables["endingRead:"+id] === true);
}
export function recordEndingPost(state: Runtime, app: string, id: string): Runtime {
  if (!endingAvailable(state) || app !== "instagram" || state.variables.endingOwnProfileViewed !== true || !endingPostIds.includes(id) || state.variables["endingRead:"+id] === true) return state;
  return {...state,variables:{...state.variables,["endingRead:"+id]:true}};
}
export function recordHiddenAccountOpened(state: Runtime, app: string): Runtime {
  if (!endingAvailable(state) || app !== "instagram" || state.variables.endingHiddenAccountOpened === true) return state;
  return {...state,variables:{...state.variables,endingHiddenAccountOpened:true}};
}
export function recordIgExit(state: Runtime, app: string): Runtime {
  if (!endingAvailable(state) || app !== "instagram" || (state.variables.endingHiddenAccountOpened !== true && !endingPostIds.some(id=>state.variables["endingRead:"+id] === true)) || state.variables.endingNotesReady === true) return state;
  return {...state,variables:{...state.variables,endingNotesReady:true}};
}
export function revealConfession(state: Runtime, app: string): Runtime {
  if (!endingAvailable(state) || app !== "notes" || state.variables.endingNotesReady !== true || state.variables.endingConfessionRevealed === true) return state;
  return {...state,variables:{...state.variables,endingConfessionRevealed:true}};
}

const sharedFeb9 = "今天把你出车祸的事情告诉了爸妈，也告诉了他们你已经不记得我了。我向他们保证，等你出院以后，我就不会再回来了。也拜托他们不要在你面前提起以前的任何事情，如果你问起我，就说哥哥出国工作了。其实也没必要解释太多吧，毕竟现在的你也只认识了我十天。";
const sharedFeb12 = "把一切都安排好了，还是迎来了这一天，万幸，你没有恢复记忆，这对你对我来说都是好事，回到那个让你幸福的世界里去吧。你说等出院了要给我做顿饭，对不起（玩家名），又没能完成和你的约定，如果能因为这个一直记得我就好了…";
const diaries: Record<EndingRoute, [string,string][]> = {
  true: [
    ["2026-01-30","医院给我打电话说（玩家名）出车祸了，如果世界上真的有神，我求求你救救我的妹妹，如果我们是有罪的，那让我一个人承担就好了，为什么要这样对她呢"],
    ["2026-01-31","还好，你醒了，医生说你丧失了一些记忆，但是这样或许也是好事，没关系，无论是痛苦的还是幸福的，关于我的，都忘记吧。本来以为离开以后，就能把这些事情想清楚。见到你的时候又动摇了，我怎么会不喜欢你呢，只是我的世界里没有让你痛苦的选项，还能像现在这样陪你一段时间，对我来说足够了。以后就当哥哥吧，和以前一样。你不用想起来，那些都没关系。"],
    ["2026-02-01","你看我的眼神好陌生，好不习惯。从有记忆起你就没用那种眼神看过我，对我一直有小脾气的可爱的爱我的你，在脑子里全部都很清晰。如果我不喜欢你的话那才是神经病吧。"],
    ["2026-02-02","还是和以前一样爱吃芒果蛋糕，和以前一样爱大呼小叫申惟申惟然后指挥我，这样才是我的（玩家名）。我很自私吧，一边在你身边感受着这样的幸福，又一边祈祷你不要想起关于我的一切。没关系，以后也会幸福的吧。你一直都很会照顾自己的。虽然还是自私地希望，你能再依赖我一点就好了。"],
    ["2026-02-04","又梦到圣诞节那天，你穿的红色圣诞装突然变成妈妈脖子上的血，我看着她冲着我大喊问我是不是要害死你，害死这个家。我想开口解释说不是的，我只是喜欢你，我们没有做错什么，张开嘴了，却发不出声音。再后来，红色又回到了你身上，可是变成了车祸后满身是血的你。不会了，哥哥再也不会让你受伤了"],
    ["2026-02-07","时间能不能一直停在这里，我总这样想着，只要这样平平淡淡的，看着你开心，看着你幸福就好了。谢谢你，你的存在让我觉得这样普通的日子也珍贵无比，谢谢你，让我能活在这样幸福的梦境"],
    ["2026-02-09",sharedFeb9],
    ["2026-02-10","还是和以前一模一样，吃醋的时候对我的态度和语气，一点都没变。收到你的信息的时候依然觉得很幸福。可是不要喜欢我，（玩家名），明明好不容易忘掉了那些让你痛苦的事情，怎么又要和以前一样了呢。我是要抛弃你的人，不要再对我有那么多期待了。明明知道自己给不了你什么，却还是舍不得你不再需要我。真自私啊"],
    ["2026-02-12",sharedFeb12],
    ["2026-02-13","对不起，擅自做了认为对你好的决定。你应该拥有幸福的家庭，有可以光明正大牵起手的恋人，而不是和之前那样待在我身边，连和你结婚那样的承诺都没法做到的人身边。不要想起过去，不要回到那段时间，只需要记得美好的将来。对不起，没能一直在你身边，对不起，没能守护你。再见。对不起。我爱你。"],
  ],
  pseudo: [
    ["2025-12-30","今天我离开了家，对不起，（玩家名），我不敢回头，不敢看你。作为哥哥，没能保护好你，对不起。作为恋人，没能遵守让你幸福的承诺，对不起。两个身份我都没能做好，对不起。我的（玩家名），擅自做了认为对你好的决定，对不起。"],
    ["2026-01-30","医生说你还在昏迷。听说你是因为出来找我才出了车祸。是我又给你带来伤害了吗？我真的很害怕。明明已经决定再也不回来了，却还是忍不住想知道你怎么样了，想亲眼确认你没事。可是等你醒来以后，我又该怎么面对你呢？我已经没有资格再像从前一样站在你身边了。"],
    ["2026-01-31","你醒了，医生说你失去了一些记忆，连我也不认识了，也好，全部忘记吧，那些痛苦的过去，关于我的过去，都忘记吧。上天又给了我一次弥补的机会，只要作为哥哥再陪伴你最后一段时间就好了，只记得我是哥哥就好了。"],
    ["2026-02-02","还记得之前你说心情不好的时候吃点甜的就好了，看着你开心，我也开心。和你一起吃芒果蛋糕的时间从前总是觉得很寻常，今天却好像倒计时一样，如果眼睛是录像机就好了，想把这样的时刻永永远远的印在脑海里"],
    ["2026-02-05","你问我是不是之前一直都对你这么好，我告诉你一直是这样，现在有点心虚了，我对你的好不足你对我的万分之一，你是我的妹妹，我的公主，我的全世界，把我拥有的一切都给你的话，能让你再幸福一些吗？"],
    ["2026-02-07","又梦到那个晚上了，于我而言噩梦般的晚上，妈妈，或许现在不能叫妈妈了，把我叫到了房间里。你是你爸的私生子，你亲妈差点毁了我们的家，你现在又要跟你妈一样毁了你妹妹吗？你真的爱她吗？你要毁了她现在拥有的一切吗？除了这几句话，其他的一切都记不清了。她说的是对的，我不能这么自私，你应该拥有幸福的家庭，应该有可以光明正大牵起你的手的恋人，不要知道这一切，不要知道真相，不要再让你痛苦，起码未来不能再让你痛苦，这是我能为你做的最后的事"],
    ["2026-02-09",sharedFeb9],
    ["2026-02-10","还是和以前一模一样，吃醋的时候对我的态度和语气，一点都没变。收到你的信息的时候依然觉得很幸福。虽然一直说着不要你再痛苦了，我还是很贪心的想要你只喜欢我，只看我就好了，（玩家名），我的（玩家名），我爱你，全世界最爱你，只爱你，想让你知道。"],
    ["2026-02-12",sharedFeb12],
    ["2026-02-13","对不起，又要离开你了，对不起，要在你心里承担抛下你的罪名也没关系，认为我是一个自私的人也没关系，讨厌我吧，恨我吧，不要喜欢我就好了。我爱你，对不起，离开我吧。"],
  ],
};
export function endingDiaryItems(route: EndingRoute, name: string) {
  return diaries[route].map(([date,body]) => {
    const [year,month,day] = date.split("-");
    return makeItem({id:"ending-"+route+"-"+date,title:year+"年"+Number(month)+"月"+Number(day)+"日",body:body.replaceAll("（玩家名）",name),time:date+" 22:00",sender:"申惟",folder:"最近删除",kind:"note"});
  });
}

export function endingRouteOf(state: Runtime): EndingRoute {
  return state.variables.endingRoute === "pseudo" ? "pseudo" : "true";
}
export function endingDiaryIds(state: Runtime): string[] {
  const route = endingRouteOf(state);
  return diaries[route].map(([date]) => "ending-" + route + "-" + date);
}
export function allEndingDiariesRead(state: Runtime): boolean {
  return endingDiaryIds(state).every(id => state.variables["endingDiaryRead:" + id] === true);
}
export function recordEndingDiary(state: Runtime, app: string, id: string): Runtime {
  if (!endingAvailable(state) || app !== "notes" || state.variables.endingConfessionRevealed !== true || !endingDiaryIds(state).includes(id) || state.variables["endingDiaryRead:" + id] === true) return state;
  return {...state,variables:{...state.variables,["endingDiaryRead:"+id]:true}};
}
export function recordEndingNotesExit(state: Runtime, app: string): Runtime {
  if (!endingAvailable(state) || app !== "notes" || state.variables.endingConfessionRevealed !== true || !allEndingDiariesRead(state) || state.variables.endingGameFinished === true) return state;
  return {...state,variables:{...state.variables,endingGameFinished:true}};
}
// Reaching the final day implies the preceding authored notes have been completed.
// This also repairs old final-day saves and developer checkpoints without changing earlier-day gates.
export function preserveFinalDayNote(state: Runtime, item: Item): boolean {
  return state.date === "2026-02-13" &&
    (/^d(?:[2-9]|1[0-3])-diary$/.test(item.id) || ["d1-shared-note","d7-recovery-note","d14-shared-note"].includes(item.id));
}
