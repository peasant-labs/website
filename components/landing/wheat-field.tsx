"use client";

import { useOnScreen, useReducedMotion } from "@/components/landing/use-motion";
import { useEffect, useRef } from "react";

/** one character cell, in CSS pixels: small, so the field reads as far away */
const CELL = { x: 6, y: 11 } as const;
const TYPE = "11px";
/** the space between two stalks of the front row, and of the row behind it */
const GAP = { near: 60, far: 46 } as const;
/** how strongly each row is drawn: a ground behind the film, never beside it in weight */
const STRENGTH = { near: 0.5, far: 0.5, ripe: 0.7 } as const;
/** how far the wind moves a stalk's top, in pixels */
const WIND = { near: 3.5, far: 2 } as const;
/** how fast the wind passes: one slow sway, no more, before it dies down */
const GUST = 0.9;
/** how far a stalk's top leans toward the cursor at most, in pixels; the row behind leans less, so the field has depth */
const LEAN = { near: 7, far: 3 } as const;
/** how far from the cursor a stalk still feels it, in pixels */
const REACH = 520;
/** how long the field takes to notice the cursor has moved, and then a stalk to follow it most of the way: slow, so no stalk springs */
const NOTICE_MS = 420;
const FOLLOW_MS = 620;
/** how long the field takes to stand up, once */
const GROW_MS = 2600;
/** when the wind has died down: under five seconds, so nothing moves on its own beside the words for longer */
const STILL_MS = 4800;
/** the fence: how far apart its posts stand, and how high its posts and two rails are, as shares of the picture's height */
const FENCE = { gap: 84, post: 0.52, rails: [0.2, 0.4] } as const;

type Stalk = { x: number; height: number; ear: number; phase: number; ripe: boolean; lean: number };

/* the same field on every visit: a small fixed sequence in place of chance */
function sequence(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

/** Stalks across one row: tall enough for their heads to show over the film, a little taller at the sides. */
function plant(width: number, height: number, gap: number, seed: number, scale: number): Stalk[] {
  const next = sequence(seed);
  const stalks: Stalk[] = [];
  for (let x = gap / 2; x < width; x += gap) {
    const at = x + (next() - 0.5) * gap * 0.5;
    const side = Math.min(1, Math.abs(at - width / 2) / Math.min(width / 2, 720));
    const tall = 0.9 + 0.04 * side * side + (next() - 0.5) * 0.1;
    stalks.push({ x: at, height: height * tall * scale, ear: 5 + Math.floor(next() * 3), phase: next() * 6.28, ripe: false, lean: 0 });
  }
  return stalks;
}

/** where the cursor wants a stalk's top: toward it, most at half its reach, and hardly at all beyond it */
function pull(stalk: Stalk, cursor: number | null, most: number) {
  if (cursor === null) return 0;
  const away = (cursor - stalk.x) / REACH;
  // 3.3 brings the curve's highest point to `most`
  return most * 3.3 * away * Math.exp(-2 * away * away);
}

/** `wind` is how far a stalk's top moves on its own, in pixels; without it each keeps its own slight lean */
function drawStalk(pen: CanvasRenderingContext2D, stalk: Stalk, ground: number, grown: number, seconds: number, wind: number) {
  const rows = Math.round((stalk.height * grown) / CELL.y);
  const lean = Math.sin(stalk.phase) * 5 + stalk.lean;
  const gust = Math.sin(seconds * GUST - stalk.x * 0.003);
  const at = (row: number) => {
    const up = row / Math.max(1, stalk.height / CELL.y);
    return stalk.x + (lean + gust * wind) * up * up;
  };
  const neck = rows - stalk.ear;
  for (let row = 0; row < rows; row += 1) {
    const x = at(row);
    const y = ground - row * CELL.y;
    if (row < neck) {
      pen.fillText("|", x, y);
      continue;
    }
    pen.fillText(row === rows - 1 ? "'" : "|", x, y);
    if (row === rows - 1) continue;
    pen.fillText("\\", x - CELL.x, y);
    pen.fillText("/", x + CELL.x, y);
  }
}

/** Posts and two rails in front of the wheat, from edge to edge. */
function drawFence(pen: CanvasRenderingContext2D, width: number, height: number) {
  const top = Math.round((height * FENCE.post) / CELL.y);
  for (const rail of FENCE.rails) {
    const y = height - Math.round((height * rail) / CELL.y) * CELL.y;
    for (let x = CELL.x / 2; x < width; x += CELL.x) pen.fillText("=", x, y);
  }
  // whole gaps, so the first and the last post stand at the same distance from the edges
  const posts = Math.max(2, Math.round(width / FENCE.gap));
  for (let index = 0; index < posts; index += 1) {
    const x = (width * (index + 0.5)) / posts;
    for (let row = 0; row < top; row += 1) pen.fillText("H", x, height - row * CELL.y);
  }
}

/**
 * A field of wheat drawn in characters, far off. It stands up once when it is
 * first seen, a light wind passes through it, and then it moves only with the
 * reader's own cursor over its section: stalks lean toward it and come back
 * when it leaves. It says nothing the words beside it do not, so it is hidden
 * from a screen reader. Reduced motion gets the still field at once.
 *
 * `ripe` says where its ripe stalks stand, as shares of its width. A `fenced`
 * field stands behind a fence, and does not come to the cursor.
 */
export function WheatField({ className, ripe, fenced = false }: { className: string; ripe: readonly number[]; fenced?: boolean }) {
  const place = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(place);
  const since = useRef<number | null>(null);
  // one string, so that a list written in place does not plant the field again
  const ripeAt = ripe.join(" ");

  useEffect(() => {
    const board = canvas.current;
    const pen = board?.getContext("2d");
    const ground = place.current?.closest("section, footer");
    if (!board || !pen || !(ground instanceof HTMLElement)) return;
    let width = 0;
    let height = 0;
    let near: Stalk[] = [];
    let far: Stalk[] = [];
    let colors = { near: "", far: "", ripe: "", fence: "" };
    let cursor: number | null = null;
    // where the field takes the cursor to be: it glides after the real one
    let felt = 0;
    let frame = 0;
    let last = 0;

    const draw = (now: number) => {
      const age = reduced ? STILL_MS : since.current === null ? 0 : Math.min(STILL_MS, now - since.current);
      const grown = 1 - Math.pow(1 - Math.min(1, age / GROW_MS), 4);
      const seconds = age / 1000;
      const wind = Math.pow(1 - age / STILL_MS, 1.5);
      pen.clearRect(0, 0, width, height);
      pen.fillStyle = colors.far;
      pen.globalAlpha = STRENGTH.far;
      for (const stalk of far) drawStalk(pen, stalk, height, grown, seconds, WIND.far * wind);
      for (const stalk of near) {
        pen.fillStyle = stalk.ripe ? colors.ripe : colors.near;
        pen.globalAlpha = stalk.ripe ? STRENGTH.ripe : STRENGTH.near;
        drawStalk(pen, stalk, height, grown, seconds, WIND.near * wind);
      }
      if (fenced) {
        pen.fillStyle = colors.fence;
        pen.globalAlpha = 1;
        drawFence(pen, width, height);
      }
    };
    /** Every stalk a step nearer to where the cursor wants it; true while one still has some way to go. */
    const follow = (elapsed: number) => {
      const step = 1 - Math.exp(-elapsed / FOLLOW_MS);
      let going = false;
      if (cursor !== null) {
        felt += (cursor - felt) * (1 - Math.exp(-elapsed / NOTICE_MS));
        if (Math.abs(cursor - felt) > 1) going = true;
        else felt = cursor;
      }
      for (const [row, most] of [[near, LEAN.near], [far, LEAN.far]] as const) {
        for (const stalk of row) {
          const left = pull(stalk, cursor === null ? null : felt, most) - stalk.lean;
          if (Math.abs(left) < 0.05) { stalk.lean += left; continue; }
          stalk.lean += left * step;
          going = true;
        }
      }
      return going;
    };
    const measure = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = board.clientWidth;
      height = board.clientHeight;
      board.width = Math.round(width * ratio);
      board.height = Math.round(height * ratio);
      const style = getComputedStyle(board);
      // the tokens themselves: `color` would still hold the old theme's ink while the page fades to the new one
      const token = (name: string) => style.getPropertyValue(name).trim();
      colors = { near: token("--field-near"), far: token("--field-far"), ripe: token("--field-ripe"), fence: token("--field-fence") };
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.font = `${style.fontWeight} ${TYPE} ${style.fontFamily}`;
      pen.textAlign = "center";
      far = plant(width, height, GAP.far, 11, 0.82);
      near = plant(width, height, GAP.near, 29, 1);
      for (const share of ripeAt ? ripeAt.split(" ").map(Number) : []) {
        const stalk = near.reduce((best, each) => (Math.abs(each.x - width * share) < Math.abs(best.x - width * share) ? each : best), near[0]!);
        stalk.ripe = true;
        stalk.height = height * 0.94;
        stalk.ear = 7;
      }
      draw(performance.now());
    };
    const tick = (now: number) => {
      // a frame after a pause counts as one frame, so nothing jumps
      const going = follow(Math.min(50, now - last));
      last = now;
      draw(now);
      if (!going && since.current !== null && now - since.current >= STILL_MS) {
        frame = 0;
        board.dataset.field = "still";
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      if (frame) return;
      board.dataset.field = "moving";
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const moved = (event: PointerEvent) => {
      // a finger scrolls the page; only a cursor rests over the field
      if (event.pointerType !== "mouse") return;
      const at = event.clientX - board.getBoundingClientRect().left;
      if (cursor === null) felt = at;
      cursor = at;
      run();
    };
    const gone = () => {
      if (cursor === null) return;
      cursor = null;
      run();
    };

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(board);
    const themed = new MutationObserver(measure);
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.fonts?.ready.then(measure).catch(() => {});
    if (reduced) board.dataset.field = "still";
    else if (onScreen) {
      since.current ??= performance.now();
      if (performance.now() - since.current < STILL_MS) run();
      if (!fenced) {
        ground.addEventListener("pointermove", moved, { passive: true });
        ground.addEventListener("pointerleave", gone);
      }
    }
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      themed.disconnect();
      ground.removeEventListener("pointermove", moved);
      ground.removeEventListener("pointerleave", gone);
    };
  }, [reduced, onScreen, ripeAt, fenced]);

  return (
    <div ref={place} className={`wheat ${className}`} aria-hidden="true">
      <canvas ref={canvas} className="wheat-board" data-field="moving" />
    </div>
  );
}
