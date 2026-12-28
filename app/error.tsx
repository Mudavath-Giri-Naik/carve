"use client";
import { Button } from "@/components/ui/button";
import { reset } from "@/data/repo";
export default function ErrorPage(props: { reset: () => void }) {
  return (
    <main className="p-10">
      Workspace unavailable <Button onClick={props.reset}>Retry</Button>{" "}
      <Button onClick={reset}>Reset demo data</Button>
    </main>
  );
}
