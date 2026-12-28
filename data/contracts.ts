import type { Entry, Person, Role, Team } from "@/domain/model";
export type Result<T> =
  | { ok: true; value: T }
  | {
      ok: false;
      kind: "validation" | "conflict" | "unavailable" | "forbidden";
      message: string;
      fields?: Record<string, string>;
    };
export type Actor = { personId: string; view: Role; revision: number };
export interface WorkplaceAdapter {
  resolveIdentity(
    email: string,
    signal?: AbortSignal,
  ): Promise<Result<Pick<Person, "id" | "roles" | "view">>>;
  searchEmployees(
    actor: Actor,
    query: {
      search: string;
      department?: string;
      page: number;
      size: number;
      sort: "name" | "id";
    },
    signal?: AbortSignal,
  ): Promise<
    Result<{
      rows: Pick<Person, "id" | "name" | "email" | "job" | "dept">[];
      total: number;
    }>
  >;
  saveTimesheet(
    actor: Actor,
    date: string,
    rows: Entry[],
  ): Promise<Result<Entry[]>>;
  decideLeave(
    actor: Actor,
    id: string,
    decision: { status: "Approved" } | { status: "Declined"; reason: string },
  ): Promise<Result<Entry>>;
  updateAssignment(
    actor: Actor,
    team: Team,
    effectiveDate: string,
  ): Promise<Result<Team>>;
}
