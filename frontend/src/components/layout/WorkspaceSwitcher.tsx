import { useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCogNote } from "@/store/cognote-store";

export function WorkspaceSwitcher({ onNavigate }: { onNavigate: () => void }) {
  const { workspaces, activeWorkspace, selectWorkspace, createWorkspace, renameWorkspace, deleteWorkspace, streamingChatId } = useCogNote();
  const navigate = useNavigate();
  const [action, setAction] = useState<"create" | "rename" | "delete" | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const disabled = busy || streamingChatId !== null;
  const button = "rounded-md border border-border px-2 py-1 hover:bg-sidebar-accent disabled:opacity-50";

  // Return to a fresh chat when the active workspace changes.
  async function run(operation: () => Promise<void>, resetRoute: boolean) {
    setBusy(true);
    try {
      await operation();
      setAction(null);
      if (resetRoute) {
        await navigate({ to: "/" });
        onNavigate();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Workspace operation failed");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const trimmed = name.trim();
    if (action === "create" && trimmed) void run(() => createWorkspace(trimmed), true);
    if (action === "rename" && activeWorkspace && trimmed) {
      void run(() => renameWorkspace(activeWorkspace.id, trimmed), false);
    }
    if (action === "delete" && activeWorkspace) {
      void run(() => deleteWorkspace(activeWorkspace.id), true);
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-sidebar-border p-2 text-xs">
      <label className="block font-medium">
        Workspace
        <select
          value={activeWorkspace?.id ?? ""}
          disabled={disabled}
          className="mt-1 block w-full rounded-md border border-border bg-background p-2 text-sm"
          onChange={(event) => {
            const selected = workspaces.find((item) => item.id === event.target.value);
            if (selected) void run(() => selectWorkspace(selected), true);
          }}
        >
          <option value="" disabled>{busy ? "Loading…" : "Select a workspace"}</option>
          {workspaces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <div className="flex gap-2">
        <button type="button" className={button} disabled={disabled} onClick={() => { setName(""); setAction("create"); }}>Create</button>
        <button type="button" className={button} disabled={disabled || !activeWorkspace} onClick={() => { setName(activeWorkspace?.name ?? ""); setAction("rename"); }}>Rename</button>
        <button type="button" className={button} disabled={disabled || !activeWorkspace} onClick={() => setAction("delete")}>Delete</button>
      </div>
      <Dialog open={action !== null} onOpenChange={(open) => { if (!open && !busy) setAction(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{action === "delete" ? "Delete workspace" : action === "rename" ? "Rename workspace" : "Create workspace"}</DialogTitle>
            <DialogDescription>
              {action === "delete"
                ? `Permanently delete “${activeWorkspace?.name}” and its documents and conversations?`
                : "Enter a name for your workspace."}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submit}>
            {action !== "delete" && (
              <input aria-label="Workspace name" autoFocus value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} disabled={busy} className="w-full rounded-md border border-border bg-background p-2" />
            )}
            <div className="flex justify-end gap-2">
              <button type="button" className={button} disabled={busy} onClick={() => setAction(null)}>Cancel</button>
              <button type="submit" className={button} disabled={disabled || (action !== "delete" && !name.trim())}>
                {busy ? "Working…" : action === "delete" ? "Delete workspace" : "Save"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
