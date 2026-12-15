import React, {
  useEffect,
  useState,
  useRef,
  useContext,
  createContext,
} from "react";
import { createRoot } from "react-dom/client";
import { motion, AnimatePresence } from "motion/react";
import {
  Compass,
  CalendarDays,
  ScrollText,
  Gift,
  Settings,
  CloudDownload,
  BookOpen,
  BriefcaseBusiness,
  Leaf,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  Clock3,
  Plus,
  Minus,
  X,
  Check,
  Pin,
  Star,
  Sparkles,
  ArrowUpRight,
  Download,
  Upload,
  Trash2,
  RotateCcw,
  RefreshCw,
  Monitor,
  GripVertical,
  Orbit,
  Layers,
  Link2,
  PanelRight,
  SlidersHorizontal,
  Search,
  Archive,
  CheckCircle2,
  Swords,
  Feather,
  Waypoints,
  ChevronDown,
  Pencil,
  CalendarPlus,
  Hourglass,
  Flag,
  AlarmClock,
  Ellipsis,
  LayoutGrid,
  ArrowRight,
} from "lucide-react";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import list from "@fullcalendar/list";
import interaction from "@fullcalendar/interaction";
import zh from "@fullcalendar/core/locales/zh-cn";
import C from "../core.cjs";
import "./style.css";
const desk = (window as any).desk,
  init = desk.load(),
  action = desk.action;
const { uid, stamp, date, pad, parse, progress, xp, shift, order, urgency } = C;
const pages = {
  home: ["委托大厅", Compass],
  tasks: ["全部委托", ScrollText],
  calendar: ["星轨日历", CalendarDays],
  reward: ["奖励中心", Gift],
  groups: ["学期与分类", Layers],
  sync: ["任务同步", CloudDownload],
  prefs: ["系统设置", Settings],
};
const palette = [
  "#ff788b",
  "#ff8086",
  "#ffb370",
  "#fadd8a",
  "#91c7ff",
  "#9cabcb",
  "#8698bb",
];
const labels = [
  "已逾期",
  "极度紧急",
  "紧急",
  "即将到期",
  "本周内",
  "远期",
  "待安排",
];
const box = createContext<any>(null),
  use = () => useContext(box);
function Icon({ icon: I, title, onClick, cls = "", size = 17 }: any) {
  return (
    <button
      type="button"
      className={"icon " + cls}
      title={title}
      aria-label={title}
      onClick={onClick}
    >
      <I size={size} />
    </button>
  );
}
function Field({ name, children }: any) {
  return (
    <label className="field">
      <span>{name}</span>
      {children}
    </label>
  );
}
function Empty({ title, detail, children }: any) {
  return (
    <div className="empty">
      <div className="emptyArt">
        <Orbit size={42} strokeWidth={1.15} />
        <i>✦</i>
      </div>
      <b>{title}</b>
      <small>{detail}</small>
      {children}
    </div>
  );
}
function Time({ task: t, short = false }: any) {
  let [now, set] = useState(Date.now());
  useEffect(() => {
    let n = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(n);
  }, []);
  let ms = parse(t.due) - now,
    s = Math.ceil(Math.abs(ms) / 1000),
    h = Math.floor(s / 3600);
  if (!t.due) return <>待安排</>;
  return (
    <span style={{ color: palette[urgency(t, now)] }}>
      {ms <= 0 ? "逾期 " : short ? "" : "剩余 "}
      {h >= 24
        ? Math.floor(h / 24) + "天 " + (h % 24) + "时"
        : pad(h) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60)}
    </span>
  );
}
function Stars() {
  let ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let el = ref.current!,
      ctx = el.getContext("2d")!,
      id = 0,
      frame = 0;
    let particles = Array.from({ length: 50 }, () => [
      Math.random() * 800,
      Math.random() * 260,
      Math.random() * 1.6,
      Math.random() * 6,
    ]);
    function draw(t) {
      id = requestAnimationFrame(draw);
      if (t - frame < 50) return;
      frame = t;
      ctx.clearRect(0, 0, 800, 260);
      particles.forEach(([x, y, r, a]) => {
        ctx.fillStyle =
          "rgba(255,236,178," + (0.5 + 0.45 * Math.sin(t / 700 + a)) + ")";
        ctx.beginPath();
        ctx.arc(x, (y + 260 - ((t * 0.005) % 260)) % 260, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} width="800" height="260" />;
}
function Hero() {
  let { s, p, nav, mode } = use();
  return (
    <div className="hero">
      {s.settings.motion && !s.settings.eco && <Stars />}
      <div className="eyebrow">
        <span>✦</span> ADVENTURER / 旅人档案
      </div>
      <h1>
        {p.title}
        <em>Lv. {pad(p.level)}</em>
      </h1>
      <div className="meter">
        <div className="row">
          <span>冒险经验</span>
          <span className="num">
            {p.left} <small>/ {p.need} EXP</small>
          </span>
        </div>
        <div className="track">
          <motion.i
            initial={false}
            animate={{ width: (p.left / p.need) * 100 + "%" }}
            transition={{ duration: s.settings.motion ? 0.75 : 0 }}
          />
        </div>
      </div>
      {mode === "full" && (
        <button className="heroLink" onClick={() => nav("reward")}>
          <Gift size={15} /> 距下一级奖励还差 {p.need - p.left} EXP{" "}
          <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}
function Nav() {
  const { s, p, page, nav, filter, changeFilter, active, edit } = use();
  function link(id) {
    let [name, I] = pages[id];
    return (
      <button
        key={id}
        className={
          page === id && !(id === "tasks" && filter.group) ? "selected" : ""
        }
        onClick={() => nav(id)}
      >
        <I size={18} />
        {name}
        {id === "reward" &&
          s.rewards.some((r) => !r.claimed && r.level <= p.level) && (
            <i className="dot" />
          )}
      </button>
    );
  }
  return (
    <aside>
      <div className="brand drag">
        <img src="./crest.png" />
        <div>
          星轨委托局<small>STARQUEST</small>
        </div>
      </div>
      <button className="primary add" onClick={() => edit()}>
        <Plus size={18} />
        新建委托
      </button>
      <div className="nav">
        {["home", "tasks", "calendar", "reward"].map(link)}
        <div className="navLabel">
          任务分类{" "}
          <Icon icon={Plus} title="管理分类" onClick={() => nav("groups")} />
        </div>
        <div className="categories">
          {s.groups
            .filter((g) => !g.archived)
            .map((g) => {
              let I =
                { study: BookOpen, job: BriefcaseBusiness, life: Leaf }[g.id] ||
                Flag;
              return (
                <button
                  key={g.id}
                  className={
                    page === "tasks" && filter.group === g.id ? "selected" : ""
                  }
                  onClick={() => {
                    nav("tasks");
                    changeFilter({ group: g.id });
                  }}
                >
                  <I size={17} color={g.color} />
                  <span className="cut">{g.name}</span>
                  <small>{active.filter((t) => t.group === g.id).length}</small>
                </button>
              );
            })}
        </div>
        <div className="foot">{["groups", "sync", "prefs"].map(link)}</div>
      </div>
    </aside>
  );
}
function Row({ t }: any) {
  let { s, edit, change, complete } = use(),
    g = s.groups.find((g) => g.id === t.group),
    u = urgency(t);
  return (
    <div
      className={"quest " + (t.done ? "done" : "")}
      style={{ "--hue": g?.color, "--due": palette[u] } as any}
    >
      <button
        className="tick"
        aria-label={t.done ? "撤销完成" : "完成委托"}
        onClick={() => complete(t)}
      >
        <i>
          <Check size={15} />
        </i>
      </button>
      <button className="detail" onClick={() => edit(t)}>
        <strong>
          {t.pin && <Pin size={14} color="var(--gold)" />}
          {t.title}
        </strong>
        <div className="meta">
          <span className="tag">{t.course || g?.name}</span>
          {t.missing && <span className="warn">来源缺失</span>}
          {!!t.steps.length && (
            <span>
              {t.steps.filter((x) => x.ok).length}/{t.steps.length}
            </span>
          )}
          {t.done ? (
            <span>{date(t.done)} 完成</span>
          ) : t.due ? (
            <span className="due">
              <Clock3 size={12} />
              {t.due.slice(5).replace("T", " ")}
            </span>
          ) : (
            <span>待安排</span>
          )}
        </div>
      </button>
      <div className="tail">
        <b>+{t.earned || xp(t)} EXP</b>
        {!t.done && t.due && <Time task={t} />}
      </div>
      <Icon
        icon={t.pin ? Pin : ChevronRight}
        title="编辑委托"
        onClick={() => edit(t)}
      />
    </div>
  );
}
function Rows({ items, compact = false }: any) {
  let { edit } = use();
  if (!items.length)
    return (
      <Empty title="这里还没有委托" detail="记下一项 DDL，让星轨为你倒计时。">
        <button className="soft" onClick={() => edit()}>
          <Plus /> 添加委托
        </button>
      </Empty>
    );
  let overdue = items.filter((t) => !t.done && !t.pin && urgency(t) === 0),
    others = items.filter((t) => !overdue.includes(t));
  return (
    <>
      {others
        .filter((t) => t.pin)
        .map((t) => (
          <Row t={t} key={t.id} />
        ))}
      {!!overdue.length && (
        <div className="overdue">已逾期 · {overdue.length}</div>
      )}
      {overdue.map((t) => (
        <Row t={t} key={t.id} />
      ))}
      {!!overdue.length && others.some((t) => !t.pin) && (
        <div className="divider">其他委托</div>
      )}
      {others
        .filter((t) => !t.pin)
        .map((t) => (
          <Row t={t} key={t.id} />
        ))}
    </>
  );
}
function MiniMonth() {
  const { active, nav, openDay } = use();
  let today = date(),
    [month, set] = useState(today.slice(0, 7)),
    first = month + "-01T00:00",
    offset = new Date(parse(first)).getUTCDay() % 7;
  let days = Array.from({ length: 42 }, (_, i) =>
    shift(first, i - offset).slice(0, 10),
  );
  return (
    <section className="card mini">
      <div className="row">
        <button className="heading" onClick={() => nav("calendar")}>
          {month.slice(0, 4)} 年 {+month.slice(5)} 月 <ArrowUpRight size={15} />
        </button>
        <div className="flex">
          <Icon
            icon={ChevronLeft}
            title="上个月"
            onClick={() => set(shift(first, -1).slice(0, 7))}
          />
          <Icon
            icon={ChevronRight}
            title="下个月"
            onClick={() => set(shift(first, 32).slice(0, 7))}
          />
        </div>
      </div>
      <div className="week">
        {Array.from("一二三四五六日").map((d) => (
          <small key={d}>{d}</small>
        ))}
        {days.slice(0, days[35].startsWith(month) ? 42 : 35).map((d) => {
          let items = active.filter((t) => t.due?.startsWith(d));
          return (
            <button
              key={d}
              className={
                d === today ? "today" : d.startsWith(month) ? "" : "muted"
              }
              onClick={() => openDay(d)}
              title={d + " · " + items.length + " 项委托"}
            >
              {+d.slice(-2)}
              <div>
                {items.slice(0, 3).map((t) => (
                  <i key={t.id} style={{ background: palette[urgency(t)] }} />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
function Home() {
  let { s, active, nav, change, p, edit } = use(),
    done = s.tasks.filter((t) => t.done && date(t.done) === date()).length;
  return (
    <div className="home">
      <Hero />
      <div className="columns">
        <div>
          <div className="stats">
            {[
              ["待完成", active.length, ScrollText],
              [
                "24 小时内",
                active.filter((t) => [1, 2].includes(urgency(t))).length,
                AlarmClock,
              ],
              ["今日完成", done, CheckCircle2],
            ].map(([k, v, I]: any) => (
              <div key={k}>
                <I size={17} />
                <span>{k}</span>
                <b>{pad(v)}</b>
              </div>
            ))}
          </div>
          <section className="card">
            <div className="row">
              <h3>
                <Compass /> 近期委托
              </h3>
              <button className="plain" onClick={() => nav("tasks")}>
                全部委托 <ChevronRight />
              </button>
            </div>
            <Rows items={active.slice(0, 5)} />
          </section>
          {s.welcome && (
            <div className="welcome">
              <BookOpen />
              <div>
                <b>开启你的新学期</b>
                <small>设置学期与课程，按科目管理作业和考试。</small>
              </div>
              <button className="soft" onClick={() => nav("groups")}>
                设置课程
              </button>
              <Icon
                title="忽略"
                icon={X}
                onClick={() => change((x) => (x.welcome = false))}
              />
            </div>
          )}
        </div>
        <div>
          <MiniMonth />
          <button className="giftBox" onClick={() => nav("reward")}>
            <div>
              <div className="eyebrow">
                {s.rewards.some((r) => !r.claimed && r.level <= p.level)
                  ? "待领取奖励"
                  : "NEXT  /  Lv. " + (p.level + 1)}
              </div>
              <b>
                {s.rewards.find((r) => !r.claimed && r.level <= p.level)
                  ?.name || s.pools.small[(p.level - 1) % s.pools.small.length]}
              </b>
              <small>
                前往奖励中心 <ArrowRight size={14} />
              </small>
            </div>
            <Gift size={52} strokeWidth={1.25} />
          </button>
        </div>
      </div>
    </div>
  );
}
function Filters({ calendar = false }: any) {
  let { s, filter: f, changeFilter: set } = use();
  let courses = [
    ...new Set(
      s.terms
        .filter((t) => !f.term || t.id === f.term)
        .flatMap((t) => t.courses)
        .concat(
          s.tasks
            .filter(
              (t) => !t.hidden && t.course && (!f.term || t.term === f.term),
            )
            .map((t) => t.course),
        ),
    ),
  ];
  return (
    <div className="filters">
      <select
        value={f.group || ""}
        onChange={(e) =>
          set({ ...f, group: e.target.value, term: "", course: "" })
        }
      >
        <option value="">全部分类</option>
        {s.groups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
            {g.archived ? "（归档）" : ""}
          </option>
        ))}
      </select>
      {(!f.group || f.group === "study") && (
        <>
          <select
            value={f.term || ""}
            onChange={(e) => set({ ...f, term: e.target.value, course: "" })}
          >
            <option value="">所有学期</option>
            {s.terms.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.archived ? "（归档）" : ""}
              </option>
            ))}
          </select>
          <select
            value={f.course || ""}
            onChange={(e) => set({ ...f, course: e.target.value })}
          >
            <option value="">所有科目</option>
            {courses.map((c: any) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </>
      )}
      <select
        value={f.status || ""}
        onChange={(e) => set({ ...f, status: e.target.value })}
      >
        <option value="">{calendar ? "全部状态" : "待完成"}</option>
        <option value={calendar ? "todo" : "all"}>
          {calendar ? "待完成" : "全部状态"}
        </option>
        <option value="done">已完成</option>
        {!calendar && <option value="hidden">回收站</option>}
      </select>
      <select
        value={f.u ?? ""}
        onChange={(e) => set({ ...f, u: e.target.value })}
      >
        <option value="">紧急程度</option>
        {labels.map((v, i) => (
          <option key={v} value={i}>
            {v}
          </option>
        ))}
      </select>
      {!calendar && (
        <input
          className="search"
          placeholder="搜索委托…"
          value={f.q || ""}
          onChange={(e) => set({ ...f, q: e.target.value })}
        />
      )}
      <Icon icon={RotateCcw} title="重置筛选" onClick={() => set({})} />
    </div>
  );
}
function Tasks() {
  let { filtered, edit } = use();
  return (
    <>
      <Filters />
      <section className="card">
        <div className="row">
          <h3>任务清单 · {filtered.length}</h3>
          <small>置顶优先 · 按截止时间升序</small>
        </div>
        <Rows items={filtered} />
      </section>
    </>
  );
}
function Calendar() {
  let { s, filtered, edit, change, startDay, toast, active } = use(),
    ref = useRef<any>(null);
  let items = filtered.filter((t) => t.due);
  return (
    <div className="calendar">
      <div className="row">
        <Filters calendar />
        <button
          className="soft"
          onClick={async () => {
            if (await action("ics", items)) toast("日历已导出");
          }}
        >
          <Download /> 导出 ICS
        </button>
      </div>
      <div className="legend">
        {s.groups
          .filter((g) => !g.archived)
          .map((g) => (
            <span key={g.id}>
              <i style={{ background: g.color }} />
              {g.name}
            </span>
          ))}
        <span>
          未来 7 天 ·{" "}
          {active.filter((t) => [1, 2, 3, 4].includes(urgency(t))).length} 项
        </span>
        <span>
          已完成 · {items.filter((t) => t.done).length}/{items.length}
        </span>
      </div>
      <div className="calwrap">
        <FullCalendar
          ref={ref}
          plugins={[dayGrid, interaction, list]}
          locale={zh}
          initialDate={startDay || date()}
          initialView={startDay ? "dayGridWeek" : "dayGridMonth"}
          firstDay={1}
          height="100%"
          dayMaxEvents={3}
          fixedWeekCount={false}
          now={() => new Date(stamp())}
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,dayGridWeek,listMonth",
          }}
          buttonText={{
            today: "今天",
            month: "月",
            week: "周",
            list: "时间轴",
          }}
          eventDisplay="block"
          displayEventTime={false}
          editable
          eventDurationEditable={false}
          eventOrder="start"
          events={items.map((t) => {
            let color =
              s.groups.find((g) => g.id === t.group)?.color || "#89aaca";
            return {
              id: t.id,
              title:
                (t.done ? "✓ " : urgency(t) <= 2 ? "! " : "") +
                t.due.slice(11) +
                " " +
                t.title,
              start: t.due,
              backgroundColor: color + "20",
              borderColor: t.done
                ? "#5c6682"
                : urgency(t) <= 2
                  ? palette[urgency(t)]
                  : color,
              textColor: t.done ? "#8693aa" : color,
            };
          })}
          dateClick={(e) => edit(null, e.dateStr.slice(0, 10))}
          eventClick={(e) => edit(items.find((t) => t.id === e.event.id))}
          eventDrop={(e) => {
            let t = items.find((t) => t.id === e.event.id);
            let due = e.event.startStr.slice(0, 10) + t.due.slice(10);
            e.revert();
            change((x) => {
              let a = x.tasks.find((v) => v.id === t.id);
              a.due = due;
              a.touched = true;
            });
            toast("已改期至 " + due.replace("T", " "));
          }}
        />
      </div>
    </div>
  );
}
function Editor({ draft }: any) {
  let { s, change, close, toast, nav } = use(),
    [t, set] = useState(draft),
    exists = s.tasks.some((a) => a.id === t.id),
    [step, typeStep] = useState("");
  function patch(q) {
    let a = { ...t, ...q };
    if (!a.manual && !a.done)
      Object.assign(a, C.suggest(a.type, a.hours, a.steps.length));
    set(a);
  }
  function add() {
    if (step.trim()) {
      patch({ steps: [...t.steps, { name: step.trim(), ok: false }] });
      typeStep("");
    }
  }
  function save(e) {
    e.preventDefault();
    if (!t.title.trim()) return toast("请填写委托名称");
    if (t.due && !Number.isFinite(parse(t.due))) return toast("请检查日期格式");
    if (t.repeat && !t.due) return toast("重复任务需要截止时间");
    if (t.link && !/^https?:\/\//i.test(t.link))
      return toast("请填写 HTTP 或 HTTPS 链接");
    if (step.trim()) t.steps = [...t.steps, { name: step.trim(), ok: false }];
    let next = { ...t, title: t.title.trim(), touched: true };
    if (!next.manual && !next.done)
      Object.assign(next, C.suggest(t.type, t.hours, t.steps.length));
    let ok = change((x) => {
      let i = x.tasks.findIndex((a) => a.id === t.id);
      if (next.course && next.term) {
        let term = x.terms.find((v) => v.id === next.term);
        if (term && !term.courses.includes(next.course))
          term.courses.push(next.course);
      }
      if (i < 0) x.tasks.push(next);
      else {
        let prev = x.tasks[i];
        if (prev.due !== t.due) delete next.anchor;
        x.tasks[i] = {
          ...next,
          done: prev.done,
          earned: prev.earned,
          missing: prev.missing,
          remoteDue: prev.remoteDue,
          remoteTitle: prev.remoteTitle,
        };
      }
    });
    if (ok) {
      close();
      toast(exists ? "已保存修改" : "新委托已加入星轨");
    }
  }
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && draft.title === t.title && !t.title)
          close();
      }}
    >
      <form className="editor" onSubmit={save}>
        <div className="row">
          <h2>
            <Feather />
            {exists ? "委托详情" : "新建委托"}
          </h2>
          <div className="flex">
            <Icon
              title="置顶"
              icon={Pin}
              cls={t.pin ? "gold" : ""}
              onClick={() => patch({ pin: !t.pin })}
            />
            <Icon icon={X} title="关闭" onClick={close} />
          </div>
        </div>
        <div className="fields">
          {t.missing && (
            <small className="warn">
              来源已不再返回这项委托。请核实后保留或移入回收站。
            </small>
          )}
          <input
            autoFocus
            required
            className="titleInput"
            placeholder="想完成什么？"
            maxLength={160}
            value={t.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
          <div className="grid">
            <Field name="所属分类">
              <select
                value={t.group}
                onChange={(e) =>
                  patch({
                    group: e.target.value,
                    course: "",
                    term: e.target.value === "study" ? s.active : "",
                  })
                }
              >
                {s.groups
                  .filter((g) => !g.archived || g.id === t.group)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field name="委托类型">
              <select
                value={t.type}
                onChange={(e) => patch({ type: e.target.value })}
              >
                {C.types.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
          </div>
          {t.group === "study" && (
            <div className="grid">
              <Field name="学期">
                <select
                  value={t.term || ""}
                  onChange={(e) => patch({ term: e.target.value, course: "" })}
                >
                  <option value="">暂不指定</option>
                  {s.terms
                    .filter((a) => !a.archived || a.id === t.term)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field name="科目">
                <input
                  placeholder="可直接输入新科目"
                  list="subjects"
                  value={t.course || ""}
                  onChange={(e) => patch({ course: e.target.value })}
                />
                <datalist id="subjects">
                  {s.terms
                    .find((a) => a.id === t.term)
                    ?.courses.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                </datalist>
              </Field>
            </div>
          )}
          <div className="grid deadline">
            <Field name="截止时间 · 北京时间，可留空">
              <input
                type="datetime-local"
                value={t.due || ""}
                onChange={(e) => patch({ due: e.target.value })}
              />
            </Field>
            <Field name="重复">
              <select
                disabled={!!t.source || !!t.done}
                value={t.repeat || ""}
                onChange={(e) => patch({ repeat: e.target.value })}
              >
                <option value="">不重复</option>
                <option value="day">每天</option>
                <option value="week">每周</option>
                <option value="month">每月</option>
              </select>
            </Field>
            <Field name="预计小时">
              <input
                type="number"
                min="0"
                max="10000"
                step="any"
                placeholder="0"
                value={t.hours || ""}
                onChange={(e) => patch({ hours: +e.target.value })}
              />
            </Field>
          </div>
          <div className="score">
            <div className="row">
              <span>经验评估</span>
              <small>
                {t.done ? (
                  "经验已结算"
                ) : t.manual ? (
                  <button
                    type="button"
                    className="plain"
                    onClick={() => patch({ manual: false })}
                  >
                    恢复自动推荐
                  </button>
                ) : (
                  "自动推荐 · 可调整"
                )}
              </small>
              <b className="gold">+{t.earned || xp(t)} EXP</b>
            </div>
            <div className="grid">
              {[
                ["d", "难度"],
                ["c", "复杂度"],
              ].map(([k, name]) => (
                <div className="rating" key={k}>
                  {name}
                  {[1, 2, 3, 4, 5].map((i) => (
                    <button
                      type="button"
                      disabled={!!t.done}
                      title={name + " " + i}
                      key={i}
                      onClick={() => patch({ manual: true, [k]: i })}
                    >
                      <Star
                        size={17}
                        fill={i <= t[k] ? "currentColor" : "none"}
                        className={i <= t[k] ? "gold" : ""}
                      />
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div>
            {t.steps.map((v, i) => (
              <div className="row sub" key={i}>
                <label>
                  <input
                    type="checkbox"
                    checked={v.ok}
                    onChange={() =>
                      patch({
                        steps: t.steps.map((a, j) =>
                          j === i ? { ...a, ok: !a.ok } : a,
                        ),
                      })
                    }
                  />
                  {v.name}
                </label>
                <Icon
                  icon={X}
                  title="移除"
                  onClick={() =>
                    patch({ steps: t.steps.filter((_, j) => j !== i) })
                  }
                />
              </div>
            ))}
            <div className="flex">
              <input
                value={step}
                onChange={(e) => typeStep(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    add();
                  }
                }}
                placeholder="添加子任务，按回车确认"
              />
              <Icon icon={Plus} title="添加子任务" onClick={add} />
            </div>
          </div>
          <textarea
            placeholder="备注与要求…"
            value={t.note || ""}
            onChange={(e) => patch({ note: e.target.value })}
          />
          <div className="flex">
            <input
              type="url"
              placeholder="来源链接（可选）"
              value={t.link || ""}
              onChange={(e) => patch({ link: e.target.value })}
            />
            {t.link && (
              <Icon
                icon={ArrowUpRight}
                title="打开链接"
                onClick={() => action("external", t.link)}
              />
            )}
          </div>
        </div>
        <div className="row bottom">
          {exists ? (
            <button
              type="button"
              className="plain"
              onClick={() => {
                change(
                  (x) =>
                    (x.tasks.find((a) => a.id === t.id).hidden = !t.hidden),
                );
                close();
                toast(t.hidden ? "委托已恢复" : "已移入回收站");
              }}
            >
              {t.hidden ? <RotateCcw /> : <Trash2 />}
              {t.hidden ? "恢复" : "移入回收站"}
            </button>
          ) : (
            <span />
          )}
          <div className="flex">
            <button type="button" className="soft" onClick={close}>
              取消
            </button>
            <button className="primary" type="submit">
              <Check />
              {exists ? "保存修改" : "创建委托"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
function Groups() {
  let { s, change, toast } = use(),
    [id, pick] = useState(s.active || ""),
    [name, setName] = useState(""),
    [courses, setCourses] = useState(""),
    [group, gset] = useState({ id: "", name: "", color: "#f6b979" });
  function select(k) {
    let a = s.terms.find((t) => t.id === k);
    pick(k);
    setName(a?.name || "");
    setCourses(a?.courses.join("\n") || "");
  }
  useEffect(() => select(id), []);
  function save() {
    if (!name.trim()) return toast("请填写学期名称");
    let term = {
      id: id || uid(),
      name: name.trim(),
      courses: [
        ...new Set(
          courses
            .split(/[\n，,]/)
            .map((v) => v.trim())
            .filter(Boolean),
        ),
      ],
      archived: false,
    };
    change((x) => {
      if (id) x.terms = x.terms.map((a) => (a.id === id ? term : a));
      else x.terms.unshift(term);
      x.active = term.id;
      x.welcome = false;
    });
    pick(term.id);
    toast("已设为当前学期");
  }
  return (
    <div className="twins">
      <section className="card stack">
        <h3>
          <BookOpen /> 课程设置
        </h3>
        <small>
          创建学期，录入科目，再保存为当前学期。归档后保留历史记录，暂停相关提醒。
        </small>
        <div className="flex">
          <select value={id} onChange={(e) => select(e.target.value)}>
            <option value="">＋ 创建新学期</option>
            {s.terms.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.archived ? " · 已归档" : s.active === a.id ? " · 当前" : ""}
              </option>
            ))}
          </select>
          {id && (
            <button
              className="soft"
              onClick={() => {
                pick("");
                setName("");
              }}
            >
              复制课程
            </button>
          )}
        </div>
        <Field name="学期名称">
          <input
            placeholder="例如 2026 秋季学期"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field name="课程清单 · 每行一门，可随时调整">
          <textarea
            rows={8}
            placeholder={"高等数学\n大学英语\n程序设计"}
            value={courses}
            onChange={(e) => setCourses(e.target.value)}
          />
        </Field>
        <small>
          修改课程清单会更新新建任务的科目选项，历史委托保留原科目名。
        </small>
        <div className="row">
          {id ? (
            <button
              className="plain"
              onClick={() => {
                change((x) => {
                  let t = x.terms.find((t) => t.id === id);
                  t.archived = !t.archived;
                  if (t.archived && x.active === id) x.active = "";
                });
                select("");
              }}
            >
              <Archive />
              {s.terms.find((t) => t.id === id)?.archived ? "恢复" : "归档"}
            </button>
          ) : (
            <span />
          )}
          <button className="primary" onClick={save}>
            保存并设为当前学期
          </button>
        </div>
      </section>
      <section className="card stack">
        <h3>
          <Layers /> 管理分类
        </h3>
        {s.groups.map((a) => (
          <div className="row line" key={a.id}>
            <span className="flex">
              <i className="dot" style={{ background: a.color }} />
              {a.name}
              {a.archived ? " · 已归档" : ""}
            </span>
            <div className="flex">
              <Icon icon={Pencil} title="编辑分类" onClick={() => gset(a)} />
              {!["study", "job", "life"].includes(a.id) && (
                <Icon
                  icon={a.archived ? RotateCcw : Archive}
                  title={a.archived ? "恢复" : "归档"}
                  onClick={() =>
                    change(
                      (x) =>
                        (x.groups.find((v) => v.id === a.id).archived =
                          !a.archived),
                    )
                  }
                />
              )}
            </div>
          </div>
        ))}
        <h4>{group.id ? "编辑分类" : "新增分类"}</h4>
        <div className="flex">
          <input
            type="color"
            value={group.color}
            onChange={(e) => gset({ ...group, color: e.target.value })}
          />
          <input
            placeholder="输入分类名"
            value={group.name}
            maxLength={24}
            onChange={(e) => gset({ ...group, name: e.target.value })}
          />
        </div>
        <div className="flex">
          <button
            className="soft"
            onClick={() => {
              if (!group.name.trim()) return toast("请输入分类名");
              change((x) => {
                if (group.id)
                  Object.assign(
                    x.groups.find((g) => g.id === group.id),
                    group,
                  );
                else x.groups.push({ ...group, id: uid() });
              });
              gset({ name: "", id: "", color: "#f6b979" });
            }}
          >
            {group.id ? "保存修改" : "添加分类"}
          </button>
          {group.id && (
            <button
              className="plain"
              onClick={() => gset({ name: "", id: "", color: "#f6b979" })}
            >
              取消
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
function Rewards() {
  let { s, p, toast, change, edit } = use(),
    [settings, show] = useState(false),
    [pool, set] = useState({
      ...Object.fromEntries(
        Object.entries(s.pools).map(([k, v]: any) => [k, v.join("\n")]),
      ),
      budget: s.settings.budget,
    });
  const next = Math.ceil((p.level + 1) / 10) * 10;
  return (
    <>
      <div className="rewardHero">
        <div>
          <div className="eyebrow">✦ MILESTONE / 等级突破</div>
          <h2>
            Lv. {next}　{s.pools.big[(next / 10 - 1) % s.pools.big.length]}
          </h2>
          <small>
            当前 Lv. {p.level}　·　累计 {p.total} EXP　·　单次预算参考 ¥
            {s.settings.budget}
          </small>
        </div>
        <button className="soft" onClick={() => show(!settings)}>
          <SlidersHorizontal />
          {settings ? "返回奖励" : "定制奖励池"}
        </button>
      </div>
      {settings ? (
        <section className="card stack">
          <h3>我的心愿单</h3>
          <small>
            每行一项，按顺序循环发放。预算仅作提示，领取不会触发任何付款。
          </small>
          <div className="grid three">
            {[
              ["small", "升级小奖励"],
              ["big", "每十级突破大奖"],
              ["life", "生活挑战 · 至少三项"],
            ].map(([k, v]) => (
              <Field key={k} name={v}>
                <textarea
                  rows={12}
                  value={pool[k]}
                  onChange={(e) => set({ ...pool, [k]: e.target.value })}
                />
              </Field>
            ))}
          </div>
          <Field name="单次预算（元）">
            <input
              type="number"
              min="0"
              value={pool.budget}
              onChange={(e) => set({ ...pool, budget: +e.target.value })}
            />
          </Field>
          <button
            className="primary"
            onClick={() => {
              let a: any = {};
              for (let k of ["small", "big", "life"]) {
                a[k] = [
                  ...new Set(
                    pool[k]
                      .split("\n")
                      .map((v) => v.trim())
                      .filter(Boolean),
                  ),
                ];
                if (a[k].length < (k === "life" ? 3 : 1))
                  return toast("请补全奖励和挑战清单");
              }
              change((x) => {
                x.pools = a;
                x.settings.budget = Math.max(0, pool.budget);
                if (x.peak > 1) C.refresh(x);
              });
              show(false);
            }}
          >
            保存奖励池
          </button>
        </section>
      ) : (
        <div className="twins">
          <section className="card stack">
            <div className="row">
              <h3>
                <Leaf /> 生活支线
              </h3>
              {p.level >= 2 && (
                <button
                  className="plain"
                  onClick={() => change((x) => C.refresh(x))}
                >
                  <RefreshCw /> 换一批
                </button>
              )}
            </div>
            {p.level < 2 ? (
              <Empty
                title="Lv. 2 解锁支线"
                detail="每升一级，刷新三项可选生活挑战。"
              />
            ) : s.offers.length ? (
              s.offers.map((v, i) => (
                <div className="stack line" key={v}>
                  <b>{v}</b>
                  <div className="flex">
                    <button
                      className="soft"
                      onClick={() => {
                        change((x) => {
                          x.tasks.push({
                            id: uid(),
                            group: "life",
                            title: v,
                            type: "挑战",
                            steps: [],
                            due: "",
                            d: 2,
                            c: 1,
                            manual: true,
                          });
                          x.offers.splice(i, 1);
                        });
                        toast("已加入生活分类，可随时安排日期");
                      }}
                    >
                      接受挑战
                    </button>
                    <button
                      className="plain"
                      onClick={() => change((x) => x.offers.splice(i, 1))}
                    >
                      跳过
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <small>点击「换一批」继续探索。</small>
            )}
          </section>
          <section className="card stack">
            <h3>
              <Gift /> 已解锁奖励
            </h3>
            {!s.rewards.length && (
              <Empty
                title="第一次升级就在前方"
                detail={
                  "再获得 " +
                  (p.need - p.left) +
                  " EXP，解锁「" +
                  s.pools.small[0] +
                  "」。"
                }
              />
            )}
            {[...s.rewards].reverse().map((r) => (
              <div key={r.kind + r.level} className="row line">
                <div>
                  <small className="gold">
                    Lv. {r.level} · {r.kind === "big" ? "突破大奖" : "升级奖励"}
                  </small>
                  <b>{r.name}</b>
                </div>
                {r.claimed ? (
                  <small>已领取</small>
                ) : p.level < r.level ? (
                  <small>等级不足</small>
                ) : (
                  <button
                    className="primary"
                    onClick={async () => {
                      if (
                        await action(
                          "confirm",
                          "确认领取「" + r.name + "」？仅记录领取状态。",
                        )
                      )
                        change(
                          (x) =>
                            (x.rewards.find(
                              (a) => a.kind === r.kind && a.level === r.level,
                            ).claimed = Date.now()),
                        );
                    }}
                  >
                    领取
                  </button>
                )}
              </div>
            ))}
          </section>
        </div>
      )}
    </>
  );
}
function Sync() {
  const { s, change, toast, sync, integrate, busy } = use();
  let blank = {
      id: "",
      name: "",
      kind: "ics",
      url: "",
      group: "study",
      term: "",
      course: "",
      enabled: true,
    },
    [src, set] = useState<any>(blank);
  const bupt = s.sources.find((v) => v.kind === "bupt");
  function connect() {
    if (bupt) return sync(bupt, true);
    const v = {
      id: "bupt-ucloud",
      kind: "bupt",
      name: "北邮 · 云邮教学空间",
      url: "https://ucloud.bupt.edu.cn/uclass/#/student/homePage",
      enabled: false,
      term: "",
      group: "study",
      revision: uid(),
    };
    if (change((x) => x.sources.push(v))) sync(v, true);
  }
  function input(k, l, ph = "") {
    return (
      <Field key={k} name={l}>
        <input
          placeholder={ph}
          value={src[k] || ""}
          onChange={(e) => set({ ...src, [k]: e.target.value })}
        />
      </Field>
    );
  }
  async function load() {
    try {
      let r = await action("import");
      if (r)
        integrate(
          {
            id: "file-" + r.file,
            name: r.file,
            group: src.group,
            course: src.course,
            term: src.term,
          },
          r.rows,
        );
    } catch (e) {
      toast(e.message);
    }
  }
  return (
    <>
      <div className="rewardHero">
        <div>
          <div className="eyebrow">BUPT　/　UCLOUD</div>
          <h2>北邮 · 云邮教学空间</h2>
          <small>在独立 Edge 窗口完成认证，待办加载后窗口会自动关闭。</small>
          <small>
            仅同步学生首页待办，归入学业和当前学期。登录成功后每 30
            分钟自动更新。
          </small>
        </div>
        <button
          className="soft"
          disabled={!!busy["bupt-ucloud"]}
          onClick={connect}
        >
          <CloudDownload />
          {busy["bupt-ucloud"]
            ? "等待云邮返回…"
            : bupt
              ? "登录云邮"
              : "连接北邮云邮"}
        </button>
      </div>
      <div className="twins">
        <section className="card stack">
          <div className="row">
            <h3>
              <CloudDownload /> {src.id ? "编辑来源" : "添加来源"}
            </h3>
            <button className="plain" onClick={load}>
              <Upload /> 导入 ICS / JSON
            </button>
          </div>
          <small>
            每 30
            分钟自动检查已启用的来源。需登录的网站请选择动态网页，保存后点「登录」，完成登录并关闭该浏览器窗口。
          </small>
          <div className="grid">
            {input("name", "来源名称", "例如 学校教学平台")}
            <Field name="采集方式">
              <select
                value={src.kind}
                onChange={(e) =>
                  set({
                    ...blank,
                    kind: e.target.value,
                    id: src.id,
                    name: src.name,
                    url: src.url,
                  })
                }
              >
                <option value="ics">ICS 日历订阅</option>
                <option value="json">JSON 接口</option>
                <option value="html">静态网页</option>
                <option value="browser">动态网页 · Edge</option>
              </select>
            </Field>
          </div>
          {input("url", "网址", "https://…")}
          <div className="grid">
            <Field name="归入分类">
              <select
                value={src.group}
                onChange={(e) => set({ ...src, group: e.target.value })}
              >
                {s.groups
                  .filter((g) => !g.archived)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
              </select>
            </Field>
            {src.group === "study" && (
              <Field name="归入学期">
                <select
                  value={src.term}
                  onChange={(e) => set({ ...src, term: e.target.value })}
                >
                  <option value="">跟随当前学期</option>
                  {s.terms
                    .filter((t) => !t.archived)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
              </Field>
            )}
          </div>
          {src.group === "study" &&
            input("course", "默认科目", "按课程名称自动匹配")}
          {src.kind !== "ics" && (
            <>
              <small>
                {src.kind === "json"
                  ? "填 JSON 字段名，留空用默认值。"
                  : "填 CSS 选择器。每条任务应包含标题、完整日期和稳定链接或编号。"}
              </small>
              <div className="grid">
                {(src.kind === "json"
                  ? [
                      ["row", "数组路径", "根数组留空"],
                      ["title", "标题", "title"],
                      ["due", "截止时间", "due"],
                      ["idField", "编号", "id"],
                      ["link", "链接", "link"],
                      ["courseField", "科目字段", "course"],
                    ]
                  : [
                      ["row", "任务行", "[data-task]"],
                      ["title", "标题", ".title"],
                      ["due", "截止时间", "time"],
                      ["idField", "编号", "默认行 data-id"],
                      ["link", "链接", "a"],
                      ["courseField", "科目节点", ".course"],
                    ]
                ).map(([k, l, p]) => input(k, l, p))}
              </div>
            </>
          )}
          <div className="flex">
            <button
              className="primary"
              onClick={() => {
                try {
                  if (
                    !src.name.trim() ||
                    !/^https?:$/.test(new URL(src.url).protocol)
                  )
                    throw Error();
                } catch {
                  return toast("请填写来源名称和有效网址");
                }
                let v = { ...src, id: src.id || uid(), revision: uid() };
                change((x) => {
                  if (src.id)
                    x.sources = x.sources.map((a) => (a.id === src.id ? v : a));
                  else x.sources.push(v);
                });
                set(blank);
                toast("已保存，可点击立即同步");
              }}
            >
              保存来源
            </button>
            {src.id && (
              <button className="plain" onClick={() => set(blank)}>
                取消
              </button>
            )}
          </div>
        </section>
        <div>
          <section className="card stack">
            <h3>已连接来源</h3>
            {!s.sources.length && (
              <small>暂无来源。准备好平台网址后，可以随时添加。</small>
            )}
            {s.sources.map((a) => (
              <div className="stack line" key={a.id}>
                <div className="row">
                  <b>{a.name}</b>
                  <div className="flex">
                    {a.kind !== "bupt" && (
                      <Icon icon={Pencil} title="编辑" onClick={() => set(a)} />
                    )}
                    <Icon
                      icon={Trash2}
                      title="移除"
                      onClick={async () => {
                        if (
                          await action("confirm", "断开来源并保留本地任务？")
                        ) {
                          change(
                            (x) =>
                              (x.sources = x.sources.filter(
                                (v) => v.id !== a.id,
                              )),
                          );
                          set(blank);
                        }
                      }}
                    />
                  </div>
                </div>
                <div className="flex">
                  <button
                    className="soft"
                    disabled={!!busy[a.id]}
                    onClick={() => sync(a)}
                  >
                    {busy[a.id] ? "读取中…" : "立即同步"}
                  </button>
                  {a.kind === "browser" && (
                    <button
                      className="soft"
                      onClick={async () => {
                        try {
                          await action("login", a.id);
                          toast("登录窗口已关闭，请立即同步");
                        } catch (e) {
                          toast(e.message);
                        }
                      }}
                    >
                      登录
                    </button>
                  )}
                  <label>
                    <input
                      type="checkbox"
                      checked={a.enabled}
                      onChange={() =>
                        change(
                          (x) =>
                            (x.sources.find((v) => v.id === a.id).enabled =
                              !a.enabled),
                        )
                      }
                    />
                    自动
                  </label>
                </div>
              </div>
            ))}
          </section>
          <section className="card stack">
            <h3>同步记录</h3>
            {s.logs.slice(0, 12).map((v, i) => (
              <div key={i} className="line">
                <small>
                  {v.at.replace("T", " ")} · {v.name}
                </small>
                <span className={v.error ? "warn" : ""}>{v.message}</span>
              </div>
            ))}
            {!s.logs.length && <small>同步结果会显示在这里。</small>}
          </section>
        </div>
      </div>
    </>
  );
}
function Prefs() {
  let { s, change, toast, nav } = use(),
    p = s.settings,
    [back, set] = useState([]),
    [sel, pick] = useState(""),
    [mins, update] = useState(p.minutes);
  function patch(q) {
    change((x) => Object.assign(x.settings, q));
  }
  useEffect(() => {
    action("snapshots").then((v) => {
      set(v);
      pick(v[0]);
    });
  }, []);
  async function restore(snapshot) {
    try {
      let value = await action(snapshot ? "snapshot" : "restore", sel);
      if (
        value &&
        (await action("confirm", "将用所选备份替换本机数据和设置。继续吗？"))
      ) {
        if (change((x) => Object.assign(x, value))) {
          nav("home");
          toast("已从备份恢复");
        }
      }
    } catch (e) {
      toast(e.message);
    }
  }
  function toggle(k, v) {
    return (
      <label className="row switch" key={k}>
        {v}
        <input
          type="checkbox"
          checked={p[k]}
          onChange={(e) => patch({ [k]: e.target.checked })}
        />
      </label>
    );
  }
  return (
    <div className="twins">
      <section className="card stack">
        <h3>
          <Monitor /> 桌面体验
        </h3>
        {[
          ["login", "登录 Windows 后显示挂件"],
          ["top", "侧边栏与挂件置顶"],
          ["fold", "侧栏失焦时自动收起"],
          ["sound", "完成音效与通知声音"],
          ["motion", "星轨动效"],
          ["eco", "省电模式 · 关闭粒子"],
        ].map(([k, v]) => toggle(k, v))}
        <Field name="界面缩放">
          <select
            value={p.scale}
            onChange={(e) => patch({ scale: +e.target.value })}
          >
            {[0.9, 1, 1.1, 1.2].map((v) => (
              <option key={v} value={v}>
                {Math.round(v * 100)}%
              </option>
            ))}
          </select>
        </Field>
        <small>
          从右上角切换为挂件，拖动头像可以调整位置。点击挂件展开侧栏。关闭窗口后可从系统托盘找回。
        </small>
        <button className="soft" onClick={() => action("quit")}>
          完全退出 StarQuest
        </button>
      </section>
      <div>
        <section className="card stack">
          <h3>
            <AlarmClock /> 截止提醒
          </h3>
          {toggle("notify", "启用 Windows 通知")}
          <Field name="提前分钟数，用逗号分隔，截止时也提醒">
            <input
              value={mins}
              onChange={(e) => update(e.target.value)}
              onBlur={() => {
                if (/^\d+([,，]\d+)*$/.test(mins)) patch({ minutes: mins });
                else {
                  update(p.minutes);
                  toast("请用逗号分隔整数");
                }
              }}
            />
          </Field>
          {toggle("quiet", "免打扰 · 北京时间")}
          {p.quiet && (
            <div className="grid">
              {[
                ["start", "开始"],
                ["end", "结束"],
              ].map(([k, l]) => (
                <Field key={k} name={l}>
                  <input
                    type="time"
                    value={p[k]}
                    onChange={(e) =>
                      e.target.value && patch({ [k]: e.target.value })
                    }
                  />
                </Field>
              ))}
            </div>
          )}
        </section>
        <section className="card stack">
          <h3>
            <Archive /> 数据与备份
          </h3>
          <small>
            数据保存在本机，自动备份保留约两周。手动导出的 JSON
            为明文，包含任务与来源地址，请妥善保存。网页登录状态不随备份迁移。
          </small>
          <div className="flex">
            <button
              className="soft"
              onClick={async () => {
                if (await action("backup")) toast("已保存备份");
              }}
            >
              导出备份
            </button>
            <button className="soft" onClick={() => restore(false)}>
              导入备份
            </button>
          </div>
          {!!back.length && (
            <div className="flex">
              <select value={sel} onChange={(e) => pick(e.target.value)}>
                {back.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <button className="plain" onClick={() => restore(true)}>
                恢复快照
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
function Orb() {
  let { active } = use(),
    next = active
      .filter((t) => t.due)
      .sort((a, b) => parse(a.due) - parse(b.due))[0],
    n = active.filter((t) => urgency(t) <= 2).length;
  return (
    <div className="orb">
      <div className="portrait drag" title="拖动调整位置" />
      <button
        title={next?.title || "展开任务侧栏"}
        onClick={() => action("mode", "side")}
      >
        <small>{n ? n + " 项紧急" : "星轨委托局"}</small>
        <b>{next ? <Time short task={next} /> : "展开委托"}</b>
      </button>
      <ChevronLeft size={13} />
    </div>
  );
}
function Side() {
  let { active, edit, nav } = use();
  return (
    <div className="side">
      <div className="row drag">
        <div className="flex">
          <img src="./crest.png" width="22" /> 星轨委托局
        </div>
        <div className="flex">
          <Icon
            title="委托大厅"
            icon={LayoutGrid}
            onClick={() => nav("home")}
          />
          <Icon
            title="收起"
            icon={ChevronsRight}
            onClick={() => action("mode", "orb")}
          />
        </div>
      </div>
      <Hero />
      <div className="row">
        <h3>当前委托 · {active.length}</h3>
        <Icon
          title="查看日历"
          icon={CalendarDays}
          onClick={() => nav("calendar")}
        />
      </div>
      <div className="sideList">
        <Rows items={active} />
      </div>
      <div className="row">
        <button className="primary" onClick={() => edit()}>
          <Plus />
          新建委托
        </button>
        <Icon icon={Gift} title="奖励" onClick={() => nav("reward")} />
        <Icon icon={Settings} title="设置" onClick={() => nav("prefs")} />
      </div>
    </div>
  );
}
function chime(level) {
  try {
    let ctx = new AudioContext();
    (level ? [523, 659, 784, 1046] : [659, 988]).forEach((f, i) => {
      let o = ctx.createOscillator(),
        g = ctx.createGain(),
        t = ctx.currentTime + i * 0.09;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.04, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.55);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch {}
}
function App() {
  const [s, setS] = useState(init.state),
    mem = useRef(s),
    [mode, setMode] = useState(init.mode),
    [page, setPage] = useState("home"),
    [filter, changeFilter] = useState<any>({}),
    [startDay, day] = useState(""),
    [draft, setDraft] = useState<any>(),
    [msg, message] = useState(init.loginError),
    [busy, setBusy] = useState({}),
    running = useRef({}),
    [now, clock] = useState(Date.now()),
    [burst, fire] = useState<any>(),
    timeout = useRef<any>(null);
  const p = progress(s);
  function toast(str) {
    message(str);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => message(""), 3600);
  }
  function change(fn) {
    try {
      let x = structuredClone(mem.current);
      fn(x);
      let ok = desk.save(x);
      if (ok !== true) throw Error(ok);
      mem.current = x;
      setS(x);
      return true;
    } catch (e) {
      toast(e.message);
      return false;
    }
  }
  function nav(k) {
    setDraft(null);
    day("");
    changeFilter({});
    setPage(k);
    action("mode", "full");
  }
  function openDay(d) {
    nav("calendar");
    day(d);
  }
  function edit(t = null, d = "") {
    let group = mode === "side" ? "study" : filter.group || "study";
    setDraft(
      t
        ? structuredClone(t)
        : {
            id: uid(),
            title: "",
            group,
            term: group === "study" ? filter.term || s.active : "",
            course: filter.course || "",
            type: group === "study" ? "作业" : "日常",
            due: d ? d + "T23:59" : "",
            steps: [],
            ...C.suggest(group === "study" ? "作业" : "日常", 0, 0),
          },
    );
    if (mode !== "full") action("mode", "full");
  }
  function complete(t) {
    if (t.hidden) return toast("请先从回收站恢复");
    if (!change((x) => C.toggle(x, t.id))) return;
    let level = progress(mem.current).level,
      up = level > p.level;
    if (t.done) return toast("已撤销完成 · 回退 " + t.earned + " EXP");
    if (s.settings.sound) chime(up);
    fire({ id: Date.now(), up, level, gain: xp(t) });
    setTimeout(() => fire(null), up ? 3200 : 1800);
  }
  function integrate(a, rows, err = "") {
    let result = err;
    let ok = change((x) => {
      if (!err) {
        result = C.merge(x, a, rows);
        if (a.kind === "bupt" && a.activate) {
          x.sources.find((v) => v.id === a.id).enabled = true;
        }
      }
      x.logs.unshift({
        name: a.name,
        message: result,
        at: stamp(),
        error: !!err,
      });
      x.logs.length = Math.min(x.logs.length, 60);
    });
    if (ok) toast(a.name + " · " + result);
  }
  async function sync(a, login = false) {
    if (running.current[a.id]) return;
    running.current[a.id] = true;
    setBusy({ ...running.current });
    try {
      let rows = await action(login ? "login" : "collect", a.id);
      if (
        mem.current.sources.some(
          (v) => v.id === a.id && v.revision === a.revision,
        )
      )
        integrate({ ...a, activate: login }, rows);
    } catch (e) {
      integrate(a, [], e.message);
    } finally {
      delete running.current[a.id];
      setBusy({ ...running.current });
    }
  }
  useEffect(() => {
    let last = 0;
    function check() {
      if (Date.now() - last < 1800000) return;
      last = Date.now();
      for (let a of mem.current.sources) if (a.enabled) sync(a);
    }
    let off = desk.on((a, d) => {
      if (a === "mode") setMode(d);
      if (a === "open") nav(d);
      if (a === "sent") mem.current.sent = d;
      if (a === "tick") {
        clock(Date.now());
        check();
      }
    });
    check();
    return off;
  }, []);
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") {
        if (draft) setDraft(null);
        else action("mode", "orb");
      }
      if (e.ctrlKey && e.key === "n" && !draft) edit();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [draft, filter, s, mode]);
  let archived = (t) =>
    s.terms.some((a) => a.id === t.term && a.archived) ||
    s.groups.some((g) => g.id === t.group && g.archived);
  let active = s.tasks
    .filter((t) => !t.hidden && !t.done && !archived(t))
    .sort(order);
  let f = filter,
    status = f.status || (page === "calendar" ? "all" : "todo");
  let filtered = s.tasks
    .filter(
      (t) =>
        !!t.hidden === (status === "hidden") &&
        (status !== "todo" || !t.done) &&
        (status !== "done" || !!t.done) &&
        (!archived(t) ||
          (f.term === t.term && !!f.term) ||
          (f.group === t.group && !!f.group) ||
          status === "hidden") &&
        (!f.term || t.term === f.term) &&
        (!f.group || t.group === f.group) &&
        (!f.course || t.course === f.course) &&
        (!f.q ||
          (t.title + (t.note || ""))
            .toLowerCase()
            .includes(f.q.toLowerCase())) &&
        (!f.u || +f.u === urgency(t, now)),
    )
    .sort(order);
  let Page = {
    home: Home,
    tasks: Tasks,
    calendar: Calendar,
    reward: Rewards,
    groups: Groups,
    sync: Sync,
    prefs: Prefs,
  }[page];
  let data = {
    s,
    p,
    mode,
    page,
    filter,
    filtered,
    changeFilter,
    active,
    nav,
    openDay,
    startDay,
    change,
    toast,
    complete,
    edit,
    close: () => setDraft(null),
    sync,
    integrate,
    busy,
  };
  return (
    <box.Provider value={data}>
      <div className={"shell " + mode + (!s.settings.motion ? " still" : "")}>
        {mode === "orb" ? (
          <Orb />
        ) : mode === "side" ? (
          <Side />
        ) : (
          <>
            <Nav />
            <main>
              <header className="row drag">
                <h2>{pages[page][0]}</h2>
                <div className="flex">
                  <span className="todayText">
                    {date(now).replaceAll("-", " / ")}　星期
                    {"日一二三四五六"[new Date(stamp(now)).getDay()]}
                  </span>
                  <Icon
                    title="侧边栏"
                    icon={PanelRight}
                    onClick={() => action("mode", "side")}
                  />
                  <Icon
                    title="收起为挂件"
                    icon={ChevronsRight}
                    onClick={() => action("mode", "orb")}
                  />
                  <Icon
                    title="最小化"
                    icon={Minus}
                    onClick={() => action("min")}
                  />
                  <Icon
                    title="隐藏到托盘"
                    icon={X}
                    onClick={() => action("hide")}
                  />
                </div>
              </header>
              <div className="scroll" key={page}>
                <Page />
              </div>
            </main>
            {draft && <Editor draft={draft} />}
          </>
        )}
        {mode !== "orb" && msg && (
          <div className="toast" onClick={() => message("")}>
            {msg}
          </div>
        )}
        <AnimatePresence>
          {burst && mode !== "orb" && (
            <motion.div
              key={burst.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -35 }}
              transition={{ duration: s.settings.motion ? 0.35 : 0 }}
              className="burst"
            >
              {burst.up ? (
                <>
                  <div className="eyebrow">✦ LEVEL UP ✦</div>
                  <h1>Lv. {burst.level}</h1>
                  <span>奖励与生活挑战已解锁</span>
                </>
              ) : (
                <div>✦　委托完成　✦</div>
              )}
              <b>+ {burst.gain} EXP</b>
              {s.settings.motion &&
                !s.settings.eco &&
                Array.from({ length: 12 }, (_, i) => (
                  <motion.i
                    key={i}
                    initial={{ opacity: 1 }}
                    animate={{
                      opacity: 0,
                      x: Math.sin(i * 0.524) * 142,
                      y: Math.cos(i * 0.524) * 124,
                    }}
                    transition={{ duration: 1 }}
                  >
                    ✦
                  </motion.i>
                ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </box.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
