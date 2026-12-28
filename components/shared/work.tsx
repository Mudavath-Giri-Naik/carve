"use client";
import { moduleKey, permitted } from "@/domain/ops";
import { Pages } from "@/components/shared/pages";
import { createContext, useContext, useState, ReactNode } from "react";
import { DB, Person, Role, scope, Entry } from "@/domain/model";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { Pick } from "./picker";
export { Pick };
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Link from "next/link";
import { ArrowUpRight, Download } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
export { Button, Input, Badge };
type Context = ReturnType<typeof scope> & {
  db: DB;
  p: Person;
  r: Role;
  today: string;
  path: string;
  q: (k: string, f?: string) => string;
  param: (v: Record<string, string>) => void;
  save: (fn: (d: DB) => void, label?: string) => Promise<boolean>;
  name: (id: string) => string;
};
export const Workspace = createContext<Context>(null!);
export const useWork = () => useContext(Workspace);
export const row = "flex flex-wrap items-center gap-2",
  between = row + " justify-between",
  grid = "grid min-w-0 gap-4",
  muted = "text-xs text-muted-foreground",
  cols = grid + " sm:grid-cols-2 xl:grid-cols-4";
export function Go({
  href,
  children,
  active = false,
}: {
  href: string;
  children: ReactNode;
  active?: boolean;
}) {
  return (
    <Button size="sm" variant={active ? "default" : "outline"} asChild>
      <Link href={href}>{children}</Link>
    </Button>
  );
}
export function Panel({
  title,
  children,
  action,
  className = "",
}: {
  title?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={"min-w-0 gap-4 p-4 shadow-none " + className}>
      {(title || action) && (
        <div className={between}>
          <h2 className="font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </Card>
  );
}
export function Metrics({
  items,
}: {
  items: [string, ReactNode, string?, ReactNode?][];
}) {
  return (
    <div className={cols}>
      {items.map(([label, v, href, detail]) => (
        <Panel key={label} className="justify-between gap-2">
          <div className={between}>
            <span className="font-medium text-muted-foreground">{label}</span>
            {href && (
              <Button asChild size="icon-sm" variant="secondary">
                <Link aria-label={"View " + label} href={href}>
                  <ArrowUpRight />
                </Link>
              </Button>
            )}
          </div>
          <strong className="text-2xl font-semibold tracking-tight">{v}</strong>
          {detail && <div className={muted}>{detail}</div>}
        </Panel>
      ))}
    </div>
  );
}
export function Face({ name }: { name: string }) {
  return (
    <Avatar>
      <AvatarFallback className="bg-blue-100 text-xs font-medium text-blue-950">
        {name
          .split(" ")
          .map((n) => n[0])
          .slice(0, 2)}
      </AvatarFallback>
    </Avatar>
  );
}
export function choices(a: { id: string; name: string }[]) {
  return Object.fromEntries(a.map((x) => [x.id, x.name]));
}
export function Drawer({
  title,
  trigger,
  children,
}: {
  title: string;
  trigger?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          {trigger || title}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-lg">
        <SheetTitle>{title}</SheetTitle>
        <SheetDescription>CARVE workspace</SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  );
}
export type Values = Record<string, string>;
type Fields = Record<string, string | readonly string[] | Values>;
export function Edit({
  title,
  fields,
  initial = {},
  submit,
  review,
  trigger,
}: {
  title: string;
  fields: Fields;
  initial?: Values;
  submit: (v: Values) => Promise<boolean>;
  review?: (v: Values) => string;
  trigger?: ReactNode;
}) {
  const { db: accessDB, r: actor, path: route } = useWork();
  const [open, set] = useState(false),
    [error, err] = useState(""),
    [summary, show] = useState("");
  const defaults = Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [
      k,
      initial[k] ??
        (typeof v === "string"
          ? ""
          : Array.isArray(v)
            ? v[0]
            : Object.keys(v)[0]),
    ]),
  );
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<Values>({ defaultValues: defaults });
  if (
    !permitted(
      accessDB,
      actor,
      moduleKey(route),
      /^(Edit|Update|Revise|End )/.test(title) ? "Edit" : "Create",
    )
  )
    return null;
  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        set(o);
        if (o) {
          show("");
          err("");
          reset(defaults);
        }
      }}
    >
      <SheetTrigger asChild>
        <Button size="sm" variant={trigger ? "outline" : "default"}>
          {trigger || title}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-lg min-[960px]:max-w-3xl min-[960px]:gap-2 min-[960px]:p-5">
        <SheetTitle>{title}</SheetTitle>
        <SheetDescription>
          Changes are shared in this local demo.
        </SheetDescription>
        <form
          className={
            grid +
            (Object.keys(fields).length > 10
              ? " min-[960px]:grid-cols-3"
              : " min-[960px]:grid-cols-2") +
            " min-[960px]:gap-2 min-[960px]:[&>button]:col-span-full min-[960px]:[&>p]:col-span-full min-[960px]:[&>[data-slot=field]]:gap-1 [&_[data-picker]]:w-full [&_[data-picker]]:max-w-full"
          }
          onSubmit={handleSubmit(async (v) => {
            try {
              err("");
              for (const k of Object.keys(fields)) {
                if (
                  !k.endsWith("?") &&
                  !z.string().trim().min(1).safeParse(v[k]).success
                )
                  throw Error("Enter " + k);
              }
              if (review && !summary) {
                show(review(v));
                return;
              }
              if (await submit(v)) set(false);
              else err("Could not save. Check your changes and retry.");
            } catch (e) {
              err((e as Error).message);
            }
          })}
          onChange={() => show("")}
        >
          {Object.entries(fields).map(([k, v]) => (
            <Field key={k}>
              <FieldLabel htmlFor={title + k}>{k}</FieldLabel>
              {typeof v === "string" ? (
                <Input
                  type={v}
                  step={v === "number" ? "any" : undefined}
                  id={title + k}
                  {...register(k)}
                />
              ) : (
                <Controller
                  name={k}
                  control={control}
                  render={({ field }) => (
                    <Pick
                      ref={field.ref}
                      id={title + k}
                      label={k}
                      options={v}
                      value={field.value}
                      onChange={(next) => {
                        field.onChange(next);
                        show("");
                      }}
                    />
                  )}
                />
              )}
            </Field>
          ))}
          {summary && (
            <p className="whitespace-pre-line rounded-lg bg-muted p-3">
              {summary}
            </p>
          )}
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <Button disabled={isSubmitting}>
            {isSubmitting
              ? "Saving…"
              : summary
                ? "Confirm changes"
                : review
                  ? "Review changes"
                  : "Save"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
export function List({
  items,
  render,
  empty = "Nothing here yet.",
  size,
}: {
  items: Entry[];
  render?: (e: Entry) => ReactNode;
  empty?: string;
  size?: number;
}) {
  const { name, path } = useWork();
  return (
    <div data-records="" className="divide-y">
      {!items.length && <p className={muted}>{empty}</p>}
      <Pages
        items={items}
        size={size ?? (path === "/my-zone" ? 2 : path === "/projects" ? 3 : 12)}
        height={path === "/approvals" ? 68 : 60}
        reserve={path === "/projects" ? 390 : 286}
      >
        {(x) => (
          <div key={x.id} className={between + " py-3"}>
            <div className="min-w-0">
              <p className="font-medium">{x.title}</p>
              <p className={muted}>
                {x.date}
                {x.end && " – " + x.end} · {name(x.owner)} {x.category}{" "}
                {x.notes} {x.reason}
              </p>
            </div>
            <Badge variant="secondary">{x.status}</Badge>
            {render?.(x)}
          </div>
        )}
      </Pages>
    </div>
  );
}
export function Export({
  data,
  title = "Carve",
  label = "Export",
}: {
  data: Record<string, string | number>[];
  title?: string;
  label?: string;
}) {
  const { db, r, path } = useWork();
  if (!permitted(db, r, moduleKey(path), "Export")) return null;
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={!data.length}
      onClick={async () => {
        const write = (await import("write-excel-file/browser")).default;
        const keys = Object.keys(data[0]);
        await write(
          [
            keys.map((value) => ({ value, fontWeight: "bold" as const })),
            ...data.map((d) =>
              keys.map((k) => {
                const v = d[k];
                return typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v)
                  ? { value: new Date(v), format: "yyyy-mm-dd" }
                  : { value: v };
              }),
            ),
          ],
          { columns: keys.map(() => ({ width: 24 })) },
        ).toFile(title + ".xlsx");
      }}
    >
      <Download />
      {label}
    </Button>
  );
}
export function newEntry(
  p: Person,
  date: string,
  title: string,
  extra: Partial<Entry> = {},
): Entry {
  return {
    id: recordId(),
    date,
    title,
    owner: p.id,
    status: "Open",
    ...extra,
  };
}

import { recordId } from "@/domain/model";
