<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  createConfig,
  deleteConfig,
  getConfig,
  getConfigList,
  refreshConfigCache,
  updateConfig,
} from '../api/system'
import type { ConfigForm, ConfigRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDateTime } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } =
  useTable<ConfigRow>(getConfigList)

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<ConfigForm>({
  configId: undefined,
  configName: '',
  configKey: '',
  configValue: '',
  configType: 'N',
  remark: '',
})

const rules: FormRules = {
  configName: [
    { required: true, message: '请填写参数名称', trigger: 'blur' },
    { max: 100, message: '最多 100 个字符', trigger: 'blur' },
  ],
  configKey: [
    { required: true, message: '请填写参数键名', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_.-]{1,99}$/, message: '以字母开头，可含字母、数字及 _ . -，最多 100 位', trigger: 'blur' },
  ],
  configValue: [
    { required: true, message: '请填写参数键值', trigger: 'blur' },
    { max: 2000, message: '最多 2000 个字符', trigger: 'blur' },
  ],
}

function isBuiltin(row: any): boolean {
  return row.configType === 'Y' || (row.configKey || '').startsWith('portal.')
}

function resetForm(): void {
  Object.assign(form, {
    configId: undefined,
    configName: '',
    configKey: '',
    configValue: '',
    configType: 'N',
    remark: '',
  })
}

function openCreate(): void {
  dialogMode.value = 'create'
  resetForm()
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  resetForm()
  let detail: ConfigRow = row
  try {
    detail = (await getConfig(row.configId)) || row
  } catch {
    detail = row
  }
  Object.assign(form, {
    configId: detail.configId,
    configName: detail.configName || '',
    configKey: detail.configKey || '',
    configValue: detail.configValue || '',
    configType: detail.configType || 'N',
    remark: detail.remark || '',
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function onSubmit(): Promise<void> {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload: ConfigForm = {
      configId: form.configId,
      configName: form.configName.trim(),
      configKey: form.configKey.trim(),
      configValue: form.configValue,
      configType: form.configType || 'N',
      remark: form.remark?.trim(),
    }
    if (dialogMode.value === 'create') await createConfig(payload)
    else await updateConfig(payload)
    showToast(dialogMode.value === 'create' ? '参数已新增' : '参数已保存并刷新缓存', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 请求层提示 */
  } finally {
    saving.value = false
  }
}

async function onDelete(row: any): Promise<void> {
  if (isBuiltin(row)) {
    showToast(`内置参数【${row.configKey}】不能删除`, 'error')
    return
  }
  const ok = await confirmAction(`确定删除参数「${row.configName}（${row.configKey}）」？删除后使用该键值的功能将回退默认值。`, {
    title: '删除参数',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteConfig([row.configId])
    showToast('参数已删除', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  }
}

const refreshing = ref(false)
async function onRefreshCache(): Promise<void> {
  if (refreshing.value) return
  const ok = await confirmAction('确定刷新系统参数缓存？刷新后已修改的参数将即时生效。', {
    title: '刷新参数缓存',
    confirmText: '确认刷新',
  })
  if (!ok) return
  refreshing.value = true
  try {
    await refreshConfigCache()
    showToast('参数缓存已刷新', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  } finally {
    refreshing.value = false
  }
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">参数设置</h1>
        <p class="page-head-sub">
          维护系统参数；portal.invoke.* / portal.rate.* 等 portal.* 参数在此维护并即时生效，内置参数不提供删除入口
        </p>
      </div>
      <div class="page-head-actions">
        <el-button :loading="refreshing" :disabled="!hasPerm('system:config:list')" @click="onRefreshCache">刷新缓存</el-button>
        <el-button type="primary" :disabled="!hasPerm('system:config:add')" @click="openCreate">新增参数</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="参数名称">
          <el-input v-model="query.configName" placeholder="参数名称" clearable style="width: 180px" @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="参数键名">
          <el-input v-model="query.configKey" placeholder="如 portal.invoke.timeout" clearable style="width: 220px" @keyup.enter="search" />
        </el-form-item>
        <div class="filter-actions">
          <el-button type="primary" :loading="loading" @click="search">查询</el-button>
          <el-button @click="reset">清空筛选</el-button>
        </div>
      </el-form>

      <div class="notice-tip notice-info" style="margin-bottom: 12px">
        积分与公告规则（portal.register.gift.* / portal.daily.gift.* / portal.announcement.*）由「积分与公告规则」页统一维护；
        调用超时、输入/结果长度上限与限流参数（portal.invoke.* / portal.rate.*）在本页维护，保存后刷新缓存即时生效。
      </div>

      <div v-if="loadError" class="notice-tip">
        列表加载失败：{{ loadError }}
        <el-button link type="primary" @click="load">重试</el-button>
      </div>

      <div class="table-wrap">
        <el-table v-loading="loading" :data="rows" class="admin-table" border stripe>
          <el-table-column label="参数名称" min-width="160">
            <template #default="{ row }">
              <span class="cell-title">{{ row.configName }}</span>
              <span v-if="row.configType === 'Y'" class="pill pill-brand" style="margin-left: 6px">内置</span>
            </template>
          </el-table-column>
          <el-table-column label="参数键名" min-width="220">
            <template #default="{ row }"><span class="mono">{{ row.configKey }}</span></template>
          </el-table-column>
          <el-table-column label="参数键值" min-width="180">
            <template #default="{ row }">
              <span class="mono">{{ row.configValue }}</span>
            </template>
          </el-table-column>
          <el-table-column label="备注" min-width="180">
            <template #default="{ row }">{{ row.remark || '—' }}</template>
          </el-table-column>
          <el-table-column label="更新时间" width="160">
            <template #default="{ row }">{{ fmtDateTime(row.updateTime || row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('system:config:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('system:config:remove') || isBuiltin(row)" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无参数数据</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 个参数</span>
        <el-pagination
          :current-page="Number(query.pageNum)"
          :page-size="Number(query.pageSize)"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="sizes, prev, pager, next"
          background
          @current-change="onPageChange"
          @size-change="onSizeChange"
        />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增参数' : '编辑参数'" width="620px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" label-position="left" @submit.prevent="onSubmit">
        <el-form-item label="参数名称" prop="configName">
          <el-input v-model="form.configName" placeholder="参数名称" maxlength="100" />
        </el-form-item>
        <el-form-item label="参数键名" prop="configKey">
          <el-input v-model="form.configKey" placeholder="如 portal.invoke.timeout" maxlength="100" :disabled="dialogMode === 'edit' && form.configType === 'Y'" />
        </el-form-item>
        <el-form-item label="参数键值" prop="configValue">
          <el-input v-model="form.configValue" type="textarea" :rows="3" maxlength="2000" placeholder="参数键值" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="200" placeholder="备注（可选）" />
        </el-form-item>
        <template v-if="dialogMode === 'edit' && form.configType === 'Y'">
          <div class="form-tip">内置参数：键名不可修改，且不提供删除入口；保存后自动刷新参数缓存。</div>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
