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

/**
 * Undo a configured wrapper, and the historical `opencode-go/` / `opencode/`
 * provider prefix. A wrapper is removed only when it is actually present, so a
 * bare catalog id still passes through.
 */
export function normalizeModelId(raw: unknown, alias?: ModelAlias | null): string {
  if (typeof raw !== 'string') return ''
  let id = raw.replace(/^\s*opencode-go\//i, '').replace(/^\s*opencode\//i, '').trim()
  const prefix = alias?.prefix ?? ''
  const suffix = alias?.suffix ?? ''
  if (!prefix && !suffix) return id

  const lower = id.toLowerCase()
  const prefixHit = !prefix || (lower.startsWith(prefix.toLowerCase()) && id.length > prefix.length)
  const suffixHit =
    !suffix || (lower.endsWith(suffix.toLowerCase()) && id.length > prefix.length + suffix.length)
  if (!prefixHit || !suffixHit) return id

  if (prefix) id = id.slice(prefix.length)
  if (suffix) id = id.slice(0, id.length - suffix.length)
  return id.trim()
}
