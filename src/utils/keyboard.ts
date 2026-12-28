import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';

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
  const ui = useUiStore.getState();
  const sim = useSimulationStore.getState();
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
    if (ui.probeMode !== 'none') {
      ui.setProbeMode('none');
      return true;
    }
    if (ui.isWireMenuOpen) {
      ui.setWireMenuOpen(false);
      return true;
    }
    if (ui.isShelfOpen) {
      ui.setShelfOpen(false);
      return true;
    }
    if (ui.isInspectorOpen) {
      ui.setInspectorOpen(false);
      return true;
    }
    if (ui.isMultimeterOpen) {
      ui.setMultimeterOpen(false);
      return true;
    }
    if (ui.isScopeOpen) {
      ui.setScopeOpen(false);
      return true;
    }
    if (sim.isCodeDrawerOpen) {
      sim.setCodeDrawerOpen(false);
      return true;
    }
    if (sim.isSerialOpen) {
      sim.setSerialOpen(false);
      return true;
    }
    if (sim.isMentorOpen) {
      sim.setMentorOpen(false);
      return true;
    }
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

  if (!e.ctrlKey && !e.metaKey) {
    if (lower === 'r') {
      e.preventDefault();
      store.rotateSelected();
      return true;
    }
    if (lower === 'v') {
      store.setActiveTool('select');
      return true;
    }
    if (lower === 'w') {
      store.setActiveTool('wire');
      return true;
    }
    if (lower === 'b' || lower === 'p') {
      ui.toggleShelf();
      return true;
    }
    if (lower === 'i') {
      ui.toggleInspector();
      return true;
    }
    if (lower === 'o') {
      ui.toggleScope();
      return true;
    }
    if (lower === 'u') {
      ui.toggleMultimeter();
      return true;
    }
    if (lower === 'c') {
      sim.setCodeDrawerOpen(!sim.isCodeDrawerOpen);
      return true;
    }
    if (lower === 'm') {
      sim.setSerialOpen(!sim.isSerialOpen);
      return true;
    }
    if (lower === 'k') {
      sim.setMentorOpen(!sim.isMentorOpen);
      return true;
    }
    if (e.key === ' ') {
      e.preventDefault();
      store.toggleRunning();
      return true;
    }
  }

  return false;
}
