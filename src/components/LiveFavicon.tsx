"use client";

import { useEffect } from "react";

// 16x16 pixel art. "#" = blue, "w" = white, "." = transparent.
const HAIR = [
  ".......#........",
  "..#...##...#....",
  "..##.###..##....",
  "..#########.##..",
  "#.#############.",
  "###############.",
  ".###############",
];
const BLANK = ".##############.";
const CHIN = "..############..";

const face = (eyes: string[], mouth: string[]) => [
  ...HAIR,
  ...eyes,
  ...mouth,
  CHIN,
];

const PROMPT_EYES = [
  ".#ww########ww#.",
  ".##ww######ww##.",
  ".###ww####ww###.",
  ".##ww######ww##.",
  ".#ww########ww#.",
];
const ASLEEP_EYES = [BLANK, BLANK, ".#wwww####wwww#.", BLANK, BLANK];
const STARTLED_EYES = [
  ".##www####www##.",
  ".##w#w####w#w##.",
  ".##w#w####w#w##.",
  ".##www####www##.",
  BLANK,
];
const CURSOR = [BLANK, ".#####wwww#####.", BLANK];
const NO_CURSOR = [BLANK, BLANK, BLANK];
const SNORE = [BLANK, ".######ww######.", BLANK];
const GASP = [".######ww######.", ".######ww######.", BLANK];

const FRAMES = {
  cursorOn: face(PROMPT_EYES, CURSOR),
  cursorOff: face(PROMPT_EYES, NO_CURSOR),
  asleep: face(ASLEEP_EYES, NO_CURSOR),
  snoring: face(ASLEEP_EYES, SNORE),
  startled: face(STARTLED_EYES, GASP),
};

const SCALE = 4;

const draw = (rows: string[]) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16 * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  rows.forEach((row, y) =>
    [...row].forEach((pixel, x) => {
      if (pixel === ".") return;
      ctx.fillStyle = pixel === "w" ? "#ffffff" : "#3b82f6";
      ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
    })
  );
  return canvas.toDataURL("image/png");
};

/** >_< blinks its cursor, naps while the tab is hidden, startles on return. */
export default function LiveFavicon() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const links = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')
    );
    const originals = links.map((link) => ({
      href: link.getAttribute("href") ?? "",
      type: link.getAttribute("type") ?? "",
    }));
    const icons = Object.fromEntries(
      Object.entries(FRAMES).map(([name, rows]) => [name, draw(rows)])
    ) as Record<keyof typeof FRAMES, string>;
    if (!icons.cursorOn) return;

    const show = (name: keyof typeof FRAMES) =>
      links.forEach((link) => {
        link.type = "image/png";
        link.href = icons[name];
      });

    let timer: number | undefined;
    const alternate = (
      a: keyof typeof FRAMES,
      b: keyof typeof FRAMES,
      ms: number
    ) => {
      let first = true;
      const tick = () => {
        show(first ? a : b);
        first = !first;
        timer = window.setTimeout(tick, ms);
      };
      tick();
    };

    const awake = () => alternate("cursorOn", "cursorOff", 900);
    const onVisibilityChange = () => {
      window.clearTimeout(timer);
      if (document.hidden) {
        alternate("asleep", "snoring", 2000);
      } else {
        show("startled");
        timer = window.setTimeout(awake, 1200);
      }
    };

    if (document.hidden) onVisibilityChange();
    else awake();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      links.forEach((link, i) => {
        link.type = originals[i].type;
        link.href = originals[i].href;
      });
    };
  }, []);

  return null;
}
