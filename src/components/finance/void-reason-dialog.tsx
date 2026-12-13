import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const MIN_VOID_REASON = 3;

// In-app replacement for window.prompt("Reason for voiding …?"). Rendered as a
// sibling of the detail dialog it was opened from, so Radix stacks it on top.
export function VoidReasonDialog({
  title,
  description,
  confirmLabel = "Void",
  pending,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  confirmLabel?: string;
  pending?: boolean;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onCancel()}>
      <DialogContent style={{ maxWidth: 440 }}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          className="student-form"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (trimmed.length >= MIN_VOID_REASON) onConfirm(trimmed);
          }}
        >
          <label>
            Reason
            <textarea
              required
              autoFocus
              rows={3}
              minLength={MIN_VOID_REASON}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is this being voided?"
            />
          </label>
          <div className="drawer-actions">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="destructive"
              disabled={pending || trimmed.length < MIN_VOID_REASON}
            >
              {pending ? "Voiding…" : confirmLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
