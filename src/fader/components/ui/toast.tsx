"use client";

import {
  createToaster,
  toast,
  Toast as UiToast,
  ToastAction as UiToastAction,
  ToastClose as UiToastClose,
  ToastDescription as UiToastDescription,
  ToastRegion as UiToastRegion,
  ToastTitle as UiToastTitle,
} from "@ui-sdk/react/toast";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import type { ComponentProps } from "react";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export { createToaster, toast };

/** Default English labels for Toast landmarks and dismiss buttons. */
export const toastMessages = {
  region: "Notifications",
  close: "Dismiss notification",
};

export type ToastRegionProps = ComponentProps<typeof UiToastRegion> & {
  /** Localized accessible label overrides for the notifications landmark. */
  labels?: Partial<typeof toastMessages>;
};

/**
 * Viewport region rendering queued toasts with spring arrival, stacking, and swipe-to-dismiss.
 */
export function ToastRegion({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: ToastRegionProps) {
  const t = useMessages("toast", toastMessages, labels);

  return (
    <UiToastRegion
      {...props}
      aria-label={ariaLabel ?? t("region")}
      className={cn(
        "fixed right-4 bottom-4 z-50 flex w-[min(calc(100vw-2rem),23rem)] flex-col gap-2 outline-none",
        className,
      )}
    >
      {children ??
        (() => (
          <Toast>
            <div className="min-w-0 flex-1">
              <ToastTitle />
              <ToastDescription />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <ToastAction />
              <ToastClose labels={labels} />
            </div>
          </Toast>
        ))}
    </UiToastRegion>
  );
}

export type ToastProps = ComponentProps<typeof UiToast> & {
  /** Show a matching semantic status icon based on the toast's `data-type`. Default: true */
  showIcon?: boolean;
};

/** Individual notification card animated on Fader UI's popup spring. */
export function Toast({
  showIcon = true,
  className,
  children,
  ...props
}: ToastProps) {
  return (
    <UiToast
      {...props}
      className={cn(
        "group/toast relative flex w-full items-start gap-3 rounded-xl border border-border bg-card p-3.5 text-card-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.24)] outline-none",
        "[translate:0_0] [scale:1] [filter:blur(0)]",
        "[transition-property:opacity,translate,scale,filter]",
        "[transition-duration:var(--popup-fade-ms),var(--popup-spring-duration),var(--popup-spring-duration),var(--popup-fade-ms)]",
        "[transition-timing-function:var(--ease-fader-out),var(--popup-spring),var(--popup-spring),var(--ease-fader-out)]",
        "data-starting-style:opacity-0 data-starting-style:[translate:0_var(--popup-offset)] data-starting-style:[filter:blur(var(--popup-blur))]",
        "data-ending-style:opacity-0 data-ending-style:[translate:0_0.01px] data-ending-style:[filter:blur(calc(var(--popup-blur)/2))]",
        "data-ending-style:[transition-duration:var(--popup-exit-ms)] data-ending-style:[transition-timing-function:var(--ease-fader-out)]",
        "data-swiping:select-none data-swiping:transition-none data-swiping:[translate:var(--toast-swipe-x,0px)_var(--toast-swipe-y,0px)]",
        "motion-reduce:[translate:0_0]! motion-reduce:[filter:none]!",
        "motion-reduce:[transition-duration:var(--popup-fade-ms)]!",
        "motion-reduce:data-ending-style:[transition-duration:var(--popup-exit-ms)]!",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      {(state) => (
        <>
          {showIcon && state.type !== "default" ? (
            <span className="mt-0.5 shrink-0" aria-hidden="true">
              {state.type === "success" ? <CheckCircle2 className="size-4 text-success" /> : null}
              {state.type === "info" ? <Info className="size-4 text-sky" /> : null}
              {state.type === "warning" ? <AlertTriangle className="size-4 text-warning" /> : null}
              {state.type === "error" ? <XCircle className="size-4 text-destructive" /> : null}
              {state.type === "loading" ? (
                <Loader2 className="size-4 animate-spin text-fader-accent motion-reduce:animate-none" />
              ) : null}
            </span>
          ) : null}
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </UiToast>
  );
}

export type ToastTitleProps = ComponentProps<typeof UiToastTitle>;

/** Concise primary heading inside a `Toast`. */
export function ToastTitle({ className, ...props }: ToastTitleProps) {
  return (
    <UiToastTitle
      {...props}
      className={cn("text-sm font-medium leading-snug text-foreground", className)}
    />
  );
}

export type ToastDescriptionProps = ComponentProps<typeof UiToastDescription>;

/** Optional secondary detail inside a `Toast`. */
export function ToastDescription({ className, ...props }: ToastDescriptionProps) {
  return (
    <UiToastDescription
      {...props}
      className={cn("mt-0.5 text-xs leading-relaxed text-muted-foreground", className)}
    />
  );
}

export type ToastActionProps = ComponentProps<typeof UiToastAction>;

/** Action button (such as Undo) rendered inside a `Toast`. */
export function ToastAction({ className, ...props }: ToastActionProps) {
  return (
    <UiToastAction
      {...props}
      className={cn(
        "inline-flex h-7 cursor-pointer items-center justify-center rounded-md border border-border bg-surface-2 px-2.5 text-xs font-medium text-foreground",
        "transition-[background-color,border-color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:border-border-strong hover:bg-surface-3 active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    />
  );
}

export type ToastCloseProps = ComponentProps<typeof UiToastClose> & {
  /** Localized accessible label overrides for the dismiss button. */
  labels?: Partial<typeof toastMessages>;
};

/** Dismiss trigger rendered inside a `Toast`. */
export function ToastClose({
  labels,
  className,
  children,
  "aria-label": ariaLabel,
  ...props
}: ToastCloseProps) {
  const t = useMessages("toast", toastMessages, labels);

  return (
    <UiToastClose
      {...props}
      aria-label={ariaLabel ?? t("close")}
      className={cn(
        "inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground",
        "transition-[color,background-color,scale] duration-150 ease-[var(--ease-fader-out)]",
        "hover:bg-surface-2 hover:text-foreground active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      {children ?? <X className="size-3.5" aria-hidden="true" />}
    </UiToastClose>
  );
}
