/**
 * Contract shared by the AI chat blocks and whatever produces them (agent,
 * streaming endpoint, or mock data). A message is either plain text or one of
 * these interactive blocks; answers travel back with the block `id` and
 * `action` so the backend can match them to the question that was asked.
 */

/** Iconify icon name, e.g. `mdi:format-list-checks`. */
export type ChatIcon = string;

export interface ChatListItem {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  disabled?: boolean;
}

export interface ListBlock {
  type: "list";
  /** Unique per message — echoed back in the answer. */
  id: string;
  /** String action name for now; can become an enum/rpc name later. */
  action: string;
  title: string;
  description?: string;
  icon?: ChatIcon;
  items: ChatListItem[];
  /** Defaults to true. When false the row behaves like a radio group. */
  multi?: boolean;
  /** Minimum selections required before Continue is enabled. Defaults to 1. */
  min?: number;
  /** Maximum selections allowed (multi only). */
  max?: number;
  submitLabel?: string;
}

export interface ConfirmBlock {
  type: "confirm";
  id: string;
  action: string;
  title: string;
  description?: string;
  icon?: ChatIcon;
  yesLabel?: string;
  noLabel?: string;
}

export type ChatBlock = ListBlock | ConfirmBlock;

/** The structured reply sent back from an interactive block. */
export type ChatAnswer =
  | {
      blockId: string;
      type: "list";
      action: string;
      selectedIds: string[];
    }
  | {
      blockId: string;
      type: "confirm";
      action: string;
      value: boolean;
    };

export interface ChatBlockProps<T extends ChatBlock> {
  block: T;
  /** Not needed for a locked/read-only preview. */
  onSubmit?: (answer: ChatAnswer) => void;
  /**
   * Once present, the card locks and shows the submitted choice. Pass the
   * answer the parent stored for this block to keep the transcript stable.
   */
  answer?: ChatAnswer;
  /** Temporarily non-interactive, e.g. while the agent is thinking. */
  disabled?: boolean;
}
