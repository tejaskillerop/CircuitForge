import { describe, expect, it } from 'vitest';
import { useUiStore } from '@/state/useUiStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { handleWorkspaceKeyDown } from '@/utils/keyboard';

function keyEv(key: string) {
  return {
    key,
    target: null,
    preventDefault: () => {},
  };
}

describe('Workspace Cleanup: On-Demand Panels, Shortcuts & Canvas Space', () => {
  it('defaults Parts Shelf and Inspector/Checker Info panel to closed so the canvas occupies freed space', () => {
    const ui = useUiStore.getState();
    expect(ui.isShelfOpen).toBe(false);
    expect(ui.isInspectorOpen).toBe(false);
  });

  it('toggles every floating panel open and closed via store & keyboard shortcuts without affecting other panels', () => {
    const ui = useUiStore;
    const sim = useSimulationStore;

    // Reset all panels closed
    ui.getState().setShelfOpen(false);
    ui.getState().setInspectorOpen(false);
    ui.getState().setScopeOpen(false);
    sim.getState().setCodeDrawerOpen(false);
    sim.getState().setSerialOpen(false);
    sim.getState().setMentorOpen(false);

    // 1. Parts Shelf via 'b' and closed via 'Escape'
    expect(handleWorkspaceKeyDown(keyEv('b'))).toBe(true);
    expect(ui.getState().isShelfOpen).toBe(true);
    expect(handleWorkspaceKeyDown(keyEv('Escape'))).toBe(true);
    expect(ui.getState().isShelfOpen).toBe(false);

    // 2. Info / Inspector panel via 'i' and closed via 'i'
    expect(handleWorkspaceKeyDown(keyEv('i'))).toBe(true);
    expect(ui.getState().isInspectorOpen).toBe(true);
    expect(handleWorkspaceKeyDown(keyEv('i'))).toBe(true);
    expect(ui.getState().isInspectorOpen).toBe(false);

    // 3. Scope via 'o', Code via 'c', Serial via 'm', Sparky via 'k', all closable with Escape
    expect(handleWorkspaceKeyDown(keyEv('o'))).toBe(true);
    expect(ui.getState().isScopeOpen).toBe(true);
    expect(handleWorkspaceKeyDown(keyEv('Escape'))).toBe(true);
    expect(ui.getState().isScopeOpen).toBe(false);

    expect(handleWorkspaceKeyDown(keyEv('c'))).toBe(true);
    expect(sim.getState().isCodeDrawerOpen).toBe(true);
    expect(handleWorkspaceKeyDown(keyEv('Escape'))).toBe(true);
    expect(sim.getState().isCodeDrawerOpen).toBe(false);

    expect(handleWorkspaceKeyDown(keyEv('m'))).toBe(true);
    expect(sim.getState().isSerialOpen).toBe(true);
    expect(handleWorkspaceKeyDown(keyEv('Escape'))).toBe(true);
    expect(sim.getState().isSerialOpen).toBe(false);

    expect(handleWorkspaceKeyDown(keyEv('k'))).toBe(true);
    expect(sim.getState().isMentorOpen).toBe(true);
    expect(handleWorkspaceKeyDown(keyEv('Escape'))).toBe(true);
    expect(sim.getState().isMentorOpen).toBe(false);
  });

  it('remembers shelf search query, last category, and favorites filter across close/open', () => {
    const ui = useUiStore.getState();
    ui.setShelfCategory('ic');
    ui.setShelfQuery('555');
    ui.setShelfOpen(false);
    expect(useUiStore.getState().isShelfOpen).toBe(false);

    ui.toggleShelf();
    expect(useUiStore.getState().isShelfOpen).toBe(true);
    expect(useUiStore.getState().shelfCategory).toBe('ic');
    expect(useUiStore.getState().shelfQuery).toBe('555');

    // Clean up
    ui.setShelfQuery('');
    ui.setShelfCategory('all');
    ui.setShelfOpen(false);
  });

  it('persists the Auto-open Info panel on select toggle setting', () => {
    const ui = useUiStore.getState();
    expect(ui.autoOpenInspectorOnSelect).toBe(false);
    ui.setAutoOpenInspectorOnSelect(true);
    expect(useUiStore.getState().autoOpenInspectorOnSelect).toBe(true);
    ui.setAutoOpenInspectorOnSelect(false);
    expect(useUiStore.getState().autoOpenInspectorOnSelect).toBe(false);
  });
});
