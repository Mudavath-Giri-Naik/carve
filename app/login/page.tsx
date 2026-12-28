"use client";
import { ArrowRight, LoaderCircle, LockKeyhole } from "lucide-react";
import Image from "next/image";
import { Ocean } from "../ocean";
import styles from "../home.module.css";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { login, identity, repo, reset } from "@/data/repo";
import { useRouter } from "next/navigation";
import { useAppearance } from "@/components/shared/appearance";
import { landing } from "@/domain/ops";
export default function Login() {
  const router = useRouter();
  useAppearance("Dark");
  const [state, set] = useState("");
  async function enter() {
    if (state === "Opening workspace…") return;
    set("Opening workspace…");
    try {
      const db = await repo.read(),
        p = login(db, await identity());
      if (p) router.push(landing(db, p.view));
      else set("Access unavailable");
    } catch {
      set("Unable to open this demo.");
    }
  }

  const pending = state.startsWith("Opening");
  return (
    <main
      className={
        styles.sky +
        " relative isolate flex min-h-svh flex-col overflow-hidden px-[6%] text-[#091e42] dark:text-slate-50 md:px-[7%]"
      }
    >
      <Ocean />
      <div className="mx-auto flex w-full max-w-[1536px] items-center gap-2.5 pt-[clamp(22px,5vh,64px)] text-[22px] font-bold tracking-[.13em] md:text-2xl">
        <Image
          alt=""
          src="/icon.svg"
          width={42}
          height={42}
          unoptimized
          className="size-9 md:size-11"
        />
        CARVE
      </div>
      <section className="mx-auto my-auto grid w-full max-w-[1536px] items-center gap-8 pt-8 pb-[19svh] [@media(max-height:650px)_and_(max-width:767px)]:pb-7 md:grid-cols-[1.35fr_1fr] md:gap-[4vw] md:pb-[22svh]">
        <div className={styles.enter}>
          <h1 className="text-[clamp(2.3rem,11vw,4.7rem)] leading-[1.03] font-semibold tracking-[-.055em] md:text-[min(6.25vw,7rem)]">
            Your next <span className={styles.ink}>wave</span>
            <br /> starts here.
          </h1>
          <p className="mt-4 text-[clamp(.96rem,1.45vw,1.48rem)] tracking-[-.018em] text-[#48627c] dark:text-slate-300 md:mt-6">
            Ride the wave, shape the future.
          </p>
        </div>
        <Card
          className={
            styles.enter +
            " w-full max-w-[456px] items-center gap-0 rounded-[28px] border-white bg-white/95 dark:border-white/15 dark:bg-[#0d203b]/95 dark:text-white px-[clamp(1.25rem,3vw,3rem)] py-7 text-[#091e42] shadow-[0_25px_80px_-30px_#2262ad4d,0_4px_10px_#4565a009] max-md:justify-self-center md:justify-self-end md:py-11 [@media(max-height:650px)]:py-5"
          }
          style={{ animationDelay: "120ms" }}
        >
          <div className="relative mb-5 grid size-16 place-items-center rounded-full bg-blue-50 dark:bg-blue-400/15 md:mb-7 md:size-20">
            <span className={styles.halo} />
            <span className={styles.halo} style={{ animationDelay: "-2.4s" }} />
            <Image
              alt=""
              width={52}
              height={52}
              unoptimized
              src="/icon.svg"
              className="relative size-11 md:size-14"
            />
          </div>
          <h2 className="text-center text-[clamp(1.4rem,2.35vw,2.15rem)] leading-tight font-semibold tracking-[-.047em]">
            Welcome to Carve.
          </h2>
          <Button
            className="group mt-6 h-[54px] w-full gap-3 rounded-[14px] bg-[#0a2148] dark:bg-blue-600 dark:hover:bg-blue-500 px-2 text-[clamp(.78rem,1.05vw,1rem)] text-white shadow-[0_6px_16px_#102c5c21] transition-all duration-200 hover:bg-blue-700 md:mt-9 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0"
            disabled={pending}
            aria-busy={pending}
            onClick={enter}
          >
            {pending ? (
              <>
                <LoaderCircle className="motion-safe:animate-spin" />
                {state}
              </>
            ) : (
              <>
                Sign in with Microsoft 365
                <ArrowRight className="size-[18px] transition-transform motion-safe:group-hover:translate-x-1" />
              </>
            )}
          </Button>
          {state && !pending ? (
            <div className="mt-4 text-center" role="alert">
              {state}{" "}
              <Button variant="outline" onClick={reset}>
                Reset
              </Button>
            </div>
          ) : (
            <p className="mt-5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-300">
              <LockKeyhole className="size-3.5" />
              Demo environment
            </p>
          )}
        </Card>
      </section>
    </main>
  );
}
