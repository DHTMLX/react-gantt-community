export class PortalRegistry {

  private _portals: Map<string, React.ReactElement>;
  private _listeners: Set<(entries: [string, React.ReactElement][]) => void>

  constructor() {
    this._portals = new Map<string, React.ReactElement>();
    this._listeners = new Set<(entries: [string, React.ReactElement][]) => void>();
  }

  addListener(fn: (entries: [string, React.ReactElement][]) => void) {
    this._listeners.add(fn);

    fn([...this._portals.entries()]);
  }

  removeListener(fn: (entries: [string, React.ReactElement][]) => void) {
    this._listeners.delete(fn);
  }

  registerPortal(id: string, reactElement: React.ReactElement) {
    this._portals.set(id, reactElement);
    this._listeners.forEach(fn => fn([...this._portals.entries()]));
  }

  unregisterPortal(id: string) {
    this._portals.delete(id);
    this._listeners.forEach(fn => fn([...this._portals.entries()]));
  }

  getAllPortals() {
    return [...this._portals.entries()];
  }

  has(id: string) {
    return this._portals.has(id);
  }
};