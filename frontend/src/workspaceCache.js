// Owned by one mounted console. No private data is persisted between sessions.
export function workspaceCache(request) {
  const entries = new Map();
  function clear() {
    for (const item of entries.values()) item.controller.abort();
    entries.clear();
  }
  function read(path, force = false) {
    const prev = entries.get(path);
    if (prev?.pending) return prev.pending;
    if (!force && prev && Date.now() - prev.at < 15000)
      return Promise.resolve(prev.data);
    if (!prev && entries.size >= 4) {
      const oldest = entries.keys().next().value;
      entries.get(oldest).controller.abort();
      entries.delete(oldest);
    }
    const row = { controller: new AbortController() };
    entries.set(path, row);
    row.pending = request(path, null, row.controller.signal)
      .then((data) => {
        if (row.controller.signal.aborted) throw new DOMException('Request aborted', 'AbortError');
        row.at = Date.now();
        row.data = data;
        row.pending = null;
        return data;
      })
      .catch((e) => {
        if (entries.get(path) === row) entries.delete(path);
        if (row.controller.signal.aborted) throw new DOMException('Request aborted', 'AbortError');
        throw e;
      });
    return row.pending;
  }
  function peek(path) {
    const row = entries.get(path);
    return row && Date.now() - row.at < 15000 ? row.data : undefined;
  }
  return { read, clear, peek };
}
