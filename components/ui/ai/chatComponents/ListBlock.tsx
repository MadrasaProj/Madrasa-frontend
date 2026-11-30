import { useEffect, useState } from "react";
import { Check, ChevronRight, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { BlockIcon } from "./BlockIcon";
import type { ChatAnswer, ChatBlockProps, ListBlock as ListBlockData } from "./types";

/**
 * Multi-select list by default. Rows are shadcn Items rendered as buttons;
 * selection is shown with surface tint and a check, never a border or shadow.
 * Passing `answer` locks the card on its submitted choice.
 */
export function ListBlock({
  block,
  onSubmit,
  answer,
  disabled = false,
}: ChatBlockProps<ListBlockData>) {
  const multi = block.multi ?? true;
  const min = block.min ?? 1;
  const locked = !!answer;
  const finalSelected =
    answer?.type === "list" ? answer.selectedIds : undefined;
  const [selected, setSelected] = useState<string[]>(finalSelected ?? []);

  // A renderer may reuse this component for a different block in the transcript.
  useEffect(() => {
    setSelected([]);
  }, [block.id]);

  const selectedIds = finalSelected ?? selected;
  const canInteract = !locked && !disabled;

  function toggle(id: string, itemDisabled: boolean) {
    if (!canInteract || itemDisabled) return;
    setSelected((prev) => {
      if (!multi) return [id];
      if (prev.includes(id)) return prev.filter((value) => value !== id);
      if (block.max !== undefined && prev.length >= block.max) return prev;
      return [...prev, id];
    });
  }

  function proceed() {
    if (!canInteract || selectedIds.length < min) return;
    const payload: ChatAnswer = {
      blockId: block.id,
      type: "list",
      action: block.action,
      selectedIds,
    };
    onSubmit?.(payload);
  }

  return (
    <Card className="gap-0 rounded-xl bg-card py-0 shadow-none ring-0">
      <CardHeader className="flex flex-row items-start gap-3 px-4 pt-4 pb-2">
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
          <CardDescription className="text-[0.6875rem] text-muted-foreground/80">
            {multi ? "Select all that apply" : "Choose one"}
          </CardDescription>
        </ItemContent>
        {locked ? (
          <Item
            size="xs"
            variant="muted"
            className="w-auto shrink-0 gap-1 rounded-full border-0 bg-primary/10 px-2 py-1 text-primary"
          >
            <Check className="size-3" strokeWidth={3} />
            <ItemTitle className="text-[0.6875rem] text-primary">
              Submitted
            </ItemTitle>
          </Item>
        ) : null}
      </CardHeader>

      <CardContent className="flex flex-col gap-1.5 px-4 pb-3">
        {block.items.map((item) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <Item
              key={item.id}
              render={
                <button
                  type="button"
                  role={multi ? "checkbox" : "radio"}
                  aria-checked={isSelected}
                  aria-disabled={item.disabled || !canInteract}
                />
              }
              variant={isSelected ? "muted" : "default"}
              onClick={() => toggle(item.id, !!item.disabled)}
              className={cn(
                "w-full cursor-pointer gap-3 rounded-xl border-0 px-3 py-3",
                isSelected
                  ? "bg-primary/10 text-primary"
                  : "bg-muted/40 hover:bg-muted/80",
                !canInteract && "cursor-default",
                item.disabled && !isSelected && "opacity-50"
              )}
            >
              <ItemMedia
                variant="icon"
                className={cn(
                  "size-[1.15rem] shrink-0 items-center justify-center bg-transparent",
                  isSelected ? "text-primary" : "text-muted-foreground/50"
                )}
              >
                {isSelected ? (
                  <Check className="size-full" strokeWidth={3} />
                ) : (
                  <Circle className="size-full" />
                )}
              </ItemMedia>
              <ItemContent className="min-w-0 gap-0.5">
                <ItemTitle className="line-clamp-none">{item.title}</ItemTitle>
                {item.description ? (
                  <ItemDescription className="text-xs">
                    {item.description}
                  </ItemDescription>
                ) : null}
                {item.tags?.length ? (
                  <ItemFooter className="mt-1 flex-wrap justify-start gap-1.5">
                    {item.tags.map((tag) => (
                      <Item
                        key={tag}
                        size="xs"
                        variant="muted"
                        className="w-auto shrink-0 gap-0 rounded-md border-0 bg-muted px-1.5 py-0.5"
                      >
                        <ItemTitle className="text-[0.6875rem] font-medium text-muted-foreground">
                          {tag}
                        </ItemTitle>
                      </Item>
                    ))}
                  </ItemFooter>
                ) : null}
              </ItemContent>
            </Item>
          );
        })}
      </CardContent>

      <CardFooter className="justify-between gap-3 border-0 bg-transparent px-4 py-3">
        <CardDescription className="text-xs tabular-nums">
          {locked
            ? `${selectedIds.length} selected · ${selectedIds.join(", ")}`
            : `${selectedIds.length} selected${
                block.max !== undefined && multi ? ` / max ${block.max}` : ""
              }`}
        </CardDescription>
        {locked ? null : (
          <Button
            type="button"
            size="sm"
            onClick={proceed}
            disabled={!canInteract || selectedIds.length < min}
            className="border-0"
          >
            {block.submitLabel ?? "Continue"}
            <ChevronRight className="size-4" />
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
