"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { session } from "@/data/repo";
import { home } from "@/domain/model";
import Loading from "./loading";

export default function Start() {
  const router = useRouter();
  useEffect(() => {
    router.replace(home(session()?.role ?? "Employee"));
  }, [router]);
  return <Loading />;
}
