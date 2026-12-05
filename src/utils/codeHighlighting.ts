import plaintext from 'highlight.js/lib/languages/plaintext'
import { createLowlight } from 'lowlight'

import type { LanguageFn } from 'highlight.js'

export interface CodeLanguageOption {
  id: string
  label: string
}

interface LanguageModule {
  default: LanguageFn
}

type LanguageLoader = () => Promise<LanguageModule>

export const codeLanguageOptions: CodeLanguageOption[] = [
  { id: 'plaintext', label: 'PLAINTEXT' },
  { id: 'typescript', label: 'TYPESCRIPT' },
  { id: 'javascript', label: 'JAVASCRIPT' },
  { id: 'html', label: 'HTML / XML' },
  { id: 'css', label: 'CSS' },
  { id: 'json', label: 'JSON' },
  { id: 'bash', label: 'BASH / SHELL' },
  { id: 'python', label: 'PYTHON' },
  { id: 'c', label: 'C' },
  { id: 'cpp', label: 'C++' },
  { id: 'java', label: 'JAVA' },
  { id: 'csharp', label: 'C#' },
  { id: 'go', label: 'GO' },
  { id: 'rust', label: 'RUST' },
  { id: 'sql', label: 'SQL' },
  { id: 'yaml', label: 'YAML' },
  { id: 'markdown', label: 'MARKDOWN' },
  { id: 'php', label: 'PHP' },
  { id: 'ruby', label: 'RUBY' },
  { id: 'kotlin', label: 'KOTLIN' },
  { id: 'swift', label: 'SWIFT' },
  { id: 'dockerfile', label: 'DOCKERFILE' },
]

const languageAliases: Record<string, string> = {
  text: 'plaintext',
  txt: 'plaintext',
  ts: 'typescript',
  js: 'javascript',
  xml: 'html',
  shell: 'bash',
  sh: 'bash',
  py: 'python',
  'c++': 'cpp',
  cs: 'csharp',
  md: 'markdown',
  yml: 'yaml',
}

const languageLoaders: Record<string, LanguageLoader> = {
  typescript: () => import('highlight.js/lib/languages/typescript'),
  javascript: () => import('highlight.js/lib/languages/javascript'),
  html: () => import('highlight.js/lib/languages/xml'),
  css: () => import('highlight.js/lib/languages/css'),
  json: () => import('highlight.js/lib/languages/json'),
  bash: () => import('highlight.js/lib/languages/bash'),
  python: () => import('highlight.js/lib/languages/python'),
  c: () => import('highlight.js/lib/languages/c'),
  cpp: () => import('highlight.js/lib/languages/cpp'),
  java: () => import('highlight.js/lib/languages/java'),
  csharp: () => import('highlight.js/lib/languages/csharp'),
  go: () => import('highlight.js/lib/languages/go'),
  rust: () => import('highlight.js/lib/languages/rust'),
  sql: () => import('highlight.js/lib/languages/sql'),
  yaml: () => import('highlight.js/lib/languages/yaml'),
  markdown: () => import('highlight.js/lib/languages/markdown'),
  php: () => import('highlight.js/lib/languages/php'),
  ruby: () => import('highlight.js/lib/languages/ruby'),
  kotlin: () => import('highlight.js/lib/languages/kotlin'),
  swift: () => import('highlight.js/lib/languages/swift'),
  dockerfile: () => import('highlight.js/lib/languages/dockerfile'),
}

const loadingLanguages = new Map<string, Promise<string>>()

export const codeLowlight = createLowlight({ plaintext })

export function normalizeCodeLanguage(language: string): string {
  const normalized = language.trim().toLowerCase()
  const canonical = languageAliases[normalized] ?? normalized
  return canonical === 'plaintext' || languageLoaders[canonical]
    ? canonical
    : 'plaintext'
}

export async function ensureCodeLanguage(language: string): Promise<string> {
  const normalized = normalizeCodeLanguage(language)
  if (codeLowlight.registered(normalized)) return normalized

  const loader = languageLoaders[normalized]
  if (!loader) return 'plaintext'

  const pending =
    loadingLanguages.get(normalized) ??
    loader()
      .then((module) => {
        codeLowlight.register(normalized, module.default)
        return normalized
      })
      .catch(() => 'plaintext')
      .finally(() => {
        loadingLanguages.delete(normalized)
      })

  loadingLanguages.set(normalized, pending)
  return pending
}
