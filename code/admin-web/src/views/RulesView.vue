<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { getRuleDetail, updateRuleDetail } from '../api/portal'
import type { RuleDetail } from '../api/types'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDateTime } from '../utils/format'

const loading = ref(false)
const saving = ref(false)
const loadError = ref('')
const formRef = ref<FormInstance>()
const meta = reactive<{ updatedBy: string; updatedTime: string }>({ updatedBy: '', updatedTime: '' })
const form = reactive<Omit<RuleDetail, 'updatedBy' | 'updatedTime'>>({
  registerGiftEnabled: false,
  registerGiftPoints: 0,
  dailyGiftEnabled: false,
  dailyGiftPoints: 0,
  announcementEnabled: false,
  announcementText: '',
})

const rules: FormRules = {
  registerGiftPoints: [
    { type: 'integer', min: 0, max: 100000, message: '注册赠送积分须为 0–100000 的整数', trigger: 'blur' },
  ],
  dailyGiftPoints: [
    { type: 'integer', min: 0, max: 100000, message: '每日赠送积分须为 0–100000 的整数', trigger: 'blur' },
  ],
  announcementText: [{ max: 120, message: '公告内容最多 120 个字符', trigger: 'blur' }],
}

async function load(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    const detail = await getRuleDetail()
    form.registerGiftEnabled = Boolean(detail.registerGiftEnabled)
    form.registerGiftPoints = Number(detail.registerGiftPoints ?? 0)
    form.dailyGiftEnabled = Boolean(detail.dailyGiftEnabled)
    form.dailyGiftPoints = Number(detail.dailyGiftPoints ?? 0)
    form.announcementEnabled = Boolean(detail.announcementEnabled)
    form.announcementText = detail.announcementText || ''
    meta.updatedBy = detail.updatedBy || ''
    meta.updatedTime = detail.updatedTime || ''
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : '加载失败'
  } finally {
    loading.value = false
  }
}

async function onSubmit(): Promise<void> {
  if (saving.value) return
  if (!hasPerm('portal:rule:edit')) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (form.announcementEnabled && !form.announcementText.trim()) {
    showToast('启用公告时必须填写公告内容', 'error')
    return
  }
  saving.value = true
  try {
    const detail = await updateRuleDetail({
      registerGiftEnabled: form.registerGiftEnabled,
      registerGiftPoints: Math.round(Number(form.registerGiftPoints) || 0),
      dailyGiftEnabled: form.dailyGiftEnabled,
      dailyGiftPoints: Math.round(Number(form.dailyGiftPoints) || 0),
      announcementEnabled: form.announcementEnabled,
      announcementText: form.announcementText.trim(),
    })
    if (detail) {
      meta.updatedBy = detail.updatedBy || meta.updatedBy
      meta.updatedTime = detail.updatedTime || meta.updatedTime
    }
    showToast('积分与公告规则已保存', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  } finally {
    saving.value = false
  }
}

void load()
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">积分与公告规则</h1>
        <p class="page-head-sub">配置门户注册赠送、每日赠送积分与新用户公告；保存后即时生效</p>
      </div>
      <div class="page-head-actions">
        <el-button :loading="loading" @click="load">刷新</el-button>
      </div>
    </header>

    <div v-if="loadError" class="notice-tip">
      规则加载失败：{{ loadError }}
      <el-button link type="primary" @click="load">重试</el-button>
    </div>

    <div class="panel" v-loading="loading">
      <div class="panel-title">规则配置</div>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="150px" label-position="left" @submit.prevent="onSubmit">
        <el-form-item label="注册赠送积分">
          <div class="field-row">
            <el-switch
              v-model="form.registerGiftEnabled"
              :disabled="!hasPerm('portal:rule:edit')"
              aria-label="启用注册赠送积分"
            />
            <span class="muted-text">启用后，门户新用户注册即赠送积分</span>
          </div>
        </el-form-item>
        <el-form-item label="注册赠送数量" prop="registerGiftPoints">
          <el-input-number
            v-model="form.registerGiftPoints"
            :min="0"
            :max="100000"
            :step="1"
            :precision="0"
            :disabled="!hasPerm('portal:rule:edit') || !form.registerGiftEnabled"
            controls-position="right"
            style="width: 200px"
          />
          <span class="form-tip" style="display: inline-block; margin-left: 10px">0–100000 的整数</span>
        </el-form-item>
        <el-form-item label="每日赠送积分">
          <div class="field-row">
            <el-switch
              v-model="form.dailyGiftEnabled"
              :disabled="!hasPerm('portal:rule:edit')"
              aria-label="启用每日赠送积分"
            />
            <span class="muted-text">启用后，门户用户每日首次登录可领取积分</span>
          </div>
        </el-form-item>
        <el-form-item label="每日赠送数量" prop="dailyGiftPoints">
          <el-input-number
            v-model="form.dailyGiftPoints"
            :min="0"
            :max="100000"
            :step="1"
            :precision="0"
            :disabled="!hasPerm('portal:rule:edit') || !form.dailyGiftEnabled"
            controls-position="right"
            style="width: 200px"
          />
          <span class="form-tip" style="display: inline-block; margin-left: 10px">0–100000 的整数</span>
        </el-form-item>
        <el-form-item label="新用户公告">
          <div class="field-row">
            <el-switch
              v-model="form.announcementEnabled"
              :disabled="!hasPerm('portal:rule:edit')"
              aria-label="启用新用户公告"
            />
            <span class="muted-text">启用后，门户新用户进入时展示公告弹窗</span>
          </div>
        </el-form-item>
        <el-form-item label="公告内容" prop="announcementText">
          <el-input
            v-model="form.announcementText"
            type="textarea"
            :rows="3"
            maxlength="120"
            show-word-limit
            :disabled="!hasPerm('portal:rule:edit')"
            placeholder="最多 120 个字符"
          />
        </el-form-item>
        <el-form-item>
          <div class="field-row">
            <el-button type="primary" :loading="saving" :disabled="!hasPerm('portal:rule:edit')" @click="onSubmit">
              保存规则
            </el-button>
            <span v-if="!hasPerm('portal:rule:edit')" class="muted-text">当前账号无编辑权限（portal:rule:edit）</span>
          </div>
        </el-form-item>
      </el-form>
      <div class="form-tip" style="margin-top: 8px">
        最近更新：{{ meta.updatedTime ? `${fmtDateTime(meta.updatedTime)}${meta.updatedBy ? ` · ${meta.updatedBy}` : ''}` : '—' }}
      </div>
    </div>

    <div class="panel">
      <div class="panel-title">说明</div>
      <div class="muted-text" style="line-height: 1.8">
        本页读写「积分与公告规则」专用接口；底层对应系统参数（sys_config 中 portal.* 开头的键值），保存后由后端同步维护，
        不建议在「参数设置」中直接手工修改 portal.* 键值，以免两处配置不一致。
      </div>
    </div>
  </section>
</template>
