"use client";

import {
  type CommandActionDetails,
  type CommandController,
  type CommandData,
  type CommandDataGroup,
  type CommandDataItem,
  type CommandEmptyState,
  type CommandItemState,
  type CommandListState,
  type CommandStatusState,
  createCommandController,
  type ListAnnouncement,
  type MatchSegment,
  type SearchFilter,
  Command as UiCommand,
  CommandEmpty as UiCommandEmpty,
  CommandGroup as UiCommandGroup,
  CommandGroupLabel as UiCommandGroupLabel,
  CommandInput as UiCommandInput,
  CommandItem as UiCommandItem,
  CommandItemIcon as UiCommandItemIcon,
  CommandItemText as UiCommandItemText,
  CommandList as UiCommandList,
  CommandPage as UiCommandPage,
  CommandSeparator as UiCommandSeparator,
  CommandShortcut as UiCommandShortcut,
  CommandStatus as UiCommandStatus,
} from "@ui-sdk/react/command";
import { LoaderCircle, Search } from "lucide-react";
import { type ComponentProps, createContext, useCallback, useContext } from "react";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

export { createCommandController };
export type {
  CommandActionDetails,
  CommandController,
  CommandData,
  CommandDataGroup,
  CommandDataItem,
  CommandEmptyState,
  CommandItemState,
  CommandListState,
  CommandStatusState,
  ListAnnouncement,
  MatchSegment,
  SearchFilter,
};

/** Default English labels for Command search, empty, loading, and assistive announcements. */
export const commandMessages = {
  searchLabel: "Search commands",
  searchPlaceholder: "Type a command or search...",
  empty: "No matching commands.",
  loading: "Searching...",
  error: "Could not load commands.",
  pending: "Running command...",
  resultsCount: "{count, plural, =0 {No results} one {# result} other {# results}}",
};

type CommandMessagesContextValue = Partial<typeof commandMessages> | undefined;

const CommandMessagesContext = createContext<CommandMessagesContextValue>(undefined);

export type CommandProps = ComponentProps<typeof UiCommand> & {
  /** Play the mechanical tick sound when a command runs. Default: false */
  sound?: boolean;
  /** Localized text and screen-reader overrides for search, empty, and status parts. */
  labels?: Partial<typeof commandMessages>;
};

/**
 * Fast filterable command palette built on `@ui-sdk/react/command`.
 * Works inline or composed inside `Dialog`, with fuzzy search, pages, shortcuts, and async loading status.
 */
export function Command({
  value,
  defaultValue,
  query,
  defaultQuery,
  pages,
  defaultPages,
  sound = false,
  labels,
  pendingAnnouncement,
  onAction,
  className,
  ...props
}: CommandProps) {
  const playTick = useSound(tickSound, { enabled: sound });
  const t = useMessages("command", commandMessages, labels);

  const handleAction = useCallback(
    (actionValue: string, details: Parameters<NonNullable<CommandProps["onAction"]>>[1]) => {
      const result = onAction?.(actionValue, details);
      if (sound) playTick();
      return result;
    },
    [onAction, playTick, sound],
  );

  return (
    <CommandMessagesContext.Provider value={labels}>
      <UiCommand
        {...props}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        query={query}
        defaultQuery={query === undefined ? defaultQuery : undefined}
        pages={pages}
        defaultPages={pages === undefined ? defaultPages : undefined}
        pendingAnnouncement={pendingAnnouncement ?? t("pending")}
        onAction={handleAction}
        className={cn(
          "flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs",
          className,
        )}
      />
    </CommandMessagesContext.Provider>
  );
}

export type CommandInputProps = ComponentProps<typeof UiCommandInput> & {
  /** Show the leading search icon in the input bar. Default: true */
  showIcon?: boolean;
  /** Localized accessible label and placeholder overrides. */
  labels?: Partial<typeof commandMessages>;
  /** Extra classes applied to the outer search bar wrapper. */
  wrapperClassName?: string;
};

/** Search combobox input wired to its parent `Command`, keeping focus while arrows highlight commands. */
export function CommandInput({
  showIcon = true,
  labels,
  wrapperClassName,
  className,
  "aria-label": ariaLabel,
  placeholder,
  ...props
}: CommandInputProps) {
  const inherited = useContext(CommandMessagesContext);
  const t = useMessages("command", commandMessages, labels ?? inherited);

  return (
    <div
      className={cn(
        "flex items-center gap-2.5 border-b border-border px-3.5",
        wrapperClassName,
      )}
    >
      {showIcon ? (
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      ) : null}
      <UiCommandInput
        {...props}
        aria-label={ariaLabel ?? t("searchLabel")}
        placeholder={placeholder ?? t("searchPlaceholder")}
        className={cn(
          "h-11 w-full min-w-0 bg-transparent text-sm text-foreground outline-none",
          "placeholder:text-muted-foreground/75",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
      />
    </div>
  );
}

export type CommandListProps = ComponentProps<typeof UiCommandList>;

/** Scrollable listbox container holding `CommandGroup`, `CommandPage`, and `CommandItem` rows. */
export function CommandList({ className, ...props }: CommandListProps) {
  return (
    <UiCommandList
      {...props}
      className={cn(
        "flex max-h-72 flex-col overflow-y-auto overscroll-contain p-1.5 outline-none",
        "transition-opacity duration-150 ease-[var(--ease-fader-out)] aria-busy:opacity-60",
        className,
      )}
    />
  );
}

export type CommandEmptyProps = ComponentProps<typeof UiCommandEmpty> & {
  /** Localized empty-state copy overrides. */
  labels?: Partial<typeof commandMessages>;
};

/** Status message displayed when no command matches the current query. */
export function CommandEmpty({ labels, className, children, ...props }: CommandEmptyProps) {
  const inherited = useContext(CommandMessagesContext);
  const t = useMessages("command", commandMessages, labels ?? inherited);

  return (
    <UiCommandEmpty
      {...props}
      className={cn(
        "px-4 py-7 text-center text-sm text-muted-foreground empty:h-0 empty:overflow-hidden empty:p-0",
        className,
      )}
    >
      {children ?? ((state) => (state.empty && !state.loading ? t("empty") : null))}
    </UiCommandEmpty>
  );
}

export type CommandStatusProps = ComponentProps<typeof UiCommandStatus> & {
  /** Visually hide the live status while keeping screen-reader announcements active. Default: false */
  visuallyHidden?: boolean;
  /** Localized loading, error, and count copy overrides. */
  labels?: Partial<typeof commandMessages>;
};

/** Polite live region announcing async loading state, errors, and visible match counts. */
export function CommandStatus({
  visuallyHidden = false,
  labels,
  className,
  children,
  ...props
}: CommandStatusProps) {
  const inherited = useContext(CommandMessagesContext);
  const t = useMessages("command", commandMessages, labels ?? inherited);

  return (
    <UiCommandStatus
      {...props}
      className={cn(
        visuallyHidden
          ? "sr-only"
          : "flex items-center gap-2 border-b border-border px-3.5 py-2 text-xs text-muted-foreground empty:h-0 empty:overflow-hidden empty:border-0 empty:p-0",
        className,
      )}
    >
      {children ??
        ((state) =>
          state.loading ? (
            <>
              <LoaderCircle
                className="size-3.5 animate-spin text-muted-foreground motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span>{t("loading")}</span>
            </>
          ) : state.status === "error" ? (
            <span className="text-destructive">{t("error")}</span>
          ) : (
            <span>{t("resultsCount", { count: state.count })}</span>
          ))}
    </UiCommandStatus>
  );
}

export type CommandPageProps = ComponentProps<typeof UiCommandPage>;

/** Page scope inside `CommandList` opened by an item's `page` prop or controller `push()`. */
export function CommandPage(props: CommandPageProps) {
  return <UiCommandPage {...props} />;
}

export type CommandGroupProps = ComponentProps<typeof UiCommandGroup>;

/** Groups related `CommandItem` entries under an optional `CommandGroupLabel`. */
export function CommandGroup({ className, ...props }: CommandGroupProps) {
  return <UiCommandGroup {...props} className={cn("flex flex-col py-0.5", className)} />;
}

export type CommandGroupLabelProps = ComponentProps<typeof UiCommandGroupLabel>;

/** Section heading naming a `CommandGroup`. */
export function CommandGroupLabel({ className, ...props }: CommandGroupLabelProps) {
  return (
    <UiCommandGroupLabel
      {...props}
      className={cn(
        "px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase",
        className,
      )}
    />
  );
}

export type CommandSeparatorProps = ComponentProps<typeof UiCommandSeparator>;

/** Visual divider between command groups; hides automatically while filtered. */
export function CommandSeparator({ className, ...props }: CommandSeparatorProps) {
  return <UiCommandSeparator {...props} className={cn("my-1 h-px bg-border", className)} />;
}

export type CommandItemProps = ComponentProps<typeof UiCommandItem>;

/** Actionable command row highlighted by keyboard arrows or pointer hover. */
export function CommandItem({ className, ...props }: CommandItemProps) {
  return (
    <UiCommandItem
      {...props}
      className={cn(
        "relative flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground outline-none",
        "transition-colors duration-100 ease-[var(--ease-fader-out)]",
        "in-data-[has-icons]:not-data-[has-icon]:ps-8",
        "data-[highlighted]:bg-surface-2",
        "data-[pending]:opacity-70",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
        className,
      )}
    />
  );
}

export type CommandItemTextProps = ComponentProps<typeof UiCommandItemText>;

/** Renders the command's label with `<mark>` highlights over characters matching the search query. */
export function CommandItemText({ className, ...props }: CommandItemTextProps) {
  return (
    <UiCommandItemText
      {...props}
      className={cn(
        "truncate [&_mark]:rounded-xs [&_mark]:bg-fader-accent/15 [&_mark]:px-0.5 [&_mark]:font-medium [&_mark]:text-foreground",
        className,
      )}
    />
  );
}

export type CommandItemIconProps = ComponentProps<typeof UiCommandItemIcon>;

/** Decorative leading icon slot inside `CommandItem`, skipped by filtering and screen readers. */
export function CommandItemIcon({ className, ...props }: CommandItemIconProps) {
  return (
    <UiCommandItemIcon
      {...props}
      className={cn(
        "inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4 data-[mirror]:rtl:-scale-x-100",
        className,
      )}
    />
  );
}

export type CommandShortcutProps = ComponentProps<typeof UiCommandShortcut>;

/** Platform-formatted keyboard shortcut badge aligned to the trailing edge of a `CommandItem`. */
export function CommandShortcut({ className, ...props }: CommandShortcutProps) {
  return (
    <UiCommandShortcut
      {...props}
      className={cn(
        "ml-auto rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground",
        className,
      )}
    />
  );
}
