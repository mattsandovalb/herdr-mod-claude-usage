import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, exec, appHome } from "herdr";

// Claude plan usage: 5h session + weekly limits (Anthropic OAuth usage API),
// fetched by probe.py.

const PROBE = () => `${appHome()}/mods/claude-usage/probe.py`;
const USAGE_MS = 120000;
const CLOCK_MS = 30000;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const pad = (n) => String(n).padStart(2, "0");

function fmtLeft(ms) {
  if (!(ms > 0)) return "now";
  const m = Math.floor(ms / 60000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${mm}m`;
  return `${mm}m`;
}

function resetText(iso, withDay) {
  if (!iso) return "";
  const at = new Date(Date.parse(iso));
  const clock = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
  const when = withDay ? `${DAYS[at.getDay()]} ${clock}` : clock;
  return `resets in ${fmtLeft(at.getTime() - Date.now())} - ${when}`;
}

function levelColor(t, pct) {
  if (pct >= 85) return t.blocked;
  if (pct >= 60) return t.working;
  return t.done;
}

export default class ClaudeUsage extends View {
  init(_props, cx) {
    this.usage = null; // {five_hour, seven_day} | {error}
    this.loading = false;
    this.load(cx);
    cx.timer.every(USAGE_MS, (cx) => this.load(cx));
    // Only to keep the countdown text current.
    cx.timer.every(CLOCK_MS, (cx) => cx.notify());
  }

  load(cx) {
    if (this.loading) return;
    this.loading = true;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("python3", ["-I", PROBE(), "usage"], { timeout: 20000 });
        const u = JSON.parse(r.stdout).usage || { error: "no data" };
        // Keep the last good numbers on a transient error, but surface it.
        if (u.error && this.usage && !this.usage.error) this.usage = { ...this.usage, stale: u.error };
        else this.usage = u;
      } catch (e) {
        this.usage = { ...(this.usage || {}), error: String(e?.message || e).slice(0, 60) };
      } finally {
        this.loading = false;
        cx.notify();
      }
    });
  }

  row(t, label, v, withDay) {
    if (!v) {
      return h_flex()
        .justify_between()
        .text_size(11)
        .child(div().text_color(t.muted).child(label))
        .child(div().text_color(t.dim).child("—"));
    }
    const pct = Math.round(v.pct);
    const c = levelColor(t, pct);
    return v_flex()
      .gap(3)
      .child(
        h_flex()
          .justify_between()
          .items_center()
          .text_size(11)
          .child(div().text_color(t.foreground).font_semibold().child(label))
          .child(div().text_color(c).font_semibold().child(`${pct}%`)),
      )
      .child(
        div()
          .w_full()
          .h(6)
          .rounded(3)
          .bg(t.raised)
          .child(div().h_full().rounded(3).bg(c).w(`${Math.max(0, Math.min(100, pct))}%`)),
      )
      .child(div().text_size(10).text_color(t.dim).child(`${label} ${resetText(v.resets_at, withDay)}`));
  }

  render(_cx) {
    const t = theme();
    const u = this.usage;
    const err = u?.error || u?.stale;
    return v_flex()
      .id("root")
      .size_full()
      .bg(t.chrome)
      .px(12)
      .py(10)
      .gap(8)
      .overflow_y_scrollbar()
      .child(
        h_flex()
          .justify_between()
          .items_center()
          .child(div().text_size(12).font_semibold().text_color(t.foreground).child("Claude usage"))
          .child(
            div()
              .id("cu-refresh")
              .text_size(11)
              .px(4)
              .rounded(4)
              .text_color(this.loading ? t.accent : t.muted)
              .hover((s) => s.bg(t.hover))
              .child(this.loading ? "···" : "↻")
              .on_click((_e, cx) => this.load(cx)),
          ),
      )
      .when(!!err, (el) => el.child(div().text_size(10).text_color(t.blocked).child(`⚠ ${err}`)))
      .child(this.row(t, "Session", u?.five_hour, false))
      .child(this.row(t, "Weekly", u?.seven_day, true));
  }
}
