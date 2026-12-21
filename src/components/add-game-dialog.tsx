import { useState } from "react";
import { fetch } from "void/client";
import { z } from "zod";
import { Plus } from "@phosphor-icons/react";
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
import type { Props } from "../../pages/index.server";

type GameRow = Props["games"][number];

type PlayResult = { gameId: string; day: string; status: "completed" | "played" };

const fetchErrorSchema = z.object({
  data: z
    .object({
      error: z.string().optional(),
    })
    .optional(),
});

/** "Add game" dialog on the home page: create a game by name and link. */
export function AddGameDialog({
  onAdded,
}: {
  onAdded: (game: GameRow, plays?: Array<PlayResult>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      const data = await fetch("/api/games", {
        method: "POST",
        body: { name: trimmedName, url: url.trim() || undefined },
      });

      onAdded(data.game, "plays" in data ? data.plays : undefined);
      setOpen(false);
      setName("");
      setUrl("");
    } catch (error_) {
      const parsed = fetchErrorSchema.safeParse(error_);
      setError(
        parsed.success && parsed.data.data?.error
          ? parsed.data.data.error
          : "Couldn't add that game. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="h-9 shrink-0 sm:h-8" />}>
        <Plus className="size-3.5" aria-hidden="true" />
        <span>Add game</span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a game</DialogTitle>
          <DialogDescription>Add a puzzle you play to your monthly log.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            void submit(event);
          }}
          className="flex flex-col gap-4"
        >
          <FieldGroup>
            <Field>
              <FieldLabel>Game name</FieldLabel>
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
              {saving ? "Adding…" : "Add game"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
