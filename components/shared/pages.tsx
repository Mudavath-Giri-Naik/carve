"use client";
import { useState, useEffect, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function useCapacity(rowHeight: number, reserved: number, limit = 18) {
  const measure = () =>
    Math.max(
      1,
      Math.min(limit, Math.floor((window.innerHeight - reserved) / rowHeight)),
    );
  const [capacity, set] = useState(measure);
  useEffect(() => {
    const update = () =>
      set(
        Math.max(
          1,
          Math.min(
            limit,
            Math.floor((window.innerHeight - reserved) / rowHeight),
          ),
        ),
      );
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [limit, reserved, rowHeight]);
  return capacity;
}

// Keep the record set intact for calculations and exports. Only mount the visible rows.
export function Pages<T>({
  items,
  children,
  size = 10,
  height = 52,
  reserve = 260,
  follow = false,
}: {
  items: readonly T[];
  children: (item: T, index: number) => ReactNode;
  size?: number;
  height?: number;
  reserve?: number;
  follow?: boolean;
}) {
  const count = useCapacity(height, reserve, size);
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(items.length);
  if (length !== items.length) {
    setLength(items.length);
    setIndex(follow && items.length > length ? items.length - 1 : 0);
  }
  const page = Math.floor(
    Math.min(Math.max(items.length - 1, 0), index) / count,
  );
  const start = page * count,
    end = Math.min(start + count, items.length);
  return (
    <>
      {items.slice(start, end).map((item, i) => children(item, start + i))}
      {items.length > count && (
        <nav
          aria-label="Records"
          className="flex items-center justify-end gap-2 pt-1 text-xs text-muted-foreground"
        >
          <span aria-live="polite">
            {start + 1}–{end} of {items.length.toLocaleString()}
          </span>
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Previous records"
            disabled={!page}
            onClick={() => setIndex(start - count)}
          >
            <ChevronLeft />
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Next records"
            disabled={end >= items.length}
            onClick={() => setIndex(end)}
          >
            <ChevronRight />
          </Button>
        </nav>
      )}
    </>
  );
}
