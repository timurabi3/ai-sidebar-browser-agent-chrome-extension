import type { PageContext } from '../../lib/types';

// Keep drafts in this panel's memory only. An attachment can finish after the
// user switches threads, clears a draft, or deletes the requesting chat.
export interface Draft {
  text: string;
  attachment: PageContext | null;
  attaching: symbol | null;
}

export const emptyDraft: Draft = { text: '', attachment: null, attaching: null };

export type DraftEvent =
  | { type: 'edit'; text: string }
  | { type: 'attach'; request: symbol }
  | { type: 'attached'; request: symbol; context: PageContext | null }
  | { type: 'remove' }
  | { type: 'clear' };

type Action = { id: string; event: DraftEvent } | { retain: string[] };

export function reduceDrafts(drafts: Map<string, Draft>, action: Action): Map<string, Draft> {
  if ('retain' in action) {
    const ids = new Set(action.retain);
    const kept = new Map([...drafts].filter(([id]) => ids.has(id)));
    return kept.size === drafts.size ? drafts : kept;
  }

  const { id, event } = action;
  const draft = drafts.get(id) ?? emptyDraft;
  let next: Draft;
  switch (event.type) {
    case 'edit':
      next = { ...draft, text: event.text };
      break;
    case 'attach':
      next = { ...draft, attaching: event.request };
      break;
    case 'attached':
      if (draft.attaching !== event.request) return drafts;
      next = { ...draft, attachment: event.context ?? draft.attachment, attaching: null };
      break;
    case 'remove':
      next = { ...draft, attachment: null, attaching: null };
      break;
    case 'clear':
      next = emptyDraft;
      break;
  }

  const changed = new Map(drafts);
  if (next.text || next.attachment || next.attaching) changed.set(id, next);
  else changed.delete(id);
  return changed;
}
