"use client";

import {
  createDialogController,
  Dialog as UiDialog,
  DialogBackdrop as UiDialogBackdrop,
  DialogClose as UiDialogClose,
  DialogContent as UiDialogContent,
  DialogDescription as UiDialogDescription,
  DialogShortcut as UiDialogShortcut,
  DialogTitle as UiDialogTitle,
  DialogTrigger as UiDialogTrigger,
} from "@ui-sdk/react/dialog";
import { X } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { useMessages } from "@/lib/i18n";
import { mergeRefs } from "@/lib/merge-refs";
import { BACKDROP_CLASS, DIALOG_CONTENT, useBody, useKeepLayersAbove } from "@/lib/ui-sdk-dialog";
import { byKeyboard, type OpenChange, useLayerBridge, usePanelMotion } from "@/lib/ui-sdk-popup";
import { cn } from "@/lib/utils";

export { createDialogController };

/** Default English labels for Dialog controls. */
export const dialogMessages = {
  close: "Close dialog",
};

type DialogMotionContextValue = {
  contentRef: (node: HTMLElement | null) => void;
  backdropRef: (node: HTMLElement | null) => void;
};

const DialogMotionContext = createContext<DialogMotionContextValue | null>(null);

export type DialogProps = ComponentProps<typeof UiDialog>;

/**
 * Animated modal dialog built on `@ui-sdk/react/dialog`.
 * Pointer openings rise on Fader UI's popup spring; keyboard Escape closes instantaneously.
 */
export function Dialog({
  open: controlledOpen,
  defaultOpen,
  container,
  onOpenChange,
  children,
  ...props
}: DialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
  const resolvedOpen = controlledOpen ?? uncontrolledOpen;
  const body = useBody();
  const backdropNodeRef = useRef<HTMLElement | null>(null);
  const backdropInstantRef = useRef(false);

  const panel = usePanelMotion(resolvedOpen, { panel: DIALOG_CONTENT });
  const refuseClose = useLayerBridge(resolvedOpen, DIALOG_CONTENT, { pressAbove: true });
  useKeepLayersAbove(resolvedOpen);

  const backdropRef = useCallback((node: HTMLElement | null) => {
    backdropNodeRef.current = node;
    if (!node) {
      backdropInstantRef.current = false;
      return;
    }
    node.toggleAttribute("data-instant", backdropInstantRef.current);
    if (backdropInstantRef.current) {
      backdropInstantRef.current = false;
      requestAnimationFrame(() => requestAnimationFrame(() => node.removeAttribute("data-instant")));
    }
  }, []);

  const handleOpenChange = useCallback(
    (next: boolean, details: Parameters<NonNullable<DialogProps["onOpenChange"]>>[1]) => {
      if (refuseClose(next, details as unknown as OpenChange)) return;
      onOpenChange?.(next, details);
      if (details.canceled) return;
      const instant = byKeyboard(details as unknown as OpenChange);
      backdropInstantRef.current = instant;
      backdropNodeRef.current?.toggleAttribute("data-instant", instant);
      panel.change(next, details as unknown as OpenChange);
      if (controlledOpen === undefined) setUncontrolledOpen(next);
    },
    [controlledOpen, onOpenChange, panel, refuseClose],
  );

  return (
    <DialogMotionContext.Provider value={{ contentRef: panel.ref, backdropRef }}>
      <UiDialog
        {...props}
        container={container ?? body}
        open={controlledOpen}
        defaultOpen={controlledOpen === undefined ? defaultOpen : undefined}
        onOpenChange={handleOpenChange}
      >
        {children}
      </UiDialog>
    </DialogMotionContext.Provider>
  );
}

export type DialogTriggerProps = ComponentProps<typeof UiDialogTrigger>;

/** Trigger button that opens its associated `Dialog`. */
export function DialogTrigger({ className, ...props }: DialogTriggerProps) {
  return (
    <UiDialogTrigger
      {...props}
      className={
        props.render
          ? className
          : cn(
              "inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground shadow-xs",
              "transition-[background-color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
              "hover:border-border-strong hover:bg-surface-2 active:scale-(--press-scale) motion-reduce:active:scale-100",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              className,
            )
      }
    />
  );
}

export type DialogBackdropProps = ComponentProps<typeof UiDialogBackdrop>;

/** Scrim layer rendered behind `DialogContent`. */
export function DialogBackdrop({ className, ref, ...props }: DialogBackdropProps) {
  const motion = useContext(DialogMotionContext);

  return (
    <UiDialogBackdrop
      {...props}
      ref={mergeRefs(ref, motion?.backdropRef)}
      className={cn(
        "fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] data-instant:transition-none",
        BACKDROP_CLASS,
        className,
      )}
    />
  );
}

export type DialogContentProps = ComponentProps<typeof UiDialogContent> & {
  /** Show the built-in top-right icon close button. Default: true */
  showCloseButton?: boolean;
  /** Localized accessible label overrides for the built-in close button. */
  labels?: Partial<typeof dialogMessages>;
};

/** Centered dialog surface with spring arrival, blur clear, and reduced-motion fade. */
export function DialogContent({
  showCloseButton = true,
  labels,
  className,
  children,
  ref,
  ...props
}: DialogContentProps) {
  const motion = useContext(DialogMotionContext);
  const t = useMessages("dialog", dialogMessages, labels);

  const renderInner = (content: React.ReactNode) => (
    <>
      {content}
      {showCloseButton ? (
        <UiDialogClose
          aria-label={t("close")}
          className={cn(
            "absolute top-3.5 right-3.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground",
            "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
            "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        >
          <X className="size-4" aria-hidden="true" />
        </UiDialogClose>
      ) : null}
    </>
  );

  return (
    <UiDialogContent
      {...props}
      ref={mergeRefs(ref, motion?.contentRef)}
      className={cn(
        "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[min(calc(100vw-2rem),28rem)] flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-[0_20px_50px_-16px_rgb(0_0_0/0.28)] outline-none",
        "[translate:0_0] [filter:blur(0)]",
        "[transition-property:opacity,filter,translate]",
        "[transition-duration:var(--popup-fade-ms),var(--popup-fade-ms),var(--popup-spring-duration)]",
        "[transition-timing-function:var(--ease-fader-out),var(--ease-fader-out),var(--popup-spring)]",
        "[&[data-starting-style]:not([data-instant],[data-reopen])]:opacity-0",
        "[&[data-starting-style]:not([data-instant],[data-reopen])]:[translate:0_var(--dialog-offset)]",
        "[&[data-starting-style]:not([data-instant],[data-reopen])]:[filter:blur(var(--popup-blur))]",
        "data-ending-style:opacity-0 data-ending-style:[translate:0_0.01px]",
        "data-ending-style:[filter:blur(calc(var(--popup-blur)/2))]",
        "data-ending-style:[transition-duration:var(--popup-exit-ms)] data-ending-style:[transition-timing-function:var(--ease-fader-out)]",
        "data-instant:transition-none",
        "motion-reduce:[translate:0_0]! motion-reduce:[filter:none]!",
        "motion-reduce:[transition-duration:var(--popup-fade-ms)]!",
        "motion-reduce:data-ending-style:[transition-duration:var(--popup-exit-ms)]!",
        className,
      )}
    >
      {typeof children === "function"
        ? (state) => renderInner(children(state))
        : renderInner(children)}
    </UiDialogContent>
  );
}

export interface DialogHeaderProps extends ComponentProps<"div"> {}

/** Stack grouping `DialogTitle` and `DialogDescription` at the top of the dialog. */
export function DialogHeader({ className, ...props }: DialogHeaderProps) {
  return <div {...props} className={cn("flex flex-col gap-1.5 pr-8", className)} />;
}

export interface DialogFooterProps extends ComponentProps<"div"> {}

/** Action row aligned at the bottom of the dialog. */
export function DialogFooter({ className, ...props }: DialogFooterProps) {
  return (
    <div
      {...props}
      className={cn("flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end", className)}
    />
  );
}

export type DialogTitleProps = ComponentProps<typeof UiDialogTitle>;

/** Accessible heading that names the dialog. */
export function DialogTitle({ className, ...props }: DialogTitleProps) {
  return (
    <UiDialogTitle
      {...props}
      className={cn("text-base font-semibold tracking-tight text-foreground", className)}
    />
  );
}

export type DialogDescriptionProps = ComponentProps<typeof UiDialogDescription>;

/** Supporting copy describing the dialog's purpose. */
export function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <UiDialogDescription
      {...props}
      className={cn("text-sm leading-relaxed text-muted-foreground", className)}
    />
  );
}

export type DialogCloseProps = ComponentProps<typeof UiDialogClose> & {
  /** Visual emphasis for the close button. Default: "outline" */
  variant?: "primary" | "outline";
};

/** Button that closes the dialog (or submits a dialog return value). */
export function DialogClose({
  variant = "outline",
  className,
  ...props
}: DialogCloseProps) {
  return (
    <UiDialogClose
      {...props}
      className={cn(
        "inline-flex h-9 cursor-pointer select-none items-center justify-center rounded-lg border px-4 text-sm font-medium",
        "transition-[background-color,border-color,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        variant === "primary"
          ? "border-transparent bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
          : "border-border bg-card text-foreground hover:border-border-strong hover:bg-surface-2",
        className,
      )}
    />
  );
}

export type DialogShortcutProps = ComponentProps<typeof UiDialogShortcut>;

/** Keyboard shortcut hint displayed inside a dialog trigger. */
export function DialogShortcut({ className, ...props }: DialogShortcutProps) {
  return (
    <UiDialogShortcut
      {...props}
      className={cn(
        "rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground",
        className,
      )}
    />
  );
}
