"use client";

import { useOnScreen, useReducedMotion } from "@/components/landing/use-motion";
import { artSrc } from "@/lib/art-src";
import { HERO } from "@/lib/landing";
import { PauseIcon, PlayIcon } from "@peasant-labs/fairtrade/icons";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** what the hero shows: the still, or the film running or holding its frame */
const FILM_STATE = { still: "still", playing: "playing", paused: "paused" } as const;
type FilmState = (typeof FILM_STATE)[keyof typeof FILM_STATE];

/* below this the film is at most a phone's width, where the small file is as sharp */
const SMALL = "(max-width: 47.99rem)";

/** True once the page has loaded and the reader did not ask to save data: the film never competes with the page. */
function useRoomForFilm() {
  const [room, setRoom] = useState(false);
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    const open = () => setRoom(true);
    if (document.readyState === "complete") {
      const soon = window.setTimeout(open, 0);
      return () => window.clearTimeout(soon);
    }
    window.addEventListener("load", open, { once: true });
    return () => window.removeEventListener("load", open);
  }, []);
  return room;
}

/**
 * The hero's film: a session opened in peasant, its key hidden, published and
 * shared with a collective.
 *
 * The page carries a still, the film's own first frame, in the film's place and
 * shape, so nothing waits and nothing moves. It does not fade in with the words
 * above it: a browser times the page by the largest thing it can already see,
 * and a still that arrives late hands that place to the film. The film is asked for once the
 * page has loaded and the still is on screen; it plays without sound, over and
 * over (its last frame leads into its first), and holds while nobody can see
 * it. One quiet button beside it stops it and starts it again, since it would
 * never stop by itself. Reduced motion, data saving and a film that cannot
 * play keep the still, with no button.
 *
 * It has no frame: it stands before the field of wheat on the page's own
 * colour, and its edges fade out, so no stalk shows through its middle; in the
 * light theme it turns to ink on paper (app/landing.css).
 */
export function HeroFilm() {
  const figure = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(figure);
  const room = useRoomForFilm();
  const [failed, setFailed] = useState(false);
  // the reader stopped it
  const [held, setHeld] = useState(false);
  const [state, setState] = useState<FilmState>(FILM_STATE.still);
  const wanted = room && !reduced && !failed;

  useEffect(() => {
    const film = video.current;
    if (!film || !wanted || held || !onScreen) return;
    if (!film.src) film.src = artSrc(window.matchMedia(SMALL).matches ? HERO.film.small : HERO.film.wide);
    // the attribute React leaves out of the markup; without it a browser refuses to start on its own
    film.muted = true;
    let left = false;
    film.play().catch(() => {
      // leaving the screen interrupts a start; anything else means this browser will not play it
      if (!left) setFailed(true);
    });
    return () => {
      left = true;
      film.pause();
    };
  }, [wanted, held, onScreen]);

  const { width, height } = HERO.film;
  return (
    <div className="lp-film-place">
      <figure
        ref={figure}
        className="lp-film"
        role="img"
        aria-label={HERO.film.label}
        data-film={wanted ? state : FILM_STATE.still}
      >
        <Image
          src={artSrc(HERO.film.still)}
          alt=""
          width={width}
          height={height}
          unoptimized
          loading="eager"
          className="lp-film-still"
        />
        <video
          ref={video}
          className="lp-film-video"
          width={width}
          height={height}
          muted
          loop
          playsInline
          disablePictureInPicture
          preload="none"
          tabIndex={-1}
          aria-hidden="true"
          onPlaying={() => setState(FILM_STATE.playing)}
          onPause={() => setState((now) => (now === FILM_STATE.playing ? FILM_STATE.paused : now))}
          onError={() => setFailed(true)}
        />
      </figure>
      {wanted && (
        <button type="button" className="lp-film-hold" aria-label={held ? HERO.film.play : HERO.film.pause} onClick={() => setHeld((now) => !now)}>
          {held ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
