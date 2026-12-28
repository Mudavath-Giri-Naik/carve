"use client";
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
type Request = { message: string; resolve: (yes: boolean) => void };
export function confirmAction(message: string) {
  return new Promise<boolean>((resolve) =>
    window.dispatchEvent(
      new CustomEvent<Request>("carve-confirm", {
        detail: { message, resolve },
      }),
    ),
  );
}
export function Confirmation() {
  const [request, set] = useState<Request>();
  useEffect(() => {
    function receive(e: Event) {
      set((e as CustomEvent<Request>).detail);
    }
    window.addEventListener("carve-confirm", receive);
    return () => window.removeEventListener("carve-confirm", receive);
  }, []);
  function finish(value: boolean) {
    request?.resolve(value);
    set(undefined);
  }
  return (
    <Dialog open={!!request} onOpenChange={(v) => !v && finish(false)}>
      <DialogContent>
        <DialogTitle>{request?.message}</DialogTitle>
        <DialogDescription>
          Confirm to continue or go back to keep your current data.
        </DialogDescription>
        <DialogFooter>
          <Button variant="outline" onClick={() => finish(false)}>
            Go back
          </Button>
          <Button variant="destructive" onClick={() => finish(true)}>
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
