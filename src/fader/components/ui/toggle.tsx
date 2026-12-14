"use client";

import {
  createToggleController,
  createToggleGroupController,
  Toggle as UiToggle,
  ToggleGroup as UiToggleGroup,
  ToggleIcon as UiToggleIcon,
} from "@ui-sdk/react/toggle";
import { type ComponentProps, createContext, useContext } from "react";
import { useSound } from "@/lib/sound";
import { clickSound } from "@/lib/sounds/click";
import { cn } from "@/lib/utils";

export { createToggleController, createToggleGroupController };

export type ToggleVariant = "default" | "outline" | "ghost";
export type ToggleSize = "sm" | "md" | "lg";

type ToggleGroupStyleContextValue = {
  inGroup: boolean;
  variant?: ToggleVariant;
  size?: ToggleSize;
};

const ToggleGroupStyleContext = createContext<ToggleGroupStyleContextValue>({
  inGroup: false,
});

const VARIANT_CLASSES: Record<ToggleVariant, string> = {
  default:
    "border-transparent bg-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground data-[pressed]:border-fader-accent data-[pressed]:bg-fader-accent data-[pressed]:text-fader-accent-foreground data-[pressed]:shadow-xs",
  outline:
    "border-border bg-card text-muted-foreground shadow-xs hover:border-border-strong hover:bg-surface-2 hover:text-foreground data-[pressed]:border-fader-accent data-[pressed]:bg-fader-accent data-[pressed]:text-fader-accent-foreground",
  ghost:
    "border-transparent bg-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground data-[pressed]:bg-surface-3 data-[pressed]:text-foreground",
};

const SIZE_CLASSES: Record<ToggleSize, string> = {
  sm: "h-8 min-w-8 gap-1.5 rounded-lg px-2.5 text-xs",
  md: "h-9 min-w-9 gap-1.5 rounded-lg px-3 text-sm",
  lg: "h-10 min-w-10 gap-2 rounded-xl px-3.5 text-sm",
};

export type ToggleProps = ComponentProps<typeof UiToggle> & {
  /** Visual surface style for unpressed and pressed states. Default: "default" */
  variant?: ToggleVariant;
  /** Control height and padding preset. Default: "md" */
  size?: ToggleSize;
  /** Play the tactile click sound when toggled outside a `ToggleGroup`. Default: false */
  sound?: boolean;
};

/**
 * Pressable two-state toggle button built on `@ui-sdk/react/toggle`.
 * Works standalone or inside a `ToggleGroup` for single or multi-select toolbar actions.
 */
export function Toggle({
  variant,
  size,
  sound = false,
  className,
  onPressedChange,
  ...props
}: ToggleProps) {
  const group = useContext(ToggleGroupStyleContext);
  const resolvedVariant = variant ?? group.variant ?? "default";
  const resolvedSize = size ?? group.size ?? "md";
  const playClick = useSound(clickSound, { enabled: sound && !group.inGroup });

  return (
    <UiToggle
      {...props}
      onPressedChange={(pressed, details) => {
        onPressedChange?.(pressed, details);
        if (details.canceled) return;
        if (sound && !group.inGroup) {
          playClick({ pitch: pressed ? 1.06 : 0.92 });
        }
      }}
      className={cn(
        "group/toggle relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center border font-medium whitespace-nowrap",
        "transition-[background-color,border-color,color,box-shadow,scale] duration-[var(--spring-press-duration)] ease-[var(--spring-press)]",
        "active:scale-(--press-scale) motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:cursor-not-allowed disabled:opacity-45 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45",
        VARIANT_CLASSES[resolvedVariant],
        SIZE_CLASSES[resolvedSize],
        className,
      )}
    />
  );
}

export type ToggleIconProps = ComponentProps<typeof UiToggleIcon>;

/** Decorative icon slot inside a `Toggle`, hidden from screen readers and optionally RTL-mirrored. */
export function ToggleIcon({ className, ...props }: ToggleIconProps) {
  return (
    <UiToggleIcon
      {...props}
      className={cn(
        "inline-flex shrink-0 items-center justify-center [&>svg]:size-4 data-[mirror]:rtl:-scale-x-100",
        className,
      )}
    />
  );
}

export type ToggleGroupProps<T extends string = string> = ComponentProps<
  typeof UiToggleGroup<T>
> & {
  /** Shared visual variant inherited by child `Toggle` buttons. Default: "default" */
  variant?: ToggleVariant;
  /** Shared size preset inherited by child `Toggle` buttons. Default: "md" */
  size?: ToggleSize;
  /** Play the tactile click sound whenever the group's pressed values change. Default: false */
  sound?: boolean;
};

/**
 * Toolbar-style group of `Toggle` buttons sharing one value array and roving arrow-key focus.
 */
export function ToggleGroup<T extends string = string>({
  variant = "default",
  size = "md",
  sound = false,
  className,
  onValueChange,
  ...props
}: ToggleGroupProps<T>) {
  const playClick = useSound(clickSound, { enabled: sound });

  return (
    <ToggleGroupStyleContext.Provider value={{ inGroup: true, variant, size }}>
      <UiToggleGroup<T>
        {...(props as ComponentProps<typeof UiToggleGroup<T>>)}
        onValueChange={(value, details) => {
          (onValueChange as ((v: T[], d: typeof details) => void) | undefined)?.(value, details);
          if (details.canceled) return;
          if (sound) playClick();
        }}
        className={cn(
          "inline-flex shrink-0 items-center gap-1 rounded-xl border border-border bg-surface-2 p-1",
          "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
          "data-[disabled]:opacity-50",
          className,
        )}
      />
    </ToggleGroupStyleContext.Provider>
  );
}
