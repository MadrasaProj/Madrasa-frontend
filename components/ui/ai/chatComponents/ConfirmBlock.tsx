import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Item, ItemContent, ItemTitle } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { BlockIcon } from "./BlockIcon";
import type { ChatAnswer, ChatBlockProps, ConfirmBlock as ConfirmBlockData } from "./types";

/** A yes/no decision card. `action` is kept as a plain string for now. */
export function ConfirmBlock({
  block,
  onSubmit,
  answer,
  disabled = false,
}: ChatBlockProps<ConfirmBlockData>) {
  const locked = !!answer;
  const chosen = answer?.type === "confirm" ? answer.value : undefined;
  const canInteract = !locked && !disabled;

  function reply(value: boolean) {
    if (!canInteract) return;
    const payload: ChatAnswer = {
      blockId: block.id,
      type: "confirm",
      action: block.action,
      value,
    };
    onSubmit?.(payload);
  }

  return (
    <Card className="gap-0 rounded-xl bg-card py-0 shadow-none ring-0">
      <CardHeader className="flex flex-row items-start gap-3 px-4 pt-4 pb-3">
        <BlockIcon icon={block.icon} />
        <ItemContent className="min-w-0 flex-1 gap-0.5">
          <CardTitle className="text-[0.9375rem] leading-snug font-semibold">
            {block.title}
          </CardTitle>
          {block.description ? (
            <CardDescription className="text-xs">
              {block.description}
            </CardDescription>
          ) : null}
        </ItemContent>
        {locked ? (
          <Item
            size="xs"
            variant="muted"
            className="w-auto shrink-0 rounded-full border-0 bg-muted px-2 py-1"
          >
            <ItemTitle className="text-[0.6875rem] text-muted-foreground">
              Submitted
            </ItemTitle>
          </Item>
        ) : null}
      </CardHeader>

      <CardContent className="grid grid-cols-2 gap-2.5 px-4 pb-4">
        <Button
          type="button"
          variant="ghost"
          disabled={!canInteract}
          onClick={() => reply(true)}
          aria-pressed={chosen === true}
          className={cn(
            "h-auto gap-2 border-0 px-3 py-3 text-sm font-medium",
            chosen === true
              ? "bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
              : "bg-muted/60 hover:bg-emerald-500/10",
            !canInteract && chosen !== true && "opacity-60"
          )}
        >
          <Check className="size-4" strokeWidth={2.5} />
          {block.yesLabel ?? "Yes"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={!canInteract}
          onClick={() => reply(false)}
          aria-pressed={chosen === false}
          className={cn(
            "h-auto gap-2 border-0 px-3 py-3 text-sm font-medium",
            chosen === false
              ? "bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:text-rose-300"
              : "bg-muted/60 hover:bg-rose-500/10",
            !canInteract && chosen !== false && "opacity-60"
          )}
        >
          <X className="size-4" strokeWidth={2.5} />
          {block.noLabel ?? "No"}
        </Button>
      </CardContent>

      {locked ? (
        <CardFooter className="border-0 bg-transparent px-4 py-2.5">
          <CardDescription className="text-xs">
            You answered{" "}
            <span className="font-semibold text-foreground">
              {chosen ? "Yes" : "No"}
            </span>
          </CardDescription>
        </CardFooter>
      ) : null}
    </Card>
  );
}
