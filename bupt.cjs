const home =
  "https://ucloud.bupt.edu.cn/uclass/#/student/homePage";
const domain = "https://ucloud.bupt.edu.cn";
const loginMessage =
  "请在「登录云邮」窗口完成学校认证，进入学生首页并等待待办加载。";
function match(raw) {
  const { origin, pathname } = new URL(raw);
  return (
    [domain, "https://apiucloud.bupt.edu.cn"].includes(origin) &&
    /\/site\/student\/undone\/?$/i.test(pathname)
  );
}
function parseList(text, due, stamp) {
  // Keep long IDs intact even if the service returns bare JSON integers.
  const payload = JSON.parse(text, (_key, v, context) =>
    typeof v === "number" && !Number.isSafeInteger(v) && context?.source
      ? context.source
      : v,
  );
  if (payload?.success === false || [401, 403].includes(+payload?.code))
    throw Error(loginMessage);
  let rows = payload?.data?.undoneList;
  if (!Array.isArray(rows) || rows.length > 5000)
    throw Error("云邮待办格式异常，未改动原有委托。");
  if (payload.data.undoneNum != null && +payload.data.undoneNum > rows.length)
    throw Error("云邮只返回了部分待办，请刷新首页后重试。");
  let result = new Map();
  for (let a of rows) {
    const title = String(a?.activityName || "").trim(),
      remote = String(a?.activityId ?? "").trim();
    if (!title || !remote)
      throw Error("云邮待办缺少活动名称或编号，本次未写入。");
    let raw = String(a.endTime ?? "").trim(),
      deadline = "";
    if (
      raw &&
      !/^(?:无|暂无|未设置|不限|长期有效|无截止时间|0|-+)$/.test(raw)
    ) {
      try {
        deadline = /^(?:\d{10}|\d{13})$/.test(raw)
          ? stamp(+raw * (raw.length === 10 ? 1000 : 1))
          : due(raw);
      } catch {
        throw Error("云邮返回了无法识别的截止日期，未改动原有委托。");
      }
    }
    const course = String(
      a.siteName || a.courseName || a.courseInfo?.name || "",
    ).trim();
    const item = {
      title,
      remote,
      course,
      due: deadline,
      link: home,
      type: +a.type === 4 ? "考试" : +a.type === 3 ? "作业" : "日常",
    };
    if (
      result.has(remote) &&
      JSON.stringify(result.get(remote)) !== JSON.stringify(item)
    )
      throw Error("云邮活动编号重复，请刷新后重试。");
    result.set(remote, item);
  }
  return [...result.values()];
}

function fromPage(text, due) {
  const lines = text
    .split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean);
  const last = lines.lastIndexOf("待办");
  const start = lines.indexOf("本学期课程");
  const cutoff = lines.findIndex(
    (v, i) => i > last && /^(?:暂无更多数据|访问历史|技术支持)/.test(v),
  );
  if (start < 0 || last <= start || cutoff < 0) return null;
  const count = lines
    .slice(0, start)
    .join(" ")
    .match(/(\d+)\s*待办\s*$/);
  if (!count) return null;
  const rows = [];
  for (let i = last + 1; i < cutoff; i++) {
    let m = lines[i].match(
      /^(\d{4}-\d\d?-\d\d?\s+\d\d?:\d\d)(?::\d\d)?\s*截止$/,
    );
    if (!m || i === last + 1) continue;
    let title = lines[i - 1];
    if (!title || title.endsWith("截止")) return null;
    rows.push({
      remote: "visible:" + title,
      title,
      due: due(m[1]),
      link: home,
      course: "",
      type: "作业",
    });
  }
  if (
    !rows.length ||
    rows.length !== +count[1] ||
    new Set(rows.map((v) => v.remote)).size !== rows.length
  )
    return null;
  return rows;
}
async function readHome(page, login, due, stamp) {
  let resolve;
  const done = new Promise((r) => (resolve = r));
  let timer,
    poll,
    inFlight = false;
  const handle = async (res) => {
    if (!match(res.url()) || res.request().method() === "OPTIONS") return;
    if (!res.ok()) {
      if (!login) resolve({ error: loginMessage });
      return;
    }
    let text;
    try {
      text = await res.text();
    } catch {
      return;
    }
    try {
      resolve({ rows: parseList(text, due, stamp) });
    } catch (e) {
      if (!login || e.message !== loginMessage)
        resolve({
          error:
            e instanceof SyntaxError
              ? "待办格式发生变化，请重新登录云邮。"
              : e.message,
        });
    }
  };
  const redirect = (frame) => {
    if (login || frame !== page.mainFrame()) return;
    try {
      let u = new URL(frame.url());
      if (
        u.hostname === "auth.bupt.edu.cn" ||
        (u.origin === domain && /\/login(?:\?|$|\/)/i.test(u.href))
      )
        resolve({ error: loginMessage });
    } catch {}
  };
  function closed() {
    resolve({
      error: "登录窗口已关闭，尚未读到待办。请重新登录并等待自动返回。",
    });
  }
  page.on("response", handle);
  page.on("framenavigated", redirect);
  page.once("close", closed);
  try {
    poll = setInterval(async () => {
      if (
        inFlight ||
        !page.url().startsWith(domain + "/uclass/#/student/homePage")
      )
        return;
      inFlight = true;
      try {
        const rows = fromPage(
          await page.locator("body").innerText({ timeout: 1800 }),
          due,
        );
        if (rows) resolve({ rows });
      } catch {
      } finally {
        inFlight = false;
      }
    }, 2000);
    timer = setTimeout(
      () =>
        resolve({
          error: login
            ? "等待云邮登录超时，请重试。"
            : "未读到云邮待办。请检查网络或重新登录，原有任务已保留。",
        }),
      login ? 300000 : 35000,
    );
    page
      .goto(home, { waitUntil: "domcontentloaded", timeout: 45000 })
      .catch(() => {
        if (!login)
          resolve({ error: "无法加载云邮学生首页，请检查网络或重新登录。" });
      });
    const r = await done;
    if (r.error) throw Error(r.error);
    return r.rows;
  } finally {
    clearTimeout(timer);
    clearInterval(poll);
    page.off("response", handle);
    page.off("framenavigated", redirect);
    page.off("close", closed);
  }
}
module.exports = { fromPage, home, match, parseList, readHome };
