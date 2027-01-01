<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  changeCourseStatus,
  createCourse,
  deleteCourse,
  getCourse,
  getCourseList,
  updateCourse,
} from '../api/portal'
import type { CourseForm, CourseOutlineItem, CourseRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDateTime, levelText, parseTags } from '../utils/format'

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } = useTable<CourseRow>(getCourseList)

const LEVEL_OPTIONS = [
  { value: 'basic', label: '入门' },
  { value: 'intermediate', label: '进阶' },
  { value: 'advanced', label: '实战' },
]

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<CourseForm & { tagsText: string }>({
  id: undefined,
  courseName: '',
  subTitle: '',
  lecturer: '',
  orgName: '',
  cover: '',
  level: 'basic',
  lessonCount: 1,
  durationMinutes: 30,
  tags: [],
  tagsText: '',
  intro: '',
  status: '1',
  sortOrder: 1,
  outline: [],
})

const rules: FormRules = {
  courseName: [
    { required: true, message: '请填写课程名称', trigger: 'blur' },
    { max: 60, message: '最多 60 个字符', trigger: 'blur' },
  ],
  lecturer: [{ required: true, message: '请填写讲师 / 机构', trigger: 'blur' }],
  level: [{ required: true, message: '请选择层级', trigger: 'change' }],
  lessonCount: [{ type: 'number', min: 1, max: 999, message: '课时数 1–999', trigger: 'blur' }],
  durationMinutes: [{ type: 'number', min: 1, max: 99999, message: '时长 1–99999 分钟', trigger: 'blur' }],
  intro: [{ required: true, message: '请填写课程简介', trigger: 'blur' }],
}

function outlineItem(): CourseOutlineItem {
  return { sectionTitle: '', content: '' }
}

function openCreate(): void {
  dialogMode.value = 'create'
  Object.assign(form, {
    id: undefined,
    courseName: '',
    subTitle: '',
    lecturer: '',
    orgName: '',
    cover: '',
    level: 'basic',
    lessonCount: 1,
    durationMinutes: 30,
    tags: [],
    tagsText: '',
    intro: '',
    status: '1',
    sortOrder: 1,
    outline: [outlineItem()],
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  let detail: CourseRow = row
  try {
    detail = (await getCourse(row.id)) || row
  } catch {
    detail = row
  }
  Object.assign(form, {
    id: detail.id,
    courseName: detail.courseName,
    subTitle: detail.subTitle || '',
    lecturer: detail.lecturer || '',
    orgName: detail.orgName || '',
    cover: detail.cover || '',
    level: detail.level || 'basic',
    lessonCount: detail.lessonCount ?? 1,
    durationMinutes: detail.durationMinutes ?? 30,
    tags: parseTags(detail.tags),
    tagsText: parseTags(detail.tags).join('，'),
    intro: detail.intro || '',
    status: detail.status ?? '1',
    sortOrder: detail.sortOrder ?? 1,
    outline: (detail.outline || []).map((x) => ({ sectionTitle: x.sectionTitle || '', content: x.content || '' })),
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

function addOutline(): void {
  form.outline.push(outlineItem())
}
function removeOutline(idx: number): void {
  form.outline.splice(idx, 1)
}
function moveOutline(idx: number, dir: -1 | 1): void {
  const target = idx + dir
  if (target < 0 || target >= form.outline.length) return
  const tmp = form.outline[idx]
  form.outline[idx] = form.outline[target]
  form.outline[target] = tmp
}

async function onSubmit(): Promise<void> {
  if (saving.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  const validOutline = form.outline.filter((x) => x.sectionTitle.trim())
  if (form.outline.some((x) => !x.sectionTitle.trim() && (x.content || '').trim())) {
    showToast('课程大纲每行需填写章节标题', 'error')
    return
  }
  saving.value = true
  try {
    const payload: CourseForm = {
      id: form.id,
      courseName: form.courseName.trim(),
      subTitle: form.subTitle?.trim(),
      lecturer: form.lecturer?.trim(),
      orgName: form.orgName?.trim(),
      cover: form.cover?.trim(),
      level: form.level,
      lessonCount: form.lessonCount,
      durationMinutes: form.durationMinutes,
      tags: parseTags(form.tagsText),
      intro: form.intro,
      status: form.status,
      sortOrder: form.sortOrder,
      outline: validOutline.map((x, i) => ({ sortOrder: i + 1, sectionTitle: x.sectionTitle.trim(), content: (x.content || '').trim() })),
    }
    if (dialogMode.value === 'create') await createCourse(payload)
    else await updateCourse(payload)
    showToast(dialogMode.value === 'create' ? '课程已新增' : '课程已保存', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 请求层提示；弹窗保持打开 */
  } finally {
    saving.value = false
  }
}

async function onToggleStatus(row: any, enabled: boolean): Promise<void> {
  try {
    await changeCourseStatus(row.id, enabled ? '0' : '1')
    showToast(enabled ? '课程已上架' : '课程已下架', 'success')
    await load()
  } catch {
    /* 保持原状态 */
  }
}

async function onDelete(row: any): Promise<void> {
  if (row.status === '0') {
    showToast('已上架课程须先下架后再删除', 'error')
    return
  }
  const ok = await confirmAction(`确定删除课程「${row.courseName}」？删除后前台公开课程与全局搜索将不再展示。`, {
    title: '删除课程',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteCourse([row.id])
    showToast('课程已删除', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  }
}

/** 课程「首页固定位」为契约 v1.0 只读项：portal_course 不落列，由种子常量决定，仅展示说明 */
function homeFlagText(_row: any): string {
  return '只读（种子固定）'
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">公开课程</h1>
        <p class="page-head-sub">维护公开课程展示信息、大纲与上下架；首页固定位为只读展示（种子常量决定，不提供配置入口）</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" :disabled="!hasPerm('portal:course:add')" @click="openCreate">新增课程</el-button>
      </div>
    </header>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="课程名称">
          <el-input v-model="query.courseName" placeholder="课程关键词" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="层级">
          <el-select v-model="query.level" placeholder="全部层级" clearable>
            <el-option v-for="l in LEVEL_OPTIONS" :key="l.value" :label="l.label" :value="l.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable>
            <el-option label="已上架" value="0" />
            <el-option label="已下架" value="1" />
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
          <el-table-column label="课程" min-width="240">
            <template #default="{ row }">
              <div class="cell-main">
                <span class="cell-thumb" aria-hidden="true">{{ row.cover || row.courseName?.slice(0, 1) }}</span>
                <div style="min-width: 0">
                  <div class="cell-title">{{ row.courseName }}</div>
                  <div class="cell-sub">{{ row.subTitle || '—' }}</div>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="讲师 / 机构" min-width="140">
            <template #default="{ row }">
              <div>{{ row.lecturer || '—' }}</div>
              <div class="cell-sub">{{ row.orgName || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="层级" width="84" align="center">
            <template #default="{ row }">{{ levelText(row.level) }}</template>
          </el-table-column>
          <el-table-column label="课时与时长" min-width="120">
            <template #default="{ row }">{{ row.lessonCount ?? 0 }} 课时 · {{ row.durationMinutes ?? 0 }} 分钟</template>
          </el-table-column>
          <el-table-column label="首页固定位" width="104" align="center">
            <template #default="{ row }">
              <el-tooltip content="首页固定位由种子数据决定，后台仅只读展示，不提供配置入口" placement="top">
                <span class="muted-text">{{ homeFlagText(row) }}</span>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column label="上架" width="86" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('portal:course:edit')"
                :aria-label="`切换课程 ${row.courseName} 上架状态`"
                @change="(v) => onToggleStatus(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="状态" width="86" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === '0' ? 'success' : 'info'" size="small">{{ row.status === '0' ? '已上架' : '已下架' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" min-width="150">
            <template #default="{ row }">{{ fmtDateTime(row.updateTime || row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('portal:course:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('portal:course:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无课程数据</b>
              <span>可调整筛选条件后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 门课程</span>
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

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增课程' : '编辑课程'" width="780px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" label-position="left" @submit.prevent="onSubmit">
        <el-form-item label="课程名称" prop="courseName">
          <el-input v-model="form.courseName" placeholder="请输入课程名称" maxlength="60" show-word-limit />
        </el-form-item>
        <el-form-item label="副标题">
          <el-input v-model="form.subTitle" placeholder="一句话描述课程价值" maxlength="80" />
        </el-form-item>
        <div class="two-col">
          <el-form-item label="讲师" prop="lecturer">
            <el-input v-model="form.lecturer" placeholder="讲师姓名" maxlength="30" />
          </el-form-item>
          <el-form-item label="机构">
            <el-input v-model="form.orgName" placeholder="机构名称（可选）" maxlength="40" />
          </el-form-item>
          <el-form-item label="层级" prop="level">
            <el-select v-model="form.level" placeholder="选择层级" style="width: 100%">
              <el-option v-for="l in LEVEL_OPTIONS" :key="l.value" :label="l.label" :value="l.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="封面图标">
            <el-input v-model="form.cover" placeholder="图标字符或封面 URL（可选）" maxlength="200" />
          </el-form-item>
          <el-form-item label="课时数" prop="lessonCount">
            <el-input-number v-model="form.lessonCount" :min="1" :max="999" controls-position="right" style="width: 100%" />
          </el-form-item>
          <el-form-item label="时长(分钟)" prop="durationMinutes">
            <el-input-number v-model="form.durationMinutes" :min="1" :max="99999" controls-position="right" style="width: 100%" />
          </el-form-item>
          <el-form-item label="标签">
            <el-input v-model="form.tagsText" placeholder="多个标签用逗号分隔" />
          </el-form-item>
          <el-form-item label="排序">
            <el-input-number v-model="form.sortOrder" :min="0" :max="9999" controls-position="right" style="width: 100%" />
          </el-form-item>
        </div>
        <el-form-item label="课程简介" prop="intro">
          <el-input v-model="form.intro" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="课程简介（必填）" />
        </el-form-item>
        <el-form-item label="课程大纲">
          <div style="width: 100%">
            <div v-for="(item, idx) in form.outline" :key="idx" class="outline-row">
              <el-input v-model="item.sectionTitle" placeholder="章节标题，如：第一章 市场选择" style="max-width: 220px" />
              <el-input v-model="item.content" placeholder="章节说明（可选）" />
              <el-button :disabled="idx === 0" title="上移" @click="moveOutline(idx, -1)">↑</el-button>
              <el-button :disabled="idx === form.outline.length - 1" title="下移" @click="moveOutline(idx, 1)">↓</el-button>
              <el-button type="danger" plain @click="removeOutline(idx)">删除</el-button>
            </div>
            <div v-if="!form.outline.length" class="muted-text" style="padding: 6px 0">暂无大纲章节</div>
            <el-button size="small" style="margin-top: 8px" @click="addOutline">+ 添加章节</el-button>
            <div class="form-tip">课程大纲按顺序展示在课程详情页；每行一章，章节标题必填。</div>
          </div>
        </el-form-item>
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
