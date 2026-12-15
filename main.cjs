const {
  app,
  BrowserWindow,
  screen,
  ipcMain,
  Tray,
  Menu,
  Notification,
  powerMonitor,
  safeStorage,
  dialog,
  shell,
  nativeImage,
} = require("electron");
const fs = require("node:fs"),
  path = require("node:path"),
  { DatabaseSync } = require("node:sqlite");
const core = require("./core.cjs"),
  { collect, read } = require("./sync.cjs");
const test = process.env.STARQUEST_TEST === "1";
const root = test
  ? path.join(process.env.TEMP, "StarQuestTest-" + process.pid)
  : path.join(app.getPath("appData"), "StarQuest");
fs.mkdirSync(root, { recursive: true });
app.setPath("userData", root);
app.setAppUserModelId("com.starquest.desktop");
let win,
  tray,
  db,
  state,
  mode = "full",
  exit = false,
  anchor,
  full,
  loginError = "",
  notices = new Set();
const icon = path.join(__dirname, "icon.ico");
function tell(a, b) {
  if (win && !win.isDestroyed()) win.webContents.send("event", a, b);
}
function clamp(a, x, b) {
  return Math.max(a, Math.min(x, b));
}
function show(next) {
  if (!win) return;
  if (!["full", "side", "orb"].includes(next)) next = "full";
  if (win.isVisible() && mode === "full") full = win.getBounds();
  if (win.isVisible() && mode === "orb") anchor = win.getBounds();
  const a = anchor || {},
    display =
      a.x == null ? screen.getPrimaryDisplay() : screen.getDisplayMatching(a);
  const w =
    next === "full" && full
      ? screen.getDisplayMatching(full).workArea
      : display.workArea;
  let z = state.settings.scale;
  let width = Math.min(
      w.width,
      Math.round((next === "full" ? 1160 : next === "side" ? 420 : 176) * z),
    ),
    height = Math.min(
      w.height,
      Math.round((next === "full" ? 800 : next === "side" ? 738 : 76) * z),
    );
  let x =
    next === "full"
      ? (full?.x ?? w.x + (w.width - width) / 2)
      : w.x + w.width - width;
  let y =
    next === "full"
      ? (full?.y ?? w.y + (w.height - height) / 2)
      : next === "orb"
        ? (a.y ?? w.y + 130)
        : (a.y ?? w.y + 130) - 72;
  mode = next;
  win.setAlwaysOnTop(next !== "full" && state.settings.top);
  win.setSkipTaskbar(next !== "full");
  win.setBounds({
    x: Math.round(clamp(w.x, x, w.x + w.width - width)),
    y: Math.round(clamp(w.y, y, w.y + w.height - height)),
    width,
    height,
  });
  win.webContents.setZoomFactor(
    Math.min(
      z,
      width / (next === "full" ? 924 : next === "side" ? 380 : 176),
      height / (next === "full" ? 590 : next === "side" ? 520 : 76),
    ),
  );
  tell("mode", next);
  if (!test) {
    if (win.isMinimized()) win.restore();
    if (next === "orb") win.showInactive();
    else {
      win.show();
      win.focus();
    }
  }
}
function settings(old) {
  if (!test && app.isPackaged && (old ? old.login !== state.settings.login : state.settings.login)) {
    try {
      app.setLoginItemSettings({
        openAtLogin: !!state.settings.login,
        path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath,
        args: ["--folded"],
      });
    } catch {
      loginError = "未能设置开机启动，请检查 Windows 启动项";
    }
  }
  if (
    old &&
    (old.scale !== state.settings.scale || old.top !== state.settings.top)
  )
    show(mode);
}
function store(s) {
  let data = safeStorage.encryptString(JSON.stringify(s));
  db.prepare("INSERT OR REPLACE INTO snapshots(k,v) VALUES(?,?)").run(
    "live",
    data,
  );
  if (
    s.tasks.length &&
    !db.prepare("SELECT k FROM snapshots WHERE k=?").get(core.date())
  ) {
    db.prepare("INSERT OR IGNORE INTO snapshots(k,v) VALUES(?,?)").run(
      core.date(),
      data,
    );
    db.prepare("DELETE FROM snapshots WHERE k!='live' AND k<?").run(
      core.date(Date.now() - 14 * 86400000),
    );
  }
  const old = state?.settings;
  state = s;
  settings(old);
}
function get(k) {
  let row = db.prepare("SELECT v FROM snapshots WHERE k=?").get(k);
  return row ? JSON.parse(safeStorage.decryptString(Buffer.from(row.v))) : null;
}
function ensure(s) {
  if (
    !s ||
    s.version !== 1 ||
    ![
      "tasks",
      "ledger",
      "groups",
      "terms",
      "sources",
      "offers",
      "logs",
      "rewards",
    ].every((k) => Array.isArray(s[k])) ||
    !s.settings ||
    !s.pools ||
    !s.groups.length ||
    !s.sent
  )
    throw Error("备份格式错误");
  if (
    !s.tasks.every(
      (t) =>
        t &&
        typeof t.title === "string" &&
        Array.isArray(t.steps) &&
        (!t.due || Number.isFinite(core.parse(t.due))) &&
        t.d >= 1 &&
        t.d <= 5 &&
        t.c >= 1 &&
        t.c <= 5,
    ) ||
    !s.terms.every((t) => Array.isArray(t.courses)) ||
    !["life", "big", "small"].every((k) => s.pools[k]?.length) ||
    ![0.9, 1, 1.1, 1.2].includes(s.settings.scale)
  )
    throw Error("备份数据无效");
  return s;
}
function tick() {
  if (
    !db.prepare("SELECT k FROM snapshots WHERE k=?").get(core.date()) &&
    state.tasks.length
  )
    store(state);
  let copy = structuredClone(state),
    events = core.reminders(copy);
  if (events.length && !test && Notification.isSupported()) {
    let t = events[0],
      notification = new Notification({
        title:
          events.length > 1
            ? "星轨委托局 · " + events.length + " 项截止提醒"
            : core.parse(t.due) <= Date.now()
              ? "委托已到期"
              : "委托即将到期",
        body: events
          .slice(0, 4)
          .map((x) => x.title + "  " + x.due.replace("T", " "))
          .join("\n"),
        icon,
        silent: !state.settings.sound,
      });
    notices.add(notification);
    notification.on("click", () => {
      show("full");
      tell("open", "tasks");
    });
    notification.on("close", () => notices.delete(notification));
    notification.show();
    store(copy);
    tell("sent", copy.sent);
  }
  tell("tick");
}
async function action(_, a, d) {
  switch (a) {
    case "mode":
      show(d);
      break;
    case "hide":
      win.hide();
      break;
    case "min":
      win.minimize();
      break;
    case "quit":
      app.quit();
      break;
    case "external": {
      const u = new URL(d);
      if (["https:", "http:"].includes(u.protocol))
        await shell.openExternal(u.href);
      break;
    }
    case "collect":
    case "login": {
      let src = state.sources.find((x) => x.id === d);
      if (!src) throw Error("来源已更改");
      try {
        return await collect(src, root, a === "login");
      } catch (e) {
        throw Error(
          /timeout/i.test(e.message)
            ? "读取超时，请检查网络、登录状态或任务选择器"
            : e.message
                .split("\n")[0]
                .replace(/https?:\/\/\S+/g, "来源地址")
                .slice(0, 140),
        );
      }
    }
    case "backup":
    case "ics": {
      let calendar = a === "ics";
      const r = await dialog.showSaveDialog(win, {
        defaultPath: "StarQuest-" + core.date() + (calendar ? ".ics" : ".json"),
        filters: [
          {
            name: calendar ? "iCalendar" : "本地明文备份",
            extensions: [calendar ? "ics" : "json"],
          },
        ],
      });
      if (!r.canceled) {
        fs.writeFileSync(
          r.filePath,
          calendar ? core.ics(d) : JSON.stringify(state, null, 2),
        );
        return true;
      }
      break;
    }
    case "restore":
    case "import": {
      let r = await dialog.showOpenDialog(win, {
        properties: ["openFile"],
        filters: [
          {
            name: "StarQuest",
            extensions: a === "restore" ? ["json"] : ["json", "ics"],
          },
        ],
      });
      if (r.canceled) return;
      const file = r.filePaths[0],
        text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
      if (a === "restore") return ensure(JSON.parse(text));
      return {
        file: path.basename(file),
        rows: read(text, {
          kind: file.toLowerCase().endsWith("ics") ? "ics" : "json",
        }),
      };
    }
    case "snapshots":
      return db
        .prepare("SELECT k FROM snapshots WHERE k!='live' ORDER BY k DESC")
        .all()
        .map((x) => x.k);
    case "snapshot":
      return ensure(get(d));
    case "confirm":
      return (
        (
          await dialog.showMessageBox(win, {
            message: d,
            type: "question",
            buttons: ["取消", "确定"],
            defaultId: 0,
            cancelId: 0,
          })
        ).response === 1
      );
  }
}
async function start() {
  if (!safeStorage.isEncryptionAvailable())
    throw Error("无法使用 Windows 本地加密");
  db = new DatabaseSync(path.join(root, "starquest.sqlite"));
  db.exec(
    "CREATE TABLE IF NOT EXISTS snapshots(k TEXT PRIMARY KEY,v BLOB NOT NULL)",
  );
  const existing = get("live");
  store(ensure(existing || core.initial()));
  win = new BrowserWindow({
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    resizable: false,
    hasShadow: false,
    icon,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: !test,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.webContents.session.setPermissionRequestHandler((_w, _p, cb) =>
    cb(false),
  );
  ipcMain.on("load", (e) => {
    e.returnValue = { state, mode, loginError };
  });
  ipcMain.on("save", (e, s) => {
    try {
      s.sent = { ...state.sent, ...s.sent };
      store(ensure(s));
      e.returnValue = true;
    } catch (err) {
      e.returnValue = err.message;
    }
  });
  ipcMain.handle("action", action);
  win.on("close", (e) => {
    if (!exit) {
      e.preventDefault();
      win.hide();
    }
  });
  win.on("blur", () => {
    if (mode === "side" && state.settings.fold && !test)
      setTimeout(() => {
        if (mode === "side" && win.isVisible() && !win.isFocused()) show("orb");
      }, 250);
  });
  win.on("moved", () => {
    if (mode === "orb" && !exit) {
      anchor = win.getBounds();
      db.prepare("INSERT OR REPLACE INTO prefs VALUES('anchor',?)").run(
        JSON.stringify(anchor),
      );
    }
  });
  db.exec(
    "CREATE TABLE IF NOT EXISTS prefs(k TEXT PRIMARY KEY,v TEXT NOT NULL)",
  );
  anchor = JSON.parse(
    db.prepare("SELECT v FROM prefs WHERE k='anchor'").get()?.v || "null",
  );
  tray = new Tray(
    nativeImage.createFromPath(icon).resize({ width: 24, height: 24 }),
  );
  tray.setToolTip("星轨委托局 · StarQuest");
  tray.setContextMenu(
    Menu.buildFromTemplate(
      [
        ["委托大厅", "full"],
        ["任务侧栏", "side"],
        ["收起到挂件", "orb"],
        ["退出", "quit"],
      ].map(([label, k]) => ({
        label,
        click: () => (k === "quit" ? app.quit() : show(k)),
      })),
    ),
  );
  tray.on("click", () => show("full"));
  await win.loadFile(path.join(__dirname, "dist/index.html"));
  show(process.argv.includes("--folded") ? "orb" : "full");
  screen.on("display-removed", () => show(mode));
  setInterval(tick, 30000);
  powerMonitor.on("resume", tick);
  tick();
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => show("full"));
  app.on("before-quit", () => {
    exit = true;
  });
  app
    .whenReady()
    .then(start)
    .catch((e) => {
      console.error(e);
      if (!test) dialog.showErrorBox("StarQuest 启动失败", e.message);
      app.exit(1);
    });
}
