const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const ago = (iso) => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} hours ago` : `${Math.round(m / 1440)} days ago`; };
const time = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const get = (f) => fetch(`${f}?${Date.now()}`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
async function draw() {
  let targets, h, incidents;
  try { [targets, h, incidents] = await Promise.all([get("targets.json"), get("history.json"), get("incidents.json")]); }
  catch { $("head").textContent = "The last check could not be read"; $("sub").textContent = "Reload the page in a minute."; return; }
  const down = targets.filter((t) => h.checks[t.key] && !h.checks[t.key].ok), stale = Date.now() - Date.parse(h.at) > 3600_000;
  $("head").textContent = stale ? "No recent check" : down.length ? `${down.map((t) => t.name).join(", ")}: not answering` : "Everything answers";
  $("head").className = down.length && !stale ? "bad" : "";
  $("sub").textContent = stale ? `The last check was ${ago(h.at)}, so this page cannot say how things are now.` : `Checked ${ago(h.at)}.`;
  $("list").replaceChildren(...targets.filter((t) => h.checks[t.key]).map((t) => {
    const c = h.checks[t.key], li = el("li"), row = el("div", "row"), name = el("div", "", t.name), bars = el("div", "bars");
    name.append(el("small", "", t.about)); row.append(name, el("span", `state ${c.ok ? "ok" : "bad"}`, c.ok ? `Answers, ${c.ms} ms` : c.why));
    let good = 0, all = 0;
    for (let i = 89; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10), v = c.days[d], b = el("i");
      if (v) { good += v[0]; all += v[1]; b.className = v[0] === v[1] ? "ok" : v[0] / v[1] > 0.95 ? "warn" : "bad"; }
      b.title = v ? `${d}: ${v[0]} of ${v[1]} checks answered` : `${d}: not checked`;
      bars.append(b);
    }
    const n = Object.keys(c.days).length, foot = el("div", "legend");
    bars.setAttribute("role", "img"); bars.setAttribute("aria-label", `${t.name}: ${good} of ${all} checks answered in ${n} days`);
    foot.append(el("span", "", n > 1 ? `${n} days` : "Since today"), el("span", "", all ? `${(Math.floor((good / all) * 10000) / 100).toString()}% of ${all.toLocaleString()} checks answered` : ""));
    li.append(row, bars, foot); return li;
  }));
  const seen = targets.flatMap((t) => (h.checks[t.key]?.outages || []).map((o) => ({ at: o.from, title: `${t.name}: ${o.why}`, text: o.to ? `${time(o.from)} to ${time(o.to)}` : `Since ${time(o.from)}, not over yet` })));
  const all = [...incidents, ...seen].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30);
  $("incidents").replaceChildren(...(all.length ? all.map((i) => { const d = el("div"); d.append(el("b", "", i.title), el("p", "", i.text)); return d; }) : [el("p", "", "None since checks began on this page.")]));
}
draw(); setInterval(draw, 120_000);
