const { _electron } = require("playwright-core");
const { strict: assert } = require("node:assert");
const http = require("node:http"),
  path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
(async () => {
  let server = http.createServer((req, res) => {
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(
      '<div data-task data-id="10"><a class="title" href="/view">数学作业</a><time>2027-12-12T17:30</time></div>',
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  let app;
  try {
    app = await _electron.launch({
      executablePath: path.resolve(
        process.argv[2] || "release/win-unpacked/StarQuest.exe",
      ),
      args: [],
      env: { ...process.env, STARQUEST_TEST: "1" },
      timeout: 30000,
    });
    let w = await app.firstWindow();
    await w.locator(".hero").waitFor({ timeout: 10000 });
    let cfg = await w.evaluate(() => window.desk.load().state);
    let src = {
      id: "alpha",
      name: "mock",
      kind: "html",
      url: "http://127.0.0.1:" + server.address().port,
    };
    cfg.sources.push(src);
    const save = async () =>
      assert.equal(await w.evaluate((s) => window.desk.save(s), cfg), true);
    await save();
    let run = async (a, d) =>
      w.evaluate(([a, d]) => window.desk.action(a, d), [a, d]);
    assert.equal((await run("collect", "alpha"))[0].title, "数学作业");
    console.log("HTML passed");
    cfg.tasks = [
      {
        id: "abc",
        title: "数学",
        steps: [],
        d: 2,
        c: 1,
        due: "2027-01-01T12:00",
      },
    ];
    await save();
    let dir = fs.mkdtempSync(path.join(os.tmpdir(), "sq-export-"));
    let file = path.join(dir, "copy.json");
    await app.evaluate(({ dialog }, file) => {
      dialog.showSaveDialog = async () => ({ filePath: file });
      dialog.showOpenDialog = async () => ({ filePaths: [file] });
    }, file);
    assert.ok(await run("backup"));
    assert.equal((await run("restore")).tasks[0].title, "数学");
    let dates = await run("snapshots");
    assert.equal((await run("snapshot", dates[0])).tasks[0].title, "数学");
    assert.ok(await run("ics", cfg.tasks));
    let ics = fs.readFileSync(file, "utf8");
    assert.equal(
      require("./sync.cjs").read(ics, { kind: "ics" })[0].due,
      "2027-01-01T12:00",
    );
    console.log("Backup, snapshot and ICS passed");
    src.kind = "browser";
    await save();
    assert.equal((await run("collect", "alpha"))[0].title, "数学作业");
    console.log("Edge passed");
  } finally {
    if (app) await app.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
