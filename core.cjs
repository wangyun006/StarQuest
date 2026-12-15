const uid = () => crypto.randomUUID();
const zone = "Asia/Shanghai",
  pad = (x) => String(x).padStart(2, "0");
function stamp(t = Date.now()) {
  return new Date(+new Date(t) + 28800000).toISOString().slice(0, 16);
}
const parse = (s) => (s ? Date.parse(s + ":00+08:00") : Infinity);
function shift(s, n) {
  return stamp(parse(s) + n * 86400000);
}
const date = (t) => stamp(t).slice(0, 10);
const defaultPools = {
  small: [
    "听一张喜欢的专辑",
    "给自己放半小时假",
    "喝一杯喜欢的饮料",
    "看一集收藏的动画",
    "收藏一张城市明信片",
  ],
  big: [
    "尝试一家新餐厅",
    "购买喜欢的游戏皮肤",
    "体验一项新运动",
    "安排一次周边旅行",
    "购买心愿清单里的物品",
    "去一场展览",
    "学习一门新手艺",
    "来一场日出摄影",
    "和朋友一起看演出",
    "实现一个长期愿望",
  ],
  life: [
    "去一条没走过的街道散步",
    "试做一道新菜",
    "拍一张令自己满意的照片",
    "学习一项专业以外的小技能",
    "安排一个属于自己的下午",
    "在室外读十页书",
    "给未来的自己写封信",
    "在傍晚追一次日落",
    "整理书桌上的一个角落",
    "邀请朋友一起散步",
    "做十分钟拉伸",
    "给一位老朋友打电话",
  ],
};
function initial() {
  return {
    version: 1,
    groups: [
      { id: "study", name: "学业", color: "#73c5ff" },
      { id: "job", name: "事业", color: "#bda3ff" },
      { id: "life", name: "生活", color: "#72ddc2" },
    ],
    terms: [],
    active: "",
    tasks: [],
    ledger: [],
    rewards: [],
    offers: [],
    peak: 1,
    pools: structuredClone(defaultPools),
    sent: {},
    sources: [],
    logs: [],
    settings: {
      login: false,
      top: true,
      fold: true,
      quiet: true,
      start: "23:00",
      end: "07:30",
      sound: true,
      motion: true,
      scale: 1,
      budget: 100,
      notify: true,
      minutes: "1440,60",
      eco: false,
    },
    welcome: true,
  };
}
const types = ["日常", "作业", "考试", "项目", "论文", "挑战"];
function suggest(type, hours, count) {
  let b = [1, 2, 3, 3, 3, 1][Math.max(0, types.indexOf(type))];
  return {
    d: Math.min(5, b + (hours >= 2 ? 1 : 0) + (hours >= 6 ? 1 : 0)),
    c: Math.min(
      5,
      1 + (b >= 2 ? 1 : 0) + (hours >= 3 ? 1 : 0) + Math.ceil(count / 3),
    ),
  };
}
const xp = (t) => 10 * t.d + 10 * t.c + 5 * t.d * t.c;
function progress(s) {
  let total = s.ledger.reduce((sum, x) => sum + x.amount, 0),
    level = 1,
    left = total;
  while (left >= 200 + 25 * (level - 1)) {
    left -= 200 + 25 * (level - 1);
    level++;
  }
  const title = [
    [100, "群星见证者"],
    [50, "星域开拓者"],
    [40, "星辉骑士"],
    [30, "星海巡游者"],
    [20, "苍穹行者"],
    [10, "星轨探索者"],
    [1, "初星旅人"],
  ].find(([n]) => level >= n)[1];
  return { total, level, left, need: 200 + 25 * (level - 1), title };
}
function refresh(s) {
  let a = s.pools.life.filter(
    (x) =>
      !s.offers.includes(x) &&
      !s.tasks.some((t) => t.title === x && !t.done && !t.hidden),
  );
  for (const x of s.pools.life) if (a.length < 3 && !a.includes(x)) a.push(x);
  s.offers = a.slice(0, 3);
}
function advance(t) {
  if (t.repeat !== "month") return shift(t.due, t.repeat === "day" ? 1 : 7);
  let [y, m, d] = t.due.split("T")[0].split("-").map(Number);
  return (
    new Date(
      Date.UTC(
        y,
        m,
        Math.min(t.anchor || d, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()),
      ),
    )
      .toISOString()
      .slice(0, 10) + t.due.slice(10)
  );
}
function toggle(s, id, now = Date.now()) {
  let t = s.tasks.find((x) => x.id === id);
  if (!t) throw Error("未找到任务");
  if (t.done) {
    let child = s.tasks.find((x) => x.parent === id);
    if (child?.done) throw Error("请先撤销后续周期的完成记录");
    if (child && !child.touched) s.tasks = s.tasks.filter((x) => x !== child);
    s.ledger.push({ id, amount: -t.earned, at: now });
    t.done = 0;
    t.earned = 0;
    return;
  }
  t.done = now;
  t.earned = xp(t);
  s.ledger.push({ id, amount: t.earned, at: now });
  if (t.repeat && t.due && !s.tasks.some((x) => x.parent === id))
    s.tasks.push({
      ...t,
      id: uid(),
      parent: id,
      done: 0,
      earned: 0,
      touched: false,
      anchor: t.anchor || +t.due.slice(8, 10),
      due: advance(t),
      steps: t.steps.map((x) => ({ ...x, ok: false })),
    });
  let { level } = progress(s);
  for (let n = s.peak + 1; n <= level; n++) {
    for (let kind of n % 10 === 0 ? ["small", "big"] : ["small"]) {
      const pool = s.pools[kind];
      s.rewards.push({
        level: n,
        kind,
        name: pool[(kind === "small" ? n - 2 : n / 10 - 1) % pool.length],
        claimed: 0,
      });
    }
    refresh(s);
    s.peak = n;
  }
}
const order = (a, b) =>
  Number(!!b.pin) - Number(!!a.pin) || parse(a.due) - parse(b.due) || 0;
function urgency(t, now = Date.now()) {
  let h = (parse(t.due) - now) / 3600000;
  return !t.due
    ? 6
    : h <= 0
      ? 0
      : h <= 6
        ? 1
        : h <= 24
          ? 2
          : h <= 72
            ? 3
            : h <= 168
              ? 4
              : 5;
}
function reminders(s, now = Date.now()) {
  let p = s.settings,
    clock = stamp(now).slice(11),
    out = [];
  if (
    !p.notify ||
    (p.quiet &&
      (p.start < p.end
        ? clock >= p.start && clock < p.end
        : clock >= p.start || clock < p.end))
  )
    return out;
  for (let t of s.tasks) {
    if (
      t.done ||
      t.hidden ||
      !t.due ||
      s.groups.find((g) => g.id === t.group)?.archived ||
      s.terms.find((x) => x.id === t.term)?.archived
    )
      continue;
    let ms = parse(t.due) - now;
    if (ms <= -86400000) continue;
    let hit = false;
    for (let m of [
      ...p.minutes
        .split(/[,，]/)
        .map(Number)
        .filter((x) => x > 0),
      0,
    ]) {
      let k = [t.id, t.due, m].join("|");
      if (ms <= m * 60000 && !s.sent[k]) {
        s.sent[k] = now;
        hit = true;
      }
    }
    if (hit) out.push(t);
  }
  return out;
}
function merge(s, source, items) {
  const bupt = source.kind === "bupt";
  let added = 0,
    updated = 0,
    missing = 0,
    seen = new Set();
  for (const a of items) {
    if (
      !a.remote ||
      !a.title ||
      (!(bupt && a.due === "") && (!a.due || !Number.isFinite(parse(a.due))))
    )
      throw Error("任务缺少编号、名称或有效截止时间");
    if (seen.has(a.remote)) continue;
    seen.add(a.remote);
    let t = s.tasks.find(
      (x) => x.source === source.id && x.remote === a.remote,
    );

    if (!t && bupt) {
      const potential = s.tasks.filter(
        (x) =>
          x.source === source.id &&
          x.remoteTitle === a.title &&
          (a.remote.startsWith("visible:") || x.remote.startsWith("visible:")),
      );
      if (
        potential.length === 1 &&
        items.filter((x) => x.title === a.title).length === 1
      ) {
        t = potential[0];
        if (!a.remote.startsWith("visible:")) t.remote = a.remote;
        seen.add(t.remote);
      }
    }
    if (t) {
      t.missing = false;
      if (t.remoteDue !== a.due || t.remoteTitle !== a.title) {
        if (t.remoteDue !== a.due) t.due = a.due;
        if (t.remoteTitle !== a.title) t.title = a.title;
        t.remoteTitle = a.title;
        t.remoteDue = a.due;
        updated++;
      }
      if (a.link) t.link = a.link;
      if (bupt && !t.course && a.course) {
        t.course = a.course;
        const term = s.terms.find((v) => v.id === t.term);
        if (term && !term.courses.includes(t.course))
          term.courses.push(t.course);
      }
      continue;
    }
    let term = s.terms.find(
      (x) => x.id === (source.term || s.active) && !x.archived,
    );
    let group = source.group || "study";
    let course =
      (bupt ? a.course : "") ||
      term?.courses.find((x) => x === a.course || a.title.includes(x)) ||
      source.course ||
      "";
    const type = bupt ? a.type || "作业" : "作业";
    if (bupt && term && course && !term.courses.includes(course))
      term.courses.push(course);
    s.tasks.push({
      id: uid(),
      title: a.title,
      due: a.due,
      remoteTitle: a.title,
      remoteDue: a.due,
      remote: a.remote,
      source: source.id,
      link: a.link || "",
      group,
      term: group === "study" ? term?.id || "" : "",
      course: group === "study" ? course : "",
      type,
      steps: [],
      ...suggest(type, 0, 0),
    });
    added++;
  }
  for (let t of s.tasks)
    if (t.source === source.id && !t.done && !t.hidden && !seen.has(t.remote)) {
      t.missing = true;
      missing++;
    }
  return (
    (bupt ? "云邮待办 " + items.length + " · " : "") +
    "新增 " +
    added +
    " · 更新 " +
    updated +
    " · 来源缺失 " +
    missing
  );
}
function ics(tasks, now = Date.now()) {
  const esc = (v) =>
    String(v || "")
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/([,;])/g, "\\$1");
  const utc = (t) =>
    new Date(t).toISOString().slice(0, 19).replace(/[-:]/g, "") + "Z";
  function fold(line) {
    let s = "",
      len = 0;
    for (let char of line) {
      const size = new TextEncoder().encode(char).length;
      if (len + size > 75) {
        s += "\r\n ";
        len = 1;
      }
      s += char;
      len += size;
    }
    return s;
  }
  let lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StarQuest//DDL//ZH",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:星轨委托局",
  ];
  for (let t of tasks)
    if (t.due && !t.hidden)
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + esc(t.id) + "@starquest.local",
        "DTSTAMP:" + utc(now),
        "DTSTART:" + utc(parse(t.due)),
        "SUMMARY:" + esc((t.done ? "✓ " : "") + t.title),
        "DESCRIPTION:" +
          esc([t.course, t.note, t.link].filter(Boolean).join("\n")),
        "END:VEVENT",
      );
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
module.exports = {
  initial,
  uid,
  pad,
  parse,
  stamp,
  date,
  shift,
  types,
  suggest,
  xp,
  progress,
  toggle,
  order,
  urgency,
  reminders,
  merge,
  ics,
  refresh,
  defaultPools,
};
