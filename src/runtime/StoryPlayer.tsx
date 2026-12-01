import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Phone } from "../Phone";
import { validateWork, type Work } from "../schema";
import "../styles.css";
import "./player.css";

function personalize(input: Work, playerName: string, route: "true" | "pseudo"): Work {
  const replace = (value: unknown): unknown => {
    if (typeof value === "string") return value.replaceAll("{{playerName}}", playerName);
    if (Array.isArray(value)) return value.map(replace);
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, replace(item)]),
      );
    }
    return value;
  };
  const work = replace(input) as Work;
  let hash = 0;
  for (const char of playerName) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  work.id = `${input.id}-${hash.toString(36)}${route === "pseudo" ? "-pseudo" : ""}`;
  work.variables = { ...work.variables, endingRoute: route };
  work.phone.owner = playerName;
  return work;
}

function StoryPlayer() {
  const [viewport, setViewport] = useState(() => ({
    height: window.visualViewport?.height ?? window.innerHeight,
    top: window.visualViewport?.offsetTop ?? 0,
  }));
  useEffect(() => {
    const updateViewport = () => {
      setViewport({
        height: window.visualViewport?.height ?? window.innerHeight,
        top: window.visualViewport?.offsetTop ?? 0,
      });
    };
    const visualViewport = window.visualViewport;
    visualViewport?.addEventListener("resize", updateViewport);
    visualViewport?.addEventListener("scroll", updateViewport);
    window.addEventListener("resize", updateViewport);
    updateViewport();
    return () => {
      visualViewport?.removeEventListener("resize", updateViewport);
      visualViewport?.removeEventListener("scroll", updateViewport);
      window.removeEventListener("resize", updateViewport);
    };
  }, []);
  const [work, setWork] = useState<Work | null>(null);
  const [playerWork, setPlayerWork] = useState<Work | null>(null);
  const [playerName, setPlayerName] = useState("");
  const [route, setRoute] = useState<"true" | "pseudo" | "">("");
  const [stage, setStage] = useState<"name" | "disclaimer" | "play">("name");
  const [error, setError] = useState("");

  useEffect(() => {
    const abort = new AbortController();
    fetch(
      new URLSearchParams(location.search).get("preview") === "test"
        ? "./test-work.json"
        : new URLSearchParams(location.search).get("template") === "blank"
          ? "./blank-work.json"
          : "./work.json",
      { signal: abort.signal },
    )
      .then((r) => {
        if (!r.ok) throw Error("缺少 work.json");
        return r.json();
      })
      .then((x) => {
        const loaded = validateWork(x);
        document.title =
          loaded.title === "捡手机" ? "捡手机" : loaded.title + " · 捡手机";
        setWork(loaded);
        if (!JSON.stringify(loaded).includes("{{playerName}}")) {
          setPlayerWork(loaded);
          setStage("play");
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(String(e));
      });
    return () => abort.abort();
  }, []);

  const start = () => {
    if (!work || !playerName.trim() || !route) return;
    setPlayerWork(personalize(work, playerName.trim(), route));
    setStage("play");
  };

  return (
    <main
      className={"story-runtime" + (stage === "play" ? " story-runtime-playing" : "")}
      style={stage === "play" ? undefined : { height: viewport.height, top: viewport.top }}
    >
      {playerWork && stage === "play" ? (
        <Phone work={playerWork} />
      ) : work && stage === "name" ? (
        <section className="story-entry">
          <div className="story-entry-card">
            <span className="story-entry-eyebrow">FOUND PHONE · 01.31</span>
            <h1>申惟平时怎么称呼你？</h1>
            <p>输入一个你希望他称呼你的名字。</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (playerName.trim() && route) setStage("disclaimer");
              }}
            >
              <input
                autoFocus
                value={playerName}
                maxLength={16}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="输入称呼"
                aria-label="你的称呼"
              />
              <fieldset style={{border:0,padding:0,margin:"12px 0",textAlign:"left"}}>
                <legend style={{fontSize:14,marginBottom:8}}>玩家偏好</legend>
                <div style={{display:"flex",gap:12}}>
                  {(["true","pseudo"] as const).map(value => (
                    <label key={value} style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:6,padding:12,border:"1px solid #d5cbc3",borderRadius:10,cursor:"pointer"}}>
                      <input type="radio" name="ending-route" value={value} checked={route===value} onChange={()=>setRoute(value)} style={{width:16,margin:0}}/>
                      {value==="true"?"真骨":"伪骨"}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button type="submit" disabled={!playerName.trim() || !route}>
                继续
              </button>
            </form>
          </div>
        </section>
      ) : work && stage === "disclaimer" ? (
        <section className="story-entry">
          <div className="story-entry-card">
            <span className="story-entry-eyebrow">BEFORE YOU BEGIN</span>
            <h1>开始之前</h1>
            <p>故事情节纯属虚构，请勿代入现实世界。</p>
            <button type="button" onClick={start}>
              我知道了，开始故事
            </button>
          </div>
        </section>
      ) : (
        <p role="status">{error || "正在打开手机…"}</p>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<StoryPlayer />);
