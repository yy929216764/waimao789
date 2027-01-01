<script setup lang="ts">
/**
 * 个人中心左侧栏（WP-08，docs/ui/02 §#/me 系列）：资料摘要 + 三页导航 + 退出登录。
 * 与顶栏账号菜单共用登出口径：先调 /auth/portal/logout（失败也清本地会话），再回首页。
 * 昵称可就地修改（契约 §4.5，1–20 字符非空白），保存后写回用户快照并刷新聚合。
 */
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { logout, updateNickname } from '@/api/auth'
import { ApiError } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import AppModal from '@/components/base/AppModal.vue'
import BaseIcon from '@/components/base/BaseIcon.vue'

const props = defineProps<{
  active: 'overview' | 'points' | 'records'
  /** 聚合接口回传时用；缺省回落 auth store 的登录快照 */
  nickname?: string
  email?: string
}>()

const emit = defineEmits<{ (e: 'saved-nickname', value: string): void }>()
const auth = useAuthStore()
const ui = useUiStore()
const route = useRoute()
const router = useRouter()

const displayName = computed(() => props.nickname || auth.user?.nickname || '')
const displayEmail = computed(() => props.email || auth.user?.email || '')

const NAV = [
  { key: 'overview', to: '/me', label: '账户概览', icon: 'user' },
  { key: 'points', to: '/me/points', label: '积分明细', icon: 'coins' },
  { key: 'records', to: '/me/records', label: '调用记录', icon: 'receipt' },
] as const

const initial = computed(() => (displayName.value || displayEmail.value || '友').trim().charAt(0).toUpperCase())
const editOpen = ref(false)
const draft = ref('')
const saving = ref(false)
const errText = ref('')

function startEdit(): void {
  draft.value = displayName.value
  errText.value = ''
  editOpen.value = true
}

async function saveNickname(): Promise<void> {
  const value = draft.value.trim()
  if (!value || value.length > 20) {
    errText.value = '昵称需为 1–20 个字符，且不能是空白'
    return
  }
  saving.value = true
  errText.value = ''
  try {
    await updateNickname(value)
    auth.updateUser({ nickname: value })
    emit('saved-nickname', value)
    ui.toast('昵称已更新')
    editOpen.value = false
  } catch (error) {
    errText.value = error instanceof ApiError ? error.message : '保存失败，请稍后再试'
  } finally {
    saving.value = false
  }
}

async function doLogout(): Promise<void> {
  try {
    await logout()
  } catch {
    // 服务端登出失败也清理本地会话
  }
  auth.clearSession()
  ui.toast('已退出登录')
  if (route.path.startsWith('/me')) void router.push('/')
}
</script>

<template>
  <aside class="account-side">
    <div class="account-profile">
      <span class="avatar avatar-40" aria-hidden="true">{{ initial }}</span>
      <div class="profile-txt">
        <b>{{ displayName || '未命名用户' }}</b>
        <span>{{ displayEmail }}</span>
      </div>
      <button type="button" class="edit-btn" aria-label="修改昵称" @click="startEdit">
        <BaseIcon name="pen" :size="14" />
      </button>
    </div>

    <nav class="account-nav" aria-label="个人中心导航">
      <RouterLink
        v-for="n in NAV"
        :key="n.key"
        :to="n.to"
        class="account-nav-item"
        :class="{ active: active === n.key }"
        :aria-current="active === n.key ? 'page' : undefined"
      >
        <BaseIcon :name="n.icon" :size="17" /> {{ n.label }}
      </RouterLink>
    </nav>

    <div class="account-side-foot">
      <button type="button" @click="doLogout"><BaseIcon name="logout" :size="16" /> 退出登录</button>
    </div>

    <AppModal :open="editOpen" :ariaLabel="'修改昵称'" :width="420" @close="editOpen = false">
      <div class="nick-modal">
        <h3>修改昵称</h3>
        <label class="field-label" for="nick-input">昵称（1–20 个字符）</label>
        <input
          id="nick-input"
          v-model="draft"
          class="input"
          :class="{ error: errText }"
          maxlength="20"
          autocomplete="nickname"
          @keyup.enter="saveNickname"
        />
        <p v-if="errText" class="nick-error" role="alert">{{ errText }}</p>
        <div class="nick-actions">
          <button type="button" class="btn btn-ghost" @click="editOpen = false">取消</button>
          <button type="button" class="btn btn-primary" :disabled="saving" @click="saveNickname">{{ saving ? '保存中…' : '保存' }}</button>
        </div>
      </div>
    </AppModal>
  </aside>
</template>

<style scoped>
.account-side {
  background: #fff;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  border-radius: 20px;
  padding: 18px;
  position: sticky;
  top: 92px;
  align-self: start;
}
.account-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 14px;
}
.avatar-40 {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--brand, #045cf2);
  color: #fff;
  font-weight: 700;
  font-size: 15px;
}
.profile-txt {
  min-width: 0;
  display: grid;
  gap: 2px;
}
.profile-txt b {
  font-size: 14.5px;
  font-weight: 680;
  max-width: 126px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.profile-txt span {
  font-size: 11.5px;
  color: var(--muted, #667085);
  max-width: 126px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.edit-btn {
  margin-left: auto;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  border: 1px solid var(--line, rgb(10 16 32 / 8%));
  background: #fff;
  color: var(--muted, #667085);
  display: grid;
  place-items: center;
  cursor: pointer;
}
.edit-btn:hover {
  color: var(--brand, #045cf2);
  border-color: var(--brand, #045cf2);
}
.account-nav {
  display: grid;
  gap: 2px;
}
.account-nav-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 11px;
  font-size: 13.5px;
  font-weight: 550;
  color: var(--muted, #667085);
  text-decoration: none;
}
.account-nav-item:hover {
  background: #f6f8fb;
}
.account-nav-item.active {
  background: var(--brand-soft, #edf3ff);
  color: var(--brand, #045cf2);
  font-weight: 650;
}
.account-side-foot {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--line, rgb(10 16 32 / 8%));
}
.account-side-foot button {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 9px 12px;
  border: none;
  border-radius: 11px;
  background: none;
  font-size: 13px;
  color: var(--muted, #667085);
  cursor: pointer;
}
.account-side-foot button:hover {
  background: var(--danger-soft, #fff1f0);
  color: var(--danger, #d92d20);
}
.nick-modal {
  display: grid;
  gap: 10px;
  padding: 26px 28px 24px;
}
.nick-modal h3 {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 750;
}
.field-label {
  font-size: 12.5px;
  color: var(--muted, #667085);
}
.nick-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 6px;
}
.nick-error {
  margin: 0;
  font-size: 12.5px;
  color: var(--danger, #d92d20);
}
/* ≤980 侧栏转横向滚动导航（原型 client.css:809–815，G8 同口径） */
@media (max-width: 980px) {
  .account-side {
    position: static;
    padding: 14px;
  }
  .account-profile {
    padding: 2px 4px 12px;
    margin-bottom: 10px;
  }
  .account-nav {
    flex-direction: row;
    overflow-x: auto;
    gap: 4px;
    scrollbar-width: none;
  }
  .account-nav::-webkit-scrollbar {
    display: none;
  }
  .account-nav-item {
    white-space: nowrap;
    padding: 8px 12px;
  }
  .account-side-foot {
    margin-top: 10px;
    padding-top: 10px;
  }
  .account-side-foot button {
    justify-content: center;
  }
}
</style>
