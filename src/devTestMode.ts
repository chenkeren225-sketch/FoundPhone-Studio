import { advance, dispatch } from "./engine";
import { initialRuntime, type Runtime, type Work } from "./schema";

export function availableTestDays(work: Work): number[] {
  const hasStart = (day: number) =>
    day === 1
      ? work.nodes.some((node) => node.type === "start")
      : work.nodes.some((node) => node.event === `__day${day}__`);
  const days = [1];
  for (let day = 2; day <= 14; day++) {
    if (!hasStart(day)) break;
    days.push(day);
  }
  return days;
}

function setUi(
  work: Work,
  state: Runtime,
  app: string,
  key: string,
  value: string | number | boolean,
) {
  const next = {
    ...state,
    ui: {
      ...state.ui,
      [app]: { ...state.ui?.[app], [key]: value },
    },
  };
  return dispatch(work, next, "variable", `ui:${app}:${key}`);
}

function startDay(work: Work, state: Runtime, day: number) {
  const node = work.nodes.find((entry) => entry.event === `__day${day}__`);
  if (!node) return state;
  return dispatch(work, day === 5 ? { ...state, notifications: [] } : state, node.event, node.target);
}

function unlockSocialPostsThrough(work: Work, state: Runtime, day: number) {
  const next = structuredClone(state);
  for (const item of Object.values(work.data).flat()) {
    const unlockDay = Number(item.meta.unlockDay);
    if (item.id !== "d11-dinner-post" && unlockDay > 0 && unlockDay <= day && !next.unlocked.includes(item.id))
      next.unlocked.push(item.id);
  }
  return next;
}

/**
 * Builds a clean, day-specific checkpoint for developer testing.
 * Earlier authored days are fast-forwarded through their known completion
 * events so the selected day starts with the expected reply counters.
 */
export function createDayTestRuntime(work: Work, day: number): Runtime {
  const targetDay = Math.max(1, Math.min(14, Math.floor(day)));
  let state = dispatch(work, initialRuntime(work), "start");

  if (targetDay >= 2) {
    state = setUi(work, state, "kakao", "replyCount", 2);
    state = advance(work, state, 1600);
    state.time = "18:00";
    state.clockRemainderMs = 0;
    state = dispatch(work, state, "time", "18:00");
    state = startDay(work, state, 2);
  }

  if (targetDay >= 3) {
    state = setUi(work, state, "kakao", "replyCount", 6);
    for(let i=0;i<4;i++)state=advance(work,state,1000);
    state=dispatch(work,state,"d2-extra-reply","1");
    state=dispatch(work,{...state,notifications:[]},"d2-afternoon","");
    for(let i=2;i<=8;i++){
      state=dispatch(work,state,"d2-extra-reply",String(i));
      for(let k=0;k<2;k++)state=advance(work,state,1000);
    }
    state={...state,variables:{...state.variables,d2MorningExplore:false,d2AfternoonExited:true,d2InstagramExplored:true},ui:{...state.ui,kakao:{...state.ui?.kakao,d2ExtraCount:8},notes:{...state.ui?.notes,instagramExplored:true}}};
    state = setUi(work, state, "notes", "diarySaved", true);
    state={...state,notifications:[]};
    state = startDay(work, state, 3);
  }

  if (targetDay >= 4) {
    state = setUi(work, state, "kakao", "replyCount", 7);
    state = advance(work, state, 1600);
    state = setUi(work, state, "kakao", "replyCount", 8);
    state = advance(work, state, 1600);
    state.time = "18:00";
    state.clockRemainderMs = 0;
    state = dispatch(work, state, "time", "18:00");
    state = dispatch(work, state, "__d3-video-ended__", "d3-mango-video");
    state = advance(work, state, 1600);
    state = setUi(work, state, "notes", "day3DiarySaved", true);
    state = startDay(work, state, 4);
  }

  if (targetDay >= 5) {
    for(let i=1;i<=2;i++){state=dispatch(work,state,"d4-player-reply",String(i));state=advance(work,state,2500);}
    state=dispatch(work,state,"d4-evening","");
    for(let i=3;i<=6;i++)state=dispatch(work,state,"d4-player-reply",String(i));
    state=advance(work,state,6000);
    state=dispatch(work,state,"d4-player-reply","7");state=advance(work,state,4000);
    state=dispatch(work,state,"d4-kakao-exited","");state=dispatch(work,state,"d4-diary-saved","");
    state = setUi(work, state, "notes", "day4DiarySaved", true);
  }

  for (let current = 5; current <= targetDay; current++) {
    state = startDay(work, state, current);
  }

  state = unlockSocialPostsThrough(work, state, targetDay);
  return completeDeveloperHistory(work,state,targetDay);
}

export function completeDeveloperHistory(work:Work,state:Runtime,targetDay:number):Runtime {
  state=structuredClone(state);
  if(targetDay>=2){
    const notes=work.data.notes||[];
    for(const item of notes){const match=/^d(\d+)-(diary|recovery-note|shared-note)$/.exec(item.id);if(match&&Number(match[1])<targetDay&&!state.unlocked.includes(item.id))state.unlocked.push(item.id);}
    const saved:Record<string,boolean>={};for(let n=3;n<targetDay;n++)saved[`day${n}DiarySaved`]=true;
    state={...state,ui:{...state.ui,notes:{...state.ui?.notes,...saved,...(targetDay>2?{diarySaved:true}:{})}},notifications:targetDay===8&&!state.unlocked.includes("d8-shiyu-1")?[]:state.notifications};
  }
  return state;
}
