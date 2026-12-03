import { z } from "zod";
import { useState, useEffect, useMemo } from "react";
import { workSchema, type Work } from "../schema";
export const widgetSchema = z.object({
  id: z
    .string()
    .regex(/^widget-[a-zA-Z0-9-]+$/)
    .max(80),
  type: z.enum(["calendar", "clock", "weather", "notes", "battery"]),
  size: z.enum(["small", "medium", "large"]),
});
export const layoutSchema = z
  .object({
    version: z.literal(1),
    workId: z.string(),
    previewLayoutRevision: z.number().int().min(0).default(0),
    apps: workSchema.shape.apps,
    widgets: z.array(widgetSchema).max(24),
    order: z.array(z.string().max(150)).max(500),
    cleared: z.array(z.string()).max(100),
    positions: z
      .record(
        z.string().max(150),
        z.object({
          page: z.number().int().min(0).max(19),
          x: z.number().int().min(0).max(3),
          y: z.number().int().min(0).max(5),
        }),
      )
      .default({}),
  })
  .strict();
export type DeviceLayout = z.infer<typeof layoutSchema>;
export type Widget = z.infer<typeof widgetSchema>;
export type AppConfig = Work["apps"][number];
const isShiyuStory = (id: string) =>
  id === "shiyu-phone-story-v3" || id.startsWith("shiyu-phone-story-v3-");
export function ensureAppStore(work: Work): Work {
  const apps = work.apps.some((a) => a.id === "appstore")
    ? work.apps
    : [
        ...work.apps,
        {
          id: "appstore",
          name: "App Store",
          installed: true,
          visible: true,
          dock: false,
          folder: "",
          icon: "",
        },
      ];
  if (!isShiyuStory(work.id)) return { ...work, apps };
  return {
    ...work,
    apps: apps.map((a) =>
      a.id === "appstore"
        ? { ...a, name:"App Store", installed: true, visible: true, dock: false, folder: "" }
        : a,
    ),
  };
}
function alignSocialAppsWithInstagram(layout: DeviceLayout) {
  const socialIds = ["instagram", "twitter", "threads"];
  for (const id of socialIds) {
    const social = layout.apps.find((a) => a.id === id);
    if (social) {
      social.installed = true;
      social.visible = true;
      social.folder = "";
      social.dock = false;
    }
  }
  const baseline: DeviceLayout = {
    ...layout,
    apps: layout.apps.map((app) =>
      app.id === "twitter" || app.id === "threads"
        ? { ...app, installed: false, visible: false, folder: "", dock: false }
        : app,
    ),
    order: layout.order.filter((id) => !socialIds.includes(id)),
    positions: { ...layout.positions },
  };
  delete baseline.positions.twitter;
  delete baseline.positions.threads;
  const baselinePages = packHome(homeEntries(baseline), baseline.positions);
  const pageIndex = baselinePages.findIndex((page) =>
    page.some((cell) => cell.entry.key === "instagram"),
  );
  const instagramCell =
    pageIndex >= 0
      ? baselinePages[pageIndex].find((cell) => cell.entry.key === "instagram")
      : undefined;
  const anchor = instagramCell
    ? { page: pageIndex, x: instagramCell.x, y: instagramCell.y }
    : { page: 0, x: 0, y: 0 };
  const adjacent = [0, 1, 2, 3]
    .filter((x) => x !== anchor.x)
    .sort((a, b) => Math.abs(a - anchor.x) - Math.abs(b - anchor.x))
    .slice(0, 2);
  const targetXs = new Set(adjacent);
  for (const [key, position] of Object.entries(layout.positions)) {
    if (
      !socialIds.includes(key) &&
      position.page === anchor.page &&
      position.y === anchor.y &&
      targetXs.has(position.x)
    ) {
      delete layout.positions[key];
    }
  }
  layout.positions.instagram = {
    page: anchor.page,
    x: anchor.x,
    y: anchor.y,
  };
  layout.positions.twitter = {
    page: anchor.page,
    x: adjacent[0],
    y: anchor.y,
  };
  layout.positions.threads = {
    page: anchor.page,
    x: adjacent[1],
    y: anchor.y,
  };
  layout.order = [
    "instagram",
    "twitter",
    "threads",
    ...layout.order.filter((id) => !socialIds.includes(id)),
  ];
}
// Keep Coupang on the first Home Screen, without relocating the existing social row.
function pinCoupang(layout: DeviceLayout) {
  const app=layout.apps.find(a=>a.id==="coupang");
  if(!app)return;
  Object.assign(app,{installed:true,visible:true,dock:false,folder:""});
  delete layout.positions.coupang;
  const baseline={...layout,apps:layout.apps.filter(a=>a.id!=="coupang")};
  const page=packHome(homeEntries(baseline),baseline.positions)[0]||[];
  const occupied=new Set<number>();
  for(const cell of page)for(let y=cell.y;y<cell.y+cell.h;y++)for(let x=cell.x;x<cell.x+cell.w;x++)occupied.add(y*4+x);
  let slot=Array.from({length:24},(_,i)=>i).find(i=>!occupied.has(i));
  if(slot===undefined){
    const candidate=[...page].reverse().find(c=>c.entry.kind==="app"&&!["instagram","twitter","threads","kakao","notes","calendar","photos"].includes(c.entry.key));
    if(candidate){slot=candidate.y*4+candidate.x;delete layout.positions[candidate.entry.key];}
  }
  if(slot!==undefined)layout.positions.coupang={page:0,x:slot%4,y:Math.floor(slot/4)};
  layout.order=["coupang",...layout.order.filter(id=>id!=="coupang")];
}

function resetStoryStore(layout:DeviceLayout){
  for(const id of ["appstore","delivery","coupang"]){
    const app=layout.apps.find(a=>a.id===id);
    if(!app)continue;
    const visible=id!=="coupang";
    Object.assign(app,{installed:visible,visible,dock:false,folder:"",...(id==="appstore"?{name:"App Store"}:id==="delivery"?{name:"外卖民族"}:{})});
    if(id==="coupang")delete layout.positions[id];
  }
  layout.order=layout.order.filter(id=>!["appstore","delivery","coupang"].includes(id));
  layout.order.push("delivery","appstore");
}
// The runtime's saved installation flag, not the shared launcher layout, controls the icon.
export function storyStoreLayout(base:DeviceLayout,installed:boolean):DeviceLayout{
  const layout=structuredClone(base);
  resetStoryStore(layout);
  if(installed)pinCoupang(layout);
  return layout;
}
export function defaultLayout(input: Work): DeviceLayout {
  const w = ensureAppStore(input);
  const layout: DeviceLayout = {
    version: 1,
    workId: w.id,
    previewLayoutRevision: w.id === "ui-test-phone-v2" ? 1 : 0,
    apps: structuredClone(w.apps).map((a) =>
      isShiyuStory(w.id) && ["xiaohongshu", "rednote", "red_note", "xhs"].includes(a.id)
        ? { ...a, installed: false, visible: false, folder: "", dock: false }
        : isShiyuStory(w.id) && ["twitter", "threads"].includes(a.id)
          ? { ...a, installed: true, visible: true, folder: "", dock: false }
          : a,
    ),
    widgets: [],
    order: [],
    cleared: [],
    positions: {},
  };
  if (isShiyuStory(w.id)) {alignSocialAppsWithInstagram(layout);resetStoryStore(layout);}
  return layout;
}
export function validateLayout(raw: unknown, input: Work) {
  const w = ensureAppStore(input);
  const layout = layoutSchema.parse(raw);
  if (layout.workId !== w.id) throw Error("布局属于其他作品");
  const known = new Set(w.apps.map((a) => a.id));
  if (layout.apps.some((a) => !known.has(a.id))) throw Error("布局含未注册App");
  if (new Set(layout.apps.map((a) => a.id)).size !== layout.apps.length)
    throw Error("App ID重复");
  if (new Set(layout.widgets.map((a) => a.id)).size !== layout.widgets.length)
    throw Error("小组件ID重复");
  if (layout.apps.filter((a) => a.installed && a.visible && a.dock).length > 4)
    throw Error("Dock最多4个App");
  if (layout.widgets.some((w) => known.has(w.id)))
    throw Error("小组件与App ID冲突");
  layout.apps.push(
    ...w.apps.filter((a) => !layout.apps.some((b) => b.id === a.id)),
  );
  if (isShiyuStory(w.id)) {
    for (const id of ["xiaohongshu", "rednote", "red_note", "xhs"]) {
      const unwanted = layout.apps.find((a) => a.id === id);
      if (unwanted) {
        unwanted.installed = false;
        unwanted.visible = false;
        unwanted.folder = "";
        unwanted.dock = false;
      }
    }
    alignSocialAppsWithInstagram(layout);
    resetStoryStore(layout);
  }
  if (w.id === "ui-test-phone-v2" && layout.previewLayoutRevision < 1) {
    const visibleApps = ["wechat", "douyin"];
    for (const app of layout.apps) {
      if (
        visibleApps.includes(app.id) ||
        ["中国", "国内", "国际", "海外", "国内App", "国际App"].includes(
          app.folder,
        )
      ) {
        app.folder = "";
        delete layout.positions[app.id];
        if (visibleApps.includes(app.id)) {
          app.installed = true;
          app.visible = true;
          app.dock = false;
        }
      }
    }
    layout.order = [
      ...visibleApps,
      ...layout.order.filter((id) => !visibleApps.includes(id)),
    ];
    layout.previewLayoutRevision = 1;
  }
  const entries = homeEntries(layout),
    packed = packHome(entries, layout.positions);
  for (const entry of entries) {
    const requested = layout.positions[entry.key];
    if (!requested) continue;
    const actual = packed[requested.page]?.find(
      (c) => c.entry.key === entry.key,
    );
    if (!actual || actual.x !== requested.x || actual.y !== requested.y)
      throw Error("桌面位置冲突或超出范围");
  }
  return layout;
}
export function useDeviceLayout(authored: Work, creator = false) {
  const base = useMemo(() => ensureAppStore(authored), [authored]);
  const key =
    "foundphone-layout-v1:" +
    base.id +
    (isShiyuStory(base.id) ? ":strict-home-v7" : "");
  const [stored, setStored] = useState(() => {
      try {
        const text = localStorage.getItem(key);
        return text
          ? validateLayout(JSON.parse(text), base)
          : defaultLayout(base);
      } catch {
        return defaultLayout(base);
      }
    }),
    [error, setError] = useState("");
  const layout = stored.workId === base.id ? stored : defaultLayout(base);
  useEffect(() => {
    if (creator) return;
    try {
      localStorage.setItem(key, JSON.stringify(layout));
    } catch {
      setError("桌面布局保存失败，请检查本地存储空间");
    }
  }, [layout, key, creator]);
  const change = (fn: (draft: DeviceLayout) => void) =>
    setStored((old) => {
      const next = structuredClone(
        old.workId === base.id ? old : defaultLayout(base),
      );
      fn(next);
      if(isShiyuStory(base.id))resetStoryStore(next);
      return next;
    });
  const work = useMemo(() => {
    if (creator) return base;
    const known = new Map(base.apps.map((a) => [a.id, a]));
    const apps = [
      ...layout.apps.filter((a) => known.has(a.id)),
      ...base.apps.filter((a) => !layout.apps.some((b) => b.id === a.id)),
    ];
    return {
      ...base,
      apps,
      data: Object.fromEntries(
        Object.entries(base.data).map(([id, items]) => [
          id,
          layout.cleared.includes(id) ? [] : items,
        ]),
      ),
    };
  }, [base, creator, layout]);
  return {
    work,
    layout,
    error,
    change,
    importLayout: (raw: unknown) => setStored(validateLayout(raw, base)),
  };
}
export type HomeEntry = {
  key: string;
  kind: "app" | "folder" | "widget";
  app?: AppConfig;
  folder?: string;
  widget?: Widget;
};
export function homeEntries(layout: DeviceLayout): HomeEntry[] {
  const apps = layout.apps.filter((a) => a.installed && a.visible && !a.dock);
  const folders = [
    ...new Set(apps.filter((a) => a.folder).map((a) => a.folder)),
  ];
  const entries: HomeEntry[] = [
    ...apps
      .filter((a) => !a.folder)
      .map((app) => ({ key: app.id, kind: "app" as const, app })),
    ...folders.map((folder) => ({
      key: "folder:" + folder,
      kind: "folder" as const,
      folder,
    })),
    ...layout.widgets.map((widget) => ({
      key: widget.id,
      kind: "widget" as const,
      widget,
    })),
  ];
  return entries.sort((a, b) => {
    const x = layout.order.indexOf(a.key),
      y = layout.order.indexOf(b.key);
    return (x < 0 ? 999 : x) - (y < 0 ? 999 : y);
  });
}
export function packHome(
  entries: HomeEntry[],
  positions: DeviceLayout["positions"] = {},
) {
  type Cell = { entry: HomeEntry; x: number; y: number; w: number; h: number };
  const pages: Cell[][] = [[]],
    busy: boolean[][] = [Array(24).fill(false)],
    fixed = new Set<string>();
  const ensure = (n: number) => {
    while (pages.length <= n) {
      pages.push([]);
      busy.push(Array(24).fill(false));
    }
  };
  const size = (e: HomeEntry) => ({
    w: e.widget ? (e.widget.size === "small" ? 2 : 4) : 1,
    h: e.widget ? (e.widget.size === "large" ? 4 : 2) : 1,
  });
  const free = (page: number, x: number, y: number, w: number, h: number) => {
    if (x + w > 4 || y + h > 6) return false;
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++)
        if (busy[page][(y + dy) * 4 + x + dx]) return false;
    return true;
  };
  const place = (
    e: HomeEntry,
    page: number,
    x: number,
    y: number,
    w: number,
    h: number,
  ) => {
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++) busy[page][(y + dy) * 4 + x + dx] = true;
    pages[page].push({ entry: e, x, y, w, h });
  };
  for (const e of entries) {
    const p = positions[e.key];
    if (!p) continue;
    ensure(p.page);
    const { w, h } = size(e);
    if (free(p.page, p.x, p.y, w, h)) {
      place(e, p.page, p.x, p.y, w, h);
      fixed.add(e.key);
    }
  }
  for (const e of entries) {
    if (fixed.has(e.key)) continue;
    const { w, h } = size(e);
    let done = false;
    for (let page = 0; page < pages.length && !done; page++)
      for (let y = 0; y <= 6 - h && !done; y++)
        for (let x = 0; x <= 4 - w && !done; x++)
          if (free(page, x, y, w, h)) {
            place(e, page, x, y, w, h);
            done = true;
          }
    if (!done) {
      ensure(pages.length);
      place(e, pages.length - 1, 0, 0, w, h);
    }
  }
  for (const page of pages)
    page.sort((a, b) => entries.indexOf(a.entry) - entries.indexOf(b.entry));
  return pages;
}
export function moveHome(layout: DeviceLayout, key: string, target: string) {
  const order = homeEntries(layout).map((e) => e.key);
  const from = order.indexOf(key),
    to = order.indexOf(target);
  if (from < 0 || to < 0 || from === to) return;
  order.splice(from, 1);
  order.splice(to, 0, key);
  layout.order = order;
}
