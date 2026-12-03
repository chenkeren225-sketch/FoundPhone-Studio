import { endingDiaryCount, endingDiaryItems } from "../ending";
import { dischargeTitle } from "../departureExtras";
import { useDiaryEnd } from "../diaryScroll";
import { useDelayedHint } from "../hintTiming";
export { WeatherSkin, HealthSkin } from "./CalibratedSystemApps";
import { AudioPlayer, useTrack } from "../audio";
import { useSkinState } from "../skinState";
import {
  Calendar,
  Camera,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Folder,
  Globe,
  Grid,
  Heart,
  Image,
  LockKeyhole,
  MapPin,
  Music,
  Phone,
  Plus,
  Search,
  SkipForward,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { KeyboardContext } from "../DeviceSystem";
import { download } from "../io";
import { safeMedia, type Item } from "../schema";
import {
  Add,
  Avatar,
  Empty,
  groupItems,
  Header,
  Media,
  meta,
  Row,
  SearchBox,
  Tabs,
  useContent,
  type Props,
} from "./shared";
export function PhoneSkin(p: Props) {
  const { tab, setTab, q, setQ, items } = useContent(p, "最近通话");
  const [digits, setDigits] = useState(""),
    [call, setCall] = useState("");
  const list = tab === "收藏" ? items.filter((i) => i.favorite) : items;
  return (
    <div className="catalog-skin native-phone">
      <Header p={p} />
      <div className="catalog-scroll">
        <h1>{tab}</h1>
        {tab === "拨号键盘" ? (
          <div className="dialer">
            <output>{digits || "输入号码"}</output>
            <div>
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map(
                (k) => (
                  <button key={k} onClick={() => setDigits((s) => s + k)}>
                    {k}
                    <small>
                      {
                        (
                          {
                            "2": "ABC",
                            "3": "DEF",
                            "4": "GHI",
                            "5": "JKL",
                            "6": "MNO",
                            "7": "PQRS",
                            "8": "TUV",
                            "9": "WXYZ",
                          } as Record<string, string>
                        )[k]
                      }
                    </small>
                  </button>
                ),
              )}
            </div>
            <button
              className="dial-call"
              disabled={!digits}
              aria-label="模拟拨号"
              onClick={() => {
                setCall(digits);
                const i = items.find((i) => meta(i, "number") === digits);
                if (i) p.onRead(i.id);
              }}
            >
              <Phone size={24} />
            </button>
            <button onClick={() => setDigits((s) => s.slice(0, -1))}>
              删除
            </button>
          </div>
        ) : (
          <>
            <SearchBox value={q} set={setQ} />
            {tab==="最近通话" && Number(p.ui?.departureDay||0)>=10 && ["missed","talk","done"].includes(String(p.ui?.departureCall)) && <>{p.ui?.departureCallWasMissed===true&&<button className="call-row missed" onClick={()=>p.onUi?.("departureCallback",true)}><Phone size={17}/><span><strong>申惟</strong><small>未接来电{p.ui?.departureCall==="missed"?" · 点击回拨":""}</small></span><time>{String(p.ui?.departureCallTime||"")}</time></button>}{p.ui?.departureCall==="done"&&<div className="call-row"><Phone size={17}/><span><strong>申惟</strong><small>通话已结束</small></span><time>{String(p.ui?.departureCallEnd||"")}</time></div>}</>}
            {list.map((i) => (
              <button
                className={`call-row ${meta(i, "status") === "未接" ? "missed" : ""}`}
                key={i.id}
                onClick={() => p.onItem(i)}
              >
                <Phone size={17} />
                <span>
                  <strong>{i.title}</strong>
                  <small>
                    {meta(i, "number", i.sender)} ·{" "}
                    {meta(i, "status", "通话记录")}
                  </small>
                </span>
                <time>{i.id.startsWith("d2-missed-call-") ? i.time.slice(-5) : i.time.slice(5, 10)}</time>
              </button>
            ))}
            <Empty items={list} />
          </>
        )}
      </div>
      <Tabs
        tabs={["收藏", "最近通话", "通讯录", "拨号键盘"]}
        value={tab}
        set={setTab}
        icons={[<Star />, <Clock />, <Users />, <Grid />]}
      />
      {call && (
        <div className="virtual-call">
          <small>虚拟通话</small>
          <Avatar name={call} />
          <h2>{call}</h2>
          <p>这是作品内的通话模拟</p>
          <button aria-label="挂断" onClick={() => setCall("")}>
            <Phone />
          </button>
        </div>
      )}
    </div>
  );
}
export function ContactsSkin(p: Props) {
  const { q, setQ, items } = useContent(p, "所有联系人");
  return (
    <div className="catalog-skin native-contacts">
      <Header p={p} />
      <div className="catalog-scroll">
        <h1>通讯录</h1>
        <SearchBox value={q} set={setQ} />
        <button
          className="contact-self"
          onClick={() => {
            if (items[0]) p.onItem(items[0]);
            else if (p.creator) p.onAdd();
          }}
        >
          <Avatar name={p.owner ?? "我"} />
          <span>
            <strong>{p.owner ?? "我的名片"}</strong>
            <small>我的名片</small>
          </span>
        </button>
        {groupItems(items, "所有联系人").map((g) => (
          <section key={g}>
            <h4 className="native-section">{g}</h4>
            {items
              .filter((i) => (i.folder || "所有联系人") === g)
              .sort((a, b) => a.title.localeCompare(b.title, "zh-CN"))
              .map((i) => (
                <Row
                  key={i.id}
                  item={i}
                  onItem={p.onItem}
                  leading={<Avatar name={i.title} />}
                />
              ))}
          </section>
        ))}
        <Empty items={items} />
      </div>
    </div>
  );
}
export function PhotosSkin(p: Props) {
  const { tab, setTab, q, setQ, items } = useContent(p, "图库");
  const [album, setAlbum] = useState("");
  const [expandedVideo, setExpandedVideo] = useState<Item | null>(null);
  const list =
    tab === "收藏"
      ? items.filter((i) => i.favorite)
      : album
        ? items.filter((i) => (i.folder || "未分类") === album)
        : items;
  return (
    <div className="catalog-skin native-photos">
      <Header p={p} />
      <div className="catalog-scroll">
        <h1>{album || tab}</h1>
        {tab === "相簿" && !album ? (
          <div className="album-grid">
            {groupItems(items, "未分类").map((g) => (
              <button key={g} onClick={() => setAlbum(g)}>
                <Media
                  item={items.find((i) => (i.folder || "未分类") === g)!}
                  disableFullscreen
                />
                <strong>{g}</strong>
                <small>
                  {items.filter((i) => (i.folder || "未分类") === g).length} 项
                </small>
              </button>
            ))}
          </div>
        ) : (
          <>
            <SearchBox value={q} set={setQ} />
            <div className="photo-mosaic">
              {list.map((i) => (
                <button
                  aria-label={`查看${i.title}`}
                  key={i.id}
                  onClick={() => i.kind === "video" ? setExpandedVideo(i) : p.onItem(i)}
                >
                  <Media item={i} disableFullscreen />
                  {i.favorite && <Heart size={12} fill="white" />}
                </button>
              ))}
            </div>
            <p className="media-count">{list.length} 个项目</p>
          </>
        )}
        <Empty items={list} />
      </div>
      {expandedVideo && (
        <div className="photos-video-viewer" role="dialog" aria-label="视频播放">
          <button className="photos-video-close" onClick={() => setExpandedVideo(null)} aria-label="退出视频">退出视频 ✕</button>
          <video
            src={safeMedia(expandedVideo.media) || undefined}
            poster={expandedVideo.meta.poster ? safeMedia(expandedVideo.meta.poster) : undefined}
            controls
            autoPlay
            playsInline
            onEnded={() => p.onVideoEnded?.(expandedVideo.id)}
          />
          <div className="photos-video-caption">{expandedVideo.title}</div>
        </div>
      )}
      <Tabs
        tabs={["图库", "相簿", "收藏"]}
        value={tab}
        set={(t) => {
          setTab(t);
          setAlbum("");
        }}
        icons={[<Image />, <Folder />, <Heart />]}
      />
    </div>
  );
}
export function CameraSkin(p: Props) {
  const [mode, setMode] = useState("照片"),
    [index, setIndex] = useState(0);
  const frames = p.items.filter((i) =>
    mode === "视频" ? i.kind === "video" : i.kind !== "video",
  );
  const frame = frames[index % Math.max(frames.length, 1)];
  return (
    <div className="catalog-skin native-camera">
      <Header p={p} />
      <div className="camera-top">
        <span>闪光灯关闭</span>
        <span>{mode === "视频" ? "HD · 30" : "4:3"}</span>
      </div>
      <div className="camera-view">
        {frame ? <Media item={frame} /> : <p>未设置取景画面</p>}
        <div className="camera-grid" />
      </div>
      <div className="camera-mode">
        {["视频", "照片"].map((m) => (
          <button
            className={mode === m ? "selected" : ""}
            key={m}
            onClick={() => {
              setMode(m);
              setIndex(0);
            }}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="camera-controls">
        <button
          aria-label="查看上一画面"
          disabled={!frames.length}
          onClick={() => setIndex((i) => (i + 1) % frames.length)}
        >
          <Image size={24} />
        </button>
        <button
          className="camera-shutter"
          aria-label={p.creator ? "编辑拍摄画面" : "查看拍摄内容"}
          disabled={!p.creator && !frame}
          onClick={() => (p.creator ? p.onAdd() : frame && p.onItem(frame))}
        >
          <span />
        </button>
        <button
          aria-label="切换取景画面"
          disabled={frames.length < 2}
          onClick={() => setIndex((i) => i + 1)}
        >
          <Camera size={24} />
        </button>
      </div>
      <small className="camera-caption">作者设置的虚构取景内容</small>
    </div>
  );
}
export function SafariSkin(p: Props) {
  const [q, setQ] = useState(""),
    [tab, setTab] = useState("书签");
  const items = p.items
    .filter((i) =>
      (i.title + i.body + meta(i, "url"))
        .toLowerCase()
        .includes(q.toLowerCase()),
    )
    .filter((i) =>
      tab === "书签"
        ? i.favorite || i.folder !== "历史记录"
        : i.folder === "历史记录",
    );
  return (
    <div className="catalog-skin native-safari">
      <Header p={p} />
      <div className="catalog-scroll">
        <h1>{tab}</h1>
        <div className="safari-favorites">
          {items.map((i) => (
            <button key={i.id} onClick={() => p.onItem(i)}>
              <span>
                <Globe size={28} />
              </span>
              <strong>{i.title}</strong>
              <small>{meta(i, "url")}</small>
            </button>
          ))}
        </div>
        <Empty items={items} label="没有匹配的虚构网页" />
      </div>
      <label className="safari-address">
        <LockKeyhole size={13} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜索或输入虚构网址"
          aria-label="地址栏"
          onKeyDown={(e) => {
            if (e.key === "Enter" && items[0]) p.onItem(items[0]);
          }}
        />
        <Search size={16} />
      </label>
      <Tabs
        tabs={["书签", "历史记录"]}
        value={tab}
        set={setTab}
        icons={[<Globe />, <Clock />]}
      />
    </div>
  );
}
export function NotesSkin(p: Props) {
  const { q, setQ, items } = useContent(p, "备忘录");
  const [folder, setFolder] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const isDayThree = p.virtualTime?.startsWith("2026-02-02") === true;
  const dayTwoDiaryBody = "今天做完检查以后太困了，回病房就睡着了，完全忘记要给申惟发信息的事情。\n没想到他居然从公司跑到医院来了，我甚至都不知道他来过…\n晚上无聊翻了一下自己的IG，明明记录了那么多生活里的小事，却几乎找不到关于申惟的任何东西。\n好奇怪啊，他那么关心我，怎么会什么也没有。\n我们以前的关系到底是好还是不好呢？";
  const dayThreeDiaryBody = "今天申惟下班以后又过来了，还给我带了芒果蛋糕。\n\n我们一起吃了蛋糕，味道真的很好。他说我以前也很喜欢吃这个，心情不好的时候吃一点就会开心起来。\n\n感觉申惟好像记得很多我自己都不知道的事情。明明我已经完全不记得他了，但他跟我说话的时候又很自然，好像我们一直都是这样相处的。\n\n还有一件很好笑的事情，申惟说我一直叫他申惟，没大没小的，要叫哥哥才行。好吧，看在每天都有好吃的份上，就勉强叫你哥哥吧 (ง˙∇˙)ว";
  const isDayFour = p.virtualTime?.startsWith("2026-02-03") === true;
  const isDayFive = p.virtualTime?.startsWith("2026-02-04") === true;
  const dayFourDiaryBody = "前两天在网上刷到韩贞仙随口提了一句，申惟居然真的去买了，我看网上都说那家店至少要排队两个小时呢。\n虽然没有记忆，但和申惟相处起来也没有觉得别扭和尴尬，甚至希望他能快点下班…还是因为在医院太无聊了？也有可能…\n好想出院呀…\n不过明天申惟说他要加班不能来找我了…";
  const dayFiveDiaryBody = "昨晚做了一个很恐怖的梦…\n\n梦里和申惟一起去了环球影城，好像还是夏天去的，他穿的是一件衬衣，我穿的什么记不清了。\n\n只记得我们一直牵着手，玩了好几个项目。最后我走累了，我们就坐在了路边的长椅上。我居然还主动抱住他，一直往他怀里钻…\n\n更恐怖的是，申惟低头亲了我…\n\n我对哥哥怎么会有这样的想法呢，那可是亲生哥哥啊…这也太奇怪了";
  const isDaySix = p.virtualTime?.startsWith("2026-02-05") === true;
  const daySixDiaryBody = "本来打算今天也不理他的，结果他下午就过来了，还给我带了好多好吃的。明明早上还说自己一个人待着也挺好的，见到他以后又忍不住跟他说了好多话…一定是因为在医院太无聊了！\n\n哥哥走之前把水果都切好了，连电热毯都记得帮我打开。总觉得和他待在一起的时候，什么事情都不用自己操心。\n\n不过，作为哥哥的责任是什么意思？其实我也不知道自己想听到什么样的答案，但这个吧肯定不是我想听的。\n\n奇怪，明明他对我已经够好了，我到底还在不满意什么呢…";
  const daySevenDiary = p.virtualTime?.startsWith("2026-02-06") === true;
  const daySevenDiaryBody = "申惟今天说我再过一个星期就能出院了，虽然不太记得家里长什么样，但肯定比住在医院好。\n本来想问申惟要不要给妈妈打电话的来着，但想想她一着急肯定马上赶过来，还是等回家再说吧。\n哥哥给我带的水果捞好好吃";
  const dayEightDiary = p.virtualTime?.startsWith("2026-02-07") === true;
  const dayEightDiaryBody = "刚刚护士把报告送来了，说没什么问题，再过一周就可以出院啦！\n原本想等哥哥来了再把这个好消息告诉他，好像等不及了…";
  const dayNineDiary = p.virtualTime?.startsWith("2026-02-08") === true;
  const dayNineDiaryBody = "…到底是怎么回事\n为什么又梦到申惟了？？\n这次梦到我和他冷战了好久，他过来哄我，然后我们就接吻了…救命…\n我不会真的喜欢…\n冷静…失忆前的我到底是什么样的？那时候我也会做这样的梦吗？";
  const lateDiaryDay = ["2026-02-09","2026-02-10","2026-02-11","2026-02-12"].indexOf(p.virtualTime?.slice(0,10) || "") + 10;
  const lateDiaryBodies: Record<number,string> = {"10":"申惟今天终于把我出车祸的事情告诉爸爸妈妈了。\n光是想想妈妈见到我以后哭哭啼啼的样子就有点头疼ㅋㅋ不过这么久没见，我也确实有点想他们了。\n医生说恢复记忆这种事情急不来，让我不要给自己太大的压力。其实我现在已经没有刚醒来的时候那么着急了，反正回家以后应该也能慢慢熟悉起来吧。\n不过说起来真的很奇怪，明明还记得爸爸妈妈的样子，怎么偏偏把申惟忘得那么干净啊？要是他不来找我，我岂不是连自己有个哥哥都不知道了？\n也不知道发现我不认识他的时候，他有没有偷偷难过。\n算了，反正现在也重新认识了。","11":"{{playerName}}，你到底怎么了？只是申惟出去吃个饭而已，这很正常啊\n吃个饭有必要笑的那么开心吗？还要被人拍出来！我是病人啊不来照顾我还去和别人吃饭\n不对不对…不对不对…\n我这是在吃醋吗…我…喜欢申惟吗","12":"今天一睁眼就看见申惟了ㅋㅋ 居然真的那么早就过来了，我还以为他昨天只是哄哄我呢。下午他回家帮我收拾房间了，还问我有没有什么需要的东西。拜托，我连自己的房间长什么样都不知道啊…\n不过感觉什么都不用操心，申惟都会帮我弄好的。","13":"明天就要回家了。\n虽然医生说我恢复的很好，但是除了爸爸妈妈的脸以外，其他的我居然都没想起来。\n一直说想走想离开医院，真的要离开这样的生活，居然有点舍不得了。\n其实也不是，说实话是有点舍不得这样每天被哥哥照顾着的日子。\n不过回家了以后就可以天天见面了吧，还可以一起去别的地方玩……去环球影城吧，想想就很开心\n如果我以后恢复记忆了，和哥哥又会回到以前那样关系一般的状态吗？如果是那样的话，还是不要想起来好了。\n我喜欢申惟的，我确定。"};
  const lateDiary = lateDiaryDay >= 10;
  const diaryBody = lateDiary ? lateDiaryBodies[lateDiaryDay].replace("{{playerName}}", p.owner || "机主") : dayNineDiary ? dayNineDiaryBody : dayEightDiary ? dayEightDiaryBody : daySevenDiary ? daySevenDiaryBody : isDaySix ? daySixDiaryBody : isDayFive ? dayFiveDiaryBody : isDayFour ? dayFourDiaryBody : isDayThree ? dayThreeDiaryBody : dayTwoDiaryBody;
  const draftKey = lateDiary ? `day${lateDiaryDay}DiaryDraft` : dayNineDiary ? "day9DiaryDraft" : dayEightDiary ? "day8DiaryDraft" : daySevenDiary ? "day7DiaryDraft" : isDaySix ? "day6DiaryDraft" : isDayFive ? "day5DiaryDraft" : isDayFour ? "day4DiaryDraft" : isDayThree ? "day3DiaryDraft" : "diaryDraft";
  const savedKey = lateDiary ? `day${lateDiaryDay}DiarySaved` : dayNineDiary ? "day9DiarySaved" : dayEightDiary ? "day8DiarySaved" : daySevenDiary ? "day7DiarySaved" : isDaySix ? "day6DiarySaved" : isDayFive ? "day5DiarySaved" : isDayFour ? "day4DiarySaved" : isDayThree ? "day3DiarySaved" : "diarySaved";
  const initialDraft = p.ui?.[draftKey];
  const [typedText, setTypedText] = useState(typeof initialDraft === "string" ? initialDraft : "");
  const openKeyboard = useContext(KeyboardContext);
  const saved = p.ui?.[savedKey] === true;
  const photoAdded = daySevenDiary && p.ui?.day7DiaryPhotoAdded === true;
  const diaryComplete = typedText === diaryBody && (!daySevenDiary || photoAdded);
  const instagramExplored = p.ui?.instagramExplored === true;
  const canWrite = lateDiary ? (p.ui?.[`day${lateDiaryDay}DiaryReady`] === true) : dayNineDiary ? true : dayEightDiary ? p.ui?.day8DiaryReady === true : daySevenDiary ? p.ui?.day7DiaryReady === true : isDaySix ? p.ui?.day6DiaryReady === true : isDayFour ? p.ui?.day4DiaryReady === true : isDayFive || (isDayThree
    ? p.ui?.day3DiaryReady === true
    : instagramExplored && p.virtualTime?.startsWith("2026-02-01") === true);
  const showAddDiaryHint = useDelayedHint(!saved && canWrite && !writing ? draftKey : "");
  const diaryEnd = useDiaryEnd(writing && !!typedText, typedText, ".notes-diary-scroll");
  const updateDiaryDraft = (value: string) => { setTypedText(value); p.onUi?.(draftKey, value); };
  const endingReady = p.ui?.endingNotesReady === true;
  const deleted = endingReady && p.ui?.endingConfessionRevealed === true ? endingDiaryItems(p.ui?.endingRoute === "pseudo" ? "pseudo" : "true", p.owner || "机主") : [];
  const list = folder === "最近删除" ? deleted : folder
    ? items.filter((i) => (i.folder || "备忘录") === folder)
    : items;
  return (
    <div className="catalog-skin native-notes">
      <Header p={p}>
        {writing && <button onClick={() => { openKeyboard(false); setWriting(false); }}>取消</button>}
      </Header>
      {writing ? (
        <div className="catalog-scroll notes-diary-scroll">
          <div style={{ color: "#8e8e93", fontSize: 14, marginBottom: 12 }}>新建备忘录 · {lateDiary ? `2026年2月${lateDiaryDay-1}日` : dayNineDiary ? "2026年2月8日" : dayEightDiary ? "2026年2月7日" : daySevenDiary ? "2026年2月6日" : isDaySix ? "2026年2月5日" : isDayFive ? "2026年2月4日" : isDayFour ? "2026年2月3日" : isDayThree ? "2026年2月2日" : "2026年2月1日"}</div>
          <h2 style={{ fontSize: 20, margin: "0 0 14px" }}>{lateDiary ? `2月${lateDiaryDay-1}日 日记` : dayNineDiary ? "2月8日 日记" : dayEightDiary ? "2月7日 日记" : daySevenDiary ? "2月6日 日记" : isDaySix ? "2月5日 日记" : isDayFive ? "2月4日 日记" : isDayFour ? "2月3日 日记" : isDayThree ? "2月2日 日记" : "2月1日 日记"}</h2>
          <div className="notes-diary-body">
            {typedText || <span style={{ color: "#aaa" }}>点击下方输入，开始写今天的日记……</span>}
            <span ref={diaryEnd} className="notes-draft-end" aria-hidden="true" />
          </div>
          {typedText.length < diaryBody.length && (
            <button className="catalog-add" style={{ marginTop: 18, width: "100%" }} onClick={() => { const prefix = typedText; openKeyboard(true, diaryBody.slice(prefix.length), value => updateDiaryDraft(prefix + value)); }}>
              <FileText size={16} /> {typedText ? "继续输入日记" : "输入日记内容"}
            </button>
          )}
          {daySevenDiary && typedText === diaryBody && (photoAdded ? (
            <img src="./photos/day7-fruit-yogurt.jpg" alt="水果捞" style={{ display: "block", width: "100%", borderRadius: 8, marginTop: 12 }} />
          ) : (
            <button className="catalog-add" style={{ marginTop: 12, width: "100%" }} onClick={() => { openKeyboard(false); p.onUi?.("day7DiaryPhotoAdded", true); }}>添加照片</button>
          ))}
          <button className="catalog-add" style={{ marginTop: 10, width: "100%", opacity: diaryComplete ? 1 : .45 }} disabled={!diaryComplete} onClick={() => { p.onUi?.(savedKey, true); openKeyboard(false); setWriting(false); }}>
            保存日记
          </button>
          <small style={{ display: "block", color: "#8e8e93", fontSize: 13, marginTop: 12 }}>使用备忘录自带键盘输入。日记内容会自动保留。</small>
        </div>
      ) : (
        <>
          {showAddDiaryHint && (
            <div className="notes-add-guide notes-add-toast unified-notes-hint" role="status"><strong>提示</strong><span>请点击添加备忘录</span></div>
          )}
          <div className="catalog-scroll">
            <button className="notes-back" onClick={() => setFolder(null)}>
              <Folder size={17} />
              文件夹
            </button>
            <h1>{folder || "所有备忘录"}</h1>
            <SearchBox value={q} set={setQ} />
            {!folder && (
              <div className="note-folders">
                {groupItems(items, "备忘录").map((g) => (
                  <button key={g} onClick={() => setFolder(g)}>
                    <Folder size={17} />
                    {g}
                    <small>{items.filter((i) => (i.folder || "备忘录") === g).length}</small>
                  </button>
                ))}
                {p.ui?.endingAvailable === true && <button type="button" onClick={() => { setFolder("最近删除"); setQ(""); if (endingReady) p.onUi?.("endingRecentlyDeletedOpened",true); }}>
                  <Folder size={17}/> 最近删除 <small>{endingReady ? endingDiaryCount(p.ui?.endingRoute === "pseudo" ? "pseudo" : "true") : 0}</small>
                </button>}
              </div>
            )}
            <div className="notes-list">
              {list.map((i) => (
                <button key={i.id} onClick={() => p.onItem(i)}>
                  <strong>{i.password && <LockKeyhole size={12} />} {i.title}</strong>
                  <p><time>{i.time.slice(5, 10)}</time> {i.password ? "已锁定的备忘录" : i.body.split("\n")[0]}</p>
                  <small>{i.folder}</small>
                </button>
              ))}
            </div>
            <Empty items={list} />
          </div>
          <div className="notes-footer">
            <span>{list.length} 则备忘录</span>
            {!saved && canWrite && (
              <button className="catalog-add" onClick={() => setWriting(true)}>
                <Plus size={15} /> 添加备忘录
              </button>
            )}
            {!isDayThree && !isDayFour && !isDayFive && !instagramExplored && p.virtualTime?.startsWith("2026-02-01") && <span>请先探索 Instagram</span>}
            {saved && <span>今日日记已保存</span>}
            {p.creator && <Add p={p} label="新建备忘录" />}
          </div>
        </>
      )}
    </div>
  );
}

export function CalendarSkin(p: Props) {
  const departure = p.ui?.departureCalendarReady === true;
  const [month, setMonth] = useState(departure?1:8),
    [year, setYear] = useState(2026),
    [day, setDay] = useState(departure?13:1);
  const openKeyboard=useContext(KeyboardContext);
  const [draft,setDraft]=useState(String(p.ui?.dischargeDraft||""));
  const saved=p.ui?.dischargeSaved===true;
  const departureSelected=departure&&year===2026&&month===1&&day===13;
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const list = p.items.filter((i) =>
    i.time.startsWith(`${prefix}-${String(day).padStart(2, "0")}`),
  );
  const move = (d: number) => {
    const date = new Date(Date.UTC(year, month + d, 1));
    setYear(date.getUTCFullYear());
    setMonth(date.getUTCMonth());
    setDay(1);
  };
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay(),
    days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return (
    <div className="catalog-skin native-calendar">
      <Header p={p} />
      <div className="catalog-scroll">
        <div className="month-title">
          <button aria-label="上个月" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <h2>
            {year} 年 {month + 1} 月
          </h2>
          <button aria-label="下个月" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="calendar-grid">
          {["日", "一", "二", "三", "四", "五", "六"].map((t) => (
            <small key={t}>{t}</small>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <span key={"blank" + i} />
          ))}
          {Array.from({ length: days }, (_, i) => (
            <button
              className={day === i + 1 ? "selected" : ""}
              key={i}
              onClick={() => setDay(i + 1)}
            >
              {i + 1}
              {(p.items.some((x) =>
                x.time.startsWith(
                  `${prefix}-${String(i + 1).padStart(2, "0")}`,
                ),
              ) || (departure&&saved&&year===2026&&month===1&&i===12)) && <i />}
            </button>
          ))}
        </div>
        <h4 className="native-section">
          {month + 1} 月 {day} 日
        </h4>
        {list.map((i) => (
          <button
            className="calendar-event"
            key={i.id}
            onClick={() => p.onItem(i)}
          >
            <time>{i.time.slice(-5)}</time>
            <div>
              <strong>{i.title}</strong>
              <p>{meta(i, "location", i.body)}</p>
            </div>
          </button>
        ))}
        {departure && <div style={{margin:"12px 0",color:"#e54d4d",fontWeight:600}}>距离出院还有 {Math.max(0,14-Number(p.ui?.departureDay||0))} 天</div>}
        {departureSelected && (saved?<div className="calendar-event"><time>全天</time><div><strong>{dischargeTitle}</strong><p>终于可以回家了！ · 共享日程</p></div></div>:<div style={{display:"grid",gap:10}}><button className="catalog-add" onClick={()=>{openKeyboard(true,dischargeTitle.slice(draft.length),v=>{const next=draft+v;setDraft(next);p.onUi?.("dischargeDraft",next);});}}>{draft||"添加出院日程"}</button><button className="catalog-add" disabled={draft!==dischargeTitle} onClick={()=>{openKeyboard(false);p.onUi?.("dischargeSaved",true);}}>保存日程</button></div>)}
        {!departureSelected&&<Empty items={list} label="当天没有日程" />}
        <Add p={p} label="添加日程" />
      </div>
    </div>
  );
}
export function MailSkin(p: Props) {
  const { tab, setTab, q, setQ, items } = useContent(p, "收件箱");
  const list = items.filter(
    (i) =>
      tab === "全部邮件" ||
      i.folder === tab ||
      (tab === "收件箱" &&
        (!i.folder || !["草稿", "已发送"].includes(i.folder))),
  );
  return (
    <div className="catalog-skin native-mail">
      <Header p={p} />
      <div className="mail-folders">
        {["收件箱", "草稿", "已发送", "全部邮件"].map((t) => (
          <button
            key={t}
            className={tab === t ? "selected" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="catalog-scroll">
        <h1>{tab}</h1>
        <SearchBox value={q} set={setQ} />
        {list.map((i) => (
          <button
            className="mail-preview"
            key={i.id}
            onClick={() => p.onItem(i)}
          >
            <i className={!i.read ? "unread" : ""} />
            <div>
              <strong>{i.sender}</strong>
              <h3>{i.title}</h3>
              <p>{i.body}</p>
            </div>
            <time>{i.time.slice(5, 10)}</time>
          </button>
        ))}
        <Empty items={list} />
      </div>
      <footer className="mail-footer">
        <span>{list.length} 封邮件</span>
        <Add p={p} label="写邮件" />
      </footer>
    </div>
  );
}
export function ClockSkin(p: Props) {
  const { tab, setTab, items } = useContent(p, "闹钟");
  const [enabled, setEnabled] = useSkinState<string[]>(p, "alarms", []),
    [seconds, setSeconds] = useState(0),
    [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return (
    <div className="catalog-skin native-clock">
      <Header p={p} />
      <div className="catalog-scroll">
        <h1>{tab}</h1>
        {tab === "秒表" ? (
          <div className="stopwatch">
            <output>
              {String(Math.floor(seconds / 60)).padStart(2, "0")}:
              {String(seconds % 60).padStart(2, "0")}
            </output>
            <div>
              <button
                onClick={() => {
                  setSeconds(0);
                  setRunning(false);
                }}
              >
                复位
              </button>
              <button onClick={() => setRunning(!running)}>
                {running ? "暂停" : "开始"}
              </button>
            </div>
          </div>
        ) : (
          items.map((i) => (
            <div className="alarm-row" key={i.id}>
              <button onClick={() => p.onItem(i)}>
                <time>{meta(i, "clock", i.time.slice(-5))}</time>
                <small>
                  {tab === "世界时钟" ? meta(i, "city", i.title) : i.title}
                </small>
              </button>
              {tab === "闹钟" ? (
                <button
                  role="switch"
                  aria-label={`闹钟${i.title}`}
                  aria-checked={enabled.includes(i.id)}
                  className={`native-switch ${enabled.includes(i.id) ? "on" : ""}`}
                  onClick={() =>
                    setEnabled(
                      enabled.includes(i.id)
                        ? enabled.filter((x) => x !== i.id)
                        : [...enabled, i.id],
                    )
                  }
                >
                  <span />
                </button>
              ) : (
                <Clock size={35} />
              )}
            </div>
          ))
        )}
      </div>
      <Tabs
        tabs={["世界时钟", "闹钟", "秒表"]}
        value={tab}
        set={setTab}
        icons={[<Globe />, <Clock />, <Clock />]}
      />
    </div>
  );
}
export function RemindersSkin(p: Props) {
  const { tab, setTab, q, setQ, items } = useContent(p, "全部");
  const [checked, setChecked] = useSkinState<string[]>(p, "checked", []);
  const list =
    tab === "已完成"
      ? items.filter((i) => checked.includes(i.id))
      : items.filter((i) => !checked.includes(i.id));
  return (
    <div className="catalog-skin native-reminders">
      <Header p={p} />
      <div className="catalog-scroll">
        <SearchBox value={q} set={setQ} />
        <div className="reminder-categories">
          {["全部", "已完成"].map((t) => (
            <button key={t} onClick={() => setTab(t)}>
              <Calendar size={22} />
              <strong>
                {t === "全部" ? items.length - checked.length : checked.length}
              </strong>
              <span>{t}</span>
            </button>
          ))}
        </div>
        <h1>{tab}</h1>
        {list.map((i) => (
          <div className="reminder-row" key={i.id}>
            <button
              aria-label={`完成${i.title}`}
              role="checkbox"
              aria-checked={checked.includes(i.id)}
              onClick={() =>
                setChecked(
                  checked.includes(i.id)
                    ? checked.filter((x) => x !== i.id)
                    : [...checked, i.id],
                )
              }
            >
              <CheckCircle size={21} />
            </button>
            <button onClick={() => p.onItem(i)}>
              <strong>{i.title}</strong>
              {i.id === "ending-memory-clue" && <p style={{whiteSpace:"normal",lineHeight:1.6}}>{i.body}</p>}
              <small>
                {i.time} · {i.folder}
              </small>
            </button>
          </div>
        ))}
        <Add p={p} label="新提醒事项" />
      </div>
    </div>
  );
}
export function FilesSkin(p: Props) {
  const { tab, setTab, q, setQ, items } = useContent(p, "最近项目");
  const [folder, setFolder] = useState("");
  const list = folder
    ? items.filter((i) => (i.folder || "我的iPhone") === folder)
    : items;
  return (
    <div className="catalog-skin native-files">
      <Header p={p} />
      <div className="catalog-scroll">
        <h1>{folder || tab}</h1>
        <SearchBox value={q} set={setQ} />
        {tab === "浏览" && !folder ? (
          <div className="file-folders">
            {groupItems(items, "我的iPhone").map((g) => (
              <button key={g} onClick={() => setFolder(g)}>
                <Folder size={45} />
                <strong>{g}</strong>
              </button>
            ))}
          </div>
        ) : (
          <div className="file-grid">
            {list.map((i) => (
              <div key={i.id}>
                <button onClick={() => p.onItem(i)}>
                  {i.media ? <Media item={i} /> : <FileText size={49} />}
                  <strong>{i.title}</strong>
                  <small>
                    {meta(i, "extension", "文件")} ·{" "}
                    {meta(i, "size", i.time.slice(0, 10))}
                  </small>
                </button>
                <button
                  aria-label={`下载${i.title}文本`}
                  onClick={() =>
                    download(
                      new Blob([i.body], { type: "text/plain" }),
                      `${i.title}.txt`,
                    )
                  }
                >
                  <Download size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
        <Empty items={list} />
      </div>
      <Tabs
        tabs={["最近项目", "浏览"]}
        value={tab}
        set={(t) => {
          setTab(t);
          setFolder("");
        }}
        icons={[<Clock />, <Folder />]}
      />
    </div>
  );
}
export function MusicSkin(p: Props) {
  const { tab, setTab, items } = useContent(p, "资料库");
  const [song, setSong] = useTrack(p, items);
  const [sleepTrack,setSleepTrack]=useState(-1);
  const sleepAvailable=Number(p.ui?.departureDay||0)>=12&&["music","playing","done"].includes(String(p.ui?.departureRain));
  return (
    <div className="catalog-skin native-music">
      <Header p={p} />
      <div className="catalog-scroll">
        <h1>{tab}</h1>
        {sleepAvailable&&<section style={{padding:"14px 0"}}><h2>睡前歌单</h2>{!Array.isArray(p.ui?.departurePlaylist)||!p.ui.departurePlaylist.some(Boolean)?<small>音频素材待补充</small>:null}{["夜雨","晚安","静夜","好梦"].map((title,index)=><button key={title} className="music-track" onClick={()=>{setSleepTrack(index);p.onUi?.("departurePlay",true);}}><small>{sleepTrack===index?"▶":index+1}</small><span><strong>{title}</strong><small>{sleepTrack===index?"播放中":"睡前歌单"}</small></span><Music size={18}/></button>)}{sleepTrack>=0&&Array.isArray(p.ui?.departurePlaylist)&&safeMedia(p.ui.departurePlaylist[sleepTrack]||"")&&<audio key={sleepTrack} autoPlay controls src={safeMedia(p.ui.departurePlaylist[sleepTrack])}/>}</section>}
        {tab === "歌单" ? (
          <div className="music-albums">
            {groupItems(items, "我的音乐").map((g) => (
              <button
                key={g}
                onClick={() => {
                  const i = items.find((i) => (i.folder || "我的音乐") === g);
                  if (i) setSong(i);
                }}
              >
                <Music size={51} />
                <strong>{g}</strong>
              </button>
            ))}
          </div>
        ) : (
          items.map((i, n) => (
            <button
              className="music-track"
              key={i.id}
              onClick={() => {
                setSong(i);
              }}
            >
              <small>{n + 1}</small>
              <span>
                <strong>{i.title}</strong>
                <small>
                  {i.sender} · {meta(i, "album")}
                </small>
              </span>
              <span>{meta(i, "duration")}</span>
            </button>
          ))
        )}
        <Empty items={items} />
      </div>
      {song && (
        <div className="native-now-playing">
          <button onClick={() => p.onItem(song)}>
            <Music size={20} />
            {song.title}
          </button>
          {song.kind === "audio" && safeMedia(song.media) ? (
            <AudioPlayer p={p} item={song} />
          ) : (
            <button onClick={() => p.onItem(song)}>查看歌曲内容</button>
          )}
          <button
            aria-label="下一首"
            onClick={() =>
              setSong(
                items[
                  (items.findIndex((i) => i.id === song.id) + 1) % items.length
                ],
              )
            }
          >
            <SkipForward size={18} />
          </button>
        </div>
      )}
      <Tabs
        tabs={["资料库", "歌单"]}
        value={tab}
        set={setTab}
        icons={[<Music />, <Folder />]}
      />
    </div>
  );
}
function LocationMap({
  items,
  onItem,
  find = false,
}: {
  items: Item[];
  onItem: (i: Item) => void;
  find?: boolean;
}) {
  return (
    <div className={`fiction-map ${find ? "find-map" : ""}`}>
      <svg viewBox="0 0 300 300" aria-label="原创虚构地图">
        <rect width="300" height="300" fill="#e4e5d8" />
        {[35, 100, 190, 260].map((n) => (
          <path
            key={n}
            d={`M0 ${n} H300 M${n} 0 V300`}
            stroke="#fff"
            strokeWidth="11"
          />
        ))}
        <path
          d="M20 0 Q190 110 120 300"
          stroke="#b6d8df"
          strokeWidth="24"
          fill="none"
        />
        <rect x="205" y="112" width="42" height="65" rx="7" fill="#bdcfac" />
      </svg>
      {items.map((i, n) => (
        <button
          key={i.id}
          aria-label={`地图位置${i.title}`}
          className="map-pin"
          style={{
            left: `${Math.max(5, Math.min(90, Number(meta(i, "x", String(20 + ((n * 17) % 65))))))}%`,
            top: `${Math.max(8, Math.min(80, Number(meta(i, "y", String(25 + ((n * 13) % 50))))))}%`,
          }}
          onClick={() => onItem(i)}
        >
          {find ? <Avatar name={i.title} /> : <MapPin size={24} />}
        </button>
      ))}
    </div>
  );
}
export function MapsSkin(p: Props) {
  const { q, setQ, items } = useContent(p, "地点");
  return (
    <div className="catalog-skin native-maps">
      <Header p={p} />
      <LocationMap items={items} onItem={p.onItem} />
      <div className="map-sheet">
        <SearchBox value={q} set={setQ} placeholder="搜索虚构地点" />
        <div className="map-places">
          {items.map((i) => (
            <Row key={i.id} item={i} onItem={p.onItem} leading={<MapPin />} />
          ))}
        </div>
      </div>
    </div>
  );
}
export function WalletSkin(p: Props) {
  const [selected, setSelected] = useState("");
  const cards = p.items.filter((i) => i.folder !== "交易"),
    transactions = p.items.filter((i) => i.folder === "交易");
  return (
    <div className="catalog-skin native-wallet">
      <Header p={p} />
      <div className="catalog-scroll">
        <h1>钱包</h1>
        <div className="wallet-stack">
          {cards.map((i, n) => (
            <button
              key={i.id}
              className={selected === i.id ? "selected" : ""}
              style={{
                background: ["#252d38", "#716456", "#4a655d", "#735e6b"][n % 4],
              }}
              onClick={() => {
                setSelected(i.id);
                p.onItem(i);
              }}
            >
              <strong>{i.title}</strong>
              <span>{meta(i, "number", "••••")}</span>
              <small>{meta(i, "amount", i.sender)}</small>
            </button>
          ))}
        </div>
        <h4 className="native-section">交易记录</h4>
        {transactions.map((i) => (
          <Row key={i.id} item={i} onItem={p.onItem} leading={<Wallet />}>
            <strong>{meta(i, "amount")}</strong>
          </Row>
        ))}
        <Empty items={p.items} />
      </div>
    </div>
  );
}
export function FindSkin(p: Props) {
  const { tab, setTab, items } = useContent(p, "设备");
  const list = items.filter((i) =>
    tab === "设备" ? i.folder !== "人物" : i.folder === "人物",
  );
  return (
    <div className="catalog-skin native-find">
      <Header p={p} />
      <LocationMap items={list} onItem={p.onItem} find />
      <div className="find-sheet">
        <h2>{tab}</h2>
        {list.map((i) => (
          <Row
            key={i.id}
            item={i}
            onItem={p.onItem}
            leading={<Avatar name={i.title} />}
          >
            {meta(i, "status", "位置记录")}
          </Row>
        ))}
        <Empty items={list} />
      </div>
      <Tabs
        tabs={["人物", "设备"]}
        value={tab}
        set={setTab}
        icons={[<Users />, <MapPin />]}
      />
    </div>
  );
}
