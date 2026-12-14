import { useEffect, useMemo, useRef, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ArrowUpRight } from "./Icons";

export type PaletteCommand = {
  id: string;
  label: string;
  group: string;
  /** Extra words that match this command. Hidden commands show only for these. */
  keywords?: string[];
  /** Hidden commands stay off the list until someone types one of their keywords. */
  hidden?: boolean;
  /** Links open in a new tab. */
  href?: string;
  run?: () => void;
};

/** How much of a keyword has to be typed before a hidden command shows. */
const HIDDEN_MIN = 3;

/** The command palette, built from Fader UI's Dialog and Command the way its own site search is. */
export function CommandPalette({
  open,
  onOpenChange,
  commands,
  sound,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: PaletteCommand[];
  sound: boolean;
}) {
  const [query, setQuery] = useState("");
  const anchors = useRef(new Map<string, HTMLAnchorElement>());

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const groups = useMemo(() => {
    const typed = query.trim().toLowerCase();
    const shown = commands.filter(
      (command) =>
        !command.hidden ||
        (typed.length >= HIDDEN_MIN && (command.keywords ?? []).some((keyword) => keyword.startsWith(typed))),
    );
    const byGroup = new Map<string, PaletteCommand[]>();
    for (const command of shown) {
      const list = byGroup.get(command.group);
      if (list) list.push(command);
      else byGroup.set(command.group, [command]);
    }
    return Array.from(byGroup.entries());
  }, [commands, query]);

  const links = commands.filter((command) => command.href);

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogBackdrop />
      <DialogContent
        showCloseButton={false}
        className="top-[14vh] bottom-auto w-[min(calc(100vw-2rem),32.5rem)] gap-0 overflow-hidden p-0 font-mono"
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command
          aria-label="Command palette"
          sound={sound}
          query={query}
          onQueryChange={(next) => setQuery(next)}
          labels={{
            searchLabel: "Search commands",
            searchPlaceholder: "Type a command",
            empty: "No command by that name. Try work, projects or contact.",
          }}
          className="rounded-none border-0 bg-transparent shadow-none"
        >
          <CommandInput autoFocus autoComplete="off" autoCorrect="off" spellCheck={false} className="h-12" />
          <CommandList className="max-h-[min(46vh,22rem)]">
            {groups.map(([name, list]) => (
              <CommandGroup key={name}>
                <CommandGroupLabel className="font-normal tracking-[0.08em]">{name}</CommandGroupLabel>
                {list.map((command) => (
                  <CommandItem
                    key={command.id}
                    value={command.id}
                    label={command.label}
                    keywords={command.keywords}
                    className="text-[13px]"
                    onSelect={() => {
                      // A link is a real anchor further down, so the browser opens it the usual way.
                      if (command.href) anchors.current.get(command.id)?.click();
                      onOpenChange(false);
                      command.run?.();
                    }}
                  >
                    <CommandItemText />
                    {command.href ? <ArrowUpRight aria-hidden className="ml-auto shrink-0 text-muted" /> : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
          <CommandEmpty className="text-xs" />
          <div className="label flex items-center justify-between gap-4 border-t border-line px-4 py-2.5">
            <span>↑↓ move · ↵ run · esc close</span>
            <span>Some commands are not listed</span>
          </div>
        </Command>
        <div hidden>
          {links.map((command) => (
            <a
              key={command.id}
              ref={(node) => {
                if (node) anchors.current.set(command.id, node);
                else anchors.current.delete(command.id);
              }}
              href={command.href}
              target="_blank"
              rel="noreferrer"
              tabIndex={-1}
              data-sound="none"
            >
              {command.label}
            </a>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
