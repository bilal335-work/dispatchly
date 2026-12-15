export interface DispatchRealtimeEvent {
  type: "job.created" | "job.updated" | "job.transitioned" | "note.added";
  companyId: string;
  jobId: string;
  statusToken?: string;
  timestamp: string;
}

type CompanyListener = (event: DispatchRealtimeEvent) => void;
type TokenListener = (event: DispatchRealtimeEvent) => void;

interface RealtimeHubState {
  companyListeners: Map<string, Set<CompanyListener>>;
  tokenListeners: Map<string, Set<TokenListener>>;
}

const globalForRealtime = globalThis as unknown as {
  __dispatchlyRealtime?: RealtimeHubState;
};

function getHubState(): RealtimeHubState {
  if (!globalForRealtime.__dispatchlyRealtime) {
    globalForRealtime.__dispatchlyRealtime = {
      companyListeners: new Map(),
      tokenListeners: new Map(),
    };
  }
  return globalForRealtime.__dispatchlyRealtime;
}

export function subscribeCompanyEvents(
  companyId: string,
  listener: CompanyListener
): () => void {
  const hub = getHubState();
  let set = hub.companyListeners.get(companyId);
  if (!set) {
    set = new Set();
    hub.companyListeners.set(companyId, set);
  }
  set.add(listener);

  return () => {
    const current = hub.companyListeners.get(companyId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      hub.companyListeners.delete(companyId);
    }
  };
}

export function subscribeTokenEvents(
  statusToken: string,
  listener: TokenListener
): () => void {
  const hub = getHubState();
  let set = hub.tokenListeners.get(statusToken);
  if (!set) {
    set = new Set();
    hub.tokenListeners.set(statusToken, set);
  }
  set.add(listener);

  return () => {
    const current = hub.tokenListeners.get(statusToken);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      hub.tokenListeners.delete(statusToken);
    }
  };
}

export function emitDispatchEvent(event: DispatchRealtimeEvent): void {
  const hub = getHubState();
  const companySet = hub.companyListeners.get(event.companyId);
  if (companySet) {
    for (const listener of companySet) {
      listener(event);
    }
  }

  if (event.statusToken) {
    const tokenSet = hub.tokenListeners.get(event.statusToken);
    if (tokenSet) {
      for (const listener of tokenSet) {
        listener(event);
      }
    }
  }
}
