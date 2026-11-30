import type { ComponentType } from "react";
import { ConfirmBlock } from "./ConfirmBlock";
import { ListBlock } from "./ListBlock";
import type { ChatBlock, ChatBlockProps } from "./types";

type BlockRegistry = {
  [K in ChatBlock["type"]]: ComponentType<
    ChatBlockProps<Extract<ChatBlock, { type: K }>>
  >;
};

/**
 * Add a new interactive component here and to the `ChatBlock` union — the chat
 * transcript itself never needs to change.
 */
export const chatBlockRegistry: BlockRegistry = {
  list: ListBlock,
  confirm: ConfirmBlock,
};

export interface ChatBlockRendererProps extends ChatBlockProps<ChatBlock> {}

export function ChatBlockRenderer({
  block,
  ...props
}: ChatBlockRendererProps) {
  // Safe: registry keys are exactly the union's discriminant values.
  const Component = chatBlockRegistry[block.type] as ComponentType<
    ChatBlockProps<ChatBlock>
  >;
  return <Component block={block} {...props} />;
}
