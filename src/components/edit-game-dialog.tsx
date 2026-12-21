import { useState } from "react";
import { fetch } from "void/client";
import { PencilSimple } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Props } from "../../pages/manage.server";

type GameRow = Props["games"][number];

/** "Edit" dialog on the manage page: rename a game or update its link. */
export function EditGameDialog({
  game,
  onSaved,
}: {
  game: GameRow;
  onSaved: (game: GameRow) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(game.name);
  const [url, setUrl] = useState(game.url ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Name can't be empty.");

      return;
    }

    setSaving(true);
    setError(null);

    try {
      const { game: updated } = await fetch(`/api/games/[id]`, {
        params: { id: game.id },
        method: "PATCH",
        body: { name: trimmedName, url: url.trim() },
      });

      onSaved(updated);
      setOpen(false);
    } catch {
      setError("Couldn't save those changes. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);

        if (!next) {
          setName(game.name);
          setUrl(game.url ?? "");
          setError(null);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            aria-label={`Edit ${game.name}`}
          />
        }
      >
        <PencilSimple className="size-3.5" aria-hidden="true" />
        <span>Edit</span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit game</DialogTitle>
          <DialogDescription>Rename it or update its link.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            void submit(event);
          }}
          className="flex flex-col gap-4"
        >
          <FieldGroup>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Wordle"
                required
                maxLength={80}
                className="h-9 sm:h-8"
              />
            </Field>
            <Field>
              <FieldLabel>Link</FieldLabel>
              <Input
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://nytimes.com/games/wordle"
                type="url"
                maxLength={300}
                className="h-9 sm:h-8"
              />
            </Field>
          </FieldGroup>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" className="h-9 sm:h-8" />}>
              Cancel
            </DialogClose>
            <Button type="submit" className="h-9 sm:h-8" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
