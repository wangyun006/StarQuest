const test = require("node:test"),
  assert = require("node:assert/strict");
const C = require("./core.cjs"),
  S = require("./sync.cjs");
const make = (v = {}) => ({
  id: C.uid(),
  group: "study",
  title: "高等数学，第一章",
  due: "2027-01-31T23:59",
  steps: [],
  d: 5,
  c: 5,
  ...v,
});
test("Beijing time, boundaries, pin, order", () => {
  let now = C.parse("2027-01-01T00:00");
  assert.equal(C.stamp(now - 1), "2026-12-31T23:59");
  let tasks = [-1, 6, 24, 72, 168, 169]
    .map((h) => make({ due: C.stamp(now + h * 3600000) }))
    .concat(make({ due: "" }));
  assert.deepEqual(
    tasks.map((t) => C.urgency(t, now)),
    [0, 1, 2, 3, 4, 5, 6],
  );
  assert.deepEqual([...tasks].reverse().sort(C.order), tasks);
  tasks[4].pin = true;
  assert.equal(tasks.sort(C.order)[0].pin, true);
});
test("experience, level up, undo, re-complete and breakthrough", () => {
  let s = C.initial(),
    t = make();
  s.tasks.push(t);
  C.toggle(s, t.id);
  assert.equal(C.progress(s).level, 2);
  assert.equal(s.offers.length, 3);
  assert.equal(s.rewards.length, 1);
  C.toggle(s, t.id);
  assert.equal(C.progress(s).total, 0);
  C.toggle(s, t.id);
  assert.equal(s.rewards.length, 1);
  for (let i = 0; i < 11; i++) {
    let a = make();
    s.tasks.push(a);
    C.toggle(s, a.id);
  }
  assert.equal(C.progress(s).level, 10);
  assert.equal(s.rewards.filter((r) => r.kind === "big").length, 1);
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((n) => C.xp({ d: n, c: n })),
    [25, 60, 105, 160, 225],
  );
});
test("recurrence anchors January 31 through February and March", () => {
  let s = C.initial(),
    t = make({ repeat: "month" });
  s.tasks.push(t);
  C.toggle(s, t.id);
  assert.equal(s.tasks[1].due, "2027-02-28T23:59");
  C.toggle(s, t.id);
  assert.equal(s.tasks.length, 1);
  C.toggle(s, t.id);
  C.toggle(s, s.tasks[1].id);
  assert.equal(s.tasks[2].due, "2027-03-31T23:59");
  assert.throws(() => C.toggle(s, t.id));
});
test("quiet hours, resume, catch-up and deduplication", () => {
  let s = C.initial(),
    t = make({ due: "2027-01-31T12:00" });
  s.tasks.push(t);
  let check = (at) => C.reminders(s, C.parse("2027-01-31T" + at)).length;
  assert.equal(check("03:00"), 0);
  assert.equal(check("09:30"), 1);
  assert.equal(check("10:00"), 0);
  assert.equal(check("11:10"), 1);
  assert.equal(check("13:00"), 1);
  assert.equal(check("13:05"), 0);
});
test("export and re-import Chinese ICS, UTF8 folding, UTC", () => {
  let t = make({ title: "测试,分号;星轨\n" + "委托".repeat(75) }),
    text = C.ics([t]);
  assert.ok(text.includes("20270131T155900Z"));
  assert.ok(text.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  let [a] = S.read(text, { kind: "ics" });
  assert.equal(a.title, t.title);
  assert.equal(a.due, t.due);
});
test("HTML and JSON mapping, preserve notes, completion, custom rating, source missing", () => {
  let s = C.initial(),
    c = { url: "https://example.org/tasks", id: "course1", kind: "html" };
  s.terms.push({ id: "term", courses: ["数学"] });
  s.active = "term";
  let text =
    '<article data-task data-id="a"><a class="title" href="/work">数学作业</a><time>2027年1月2日 12:00</time></article>';
  let items = S.read(text, c);
  assert.equal(items[0].link, "https://example.org/work");
  C.merge(s, c, items);
  C.merge(s, c, items);
  assert.equal(s.tasks.length, 1);
  let t = s.tasks[0];
  assert.equal(t.course, "数学");
  t.note = "保留";
  t.d = 4;
  C.toggle(s, t.id);
  let rows = S.read(
    '{"data":[{"num":"a","t":"新名称","ddl":"2027-01-03T04:00:00Z"}]}',
    { kind: "json", row: "data", idField: "num", title: "t", due: "ddl" },
  );
  C.merge(s, c, rows);
  assert.equal(t.due, "2027-01-03T12:00");
  assert.ok(t.done);
  assert.equal(t.d, 4);
  assert.equal(t.note, "保留");
  assert.equal(s.tasks.length, 1);
  C.toggle(s, t.id);
  C.merge(s, c, []);
  assert.ok(t.missing);
  assert.throws(() => S.read("<html>login</html>", c));
});
test("local mock site + CLI sync, second run updates dates", async () => {
  let ddl = "2027-03-14",
    server = require("node:http").createServer((_, r) =>
      r.end(JSON.stringify([{ id: 123, title: "课程作业", due: ddl }])),
    );
  await new Promise((res) => server.listen(0, "127.0.0.1", res));
  try {
    let c = {
        id: "local",
        kind: "json",
        url: "http://127.0.0.1:" + server.address().port,
      },
      s = C.initial();
    C.merge(s, c, await S.collect(c));
    ddl = "2027-04-02";
    C.merge(s, c, await S.collect(c));
    assert.equal(s.tasks.length, 1);
    assert.equal(s.tasks[0].due, ddl + "T23:59");
    const fs = require("fs"),
      os = require("os"),
      path = require("path"),
      dir = fs.mkdtempSync(path.join(os.tmpdir(), "sqsync-")),
      cfg = path.join(dir, "config.json");
    fs.writeFileSync(cfg, JSON.stringify(c));
    const { stdout } = await require("node:util").promisify(
      require("node:child_process").execFile,
    )(process.execPath, ["sync.cjs", cfg]);
    assert.equal(JSON.parse(stdout)[0].due, ddl + "T23:59");
    fs.unlinkSync(cfg);
    fs.rmdirSync(dir);
  } finally {
    server.close();
  }
});

const B = require("./bupt.cjs");
const sample = {
  activityId: "1234567890123456789",
  activityName: "大作业",
  endTime: "2026-12-24 20:10:00",
  type: 3,
  siteName: "图形学",
};
const cloud = (...rows) =>
  B.parseList(
    JSON.stringify({ data: { undoneNum: rows.length, undoneList: rows } }),
    S.due,
    C.stamp,
  );
test("BUPT visible tasks migrate to stable ids, no duplicate or lost progress", () => {
  const s = C.initial(),
    src = { id: "bupt-ucloud", kind: "bupt" };
  const text =
    "1\n待办\n本学期课程\n1/4\n待办\n大作业\n2026-12-24 20:10截止\n暂无更多数据";
  const rows = B.fromPage(text, S.due);
  assert.equal(rows.length, 1);
  assert.equal(B.fromPage(text.replace("1\n待办", "5\n待办"), S.due), null);
  C.merge(s, src, rows);
  let t = s.tasks[0];
  t.note = "留存";
  C.toggle(s, t.id);
  C.merge(s, src, cloud(sample));
  assert.equal(t.remote, sample.activityId);
  assert.equal(t.course, "图形学");
  C.merge(s, src, rows);
  assert.equal(t.missing, false);
  assert.equal(s.tasks.length, 1);
  C.merge(
    s,
    src,
    cloud({
      ...sample,
      activityName: "新标题",
      endTime: "2026-12-25T00:00:00Z",
    }),
  );
  assert.equal(s.tasks.length, 1);
  assert.equal(t.title, "新标题");
  assert.equal(t.due, "2026-12-25T08:00");
  assert.ok(t.done);
  assert.equal(t.note, "留存");
});
test("BUPT incomplete payloads, numbers and undated activities", () => {
  assert.equal(
    B.match(
      "https://apiucloud.bupt.edu.cn/ykt-site/site/student/undone?test=1",
    ),
    true,
  );
  assert.equal(B.match("https://another.example/site/student/undone"), false);
  assert.throws(() => B.parseList('{"code":401}', S.due, C.stamp));
  assert.throws(() =>
    B.parseList('{"data":{"undoneNum":5,"undoneList":[]}}', S.due, C.stamp),
  );
  assert.deepEqual(cloud(), []);
  const raw =
    '{"data":{"undoneList":[{"activityId":1234567890123456789,"activityName":"test","type":4,"endTime":null}]}}';
  const s = C.initial();
  C.merge(s, { id: "b", kind: "bupt" }, B.parseList(raw, S.due, C.stamp));
  assert.equal(s.tasks[0].remote, "1234567890123456789");
  assert.equal(s.tasks[0].due, "");
  assert.equal(s.tasks[0].type, "考试");
});
test("BUPT homepage loads pending activities, exits login and cleans listeners", async () => {
  const page = new (require("node:events").EventEmitter)();
  page.goto = async (url) => {
    assert.equal(url, B.home);
    page.emit("response", {
      url: () => "https://apiucloud.bupt.edu.cn/ykt-site/site/student/undone",
      request: () => ({ method: () => "GET" }),
      ok: () => true,
      text: async () => JSON.stringify({ data: { undoneList: [sample] } }),
    });
  };
  assert.deepEqual(await B.readHome(page, true, S.due, C.stamp), cloud(sample));
  assert.deepEqual(page.eventNames(), []);
});
