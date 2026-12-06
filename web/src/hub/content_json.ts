// Hub content-JSON loader. import.meta.glob patterns are rooted at this file,
// so ports outside src/hub reuse this module rather than trying to glob from a deep port.
// Paths passed to loadContentJson are repository-relative (for example
// "content/sequence/level1_draft.json"), never absolute developer-machine paths.

const jsonModules = import.meta.glob('../../../{fixtures,content}/**/*.json', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, unknown>;

function contentModuleKey(path: string): string {
  if (path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path)) {
    throw new Error(`loadContentJson: absolute paths are not allowed ('${path}')`);
  }
  if (path.includes('\\\\')) {
    throw new Error(`loadContentJson: use forward slashes in repository-relative paths ('${path}')`);
  }
  const normalized = path.replace(/^\.\//, '');
  const parts = normalized.split('/');
  if (parts.some((part) => !part || part === '.' || part === '..')) {
    throw new Error(`loadContentJson: invalid repository-relative path '${path}'`);
  }
  if (parts[0] !== 'content' && parts[0] !== 'fixtures') {
    throw new Error(`loadContentJson: path must start with content/ or fixtures/ ('${path}')`);
  }
  return `../../../${normalized}`;
}

export function loadContentJson(path: string): any {
  const key = contentModuleKey(path);
  const raw = jsonModules[key];
  const text = typeof raw === 'string' ? raw : (raw as any)?.default;
  if (typeof text !== 'string') {
    throw new Error(`loadContentJson: no bundled JSON for ${key} (got ${typeof raw})`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`loadContentJson: invalid JSON in ${path}: ${String(error)}`);
  }
}

export function loadHubQuestsDoc(): any {
  return loadContentJson('content/quests.json');
}
