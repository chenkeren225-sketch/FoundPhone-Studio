import { StatusGlyph } from "./ios/StatusGlyph";
import { DayFiveCall, storyDateDay, dischargeChecklist, checklistChecked } from "./departureExtras";
import "./departureExtras.css";
import { CoupangShop, validCart } from "./CoupangShop";
import "./coupang.css";
import { gameMinuteMs, protectsDayTransition, explorationTimeMet } from "./storyTiming";
import { useDiaryEnd } from "./diaryScroll";
import { HINT_DELAY_MS, useDelayedHint } from "./hintTiming";
import { SocialDetail, socialDetailApps } from "./skins/SocialDetails";
import { NativeCalculator } from "./ios/Calculator";
import { HomeLauncher } from "./launcher/HomeLauncher";
import { useDeviceLayout, storyStoreLayout } from "./launcher/layout";
import { FoodDelivery, StoryStore, foodCart, foodOrders, tickFoodOrders } from "./StoryFood";
import "./storyFood.css";
import "./launcher/launcher.css";
import { NativeDetail, nativeDetailApps } from "./ios/Details";
import "./ios/details.css";
import {
  SystemNotifications,
  notificationContent,
} from "./SystemNotifications";
import {
  readLauncherOrigin,
  AppWindow,
  screenOrigin,
} from "./vendor/ios-web/Launcher";
import {
  DeviceLock,
  ControlCenter,
  DeviceKeyboard,
  KeyboardContext,
  NativeSettings,
} from "./DeviceSystem";
import { AppArtwork, hasNativeArtwork } from "./AppArtwork";
import { getFields } from "./fields";
import { catalogSkins } from "./skins/catalog";
import "./skins/skins.css";
import "./ios18.css";
import "./device-system.css";
import "./ios/tokens.css";
import "./ios/reference.css";
import "./ios/status-bar.css";
import { WeChatSkin, WhatsAppSkin } from "./AppSkins";
import { RichText } from "./RichText";
import {
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  useContext,
  useMemo,
  Suspense,
  type CSSProperties,
} from "react";
import { AnimatePresence } from "motion/react";
import {
  ChevronLeft,
  Plus,
  Search,
  LockKeyhole,
  Heart,
  MessageCircle,
  MoreHorizontal,
  ArrowUp,
  Folder,
  Phone as PhoneIcon,
} from "lucide-react";
import { getApp, type AppPlugin } from "./registry";
import {
  initialRuntime,
  makeItem,
  safeMedia,
  type Work,
  type Item,
  type Runtime,
  type UiValue,
} from "./schema";
import { dispatch, choose, visible, advance } from "./engine";
import { gatedStoryNotes, hasStoryView, hasDayFiveSocialView, observeStoryViews, storyViewKey } from "./storyView";
import { isWorkingOnReminder, pendingStoryReminder, stepReminderClock, type ReminderClock } from "./storyReminder";
import { db } from "./persistence";
import { availableTestDays, createDayTestRuntime, completeDeveloperHistory } from "./devTestMode";
import { endingAvailable, recordOwnerProfile, recordEndingPost, recordHiddenAccountOpened, recordIgExit, revealConfession, recordEndingDiary, recordEndingNotesExit, endingDiaryIds, preserveFinalDayNote } from "./ending";
const storyInstructionNotices = new Set([
  "相册：新增了一段视频，打开相册看看吧。",
  "提示：打开 KakaoTalk，查看今天完整的聊天记录。",
  "请观看今日日记",
  "请先完成日记",
  "请打开 KakaoTalk，给申惟发信息。",
]);
const appUnavailableHint = "目前还无法使用这个 App";

export function AppIcon({
  id,
  name,
  small = false,
  custom = "",
  date,
  time,
}: {
  id: string;
  name?: string;
  small?: boolean;
  custom?: string;
  date?: string;
  time?: string;
}) {
  const a = getApp(id);
  const Icon = a.icon;
  return (
    <span className={`app-icon-wrap ${small ? "small" : ""}`}>
      <span className="app-icon" style={{ background: a.color }}>
        {custom ? (
          safeMedia(custom) ? (
            <img src={safeMedia(custom)} alt="自定义图标" />
          ) : (
            <span>{custom.slice(0, 2)}</span>
          )
        ) : hasNativeArtwork(id) ? (
          <AppArtwork id={id} date={date} time={time} />
        ) : (
          <Icon size={small ? 21 : 28} strokeWidth={1.65} />
        )}
      </span>
      {name && <span className="app-name">{name}</span>}
    </span>
  );
}
type PhoneProps = Omit<Parameters<typeof PhoneRuntime>[0], "deviceLayout">;
export function Phone(props: PhoneProps) {
  const deviceLayout = useDeviceLayout(props.work, props.creator);
  return (
    <PhoneRuntime
      {...props}
      work={deviceLayout.work}
      deviceLayout={deviceLayout}
    />
  );
}
function PhoneRuntime({
  deviceLayout,
  work,
  creator = false,
  onEdit,
  onAdd,
  onSettings,
  onOpen,
  runtime: external,
  onRuntime,
}: {
  deviceLayout: ReturnType<typeof useDeviceLayout>;
  work: Work;
  creator?: boolean;
  onEdit?: (app: string, item: Item) => void;
  onAdd?: (app: string) => void;
  onSettings?: () => void;
  onOpen?: (app: string) => void;
  runtime?: Runtime;
  onRuntime?: (s: Runtime) => void;
}) {
  const [app, setApp] = useState("");
  const activeAppRef = useRef(app);
  activeAppRef.current = app;
  const [homeRequest, setHomeRequest] = useState(0);
  const [locked, setLocked] = useState(!creator);
  const [pinOpen, setPinOpen] = useState(false);
  const [quickCamera, setQuickCamera] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [keyboardValue, setKeyboardValue] = useState("");
  const [keyboardProgress, setKeyboardProgress] = useState<((text: string) => void) | undefined>();
  const [keyboardStep, setKeyboardStep] = useState(2);
  const [screenOff, setScreenOff] = useState(false);
  const [endingSequencePlaying, setEndingSequencePlaying] = useState(false);
  const [dayTransitionLabel, setDayTransitionLabel] = useState("");
  const dayOneExitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dayOneTransitionStarted = useRef(false);
  const dayTwoTransitionStarted = useRef(false);
  const dayTwoCheckTimer=useRef<number|undefined>(undefined);
  const dayTwoExploreHintShown = useRef(false);
  const dayThreeExploreHintShown = useRef(false);
  const dayThreeVideoFinished = useRef(false);
  const dayThreeVideoHintShown = useRef(false);
  const dayFourKktHintShown = useRef(false);
  const dayFourTimer=useRef<number|undefined>(undefined);
  const dayFiveTransitionTimer = useRef<number | undefined>(undefined);
  const daySixKktHintShown = useRef(false);
  const daySixTransitionTimer = useRef<number | undefined>(undefined);
  const daySevenHintShown = useRef("");
  const daySevenTransitionTimer = useRef<number | undefined>(undefined);
  const dayEightTransitionTimer = useRef<number | undefined>(undefined);
  const dayFadeTimer = useRef<number | undefined>(undefined);
  const dayEightHintShown = useRef("");
  const dayNineHintShown = useRef("");
  const lateDayHintShown = useRef("");
  const lateDayTimer = useRef<number | undefined>(undefined);
  const dayNineTransitionTimer = useRef<number | undefined>(undefined);
  const dayThreeTransitionStarted = useRef(false);
  const keyboardControl = (open: boolean, value = "", onProgress?: (text: string) => void) => {
    if (open) {
      setKeyboardValue(value);
      setKeyboardProgress(() => onProgress);
      setKeyboardStep((app === "kakao" && Array.from(value).length > 15) || app === "notes" ? 5 : 2);
    }
    setKeyboard(open);
  };
  const [recent, setRecent] = useState<string[]>([]);
  const appSnapshots = useRef(new Map<string, HTMLElement>());
  const [banner, setBanner] = useState("");
  const [exploreHint, setExploreHint] = useState(false);
  const [repeatHint, setRepeatHint] = useState("");
  const reminderClock = useRef<ReminderClock | null>(null);
  const initialInstructionShown = useRef("");
  const exploreHintShown = useRef(false);
  const noticesSeen = useRef(0);
  const [contextApp, setContextApp] = useState("");
  const [deviceScale, setDeviceScale] = useState(0.84);
  const shell = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!keyboard || app !== "notes") return;
    const phone = shell.current;
    const keys = phone?.querySelector<HTMLElement>(".device-keyboard");
    if (!phone || !keys) return;
    const reserveKeyboardSpace = () => {
      phone.style.setProperty("--notes-keyboard-height", `${keys.offsetHeight}px`);
    };
    reserveKeyboardSpace();
    const observer = new ResizeObserver(reserveKeyboardSpace);
    observer.observe(keys);
    return () => {
      observer.disconnect();
      phone.style.removeProperty("--notes-keyboard-height");
    };
  }, [app, keyboard]);
  const gesture = useRef({ x: 0, y: 0, time: 0, zone: "" });
  const [launchOrigin, setLaunchOrigin] = useState(screenOrigin);

  const appAfterUnlock = useRef("");
  const beginUnlock = (appId = "") => {
    appAfterUnlock.current = appId;
    setPinError("");
    setQuickCamera(false);
    if (work.phone.passcode) setPinOpen(true);
    else unlock();
  };
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const gestureConsumed = useRef(false);
  const [pinError, setPinError] = useState("");
  const [folder, setFolder] = useState("");
  const [panel, setPanel] = useState("");
  const [own, setOwn] = useState(() => initialRuntime(work));
  const [ready, setReady] = useState(creator || !!external);
  const [saveMenu, setSaveMenu] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [loadError, setLoadError] = useState("");
  const devTestMode =
    !creator &&
    !external &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("dev") === "1";
  const availableDays = availableTestDays(work);
  const initialTestDay = (() => {
    if (typeof window === "undefined") return 1;
    const value = Number(new URLSearchParams(window.location.search).get("day"));
    return availableDays.includes(value) ? value : availableDays[0] ?? 1;
  })();
  const [testDay, setTestDay] = useState(initialTestDay);
  const [selectedTestDay, setSelectedTestDay] = useState(initialTestDay);
  const [testLoadRequest, setTestLoadRequest] = useState(0);
  const testSaveKey = devTestMode ? `${work.id}::test-day-${testDay}` : work.id;
  useLayoutEffect(() => {
    const el = shell.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const fit = () => {
      // Ignore pinch/focus zoom feedback; the playing stage has a stable layout viewport.
      if (!creator && Math.abs((window.visualViewport?.scale ?? 1) - 1) > 0.02) return;
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      if (width <= 0 || height <= 0) return;
      setDeviceScale(
        Math.max(0.4, Math.min(1, (width - 24) / 407, (height - 24) / 866)),
      );
    };
    const observer = new ResizeObserver(fit);
    observer.observe(parent);
    const visualViewport = window.visualViewport;
    visualViewport?.addEventListener("resize", fit);
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);
    window.addEventListener("pageshow", fit);
    fit();
    return () => {
      observer.disconnect();
      visualViewport?.removeEventListener("resize", fit);
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", fit);
      window.removeEventListener("pageshow", fit);
    };
  }, [creator, ready, saveMenu]);
  const s = external ?? own;
  const isMainStory = work.id === "shiyu-phone-story-v3" || work.id.startsWith("shiyu-phone-story-v3-");
  const visibleNoticeIndexes = s.notifications.flatMap((notice, index) =>
    isMainStory && (storyInstructionNotices.has(notice) || (s.date==="2026-02-07" && !s.unlocked.includes("d8-shiyu-1") && /^KakaoTalk[:：]/.test(notice))) ? [] : [index],
  );
  const visibleNotices = visibleNoticeIndexes.map((index) => s.notifications[index]);
  const noticeCount = visibleNotices.length;
  const latestNotice = visibleNotices.at(-1) || "";
  const endingGameFinished = !creator && s.variables.endingGameFinished === true;
  const extrasEnabled = isMainStory && !creator;
  const departureDay = storyDateDay(s.date);
  const rainPhase = extrasEnabled && departureDay === 12 ? String(s.variables.departureRain || "") : "";
  const storeAvailable = extrasEnabled && (s.unlocked.includes("d9-shop-shiyu-4")||departureDay>9);
  const coupangInstalled = extrasEnabled && (s.variables.coupangInstalled===true||validCart(s.ui?.coupang?.order).length>0||departureDay>9);
  const storyLayout = useMemo(()=>extrasEnabled?storyStoreLayout(deviceLayout.layout,coupangInstalled):deviceLayout.layout,[extrasEnabled,deviceLayout.layout,coupangInstalled]);
  const shoppingPending = extrasEnabled && departureDay===9 && s.unlocked.includes("d9-shop-shiyu-4") && s.variables.d9ShopPaid!==true;
  const calendarPending = extrasEnabled && departureDay === 8 && s.unlocked.includes("d8-shiyu-6") && s.ui?.calendar?.dischargeSaved !== true;
  const pendingReminder = !creator && !locked && !screenOff && ready && !saveMenu ? pendingStoryReminder(s,work.phone.owner) : null;
  const reminderKey = pendingReminder?.key || "";
  const workingOnReminder = isWorkingOnReminder(reminderKey, app) ||
    (app === "kakao" && ["3:diary", "4:read-diary"].includes(reminderKey)) ||
    (app === "photos" && s.date === "2026-02-02" &&
      s.unlocked.includes("d3-mango-video") && s.variables.d3VideoWatched !== true);
  const hasKakaoNotice = visibleNotices.some(n=>/^KakaoTalk[:：]/.test(n));
  const suppressChatHint = (app==="kakao"||!app&&hasKakaoNotice) && /:(?:chat|read-chat|final-chat|report|failed-chat)$/.test(reminderKey);
  const showPendingHint = app!=="notes" && !suppressChatHint && !!reminderKey && repeatHint === reminderKey && !exploreHint && !workingOnReminder;
  const showAppUnavailableHint = banner === appUnavailableHint && !locked && !screenOff;
  const runtimeRef = useRef(s);
  runtimeRef.current = s;
  const dayThreeExploreReady = s.date === "2026-02-02" && s.unlocked.includes("d3-shiyu-05");
  const dayThreeVideoReady = s.date === "2026-02-02" && s.variables.d3VideoDay === true &&
    s.unlocked.includes("d3-mango-video") && s.variables.d3VideoWatched !== true && s.variables.d3VideoFinished !== true;
  const dayThreeDiaryReady = s.date === "2026-02-02" && s.ui?.notes?.day3DiaryReady === true;
  const dayFiveSupplementReady = s.date === "2026-02-04" && s.variables.d5ExploreCompleted === true && s.variables.d5SupplementExited!==true;
  const dayFiveMissingSocial = s.date==="2026-02-04" && s.variables.d5ExploreTimeMet===true && !hasDayFiveSocialView(s);
  const dayFourKktReady = s.date === "2026-02-03" && !s.unlocked.includes("d4-shiyu-02");
  const daySixKktReady = s.date === "2026-02-05" && s.unlocked.includes("d6-msg-02") && !s.unlocked.includes("d6-msg-08") && s.variables.d6KakaoExited !== true;
  const daySixMorningExplore = s.date === "2026-02-05" && s.variables.d6MorningExplore === true;
  const dayFiveCallPhase = s.date === "2026-02-04" ? String(s.variables.d5CallPhase || "") : "";
  const daySevenHint = s.date !== "2026-02-06" ? "" :
    s.ui?.notes?.day7DiarySaved === true ? "" :
    s.ui?.notes?.day7DiaryReady === true ? "diary" :
    typeof s.variables.d7ExploreStartedAt === "number" ? "explore" :
    s.unlocked.includes("d7-recovery-note") ? "notes" : "";
  const dayEightHint = s.date !== "2026-02-07" ? "" :
    typeof s.variables.d8FinalExploreStartedAt === "number" ? "finalExplore" :
    s.ui?.kakao?.d8AfterDiary === true ? (Number(s.ui.kakao.d8ReplyCount ?? 0) < 9 ? "second" : "") :
    s.ui?.notes?.day8DiaryReady === true ? (s.ui.notes.day8DiarySaved === true ? "" : "diary") :
    typeof s.variables.d8ExploreStartedAt === "number" ? "explore" :
    Number(s.ui?.kakao?.d8ReplyCount ?? 0) < 5 ? "first" : "";
  const dayNineHint = s.date !== "2026-02-08" ? "" :
    typeof s.variables.d9ExploreStartedAt === "number" ? "explore" :
    s.variables.d9ChatReady === true ? (Number(s.ui?.kakao?.d9ReplyCount ?? 0) === 0 ? "chat" : "") :
    s.ui?.notes?.day9DiarySaved === true ? "" : "diary";
  const lateDay = ["2026-02-09","2026-02-10","2026-02-11","2026-02-12","2026-02-13"].indexOf(s.date || "") + 10;
  const latePhase = String(s.variables[`d${lateDay}Phase`] || "");
  const lateDayHint = lateDay >= 10 && lateDay <= 13 && latePhase === "explore" ? "timedExplore" : lateDay === 10 ? (latePhase === "diary" ? (s.ui?.notes?.day10DiarySaved === true ? "" : "diary") : Number(s.ui?.kakao?.d10ReplyCount ?? 0) === 0 ? "chat" : "") :
    lateDay === 11 ? (latePhase === "ig" ? "ig" : latePhase === "chat" || latePhase === "final" ? "chat" : latePhase === "diary" ? "diary" : !latePhase ? "read" : "") :
    lateDay === 12 ? (latePhase === "diary" ? "diary" : !latePhase ? "read" : "") :
    lateDay === 13 ? (latePhase === "morningExplore" ? "free" : latePhase === "visit" || latePhase === "done" ? "" : latePhase === "diary" ? (s.ui?.notes?.day13DiarySaved === true ? "" : "diary") : "chat") :
    lateDay === 14 ? (s.variables.d14MainFinished === true ? (s.variables.endingNotesReady === true ? (s.variables.endingConfessionRevealed === true ? "" : "endingNotes") : "finish") : latePhase === "free" ? "free" : latePhase === "profile" ? "" : latePhase === "failed" ? (Number(s.ui?.kakao?.d14ReplyCount ?? 0) >= 6 ? "" : "chat") : Number(s.ui?.kakao?.d14ReplyCount ?? 0) === 0 ? "chat" : "") : "";
  const showExploreHint = exploreHint && !locked && !screenOff && app!=="notes" && !(app==="instagram"&&s.date==="2026-02-01") && !(dayFiveMissingSocial&&["twitter","threads"].includes(app)) && !((app==="kakao"||hasKakaoNotice&&!app) && (lateDayHint==="chat" || lateDayHint==="read" || dayNineHint==="chat" || dayEightHint==="first" || dayEightHint==="second" || reminderKey.endsWith(":chat") || reminderKey.endsWith(":read-chat"))) &&
    (!dayThreeVideoReady || (app !== "photos" && app !== "kakao")) &&
    (!dayThreeDiaryReady || (app !== "notes" && app !== "kakao" && s.ui?.notes?.day3DiarySaved !== true)) &&
    (s.date !== "2026-02-04" || (s.variables.d5ExploreStarted === true || dayFiveSupplementReady)) &&
    (s.date !== "2026-02-07" || dayEightHint) &&
    (s.date !== "2026-02-08" || dayNineHint) &&
    (lateDay < 10 || lateDayHint);
  const hintText = showAppUnavailableHint ? appUnavailableHint : showPendingHint ? pendingReminder?.text : lateDayHint ? ({
                diary: "请完成今日日记。",
                read: "请打开 KakaoTalk，查看今天的聊天记录。",
                chat: "请打开 KakaoTalk，给申惟发信息。",
                ig: "请打开 Instagram，查看动态。",
                free: "此段为自由时间，请自由探索手机中的其他软件。",
                timedExplore: "此段为自由时间，请自由探索手机中的其他软件。",
                finish: work.phone.owner + "，再找找你忘记的那些事吧。",
                endingNotes: "还有一些关于哥哥的事，你没有想起来。",
              }[lateDayHint]) : dayNineHint ? ({
                diary: "请完成今日日记。",
                chat: "请打开 KakaoTalk，给申惟发信息。",
                explore: "此段为自由时间，请自由探索手机中的其他软件。",
              }[dayNineHint]) : dayEightHint ? ({
                first: "请打开 KakaoTalk，给申惟发信息。",
                finalExplore: "此段为自由时间，请自由探索手机中的其他软件。",
                explore: "此段为自由时间，请自由探索手机中的其他软件。",
                diary: "请完成今日日记。",
                second: "请打开 KakaoTalk，把报告的好消息告诉申惟。",
              }[dayEightHint]) : daySevenHint ? ({
                notes: "请查看共享备忘录。",
                explore: "此段为自由时间，请自由探索手机中的其他软件。",
                diary: "请完成今日日记。",
              }[daySevenHint]) : s.date === "2026-02-05" ? (daySixMorningExplore ? "此段为自由时间，请自由探索手机中的其他软件。" : s.variables.d6KakaoExited === true ? "请完成今日日记" : s.variables.d6MorningVisitDone === true ? "哥哥已经回家了，给他发信息关心一下吧" : "请打开 KakaoTalk，给申惟发信息。") : s.date === "2026-02-01" ? (s.variables.d2InstagramExplored===true ? "请完成今日日记" : s.variables.d2AfternoonExited===true ? "请探索 Instagram 内容" : "此段为自由时间，请自由探索手机中的其他软件。") : s.date === "2026-02-02" && dayThreeDiaryReady ? "请打开备忘录，写下今天的日记。" : s.date === "2026-02-02" && dayThreeVideoReady ? "请打开相册，查看新加入的视频。" : s.date === "2026-02-02" && dayThreeExploreReady ? "此段为自由时间，请自由探索手机。" : s.date === "2026-02-03" && s.variables.d4ExploreStarted === true ? "此段为自由时间，请自由探索手机中的其他软件。" : dayFiveSupplementReady ? "请打开备忘录，补充今天的日记。" : dayFiveMissingSocial ? "请打开 X 或 Threads，浏览任意一条动态。" : s.date === "2026-02-04" && s.variables.d5ExploreStarted === true ? "此段为自由时间，请自由探索手机中的其他软件。" : s.date === "2026-02-03" && s.variables.d4KakaoExited === true ? "请完成今日日记。" : s.date === "2026-02-03" && dayFourKktReady ? "请打开 KakaoTalk，给申惟发信息。" : "请自由探索手机中的其他软件。";
  const hintDetail = showAppUnavailableHint ? "" : showPendingHint ? pendingReminder?.detail : lateDayHint ? ({
                diary: "打开备忘录，添加并保存日记。",
                read: "聊天内容已经更新，不需要回复。",
                chat: "请点击键盘输入消息。",
                ig: "浏览主页的帖子。",
                free: "",
                timedExplore: "两小时后，退出当前软件即可进入下一天。",
                finish: "可以自己翻翻手机，也可以先看看提醒事项。",
                endingNotes: "试着查看备忘录中的「最近删除」吧。",
              }[lateDayHint]) : dayNineHint ? ({
                diary: "打开备忘录，添加并保存日记。",
                chat: "请点击键盘输入消息。",
                explore: "两小时后，退出当前软件即可进入下一天。",
              }[dayNineHint]) : dayEightHint ? ({
                first: "去给哥哥报个平安吧。",
                finalExplore: "两小时后，退出当前软件即可进入下一天。",
                explore: "一个半小时后需要完成日记。",
                diary: "打开备忘录，添加并保存日记。",
                second: "检查报告已经送到病房。",
              }[dayEightHint]) : daySevenHint ? ({
                notes: "康复评估的注意事项已更新。",
                explore: "三小时后需要完成日记。",
                diary: "打开备忘录，添加并保存日记。",
              }[daySevenHint]) : s.date === "2026-02-05" ? (daySixMorningExplore ? "14:00 哥哥来医院。" : s.variables.d6KakaoExited === true ? "使用备忘录完成并保存日记。" : "请点击键盘输入消息。") : s.date === "2026-02-02" && dayThreeDiaryReady ? "今天的记录可以保存在备忘录里。" : s.date === "2026-02-02" && dayThreeVideoReady ? "" : s.date === "2026-02-02" ? "18:00 会有新的内容出现。" : s.date === "2026-02-03" && s.variables.d4ExploreStarted === true ? "自由探索时间为90分钟。" : dayFiveSupplementReady ? "打开今天的日记继续填写。" : dayFiveMissingSocial ? "任意一个软件看到动态即可，无需看完。" : s.date === "2026-02-04" && s.variables.d5ExploreStarted === true ? "两小时后需要补充日记。" : s.date === "2026-02-03" && s.variables.d4KakaoExited === true ? "打开备忘录，添加并保存日记。" : s.date === "2026-02-03" && dayFourKktReady ? "请点击键盘输入消息。" : "探索期间，时间将继续流逝。";
  const hintSource = showAppUnavailableHint ? "app" : showPendingHint ? reminderKey : showExploreHint ? "story" : "";
  const showHintCard = useDelayedHint(hintSource ? JSON.stringify([s.date, hintSource, hintText, hintDetail, latePhase]) : "");
  const dayFiveQuestionSent =
    s.date === "2026-02-04" &&
    Number(s.ui?.kakao?.d5ReplyCount ?? 0) >= 4 &&
    s.variables.d5ExploreStarted !== true &&
    s.variables.d5ExploreCompleted !== true;
  const realMsPerGameMinute = gameMinuteMs(extrasEnabled ? departureDay : 0,app,hasKakaoNotice || !!banner && /^KakaoTalk[:：]/.test(banner));
  const transitionProtected = protectsDayTransition(app,keyboard);
  const explorationWaitingForExit = extrasEnabled && transitionProtected && (([4,6,9,10,11,12,13].includes(departureDay) && s.variables[`d${departureDay}ExploreTimeMet`]===true) || departureDay===8 && s.variables.d8FinalExploreTimeMet===true) && !rainPhase;
  const update = (next: Runtime) => {
    runtimeRef.current = next;
    setOwn(next);
    onRuntime?.(next);
  };
  const darkenForNextDay = (label: string) => {
    setDayTransitionLabel(label);
    setScreenOff(true);
    dayFadeTimer.current = window.setTimeout(() => {
      setApp("");
      setHomeRequest((value) => value + 1);
      setKeyboard(false);
      setPanel("");
      setFolder("");
      setExploreHint(false);
      setBanner("");
      setLocked(true);
      dayFadeTimer.current = undefined;
    }, 800);
  };
  useEffect(() => {
    let active = true;
    if (creator || external) return;
    void db.saves
      .get(testSaveKey)
      .then((saved) => {
        if (!active) return;
        if (saved && (
          saved.state.revision === work.updatedAt ||
          (work.updatedAt === 19 && [17, 18].includes(saved.state.revision) &&
            work.nodes.some((node) => node.id === "d6-evening-message"))
        )) {
          let restored = { ...saved.state, revision: work.updatedAt };
          if (saved.state.revision < 19 && restored.date === "2026-02-05" &&
            !restored.read.includes("d6-diary") && restored.ui?.notes?.day6DiarySaved !== true &&
            work.nodes.some((node) => node.id === "d6-evening-message")
          ) {
            const replayIds = ["d6-msg-09", "d6-msg-10", "d6-msg-11", "d6-msg-12", "d6-msg-13", "d6-msg-14", "d6-msg-15"];
            restored = dispatch(work, {
              ...restored,
              unlocked: restored.unlocked.filter((id) => !replayIds.includes(id)),
              read: restored.read.filter((id) => !replayIds.includes(id)),
              completed: restored.completed.filter((id) => !["d6-start", "d6-kakao-exited"].includes(id)),
              notifications: [],
              variables: { ...restored.variables, d6KakaoExited: false },
              ui: { ...restored.ui, notes: { ...restored.ui?.notes, day6DiaryReady: false } },
            }, "__day6__", "2026-02-05");
          }
          if(restored.date==="2026-02-03"&&restored.variables.d4InteractionVersion!==2){
            const variables=Object.fromEntries(Object.entries(restored.variables).filter(([key])=>!key.startsWith("d4")));
            const ui={...restored.ui,kakao:Object.fromEntries(Object.entries(restored.ui?.kakao||{}).filter(([key])=>!key.startsWith("d4")&&!key.startsWith("storyViewed:d4"))),notes:Object.fromEntries(Object.entries(restored.ui?.notes||{}).filter(([key])=>!key.startsWith("day4")&&!key.startsWith("storyViewed:d4")))};
            restored=dispatch(work,{...restored,variables,ui,unlocked:restored.unlocked.filter(id=>!id.startsWith("d4-")),read:restored.read.filter(id=>!id.startsWith("d4-")),completed:restored.completed.filter(id=>!id.startsWith("d4-")),notifications:[],scheduled:restored.scheduled?.filter(entry=>!entry.nodeId.startsWith("d4-"))},"__day4__","2026-02-03");
          }
          if(restored.date==="2026-02-03"&&restored.variables.d4CheckupPending===true){restored={...restored,variables:{...restored.variables,d4CheckupPending:false}};}
          if (restored.date === "2026-02-06" && !restored.unlocked.includes("d7-msg-01") &&
            work.nodes.some((node) => node.id === "d7-share-notes")
          ) {
            restored = dispatch(work, {
              ...restored,
              completed: restored.completed.filter((id) => id !== "d7-start"),
            }, "__day7__", "2026-02-06");
          }
          if (restored.date === "2026-02-07" && restored.variables.d8InteractionReady !== true &&
            work.nodes.some((node) => node.id === "d8-player-send-1")
          ) {
            restored = dispatch(work, {
              ...restored,
              completed: restored.completed.filter((id) => id !== "d8-start"),
            }, "__day8__", "2026-02-07");
          }
          if (restored.date === "2026-02-09" && !restored.unlocked.includes("d10-intro-1") &&
            work.nodes.some(node => node.id === "d10-start" && node.actions.some(a => a.type === "unlock" && a.key === "d10-intro-1"))) {
            restored = dispatch(work, { ...restored, completed: restored.completed.filter(id => id !== "d10-start") }, "__day10__", "2026-02-09");
          }
          if (restored.date === "2026-02-09" && restored.unlocked.includes("d10-intro-1") && !restored.unlocked.includes("d10-intro-2")) {
            restored = { ...restored, unlocked: [...restored.unlocked,"d10-intro-2"] };
          }
          if (restored.date === "2026-02-13" && Number(restored.ui?.kakao?.d14ReplyCount ?? 0) >= 3 && !restored.variables.d14Phase) {
            restored = setLateStoryPhase(restored,14,"free");
          }
          restored = { ...restored, variables: { ...restored.variables, endingRoute: work.variables.endingRoute === "pseudo" ? "pseudo" : "true" } };
          if (restored.date === "2026-02-04" && restored.variables.d5NotesExited !== true) {
            restored = { ...restored, notifications: restored.notifications.includes("请先完成日记") ? ["请先完成日记"] : [] };
          }
          // The D9 script changed; replay only that day's conversation for older D9 saves.
          if (restored.date === "2026-02-08" && restored.variables.d9ChatReady === true &&
              restored.variables.d9ShoppingVersion !== 2 && work.nodes.some(node=>node.id==="d9-order-paid")) {
            const isD9Chat=(id:string)=>/^d9-(?:shop-|player-|shiyu-)/.test(id);
            const cleanKakao=Object.fromEntries(Object.entries(restored.ui?.kakao||{}).filter(([key])=>!/^d9(?:Sent-|ReplyCount)/.test(key)));
            const variables={...restored.variables,d9ShoppingVersion:2};
            delete (variables as Record<string,string|number|boolean>).d9ExploreStartedAt;
            delete (variables as Record<string,string|number|boolean>).d9ExploreTimeMet;
            restored=dispatch(work,{...restored,variables,ui:{...restored.ui,kakao:{...cleanKakao,d9AfterDiary:true,d9ReplyCount:0,d9IntroTime:restored.date+" "+restored.time}},unlocked:restored.unlocked.filter(id=>!isD9Chat(id)),read:restored.read.filter(id=>!isD9Chat(id)),completed:restored.completed.filter(id=>!isD9Chat(id)&&id!=="d9-notes-exited"&&id!=="d9-order-paid"),scheduled:restored.scheduled?.filter(entry=>!isD9Chat(entry.nodeId)),notifications:[]},"d9-notes-exited","");
          }
          // Resume interrupted blackout sequences without replaying already finished conversations.
          if(restored.date==="2026-02-04"&&restored.variables.d5CallPhase==="done"){
            restored=dispatch(work,{...restored,notifications:[]},"__day6__","2026-02-05");
          }
          if(restored.date==="2026-02-05"&&restored.variables.d6MorningVisitPending===true){
            restored={...dispatch(work,{...restored,notifications:[]},"d6-evening",""),clockRemainderMs:0};
          }
          if(restored.date==="2026-02-09"&&restored.variables.departureCall){
            const variables=Object.fromEntries(Object.entries(restored.variables).filter(([key])=>!key.startsWith("departureCall")));
            restored={...restored,variables,notifications:restored.notifications.filter(n=>n!=="电话：1个未接来电")};
          }
          if(restored.date==="2026-02-12"){
            if(restored.variables.d13StoryVersion!==2){
              const variables=Object.fromEntries(Object.entries(restored.variables).filter(([key])=>!key.startsWith("d13")));
              const ui={...restored.ui,kakao:Object.fromEntries(Object.entries(restored.ui?.kakao||{}).filter(([key])=>!key.startsWith("d13")&&!key.startsWith("storyViewed:d13"))),notes:Object.fromEntries(Object.entries(restored.ui?.notes||{}).filter(([key])=>!key.startsWith("day13")))};
              restored=dispatch(work,{...restored,variables,ui,unlocked:restored.unlocked.filter(id=>!id.startsWith("d13-")),read:restored.read.filter(id=>!id.startsWith("d13-")),completed:restored.completed.filter(id=>!id.startsWith("d13-")),scheduled:restored.scheduled?.filter(entry=>!entry.nodeId.startsWith("d13-")),notifications:[]},"__day13__","2026-02-12");
            }
            if(restored.variables.d13Phase==="visit"){
              restored={...setLateStoryPhase(dispatch(work,{...restored,notifications:[]},"d13-evening",""),13,"evening"),clockRemainderMs:0};
            }else if(restored.variables.d13Phase==="done"){
              restored=dispatch(work,{...restored,notifications:[]},"__day14__","2026-02-13");
            }
          }
          if(restored.date==="2026-02-06"&&restored.variables.d7StoryVersion!==2){
            const count=Number(restored.ui?.kakao?.d7ReplyCount??0);
            restored={...restored,variables:{...restored.variables,d7StoryVersion:2}};
            if(count>=3)restored={...restored,unlocked:[...new Set([...restored.unlocked,"d7-middle-1","d7-middle-2"])]};
          }
          if(devTestMode)restored=completeDeveloperHistory(work,restored,testDay);
          if(restored.date==="2026-02-11"&&["night","music","playing","done"].includes(String(restored.variables.departureRain))&&!restored.unlocked.includes("d12-night-1")){
            const rain=String(restored.variables.departureRain);
            restored={...restored,unlocked:[...new Set([...restored.unlocked,...Array.from({length:rain==="night"?2:9},(_,i)=>"d12-night-"+(i+1))])],notifications:rain==="night"?["KakaoTalk:睡了吗","KakaoTalk:外面打雷了"]:restored.notifications};
          }
          setOwn(restored);
          if (!devTestMode) setSaveMenu(true);
        }
        else {
          setOwn(
            devTestMode
              ? createDayTestRuntime(work, testDay)
              : dispatch(work, initialRuntime(work), "start"),
          );
          if (saved)
            setLoadError(
              devTestMode
                ? "测试存档版本已更新，已重新建立当天测试起点。"
                : "作品已更新，已开始新的进度。",
            );
        }
        setReady(true);
      })
      .catch(() => {
        setOwn(
          devTestMode
            ? createDayTestRuntime(work, testDay)
            : dispatch(work, initialRuntime(work), "start"),
        );
        setLoadError("无法读取本地存档。本次仍可游玩。");
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, [work.id, work.updatedAt, creator, external, devTestMode, testSaveKey, testDay, testLoadRequest]);
  useEffect(() => {
    if (!creator && !external && ready && !saveMenu)
      void db.saves
        .put({ id: testSaveKey, state: own })
        .catch(() => setLoadError("存档失败，请检查浏览器存储权限。"));
  }, [own, creator, work.id, external, ready, testSaveKey, saveMenu]);
  useEffect(() => {
    if (creator || !ready || saveMenu || screenOff || endingGameFinished) return;
    let lastTickAt = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = Math.max(0, Math.min(now - lastTickAt, 60000));
      lastTickAt = now;
      const previous = runtimeRef.current;
      const dayTwoExploreActive = previous.date==="2026-02-01" && previous.variables.d2MorningExplore===true && previous.variables.d2AfternoonReady!==true;
      const dayFourExploreActive = previous.variables.d4ExploreStarted === true;
      const dayFiveExploreActive = previous.variables.d5ExploreStarted === true;
      const daySixExploreActive = previous.variables.d6ExploreStarted === true;
      const daySevenExploreStart = previous.variables.d7ExploreStartedAt;
      const daySevenExploreActive = previous.date === "2026-02-06" &&
        typeof daySevenExploreStart === "number" && previous.ui?.notes?.day7DiaryReady !== true;
      const dayEightExploreStart = previous.variables.d8ExploreStartedAt;
      const dayEightExploreActive = previous.date === "2026-02-07" &&
        typeof dayEightExploreStart === "number" && previous.ui?.notes?.day8DiaryReady !== true;
      const dayEightFinalExploreStart = previous.variables.d8FinalExploreStartedAt;
      const dayEightFinalExploreActive = previous.date === "2026-02-07" && typeof dayEightFinalExploreStart === "number";
      const dayNineExploreStart = previous.variables.d9ExploreStartedAt;
      const dayNineExploreActive = previous.date === "2026-02-08" && typeof dayNineExploreStart === "number";
      const lateExploreDay = ["2026-02-09","2026-02-10","2026-02-11","2026-02-12"].indexOf(previous.date || "") + 10;
      const lateExploreStart = previous.variables[`d${lateExploreDay}ExploreStartedAt`];
      const lateExploreActive = lateExploreDay >= 10 && previous.variables[`d${lateExploreDay}Phase`] === "explore" && typeof lateExploreStart === "number";
      const day13VisitActive=previous.date==="2026-02-12" && previous.variables.d13Phase==="morningExplore";
      if (locked && !day13VisitActive && !dayTwoExploreActive && !dayFourExploreActive && !dayFiveExploreActive && !daySixExploreActive && !daySevenExploreActive && !dayEightExploreActive && !dayEightFinalExploreActive && !dayNineExploreActive && !lateExploreActive) return;
      if (previous.date==="2026-02-04" && ["ringing","talk","done"].includes(String(previous.variables.d5CallPhase))) return;
      if (previous.date==="2026-02-05" && previous.variables.d6MorningVisitPending===true) return;
      if (isMainStory && ["night","music","playing","done"].includes(String(previous.variables.departureRain)) && previous.date === "2026-02-11") return;
      if(previous.date==="2026-02-01" && previous.variables.d2CheckPending===true && dayTwoCheckTimer.current!==undefined)return;
      if(previous.date==="2026-02-12" && ["visit","done"].includes(String(previous.variables.d13Phase)))return;
      let next = advance(work, previous, elapsed, realMsPerGameMinute);
      if (app === "kakao") next.notifications = previous.notifications;
      const gameMinute = (state: Runtime) => {
        const [hour, minute] = state.time.split(":").map(Number);
        return hour * 60 + minute;
      };
      const nextGameMinute = gameMinute(next);
      if(dayTwoExploreActive && dayTwoCheckTimer.current===undefined && (previous.variables.d2CheckPending===true || nextGameMinute>=840 || nextGameMinute<660)){
        update({...next,time:"14:00",clockRemainderMs:0,variables:{...next.variables,d2CheckPending:true}});
        setBanner("");setExploreHint(false);setKeyboard(false);
        dayTwoCheckTimer.current=window.setTimeout(()=>{
          darkenForNextDay("下午17:00");
          dayTwoCheckTimer.current=window.setTimeout(()=>{
            const current=runtimeRef.current;
            const afternoon=dispatch(work,{...current,notifications:[]},"d2-afternoon","");
            update({...afternoon,clockRemainderMs:0,variables:{...afternoon.variables,d2MorningExplore:false}});
            dayTwoCheckTimer.current=undefined;setScreenOff(false);setDayTransitionLabel("");setLocked(true);
          },3000);
        },3500);
        return;
      }
      if(day13VisitActive && lateDayTimer.current===undefined && (nextGameMinute>=900||nextGameMinute<660)){
        update({...setLateStoryPhase(next,13,"visit"),time:"15:00",clockRemainderMs:0,variables:{...next.variables,d13Phase:"visit",d13VisitPending:true}});
        setBanner("");setExploreHint(false);setKeyboard(false);
        lateDayTimer.current=window.setTimeout(()=>{
          darkenForNextDay("晚上21:00");
          lateDayTimer.current=window.setTimeout(()=>{
            const evening=dispatch(work,{...runtimeRef.current,notifications:[]},"d13-evening","");
            update({...setLateStoryPhase(evening,13,"evening"),clockRemainderMs:0});
            lateDayTimer.current=undefined;setScreenOff(false);setDayTransitionLabel("");setLocked(true);
          },3000);
        },3500);return;
      }
      if(isMainStory)next=tickFoodOrders(next,(nextGameMinute-gameMinute(previous)+1440)%1440);
      const elapsedGameMinutes = (startedAt: number) =>
        (nextGameMinute - startedAt + 1440) % 1440;
      const dayEightFinalTimeMet = dayEightFinalExploreActive && explorationTimeMet(dayEightFinalExploreStart,nextGameMinute,previous.variables.d8FinalExploreTimeMet);
      const dayNineTimeMet = dayNineExploreActive && explorationTimeMet(dayNineExploreStart,nextGameMinute,previous.variables.d9ExploreTimeMet);
      const lateTimeMet = lateExploreActive && explorationTimeMet(lateExploreStart,nextGameMinute,previous.variables[`d${lateExploreDay}ExploreTimeMet`]);
      const dayFourTimeMet = dayFourExploreActive && explorationTimeMet(previous.variables.d4ExploreStartedAt,nextGameMinute,previous.variables.d4ExploreTimeMet,90);
      const daySixTimeMet = daySixExploreActive && explorationTimeMet(previous.variables.d6ExploreStartedAt,nextGameMinute,previous.variables.d6ExploreTimeMet,0);
      const mayTransition = !protectsDayTransition(activeAppRef.current,keyboard);
      const dayNineExploreFinished = dayNineTimeMet && mayTransition;
      const newlyMet:Record<string,boolean>={};
      if(dayEightFinalTimeMet&&previous.variables.d8FinalExploreTimeMet!==true)newlyMet.d8FinalExploreTimeMet=true;
      if(dayNineTimeMet&&previous.variables.d9ExploreTimeMet!==true)newlyMet.d9ExploreTimeMet=true;
      if(lateTimeMet&&previous.variables[`d${lateExploreDay}ExploreTimeMet`]!==true)newlyMet[`d${lateExploreDay}ExploreTimeMet`]=true;
      if(dayFourTimeMet&&previous.variables.d4ExploreTimeMet!==true)newlyMet.d4ExploreTimeMet=true;
      if(daySixTimeMet&&previous.variables.d6ExploreTimeMet!==true)newlyMet.d6ExploreTimeMet=true;
      if(Object.keys(newlyMet).length)next.variables={...next.variables,...newlyMet};
      const dayEightExploreFinished = dayEightExploreActive && elapsedGameMinutes(dayEightExploreStart) >= 90;
      if (dayEightExploreFinished) {
        next.ui = { ...next.ui, notes: { ...next.ui?.notes, day8DiaryReady: true } };
      }
      const daySevenExploreFinished = daySevenExploreActive && elapsedGameMinutes(daySevenExploreStart) >= 180;
      if (daySevenExploreFinished) {
        next.ui = { ...next.ui, notes: { ...next.ui?.notes, day7DiaryReady: true } };
      }
      const dayFourExploreFinished = dayFourTimeMet && mayTransition && dayFourTimer.current===undefined;
      const dayFiveExploreStart = previous.variables.d5ExploreStartedAt;
      const dayFiveTimeMet = previous.variables.d5ExploreTimeMet === true ||
        (dayFiveExploreActive && typeof dayFiveExploreStart === "number" && elapsedGameMinutes(dayFiveExploreStart) >= 120);
      const dayFiveExploreFinished = dayFiveExploreActive && dayFiveTimeMet && hasDayFiveSocialView(next) && !["twitter","threads"].includes(activeAppRef.current);
      if (dayFiveTimeMet && previous.variables.d5ExploreTimeMet !== true) {
        next.variables = { ...next.variables, d5ExploreTimeMet: true };
        setExploreHint(true);
      }
      const daySixExploreFinished = daySixTimeMet && mayTransition;
      if (daySixExploreFinished) {
        next.variables = {
          ...next.variables,
          d6ExploreStarted: false,
          d6ExploreCompleted: true,
        };
      }
      if (dayFiveExploreFinished) {
        next.variables = {
          ...next.variables,
          d5ExploreStarted: false,
          d5ExploreCompleted: true,
        };
      }
      runtimeRef.current = next;
      const changed =
        next.time !== previous.time ||
        next.trace.join() !== previous.trace.join() ||
        (next.scheduled?.length ?? 0) !== (previous.scheduled?.length ?? 0) ||
        (next.scheduled?.length ?? 0) > 0 ||
        Math.floor((next.elapsedMs ?? 0) / 5000) !==
          Math.floor((previous.elapsedMs ?? 0) / 5000);
      if (changed || Object.keys(newlyMet).length>0 || (dayFiveTimeMet && previous.variables.d5ExploreTimeMet !== true) || dayFourExploreFinished || dayFiveExploreFinished || daySixExploreFinished || daySevenExploreFinished || dayEightExploreFinished || dayNineExploreFinished) update(next);
      if (lateTimeMet && mayTransition && lateDayTimer.current === undefined) {
        if(isMainStory && lateExploreDay===12 && !previous.variables.departureRain){
          setScreenOff(true); setDayTransitionLabel(""); setKeyboard(false); setApp(""); setPanel(""); setFolder(""); setExploreHint(false); setBanner("");
          lateDayTimer.current=window.setTimeout(()=>{
            const current=runtimeRef.current;
            update({...setLateStoryPhase(current,12,"night"),time:"00:47",clockRemainderMs:0,unlocked:[...new Set([...current.unlocked,"d12-night-1","d12-night-2"])],notifications:["KakaoTalk:睡了吗","KakaoTalk:外面打雷了"],variables:{...current.variables,d12Phase:"night",departureRain:"night"}});
            lateDayTimer.current=undefined;setLocked(false);setScreenOff(false);
          },3000);return;
        }
        const nextDay = lateExploreDay + 1;
        const date = "2026-02-" + String(nextDay - 1).padStart(2,"0");
        const labels: Record<number,string> = {11:"第十一天",12:"第十二天",13:"第十三天",14:"第十四天"};
        darkenForNextDay(labels[nextDay]);
        lateDayTimer.current = window.setTimeout(() => {
          update(dispatch(work, { ...runtimeRef.current, notifications: [] }, `__day${nextDay}__`, date));
          lateDayTimer.current = undefined;
          setScreenOff(false);
          setDayTransitionLabel("");
        }, 3000);
      }
      if (dayEightFinalTimeMet && mayTransition && dayEightTransitionTimer.current===undefined) {
        darkenForNextDay("第九天");
        dayEightTransitionTimer.current=window.setTimeout(()=>{
          update(dispatch(work,{...runtimeRef.current,notifications:[]},"__day9__","2026-02-08"));
          dayEightTransitionTimer.current=undefined;setScreenOff(false);setDayTransitionLabel("");
        },3000);
      }
      if (dayNineExploreFinished && dayNineTransitionTimer.current === undefined) {
        darkenForNextDay("第十天");
        dayNineTransitionTimer.current = window.setTimeout(() => {
          update(dispatch(work, { ...runtimeRef.current, notifications: [] }, "__day10__", "2026-02-09"));
          dayNineTransitionTimer.current = undefined;
          setScreenOff(false);
          setDayTransitionLabel("");
        }, 3000);
      }
      if (dayFourExploreFinished) {
        setBanner("");setExploreHint(false);
        update({...next,variables:{...next.variables,d4CheckupPending:true}});
        dayFourTimer.current=window.setTimeout(()=>{
          darkenForNextDay("20:00");
          dayFourTimer.current=window.setTimeout(()=>{
            const current=runtimeRef.current;
            const evening=dispatch(work,{...current,notifications:[],variables:{...current.variables,d4CheckupPending:false}},"d4-evening","");
            update({...evening,clockRemainderMs:0});
            dayFourTimer.current=undefined;setLocked(false);setScreenOff(false);setDayTransitionLabel("");setBanner("");
          },3000);
        },3500);
      }
      if (previous.date==="2026-02-04" && previous.variables.d5SupplementExited===true && !previous.variables.d5CallPhase && (nextGameMinute>=1200 || nextGameMinute<900)) {
        update({...next,time:"20:00",clockRemainderMs:0,variables:{...next.variables,d5CallPhase:"ringing"}});
        setKeyboard(false);setExploreHint(false);setBanner("");return;
      }
      if (previous.date==="2026-02-05" && next.unlocked.includes("d6-msg-08") && previous.variables.d6MorningVisitDone!==true && previous.variables.d6MorningVisitPending!==true && daySixTransitionTimer.current===undefined) {
        if(previous.variables.d6MorningExplore!==true){update({...next,variables:{...next.variables,d6MorningExplore:true}});setBanner("");setExploreHint(true);return;}
        if(nextGameMinute>=840 || nextGameMinute<660) {
          update({...next,time:"14:00",clockRemainderMs:0,variables:{...next.variables,d6MorningVisitPending:true,d6MorningExplore:false}});
          setExploreHint(false);setBanner("");setKeyboard(false);
          daySixTransitionTimer.current=window.setTimeout(()=>{
            darkenForNextDay("晚上21:00");
            daySixTransitionTimer.current=window.setTimeout(()=>{
              update({...dispatch(work,{...runtimeRef.current,notifications:[]},"d6-evening",""),clockRemainderMs:0});
              daySixTransitionTimer.current=undefined;setScreenOff(false);setDayTransitionLabel("");
            },3000);
          },3500);return;
        }
      }
      if (daySixExploreFinished) {
        darkenForNextDay("第七天");
        window.setTimeout(() => {
          const current = runtimeRef.current;
          const nextDay = dispatch(work, current, "__day7__", "2026-02-06");
          update(nextDay);
          setScreenOff(false);
          setDayTransitionLabel("");
        }, 3000);
      }
      if (dayFiveExploreFinished) {
        setBanner("");
        update(dispatch(work, runtimeRef.current, "d5-explore-finished", ""));
        setExploreHint(true);
      }
    }, 200);
    return () => clearInterval(interval);
  }, [creator, ready, saveMenu, app, locked, screenOff, endingGameFinished, realMsPerGameMinute, keyboard, work.id, work.updatedAt]);
  const event = (event: string, target: string) => {
    if (!creator) {
      const next = dispatch(work, runtimeRef.current, event, target);
      if (app === "kakao") next.notifications = runtimeRef.current.notifications;
      update(next);
    }
  };
  function setLateStoryPhase(state: Runtime, day: number, phase: string): Runtime {
    const [hour, minute] = state.time.split(":").map(Number);
    return {
      ...state,
      variables: { ...state.variables, [`d${day}Phase`]: phase,
        ...(phase === "explore" ? { [`d${day}ExploreStartedAt`]: hour * 60 + minute } : {}) },
      ui: { ...state.ui,
        notes: { ...state.ui?.notes, [`day${day}DiaryReady`]: phase === "diary" },
        kakao: { ...state.ui?.kakao, [`d${day}Phase`]: phase },
      },
    };
  }
  const finishOnNotesExit = (current: Runtime, previousApp: string) => {
    if (creator) return false;
    const finished = recordEndingNotesExit(current,previousApp);
    if (finished === current) return false;
    activeAppRef.current = "";
    setKeyboard(false);
    setPanel("");
    setFolder("");
    setBanner("");
    setExploreHint(false);
    setApp("");
    setEndingSequencePlaying(true);
    update(finished);
    return true;
  };
  const closeCurrentApp = () => {
    const currentDay = runtimeRef.current;
    if (currentDay.variables.endingGameFinished === true || finishOnNotesExit(currentDay,app)) return;
    activeAppRef.current = "";
    const chatViewed = (id: string) => hasStoryView(currentDay, "kakao", id);
    const noteViewed = (id: string) => hasStoryView(currentDay, "notes", id);
    if(!creator && app==="kakao" && currentDay.date==="2026-02-01"){
      if(currentDay.variables.d2AfternoonReady===true && currentDay.unlocked.includes("d2-extra-answer-8-1") && currentDay.variables.d2AfternoonExited!==true){
        setApp("");setKeyboard(false);setBanner("");
        update({...currentDay,variables:{...currentDay.variables,d2AfternoonExited:true},ui:{...currentDay.ui,instagram:{...currentDay.ui?.instagram,[storyViewKey("d2-instagram")]:false}}});
        setExploreHint(true);return;
      }
      if(currentDay.variables.d2AfternoonReady!==true && currentDay.variables.d2MorningExplore!==true && currentDay.unlocked.includes("d2-extra-player-1")){
        setApp("");setKeyboard(false);setBanner("");
        update({...currentDay,variables:{...currentDay.variables,d2MorningExplore:true}});
        setExploreHint(true);return;
      }
    }
    if (!creator && app==="instagram" && currentDay.date==="2026-02-01" && currentDay.variables.d2AfternoonExited===true && hasStoryView(currentDay,"instagram","d2-instagram")) {
      setApp("");setKeyboard(false);setBanner("");update({...currentDay,variables:{...currentDay.variables,d2InstagramExplored:true}});setExploreHint(false);setRepeatHint("2:diary");return;
    }
    if (app === "notes" && currentDay.date === "2026-02-04" && currentDay.variables.d5ExploreCompleted === true && currentDay.ui?.notes?.d5DiarySupplement === dayFiveSupplementText) {
      setApp("");setHomeRequest(value=>value+1);setKeyboard(false);setPanel("");setFolder("");setExploreHint(false);
      update({...currentDay,variables:{...currentDay.variables,d5SupplementExited:true}});return;
    }
    const lateDate = ["2026-02-09","2026-02-10","2026-02-11","2026-02-12","2026-02-13"].indexOf(currentDay.date || "") + 10;
    if (!creator && lateDate >= 10) {
      setApp("");
      setKeyboard(false);
      const phase = String(currentDay.variables[`d${lateDate}Phase`] || "");
      if (app === "notes" && (lateDate === 10 || lateDate === 12) && phase === "diary" && currentDay.ui?.notes?.[`day${lateDate}DiarySaved`] === true) {
        update(setLateStoryPhase(currentDay, lateDate, "explore"));
      } else if (app==="kakao" && lateDate===12 && phase==="night" && currentDay.variables.departureRain==="night" && currentDay.unlocked.includes("d12-night-9")) {
        update({...setLateStoryPhase(currentDay,12,"night"),variables:{...currentDay.variables,departureRain:"music",d12Phase:"night"}});
        setExploreHint(false);
      } else if (app === "instagram" && lateDate === 11 && phase === "ig" && hasStoryView(currentDay, "instagram", "d11-dinner-post")) {
        update(setLateStoryPhase(currentDay, 11, "chat"));
      } else if (app === "notes" && lateDate === 11 && phase === "diary" && currentDay.ui?.notes?.day11DiarySaved === true) {
        update(setLateStoryPhase(currentDay, 11, "final"));
      } else if (app==="kakao" && lateDate===13 && (!phase||phase==="morning") && currentDay.unlocked.includes("d13-shiyu-8")) {
        update(setLateStoryPhase(currentDay,13,"morningExplore"));setExploreHint(true);
      } else if (app==="kakao" && lateDate===13 && phase==="evening" && currentDay.unlocked.includes("d13-shiyu-14")) {
        update(setLateStoryPhase(currentDay,13,"diary"));setExploreHint(true);
      } else if (app==="notes" && lateDate===13 && phase==="diary" && currentDay.ui?.notes?.day13DiarySaved===true && lateDayTimer.current===undefined) {
        update(setLateStoryPhase(currentDay,13,"done"));setExploreHint(false);
        lateDayTimer.current=window.setTimeout(()=>{
          darkenForNextDay("第十四天");
          lateDayTimer.current=window.setTimeout(()=>{
            update(dispatch(work,{...runtimeRef.current,notifications:[]},"__day14__","2026-02-13"));
            lateDayTimer.current=undefined;setScreenOff(false);setDayTransitionLabel("");
          },3000);
        },3000);
      } else if (app === "instagram" && lateDate === 14 && endingAvailable(currentDay)) {
        const next = recordIgExit(currentDay,"instagram");
        if (next !== currentDay) update(next);
      } else if (app === "instagram" && lateDate === 14 && (phase === "free" || phase === "profile") && hasStoryView(currentDay, "instagram", "d14-cleared-profile")) {
        const viewed = dispatch(work,currentDay,"d14-profile-viewed","");
        const exited = dispatch(work,viewed,"d14-profile-exited","");
        update(setLateStoryPhase(exited,14,"failed"));
      }
      return;
    }
    if (!creator && currentDay.date === "2026-02-08") {
      setApp("");
      if (currentDay.date === "2026-02-08") {
        if (app === "notes" && currentDay.ui?.notes?.day9DiarySaved === true && currentDay.variables.d9ChatReady !== true) {
          const next = dispatch(work, currentDay, "d9-notes-exited", "");
          update({ ...next, variables:{...next.variables,d9ShoppingVersion:2}, ui: { ...next.ui, kakao: { ...next.ui?.kakao, d9AfterDiary: true,d9IntroTime:next.date+" "+next.time } } });
        }
      }
      return;
    }
    if (!creator && currentDay.date === "2026-02-07") {
      setApp("");
      if (app === "notes" && currentDay.ui?.notes?.day8DiarySaved === true && currentDay.ui?.kakao?.d8AfterDiary !== true) {
        update({
          ...currentDay,
          ui: { ...currentDay.ui, kakao: { ...currentDay.ui?.kakao, d8AfterDiary: true } },
        });
      }
      return;
    }
    if (!creator && currentDay.date === "2026-02-06") {
      setApp("");
      if (app !== "notes") return;
      if (currentDay.ui?.notes?.day7DiarySaved === true) {
        if (daySevenTransitionTimer.current !== undefined) return;
        daySevenTransitionTimer.current = window.setTimeout(() => {
          darkenForNextDay("第八天");
          daySevenTransitionTimer.current = window.setTimeout(() => {
            update(dispatch(work, { ...runtimeRef.current, notifications: [] }, "__day8__", "2026-02-07"));
            daySevenTransitionTimer.current = undefined;
            setScreenOff(false);
            setDayTransitionLabel("");
          }, 3000);
        }, 3000);
      } else if (noteViewed("d7-recovery-note") &&
        typeof currentDay.variables.d7ExploreStartedAt !== "number"
      ) {
        const [hour, minute] = currentDay.time.split(":").map(Number);
        update({
          ...currentDay,
          variables: { ...currentDay.variables, d7ExploreStartedAt: hour * 60 + minute },
        });
      }
      return;
    }
    if (currentDay.date === "2026-02-05") {
      setApp("");
      if (app === "kakao" && chatViewed("d6-msg-15") &&
        currentDay.variables.d6KakaoExited !== true
      ) {
        const next = dispatch(work, currentDay, "d6-kakao-exited", "");
        update({ ...next, ui: { ...next.ui, notes: { ...next.ui?.notes, day6DiaryReady: true } } });
        setExploreHint(true);
      } else if (
        app === "notes" &&
        currentDay.ui?.notes?.day6DiarySaved === true &&
        currentDay.variables.d6KakaoExited === true &&
        daySixTransitionTimer.current === undefined
      ) {
        update({ ...currentDay, variables: { ...currentDay.variables, d6ExploreStarted: false, d6ExploreCompleted: true } });
        setKeyboard(false);
        setPanel("");
        setFolder("");
        setBanner("");
        setExploreHint(false);
        daySixTransitionTimer.current = window.setTimeout(() => {
          if (runtimeRef.current.date !== "2026-02-05") { daySixTransitionTimer.current = undefined; return; }
          darkenForNextDay("第七天");
          daySixTransitionTimer.current = window.setTimeout(() => {
            const current = runtimeRef.current;
            update(dispatch(work, { ...current, notifications: [] }, "__day7__", "2026-02-06"));
            daySixTransitionTimer.current = undefined;
            setScreenOff(false);
            setDayTransitionLabel("");
          }, 3000);
        }, 3000);
      }
      return;
    }
    const finishedDayOne =
      app === "notes" &&
      currentDay.date === "2026-01-31" &&
      noteViewed("d1-shared-note") &&
      !dayOneTransitionStarted.current;
    const finishedDayTwo =
      app === "notes" &&
      currentDay.date === "2026-02-01" &&
      currentDay.variables.d2AfternoonExited===true && currentDay.variables.d2InstagramExplored===true &&
      runtimeRef.current.ui?.notes?.diarySaved === true &&
      !dayTwoTransitionStarted.current;
    const finishedDayThree =
      app === "notes" &&
      runtimeRef.current.date === "2026-02-02" &&
      runtimeRef.current.ui?.notes?.day3DiarySaved === true &&
      !dayThreeTransitionStarted.current;
    const finishedDayThreePhotos =
      app === "photos" &&
      currentDay.date === "2026-02-02" &&
      currentDay.variables.d3VideoWatched === true &&
      currentDay.unlocked.includes("d3-mango-video") &&
      currentDay.variables.d3VideoFinished !== true;
    const finishedDayFourNotes = app==="notes" && currentDay.date==="2026-02-03" && currentDay.ui?.notes?.day4DiarySaved===true && currentDay.variables.d4KakaoExited===true;
    const finishedDayFiveNotes =
      app === "notes" &&
      runtimeRef.current.date === "2026-02-04" &&
      runtimeRef.current.ui?.notes?.day5DiarySaved === true &&
      runtimeRef.current.variables.d5NotesExited !== true;
    setApp("");
    if (finishedDayThreePhotos) {
      event("__d3-album-exited__", "d3-mango-video");
    }
    if (finishedDayFourNotes && dayFourTimer.current===undefined) {
      dayFourTimer.current=window.setTimeout(()=>{
        darkenForNextDay("第五天");
        dayFourTimer.current=window.setTimeout(()=>{
          update(dispatch(work,{...runtimeRef.current,notifications:[]},"__day5__","2026-02-04"));
          dayFourTimer.current=undefined;setScreenOff(false);setDayTransitionLabel("");
        },3000);
      },3000);
    }
    if (finishedDayFiveNotes) {
      event("d5-notes-exited", "");
    }
    if (finishedDayOne || finishedDayTwo || finishedDayThree) {
      if (finishedDayOne) dayOneTransitionStarted.current = true;
      if (finishedDayTwo) dayTwoTransitionStarted.current = true;
      if (finishedDayThree) dayThreeTransitionStarted.current = true;
      if (dayOneExitTimer.current) window.clearTimeout(dayOneExitTimer.current);
      dayOneExitTimer.current = window.setTimeout(() => {
        const nextDate = finishedDayOne ? "2026-02-01" : finishedDayTwo ? "2026-02-02" : "2026-02-03";
        const dayNumber = Math.round((Date.parse(nextDate + "T00:00:00Z") - Date.parse("2026-01-31T00:00:00Z")) / 86400000) + 1;
        const dayLabels = ["", "第一天", "第二天", "第三天", "第四天", "第五天"];
        darkenForNextDay(dayLabels[dayNumber] ?? `第${dayNumber}天`);
        const nextEvent = finishedDayOne ? "__day2__" : finishedDayTwo ? "__day3__" : "__day4__";
        const previousDayState = runtimeRef.current;
        const nextDay = dispatch(
          work,
          { ...previousDayState, notifications: [] },
          nextEvent,
          nextDate,
        );
        // Preserve all existing chat history and per-app UI state across day transitions.
        const preservedMessages = { ...nextDay.messages };
        for (const [appId, history] of Object.entries(previousDayState.messages ?? {})) {
          const additions = preservedMessages[appId] ?? [];
          preservedMessages[appId] = [
            ...history,
            ...additions.filter((item) => !history.some((oldItem) => oldItem.id === item.id)),
          ];
        }
        nextDay.messages = preservedMessages;
        nextDay.ui = { ...previousDayState.ui, ...nextDay.ui };
        window.setTimeout(() => {
          update({
            ...nextDay,
            date: nextDate,
            time: finishedDayOne ? "11:00" : "13:00",
            clockRemainderMs: 0,
          });
          setScreenOff(false);
          setDayTransitionLabel("");
        }, 3000);
      }, 3000);
    }
  };
  const captureApp = () => {
    if (!app) return;
    const current = shell.current?.querySelector<HTMLElement>(".app-screen");
    if (!current) return;
    const snapshot = current.cloneNode(true) as HTMLElement;
    snapshot.style.transform = "none";
    snapshot.style.opacity = "1";
    snapshot.style.filter = "none";
    snapshot.style.borderRadius = "0";
    snapshot.querySelectorAll("audio").forEach((el) => el.remove());
    snapshot.querySelectorAll("video").forEach((el) => {
      el.removeAttribute("autoplay");
      el.removeAttribute("src");
    });
    snapshot.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    appSnapshots.current.set(app, snapshot);
    for (const id of appSnapshots.current.keys())
      if (!recent.includes(id) && id !== app) appSnapshots.current.delete(id);
  };
  const open = (id: string) => {
    if (!storyLayout.apps.some((a) => a.id === id && a.installed)) return;
    if (!creator && (runtimeRef.current.variables.endingGameFinished === true || (id !== "notes" && finishOnNotesExit(runtimeRef.current,activeAppRef.current)))) return;
    if (!creator && id !== "instagram" && activeAppRef.current === "instagram") {
      const current = runtimeRef.current;
      const next = recordIgExit(current,"instagram");
      if (next !== current) update(next);
    }
    if (!creator && id === "instagram") {
      const current = runtimeRef.current;
      if (current.date === "2026-02-10" && current.variables.d11Phase === "ig" && typeof current.ui?.instagram?.d11PostTime !== "string") {
        const next = dispatch(work, current, "d11-ig-open", "");
        update({ ...next, ui: { ...next.ui, instagram: { ...next.ui?.instagram, mymyTab: "主页", d11PostTime: current.date + " " + current.time } } });
      }
      if (current.date === "2026-02-13" && ["free","profile"].includes(String(current.variables.d14Phase))) {
        const opened = dispatch(work,current,"d14-profile-opened","");
        const next = setLateStoryPhase(opened,14,"profile");
        update({ ...next, variables: { ...next.variables, d14ProfileCleared: true },
          ui: { ...next.ui, instagram: { ...next.ui?.instagram, d14ProfileCleared: true, mymyTab: "个人主页" } } });
      }
    }
    if (!creator && id === "notes" && runtimeRef.current.variables.d2InstagramExplored === true) {
      update({ ...runtimeRef.current, ui: { ...runtimeRef.current.ui, notes: { ...runtimeRef.current.ui?.notes, instagramExplored: true } } });
    }
    if (!creator && (
      (id === "instagram" && ((s.date || work.phone.date) === "2026-01-31" || s.date==="2026-02-01" && s.variables.d2AfternoonExited!==true)) ||
      (id!=="delivery" && s.variables[`appLocked:${id}`] === true)
    )) {
      setBanner(appUnavailableHint);
      return;
    }
    if(id==="kakao"&&!creator){const current=runtimeRef.current;update({...current,notifications:current.notifications.filter(n=>!/^KakaoTalk[:：]/.test(n))});setBanner("");}
    activeAppRef.current = id;
    setApp(id);
    setKeyboard(false);
    setRecent((v) => [id, ...v.filter((a) => a !== id)].slice(0, 8));
    setFolder("");
    setPanel("");
    onOpen?.(id);
    event("openApp", id);
  };
  const extraHint: {text:string;detail?:string;action?:()=>void}|null = departureDay===13&&s.variables.d13VisitPending===true ? {text:"下午哥哥来医院陪你了，先放下手机吧。"} : departureDay===2&&s.variables.d2CheckPending===true ? {text:"下午需要进行检查，先放下手机吧。"} : departureDay===6&&s.variables.d6MorningVisitPending===true ? {text:"下午哥哥来医院陪你了，先放下手机吧。"} : departureDay===4&&s.variables.d4CheckupPending===true ? {text:"下午需要进行检查，先放下手机吧。"} : rainPhase==="done"&&app ? {text:"晚安，退出当前软件后进入下一天。",detail:"点击返回桌面",action:()=>{closeCurrentApp();setKeyboard(false);setPanel("");}} : explorationWaitingForExit ? {text:departureDay===4?"自由探索时间已结束，请回到桌面。":"自由探索时间已结束，退出当前软件后进入下一天。"} : shoppingPending&&!coupangInstalled&&app!=="appstore"&&app!=="kakao" ? {text:"请打开 App Store，下载 Coupang。",action:()=>open("appstore")} : shoppingPending&&coupangInstalled&&app!=="coupang"&&app!=="kakao"&&app!=="appstore" ? {text:"请打开 Coupang，挑选出院当天的衣服。",action:()=>open("coupang")} : calendarPending&&app!=="calendar"&&app!=="kakao" ? {text:"请打开日历，添加出院日程。",action:()=>open("calendar")} : rainPhase==="night"&&app!=="kakao"&&!hasKakaoNotice ? {text:"请打开 KakaoTalk，查看新消息。",action:()=>open("kakao")} : rainPhase==="music"&&app!=="music" ? {text:"请打开音乐软件，播放睡前歌单。",action:()=>open("music")} : null;
  const installedApps = storyLayout.apps.filter((a) => a.installed);
  const apps = installedApps.filter((a) => a.visible);
  const unlock = (pin = "") => {
    if (!work.phone.passcode || pin === work.phone.passcode) {
      const appId = appAfterUnlock.current;
      appAfterUnlock.current = "";
      setLocked(false);
      setPinOpen(false);
      event("password", pin);
      if (appId) open(appId);
    } else {
      setPinError("密码不正确");
      setPinOpen(true);
    }
  };
  useEffect(() => {
    if (app && !storyLayout.apps.some((a) => a.id === app && a.installed)) setApp("");
  }, [app, storyLayout.apps]);
  const displayTime = creator ? work.phone.time : s.time || work.phone.time;
  const plugin = getApp(app);
  const dismissNotice = (index: number) =>
    update({
      ...runtimeRef.current,
      notifications: runtimeRef.current.notifications.filter(
        (_, i) => i !== index,
      ),
    });
  const dismissVisibleNotice = (index: number) => {
    const originalIndex = visibleNoticeIndexes[index];
    if (originalIndex !== undefined) dismissNotice(originalIndex);
  };
  useEffect(() => {
    if (!locked && app !== "kakao" && work.phone.notifications && noticeCount > noticesSeen.current) {
      setBanner(latestNotice);
    }
    noticesSeen.current = noticeCount;
  }, [noticeCount, latestNotice, locked, app, work.phone.notifications]);
  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => {
      const current = runtimeRef.current.notifications;
      const index = current.lastIndexOf(banner);
      if (index >= 0) dismissNotice(index);
      setBanner((visible) => visible === banner ? "" : visible);
    }, banner === appUnavailableHint ? HINT_DELAY_MS + 7500 : 7500);
    return () => window.clearTimeout(timer);
  }, [banner]);
  const restMessageSent = s.unlocked.includes("d1-shiyu-reply-04");
  const dayTwoExploreReady = s.date === "2026-02-01" && s.variables.d2AfternoonExited===true;
  useEffect(() => {
    if (creator || !restMessageSent || exploreHintShown.current) return;
    exploreHintShown.current = true;
    const timer = window.setTimeout(() => setExploreHint(true), HINT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [creator, restMessageSent]);
  useEffect(() => {
    if (creator || !dayTwoExploreReady || dayTwoExploreHintShown.current) return;
    dayTwoExploreHintShown.current = true;
    setExploreHint(true);
  }, [creator, dayTwoExploreReady]);
  useEffect(() => {
    if (creator || !dayThreeExploreReady || dayThreeExploreHintShown.current) return;
    dayThreeExploreHintShown.current = true;
    setExploreHint(true);
  }, [creator, dayThreeExploreReady]);
  useEffect(() => {
    if (creator || locked || screenOff || !ready || saveMenu || !dayThreeVideoReady || app === "photos" || app === "kakao" ||
      dayThreeVideoHintShown.current) return;
    dayThreeVideoHintShown.current = true;
    setExploreHint(true);
  }, [creator, locked, screenOff, ready, saveMenu, dayThreeVideoReady, app]);
  useEffect(() => {
    if (creator || locked || screenOff || !ready || saveMenu || !dayFourKktReady || app === "kakao" || dayFourKktHintShown.current) return;
    dayFourKktHintShown.current = true;
    setExploreHint(true);
  }, [creator, locked, screenOff, ready, saveMenu, dayFourKktReady, app]);
  useEffect(() => {
    if (creator || locked || !daySixKktReady || daySixKktHintShown.current) return;
    daySixKktHintShown.current = true;
    setExploreHint(true);
  }, [creator, locked, daySixKktReady]);
  useEffect(() => {
    if(creator || locked || s.date!=="2026-02-05" || s.variables.d6MorningVisitDone!==true || s.variables.d6KakaoExited===true) return;
    if(!s.unlocked.includes("d6-msg-15") && app!=="kakao") setExploreHint(true);
  },[creator,locked,s.date,s.variables.d6MorningVisitDone,s.variables.d6KakaoExited,s.unlocked,app]);
  useEffect(() => {
    if (creator || !dayFiveQuestionSent) return;
    const timer = window.setTimeout(() => {
      if (runtimeRef.current.variables.d5ExploreStarted === true) return;
      setBanner("");
      event("d5-player-three-sent", "");
      const current = runtimeRef.current;
      update({
        ...current,
        variables: {
          ...current.variables,
          d5ExploreStarted: true,
          d5ExploreStartedAt: Number(current.time.slice(0, 2)) * 60 + Number(current.time.slice(3, 5)),
        },
      });
      setExploreHint(true);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [creator, dayFiveQuestionSent]);
  useEffect(() => {
    if (creator || locked || !daySevenHint || daySevenHintShown.current === daySevenHint) return;
    daySevenHintShown.current = daySevenHint;
    setBanner("");
    setExploreHint(true);
  }, [creator, locked, daySevenHint]);
  useEffect(() => {
    if (creator || locked || !dayEightHint || dayEightHintShown.current === dayEightHint) return;
    dayEightHintShown.current = dayEightHint;
    setBanner("");
    setExploreHint(true);
  }, [creator, locked, dayEightHint]);
  useEffect(() => {
    if (creator || locked || !dayNineHint || dayNineHintShown.current === dayNineHint) return;
    dayNineHintShown.current = dayNineHint;
    setBanner("");
    setExploreHint(true);
  }, [creator, locked, dayNineHint]);
  // Hand-written exchanges advance as soon as the last authored answer arrives.
  // Read-only scenes still require viewing the actual chat, never just opening the app.
  useEffect(() => {
    if (creator || locked || screenOff || endingGameFinished || !ready || saveMenu) return;
    const current = runtimeRef.current;
    const has = (id: string) => current.unlocked.includes(id);
    const viewed = (id: string) => hasStoryView(current, "kakao", id);
    const [hour, minute] = current.time.split(":").map(Number);
    const now = hour * 60 + minute;
    const phase = String(current.variables[`d${lateDay}Phase`] || "");
    if (current.date === "2026-02-02" && viewed("d3-shiyu-evening-03") && app !== "kakao" && current.ui?.notes?.day3DiaryReady !== true) {
      update({ ...current, ui: { ...current.ui, notes: { ...current.ui?.notes, day3DiaryReady: true } } });
      setBanner(""); setExploreHint(true);
    } else if (current.date==="2026-02-03" && viewed("d4-shiyu-02") && !has("d4-shiyu-photo") && app!=="kakao" && activeAppRef.current!=="kakao" && current.variables.d4ExploreStarted!==true && current.variables.d4ExploreCompleted!==true) {
      update({...current,variables:{...current.variables,d4ExploreStarted:true,d4ExploreStartedAt:now}});setBanner("");setExploreHint(true);
    } else if (current.date === "2026-02-03" && viewed("d4-shiyu-10") && app !== "kakao" && activeAppRef.current !== "kakao" && current.variables.d4KakaoExited !== true) {
      const next=dispatch(work,current,"d4-kakao-exited","");update({...next,ui:{...next.ui,notes:{...next.ui?.notes,day4DiaryReady:true}}});setBanner("");setExploreHint(true);
    } else if (current.date === "2026-02-07" && has("d8-shiyu-6") && (!isMainStory || current.ui?.calendar?.dischargeSaved === true) && app !== "calendar" && typeof current.variables.d8FinalExploreStartedAt!=="number") {
      update({...current,variables:{...current.variables,d8FinalExploreStartedAt:now}});
      setExploreHint(true);
    } else if (current.date === "2026-02-07" && has("d8-shiyu-3") && typeof current.variables.d8ExploreStartedAt !== "number") {
      update({ ...current, variables: { ...current.variables, d8ExploreStartedAt: now } });
    } else if (current.date === "2026-02-08" && has("d9-shop-shiyu-7") && app!=="kakao" && typeof current.variables.d9ExploreStartedAt !== "number") {
      update({ ...current, variables: { ...current.variables, d9ExploreStartedAt: now } });
    } else if (lateDay === 10 && !phase && has("d10-shiyu-5")) {
      update(setLateStoryPhase(current,10,"diary"));
    } else if (lateDay === 11 && !phase && viewed("d11-intro-1") && viewed("d11-intro-2") && app!=="kakao" && activeAppRef.current!=="kakao") {
      update(setLateStoryPhase(current,11,"ig"));
    } else if (lateDay === 11 && phase === "chat" && viewed("d11-shiyu-4") && app!=="kakao" && activeAppRef.current!=="kakao") {
      update(setLateStoryPhase(current,11,"diary"));
    } else if (lateDay === 11 && phase === "final" && viewed("d11-shiyu-6") && app!=="kakao" && activeAppRef.current!=="kakao") {
      update(setLateStoryPhase(current,11,"explore"));
    } else if (lateDay === 12 && !phase && viewed("d12-intro-14") && app!=="kakao" && activeAppRef.current!=="kakao") {
      update(setLateStoryPhase(current,12,"diary"));
    } else if (lateDay===13 && (!phase||phase==="morning") && has("d13-shiyu-8") && app!=="kakao" && activeAppRef.current!=="kakao") {
      update(setLateStoryPhase(current,13,"morningExplore"));setExploreHint(true);
    } else if (lateDay===13 && phase==="evening" && has("d13-shiyu-14") && app!=="kakao" && activeAppRef.current!=="kakao") {
      update(setLateStoryPhase(current,13,"diary"));setExploreHint(true);
    } else if (lateDay === 14 && !phase && Number(current.ui?.kakao?.d14ReplyCount ?? 0) >= 3) {
      update(setLateStoryPhase(current,14,"free"));
    }
  }, [creator, locked, screenOff, endingGameFinished, ready, saveMenu, s.date, s.unlocked, s.ui, lateDay, latePhase, app]);
  useEffect(() => {
    const key = lateDay + ":" + latePhase + ":" + lateDayHint;
    if (creator || locked || saveMenu || !ready || !lateDayHint || lateDayHintShown.current === key) return;
    const current = runtimeRef.current;
    const persistedHint = lateDayHint === "finish" ? "endingFinishHintShown" : lateDayHint === "endingNotes" ? "endingNotesHintShown" : "";
    if (persistedHint && current.variables[persistedHint] === true) return;
    lateDayHintShown.current = key;
    if (persistedHint) update({ ...current, variables: { ...current.variables, [persistedHint]: true } });
    if(!(hasKakaoNotice&&(lateDayHint==="chat"||lateDayHint==="read")))setBanner("");
    setExploreHint(true);
  }, [creator, locked, ready, saveMenu, lateDay, latePhase, lateDayHint,hasKakaoNotice]);
  useEffect(() => {
    if (!exploreHint) return;
    const timer = window.setTimeout(() => setExploreHint(false), HINT_DELAY_MS + (lateDayHint === "finish" ? 15000 : lateDayHint === "endingNotes" ? 10000 : 7500));
    return () => window.clearTimeout(timer);
  }, [exploreHint, dayThreeVideoReady, dayFiveSupplementReady, dayFiveMissingSocial, daySevenHint, dayEightHint, dayNineHint, lateDayHint, latePhase, s.variables.d6KakaoExited]);
  useEffect(() => {
    if (!reminderKey || workingOnReminder) {
      reminderClock.current = null;
      setRepeatHint("");
      return;
    }
    const next = stepReminderClock(reminderClock.current,reminderKey,s.time,!!banner||exploreHint);
    reminderClock.current=next.clock;
    if(next.show) setRepeatHint(reminderKey);
  }, [reminderKey,s.time,banner,exploreHint,workingOnReminder]);
  useEffect(() => {
    // These steps previously appeared as system notifications. The first
    // display and any repeat now use the same pending-step text.
    if (!isMainStory ||
      !["4:diary", "5:first-diary", "5:chat","6:evening"].includes(reminderKey) ||
      workingOnReminder || initialInstructionShown.current === reminderKey) return;
    initialInstructionShown.current = reminderKey;
    setExploreHint(false);
    setRepeatHint(reminderKey);
  }, [reminderKey, isMainStory, workingOnReminder]);
  useEffect(() => {
    if(!repeatHint) return;
    const timer=window.setTimeout(()=>setRepeatHint(""), HINT_DELAY_MS + (repeatHint === "14:memory" ? 15000 : repeatHint === "14:deleted" ? 10000 : 7500));
    return ()=>window.clearTimeout(timer);
  }, [repeatHint]);
  // Additional scenes are saved separately from the original main-story phases.
  useEffect(()=>{
    if(!extrasEnabled||!ready||saveMenu||locked||screenOff)return;
    if(departureDay===13 && s.variables.departureTomorrowNotified!==true){
      const current=runtimeRef.current;
      update({...current,variables:{...current.variables,departureTomorrowNotified:true},notifications:[...current.notifications,...(validCart(current.ui?.coupang?.order).length?["Coupang:您的订单已送达"]:[]),"日历：距离出院还有1天","共享备忘录已更新"]});
    }else if(departureDay===9 && s.variables.d9ExploreStartedAt!==undefined && s.variables.departureChecklistNotified!==true){
      const current=runtimeRef.current;
      update({...current,variables:{...current.variables,departureChecklistNotified:true},notifications:[...current.notifications,"共享备忘录：出院前要做的事"]});
    }
  },[extrasEnabled,ready,saveMenu,locked,screenOff,departureDay,s.variables.departureTomorrowNotified,s.variables.departureChecklistNotified,s.variables.d9ExploreStartedAt]);
  useEffect(()=>{
    if(!extrasEnabled||!ready||saveMenu||screenOff||rainPhase!=="night"||app!=="kakao")return;
    const current=runtimeRef.current;
    const nextId=Array.from({length:9},(_,i)=>"d12-night-"+(i+1)).find(id=>!current.unlocked.includes(id));
    if(!nextId)return;
    const timer=window.setTimeout(()=>{const latest=runtimeRef.current;if(latest.variables.departureRain==="night")update({...latest,unlocked:[...new Set([...latest.unlocked,nextId])]});},1250);
    return()=>window.clearTimeout(timer);
  },[extrasEnabled,ready,saveMenu,screenOff,rainPhase,app,s.unlocked]);
  useEffect(()=>{
    if(!extrasEnabled||!ready||saveMenu||screenOff||rainPhase!=="playing")return;
    const timer=window.setTimeout(()=>{
      const current=runtimeRef.current;
      if(current.date==="2026-02-11"&&current.variables.departureRain==="playing")
        update({...current,variables:{...current.variables,departureRain:"done"}});
    },15000);
    return()=>window.clearTimeout(timer);
  },[extrasEnabled,ready,saveMenu,screenOff,rainPhase]);
  useEffect(()=>{
    if(!extrasEnabled||!ready||saveMenu||screenOff||rainPhase!=="done"||app||lateDayTimer.current!==undefined)return;
    darkenForNextDay("第十三天");
    lateDayTimer.current=window.setTimeout(()=>{
      update(dispatch(work,{...runtimeRef.current,notifications:[]},"__day13__","2026-02-12"));
      lateDayTimer.current=undefined;setScreenOff(false);setDayTransitionLabel("");
    },3000);
  },[extrasEnabled,ready,saveMenu,screenOff,rainPhase,app,keyboard]);
  const setDayFiveCall = (phase:string) => {
    const current=runtimeRef.current;
    if(current.date!=="2026-02-04" || current.variables.d5CallPhase==="done")return;
    update({...current,variables:{...current.variables,d5CallPhase:phase}});
    if(phase!=="done")return;
    setApp("");activeAppRef.current="";setKeyboard(false);setExploreHint(false);
    if(dayFiveTransitionTimer.current!==undefined)return;
    dayFiveTransitionTimer.current=window.setTimeout(()=>{
      darkenForNextDay("第六天");
      dayFiveTransitionTimer.current=window.setTimeout(()=>{
        update(dispatch(work,{...runtimeRef.current,notifications:[]},"__day6__","2026-02-05"));
        dayFiveTransitionTimer.current=undefined;setScreenOff(false);setDayTransitionLabel("");
      },3000);
    },3000);
  };
  const resetTransientTestState = () => {
    reminderClock.current=null;
    initialInstructionShown.current = "";
    setRepeatHint("");
    setEndingSequencePlaying(false);
    if (dayOneExitTimer.current) window.clearTimeout(dayOneExitTimer.current);
    dayOneTransitionStarted.current = false;
    dayTwoTransitionStarted.current = false;
    window.clearTimeout(dayTwoCheckTimer.current);dayTwoCheckTimer.current=undefined;
    dayTwoExploreHintShown.current = false;
    dayThreeExploreHintShown.current = false;
    dayThreeVideoFinished.current = false;
    dayThreeVideoHintShown.current = false;
    dayFourKktHintShown.current = false;
    window.clearTimeout(dayFourTimer.current);dayFourTimer.current=undefined;
    window.clearTimeout(dayFiveTransitionTimer.current);
    dayFiveTransitionTimer.current = undefined;
    setScreenOff(false);
    setDayTransitionLabel("");
    daySixKktHintShown.current = false;
    window.clearTimeout(daySixTransitionTimer.current);
    daySixTransitionTimer.current = undefined;
    dayEightHintShown.current = "";
    dayNineHintShown.current = "";
    lateDayHintShown.current = "";
    window.clearTimeout(lateDayTimer.current);
    lateDayTimer.current = undefined;
    window.clearTimeout(dayNineTransitionTimer.current);
    dayNineTransitionTimer.current = undefined;
    window.clearTimeout(dayEightTransitionTimer.current);
    dayEightTransitionTimer.current = undefined;
    window.clearTimeout(dayFadeTimer.current);
    dayFadeTimer.current = undefined;
    daySevenHintShown.current = "";
    window.clearTimeout(daySevenTransitionTimer.current);
    daySevenTransitionTimer.current = undefined;
    dayThreeTransitionStarted.current = false;
    exploreHintShown.current = false;
    noticesSeen.current = 0;
    setExploreHint(false);
    setBanner("");
    setApp("");
    setPanel("");
    setFolder("");
    setKeyboard(false);
    setLocked(true);
  };
  const enterSelectedTestDay = () => {
    if (!availableDays.includes(selectedTestDay)) return;
    resetTransientTestState();
    setReady(false);
    setTestDay(selectedTestDay);
    setTestLoadRequest((value) => value + 1);
    const url = new URL(window.location.href);
    url.searchParams.set("dev", "1");
    url.searchParams.set("day", String(selectedTestDay));
    window.history.replaceState({}, "", url);
  };
  const resetSelectedTestDay = async () => {
    if (!availableDays.includes(selectedTestDay)) return;
    resetTransientTestState();
    setReady(false);
    const saveId = `${work.id}::test-day-${selectedTestDay}`;
    await db.saves.delete(saveId);
    setTestDay(selectedTestDay);
    setTestLoadRequest((value) => value + 1);
    const url = new URL(window.location.href);
    url.searchParams.set("dev", "1");
    url.searchParams.set("day", String(selectedTestDay));
    window.history.replaceState({}, "", url);
  };
  const restartStory = async () => {
    await db.saves.delete(testSaveKey);
    resetTransientTestState();
    setScreenOff(false);
    setPinOpen(false);
    setQuickCamera(false);
    setConfirmRestart(false);
    update(dispatch(work, initialRuntime(work), "start"));
    setSaveMenu(false);
  };
  if (!ready) return <div className="phone-loading">正在恢复进度…</div>;
  if (!creator && !external && saveMenu)
    return (
      <div
        style={{
          minHeight: "100vh",
          width: "100%",
          display: "grid",
          placeItems: "center",
          boxSizing: "border-box",
          padding: 24,
          background: "radial-gradient(circle at 50% 20%, #f6e9e4 0%, #e9e5e1 42%, #d9d8d6 100%)",
          color: "#292725",
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <section
          style={{
            width: "min(100%, 360px)",
            boxSizing: "border-box",
            padding: "38px 28px 30px",
            borderRadius: 28,
            background: "rgba(255,255,255,.88)",
            boxShadow: "0 22px 70px rgba(55,45,38,.13)",
            textAlign: "center",
            border: "1px solid rgba(255,255,255,.8)",
          }}
        >
          <div style={{ fontSize: 34, marginBottom: 16 }}>📱</div>
          <p style={{ margin: "0 0 8px", fontSize: 11, letterSpacing: 3, color: "#9a8176" }}>FOUND PHONE</p>
          <h2 style={{ margin: "0 0 10px", fontSize: 24, fontWeight: 650 }}>欢迎回来</h2>
          <p style={{ margin: "0 0 28px", color: "#817a75", fontSize: 13, lineHeight: 1.7 }}>检测到这部手机里有一份未完成的故事记录。</p>
          <button
            type="button"
            onClick={() => setSaveMenu(false)}
            style={{ width: "100%", padding: "15px 18px", border: 0, borderRadius: 14, background: "#292725", color: "#fff", fontSize: 15, fontWeight: 650, cursor: "pointer" }}
          >
            继续剧情
          </button>
          {!confirmRestart ? (
            <button
              type="button"
              onClick={() => setConfirmRestart(true)}
              style={{ width: "100%", marginTop: 12, padding: "14px 18px", border: "1px solid #ddd6d0", borderRadius: 14, background: "transparent", color: "#5d5651", fontSize: 14, cursor: "pointer" }}
            >
              重新开始
            </button>
          ) : (
            <div style={{ marginTop: 16, padding: 14, borderRadius: 14, background: "#f7f1ed", textAlign: "left" }}>
              <p style={{ margin: "0 0 12px", color: "#655b55", fontSize: 13, lineHeight: 1.6 }}>重新开始会覆盖这份旧进度，从第一天重新体验。确定吗？</p>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={() => setConfirmRestart(false)} style={{ flex: 1, padding: 11, border: "1px solid #ddd6d0", borderRadius: 10, background: "#fff", color: "#5d5651", cursor: "pointer" }}>取消</button>
                <button type="button" onClick={() => void restartStory()} style={{ flex: 1, padding: 11, border: 0, borderRadius: 10, background: "#9c554d", color: "#fff", fontWeight: 650, cursor: "pointer" }}>确定重开</button>
              </div>
            </div>
          )}
          <p style={{ margin: "22px 0 0", color: "#aaa19b", fontSize: 11 }}>你的剧情进度保存在当前浏览器中</p>
        </section>
      </div>
    );
  return (
    <>
    <div
      ref={shell}
      style={{ "--phone-scale": deviceScale } as CSSProperties}
      className={`phone-shell ios18 ${work.phone.theme === "dark" ? "dark-phone" : ""}`}
    >
      <KeyboardContext.Provider value={keyboardControl}>
        <div
          className={`phone-screen wallpaper-${work.phone.wallpaper} ${locked ? "is-locked" : ""} ${app ? "in-app" : ""} ${keyboard ? "keyboard-open" : ""}`}
          data-app={app}
          onScrollCapture={() => { reminderClock.current = null; }}
          onKeyDownCapture={() => { reminderClock.current = null; }}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (endingGameFinished) return;
            reminderClock.current = null;
            gestureConsumed.current = false;
            const button = (e.target as HTMLElement).closest<HTMLElement>(
              "[data-app-id]",
            );
            if (button) {
              pressTimer.current = setTimeout(() => {
                gestureConsumed.current = true;
                setContextApp(button.dataset.appId || "");
              }, 550);
            }
            const box = e.currentTarget.getBoundingClientRect(),
              x = (e.clientX - box.left) / deviceScale,
              y = (e.clientY - box.top) / deviceScale;
            gesture.current = {
              x,
              y,
              time: Date.now(),
              zone: y < 58 ? "top" : y > 818 ? "bottom" : locked ? "lock" : "",
            };
          }}
          onPointerMove={(e) => {
            if (Math.abs(e.movementX) > 5 || Math.abs(e.movementY) > 5)
              clearTimeout(pressTimer.current);
          }}
          onPointerCancel={() => clearTimeout(pressTimer.current)}
          onPointerUp={(e) => {
            if (endingGameFinished) return;
            clearTimeout(pressTimer.current);
            const box = e.currentTarget.getBoundingClientRect(),
              y = (e.clientY - box.top) / deviceScale,
              g = gesture.current;
            const dy = y - g.y;
            if (g.zone === "top" && dy > 65)
              setPanel(g.x > 230 ? "control" : "notification");
            else if ((g.zone === "bottom" || g.zone === "lock") && dy < -55) {
              gestureConsumed.current = true;
              if (!locked) captureApp();
              setKeyboard(false);
              if (panel) {
                setPanel("");
              } else if (locked) {
                beginUnlock();
              } else if (g.zone === "bottom" && Date.now() - g.time > 450) {
                captureApp();
                setPanel("switcher");
              } else {
                closeCurrentApp();
                setPanel("");
                setFolder("");
              }
            }
          }}
          onClickCapture={(e) => {
            const target = (e.target as HTMLElement).closest(
              ".home-app-grid button,.dock button",
            );
            if (target) {
              setLaunchOrigin(
                readLauncherOrigin(target as HTMLElement, e.currentTarget),
              );
            }
          }}
        >
          {endingGameFinished && (
            <div className={"phone-final-ending" + (endingSequencePlaying ? " phone-final-ending-play" : "")} role="status" aria-label="游戏已结束">
              {endingSequencePlaying && <div className="phone-final-quote">世界那么大，我该去哪里找你呢<br/>哥哥</div>}
              <div className="phone-final-title">游戏已结束</div>
            </div>
          )}
          {screenOff && (
            <div className={`phone-screen-off${dayTransitionLabel === "第五天" ? " phone-screen-off-short" : ""}`} aria-hidden="true">
              {dayTransitionLabel && (
                <span className="phone-day-title">
                  {dayTransitionLabel}
                </span>
              )}
            </div>
          )}
          <div className="wallpaper-orb orb-one" />
          <div className="wallpaper-orb orb-two" />
          <div className="status-bar">
            <button
              onClick={() =>
                setPanel(panel === "notification" ? "" : "notification")
              }
              className="status-time"
              aria-label="通知中心"
            >
              {displayTime}
              <StatusGlyph kind="silent" />
            </button>
            <div className="dynamic-island" />
            <button
              className="signals"
              onClick={() => setPanel(panel === "control" ? "" : "control")}
              aria-label="控制中心"
            >
              <StatusGlyph kind="cellular" />
              <StatusGlyph kind="wifi" />
              <span
                className={`ios-battery${work.phone.battery <= 20 ? " low-battery" : ""}`}
              >
                <span style={{ width: `${work.phone.battery}%` }} />
                <b>{work.phone.battery}</b>
              </span>
            </button>
          </div>
          {(extraHint || showHintCard) && !locked && !screenOff && (
            <div
              role="status"
              style={{
                position: "absolute",
                top: 66,
                left: 18,
                right: 18,
                zIndex: 80,
                display: "flex",
                flexDirection: "column",
                gap: 5,
                padding: "13px 16px",
                borderRadius: 16,
                background: "rgba(24, 24, 26, 0.76)",
                color: "#fff",
                boxShadow: "0 8px 28px rgba(0,0,0,.22)",
                pointerEvents: extraHint ? "auto" : "none",
                cursor: extraHint?.action ? "pointer" : "default",
              }}
              onClick={extraHint?.action}
            >
              <strong style={{ fontSize: 13, fontWeight: 650 }}>提示</strong>
              <span style={{ fontSize: 14 }}>{extraHint?.text || hintText}</span>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,.68)" }}>{extraHint?.detail || (extraHint ? "" : hintDetail)}</span>
            </div>
          )}
          <AnimatePresence mode="wait">
            {locked && !(quickCamera && app === "camera") ? (
              <DeviceLock
                work={
                  s.date
                    ? { ...work, phone: { ...work.phone, date: s.date } }
                    : work
                }
                time={displayTime}
                notices={visibleNotices}
                onDismiss={dismissVisibleNotice}
                pinOpen={pinOpen}
                onBeginUnlock={() => beginUnlock()}
                onOpenNotice={(appId) => beginUnlock(["kakao","coupang","delivery","phone","calendar","music","notes"].includes(appId) ? appId : "")}
                onCancelPin={() => {
                  appAfterUnlock.current = "";
                  setPinOpen(false);
                }}
                error={pinError}
                onUnlock={unlock}
                onLight={() => setPanel("light")}
                onCamera={() => {
                  setQuickCamera(true);
                  open("camera");
                }}
              />
            ) : app && (app !== "appstore"||extrasEnabled) ? (
              <AppWindow
                key={app}
                className={`app-screen engine-${plugin.engine} skin-${app}`}
                creator={creator}
                origin={launchOrigin}
              >
                {app==="appstore"&&extrasEnabled ? <StoryStore available={storeAvailable} installed={coupangInstalled} onBack={closeCurrentApp} onInstall={()=>{const current=runtimeRef.current;if(!current.unlocked.includes("d9-shop-shiyu-4"))return;update({...current,variables:{...current.variables,coupangInstalled:true}});}} onOpen={()=>open("coupang")}/> : app==="delivery"&&extrasEnabled ? <FoodDelivery state={s} onBack={closeCurrentApp} onCart={ids=>{const current=runtimeRef.current;update({...current,ui:{...current.ui,delivery:{...current.ui?.delivery,cart:foodCart(ids)}}});}} onOrder={ids=>{const current=runtimeRef.current;const items=foodCart(ids);if(!items.length)return;const orders=foodOrders(current.ui?.delivery?.orders);const order={id:"food-"+(orders.length+1),items,date:current.date||work.phone.date,time:current.time,remaining:35};update({...current,ui:{...current.ui,delivery:{...current.ui?.delivery,cart:[],orders:[...orders,order].map(o=>JSON.stringify(o))}}});}}/> : app==="coupang" && extrasEnabled ? <CoupangShop state={s} onBack={closeCurrentApp} onCart={ids=>{
                  const current=runtimeRef.current;update({...current,ui:{...current.ui,coupang:{...current.ui?.coupang,cart:validCart(ids)}}});
                }} onOrder={ids=>{
                  const current=runtimeRef.current;const order=validCart(ids);
                  if(!order.length||(!current.unlocked.includes("d9-shop-shiyu-4")&&storyDateDay(current.date)<=9))return;
                  const prior=validCart(current.ui?.coupang?.order);
                  const history=Array.isArray(current.ui?.coupang?.orderHistory)?current.ui.coupang.orderHistory:prior.length?[JSON.stringify({ids:prior,date:"2026-02-08"})]:[];
                  const first=current.variables.d9ShopPaid!==true&&current.date==="2026-02-08";
                  const next={...current,variables:{...current.variables,d9ShopPaid:true},ui:{...current.ui,kakao:{...current.ui?.kakao,...(first?{d9OrderTime:current.date+" "+current.time}:{})},coupang:{...current.ui?.coupang,cart:[],order:[...new Set([...prior,...order])],orderHistory:[...history,JSON.stringify({ids:order,date:current.date})]}}};
                  update(first?dispatch(work,next,"d9-order-paid",""):{...next,notifications:[...next.notifications,"Coupang:订单支付成功 · 已由他人代付"]});
                }}/> : <AppContent
                  app={plugin}
                  name={
                    work.apps.find((a) => a.id === app)?.name ?? plugin.name
                  }
                  items={[
                    ...(work.data[app] ?? []).map((item) => ({
                      ...item,
                      read: s.read.includes(item.id),
                      ...(item.id === "d11-dinner-post" && typeof s.ui?.instagram?.d11PostTime === "string" ? { time: s.ui.instagram.d11PostTime } : {}),
                      ...(app === "notes" && item.id === "d5-diary" && (s.ui?.notes?.d5DiarySupplement || s.date === "2026-02-13")
                        ? { body: item.body + "\n\n" + (typeof s.ui?.notes?.d5DiarySupplement === "string" && s.ui.notes.d5DiarySupplement ? s.ui.notes.d5DiarySupplement : dayFiveSupplementText) }
                        : {}),
                    })),
                    ...(s.messages[app] ?? []).map((item) => ({
                      ...item,
                      read: s.read.includes(item.id),
                    })),
                  ]}
                  creator={creator}
                  state={s}
                  onRead={(id) => {
                    event("read", id);
                  }}
                  onEdit={(item) => onEdit?.(app, item)}
                  onAdd={() => onAdd?.(app)}
                  onBack={closeCurrentApp}
                  onSettings={onSettings}
                  onUi={(key, value) => {
                    if ((key.startsWith("storyViewed:") || key.startsWith("ending")) && activeAppRef.current !== app) return;
                    const current = runtimeRef.current;
                    if (extrasEnabled && app==="music" && key==="departurePlay" && value===true && current.variables.departureRain==="music") {update({...current,variables:{...current.variables,departureRain:"playing"}});return;}
                    if (key === "endingOwnProfileViewed") {
                      if (value === true) { const next = recordOwnerProfile(current,app); if (next !== current) update(next); }
                      return;
                    }
                    if (key === "endingHiddenAccountOpened") {
                      if (value === true) { const next = recordHiddenAccountOpened(current,app); if (next !== current) update(next); }
                      return;
                    }
                    if (key === "endingHiddenAccountReady") {
                      if (value === true) { const next = recordIgExit(current,app); if (next !== current) update(next); }
                      return;
                    }
                    if (key === "endingPostRead") {
                      if (typeof value === "string") { const next = recordEndingPost(current,app,value); if (next !== current) update(next); }
                      return;
                    }
                    if (key === "endingDiaryRead") {
                      if (typeof value === "string") { const next = recordEndingDiary(current,app,value); if (next !== current) update(next); }
                      return;
                    }
                    if (key === "endingRecentlyDeletedOpened") {
                      if (value === true) { const next = revealConfession(current,app); if (next !== current) update(next); }
                      return;
                    }
                    const next = dispatch(
                      work,
                      {
                        ...current,
                        ui: {
                          ...current.ui,
                          [app]: { ...current.ui?.[app], [key]: value },
                        },
                      },
                      "variable",
                      `ui:${app}:${key}`,
                    );
                    update(next);
                    if (app==="notes"&&key==="day4DiarySaved"&&value===true) {event("d4-diary-saved","");setExploreHint(false);}
                    if(app==="kakao" && key==="d2ExtraCount")event("d2-extra-reply",String(value));
                    if (app==="kakao"&&key==="d4ReplyCount")event("d4-player-reply",String(value));
                    if (app === "notes" && key === "day3DiarySaved" && value === true) {
                      event("d3-diary-saved", "");
                    }
                    if (app === "notes" && key === "day6DiarySaved" && value === true) {
                      event("d6-diary-saved", "");
                    }
                    if (app === "notes" && key === "day7DiarySaved" && value === true) {
                      event("d7-diary-saved", "");
                      setExploreHint(false);
                    }
                    if (app === "notes" && key === "day8DiarySaved" && value === true) {
                      event("d8-diary-saved", "");
                      setExploreHint(false);
                    }
                    if (app === "notes" && key === "day9DiarySaved" && value === true) {
                      event("d9-diary-saved", "");
                      setExploreHint(false);
                    }
                    if (app === "notes" && /^day1[0-3]DiarySaved$/.test(key) && value === true) {
                      event(`d${key.slice(3,5)}-diary-saved`, "");
                      setExploreHint(false);
                    }
                    if (app === "kakao" && /^d1[0134]ReplyCount$/.test(key)) {
                      const day = Number(key.slice(1,3));
                      event(`d${day}-player-reply`, String(value));
                      if (day === 14 && Number(value) === 3) {
                        const state = runtimeRef.current;
                        update(setLateStoryPhase(state,14,"free"));
                      }
                    }
                    if (app === "kakao" && key === "d9ReplyCount") {
                      event("d9-player-reply", String(value));
                    }
                    if (app === "kakao" && key === "d8ReplyCount") {
                      event("d8-player-reply", String(value));
                    }
                    if (app === "kakao" && key === "d6ReplyCount" && Number(value) >= 1 && Number(value) <= 8) {
                      event("d6-player-reply", String(value));
                    }
                    if (app === "kakao" && key === "d7ReplyCount" && (value === 2 || value === 3 || value === 4)) {
                      event("d7-player-reply", String(value));
                    }
                    if (app === "kakao" && key === "d5ReplyCount") {
                      if (Number(value) === 1) window.setTimeout(() => event("d5-player-one-sent", ""), 2000);
                      if (Number(value) === 3) window.setTimeout(() => event("d5-player-two-sent", ""), 2000);

                    }
                  }}
                  onVideoEnded={(id) => {
                    if (id === "d3-mango-video" && runtimeRef.current.date === "2026-02-02" && runtimeRef.current.variables.d3VideoWatched !== true) {
                      dayThreeVideoFinished.current = true;
                      const current = runtimeRef.current;
                      update({
                        ...current,
                        variables: { ...current.variables, d3VideoWatched: true },
                      });
                    }
                  }}
                  work={work}
                />}
              </AppWindow>
            ) : (
              <HomeLauncher
                key={
                  "home-" + homeRequest + (app === "appstore" ? "store" : "")
                }
                storeOpen={!extrasEnabled&&app === "appstore"}
                closeStore={() => setApp("")}
                work={work}
                layout={storyLayout}
                change={deviceLayout.change}
                importLayout={deviceLayout.importLayout}
                error={deviceLayout.error}
                open={open}
                onFolder={setFolder}
                search={() => setPanel("search")}
                time={displayTime}
                icon={(a, small) => (
                  <AppIcon
                    key={a.id}
                    id={a.id}
                    name={small ? undefined : a.name}
                    small={small}
                    custom={a.icon}
                    date={s.date || work.phone.date}
                    time={s.time}
                  />
                )}
                clearApp={(id) =>
                  update({
                    ...runtimeRef.current,
                    messages: Object.fromEntries(
                      Object.entries(runtimeRef.current.messages).filter(
                        ([app]) => app !== id,
                      ),
                    ),
                  })
                }
              />
            )}
          </AnimatePresence>
          {folder && (
            <div className="folder-overlay" onClick={() => setFolder("")}>
              <h2>{folder}</h2>
              <div className="folder-apps" onClick={(e) => e.stopPropagation()}>
                {apps
                  .filter((a) => a.folder === folder)
                  .map((a) => (
                    <button key={a.id} onClick={() => open(a.id)}>
                      <AppIcon id={a.id} name={a.name} custom={a.icon} />
                    </button>
                  ))}
              </div>
              <button className="glass-btn" onClick={() => setFolder("")}>
                关闭文件夹
              </button>
            </div>
          )}
          {panel === "control" && (
            <ControlCenter
              battery={work.phone.battery}
              network={work.phone.network}
              close={() => setPanel("")}
            />
          )}
          {panel && panel !== "control" && panel !== "switcher" && (
            <div
              className={`system-panel ${panel === "light" ? "flash-on" : ""}`}
            >
              <button className="panel-close" onClick={() => setPanel("")}>
                关闭 <ChevronLeft size={14} />
              </button>
              {panel === "notification" ? (
                <>
                  <h2>通知中心</h2>
                  {work.phone.notifications && noticeCount ? (
                    <SystemNotifications
                      notices={visibleNotices}
                      apps={work.apps}
                      onOpen={(appId) => {
                        setPanel("");
                        if (locked) beginUnlock(appId === "kakao" ? appId : "");
                        else open(appId);
                      }}
                      onDismiss={dismissVisibleNotice}
                    />
                  ) : (
                    <p>没有新通知</p>
                  )}
                </>
              ) : panel === "search" ? (
                <>
                  <h2>搜索 App</h2>
                  <AppSearch apps={installedApps} open={open} />
                </>
              ) : (
                <h2>手电筒已打开</h2>
              )}
            </div>
          )}
          {!creator && s.choices.length > 0 && !locked && (
            <div className="story-overlay">
              <span className="eyebrow">故事来到一个岔路口</span>
              <h3>你会如何选择？</h3>
              {s.choices.map((c) => (
                <button
                  key={c.target}
                  onClick={() => update(choose(work, s, c.target))}
                >
                  {c.label}
                  <ArrowUp size={15} />
                </button>
              ))}
            </div>
          )}
          {!creator && s.endings.length > 0 && !locked && (
            <div className="story-overlay ending">
              <span className="eyebrow">ENDING · {s.endings.length}</span>
              <h2>故事在这里停泊。</h2>
              <p>{s.endings[s.endings.length - 1]}</p>
              <button
                onClick={() => {
                  update(dispatch(work, initialRuntime(work), "start"));
                  setApp("");
                  setLocked(true);
                }}
              >
                重新开始
              </button>
            </div>
          )}
          {!screenOff && !creator && (dayFiveCallPhase==="ringing"||dayFiveCallPhase==="talk") && <DayFiveCall key={dayFiveCallPhase} phase={dayFiveCallPhase} onAnswer={()=>setDayFiveCall("talk")} onDone={()=>setDayFiveCall("done")}/>}
          {!creator && s.incomingCall && (
            <div className="incoming-call-screen">
              <small>
                {s.incomingCall.status === "ringing" ? "来电" : "通话中"} ·
                作品内模拟
              </small>
              <div className="incoming-avatar">
                {s.incomingCall.caller.slice(0, 1)}
              </div>
              <h2>{s.incomingCall.caller}</h2>
              {s.incomingCall.status === "answered" &&
                (() => {
                  const record = work.data.phone?.find(
                    (i) => i.id === s.incomingCall?.target,
                  );
                  return record?.kind === "audio" && safeMedia(record.media) ? (
                    <audio controls src={safeMedia(record.media)} />
                  ) : (
                    <p>这是一通虚构来电。</p>
                  );
                })()}
              <div className="incoming-actions">
                <button
                  className="decline-call"
                  onClick={() => {
                    const call = runtimeRef.current.incomingCall;
                    if (call)
                      update(
                        dispatch(
                          work,
                          { ...runtimeRef.current, incomingCall: null },
                          call.status === "ringing"
                            ? "callDeclined"
                            : "callEnded",
                          call.target || call.caller,
                        ),
                      );
                  }}
                >
                  <PhoneIcon size={25} />
                  <span>
                    {s.incomingCall.status === "ringing" ? "拒接" : "挂断"}
                  </span>
                </button>
                {s.incomingCall.status === "ringing" && (
                  <button
                    className="accept-call"
                    onClick={() => {
                      const call = runtimeRef.current.incomingCall;
                      if (call)
                        update(
                          dispatch(
                            work,
                            {
                              ...runtimeRef.current,
                              incomingCall: { ...call, status: "answered" },
                            },
                            "callAnswered",
                            call.target || call.caller,
                          ),
                        );
                    }}
                  >
                    <PhoneIcon size={25} />
                    <span>接听</span>
                  </button>
                )}
              </div>
            </div>
          )}
          {banner && !locked && !screenOff && !showAppUnavailableHint && !showPendingHint && !showExploreHint && !extraHint && (
            <button
              className="device-banner"
              onClick={() => {
                const current = runtimeRef.current.notifications;
                const index = current.lastIndexOf(banner);
                if (index >= 0) dismissNotice(index);
                setBanner("");
                setPanel("notification");
              }}
            >
              <AppIcon
                id={notificationContent(banner, work.apps).appId}
                small
              />
              <span>
                <strong>{notificationContent(banner, work.apps).title}</strong>
                <span>{notificationContent(banner, work.apps).body}</span>
              </span>
            </button>
          )}
          {panel === "switcher" && (
            <div className="device-switcher">
              <div className="switcher-cards">
                {recent
                  .filter(
                    (id) =>
                      installedApps.some((a) => a.id === id) &&
                      appSnapshots.current.has(id),
                  )
                  .map((id) => (
                    <button
                      className="recent-app-card"
                      key={id}
                      onClick={() => open(id)}
                    >
                      <span className="recent-app-label">
                        <AppIcon id={id} small />
                        <strong>
                          {work.apps.find((a) => a.id === id)?.name}
                        </strong>
                      </span>
                      <span className="recent-app-window">
                        <span
                          className="recent-app-snapshot"
                          aria-hidden="true"
                          inert
                          ref={(el) => {
                            const snapshot = appSnapshots.current.get(id);
                            if (el && snapshot)
                              el.replaceChildren(snapshot.cloneNode(true));
                          }}
                        />
                      </span>
                    </button>
                  ))}
              </div>
              <button className="switcher-done" onClick={() => setPanel("")}>
                完成
              </button>
            </div>
          )}
          {contextApp && (
            <div
              className="home-context-shade"
              onClick={() => setContextApp("")}
            >
              <div className="home-context-menu">
                <AppIcon id={contextApp} />
                <strong>
                  {work.apps.find((a) => a.id === contextApp)?.name}
                </strong>
                <button
                  onClick={() => {
                    open(contextApp);
                    setContextApp("");
                  }}
                >
                  打开 App
                </button>
                <button
                  onClick={() => {
                    setContextApp("");
                    setPanel("search");
                  }}
                >
                  在 App 库中查看
                </button>
                <button onClick={() => setContextApp("")}>取消</button>
              </div>
            </div>
          )}
          {keyboard && (
            <DeviceKeyboard
              close={() => setKeyboard(false)}
              value={keyboardValue}
              onProgress={keyboardProgress}
              step={keyboardStep}
            />
          )}
          {loadError && (
            <button className="runtime-error" onClick={() => setLoadError("")}>
              {loadError}
            </button>
          )}
          <button
            className="home-indicator"
            aria-label="返回桌面"
            onClick={() => {
              if (gestureConsumed.current) return;
              if (locked) {
                beginUnlock();
                return;
              }
              captureApp();
              setHomeRequest((n) => n + 1);
              setKeyboard(false);
              closeCurrentApp();
              setFolder("");
              setPanel("");
            }}
          />
          <div className="screen-dimmer" />
          <div className="hardware-reflection" />
        </div>
      </KeyboardContext.Provider>
    </div>
    {devTestMode && (
      <details
        open
        style={{
          position: "fixed",
          right: 16,
          bottom: 16,
          zIndex: 1000,
          width: 250,
          maxWidth: "calc(100vw - 32px)",
          padding: 12,
          borderRadius: 14,
          background: "rgba(25, 27, 32, .94)",
          color: "#fff",
          boxShadow: "0 8px 30px rgba(0,0,0,.24)",
          fontSize: 13,
        }}
      >
        <summary style={{ cursor: "pointer", fontWeight: 700 }}>
          开发测试入口 · Day {testDay}
        </summary>
        <div style={{ display: "grid", gap: 9, paddingTop: 12 }}>
          <label htmlFor="dev-test-day">选择要测试的剧情日</label>
          <select
            id="dev-test-day"
            value={selectedTestDay}
            onChange={(event) => setSelectedTestDay(Number(event.target.value))}
            style={{
              width: "100%",
              padding: "9px 10px",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,.22)",
              background: "#30333a",
              color: "#fff",
            }}
          >
            {Array.from({ length: 14 }, (_, index) => index + 1).map((day) => (
              <option key={day} value={day} disabled={!availableDays.includes(day)}>
                Day {day}{availableDays.includes(day) ? "" : "（剧情尚未配置）"}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={enterSelectedTestDay}
            disabled={!availableDays.includes(selectedTestDay)}
            style={{
              padding: "9px 10px",
              border: 0,
              borderRadius: 8,
              background: availableDays.includes(selectedTestDay) ? "#e8e9ed" : "#777",
              color: "#17191d",
              fontWeight: 700,
              cursor: availableDays.includes(selectedTestDay) ? "pointer" : "not-allowed",
            }}
          >
            进入 / 继续当天测试
          </button>
          <button
            type="button"
            onClick={() => void resetSelectedTestDay()}
            disabled={!availableDays.includes(selectedTestDay)}
            style={{
              padding: "8px 10px",
              border: "1px solid rgba(255,255,255,.25)",
              borderRadius: 8,
              background: "transparent",
              color: "#fff",
              cursor: availableDays.includes(selectedTestDay) ? "pointer" : "not-allowed",
            }}
          >
            重置当天测试存档
          </button>
          <small style={{ color: "rgba(255,255,255,.72)", lineHeight: 1.5 }}>
            每一天使用独立的本地测试存档，不会覆盖正式游玩进度。未配置剧情的日期会自动禁用。
          </small>
        </div>
      </details>
    )}
    </>
  );
}
function AppSearch({
  apps,
  open,
}: {
  apps: Work["apps"];
  open: (id: string) => void;
}) {
  const [q, set] = useState("");
  return (
    <>
      <input
        autoFocus
        value={q}
        placeholder="App 名称"
        onChange={(e) => set(e.target.value)}
      />
      {apps
        .filter((a) => a.name.toLowerCase().includes(q.toLowerCase()))
        .map((a) => (
          <button
            className="search-result"
            key={a.id}
            onClick={() => open(a.id)}
          >
            <AppIcon id={a.id} small />
            {a.name}
          </button>
        ))}
    </>
  );
}
function Media({ item, onEnded }: { item: Item; onEnded?: () => void }) {
  const src = safeMedia(item.media);
  return src ? (
    item.kind === "audio" ? (
      <audio controls src={src} />
    ) : item.kind === "video" ? (
      <video controls playsInline src={src} onEnded={onEnded} />
    ) : (
      <img loading="lazy" src={src} alt={item.title} />
    )
  ) : (
    <div
      className={`original-art art-${item.id.includes("ticket") ? "ticket" : "rain"}`}
    >
      <span>
        {item.id.includes("ticket") ? "城南 / SOUTHBOUND" : "after the rain"}
      </span>
      <strong>{item.id.includes("ticket") ? "09 · 01" : "雨 后"}</strong>
      <small>
        {item.id.includes("ticket")
          ? "16:30 · 一张未完成的约定"
          : "a little moment of quiet"}
      </small>
    </div>
  );
}
const dayFiveSupplementText = "大胆申惟居然敢不回信息，那好啊那就不要说话了反正之前关系一般。\n手机推送到底在抽什么风，我怎么会喜欢我哥哥呢";

function AppContent({
  app,
  name,
  items,
  creator,
  state,
  onRead,
  onEdit,
  onAdd,
  onBack,
  onSettings,
  onUi,
  onVideoEnded,
  work,
}: {
  app: AppPlugin;
  name: string;
  items: Item[];
  creator: boolean;
  state: Runtime;
  onRead: (id: string) => void;
  onEdit: (item: Item) => void;
  onAdd: () => void;
  onBack: () => void;
  onSettings?: () => void;
  onUi?: (key: string, value: UiValue) => void;
  onVideoEnded?: (id: string) => void;
  work: Work;
}) {
  const [detail, setDetail] = useState<Item | null>(null);
  const [thread, setThread] = useState("");
  const [tab, setTab] = useState(app.tabs[0]);
  const [q, setQ] = useState("");
  const [pw, setPw] = useState("");
  const [unlocks, setUnlocks] = useState<string[]>([]);
  const [pwError, setPwError] = useState("");
  const [likes, setLikes] = useState<string[]>([]);
  const [editingSupplement, setEditingSupplement] = useState(false);
  const openKeyboard = useContext(KeyboardContext);
  const departureEnabled = !creator && (work.id==="shiyu-phone-story-v3"||work.id.startsWith("shiyu-phone-story-v3-"));
  const departureDay = storyDateDay(state.date);
  const departureNote = departureEnabled && app.id==="notes" && departureDay>=9 && (departureDay>9 || state.variables.d9ExploreStartedAt!==undefined) ? [makeItem({id:"departure-checklist",title:"出院前要做的事",body:"共同编辑 · 2位参与者",time:"2026-02-08 20:00",sender:"哥哥",kind:"note",folder:"共享备忘录"})] : [];
  const shown = [...items,...departureNote]
    .filter((i) => creator || visible(i, state) || (app.id === "notes" && preserveFinalDayNote(state,i)))
    .filter((i) => !(app.id === "notes" && i.id === "d3-diary" && state.ui?.notes?.day3DiarySaved !== true && state.date !== "2026-02-13"))
    .filter((i) =>
      (i.title + i.body + i.sender).toLowerCase().includes(q.toLowerCase()),
    );
  const filtered =
    tab === "收藏"
      ? shown.filter((i) => i.favorite)
      : tab === app.tabs[0]
        ? shown
        : shown.filter((i) => i.folder === tab);
  const noteViewCallbacks = useRef({ onRead, onUi });
  noteViewCallbacks.current = { onRead, onUi };
  const viewedNoteId = !creator && app.id === "notes" && detail && gatedStoryNotes.has(detail.id) &&
    (!detail.password || unlocks.includes(detail.id)) ? detail.id : "";
  const noteAlreadyViewed = !!viewedNoteId && hasStoryView(state, "notes", viewedNoteId);
  useEffect(() => {
    if (!viewedNoteId || noteAlreadyViewed) return;
    const paper = document.querySelector(".native-detail-notes .native-note-paper");
    if (!paper) return;
    return observeStoryViews([paper], () => {
      noteViewCallbacks.current.onUi?.(storyViewKey(viewedNoteId), true);
      noteViewCallbacks.current.onRead(viewedNoteId);
    }, null, 0.25);
  }, [viewedNoteId, noteAlreadyViewed]);
  const endingDiaryId = !creator && app.id === "notes" && detail && state.variables.endingConfessionRevealed === true && endingDiaryIds(state).includes(detail.id) ? detail.id : "";
  const endingDiaryAlreadyRead = !!endingDiaryId && state.variables["endingDiaryRead:"+endingDiaryId] === true;
  useEffect(() => {
    if (!endingDiaryId || endingDiaryAlreadyRead) return;
    const paper = document.querySelector(".native-detail-notes .native-note-paper");
    const end = paper?.querySelector("[data-ending-diary-end]");
    if (!paper || !end) return;
    return observeStoryViews([end], () => noteViewCallbacks.current.onUi?.("endingDiaryRead",endingDiaryId), paper, 0.95);
  }, [endingDiaryId,endingDiaryAlreadyRead]);
  const read = (i: Item) => {
    if (creator) {
      onEdit(i);
      return;
    }
    setDetail(i);
    if ((!i.password || unlocks.includes(i.id)) && !(app.id === "notes" && gatedStoryNotes.has(i.id))) onRead(i.id);
  };
  const chats = [...new Set(shown.map((i) => i.title))];
  const back = () => {
    if (detail?.id === "d5-diary" && state.date === "2026-02-04" &&
      state.ui?.notes?.d5DiarySupplement === dayFiveSupplementText) onBack();
    else if (detail) {
      setDetail(null);
      if (detail.id === "d5-diary") {
        setEditingSupplement(false);
        openKeyboard(false);
      }
    }
    else if (thread) setThread("");
    else onBack();
  };
  const Skin =
    app.id === "wechat"
      ? WeChatSkin
      : app.id === "whatsapp"
        ? WhatsAppSkin
        : (catalogSkins[app.id as keyof typeof catalogSkins] ?? null);
  const supplement = state.ui?.notes?.d5DiarySupplement;
  const supplementDraft = typeof supplement === "string" ? supplement : "";
  const canSupplement = !creator && app.id === "notes" && detail?.id === "d5-diary" &&
    state.date === "2026-02-04" && state.variables.d5ExploreCompleted === true;
  const supplementEnd = useDiaryEnd(canSupplement && editingSupplement, supplementDraft, ".native-note-paper");
  const detailView = detail ? (
    <div className="phone-content detail-content">
      {detail.password && !creator && !unlocks.includes(detail.id) ? (
        <div className="locked-note">
          <LockKeyhole size={36} />
          <h3>这条内容已锁定</h3>
          <input
            type="password"
            placeholder="内容密码"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <button
            onClick={() => {
              if (pw === detail.password) {
                setUnlocks([...unlocks, detail.id]);
                onRead(detail.id);
                setPwError("");
              } else setPwError("密码不正确");
            }}
          >
            解锁内容
          </button>
          <small>{pwError}</small>
        </div>
      ) : (
        <>
          <small className="detail-meta">
            {detail.time} · {detail.sender}
          </small>
          <h2>{detail.title}</h2>
          {(detail.media || ["media", "social"].includes(app.engine)) && (
            <Media item={detail} onEnded={() => onVideoEnded?.(detail.id)} />
          )}
          <RichText value={detail.richText} fallback={detail.body} />
          <dl className="item-metadata">
            {getFields(app.id)
              .filter((f) => detail.meta?.[f.key])
              .map((f) => (
                <div key={f.key}>
                  <dt>{f.label}</dt>
                  <dd>{detail.meta[f.key]}</dd>
                </div>
              ))}
          </dl>
          {detail.folder && (
            <span className="folder-label">
              <Folder size={12} />
              {detail.folder}
            </span>
          )}
          {detail.comments.map((c, i) => (
            <p key={i} className="comment">
              {c}
            </p>
          ))}
        </>
      )}
    </div>
  ) : null;
  if (Skin)
    return (
      <>
        <div className="catalog-slot" hidden={!!detail}>
          <Suspense fallback={<div className="catalog-loading">正在打开…</div>}>
            <Skin
              appId={app.id}
              owner={work.phone.owner}
              virtualTime={`${state.date || work.phone.date} ${state.time}`}
              ui={{ ...state.ui?.[app.id], ...(departureEnabled ? {departureDay,departureCalendarReady:departureDay>8||departureDay===8&&state.unlocked.includes("d8-shiyu-6"),departureCall:String(state.variables.departureCall||""),departureCallTime:String(state.variables.departureCallTime||""),departureCallWasMissed:state.variables.departureCallWasMissed===true,departureCallEnd:String(state.variables.departureCallEnd||""),departureRain:String(state.variables.departureRain||""),departurePlaylist:[1,2,3,4].map(i=>String(work.variables["departureTrack"+i]||""))} : {}), ...(app.id === "instagram" || app.id === "notes" ? {
                endingAvailable: endingAvailable(state),
                endingOwnProfileViewed: state.variables.endingOwnProfileViewed === true,
                endingPostsRead: Object.keys(state.variables).filter(key=>key.startsWith("endingRead:") && state.variables[key] === true).map(key=>key.slice("endingRead:".length)),
                endingNotesReady: state.variables.endingNotesReady === true,
                endingConfessionRevealed: state.variables.endingConfessionRevealed === true,
                endingRoute: state.variables.endingRoute === "pseudo" ? "pseudo" : "true",
              } : {}) }}
              readIds={state.read}
              onUi={creator ? undefined : onUi}
              name={name}
              items={shown}
              creator={creator}
              onRead={onRead}
              onItem={read}
              onAdd={onAdd}
              onBack={onBack}
              thread={thread}
              onThread={setThread}
              onVideoEnded={onVideoEnded}
            />
          </Suspense>
        </div>
        {detail &&
          (socialDetailApps.has(app.id) &&
          (!detail.password || unlocks.includes(detail.id)) ? (
            <SocialDetail
              app={app.id}
              item={detail}
              back={back}
              owner={work.phone.owner}
              ui={state.ui?.[app.id]}
              onUi={onUi}
            />
          ) : nativeDetailApps.has(app.id) &&
            (!detail.password || unlocks.includes(detail.id)) ? (
            <NativeDetail app={app.id} item={shown.find((item) => item.id === detail.id) ?? detail} back={back}>
              {detail.id==="departure-checklist" && <div style={{display:"grid",gap:14,padding:"12px 0"}}>{dischargeChecklist.map((item,index)=><label key={item.text} style={{display:"flex",alignItems:"center",gap:12,fontSize:16,opacity:checklistChecked(state,index) ? .65 : 1}}><input type="checkbox" checked={checklistChecked(state,index)} disabled={item.automatic||index===5||departureDay<item.day} onChange={e=>onUi?.("dischargeCheck"+index,e.target.checked)}/><span style={{textDecoration:checklistChecked(state,index)?"line-through":"none"}}>{item.text}</span></label>)}</div>}
              {canSupplement && <span ref={supplementEnd} className="notes-draft-end" aria-hidden="true" />}
              {canSupplement && supplementDraft !== dayFiveSupplementText && (
                <button
                  className="catalog-add"
                  onClick={() => {
                    setEditingSupplement(true);
                    openKeyboard(
                      true,
                      dayFiveSupplementText.slice(supplementDraft.length),
                      (value) => onUi?.("d5DiarySupplement", supplementDraft + value),
                    );
                  }}
                >
                  {supplementDraft ? "继续补充日记" : "补充日记"}
                </button>
              )}
              {endingDiaryId && <span data-ending-diary-end="true" aria-hidden="true" style={{display:"block",height:8}}/>}
            </NativeDetail>
          ) : (
            <>
              <div className="app-nav">
                <button aria-label="返回" onClick={back}>
                  <ChevronLeft size={23} />
                </button>
                <strong>{detail.title}</strong>
                <span />
              </div>
              {detailView}
            </>
          ))}
      </>
    );
  return (
    <>
      <div className="app-nav">
        <button onClick={back} aria-label="返回">
          <ChevronLeft size={23} />
          {detail || thread ? "返回" : ""}
        </button>
        <strong>{thread || name}</strong>
        <button
          onClick={
            creator
              ? onAdd
              : () =>
                  document
                    .querySelector<HTMLInputElement>(
                      ".app-screen .phone-search input",
                    )
                    ?.focus()
          }
          aria-label={creator ? "新增内容" : "搜索内容"}
        >
          {creator ? <Plus size={22} /> : <Search size={20} />}
        </button>
      </div>
      {app.id === "settings" && !detail ? (
        <NativeSettings
          work={work}
          items={items}
          creator={creator}
          onItem={read}
          onSettings={onSettings}
        />
      ) : app.id === "calculator" && !detail ? (
        <NativeCalculator
          items={shown}
          onRead={read}
          ui={state.ui?.[app.id]}
          onUi={onUi}
        />
      ) : detail ? (
        detailView
      ) : app.engine === "messaging" && thread ? (
        <div className="chat-content">
          <div className="chat-time">2026 年 9 月 1 日</div>
          {shown
            .filter((i) => i.title === thread)
            .map((i) => (
              <button
                key={i.id}
                className={`message-row ${i.outgoing ? "outgoing" : ""}`}
                onClick={() => (creator ? onEdit(i) : onRead(i.id))}
              >
                <span className="avatar">{i.sender.slice(0, 1)}</span>
                <span className="bubble">
                  {i.kind === "image" ||
                  i.kind === "audio" ||
                  i.kind === "video" ? (
                    <Media item={i} />
                  ) : i.kind === "transfer" ? (
                    <span className="transfer">
                      ¥ {i.body}
                      <small>虚构转账记录</small>
                    </span>
                  ) : (
                    i.body
                  )}
                  <small>
                    {i.time.slice(-5)} {i.read ? "✓✓" : ""}
                  </small>
                  {creator && (i.hidden || i.unlock) && (
                    <LockKeyhole size={12} />
                  )}
                </span>
              </button>
            ))}
          {creator ? (
            <button className="chat-compose" onClick={onAdd}>
              ＋ 添加一条消息
            </button>
          ) : (
            <div className="chat-compose muted">
              有消息可以回复时，输入框会亮起。
            </div>
          )}
        </div>
      ) : (
        <div
          className={`phone-content ${app.engine === "social" ? "feed-content" : ""}`}
        >
          {app.engine !== "media" && (
            <div className="phone-search">
              <Search size={15} />
              <input
                placeholder={`搜索${name}`}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          )}
          {app.engine === "messaging" ? (
            chats.map((t) => {
              const list = shown.filter((i) => i.title === t),
                last = list[list.length - 1];
              return (
                <button
                  className="contact-row"
                  key={t}
                  onClick={() => {
                    setThread(t);
                    onRead(t);
                  }}
                >
                  <span className="avatar" style={{ background: app.color }}>
                    {t.slice(0, 1)}
                  </span>
                  <span>
                    <strong>{t}</strong>
                    <p>{last.body}</p>
                  </span>
                  <small>{last.time.slice(-5)}</small>
                </button>
              );
            })
          ) : app.engine === "media" ? (
            <>
              <div className="media-heading">
                <h1>{tab}</h1>
                <p>{filtered.length} 个故事片段</p>
              </div>
              <div className="media-grid">
                {filtered.map((i) => (
                  <button key={i.id} onClick={() => read(i)}>
                    <Media item={i} />
                    <span>
                      {i.title} {creator && i.hidden ? "· 隐藏" : ""}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : app.engine === "social" ? (
            filtered.map((i) => (
              <article className="social-post" key={i.id}>
                <div className="post-author">
                  <span className="avatar" style={{ background: app.color }}>
                    {i.sender.slice(0, 1)}
                  </span>
                  <div>
                    <strong>{i.sender}</strong>
                    <small>{i.time}</small>
                  </div>
                  <button aria-label="查看帖子详情" onClick={() => read(i)}>
                    <MoreHorizontal size={20} />
                  </button>
                </div>
                <button className="post-image" onClick={() => read(i)}>
                  <Media item={i} />
                </button>
                <div className="post-actions">
                  <button
                    aria-label="虚构点赞"
                    onClick={() =>
                      setLikes(
                        likes.includes(i.id)
                          ? likes.filter((id) => id !== i.id)
                          : [...likes, i.id],
                      )
                    }
                  >
                    <Heart
                      size={22}
                      fill={likes.includes(i.id) ? "#d67670" : "none"}
                    />
                  </button>
                  <button aria-label="查看评论" onClick={() => read(i)}>
                    <MessageCircle size={22} />
                  </button>
                  <small>
                    {i.likes + (likes.includes(i.id) ? 1 : 0)} 次虚构喜欢
                  </small>
                </div>
                <button className="post-text" onClick={() => read(i)}>
                  <strong>{i.title}</strong>
                  <p>{i.body}</p>
                </button>
              </article>
            ))
          ) : (
            filtered.map((i) => (
              <button
                key={i.id}
                className={`record-row ${app.engine === "document" ? "document-row" : ""}`}
                onClick={() => read(i)}
              >
                <div className="record-symbol">
                  {app.engine === "records" ? (
                    <app.icon size={20} />
                  ) : (
                    <span>{i.title.slice(0, 1)}</span>
                  )}
                </div>
                <div>
                  <strong>{i.title}</strong>
                  <p>{i.body.split("\n")[0]}</p>
                  <small>
                    {i.time} {i.folder && `· ${i.folder}`}
                  </small>
                </div>
                {i.password || i.hidden ? (
                  <LockKeyhole size={14} />
                ) : (
                  <ChevronLeft className="chevron-right" size={16} />
                )}
              </button>
            ))
          )}
          {!filtered.length && app.engine !== "messaging" && (
            <div className="empty-app">
              <app.icon size={36} />
              <h3>这一页还很安静</h3>
              <p>
                {creator
                  ? "添加属于这个 App 的故事内容。"
                  : "暂时没有可浏览的内容。"}
              </p>
            </div>
          )}
          {creator && (
            <button className="phone-add" onClick={onAdd}>
              <Plus size={15} />
              添加
              {app.engine === "messaging"
                ? "聊天"
                : app.engine === "social"
                  ? "帖子"
                  : app.engine === "media"
                    ? "素材"
                    : "内容"}
            </button>
          )}
        </div>
      )}
      {!detail &&
        !thread &&
        app.id !== "calculator" &&
        app.id !== "settings" && (
          <div className="app-tabs">
            {app.tabs.map((t, i) => (
              <button
                key={t}
                className={tab === t ? "selected" : ""}
                onClick={() => setTab(t)}
              >
                {i === 0 ? (
                  <MessageCircle size={17} />
                ) : i === 1 ? (
                  <Search size={17} />
                ) : (
                  <UsersIcon />
                )}
                <span>{t}</span>
              </button>
            ))}
          </div>
        )}
    </>
  );
}
function UsersIcon() {
  return <PhoneIcon size={17} />;
}

