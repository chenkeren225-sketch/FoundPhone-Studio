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

const diaries: Record<EndingRoute, [string,string][]> = {
  true: [
    ["2025-12-25","妈妈今天单独找我谈了很久。其实她骂我的那些话，我都没有觉得委屈，毕竟我比你年长，也比你更早知道这件事情可能会带来什么样的后果。\n明明有很多次机会可以阻止这一切发生的。妈妈问我，有没有想过你以后该怎么办，我突然就不知道该说什么了。\n以前总觉得只要我对你足够好，其他的事情就没有那么重要。\n可是今天看着你流泪的样子，我才发现有些事情是我没有办法替你承担的。你明明那么爱妈妈，怎么会希望事情变成现在这样呢。\n我是不是太理所当然地享受着你对我的依赖了？因为知道你不会主动离开我，所以从来没有认真考虑过其他的可能性。\n如果没有我，你原本是不需要面对这些事情的。"],
    ["2025-12-27","今天突然想起来在巴黎的时候，我还说以后要带你去那里拍婚纱照。现在想想，那时候的我还真是什么话都敢说。\n从巴黎回来以后，有很长一段时间都在想以后该怎么办。甚至认真考虑过要不要带你去一个没有人认识我们的地方生活。可是你还有你自己的生活，你的朋友，在过节的时候也总想着给爸爸妈妈准备礼物。这样完整的你，我凭什么要求你放弃这些呢？\n如果真的离开了这里，以后想妈妈的时候怎么办，受了委屈又该去哪里呢？难道我要告诉你，因为选择了我，所以这些都是你应该承受的吗？\n以前总觉得我能够照顾好你，现在却连这样的自信都没有了。"],
    ["2026-01-02","今天把我的东西都搬到了新家，离公司很近，以后早上可以多睡一会儿了。\n去超市买东西的时候还是习惯性地买了两人份的水果，回来才发现自己根本吃不完。\n得慢慢改掉这些习惯了。不知道你最近有没有好好吃饭，应该有吧，妈妈做的饭比我做的好吃多了。"],
    ["2026-01-08","又梦到圣诞节那天，你穿的红色圣诞装突然变成妈妈脖子上的血，我看着她冲着我大喊问我是不是要害死你，害死这个家。我想开口解释说不是的，我只是喜欢你，我们没有做错什么，张开嘴了，却发不出声音。\n再后来，妈妈不见了，只剩下你一个人在哭。我想过去抱抱你，可是你一直在跟我说对不起。\n不要说对不起，（玩家名）。明明以前是那么理直气壮地指挥我做这做那的人，怎么现在连喜欢我这件事都要道歉了呢。\n有时候甚至会想，如果当初拒绝你的时候再坚决一点就好了。哪怕你真的生我的气，一辈子都不理我，也比现在这样好吧。"],
    ["2026-01-21","最近已经很少打开我们的聊天框了，工作也渐渐忙了起来，好像只要不让自己闲下来，日子也没有那么难熬。\n其实还是会担心你过得不好，但是不能再去确认了。\n哪怕只是问一句最近怎么样，可能都会让你觉得我还有回去的打算。既然已经做了这样的决定，就不要再给你一些没有意义的期待了。\n有时候也会想，等再过几年，你有了新的生活，再回想起这段时间，会不会觉得当时的自己很傻。\n希望到那个时候，你已经不会因为我的事情难过了。至于你会怎么看待我，其实已经没有那么重要了。"],
    ["2026-01-30","医院给我打电话说（玩家名）出车祸了，如果世界上真的有神，我求求你救救我的妹妹，如果我们是有罪的，那让我一个人承担就好了，为什么要这样对她呢"],
    ["2026-01-31","还好，你醒了，医生说你丧失了一些记忆，上天又给了我一个机会，让我还能再陪你一段时间。其实看到你用那么陌生的眼神看着我的时候，有点不习惯。从有记忆起，你就没有用那样的眼神看过我。不过比起前段时间总是哭的你，我好像更愿意看到现在的你。我真的很自私吧，对你来说这样不好的事，我居然会觉得幸运。对不起，（玩家名），等到把你安全送回家，我就会离开，原谅我这一次吧。"],
    ["2026-02-09","今天把你出车祸的事情告诉了爸妈，也告诉了他们你已经不记得我了。我向他们保证，等你出院以后，我就不会再回来了。也拜托他们不要在你面前提起以前的任何事情，如果你问起我，就说哥哥出国工作了。\n最近总是想着，时间能不能一直停在这里。以前觉得再寻常不过的事情，现在居然也觉得很珍贵。有时候看着你开心的样子，会想如果我们从来没有发生过那些事情，是不是就可以一直这样生活下去了。\n其实刚开始知道你失忆的时候，也有过一点侥幸心理。如果以后只是作为哥哥留在你身边，好像也不是不可以。至于我的那些感情，不告诉你就好了。\n可是最近又觉得害怕了。你还是和以前一样，连看我的眼神也越来越像以前了。明明是那么难得的重新开始的机会，不能再变成和以前一样的结果了吧。\n没关系，以后也会幸福的吧。你一直都比我想象中要坚强，也很会照顾自己。\n虽然还是自私地希望，你能再依赖我一点就好了。"],
    ["2026-02-13","把一切都安排好了，还是迎来了这一天。\n万幸，你没有恢复记忆。\n其实这几天偶尔会想，如果你知道了所有的事情，知道我又一次擅自做了这样的决定，会不会觉得很委屈。明明以前答应过你，无论发生什么事情都会站在你这边，最后却连这样简单的事情都没有做到。\n也想过很多次，如果在巴黎的时候没有跟你说那些话就好了。如果没有让你对我们的以后抱有那么多期待，现在的你会不会就没有那么难过了呢。\n（玩家名），你应该拥有幸福的家庭，有可以光明正大牵起手的恋人，而不是和之前那样待在我身边，连和你结婚那样的承诺都没法做到的人身边。\n不要想起过去，不要回到那段时间，只需要记得美好的将来。\n谢谢你，你的存在让我觉得这样普通的日子也珍贵无比。谢谢你，让我能活在这样幸福的梦境里。\n对不起，没能一直在你身边。\n对不起，没能守护你。\n再见。对不起。我爱你。"],
  ],
  pseudo: [
    ["2025-12-25","妈妈，或许现在已经不能叫妈妈了，今天把我单独叫到了房间里。\n你是你爸的私生子，你亲妈差点毁了我们的家，你现在又要跟你妈一样毁了你妹妹吗？你真的爱她吗？你要毁了她现在拥有的一切吗？\n除了这几句话，其他的一切都记不清了。\n其实我到现在也没有想明白，为什么偏偏是在今天知道这些事情。如果没有发生这件事，她是不是就打算瞒我一辈子呢？那我是不是应该感谢她，至少这么多年来，她真的有把我当成自己的孩子。\n不知道该怎么面对爸爸，也不知道该怎么面对你。原本想去你的房间看看你，走到门口又回来了。\n（玩家名），如果有一天你知道了这些事情，你会怎么看我呢？"],
    ["2025-12-27","今天翻到了之前在巴黎拍的照片。那时候跟你说以后要来这里拍婚纱照，其实不完全是在开玩笑。回来以后还真的去了解了一下，甚至想好了下次要带你住在哪里，戒指的话，要买钻大一些的。\n以前总觉得，只要再努力一点，总有办法让你过上想要的生活。\n可是现在连我自己都不知道该怎么面对这个家，又怎么能要求你接受这一切呢。\n你那么爱爸爸妈妈，如果知道爸爸曾经做过的事情，知道我到底是谁，你一定也会很难过吧。更何况以你的性格，哪怕知道了这些事情，大概还是会站在我这边。\n可是（玩家名），我不想让你站在我这边。这不是你需要选择的。"],
    ["2025-12-30","今天我离开了家。\n临走之前其实还有很多话想跟你说，想告诉你以后要好好吃饭，不要总是熬夜，有不开心的事情也不要一个人憋着。可是现在说这些又有什么意义呢，明明是我让你这么不开心的。\n我不敢回头，不敢看你。\n作为哥哥，没能保护好你。作为恋人，没能遵守让你幸福的承诺。两个身份我都没能做好。\n原本还想过今年要怎么陪你跨年，礼物也早就买好了，放在房间的柜子里。不知道你会不会发现。\n对不起，我的（玩家名），擅自做了认为对你好的决定。"],
    ["2026-01-02","今天把我的东西都搬到了新家，房子不大，不过一个人住也足够了。\n整理行李的时候发现你之前让我帮你收着的环球影城的纪念品也被我一起带过来了。那时候你还说以后每年都要去一次，也不知道一个地方到底有什么好玩的，值得你惦记这么久。\n下次有机会还是托人带回去吧，毕竟是你很喜欢的东西。\n不过暂时放在我这里也没关系吧。"],
    ["2026-01-21","这段时间想了很多关于以前的事情。\n其实妈妈说的那些话，有些我到现在还是没有办法接受。我没有办法选择自己的出生，也不知道为什么上一辈的事情最后会变成现在这样。\n偶尔也会觉得很委屈，为什么一定要是我离开呢？明明我也在那里生活了那么多年，明明在知道这些事情之前，我也一直觉得那是我的家。\n可是每次有这样的想法，又会想起圣诞节那天你的样子。\n你什么都不知道，却已经因为我和妈妈的事情那么痛苦了。如果我再回去，难道要让你陪着我一起弄清楚这些事情，再陪着我承担那些本来就和你没有关系的后果吗？\n算了吧。没有我的话，妈妈还是你的妈妈，爸爸还是你的爸爸，你也依然有家可以回。\n已经失去的东西，就不要再从你那里找回来了。"],
    ["2026-01-30","医生说你还在昏迷。听说你是因为出来找我才出了车祸。\n明明已经决定再也不回来了，接到电话的时候却什么都顾不上了。一路上都在想，只要你没事就好了，其他的事情以后再说。\n是我又给你带来伤害了吗？\n这一个月以来一直在说服自己，离开是对你最好的选择。可是现在看着你躺在那里，突然不知道自己到底做对了什么。\n我真的很害怕。\n可是等你醒来以后，我又该怎么面对你呢？我已经没有资格再像从前一样站在你身边了。"],
    ["2026-01-31","你醒了，医生说你失去了一些记忆，连我也不认识了。看到你用那么陌生的眼神看着我的时候，还是有点难过的。\n不过也好，全部忘记吧，那些痛苦的过去，关于我的过去，都忘记吧。\n原本以为这辈子都不会再见到你了，上天却又给了我一次弥补的机会。其实也没有什么别的愿望了，只要能亲眼看着你好起来，作为哥哥再陪伴你最后一段时间就好了。\n只记得我是哥哥就好了。"],
    ["2026-02-09","今天把你出车祸的事情告诉了爸妈，也告诉了他们你已经不记得我了。我向他们保证，等你出院以后，我就不会再回来了。也拜托他们不要在你面前提起以前的任何事情，如果你问起我，就说哥哥出国工作了。\n这几天真的过的太幸福了，有时候甚至会忘记我们之间发生过的那些事情。好像什么都没有变，又好像真的可以重新开始一样。\n明明比谁都希望你忘记我，却又会因为你不记得我而难过。明明知道自己迟早要离开，却还是因为被你需要而觉得幸福。我好像也没有自己想象中那么无私。\n只是对于你来说那些事情没必要知道，像以前一样，哥哥会处理好的。至于我的话，其实也没必要解释太多吧，毕竟现在的你也只认识了我十天。"],
    ["2026-02-13","把一切都安排好了，还是迎来了这一天。\n万幸，你没有恢复记忆，这对你对我来说都是好事。回去吧，回到那个让你幸福的世界里去吧。\n其实还有很多想做的事情，也还有很多没能兑现的约定。以前总觉得我们的时间还很长，有些事情今年做不了，明年再做就好了。今年去不了的地方，明年也可以一起去。怎么那时候就没想到，原来我们也会有再也没有明年的一天呢。\n有时候还是会觉得很遗憾，为什么偏偏是我们，为什么只是想和你一起过很普通的生活，都变成了这么困难的事情。不过以后就不要再想这些了。\n对不起，又要离开你了。要在你心里承担抛下你的罪名也没关系，认为我是一个自私的人也没关系。\n讨厌我吧，恨我吧，不要喜欢我就好了。\n我爱你，对不起，离开我吧。"],
  ],
};
export function endingDiaryCount(route: EndingRoute): number { return diaries[route].length; }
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
