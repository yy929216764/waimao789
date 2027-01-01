<script setup lang="ts">
import { computed, reactive, watch } from 'vue'

import type { FieldDef } from '@/api/types'

/**
 * FieldDef 动态表单（契约 §3.14 / §5.2 前置校验口径）：
 * text / textarea / number / select 四类；校验就地提示，不丢失已填内容。
 * 固定文案：{字段名}不能为空 / 格式不正确 / 超出长度上限 {max} / 超出范围 / 取值不在可选范围。
 */
const props = defineProps<{ fields: FieldDef[] }>()
const values = defineModel<Record<string, string>>({ required: true })

const errors = reactive<Record<string, string>>({})

const sorted = computed(() => [...props.fields].sort((a, b) => a.sortOrder - b.sortOrder))

watch(
  () => props.fields,
  (fields) => {
    const next: Record<string, string> = { ...values.value }
    for (const field of fields) {
      if (next[field.fieldKey] === undefined) next[field.fieldKey] = field.defaultValue ?? ''
    }
    values.value = next
    for (const key of Object.keys(errors)) delete errors[key]
  },
  { immediate: true, deep: false },
)

function setError(key: string, msg: string): void {
  errors[key] = msg
}

function validate(): boolean {
  for (const key of Object.keys(errors)) delete errors[key]
  let ok = true
  for (const field of sorted.value) {
    const raw = (values.value[field.fieldKey] ?? '').trim()
    if (field.required && raw === '') {
      setError(field.fieldKey, `${field.fieldLabel}不能为空`)
      ok = false
      continue
    }
    if (raw === '') continue
    if (field.fieldType === 'number') {
      const num = Number(raw)
      if (!Number.isFinite(num)) {
        setError(field.fieldKey, `${field.fieldLabel}格式不正确`)
        ok = false
        continue
      }
      if (
        (field.minValue !== null && num < field.minValue) ||
        (field.maxValue !== null && num > field.maxValue)
      ) {
        setError(field.fieldKey, `${field.fieldLabel}超出范围`)
        ok = false
      }
    } else if (field.fieldType === 'select') {
      if (!field.options.some((opt) => opt.value === raw)) {
        setError(field.fieldKey, `${field.fieldLabel}取值不在可选范围`)
        ok = false
      }
    } else if (field.maxValue !== null && raw.length > field.maxValue) {
      setError(field.fieldKey, `${field.fieldLabel}超出长度上限 ${field.maxValue}`)
      ok = false
    }
  }
  return ok
}

function onInput(key: string, value: string): void {
  values.value = { ...values.value, [key]: value }
  if (errors[key]) delete errors[key]
}

defineExpose({ validate })
</script>

<template>
  <div class="agent-form">
    <div v-for="field in sorted" :key="field.fieldKey" class="form-field">
      <label :for="`field-${field.fieldKey}`">
        {{ field.fieldLabel }}
        <span v-if="field.required" class="required" aria-hidden="true">*</span>
      </label>

      <textarea
        v-if="field.fieldType === 'textarea'"
        :id="`field-${field.fieldKey}`"
        class="input"
        :class="{ error: errors[field.fieldKey] }"
        rows="4"
        :placeholder="field.placeholder"
        :value="values[field.fieldKey] ?? ''"
        :aria-invalid="errors[field.fieldKey] ? 'true' : undefined"
        @input="onInput(field.fieldKey, ($event.target as HTMLTextAreaElement).value)"
      ></textarea>

      <select
        v-else-if="field.fieldType === 'select'"
        :id="`field-${field.fieldKey}`"
        class="input"
        :class="{ error: errors[field.fieldKey] }"
        :value="values[field.fieldKey] ?? ''"
        :aria-invalid="errors[field.fieldKey] ? 'true' : undefined"
        @change="onInput(field.fieldKey, ($event.target as HTMLSelectElement).value)"
      >
        <option value="" disabled>{{ field.placeholder || '请选择' }}</option>
        <option v-for="opt in field.options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
      </select>

      <input
        v-else
        :id="`field-${field.fieldKey}`"
        class="input"
        :class="{ error: errors[field.fieldKey] }"
        :type="field.fieldType === 'number' ? 'number' : 'text'"
        :inputmode="field.fieldType === 'number' ? 'decimal' : undefined"
        :placeholder="field.placeholder"
        :value="values[field.fieldKey] ?? ''"
        :aria-invalid="errors[field.fieldKey] ? 'true' : undefined"
        @input="onInput(field.fieldKey, ($event.target as HTMLInputElement).value)"
      />

      <p v-if="errors[field.fieldKey]" class="field-error" role="alert">{{ errors[field.fieldKey] }}</p>
    </div>
  </div>
</template>

<style scoped>
.agent-form {
  display: grid;
  gap: 14px;
}

.form-field label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-2);
}

.required {
  color: var(--danger);
  margin-left: 2px;
}

.input {
  width: 100%;
  min-height: var(--input-h);
  padding: 10px 13px;
  border: 1px solid var(--line-strong);
  border-radius: var(--input-radius);
  background: var(--surface);
  font-size: 14px;
  font-family: var(--font-sans);
  color: var(--ink);
  transition: border-color .16s ease, box-shadow .16s ease;
}

textarea.input {
  resize: vertical;
  line-height: 1.6;
}

.input:focus {
  outline: none;
  border-color: var(--brand);
  box-shadow: var(--focus-ring);
}

.input.error {
  border-color: var(--danger);
  box-shadow: var(--error-ring);
}

.field-error {
  margin-top: 5px;
  font-size: 12.5px;
  color: var(--danger);
}
</style>