import { HtmlBasePlugin } from "@11ty/eleventy";
import { existsSync } from "node:fs";

const OLD_UPLOADS = "https://www.wppachicago.org";
const asDate = (d) => (d instanceof Date ? d : new Date(d + "T00:00:00Z"));
const fmt = (d, o) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(asDate(d));

export default function (cfg) {
  cfg.addPlugin(HtmlBasePlugin);
  cfg.addPassthroughCopy({ static: "/" });

  cfg.addFilter("longDate", (d) => fmt(d, { month: "long", day: "numeric", year: "numeric" }));
  cfg.addFilter("dateRange", (d, e) => {
    if (!e) return fmt(d, { month: "long", day: "numeric", year: "numeric" });
    const same = d.slice(0, 7) === e.slice(0, 7);
    return `${fmt(d, { month: "long", day: "numeric" })}–${fmt(e, same ? { day: "numeric" } : { month: "long", day: "numeric" })}, ${e.slice(0, 4)}`;
  });
  cfg.addFilter("weekday", (d) => fmt(d, { weekday: "long" }));
  cfg.addFilter("mon", (d) => fmt(d, { month: "short" }));
  cfg.addFilter("day", (d) => fmt(d, { day: "numeric" }));
  cfg.addFilter("upcoming", (list, today, n = 99) => list.filter((x) => (x.end || x.date) >= today).slice(0, n));
  cfg.addFilter("phase", (r, today) => r.phases.find((p) => p.from <= today && today <= p.to) || { ...r.closed, open: false });
  cfg.addFilter("inGroup", (list, g) => list.filter((x) => x.group === g));
  cfg.addFilter("groups", (list) => [...new Set(list.map((x) => x.group))]);
  cfg.addFilter("pct", (t) => {
    const gp = t.wins + t.losses + t.ties;
    return gp ? ((100 * t.wins) / gp).toFixed(1) + "%" : "0.0%";
  });

  // Until `npm run fetch-files` has copied the PDFs into static/, link to the old site's copies.
  cfg.addTransform("pdf-fallback", function (html) {
    if (!(this.page.outputPath || "").endsWith(".html")) return html;
    return html.replace(/href="(?:[^"]*?)(\/wp-content\/uploads\/[^"]+)"/g, (m, p) =>
      existsSync("static" + p) ? m : `href="${OLD_UPLOADS}${p}"`);
  });

  return {
    dir: { input: "content", includes: "_includes", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    pathPrefix: process.env.PATH_PREFIX || "/",
  };
}
