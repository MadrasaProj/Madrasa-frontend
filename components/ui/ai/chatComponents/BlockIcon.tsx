import { Icon } from "@iconify/react";
import { Sparkles } from "lucide-react";
import { Item } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import type { ChatIcon } from "./types";

interface BlockIconProps {
  icon?: ChatIcon;
  className?: string;
  iconClassName?: string;
}

/** Tinted icon tile built from the shadcn Item primitive. */
export function BlockIcon({ icon, className, iconClassName }: BlockIconProps) {
  return (
    <Item
      size="xs"
      className={cn(
        "flex size-6 w-6 shrink-0 items-center justify-center rounded-lg border-0 bg-transparent p-0 text-primary",
        className
      )}
    >
      {icon ? (
        <Icon icon={icon} className={cn("size-full", iconClassName)} />
      ) : (
        <Sparkles className={cn("size-full", iconClassName)} />
      )}
    </Item>
  );
}
