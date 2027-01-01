<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  changeNavStatus,
  createNav,
  deleteNav,
  getCategoryOptions,
  getNav,
  getNavList,
  updateNav,
} from '../api/portal'
import type { CategoryRow, NavForm, NavRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { flagTrue, fmtDateTime, fmtNumber, isHttpUrl, parseTags } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } = useTable<NavRow>(getNavList)

const categories = ref<CategoryRow[]>([])
onMounted(async () => {
  try {
    categories.value = await getCategoryOptions()
  } catch {
    categories.value = []
  }
})

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<NavForm & { tagsText: string }>({
  id: undefined,
  siteName: '',
  siteUrl: '',
  logo: '',
  summary: '',
  tags: [],
  tagsText: '',
  categoryId: undefined,
  official: '0',
  hot: '0',
  sortOrder: 1,
  status: '0',
})

const rules: FormRules = {
  siteName: [
    { required: true, message: '请填写站点名称', trigger: 'blur' },
    { max: 40, message: '最多 40 个字符', trigger: 'blur' },
  ],
  siteUrl: [
    { required: true, message: '请填写站点 URL', trigger: 'blur' },
    {
      validator: (_rule, value: string, callback) => {
        if (value && !isHttpUrl(value)) callback(new Error('请输入合法的 http(s) URL'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
  categoryId: [{ required: true, message: '请选择分类', trigger: 'change' }],
  summary: [{ max: 200, message: '最多 200 个字符', trigger: 'blur' }],
}

function openCreate(): void {
  dialogMode.value = 'create'
  Object.assign(form, {
    id: undefined,
    siteName: '',
    siteUrl: 'https://',
    logo: '',
    summary: '',
    tags: [],
    tagsText: '',
    categoryId: undefined,
    official: '0',
    hot: '0',
    sortOrder: 1,
    status: '0',
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  let detail: NavRow = row
  try {
    detail = (await getNav(row.id)) || row
  } catch {
    detail = row
  }
  Object.assign(form, {
    id: detail.id,
    siteName: detail.siteName,
    siteUrl: detail.siteUrl,
    logo: detail.logo || '',
    summary: detail.summary || '',
    tags: parseTags(detail.tags),
    tagsText: parseTags(detail.tags).join('，'),
    categoryId: detail.categoryId,
    official: flagTrue(detail.official) ? '1' : '0',
    hot: flagTrue(detail.hot) ? '1' : '0',
    sortOrder: detail.sortOrder ?? 1,
    status: detail.status ?? '0',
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
    const payload: NavForm = {
      id: form.id,
      siteName: form.siteName.trim(),
      siteUrl: form.siteUrl.trim(),
      logo: form.logo?.trim(),
      summary: form.summary?.trim(),
      tags: parseTags(form.tagsText),
      categoryId: form.categoryId,
      official: form.official,
      hot: form.hot,
      sortOrder: form.sortOrder,
      status: form.status,
    }
    if (dialogMode.value === 'create') await createNav(payload)
    else await updateNav(payload)
    showToast(dialogMode.value === 'create' ? '站点已新增' : '站点已保存', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 请求层已提示；弹窗保持打开 */
  } finally {
    saving.value = false
  }
}

async function onToggleStatus(row: any, enabled: boolean): Promise<void> {
  try {
    await changeNavStatus(row.id, enabled ? '0' : '1')
    showToast(enabled ? '站点已上架' : '站点已下架', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除导航站点「${row.siteName}」？删除后前台资源导航与全局搜索将不再展示该站点。`, {
    title: '删除导航站点',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteNav([row.id])
    showToast('站点已删除', 'success')
    await load()
  } catch {
    /* 错误由请求层提示 */
  }
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">资源导航</h1>
        <p class="page-head-sub">维护资源导航收录的常用站点、分类、热度与上下架；上下架实时同步前台</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" :disabled="!hasPerm('portal:nav:add')" @click="openCreate">新增站点</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="站点名称">
          <el-input v-model="query.siteName" placeholder="名称 / 域名关键词" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="query.categoryId" placeholder="全部分类" clearable>
            <el-option v-for="c in categories" :key="c.id" :label="c.categoryName" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable>
            <el-option label="上架" value="0" />
            <el-option label="下架" value="1" />
          </el-select>
        </el-form-item>
        <div class="filter-actions">
          <el-button type="primary" :loading="loading" @click="search">查询</el-button>
          <el-button @click="reset">清空筛选</el-button>
        </div>
      </el-form>

      <div v-if="loadError" class="notice-tip">
        列表加载失败：{{ loadError }}
        <el-button link type="primary" @click="load">重试</el-button>
      </div>

      <div class="table-wrap">
        <el-table v-loading="loading" :data="rows" class="admin-table" border stripe>
          <el-table-column label="站点" min-width="220">
            <template #default="{ row }">
              <div class="cell-main">
                <span class="cell-thumb" aria-hidden="true">{{ row.logo || row.siteName?.slice(0, 1) }}</span>
                <div style="min-width: 0">
                  <div class="cell-title">{{ row.siteName }}</div>
                  <div class="cell-sub mono">{{ row.siteUrl }}</div>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="分类" width="120">
            <template #default="{ row }">{{ row.categoryName || '—' }}</template>
          </el-table-column>
          <el-table-column label="简介" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">{{ row.summary || '—' }}</template>
          </el-table-column>
          <el-table-column label="热度" width="90" align="right">
            <template #default="{ row }">{{ fmtNumber(row.visitCount) }}</template>
          </el-table-column>
          <el-table-column label="官网" width="76" align="center">
            <template #default="{ row }">
              <el-tag v-if="flagTrue(row.official)" type="success" size="small">是</el-tag>
              <span v-else class="muted-text">否</span>
            </template>
          </el-table-column>
          <el-table-column label="热门" width="76" align="center">
            <template #default="{ row }">
              <el-tag v-if="flagTrue(row.hot)" type="warning" size="small">热门</el-tag>
              <span v-else class="muted-text">否</span>
            </template>
          </el-table-column>
          <el-table-column label="上架" width="90" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('portal:nav:edit')"
                :aria-label="`切换站点 ${row.siteName} 上架状态`"
                @change="(v) => onToggleStatus(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="状态" width="84" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === '0' ? 'success' : 'info'" size="small">{{ row.status === '0' ? '上架' : '下架' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" min-width="150">
            <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('portal:nav:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('portal:nav:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无站点数据</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 个站点</span>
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

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增导航站点' : '编辑导航站点'" width="620px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" label-position="left" @submit.prevent="onSubmit">
        <el-form-item label="站点名称" prop="siteName">
          <el-input v-model="form.siteName" placeholder="如：中国海关总署" maxlength="40" />
        </el-form-item>
        <el-form-item label="站点 URL" prop="siteUrl">
          <el-input v-model="form.siteUrl" placeholder="https://" />
          <div class="form-tip">须为合法 http(s) 地址；前台整卡在新窗口外链跳转。</div>
        </el-form-item>
        <el-form-item label="所属分类" prop="categoryId">
          <el-select v-model="form.categoryId" placeholder="选择业务场景分类" style="width: 100%">
            <el-option v-for="c in categories" :key="c.id" :label="`${c.categoryName}（${c.categoryCode}）`" :value="c.id" />
          </el-select>
        </el-form-item>
        <div class="two-col">
          <el-form-item label="图标字符">
            <el-input v-model="form.logo" placeholder="单个字符或 emoji" maxlength="4" />
          </el-form-item>
          <el-form-item label="排序">
            <el-input-number v-model="form.sortOrder" :min="0" :max="9999" controls-position="right" />
          </el-form-item>
        </div>
        <el-form-item label="标签">
          <el-input v-model="form.tagsText" placeholder="多个标签用逗号分隔，如：官方，关务" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="form.summary" type="textarea" :rows="2" maxlength="200" show-word-limit placeholder="一句话说明站点用途" />
        </el-form-item>
        <div class="two-col">
          <el-form-item label="官网">
            <el-switch v-model="form.official" active-value="1" inactive-value="0" />
          </el-form-item>
          <el-form-item label="热门">
            <el-switch v-model="form.hot" active-value="1" inactive-value="0" />
          </el-form-item>
        </div>
        <el-form-item label="上架状态">
          <el-radio-group v-model="form.status">
            <el-radio value="0">上架</el-radio>
            <el-radio value="1">下架</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
