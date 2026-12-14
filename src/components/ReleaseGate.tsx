import { motion } from "motion/react";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { EASE_OUT } from "@/lib/ease";
import { useSound } from "@/lib/sound";
import { successChimeSound } from "@/lib/sounds/success-chime";
import { tickSound } from "@/lib/sounds/tick";

const CHECKS = ["fonts", "links", "reduced motion", "curiosity"];
const WIDTH = 26;

/** An Easter egg: a mock release gate that runs four checks on this page, in Fader UI's Dialog. */
export function ReleaseGate({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const playTick = useSound(tickSound);
  const playChime = useSound(successChimeSound);
  const done = step > CHECKS.length;

  useEffect(() => {
    if (!open) return;
    setStep(0);
    const timers = [...CHECKS, "summary"].map((_, i) =>
      window.setTimeout(
        () => {
          setStep(i + 1);
          if (i === CHECKS.length) playChime();
          else playTick();
        },
        420 + i * 360,
      ),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [open, playChime, playTick]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogBackdrop />
      <DialogContent showCloseButton={false} className="gap-0 p-5 font-mono text-[13px] leading-7">
        <DialogTitle className="text-[13px] leading-7 font-normal tracking-normal text-muted">
          $ release --gate portfolio
        </DialogTitle>
        <DialogDescription className="sr-only">
          A mock release gate that runs four checks on this page.
        </DialogDescription>
        <div aria-live="polite">
          {CHECKS.slice(0, Math.min(step, CHECKS.length)).map((check) => (
            <motion.p
              key={check}
              className="whitespace-pre"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
            >
              {`checking ${check} `.padEnd(WIDTH, ".")} <span className="text-accent">pass</span>
            </motion.p>
          ))}
          {done && (
            <motion.p
              className="mt-2 text-fg"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
            >
              4/4 checks pass. Release unblocked.
            </motion.p>
          )}
        </div>
        <div className="mt-4">
          <DialogClose
            data-sound="none"
            className="h-8 rounded-full bg-transparent px-3.5 font-mono text-[11px] font-normal tracking-[0.08em] text-muted uppercase hover:bg-transparent hover:text-fg"
          >
            Close
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
