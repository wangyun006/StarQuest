const { _electron } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const C = require("./core.cjs");
(async () => {
  const app = await _electron.launch({
    args: process.argv[2] ? [] : ["."],
    executablePath: process.argv[2]
      ? path.resolve(process.argv[2])
      : require("electron"),
    env: { ...process.env, STARQUEST_TEST: "1" },
    timeout: 25000,
  });
  let errors = [];
  try {
    let w = await app.firstWindow({ timeout: 14000 });
    w.on("pageerror", (e) => {
      console.log(e);
      errors.push(e);
    });
    w.on("console", (m) => {
      if (m.type() === "error") console.log("console", m.text().slice(0, 250));
    });
    w.setDefaultTimeout(6000);
    async function snap(name) {
      await w.waitForTimeout(500);
      await app.evaluate(async ({ BrowserWindow }) => {
        await BrowserWindow.getAllWindows()[0].webContents.capturePage(
          undefined,
          { stayHidden: true },
        );
      });
      await w.waitForTimeout(800);
      let data = await app.evaluate(async ({ BrowserWindow }) =>
        (
          await BrowserWindow.getAllWindows()[0].webContents.capturePage(
            undefined,
            { stayHidden: true },
          )
        )
          .resize({ width: BrowserWindow.getAllWindows()[0].getBounds().width })
          .toPNG()
          .toString("base64"),
      );
      fs.mkdirSync(".local/screenshots",{recursive:true});fs.writeFileSync(".local/screenshots/" + name + ".png", Buffer.from(data, "base64"));
    }
    await w.locator(".hero").waitFor();
    console.log("Loaded", await w.title());
    await snap("empty");
    await w.locator(".add").click();
    await w.locator(".titleInput").fill("测试升级任务");
    await w.locator('[title="难度 5"]').click();
    await w.locator('[title="复杂度 5"]').click();
    await snap("edit");
    await w.locator("button[type=submit]").click();
    await w.locator(".tick").first().click();
    await w.locator(".burst").waitFor();
    await w.reload();
    await w.locator(".hero").waitFor();
    assert.equal(
      await w.evaluate(() => window.desk.load().state.ledger[0].amount),
      225,
    );
    let s = await w.evaluate(() => window.desk.load().state);
    s.settings.sound = false;
    s.welcome = false;
    for (let [title, group, course, hours, d, c] of [
      ["提交微积分习题 · 第六章", "study", "高等数学", 3, 3, 3],
      ["整理作品集，完善项目介绍", "job", "", 28, 4, 3],
      ["晨跑训练 · 3 公里", "life", "", 48, 1, 1],
      ["精读文献并撰写摘要", "study", "大学英语", 96, 3, 4],
      ["完成学期课程设计", "study", "程序设计", 150, 5, 4],
    ])
      s.tasks.push({
        id: C.uid(),
        type: "作业",
        title,
        group,
        course,
        due: C.stamp(Date.now() + hours * 3600000),
        d,
        c,
        steps: [],
      });
    assert.equal(await w.evaluate((s) => window.desk.save(s), s), true);
    await w.reload();
    await w.locator(".quest").first().waitFor();
    await snap("home");
    for (let [k, n] of [
      ["星轨日历", "cal"],
      ["学期与分类", "groups"],
      ["奖励中心", "reward"],
      ["任务同步", "sync"],
      ["系统设置", "prefs"],
      ["全部委托", "tasks"],
    ]) {
      await w.locator("aside").getByText(k, { exact: true }).click();
      if (n === "cal") {
        await w.locator(".fc-event").first().waitFor();
        await w.waitForTimeout(850);
      }
      await snap(n);
      console.log(n, (await w.locator("main").innerText()).slice(0, 40));
    }
    await w.locator('[title="收起为挂件"]').click();
    await w.locator(".portrait").waitFor();
    await snap("orb");
    await w.locator(".orb button").first().click();
    await w.locator(".sideList").waitFor();
    await snap("side");
    await w.locator('[title="查看日历"]').click();
    await w.locator(".fc-event").first().waitFor();
    await w.locator(".fc-dayGridWeek-button").click();
    await w.locator(".fc-dayGridWeek-view").waitFor();
    await w.locator(".fc-listMonth-button").click();
    await w.locator(".fc-list-event").first().waitFor();
    console.log("Calendar views passed");
    assert.equal(errors.length, 0);
    console.log("Passed");
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
