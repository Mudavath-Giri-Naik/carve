import { upgrade } from "./upgrade";
import { confirmAction } from "@/components/shared/confirmation";
import { get, del, update } from "idb-keyval";
import { DB, Role, clock, resolve, kinds, roles } from "@/domain/model";
import { seed } from "./seed";
const key = "carve.v1";
export interface Repository {
  read(): Promise<DB>;
  save(d: DB, rev: number): Promise<void>;
  reset(): Promise<void>;
}

// The demo must work in sandboxed previews and private browsing as well as normal tabs.
let snapshot: DB | undefined;
let volatile = false;
const transient = new Map<string, string>();
let sessionOnly = false;
export const tab = {
  getItem(k: string) {
    if (!sessionOnly)
      try {
        return window.sessionStorage.getItem(k);
      } catch {
        sessionOnly = true;
      }
    return transient.get(k) ?? null;
  },
  setItem(k: string, v: string) {
    transient.set(k, v);
    if (!sessionOnly)
      try {
        window.sessionStorage.setItem(k, v);
      } catch {
        sessionOnly = true;
      }
  },
  removeItem(k: string) {
    transient.delete(k);
    if (!sessionOnly)
      try {
        window.sessionStorage.removeItem(k);
      } catch {
        sessionOnly = true;
      }
  },
};
function valid(d: DB | undefined): d is DB {
  return (
    !!d &&
    Number.isInteger(d.rev) &&
    Array.isArray(d.people) &&
    !!d.people.length &&
    d.people.every(
      (p) => p && Array.isArray(p.roles) && typeof p.email === "string",
    ) &&
    Array.isArray(d.teams) &&
    Array.isArray(d.projects) &&
    !!d.prefs &&
    kinds.every((k) => Array.isArray(d[k])) &&
    d.people.some(
      (p) =>
        p.id === "C1001" &&
        p.active &&
        p.roles.includes("Employee") &&
        p.email === "priya@carve.example",
    )
  );
}
async function storage<T>(fn: () => Promise<T>): Promise<T | undefined> {
  if (volatile) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      fn(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(Error("Storage timeout")), 2500);
      }),
    ]);
  } catch {
    volatile = true;
  } finally {
    clearTimeout(timer);
  }
}
export const repo: Repository = {
  async read() {
    const saved = await storage(() => get<DB>(key));
    if (valid(saved)) snapshot = upgrade(saved, clock());
    else if (!volatile || !snapshot) snapshot = seed(clock());
    return snapshot!;
  },
  async save(d, rev) {
    let conflict = false;
    if (volatile && snapshot && snapshot.rev !== rev)
      throw Error("Data changed. Refresh and retry.");
    await storage(() =>
      update<DB>(key, (old) => {
        if (valid(old) && old.rev !== rev) {
          conflict = true;
          return old;
        }
        return d;
      }),
    );
    if (conflict) throw Error("Data changed. Refresh and retry.");
    snapshot = d;
  },
  async reset() {
    snapshot = undefined;
    volatile = false;
    await storage(() => del(key));
  },
};
export function changes() {
  try {
    return new BroadcastChannel("carve.changes");
  } catch {
    return null;
  }
}
export const identity = async () => " Priya@carve.example ";
export function session(): { id: string; role: Role } | null {
  try {
    const s = JSON.parse(tab.getItem(key) || "null");
    return typeof s?.id === "string" && roles.includes(s.role) ? s : null;
  } catch {
    tab.removeItem(key);
    return null;
  }
}
export function login(db: DB, email: string) {
  const p = resolve(db, email);
  if (!p) {
    tab.removeItem(key);
    return;
  }
  activate(p.id, p.view);
  return p;
}
export function activate(id: string, role: Role) {
  const old = session();
  if (old) tab.removeItem("chat" + old.id + old.role);
  tab.setItem(key, JSON.stringify({ id, role }));
  window.dispatchEvent(new Event("carve-identity"));
}
export function logout() {
  const old = session();
  if (old) tab.removeItem("chat" + old.id + old.role);
  tab.removeItem("fail");
  tab.removeItem(key);
  location.replace("/login");
}
export async function reset() {
  if (
    await confirmAction("Erase shared changes and restore all demo records?")
  ) {
    await repo.reset();
    logout();
  }
}
