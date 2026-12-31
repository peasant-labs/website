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
/** the least time between two drawings, for thirty a second on any screen: the field is too slow to show more, and a few ms spare lets a frame that comes early count */
const FRAME_MS = 1000 / 30 - 4;

const KIND = { far: 0, near: 1, ripe: 2 } as const;
type Kind = keyof typeof KIND;
/** what a stalk has in one row: its stem, its ear with an awn at each side, or its tip */
const SHAPE = { stem: 0, ear: 1, tip: 2 } as const;
/** a row with nothing of the stalk in it */
const NOTHING = 0x7fffffff;
/** a character lands on a quarter of a pixel, as the browser's own text does */
const QUARTERS = 4;
/** while the field moves, a character waits until it is more than this many quarters of a pixel from its place; at rest each stands exactly in it */
const SLACK = 1;

/** what a stalk has in one row, in one number: its place in quarters of a pixel, then its shape */
const cellOf = (place: number, shape: number) => place * 4 + shape;
const shapeOf = (cell: number) => cell & 3;
const placeOf = (cell: number) => cell >> 2;

/** `drawn` holds the cells the board shows of the stalk, from the ground up */
type Stalk = { x: number; height: number; ear: number; phase: number; kind: Kind; lean: number; drawn: Int32Array };

/* the same field on every visit: a small fixed sequence in place of chance */
function sequence(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

/** Stalks across one row: tall enough for their heads to show over the film, a little taller at the sides. */
function plant(width: number, height: number, kind: "near" | "far", seed: number, scale: number): Stalk[] {
  const gap = GAP[kind];
  const next = sequence(seed);
  const stalks: Stalk[] = [];
  for (let x = gap / 2; x < width; x += gap) {
    const at = x + (next() - 0.5) * gap * 0.5;
    const side = Math.min(1, Math.abs(at - width / 2) / Math.min(width / 2, 720));
    const tall = 0.9 + 0.04 * side * side + (next() - 0.5) * 0.1;
    const drawn = new Int32Array(Math.ceil(height / CELL.y) + 1);
    stalks.push({ x: at, height: height * tall * scale, ear: 5 + Math.floor(next() * 3), phase: next() * 6.28, kind, lean: 0, drawn });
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

/**
 * Every character of the field, ready to copy: one picture per kind, shape and
 * quarter of a pixel, each one row high. Copying a picture costs the browser
 * far less than writing a character, and the field has thousands.
 */
type Prints = { sheet: HTMLCanvasElement; ratio: number; half: number; width: number; height: number; aside: number; under: number };

function print(board: HTMLCanvasElement, ratio: number): Prints | null {
  const sheet = document.createElement("canvas");
  const pen = sheet.getContext("2d");
  if (!pen) return null;
  const style = getComputedStyle(board);
  const font = `${style.fontWeight} ${TYPE} ${style.fontFamily}`;
  // a pen takes its font smoothing from the page, and only while its canvas is in it
  const write = () => {
    board.after(sheet);
    pen.font = font;
    sheet.remove();
  };
  write();
  const bar = pen.measureText("|");
  const aside = Math.ceil(CELL.x * ratio);
  const width = aside * 2 + Math.ceil(bar.width * ratio) + 2;
  const height = Math.ceil(CELL.y * ratio);
  const under = Math.ceil(bar.actualBoundingBoxDescent * ratio);
  sheet.width = width * QUARTERS * 3;
  sheet.height = height * 9;
  // a new size gives the pen back its defaults
  write();
  // the tokens themselves: `color` would still hold the old theme's ink while the page fades to the new one
  const inks = { near: "--field-near", far: "--field-far", ripe: "--field-ripe" };
  for (const kind of ["far", "near", "ripe"] as const) {
    pen.fillStyle = style.getPropertyValue(inks[kind]).trim();
    pen.globalAlpha = STRENGTH[kind];
    for (const shape of [SHAPE.stem, SHAPE.ear, SHAPE.tip]) {
      for (let quarter = 0; quarter < QUARTERS; quarter += 1) {
        const left = (shape * QUARTERS + quarter) * width;
        const top = (KIND[kind] * 3 + shape) * height;
        pen.save();
        pen.beginPath();
        pen.rect(left, top, width, height);
        pen.clip();
        pen.setTransform(ratio, 0, 0, ratio, left + aside + 1 + quarter / QUARTERS, top + height - under);
        pen.fillText(shape === SHAPE.tip ? "'" : "|", 0, 0);
        // the end of the stem in the row below reaches a little way into this one
        pen.fillText("|", 0, CELL.y);
        if (shape === SHAPE.ear) {
          pen.fillText("\\", -CELL.x, 0);
          pen.fillText("/", CELL.x, 0);
        }
        pen.restore();
      }
    }
  }
  return { sheet, ratio, half: bar.width / 2, width, height, aside, under };
}

/** What a stalk has in a row. `rows` is how many it has grown, `bend` how far its top is from upright, in pixels. */
function cellAt(prints: Prints, stalk: Stalk, row: number, rows: number, bend: number) {
  if (row >= rows) return NOTHING;
  const up = (row * CELL.y) / Math.max(CELL.y, stalk.height);
  const place = Math.round((stalk.x - prints.half + bend * up * up) * prints.ratio * QUARTERS);
  const shape = row === rows - 1 ? SHAPE.tip : row < rows - stalk.ear ? SHAPE.stem : SHAPE.ear;
  return cellOf(place, shape);
}

/**
 * Draws the rows that changed since the last time, and nothing else. Most of a
 * stalk stands still while its top leans, so a frame touches a small part of
 * the board. Stalks that touch in a row are cleared and drawn together, the
 * ones behind first. `slack` is how far a character may be from its place
 * before it is drawn again, in quarters of a pixel.
 */
function drawField(pen: CanvasRenderingContext2D, prints: Prints, field: readonly Stalk[], ground: number, grown: number, seconds: number, wind: number, slack: number) {
  const { sheet, ratio, width, aside, under } = prints;
  const stalks = field.map((stalk) => {
    const gust = Math.sin(seconds * GUST - stalk.x * 0.003) * WIND[stalk.kind === "far" ? "far" : "near"] * wind;
    return { stalk, rows: Math.round((stalk.height * grown) / CELL.y), bend: Math.sin(stalk.phase) * 5 + stalk.lean + gust, cell: NOTHING };
  });
  const most = Math.max(0, ...field.map((stalk) => stalk.drawn.length));
  // the pixel a cell begins at; only an ear needs the room for its awns
  const inset = (cell: number) => (shapeOf(cell) === SHAPE.ear ? 0 : aside);
  const edge = (cell: number) => Math.floor(placeOf(cell) / QUARTERS) - aside - 1;
  const begins = (cell: number) => edge(cell) + inset(cell);
  const ends = (cell: number) => edge(cell) + width - inset(cell);

  // every clearing goes before every drawing: the browser hands each kind on together
  const waiting: { x: number; y: number; from: number; top: number; wide: number; tall: number }[] = [];
  for (let row = 0; row < most; row += 1) {
    const bottom = Math.round((ground - row * CELL.y) * ratio) + under;
    const top = Math.round((ground - (row + 1) * CELL.y) * ratio) + under;
    let first = 0;
    let left = Infinity;
    let right = -Infinity;
    let stale = false;
    const finish = (end: number) => {
      if (stale) {
        pen.clearRect(left, top, right - left, bottom - top);
        for (const behind of [true, false]) {
          for (let each = first; each < end; each += 1) {
            const { stalk, cell } = stalks[each]!;
            if (cell === NOTHING || (stalk.kind === "far") !== behind) continue;
            const from = begins(cell);
            const wide = ends(cell) - from;
            const x = (shapeOf(cell) * QUARTERS + (placeOf(cell) & (QUARTERS - 1))) * width + inset(cell);
            const y = (KIND[stalk.kind] * 3 + shapeOf(cell) + 1) * prints.height - (bottom - top);
            waiting.push({ x, y, from, top, wide, tall: bottom - top });
          }
        }
      }
      first = end;
      left = Infinity;
      right = -Infinity;
      stale = false;
    };
    for (let each = 0; each < stalks.length; each += 1) {
      const next = stalks[each]!;
      const was = next.stalk.drawn[row] ?? NOTHING;
      let cell = cellAt(prints, next.stalk, row, next.rows, next.bend);
      if (was !== NOTHING && shapeOf(was) === shapeOf(cell) && Math.abs(placeOf(was) - placeOf(cell)) <= slack) cell = was;
      next.cell = cell;
      if (was === NOTHING && cell === NOTHING) continue;
      const begin = Math.min(was === NOTHING ? Infinity : begins(was), cell === NOTHING ? Infinity : begins(cell));
      if (begin >= right) finish(each);
      left = Math.min(left, begin);
      right = Math.max(right, was === NOTHING ? -Infinity : ends(was), cell === NOTHING ? -Infinity : ends(cell));
      if (was !== cell) stale = true;
      next.stalk.drawn[row] = cell;
    }
    finish(stalks.length);
  }
  for (const { x, y, from, top, wide, tall } of waiting) pen.drawImage(sheet, x, y, wide, tall, from, top, wide, tall);
}

/** Posts and two rails in front of the wheat, from edge to edge. */
/**
 * A field of wheat drawn in characters, far off. It stands up once when it is
 * first seen, a light wind passes through it, and then it moves only with the
 * reader's own cursor over its section: stalks lean toward it and come back
 * when it leaves. It says nothing the words beside it do not, so it is hidden
 * from a screen reader. Reduced motion gets the still field at once.
 *
 * `ripe` says where its ripe stalks stand, as shares of its width.
 */
export function WheatField({ className, ripe }: { className: string; ripe: readonly number[] }) {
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
    // every stalk, from left to right
    let field: Stalk[] = [];
    let ratio = 1;
    let prints: Prints | null = null;
    let cursor: number | null = null;
    // where the field takes the cursor to be: it glides after the real one
    let felt = 0;
    let frame = 0;
    let last = 0;

    const draw = (now: number, slack = 0) => {
      const age = reduced ? STILL_MS : since.current === null ? 0 : Math.min(STILL_MS, now - since.current);
      const grown = 1 - Math.pow(1 - Math.min(1, age / GROW_MS), 4);
      const seconds = age / 1000;
      const wind = Math.pow(1 - age / STILL_MS, 1.5);
      if (prints) drawField(pen, prints, field, height, grown, seconds, wind, slack);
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
      for (const stalk of field) {
        const left = pull(stalk, cursor === null ? null : felt, stalk.kind === "far" ? LEAN.far : LEAN.near) - stalk.lean;
        if (Math.abs(left) < 0.05) { stalk.lean += left; continue; }
        stalk.lean += left * step;
        going = true;
      }
      return going;
    };
    /** The whole field again, with fresh characters. */
    const reprint = () => {
      prints = print(board, ratio);
      pen.clearRect(0, 0, board.width, board.height);
      for (const stalk of field) stalk.drawn.fill(NOTHING);
      draw(performance.now());
    };
    const measure = () => {
      ratio = Math.min(2, window.devicePixelRatio || 1);
      width = board.clientWidth;
      height = board.clientHeight;
      board.width = Math.round(width * ratio);
      board.height = Math.round(height * ratio);
      const far = plant(width, height, "far", 11, 0.82);
      const near = plant(width, height, "near", 29, 1);
      for (const share of ripeAt ? ripeAt.split(" ").map(Number) : []) {
        // a field with no width has no stalk to ripen
        const [first] = near;
        if (!first) break;
        const stalk = near.reduce((best, each) => (Math.abs(each.x - width * share) < Math.abs(best.x - width * share) ? each : best), first);
        stalk.kind = "ripe";
        stalk.height = height * 0.94;
        stalk.ear = 7;
      }
      field = [...far, ...near].sort((one, other) => one.x - other.x);
      reprint();
    };
    const tick = (now: number) => {
      if (now - last < FRAME_MS) {
        frame = requestAnimationFrame(tick);
        return;
      }
      // a frame after a pause counts as one frame, so nothing jumps
      const going = follow(Math.min(50, now - last));
      last = now;
      const settled = !going && since.current !== null && now - since.current >= STILL_MS;
      draw(now, settled ? 0 : SLACK);
      if (settled) {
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
    // the characters are printed once, so print them again when their font arrives
    document.fonts?.addEventListener("loadingdone", reprint);
    if (reduced) board.dataset.field = "still";
    else if (onScreen) {
      since.current ??= performance.now();
      if (performance.now() - since.current < STILL_MS) run();
      ground.addEventListener("pointermove", moved, { passive: true });
      ground.addEventListener("pointerleave", gone);
    }
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      themed.disconnect();
      document.fonts?.removeEventListener("loadingdone", reprint);
      ground.removeEventListener("pointermove", moved);
      ground.removeEventListener("pointerleave", gone);
    };
  }, [reduced, onScreen, ripeAt]);

  return (
    <div ref={place} className={`wheat ${className}`} aria-hidden="true">
      <canvas ref={canvas} className="wheat-board" data-field="moving" />
    </div>
  );
}
