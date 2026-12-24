import { useCircuitStore } from '@/state/useCircuitStore';

export function isTextEditingElement(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as {
    tagName?: string;
    isContentEditable?: boolean;
    closest?: (selector: string) => unknown;
  };
  const tag = el.tagName?.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  if (
    typeof el.closest === 'function' &&
    el.closest('[contenteditable="true"], .monaco-editor, [role="textbox"]')
  ) {
    return true;
  }
  return false;
}

export interface KeyboardEventLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  defaultPrevented?: boolean;
  target: EventTarget | null;
  preventDefault: () => void;
}

export function handleWorkspaceKeyDown(e: KeyboardEventLike): boolean {
  if (isTextEditingElement(e.target)) {
    return false;
  }

  const store = useCircuitStore.getState();
  const lower = e.key.toLowerCase();

  if ((e.ctrlKey || e.metaKey) && lower === 'a') {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      window.getSelection?.()?.removeAllRanges();
    }
    store.selectAll();
    return true;
  }

  if ((e.ctrlKey || e.metaKey) && lower === 'z') {
    e.preventDefault();
    if (e.shiftKey) store.redo();
    else store.undo();
    return true;
  }

  if ((e.ctrlKey || e.metaKey) && lower === 'y') {
    e.preventDefault();
    store.redo();
    return true;
  }

  if (e.key === 'Escape') {
    if (e.defaultPrevented) return false;
    if (
      store.selectedPartIds.length > 0 ||
      store.selectedWireIds.length > 0 ||
      store.selectedWireId
    ) {
      store.clearSelection();
      return true;
    }
    return false;
  }

  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault();
    store.deleteSelected();
    return true;
  }

  if (lower === 'r' && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    store.rotateSelected();
    return true;
  }

  if (lower === 'v' && !e.ctrlKey && !e.metaKey) {
    store.setActiveTool('select');
    return true;
  }

  if (lower === 'w' && !e.ctrlKey && !e.metaKey) {
    store.setActiveTool('wire');
    return true;
  }

  if (e.key === ' ') {
    e.preventDefault();
    store.toggleRunning();
    return true;
  }

  return false;
}
