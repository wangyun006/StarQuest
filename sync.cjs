// node sync.cjs source.json result.json
const fs = require("node:fs"),
  path = require("node:path");
const { stamp } = require("./core.cjs");
function url(v, base) {
  if (!v) return "";
  const u = new URL(v, base);
  if (!/^https?:$/.test(u.protocol) || u.username || u.password)
    throw Error("请使用 HTTP 或 HTTPS 网址");
  return u.href;
}
function due(v) {
  const s = String(v || "")
    .trim()
    .replace(/[年\/]/g, "-")
    .replace(/月/g, "-")
    .replace(/日/g, "");
  let m = s.match(
    /^(\d{4})-(\d\d?)-(\d\d?)(?:[T\s]+(\d\d?):(\d\d)(?::\d\d(?:\.\d+)?)?)?$/,
  );
  if (m) {
    let a = m
      .slice(1)
      .map((x, i) => String(x ?? (i === 3 ? 23 : 59)).padStart(2, "0"));
    let r = a.slice(0, 3).join("-") + "T" + a.slice(3).join(":");
    if (stamp(new Date(r + ":00+08:00")) === r) return r;
  }
  if (/(Z|[+-]\d\d:?\d\d)$/i.test(s) && Number.isFinite(Date.parse(s)))
    return stamp(new Date(s));
  throw Error("无法识别截止时间，请检查日期格式和选择器");
}
function normalize(rows, c) {
  if (!Array.isArray(rows) || rows.length > 5000)
    throw Error("需要 5000 条以内的任务列表");
  return rows.map((a) => {
    let title = String(a.title || "").trim(),
      link = url(a.link, c.url);
    if (!title) throw Error("找不到任务标题");
    return {
      remote: String(a.id || link || [a.course || "", title].join("/")),
      title,
      due: due(a.due),
      link,
      course: String(a.course || ""),
    };
  });
}
function read(text, c) {
  if (c.kind === "ics") {
    let I = require("ical.js"),
      root = new I.Component(I.parse(text));
    for (let tz of root.getAllSubcomponents("vtimezone"))
      I.TimezoneService.register(tz);
    let events = [
      ...root.getAllSubcomponents("vevent"),
      ...root.getAllSubcomponents("vtodo"),
    ].filter((e) => e.getFirstPropertyValue("status") !== "CANCELLED");
    return normalize(
      events.map((e) => {
        let val = (k) => e.getFirstPropertyValue(k),
          dt = val("due") || val("dtstart") || val("dtend");
        if (!dt) throw Error("存在缺少日期的日程");
        let time = dt.isDate
          ? dt.toString()
          : dt.zone.tzid === "floating"
            ? dt.toString()
            : stamp(dt.toJSDate());
        return {
          title: val("summary"),
          id: val("uid") ? val("uid") + String(val("recurrence-id") || "") : "",
          due: time,
          link: val("url"),
        };
      }),
      c,
    );
  }
  if (c.kind === "json") {
    let r = JSON.parse(text);
    let a = c.row ? c.row.split(".").reduce((v, k) => v?.[k], r) : r;
    if (!Array.isArray(a)) throw Error("未找到 JSON 数组，请检查列表路径");
    return normalize(
      a.map((x) =>
        Object.fromEntries(
          ["id", "title", "due", "link", "course"].map((k) => [
            k,
            x[
              (k === "id"
                ? c.idField
                : k === "course"
                  ? c.courseField
                  : c[k]) || k
            ],
          ]),
        ),
      ),
      c,
    );
  }
  const $ = require("cheerio").load(text),
    rows = $(c.row || "[data-task]");
  if (!rows.length) throw Error("未找到任务，请确认登录状态或检查列表选择器");
  return normalize(
    rows.toArray().map((el) => {
      let row = $(el),
        pick = (k, f) =>
          row.find((k === "course" ? c.courseField : c[k]) || f).first(),
        t = pick("due", "time");
      return {
        id:
          (c.idField ? row.find(c.idField).first().text() : "") ||
          row.attr("data-id") ||
          row.attr("id"),
        title: pick("title", ".title").text(),
        due: t.attr("datetime") || t.text(),
        link: pick("link", "a").attr("href"),
        course: pick("course", ".course").text().trim(),
      };
    }),
    c,
  );
}
const busy = new Set();
async function collect(c, root, login = false) {
  const bupt = c.kind === "bupt";
  const address = bupt ? require("./bupt.cjs").home : url(c.url);
  if (!address) throw Error("请先填写来源网址");
  if (bupt || c.kind === "browser") {
    if (busy.has(c.id)) throw Error("请先关闭登录窗口或等待当前同步结束");
    busy.add(c.id);
    let ctx;
    try {
      let folder = path.join(
        root,
        "profiles",
        require("node:crypto")
          .createHash("sha256")
          .update(new URL(address).origin)
          .digest("hex"),
      );
      ctx = await require("playwright-core").chromium.launchPersistentContext(
        folder,
        { channel: "msedge", headless: !login },
      );
      let page = ctx.pages()[0] || (await ctx.newPage());
      if (bupt)
        return await require("./bupt.cjs").readHome(page, login, due, stamp);
      let closed = new Promise((res) => ctx.once("close", res));
      await page.goto(address, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      if (login) {
        await closed;
        return [];
      }
      await page.waitForSelector(c.row || "[data-task]", {
        timeout: 18000,
        state: "attached",
      });
      return read(await page.content(), c);
    } finally {
      if (ctx) await ctx.close().catch(() => {});
      busy.delete(c.id);
    }
  }
  let res = await fetch(address, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw Error("来源返回 HTTP " + res.status);
  let n = 0,
    a = [];
  for await (let chunk of res.body) {
    n += chunk.length;
    if (n > 10000000) throw Error("数据超出 10 MB");
    a.push(chunk);
  }
  return read(Buffer.concat(a).toString("utf8"), c);
}
module.exports = { collect, read, normalize, due };
if (require.main === module) {
  (async () => {
    if (!process.argv[2])
      throw Error("用法：node sync.cjs source.json result.json 或 --login");
    let c = JSON.parse(
        fs.readFileSync(process.argv[2], "utf8").replace(/^\uFEFF/, ""),
      ),
      login = process.argv[3] === "--login";
    let rows = await collect(
      c,
      path.dirname(path.resolve(process.argv[2])),
      login,
    );
    if (!login) {
      const result = JSON.stringify(
        rows.map(({ remote, ...a }) => ({ ...a, id: remote })),
        null,
        2,
      );
      if (process.argv[3]) fs.writeFileSync(process.argv[3], result);
      else console.log(result);
    }
  })().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
