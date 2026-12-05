<script setup lang="ts">
import { NodeViewContent, NodeViewWrapper } from '@tiptap/vue-3'
import { computed, watch } from 'vue'

import BaseDropdown from '@/components/BaseDropdown'
import {
  codeLanguageOptions,
  ensureCodeLanguage,
} from '@/utils/codeHighlighting'

import type { NodeViewProps } from '@tiptap/core'

const props = defineProps<NodeViewProps>()

const language = computed(() => String(props.node.attrs.language || 'plaintext'))
let languageRequest = 0

async function loadAndApplyLanguage(value: string): Promise<void> {
  const request = ++languageRequest
  const loadedLanguage = await ensureCodeLanguage(value)
  if (request !== languageRequest) return
  props.updateAttributes({ language: loadedLanguage })
}

function handleSetLanguage(value: string): void {
  void loadAndApplyLanguage(value)
}

watch(language, (value) => void loadAndApplyLanguage(value), { immediate: true })
</script>

<template>
  <NodeViewWrapper as="div" class="code-block-node">
    <div class="code-block-node__language" contenteditable="false">
      <BaseDropdown
        compact
        :model-value="language"
        :options="codeLanguageOptions"
        label="当前代码块语言"
        @update:model-value="handleSetLanguage"
      />
    </div>
    <pre class="code-block-node__pre"><NodeViewContent as="code" /></pre>
  </NodeViewWrapper>
</template>

<style scoped>
.code-block-node {
  position: relative;
  margin: 1.25rem 0;
}

.code-block-node .code-block-node__pre {
  margin: 0;
}

.code-block-node__language {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  z-index: 10;
  width: 12rem;
  max-width: calc(100% - 1rem);
  visibility: hidden;
  pointer-events: none;
}

.code-block-node:hover .code-block-node__language,
.code-block-node:focus-within .code-block-node__language {
  visibility: visible;
  pointer-events: auto;
}

@media (hover: none) {
  .code-block-node__language {
    visibility: visible;
    pointer-events: auto;
  }
}
</style>
