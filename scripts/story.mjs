import { readFile, writeFile, mkdir, copyFile, access } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { createServer } from "vite";
import { publishStoryVideo } from "./prepare-story-videos.mjs";
const [
  mode = "validate",
  file = process.env.STORY_FILE || "stories/template/story.json",
] = process.argv.slice(2);
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, entries: [] },
  server: { middlewareMode: true },
  appType: "custom",
});
let source = "",
  json = "",
  lineOffset = 0;
// Map JSON paths to source positions without executing any author code.
function positions(text) {
  let i = 0;
  const out = new Map();
  const ws = () => {
    while (/\s/.test(text[i] || "") && i < text.length) i++;
  };
  const str = () => {
    const a = i++;
    while (i < text.length) {
      if (text[i++] === '"') break;
      if (text[i - 1] === "\\") i++;
    }
    return JSON.parse(text.slice(a, i));
  };
  function value(p) {
    ws();
    out.set(p, i);
    if (text[i] === "{") {
      i++;
      ws();
      while (text[i] !== "}") {
        const key = str();
        ws();
        i++;
        value(p ? p + "." + key : key);
        ws();
        if (text[i] !== ",") break;
        i++;
        ws();
      }
      i++;
    } else if (text[i] === "[") {
      i++;
      ws();
      let n = 0;
      while (text[i] !== "]") {
        value(p + "." + n++);
        ws();
        if (text[i] !== ",") break;
        i++;
        ws();
      }
      i++;
    } else if (text[i] === '"') str();
    else {
      while (i < text.length && !/[\s,}\]]/.test(text[i])) i++;
    }
  }
  value("");
  return out;
}
try {
  source = await readFile(file, "utf8");
  if (Buffer.byteLength(source) > 100 * 1024 * 1024)
    throw Error("脚本不能超过100MB");
  json = source;
  if (/\.md$/i.test(file)) {
    const match = /```json\s*\n([\s\S]*?)```/.exec(source);
    if (!match)
      throw Error(
        "Markdown 需要一个 ```json 剧情数据块；自然语言由创作 AI 转换，不在运行时调用 AI",
      );
    json = match[1];
    lineOffset =
      source.slice(0, match.index + match[0].indexOf(match[1])).split("\n")
        .length - 1;
  }
  const raw = JSON.parse(json);
  const { compileStory, storySchema } = await server.ssrLoadModule(
    "/src/story-engine/compiler.ts",
  );
  const { story, work } = compileStory(raw);
  if (mode === "test" || mode === "build") {
    const { testStory } = await server.ssrLoadModule(
      "/src/story-engine/testStory.ts",
    );
    const errors = testStory(story, work);
    if (errors.length) throw Error(errors.join("\n"));
  }
  if (mode === "schema") {
    const { z } = await import("zod");
    await mkdir("schemas", { recursive: true });
    await writeFile(
      "schemas/story.schema.json",
      JSON.stringify(z.toJSONSchema(storySchema), null, 2) + "\n",
    );
  } else if (mode === "build") {
    await mkdir("public", { recursive: true });
    await mkdir("public/photos", { recursive: true });
    for (const name of [
      "ig-avatar-tws.jpg",
      "ig-avatar-player.jpg",
      "ig-avatar-shinyu.jpg",
      "ig-avatar-yuna.webp",
      "d11-dinner.webp",
      "ig-extra-01.png",
      "ig-extra-02.png",
      "ig-extra-03.png",
      "ig-extra-04.png",
      "ig-extra-05.png",
      "ig-extra-06.png",
      "ig-extra-07.png",
      "ig-extra-08.png",
      "ig-extra-09.png",
      "ig-extra-10.png",
      "ig-extra-11.png",
      "ig-extra-12.png",
      "ig-extra-13.png",
      "ig-extra-14.jpeg",
      "ig-extra-15.jpeg",
      "day7-fruit-yogurt.jpg",
      "IMG_2115.jpeg",
      "IMG_2116.jpeg",
      "IMG_2117.jpeg",
      "IMG_2118.jpeg",
      "IMG_2119.jpeg",
      "IMG_2120(1).jpeg",
      "IMG_2121(1).jpeg",
      "IMG_2124(1).jpeg",
      "IMG_2128(1).jpeg",
      "IMG_2129(1).jpeg",
      "sy1.jpg",
      "sy2.HEIC",
      "tws1.HEIC",
      "km1.HEIC",
      "js1.HEIC",
      "js2.HEIC",
      "hc1.jpg",
      "hc2.jpg",
      "sy3.JPG",
      "zs.jpg",
      "life1.HEIC",
      "life2.HEIC",
      "life3.HEIC",
      "life4.HEIC",
      "jm.jpg",
      "dh.jpg",
      "yj.jpg",
      "hz.jpg",
      "jh1.HEIC",
      "jh2.HEIC",
      "hzx.JPG",
      "sy4.HEIC",
      "1jh.HEIC",
      "2jh.HEIC",
      "1yj.HEIC",
      "2jy.HEIC",
    ]) {
      await copyFile(name, "public/photos/" + name);
    }
    await publishStoryVideo("芒果视频.mov", "mango-day3.mov", work.data.photos || []);
    for (const name of [
  "v1e00fgi0000d1lrukfog65l7g1s9a6g.mov",
  "v1e00fgi0000d2cnnfnog65st7iof2ug.mov",
  "v1e00fgi0000d7mt6i7og65vbt15q1b0.mov",
  "v2700fgi0000d61bl1fog65lv5s8m4p0.mov",
  "v2700fgi0000d792n6vog65gfv1abgp0.mov",
  "v2700fgi0000d7i9ipfog65m77msj1h0.mov",
  "v2700fgi0000db9oa37og65heuu2nhs0.mov",
  "v2700fgi0000dbso6pnog65pa26tn1d0.mov"
]) {
      await publishStoryVideo(name, name, work.data.instagram || []);
    }
    const dinnerPost = work.data.instagram?.find(item => item.id === "d11-dinner-post");
    if (dinnerPost) {
      // Preserve full resolution: decode the HEIC to lossless PNG for all browsers.
      let hasHeic = true;
      try {
        await access("IMG_2265.HEIC");
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        hasHeic = false;
      }
      if (hasHeic) {
        try {
          // Use a separately bundled decoder because the runner's system libheif
          // fails on this particular HEIC. Preserve decoded pixels without resizing.
          execFileSync("python3", ["-c", "from pillow_heif import register_heif_opener; from PIL import Image; register_heif_opener(); im=Image.open('IMG_2265.HEIC'); im.save('public/photos/d11-dinner-original.png'); print('Dinner original resolution:',im.size)"], {stdio:"inherit"});
          await access("public/photos/d11-dinner-original.png");
          dinnerPost.media = "./photos/d11-dinner-original.png";
        } catch (error) {
          console.warn("HEIC conversion failed, keeping original HEIC for compatible browsers:",error.message);
          await copyFile("IMG_2265.HEIC","public/photos/d11-dinner-original.HEIC");
          dinnerPost.media = "./photos/d11-dinner-original.HEIC";
        }
      } else {
        try {
          await copyFile("IMG_2265.jpeg", "public/photos/d11-dinner-original.jpeg");
          dinnerPost.media = "./photos/d11-dinner-original.jpeg";
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      }
    }
    if (raw.id === "template" || raw.events.some(e => e.id === "d14-finish-delay")) {
      const account = JSON.parse(await readFile("stories/unreleased/egegia5/account.json","utf8"));
      const { makeItem } = await server.ssrLoadModule("/src/schema.ts");
      let archive;
      try { archive = await JSZip.loadAsync(await readFile("egegia5_assets.zip")); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
      await mkdir("public/photos/egegia5", {recursive:true});
      let originalCount = 0;
      for (const post of account.posts) {
        let bytes;
        let numberedOriginal = false;
        // Explicitly uploaded 01–16 images take priority over the older archive.
        try {
          bytes = await readFile("stories/unreleased/egegia5/" + post.image);
          numberedOriginal = true;
        } catch (error) { if (error.code !== "ENOENT") throw error; }
        if (!bytes && archive?.file(post.image)) bytes = await archive.file(post.image).async("nodebuffer");
        if (!bytes) {
          try { bytes = await readFile(post.sourceFile); } catch (error) { if (error.code !== "ENOENT") throw error; }
        }
        let media = "";
        if (bytes) {
          const sha = createHash("sha256").update(bytes).digest("hex");
          if (!numberedOriginal && sha !== post.sha256) throw Error("小号原图校验失败："+post.sourceFile);
          if (numberedOriginal && (bytes[0] !== 0xff || bytes[1] !== 0xd8)) throw Error("编号原图不是有效JPEG："+post.image);
          const fileName = post.id + "-" + sha.slice(0,12) + ".jpeg";
          await writeFile("public/photos/egegia5/"+fileName,bytes);
          media = "./photos/egegia5/"+fileName;
          originalCount++;
        }
        work.data.instagram.push(makeItem({ id:post.id,title:post.date,body:post.body,time:post.date+" 12:00",sender:account.username,kind:"image",media,folder:"动态",unlock:"d14MainFinished",meta:{handle:account.username,profileKey:account.username,endingAccount:"true"} }));
      }
      console.log("egegia5 original images: "+originalCount+"/"+account.posts.length);
      if (originalCount !== account.posts.length) console.warn("尚未上传全部小号原图；缺失图片仅显示日期，不使用替代图片。");
      (work.data.reminders ||= []).push(makeItem({id:"ending-memory-clue",title:"寻找丢失的记忆",body:"请打开自己的 IG 个人主页，查看粉丝列表中名为 egegia5 的账号。",sender:"",time:"2026-02-13",folder:"关键线索",kind:"note",unlock:"d14MainFinished"}));
    }
    const instagramImages = [];
    for (const item of work.data.instagram || []) {
      if (item.kind === "image" && item.media) instagramImages.push([item, "media"]);
      if (item.avatar) instagramImages.push([item, "avatar"]);
      if (item.meta.media2) instagramImages.push([item.meta, "media2"]);
    }
    const localImages = instagramImages.filter(([record, field]) =>
      /^\.\/photos\/[A-Za-z0-9_()./-]+\.(heic|jpe?g|png|webp)$/i.test(record[field]),
    );
    if (localImages.length) {
      const sources = [...new Set(localImages.map(([record, field]) => record[field]))];
      const published = JSON.parse(execFileSync("python3", ["scripts/prepare-instagram-images.py"], {
        input: JSON.stringify(sources),
        encoding: "utf8",
      }));
      for (const [record, field] of localImages) {
        record[field] = published[record[field]];
      }
    }
    for (const [key,stem] of [["departureCallVoice","departure-call"],...[1,2,3,4].map(i=>["departureTrack"+i,"departure-track-"+i])]) {
      for (const ext of ["mp3","wav","ogg"]) {
        const name=stem+"."+ext;
        try { await copyFile(name,"public/photos/"+name); work.variables[key]="./photos/"+name; break; }
        catch(error) { if(error.code!=="ENOENT")throw error; }
      }
    }
    await writeFile("public/work.json", JSON.stringify(work, null, 2) + "\n");
    const blank = compileStory(
      JSON.parse(await readFile("stories/blank/story.json", "utf8")),
    ).work;
    await writeFile(
      "public/blank-work.json",
      JSON.stringify(blank, null, 2) + "\n",
    );
    {
      const preview = compileStory(
        JSON.parse(await readFile("stories/test-preview/story.json", "utf8")),
      ).work;
      await writeFile(
        "public/test-work.json",
        JSON.stringify(preview, null, 2) + "\n",
      );
    }
  } else if (!["validate", "test"].includes(mode))
    throw Error("未知命令 " + mode);
  console.log(
    `${file}: ${mode} 通过 (${work.apps.filter((a) => a.installed).length} Apps, ${Object.values(work.data).flat().length} records, ${work.nodes.length} events, ${story.tests.length} paths)`,
  );
} catch (e) {
  let map = new Map();
  try {
    map = positions(json);
  } catch {}
  const issues = e.issues?.map((i) => ({
    field: i.path.join("."),
    message: i.message,
  })) || [{ field: e.field || "", message: e.message }];
  for (const issue of issues) {
    let field = issue.field;
    while (!map.has(field) && field.includes("."))
      field = field.slice(0, field.lastIndexOf("."));
    const syntaxPosition = /position (\d+)/.exec(issue.message);
    const pos = syntaxPosition
      ? Number(syntaxPosition[1])
      : map.get(field) || 0;
    const line = json.slice(0, pos).split("\n").length + lineOffset;
    console.error(`${file}:${line} [${issue.field || "$"}] ${issue.message}`);
  }
  process.exitCode = 1;
} finally {
  await server.close();
}
