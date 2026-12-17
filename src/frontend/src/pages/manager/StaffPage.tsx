import { useState } from "react";
import { Pencil, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCreateStaff, useStaff, useUpdateStaff, type StaffMember } from "@/features/manager/api";
import { useSession, type Role } from "@/lib/session";

const roleLabel: Record<Role, string> = { MANAGER: "Leder", WAITER: "Tjener", KITCHEN: "Køkken" };

// The manager adds staff and changes their role or deactivates them.
// Staff are never deleted: old orders and reservations point to them.
export default function StaffPage() {
  const staff = useStaff();
  const me = useSession();
  const [editing, setEditing] = useState<StaffMember | "new" | null>(null);
  // Shown after a new employee is added, so the manager can hand them their number
  const [created, setCreated] = useState<StaffMember | null>(null);

  const people = staff.data ?? [];
  const activeCount = people.filter((p) => p.active).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-medium">Personale</h1>
          <p className="mt-1 text-muted-foreground">{activeCount} aktive medarbejdere</p>
        </div>
        <Button className="h-11" onClick={() => setEditing("new")}>
          <Plus />
          Ny medarbejder
        </Button>
      </header>

      {created && (
        <p role="status" className="rounded-xl bg-primary/10 px-4 py-3 text-primary">
          {created.name} er oprettet med medarbejdernummer <strong className="tabular-nums">{created.staffNumber}</strong>.
          Giv nummeret til medarbejderen, så de kan logge ind.
        </p>
      )}

      {staff.isPending && <p className="py-16 text-center text-muted-foreground">Henter personale...</p>}
      {staff.isError && <p className="text-destructive">Kunne ikke hente personale.</p>}

      {staff.data && (
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="w-24 px-4 py-3 font-medium">Nr.</th>
                <th className="px-4 py-3 font-medium">Navn</th>
                <th className="w-28 px-4 py-3 font-medium">Rolle</th>
                <th className="w-28 px-4 py-3 font-medium">Status</th>
                <th className="w-px px-4 py-3">
                  <span className="sr-only">Handlinger</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p.staffId} className={`border-t ${p.active ? "" : "text-muted-foreground"}`}>
                  <td className="px-4 py-3 tabular-nums">{p.staffNumber}</td>
                  <td className="px-4 py-3">
                    {p.name}
                    {p.staffId === me?.staffId && <span className="ml-2 text-xs text-muted-foreground">(dig)</span>}
                  </td>
                  <td className="px-4 py-3">{roleLabel[p.role]}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        p.active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {p.active ? "Aktiv" : "Stoppet"}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <Button size="icon" variant="outline" aria-label={`Ret ${p.name}`} onClick={() => setEditing(p)}>
                      <Pencil />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <StaffDialog
          person={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onCreated={(p) => setCreated(p)}
        />
      )}
    </div>
  );
}

const labelClass = "flex flex-col gap-2 text-sm";
const inputClass = "w-full rounded-lg border bg-background px-4 py-3 text-sm outline-none focus:border-foreground/40";

// Add a new staff member, or change one. A manager needs a password; the others don't use one.
function StaffDialog({
  person,
  onClose,
  onCreated,
}: {
  person: StaffMember | null; // null = new
  onClose: () => void;
  onCreated: (p: StaffMember) => void;
}) {
  const [name, setName] = useState(person?.name ?? "");
  const [role, setRole] = useState<Role>(person?.role ?? "WAITER");
  const [active, setActive] = useState(person?.active ?? true);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const create = useCreateStaff();
  const update = useUpdateStaff();
  const saving = create.isPending || update.isPending;
  const serverError = create.error ?? update.error;

  const isManager = role === "MANAGER";
  // A new manager, or someone who becomes manager now, must get a password. An existing manager may keep theirs.
  const passwordRequired = isManager && !(person?.role === "MANAGER" && person.hasPassword);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return setError("Navn er påkrævet");
    if (passwordRequired && !password) return setError("En leder skal have en adgangskode");
    if (isManager && password && password.length < 6) return setError("Adgangskoden skal være mindst 6 tegn");
    setError(null);

    const pw = isManager && password ? password : null;
    if (person) {
      update.mutate({ id: person.staffId, data: { name: name.trim(), role, active, password: pw } }, { onSuccess: onClose });
    } else {
      create.mutate(
        { name: name.trim(), role, password: pw },
        {
          onSuccess: (p) => {
            onCreated(p);
            onClose();
          },
        },
      );
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{person ? `Ret ${person.staffNumber}` : "Ny medarbejder"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <label className={labelClass}>
            Navn
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </label>

          <fieldset className="grid gap-2 text-sm">
            <legend className="mb-2">Rolle</legend>
            <div role="radiogroup" className="flex rounded-xl bg-muted p-1">
              {(["WAITER", "KITCHEN", "MANAGER"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={role === r}
                  onClick={() => setRole(r)}
                  className={`h-10 flex-1 rounded-lg text-sm transition ${
                    role === r ? "bg-background font-medium shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  {roleLabel[r]}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Only managers log in with a password (group decision) */}
          {isManager && (
            <label className={labelClass}>
              {passwordRequired ? "Adgangskode" : "Ny adgangskode (valgfrit)"}
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mindst 6 tegn"
                className={inputClass}
              />
            </label>
          )}

          {/* Stopped staff can't log in, but stay in the system for the history */}
          {person && (
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-5" />
              Aktiv (kan logge ind)
            </label>
          )}

          {(error ?? serverError?.message) && (
            <p role="alert" className="text-sm text-destructive">
              {error ?? serverError?.message}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>
              Fortryd
            </Button>
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Gemmer..." : person ? "Gem ændringer" : "Opret"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
