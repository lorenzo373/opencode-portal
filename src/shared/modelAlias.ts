/**
 * Cursor routes a model through its own servers when the id matches a built-in
 * model, even if a custom OpenAI base URL is set. A prefix or suffix makes the
 * id Cursor sees different (`opencode.gemini-4-argon`) while OpenCode still
 * receives the catalog id (`gemini-4-argon`).
 */

export interface ModelAlias {
  prefix: string
  suffix: string
}

const ALIAS_CHARS = /[^A-Za-z0-9._/-]/g

/** Keep only characters that can sit inside a model id, capped so a paste can't run away. */
export function sanitizeModelAlias(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(ALIAS_CHARS, '').slice(0, 48)
}

export function modelAliasFrom(source: { modelAliasPrefix?: string; modelAliasSuffix?: string } | null | undefined): ModelAlias {
  return {
    prefix: source?.modelAliasPrefix || '',
    suffix: source?.modelAliasSuffix || ''
  }
}

/** Catalog id as Cursor should see it. Empty wrappers leave the id unchanged. */
export function aliasModelId(id: string, alias: ModelAlias | null | undefined): string {
  if (!id) return ''
  const prefix = alias?.prefix ?? ''
  const suffix = alias?.suffix ?? ''
  if (!prefix && !suffix) return id
  return `${prefix}${id}${suffix}`
}

/** Drop a leading wrapper only when a real model id would remain. */
function stripLeading(id: string, pattern: RegExp): string {
  const stripped = id.replace(pattern, '').trim()
  return stripped ? stripped : id
}

function stripEdge(id: string, edge: string, where: 'start' | 'end'): string {
  if (!edge || id.length <= edge.length) return id
  const matches = where === 'start' ? id.toLowerCase().startsWith(edge.toLowerCase()) : id.toLowerCase().endsWith(edge.toLowerCase())
  if (!matches) return id
  const stripped = (where === 'start' ? id.slice(edge.length) : id.slice(0, id.length - edge.length)).trim()
  return stripped || id
}

/**
 * Undo the built-in `opencode-go/` / `opencode/` / `opencode.` wrappers, then a
 * configured prefix or suffix. Each piece is removed on its own, and only when
 * a model id remains, so a bare catalog id still passes through.
 */
export function normalizeModelId(raw: unknown, alias?: ModelAlias | null): string {
  if (typeof raw !== 'string') return ''
  let id = raw.trim()
  id = stripLeading(id, /^\s*opencode-go\//i)
  id = stripLeading(id, /^\s*opencode\//i)
  id = stripLeading(id, /^\s*opencode\./i)
  id = stripEdge(id, alias?.prefix ?? '', 'start')
  id = stripEdge(id, alias?.suffix ?? '', 'end')
  return id
}
