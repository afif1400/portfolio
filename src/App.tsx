import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
// Fader UI, from src/fader (see the README there).
import { CopyButton } from "@/components/micro/copy-button";
import { MagneticButton } from "@/components/micro/magnetic-button";
import { RollingCounter } from "@/components/micro/rolling-counter";
import { SpotlightCard } from "@/components/micro/spotlight-card";
import { createToaster, ToastRegion } from "@/components/ui/toast";
import { Toggle } from "@/components/ui/toggle";
import { EASE_OUT, POPUP_BLUR, PRESS_SCALE, STAGGER_MS } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { SoundProvider, useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { popInSound } from "@/lib/sounds/pop-in";
import { successChimeSound } from "@/lib/sounds/success-chime";
import { toggleOnSound } from "@/lib/sounds/toggle-on";
// This site's own pieces.
import { CommandPalette, type PaletteCommand } from "./components/CommandPalette";
import { ArrowUpRight } from "./components/Icons";
import { Magnetic } from "./components/Magnetic";
import { ReleaseGate } from "./components/ReleaseGate";
import { Reveal } from "./components/Reveal";
import { StatusClock } from "./components/StatusClock";
import {
  EGG_TOTAL,
  contact,
  education,
  faderui,
  jobs,
  links,
  litevm,
  sections,
  site,
  smaller,
  tools,
  writing,
} from "./content";
import { readStored, writeStored } from "./lib/storage";
import { currentTheme, setTheme, type Theme } from "./lib/theme";

type EggId = "curious" | "gate" | "tutorial" | "console";

const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

declare global {
  interface Window {
    curious?: () => string;
  }
}

function storedEggs(): EggId[] {
  try {
    const parsed: unknown = JSON.parse(readStored("afif.eggs") ?? "[]");
    return Array.isArray(parsed) ? (parsed.filter((x) => typeof x === "string") as EggId[]) : [];
  } catch {
    return [];
  }
}

/** Site styling for Fader UI's small controls: the mono label look, as a pill. */
const PILL =
  "rounded-full border-line font-mono text-[11px] font-normal tracking-[0.08em] text-muted uppercase shadow-none hover:border-line-strong hover:text-fg";

/** Site styling for Fader UI's SpotlightCard. */
const CARD = "border-line p-6 shadow-none md:p-8";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** Holds the one sound switch. Fader UI's SoundProvider mutes every sound under it while it is off. */
export function App() {
  const [sound, setSound] = useState(() => readStored("afif.sound") === "on");

  const changeSound = useCallback((on: boolean) => {
    setSound(on);
    writeStored("afif.sound", on ? "on" : "off");
  }, []);

  return (
    <SoundProvider enabled={sound}>
      <Site sound={sound} onSoundChange={changeSound} />
    </SoundProvider>
  );
}

function Site({ sound, onSoundChange }: { sound: boolean; onSoundChange: (on: boolean) => void }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [toaster] = useState(() => createToaster({ duration: 3600 }));
  const [theme, setThemeState] = useState<Theme>(currentTheme);
  const [eggs, setEggs] = useState<EggId[]>(storedEggs);
  const [scrolled, setScrolled] = useState(false);

  const eggsRef = useRef(eggs);
  const curiousRef = useRef<HTMLButtonElement>(null);
  const { scrollY } = useScroll();
  const hover = useHoverCapable();

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 8));

  const playClick = useSound(clickSound);
  const playPopIn = useSound(popInSound);
  const playChime = useSound(successChimeSound);
  const playToggleOn = useSound(toggleOnSound);

  useEffect(() => () => toaster.dismiss(), [toaster]);

  // The provider takes a moment to unmute, so the "on" sound plays once it has.
  const wasOn = useRef(sound);
  useEffect(() => {
    if (sound && !wasOn.current) playToggleOn();
    wasOn.current = sound;
  }, [playToggleOn, sound]);

  /** One toast at a time, in Fader UI's Toast. */
  const say = useCallback(
    (title: string, description?: string) => {
      toaster.dismiss();
      toaster(title, { description });
    },
    [toaster],
  );

  /** Records an egg the first time it is found, and says something either way. */
  const findEgg = useCallback(
    (id: EggId, line: string) => {
      if (eggsRef.current.includes(id)) {
        say(line);
        return;
      }
      const next = [...eggsRef.current, id];
      eggsRef.current = next;
      setEggs(next);
      writeStored("afif.eggs", JSON.stringify(next));
      playChime();
      say(line, `Easter egg ${next.length} of ${EGG_TOTAL}`);
    },
    [playChime, say],
  );

  const flipTheme = useCallback((origin?: { x: number; y: number }) => {
    const next: Theme = currentTheme() === "bone" ? "charcoal" : "bone";
    setTheme(next, origin);
    setThemeState(next);
    return next;
  }, []);

  const curious = useCallback(() => {
    const rect = curiousRef.current?.getBoundingClientRect();
    const onScreen = rect && rect.bottom > 0 && rect.top < window.innerHeight;
    flipTheme(onScreen ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined);
    findEgg("curious", "Just be curious.");
  }, [findEgg, flipTheme]);

  const openGate = useCallback(() => {
    setPaletteOpen(false);
    setGateOpen(true);
    findEgg("gate", "Nothing ships without the gate.");
  }, [findEgg]);

  const closeGate = useCallback(() => setGateOpen(false), []);

  const openPalette = useCallback(() => {
    playPopIn();
    setPaletteOpen(true);
  }, [playPopIn]);

  const paletteOpenRef = useRef(paletteOpen);
  paletteOpenRef.current = paletteOpen;

  // Keyboard: Cmd or Ctrl + K, the Konami code, and the word "curious".
  useEffect(() => {
    let letters = "";
    let keys: string[] = [];
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (paletteOpenRef.current) setPaletteOpen(false);
        else openPalette();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      keys = [...keys, key].slice(-KONAMI.length);
      if (keys.join() === KONAMI.join()) {
        keys = [];
        openGate();
        return;
      }
      if (event.key.length === 1) {
        letters = (letters + key).slice(-"curious".length);
        if (letters === "curious") {
          letters = "";
          curious();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [curious, openGate, openPalette]);

  // Fader UI's click on every link and button that has no sound of its own, when sounds are on.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const el = (event.target as HTMLElement | null)?.closest?.("a,button");
      if (el && !el.closest('[data-sound="none"]')) playClick();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [playClick]);

  // A note for anyone who opens the console.
  useEffect(() => {
    window.curious = () => {
      findEgg("console", "You read the console. Good instinct.");
      return "Just be curious.";
    };
    console.log(
      "%cJust be curious.%c\nYou opened the console, so you already are. Run curious() and see what happens.",
      "font: 600 18px system-ui, sans-serif",
      "font: 12px ui-monospace, monospace",
    );
    return () => {
      delete window.curious;
    };
  }, [findEgg]);

  const goTo = useCallback((id: string) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, []);

  const commands = useMemo<PaletteCommand[]>(
    () => [
      ...sections.map((s) => ({
        id: `go-${s.id}`,
        label: s.label,
        group: "Go to",
        keywords: [s.id],
        run: () => goTo(s.id),
      })),
      { id: "open-x", label: "X", group: "Open", keywords: ["twitter", "afif1400"], href: links.x },
      { id: "open-linkedin", label: "LinkedIn", group: "Open", href: links.linkedin },
      { id: "open-github", label: "GitHub", group: "Open", keywords: ["code", "repos"], href: links.github },
      {
        id: "theme",
        label: theme === "bone" ? "Switch to charcoal" : "Switch to bone",
        group: "Page",
        keywords: ["theme", "dark", "light", "color"],
        run: () => flipTheme(),
      },
      {
        id: "sound",
        label: sound ? "Turn sounds off" : "Turn sounds on",
        group: "Page",
        keywords: ["audio", "mute"],
        run: () => onSoundChange(!sound),
      },
      { id: "egg-curious", label: "Just be curious", group: "Found", hidden: true, keywords: ["curious"], run: curious },
      {
        id: "egg-tutorial",
        label: "Start the tutorial",
        group: "Found",
        hidden: true,
        keywords: ["tutorial", "course"],
        run: () => findEgg("tutorial", "No tutorial here. Build something and ship it."),
      },
      {
        id: "egg-gate",
        label: "Run the release gate",
        group: "Found",
        hidden: true,
        keywords: ["release", "deploy", "ship", "konami"],
        run: openGate,
      },
    ],
    [curious, findEgg, flipTheme, goTo, onSoundChange, openGate, sound, theme],
  );

  return (
    <>
      <a
        href="#work"
        className="label sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to work
      </a>

      <header
        className={`sticky top-0 z-40 border-b bg-bg/80 backdrop-blur-md transition-colors duration-300 ${scrolled ? "border-line" : "border-transparent"}`}
      >
        <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between gap-4 px-5 md:px-8">
          <a href="#top" className="font-mono text-[13px] font-medium tracking-tight" aria-label={`${site.name}, back to top`}>
            {site.name}
          </a>
          <div className="flex items-center gap-2 sm:gap-4">
            <StatusClock />
            <MagneticButton
              variant="outline"
              size="sm"
              strength={5}
              data-sound="none"
              onClick={openPalette}
              aria-label="Open the command palette"
              className={`${PILL} bg-transparent hover:bg-transparent`}
            >
              {!hover ? "Menu" : isMac ? "⌘K" : "Ctrl K"}
            </MagneticButton>
            <SoundToggle on={sound} onChange={onSoundChange} />
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1080px] px-5 md:px-8">
        <section className="pt-20 pb-20 md:pt-32 md:pb-28" aria-label="Introduction">
          <h1 className="max-w-[18ch] font-display text-[length:clamp(2.7rem,7.6vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.035em] text-balance">
            {site.headline.split(" ").map((word, i) => (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ opacity: 0, y: 22, filter: `blur(${POPUP_BLUR}px)` }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.08 + (i * STAGGER_MS * 2) / 1000 }}
              >
                {word}
                {" "}
              </motion.span>
            ))}
          </h1>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.55 }}
          >
            <p className="mt-9 max-w-[30rem] text-[1.45rem] leading-snug text-muted italic md:text-[1.6rem]">{site.sub}</p>
            <p className="mt-2 text-[1.45rem] leading-snug italic md:text-[1.6rem]">
              Just be <CuriousWord buttonRef={curiousRef} onPress={curious} />.
            </p>
            <ul className="mt-12 flex flex-wrap gap-x-7 gap-y-3">
              {contact.map((item) => (
                <li key={item.name}>
                  <ExternalLink href={item.href} className="label hover:text-fg">
                    {item.name}
                  </ExternalLink>
                </li>
              ))}
            </ul>
          </motion.div>
        </section>

        <Section id="work" index="01" label="Work">
          <div className="space-y-16">
            {jobs.map((job) => (
              <Reveal key={job.company}>
                <article>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h3 className="font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em]">{job.company}</h3>
                    <p className="label">
                      {job.dates} · {job.place}
                    </p>
                  </div>
                  <p className="label mt-1.5">{job.role}</p>
                  {job.lead && <p className="mt-6 max-w-[36rem] text-[1.3rem] leading-snug italic">{job.lead}</p>}
                  <dl className="mt-7">
                    {job.rows.map((row) => (
                      <div
                        key={row.key}
                        className="group grid grid-cols-[76px_1fr] gap-4 border-t border-line py-3.5 sm:grid-cols-[104px_1fr]"
                      >
                        <dt className="label pt-[0.3rem] transition-[color,translate] duration-300 ease-fader-out group-hover:translate-x-1 group-hover:text-accent">
                          {row.key}
                        </dt>
                        <dd className="max-w-[34rem]">{row.text}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              </Reveal>
            ))}

            <Reveal>
              <div className="grid gap-10 sm:grid-cols-2">
                <div>
                  <h3 className="label">Education</h3>
                  <p className="mt-3">{education.school}</p>
                  <p className="text-muted">{education.degree}</p>
                  <p className="label mt-2">{education.dates}</p>
                </div>
                <div>
                  <h3 className="label">Tools</h3>
                  <dl className="mt-3 space-y-1.5">
                    {tools.map((group) => (
                      <div key={group.key} className="grid grid-cols-[88px_1fr] gap-3">
                        <dt className="label pt-[0.3rem]">{group.key}</dt>
                        <dd>{group.items}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </Reveal>
          </div>
        </Section>

        <Section id="projects" index="02" label="Projects">
          <div className="space-y-4">
            <Reveal>
              <SpotlightCard className={CARD}>
                <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
                  <div className="flex flex-col">
                    <p className="label">{faderui.meta}</p>
                    <h3 className="mt-3 font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em]">
                      {faderui.name}
                    </h3>
                    <p className="mt-2 max-w-[20rem] text-[1.2rem] leading-snug italic">{faderui.tagline}</p>
                    <p className="mt-4 max-w-[20rem] text-[0.95rem] leading-snug text-muted">{faderui.note}</p>
                    <div className="mt-auto flex gap-6 pt-8">
                      <ExternalLink href={faderui.docs} className="label text-fg">
                        Docs
                      </ExternalLink>
                      <ExternalLink href={faderui.repo} className="label text-fg">
                        GitHub
                      </ExternalLink>
                    </div>
                  </div>
                  <div>
                    <CountOnView
                      value={faderui.total}
                      className="font-display text-[5.5rem] font-semibold tracking-[-0.04em]"
                    />
                    <p className="mt-3 max-w-[22rem] leading-snug">{faderui.totalLabel}</p>
                    <p className="label mt-5">{faderui.breakdown.join(" · ")}</p>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>

            <Reveal>
              <SpotlightCard className={CARD}>
                <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
                  <div className="flex flex-col">
                    <p className="label">{litevm.meta}</p>
                    <h3 className="mt-3 font-display text-[2rem] leading-tight font-semibold tracking-[-0.02em]">
                      {litevm.name}
                    </h3>
                    <p className="mt-2 max-w-[20rem] text-[1.2rem] leading-snug italic">{litevm.tagline}</p>
                    <div className="mt-auto flex gap-6 pt-8">
                      <ExternalLink href={litevm.repo} className="label text-fg">
                        GitHub
                      </ExternalLink>
                    </div>
                  </div>
                  <div>
                    <ol className="flex flex-wrap items-center gap-2 font-mono text-xs" aria-label="How it works">
                      {litevm.flow.map((step, i) => (
                        <li key={step} className="flex items-center gap-2">
                          {i > 0 && (
                            <span aria-hidden className="text-accent">
                              →
                            </span>
                          )}
                          <span className="rounded-md border border-line px-2.5 py-1.5 whitespace-nowrap">{step}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="mt-6 max-w-[22rem] leading-snug">{litevm.body}</p>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>
          </div>

          <Reveal>
            <ul className="mt-10">
              {smaller.map((item) => (
                <li
                  key={item.name}
                  className="group grid grid-cols-[76px_1fr_auto] items-baseline gap-4 border-t border-line py-3.5 sm:grid-cols-[104px_1fr_auto]"
                >
                  <span className="font-mono text-[13px] transition-[color,translate] duration-300 ease-fader-out group-hover:translate-x-1 group-hover:text-accent">
                    {item.name}
                  </span>
                  <span className="max-w-[34rem]">{item.text}</span>
                  {item.href ? (
                    <ExternalLink href={item.href} className="label hover:text-fg">
                      GitHub
                    </ExternalLink>
                  ) : (
                    <span />
                  )}
                </li>
              ))}
            </ul>
          </Reveal>
        </Section>

        <Section id="writing" index="03" label="Writing">
          <Reveal>
            <p className="max-w-[34rem] text-[1.3rem] leading-snug italic">{writing.lead}</p>
          </Reveal>
          <Reveal>
            <ol className="mt-9">
              {writing.pillars.map((pillar, i) => (
                <li key={pillar} className="group flex items-baseline gap-5 border-t border-line py-4">
                  <span className="label w-6 transition-colors duration-300 group-hover:text-accent">0{i + 1}</span>
                  <span className="font-display text-[1.45rem] leading-tight font-medium tracking-[-0.015em] transition-[translate] duration-500 ease-fader-out group-hover:translate-x-1.5 md:text-[1.7rem]">
                    {pillar}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-8">
              <ExternalLink href={links.x} className="label text-fg">
                Follow along on X
              </ExternalLink>
            </p>
          </Reveal>
        </Section>

        <Section id="contact" index="04" label="Contact">
          <Reveal>
            <ul>
              {contact.map((item) => (
                <li key={item.name} className="border-t border-line first:border-t-0">
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-baseline justify-between gap-6 py-4"
                  >
                    <span className="flex items-baseline gap-5">
                      <span className="label w-16">{item.name}</span>
                      <span className="font-display text-[1.6rem] leading-tight font-medium tracking-[-0.015em] md:text-[2rem]">
                        <span className="draw">{item.value}</span>
                      </span>
                    </span>
                    <Magnetic>
                      <ArrowUpRight
                        width={18}
                        height={18}
                        className="text-muted transition-[color,translate] duration-300 ease-fader-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                      />
                    </Magnetic>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <CopyButton
                value={site.handle}
                size="sm"
                sound
                data-sound="none"
                labels={{ copied: `Copied ${site.handle}` }}
                className={`${PILL} bg-transparent hover:bg-transparent`}
              >
                Copy {site.handle}
              </CopyButton>
            </div>
          </Reveal>
        </Section>
      </main>

      <footer className="mx-auto max-w-[1080px] px-5 pb-10 md:px-8">
        <div className="label flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-6">
          <span>
            © {new Date().getFullYear()} {site.name}
          </span>
          <span className="inline-flex items-center gap-3" title="Easter eggs found">
            <span className="inline-flex gap-1.5" aria-hidden>
              {Array.from({ length: EGG_TOTAL }, (_, i) => (
                <motion.span
                  key={i}
                  className={`h-1.5 w-1.5 rounded-full border transition-colors duration-500 ${i < eggs.length ? "border-accent bg-accent" : "border-line-strong"}`}
                  animate={{ scale: i < eggs.length ? [1, 1.8, 1] : 1 }}
                  transition={{ duration: 0.5, ease: EASE_OUT }}
                />
              ))}
            </span>
            <span>
              {eggs.length}/{EGG_TOTAL} Easter eggs found
            </span>
          </span>
        </div>
      </footer>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={commands} sound={sound} />
      <ReleaseGate open={gateOpen} onClose={closeGate} />
      <ToastRegion
        toaster={toaster}
        maxVisible={1}
        className="right-auto left-1/2 w-[min(calc(100vw-2rem),21rem)] -translate-x-1/2 font-mono"
      />
    </>
  );
}

function Section({ id, index, label, children }: { id: string; index: string; label: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-label`}
      className="grid gap-x-10 gap-y-8 border-t border-line py-16 md:grid-cols-[150px_minmax(0,1fr)] md:py-24"
    >
      <h2 id={`${id}-label`} className="label md:sticky md:top-24 md:self-start">
        <span className="text-accent">{index}</span>
        <span className="mx-2 opacity-50">/</span>
        {label}
      </h2>
      <div>{children}</div>
    </section>
  );
}

function ExternalLink({ href, className = "", children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`group/link inline-flex items-center gap-1.5 transition-colors duration-200 ${className}`}
    >
      <span className="draw">{children}</span>
      <Magnetic strength={4}>
        <ArrowUpRight
          width={12}
          height={12}
          className="transition-[translate] duration-300 ease-fader-out group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
        />
      </Magnetic>
    </a>
  );
}

/** The word "curious" in the intro. Its letters lift on hover, and pressing it is an Easter egg. */
function CuriousWord({
  buttonRef,
  onPress,
}: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  onPress: () => void;
}) {
  return (
    <motion.button
      ref={buttonRef}
      type="button"
      data-sound="none"
      onClick={onPress}
      aria-label="curious (switches the color theme)"
      initial="rest"
      whileHover="wave"
      whileTap={{ scale: PRESS_SCALE }}
      className="cursor-pointer italic"
    >
      {"curious".split("").map((letter, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="inline-block"
          variants={{
            rest: { y: 0 },
            wave: { y: [0, -5, 0], transition: { duration: 0.45, ease: EASE_OUT, delay: (i * STAGGER_MS) / 1000 } },
          }}
        >
          {letter}
        </motion.span>
      ))}
    </motion.button>
  );
}

/** Shows the number once, rolling up from zero in Fader UI's RollingCounter when it scrolls into view. */
function CountOnView({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  // Zeros first, so every digit column rolls and not only the last one.
  const width = String(value).length;
  return (
    <span ref={ref} className="inline-flex">
      <RollingCounter
        value={seen ? value : 0}
        format={(n) => String(n).padStart(width, "0")}
        aria-label={String(value)}
        className={className}
      />
    </span>
  );
}

/** The sound switch, on Fader UI's Toggle. Sounds start off. */
function SoundToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const reduced = useReducedMotion();
  return (
    <Toggle
      variant="outline"
      size="sm"
      pressed={on}
      onPressedChange={(pressed) => onChange(pressed)}
      data-sound="none"
      aria-label="Interface sounds"
      title={on ? "Sounds are on" : "Sounds are off"}
      className="size-8 min-w-8 rounded-full bg-transparent px-0 shadow-none"
    >
      <span className="flex h-3 items-end gap-[2px]" aria-hidden>
        {[0.5, 1, 0.7].map((peak, i) => (
          <motion.span
            key={i}
            className="w-[2px] origin-bottom rounded-full bg-current"
            style={{ height: 12 }}
            animate={{ scaleY: on ? (reduced ? peak : [0.3, peak, 0.45, peak * 0.8, 0.3]) : 0.18 }}
            transition={
              on && !reduced
                ? { duration: 1.1 + i * 0.17, repeat: Infinity, ease: "easeInOut" }
                : { duration: 0.25, ease: EASE_OUT }
            }
          />
        ))}
      </span>
    </Toggle>
  );
}
