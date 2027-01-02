<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  changeCourseStatus,
  createCourse,
  createLesson,
  deleteCourse,
  deleteLessons,
  getCourse,
  getCourseList,
  getLessonList,
  sortLessons,
  updateCourse,
  updateLesson,
} from '../api/portal'
import { getMediaLimits, precheckMedia, uploadMedia } from '../api/media'
import type { CourseForm, CourseOutlineItem, CourseRow, LessonAdminRow, LessonSaveForm } from '../api/types'
import MediaUploadField from '../components/MediaUploadField.vue'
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

/* ---------- 课程编辑 ---------- */
const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
/** 编辑时的存量封面原值（契约 v1.1 §13.4 旧值兼容例外：非 https 图标标识原样保存放行） */
const legacyCover = ref('')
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

const coverIsLegacy = computed(() => {
  const v = String(form.cover ?? '')
  return Boolean(v) && !/^https:\/\//i.test(v) && v === legacyCover.value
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
  legacyCover.value = ''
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
  legacyCover.value = detail.cover || ''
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
  const ok = await confirmAction(`确定删除课程「${row.courseName}」？删除后前台公开课程与全局搜索将不再展示；课时同步逻辑删除，OSS 文件不物理删除。`, {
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

/* ---------- 课时管理（契约 v1.1 §13.4） ---------- */
const lessonDialog = reactive<{ visible: boolean; loading: boolean; course: CourseRow | null; items: LessonAdminRow[] }>({
  visible: false,
  loading: false,
  course: null,
  items: [],
})

async function openLessons(row: any): Promise<void> {
  lessonDialog.visible = true
  lessonDialog.course = row
  await refreshLessons()
}

async function refreshLessons(): Promise<void> {
  if (!lessonDialog.course) return
  lessonDialog.loading = true
  try {
    lessonDialog.items = await getLessonList(lessonDialog.course.id)
  } catch {
    lessonDialog.items = []
  } finally {
    lessonDialog.loading = false
  }
}

const lessonFormVisible = ref(false)
const lessonSaving = ref(false)
const lessonFormRef = ref<FormInstance>()
const lessonForm = reactive<LessonSaveForm & { id?: string }>({
  id: undefined,
  lessonTitle: '',
  contentType: '0',
  contentMd: '',
  videoUrl: '',
  videoOssId: '',
  cover: '',
  durationSeconds: null,
  sortOrder: null,
})

const lessonRules: FormRules = {
  lessonTitle: [
    { required: true, message: '课时标题不能为空', trigger: 'blur' },
    { max: 200, message: '课时标题超出长度上限 200', trigger: 'blur' },
  ],
  contentType: [{ required: true, message: '内容形态不合法', trigger: 'change' }],
}

/** 视频地址终判在前端预检（§13.4 文案），服务端仍会复核 */
function lessonVideoError(): string {
  if (lessonForm.contentType !== '1') return ''
  const url = String(lessonForm.videoUrl || '').trim()
  if (!url) return '视频地址不能为空'
  let u: URL
  try { u = new URL(url) } catch { return '视频地址须为 OSS 上传的 mp4/webm 地址' }
  const ext = u.pathname.slice(u.pathname.lastIndexOf('.') + 1).toLowerCase()
  if (u.protocol !== 'https:' || !['mp4', 'webm'].includes(ext)) return '视频地址须为 OSS 上传的 mp4/webm 地址'
  return ''
}

/** 文档正文必填 + 非法协议预检 */
function lessonDocError(): string {
  if (lessonForm.contentType !== '0') return ''
  if (!String(lessonForm.contentMd || '').trim()) return '文档正文不能为空'
  if (/(?:javascript|vbscript|data|file)\s*:/i.test(String(lessonForm.contentMd || '').match(/(?:src|href|\]\()\s*['"(]?\s*(?:javascript|vbscript|data|file):/i)?.[0] || '')) {
    return '正文包含不允许的链接协议'
  }
  return ''
}

function openLessonCreate(): void {
  Object.assign(lessonForm, {
    id: undefined,
    lessonTitle: '',
    contentType: '0',
    contentMd: '',
    videoUrl: '',
    videoOssId: '',
    cover: '',
    durationSeconds: null,
    sortOrder: null,
  })
  lessonFormVisible.value = true
  lessonFormRef.value?.clearValidate()
}

function openLessonEdit(l: LessonAdminRow | any): void {
  Object.assign(lessonForm, {
    id: l.id,
    lessonTitle: l.lessonTitle,
    contentType: l.contentType,
    contentMd: l.contentMd || '',
    videoUrl: l.videoUrl || '',
    videoOssId: l.videoOssId || '',
    cover: l.cover || '',
    durationSeconds: l.durationSeconds ?? null,
    sortOrder: l.sortOrder ?? null,
  })
  lessonFormVisible.value = true
  lessonFormRef.value?.clearValidate()
}

async function saveLesson(): Promise<void> {
  if (lessonSaving.value || !lessonDialog.course) return
  const valid = await lessonFormRef.value?.validate().catch(() => false)
  if (!valid) return
  const vidErr = lessonVideoError()
  if (vidErr) { showToast(vidErr, 'error'); return }
  const docErr = lessonDocError()
  if (docErr) { showToast(docErr, 'error'); return }
  lessonSaving.value = true
  try {
    const payload: LessonSaveForm = {
      id: lessonForm.id,
      lessonTitle: lessonForm.lessonTitle.trim(),
      contentType: lessonForm.contentType,
      contentMd: lessonForm.contentType === '0' ? lessonForm.contentMd : (lessonForm.contentMd || null),
      videoUrl: lessonForm.contentType === '1' ? lessonForm.videoUrl : (lessonForm.videoUrl || null),
      videoOssId: lessonForm.videoOssId || null,
      cover: lessonForm.cover || null,
      durationSeconds: lessonForm.durationSeconds === null || (lessonForm.durationSeconds as unknown) === '' ? null : Number(lessonForm.durationSeconds),
      sortOrder: lessonForm.sortOrder === null || (lessonForm.sortOrder as unknown) === '' ? null : Number(lessonForm.sortOrder),
    }
    if (lessonForm.id) await updateLesson(lessonDialog.course.id, payload)
    else await createLesson(lessonDialog.course.id, payload)
    showToast(lessonForm.id ? '课时已保存' : '课时已新增', 'success')
    lessonFormVisible.value = false
    await refreshLessons()
    await load()
  } catch {
    /* 请求层提示；弹窗保留 */
  } finally {
    lessonSaving.value = false
  }
}

async function onLessonMove(idx: number, dir: -1 | 1): Promise<void> {
  if (!lessonDialog.course) return
  const target = idx + dir
  if (target < 0 || target >= lessonDialog.items.length) return
  const next = lessonDialog.items.slice()
  const tmp = next[idx]
  next[idx] = next[target]
  next[target] = tmp
  try {
    await sortLessons(lessonDialog.course.id, next.map((x) => String(x.id)))
    showToast('课时顺序已更新', 'success')
    await refreshLessons()
  } catch {
    /* 请求层提示 */
  }
}

async function onLessonDelete(l: LessonAdminRow | any): Promise<void> {
  if (!lessonDialog.course) return
  const ok = await confirmAction(`确定删除课时「${l.lessonTitle}」？仅解除引用，OSS 文件与 sys_oss 记录不物理删除。`, {
    title: '删除课时',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteLessons(lessonDialog.course.id, [String(l.id)])
    showToast('课时已删除', 'success')
    await refreshLessons()
    await load()
  } catch {
    /* 请求层提示 */
  }
}

/* 文档课时正文内插入 OSS 图片（§13.4：图片引用按正文白名单校验） */
const docImgInputRef = ref<HTMLInputElement>()
async function onInsertDocImage(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !lessonDialog.course) return
  try {
    const limits = await getMediaLimits()
    const pre = precheckMedia(file, 'image', limits)
    if (pre) { showToast(pre, 'error'); return }
    const res = await uploadMedia(file, 'course')
    const cursorLine = String(lessonForm.contentMd || '')
    lessonForm.contentMd = `${cursorLine ? cursorLine + '\n\n' : ''}![${res.fileName}](${res.url})`
    showToast('图片已插入文档正文', 'success')
  } catch (e) {
    showToast(e instanceof Error && e.message ? e.message : '文件上传失败，请稍后重试', 'error')
  }
}

function contentTypeText(v: string): string {
  return v === '1' ? '视频' : '文档'
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">公开课程</h1>
        <p class="page-head-sub">维护课程信息、真实课时内容（文档/视频，OSS 上传）与上下架；首页固定位为只读展示</p>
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
                <img v-if="row.cover && /^https:\/\//i.test(row.cover)" :src="row.cover" :alt="`${row.courseName}封面`" class="cell-thumb" loading="lazy" style="object-fit: cover" />
                <span v-else class="cell-thumb" aria-hidden="true">{{ row.cover || row.courseName?.slice(0, 1) }}</span>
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
          <el-table-column label="操作" width="196" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('portal:course:query')" @click="openLessons(row)">课时</el-button>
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
        <el-form-item label="课程封面">
          <div style="width: 100%">
            <MediaUploadField v-model="form.cover" biz-type="course" kind="image" :legacy-text="legacyCover" tip="OSS 图片 jpg/png/webp/gif ≤5MB；无封面前台回退原图标样式" />
            <div v-if="coverIsLegacy" class="form-tip">当前为存量图标标识（非 https），保持原样可保存；上传新图将替换为 OSS 地址。</div>
          </div>
        </el-form-item>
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
            <div class="form-tip">大纲为章节目录展示；真实内容（文档/视频课时）请在列表「课时」入口维护。已创建课时后，课时数由系统按有效课时自动回写。</div>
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

    <!-- 课时管理抽屉（契约 v1.1 §13.4） -->
    <el-drawer v-model="lessonDialog.visible" :title="`课时管理 · ${lessonDialog.course?.courseName || ''}`" size="720px" class="adm-dialog">
      <div class="filter-bar" style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px">
        <el-button type="primary" size="small" :disabled="!hasPerm('portal:course:edit')" @click="openLessonCreate">+ 新增课时</el-button>
        <el-button size="small" :loading="lessonDialog.loading" @click="refreshLessons">刷新</el-button>
        <span class="muted-text">共 {{ lessonDialog.items.length }} 个有效课时；文档＝Markdown 白名单渲染，视频＝OSS mp4/webm</span>
      </div>
      <el-table v-loading="lessonDialog.loading" :data="lessonDialog.items" class="admin-table" border stripe>
        <el-table-column label="#" width="52" align="center">
          <template #default="{ $index }">{{ $index + 1 }}</template>
        </el-table-column>
        <el-table-column label="课时标题" min-width="200">
          <template #default="{ row }">
            <div class="cell-title">{{ row.lessonTitle }}</div>
            <div class="cell-sub">{{ contentTypeText(row.contentType) }}<template v-if="row.durationSeconds"> · {{ row.durationSeconds }}s</template><template v-if="row.videoOssId"> · oss {{ row.videoOssId }}</template></div>
          </template>
        </el-table-column>
        <el-table-column label="媒体" width="110" align="center">
          <template #default="{ row }">
            <img v-if="row.cover && /^https:\/\//i.test(row.cover)" :src="row.cover" alt="课时封面" style="width: 64px; height: 40px; object-fit: cover; border-radius: 6px; border: 1px solid #e5e7eb" loading="lazy" />
            <span v-else class="muted-text">无封面</span>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" min-width="140">
          <template #default="{ row }">{{ fmtDateTime(row.updateTime || row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="190" align="center">
          <template #default="{ row, $index }">
            <el-button link type="primary" :disabled="$index === 0 || !hasPerm('portal:course:edit')" title="上移" @click="onLessonMove($index, -1)">↑</el-button>
            <el-button link type="primary" :disabled="$index === lessonDialog.items.length - 1 || !hasPerm('portal:course:edit')" title="下移" @click="onLessonMove($index, 1)">↓</el-button>
            <el-button link type="primary" :disabled="!hasPerm('portal:course:edit')" @click="openLessonEdit(row)">编辑</el-button>
            <el-button link type="danger" :disabled="!hasPerm('portal:course:edit')" @click="onLessonDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="state-block">
            <b>暂无课时</b>
            <span>为课程添加文档或视频课时后，前台详情页将按序展示真实内容</span>
          </div>
        </template>
      </el-table>
      <div class="form-tip" style="margin-top: 10px">删除课时/课程仅解除引用，OSS 对象与 sys_oss 记录不物理删除；确需清理由系统管理员在「媒体存储（OSS）」页处理。</div>
    </el-drawer>

    <!-- 课时编辑弹窗 -->
    <el-dialog v-model="lessonFormVisible" :title="lessonForm.id ? '编辑课时' : '新增课时'" width="720px" class="adm-dialog" :close-on-click-modal="false" append-to-body>
      <el-form ref="lessonFormRef" :model="lessonForm" :rules="lessonRules" label-width="96px" label-position="left">
        <el-form-item label="课时标题" prop="lessonTitle">
          <el-input v-model="lessonForm.lessonTitle" placeholder="课时标题（必填，≤200 字）" maxlength="200" show-word-limit />
        </el-form-item>
        <el-form-item label="内容形态" prop="contentType">
          <el-radio-group v-model="lessonForm.contentType">
            <el-radio value="0">文档（Markdown）</el-radio>
            <el-radio value="1">视频（OSS）</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="lessonForm.contentType === '0'" label="文档正文">
          <div style="width: 100%">
            <el-input v-model="lessonForm.contentMd" type="textarea" :rows="10" placeholder="Markdown 正文（必填）。前台按 docs/05 §6 白名单渲染：标题/列表/引用/代码/图片/链接。" />
            <div style="margin-top: 6px; display: flex; gap: 8px; align-items: center">
              <input ref="docImgInputRef" type="file" accept=".jpg,.jpeg,.png,.webp,.gif" class="sr-only-file" aria-label="插入文档图片" @change="onInsertDocImage" />
              <el-button size="small" plain @click="docImgInputRef?.click()">插入图片（OSS）</el-button>
              <span class="muted-text">图片仅允许 https + 本站 OSS/白名单域名；非法协议将被拦截</span>
            </div>
          </div>
        </el-form-item>
        <template v-else>
          <el-form-item label="课时视频">
            <MediaUploadField v-model="lessonForm.videoUrl" v-model:oss-id="lessonForm.videoOssId" biz-type="course" kind="video" tip="仅支持 OSS 上传 mp4/webm ≤200MB；前台 HTML5 播放、不自动播放" />
          </el-form-item>
          <el-form-item label="时长(秒)">
            <el-input-number v-model="lessonForm.durationSeconds" :min="1" :max="86400" controls-position="right" placeholder="可空" style="width: 200px" />
            <span class="form-tip" style="margin-left: 8px">可空；非空须为正整数</span>
          </el-form-item>
        </template>
        <el-form-item label="课时封面">
          <MediaUploadField v-model="lessonForm.cover" biz-type="course" kind="image" tip="可空；OSS 图片 jpg/png/webp/gif ≤5MB" />
        </el-form-item>
        <el-form-item label="排序序号">
          <el-input-number v-model="lessonForm.sortOrder" :min="1" :max="999" controls-position="right" placeholder="留空自动排在末尾" style="width: 200px" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="lessonFormVisible = false">取消</el-button>
        <el-button type="primary" :loading="lessonSaving" @click="saveLesson">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.sr-only-file { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
</style>
