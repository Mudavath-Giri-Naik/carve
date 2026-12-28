"use client";
import { useState, type Ref } from "react";
import { Popover, Select } from "radix-ui";
import {
  Check,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  PackageCheck,
  Bug,
  TestTubeDiagonal,
  Users,
  Ellipsis,
} from "lucide-react";
import {
  Command,
  CommandInput,
  CommandList,
  CommandItem,
  CommandEmpty,
} from "@/components/ui/command";
import styles from "./picker.module.css";

const icons: Record<string, typeof Bug> = {
  Delivery: PackageCheck,
  QA: TestTubeDiagonal,
  "Defect fixes": Bug,
  Meetings: Users,
  Training: GraduationCap,
  Other: Ellipsis,
};
type Props = {
  label: string;
  options: readonly string[] | Record<string, string>;
  value: string;
  onChange: (value: string) => void;
  id?: string;
  ref?: Ref<HTMLButtonElement>;
};
export function Pick({ label, options, value, onChange, id, ref }: Props) {
  const [open, setOpen] = useState(false);
  const entries = Array.isArray(options)
    ? Array.from(new Set<string>(options), (k) => [k, k] as const)
    : Object.entries(options as Record<string, string>);
  const counts = new Map<string, number>();
  for (const [, text] of entries) counts.set(text, (counts.get(text) ?? 0) + 1);
  const duplicate = (text: string) => (counts.get(text) ?? 0) > 1;
  const current = entries.find(([key]) => key === value)?.[1];
  const searchable = entries.length > 8;
  const Trigger = searchable ? Popover.Trigger : Select.Trigger;
  const trigger = (
    <Trigger
      id={id}
      ref={ref}
      type="button"
      role="combobox"
      aria-label={label}
      data-picker=""
      data-key={value}
      className={styles.trigger}
      disabled={!entries.length}
    >
      <span className="truncate">
        {current && duplicate(current)
          ? current + " · " + value
          : current || (entries.length ? "Choose " + label : "No options")}
      </span>
      <ChevronDown className="size-4 shrink-0" aria-hidden />
    </Trigger>
  );
  const content = (text: string, key: string) => {
    const Icon = label === "Type" ? icons[text] : undefined;
    return (
      <>
        {Icon && <Icon aria-hidden size={16} />}
        <span className="min-w-0 flex-1 wrap-anywhere">{text}</span>
        {duplicate(text) && (
          <small className="text-muted-foreground">{key}</small>
        )}{" "}
        {value === key && <Check aria-hidden size={16} strokeWidth={2.5} />}
      </>
    );
  };
  if (searchable)
    return (
      <Popover.Root open={open} onOpenChange={setOpen} modal>
        {trigger}
        <Popover.Portal>
          <Popover.Content
            sideOffset={6}
            collisionPadding={10}
            align="start"
            aria-label={label}
            className={styles.menu}
          >
            <Command
              label={label}
              loop
              filter={(_id, query, terms = []) => {
                const q = query.trim().toLowerCase();
                const fields = terms.map((t) => t.toLowerCase());
                return fields.some((t) => t.startsWith(q))
                  ? 1
                  : fields.join(" ").includes(q)
                    ? 0.7
                    : 0;
              }}
              defaultValue={"key:" + value}
              className="bg-transparent"
            >
              <CommandInput
                placeholder={"Search " + label.toLowerCase() + "…"}
                aria-label={"Search " + label}
              />
              <CommandList className={styles.list}>
                <CommandEmpty>No matches</CommandEmpty>
                {entries.map(([key, text]) => (
                  <CommandItem
                    key={key}
                    data-key={key}
                    value={"key:" + key}
                    keywords={[text, key]}
                    data-chosen={value === key}
                    className={styles.option}
                    onSelect={() => {
                      setOpen(false);
                      onChange(key);
                    }}
                  >
                    {content(text, key)}
                  </CommandItem>
                ))}
              </CommandList>
            </Command>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  return (
    <Select.Root
      value={"key:" + value}
      onValueChange={(v) => onChange(v.slice(4))}
    >
      {trigger}
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          collisionPadding={10}
          align="start"
          className={styles.menu}
        >
          <Select.ScrollUpButton className="grid place-items-center">
            <ChevronUp size={15} />
          </Select.ScrollUpButton>
          <Select.Viewport>
            {entries.map(([key, text]) => (
              <Select.Item
                key={key}
                data-key={key}
                textValue={text}
                value={"key:" + key}
                data-chosen={key === value}
                className={styles.option}
              >
                <Select.ItemText className="contents">
                  <span className="flex items-center gap-2.5">
                    {content(text, key)}
                  </span>
                </Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="grid place-items-center">
            <ChevronDown size={15} />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
