<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import {
  changeArticleStatus,
  changeChannelStatus,
  createArticle,
  deleteArticle,
  getArticle,
  getArticleList,
  getChannelList,
  updateArticle,
} from '../api/portal'
import type { ArticleForm, ArticleRow, ChannelRow } from '../api/types'
import { getMediaLimits, precheckMedia, uploadMedia } from '../api/media'
import MediaUploadField from '../components/MediaUploadField.vue'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { flagTrue, isHttpUrl, parseTags } from '../utils/format'

const channels = ref<ChannelRow[]>([])
const channelLoading = ref(false)

async function loadChannels(): Promise<void> {
  channelLoading.value = true
  try {
    channels.value = await getChannelList()
  } catch {
    channels.value = []
  } finally {
    channelLoading.value = false
  }
}
onMounted(loadChannels)

const channelName = computed(() => (id?: number) => channels.value.find((c) => c.id === id)?.channelName || '—')

const { query, rows, total, loading, loadError, load, search, reset, onPageChange, onSizeChange } = useTable<ArticleRow>(getArticleList)

async function onToggleChannel(ch: ChannelRow, enabled: boolean): Promise<void> {
  try {
    await changeChannelStatus(ch.id, enabled ? '0' : '1')
    showToast(enabled ? `频道「${ch.channelName}」已启用` : `频道「${ch.channelName}」已停用`, 'success')
    await loadChannels()
  } catch {
    /* 保持原状态 */
  }
}

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<ArticleForm & { tagsText: string }>({
  id: undefined,
  channelId: undefined,
  title: '',
  cover: '',
  summary: '',
  content: '',
  sourceName: '',
  sourceUrl: '',
  publishDate: '',
  snapshotDate: '',
  region: '',
  industry: '',
  tags: [],
  tagsText: '',
  top: '0',
  isDraft: '1',
  status: '1',
})

/** 契约 v1.1 §13.5：封面 OSS 校验（存量旧值兼容例外——提交值与库中现值完全一致的非 https 图标标识放行） */
const legacyCover = ref('')
const coverIsLegacy = computed(() => {
  const v = String(form.cover ?? '')
  return Boolean(v) && !/^https:\/\//i.test(v) && v === legacyCover.value
})

/** 正文插入 OSS 图片/视频（img/video 白名单渲染，§13.5；保存时服务端剥离 autoplay） */
const imgInputRef = ref<HTMLInputElement>()
const videoInputRef = ref<HTMLInputElement>()
async function onInsertMedia(event: Event, kind: 'image' | 'video'): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const limits = await getMediaLimits()
    const pre = precheckMedia(file, kind, limits)
    if (pre) { showToast(pre, 'error'); return }
    const res = await uploadMedia(file, 'article')
    const base = String(form.content || '')
    const snippet = kind === 'image'
      ? `![${res.fileName}](${res.url})`
      : `<video src="${res.url}" controls playsinline preload="metadata"></video>`
    form.content = `${base ? base.replace(/\s+$/, '') + '\n\n' : ''}${snippet}`
    showToast(kind === 'image' ? '图片已插入正文' : '视频已插入正文', 'success')
  } catch (e) {
    showToast(e instanceof Error && e.message ? e.message : '文件上传失败，请稍后重试', 'error')
  }
}

const rules: FormRules = {
  title: [
    { required: true, message: '请填写文章标题', trigger: 'blur' },
    { max: 80, message: '最多 80 个字符', trigger: 'blur' },
  ],
  channelId: [{ required: true, message: '请选择频道', trigger: 'change' }],
  summary: [
    { required: true, message: '请填写摘要', trigger: 'blur' },
    { max: 200, message: '最多 200 个字符', trigger: 'blur' },
  ],
  content: [
    {
      required: true,
      validator: (_r, value: string, callback) => {
        const paragraphs = String(value || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean)
        if (!paragraphs.length) callback(new Error('至少填写一段正文（每行一段）'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
  sourceName: [{ required: true, message: '请填写来源', trigger: 'blur' }],
  sourceUrl: [
    {
      validator: (_r, value: string, callback) => {
        if (value && !isHttpUrl(value)) callback(new Error('来源链接须为合法 http(s) URL'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
  publishDate: [{ required: true, message: '请选择发布日期', trigger: 'change' }],
}

function openCreate(): void {
  dialogMode.value = 'create'
  legacyCover.value = ''
  Object.assign(form, {
    id: undefined,
    channelId: channels.value.find((c) => c.status === '0')?.id,
    title: '',
    cover: '',
    summary: '',
    content: '',
    sourceName: '',
    sourceUrl: '',
    publishDate: new Date().toISOString().slice(0, 10),
    snapshotDate: new Date().toISOString().slice(0, 10),
    region: '',
    industry: '',
    tags: [],
    tagsText: '',
    top: '0',
    isDraft: '1',
    status: '1',
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function openEdit(row: any): Promise<void> {
  dialogMode.value = 'edit'
  let detail: ArticleRow = row
  try {
    detail = (await getArticle(row.id)) || row
  } catch {
    detail = row
  }
  legacyCover.value = detail.cover || ''
  Object.assign(form, {
    id: detail.id,
    channelId: detail.channelId,
    title: detail.title,
    cover: detail.cover || '',
    summary: detail.summary || '',
    content: detail.content || '',
    sourceName: detail.sourceName || '',
    sourceUrl: detail.sourceUrl || '',
    publishDate: detail.publishDate ? String(detail.publishDate).slice(0, 10) : '',
    snapshotDate: detail.snapshotDate ? String(detail.snapshotDate).slice(0, 10) : '',
    region: detail.region || '',
    industry: detail.industry || '',
    tags: parseTags(detail.tags),
    tagsText: parseTags(detail.tags).join('，'),
    top: flagTrue(detail.top) ? '1' : '0',
    isDraft: detail.isDraft ?? '0',
    status: detail.status ?? '1',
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
    const payload: ArticleForm = {
      id: form.id,
      channelId: form.channelId,
      title: form.title.trim(),
      cover: form.cover?.trim(),
      summary: form.summary?.trim(),
      content: form.content,
      sourceName: form.sourceName?.trim(),
      sourceUrl: form.sourceUrl?.trim(),
      publishDate: form.publishDate,
      snapshotDate: form.snapshotDate || undefined,
      region: form.region?.trim(),
      industry: form.industry?.trim(),
      tags: parseTags(form.tagsText),
      top: form.top,
      isDraft: form.status === '0' ? '0' : form.isDraft,
      status: form.status,
    }
    if (dialogMode.value === 'create') await createArticle(payload)
    else await updateArticle(payload)
    showToast(dialogMode.value === 'create' ? '文章已新增' : '文章已保存', 'success')
    dialogVisible.value = false
    await load()
    await loadChannels()
  } catch {
    /* 请求层提示；弹窗保持打开 */
  } finally {
    saving.value = false
  }
}

async function onTogglePublish(row: any, published: boolean): Promise<void> {
  try {
    await changeArticleStatus(row.id, published ? '0' : '1')
    showToast(published ? '文章已发布' : '文章已下架', 'success')
    await load()
    await loadChannels()
  } catch {
    /* 保持原状态 */
  }
}

async function onDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除文章「${row.title}」？删除后前台资讯列表、首页面板与全局搜索将不再展示。`, {
    title: '删除文章',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteArticle([row.id])
    showToast('文章已删除', 'success')
    await load()
    await loadChannels()
  } catch {
    /* 请求层提示 */
  }
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">资讯内容</h1>
        <p class="page-head-sub">维护资讯、政策、全球市场三个子频道的文章、来源与发布状态</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" :disabled="!hasPerm('portal:article:add')" @click="openCreate">新增文章</el-button>
      </div>
    </header>

    <div class="panel">
      <div class="panel-title">
        <span>频道管理</span>
        <span class="muted-text">停用频道后其下已发布文章不出现在前台</span>
      </div>
      <div v-loading="channelLoading" class="stat-grid" style="grid-template-columns: repeat(auto-fit, minmax(220px, 1fr))">
        <div v-for="ch in channels" :key="ch.id" class="stat-card">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px">
            <div>
              <div class="cell-title">{{ ch.channelName }}</div>
              <div class="cell-sub mono">{{ ch.channelCode }} · 排序 {{ ch.sortOrder ?? '—' }}</div>
            </div>
            <el-switch
              :model-value="ch.status === '0'"
              :disabled="!hasPerm('portal:channel:edit')"
              :aria-label="`切换频道 ${ch.channelName} 启用状态`"
              @change="(v) => onToggleChannel(ch, Boolean(v))"
            />
          </div>
          <div class="stat-sub" style="margin-top: 8px">已收录 {{ ch.articleCount ?? 0 }} 篇 · {{ ch.status === '0' ? '启用中' : '已停用' }}</div>
        </div>
        <div v-if="!channels.length && !channelLoading" class="state-block" style="grid-column: 1 / -1">暂无频道数据</div>
      </div>
    </div>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="标题">
          <el-input v-model="query.title" placeholder="文章标题关键词" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="频道">
          <el-select v-model="query.channelId" placeholder="全部频道" clearable>
            <el-option v-for="ch in channels" :key="ch.id" :label="ch.channelName" :value="ch.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable>
            <el-option label="已发布" value="0" />
            <el-option label="已下架 / 草稿" value="1" />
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
          <el-table-column label="文章" min-width="260">
            <template #default="{ row }">
              <div class="cell-main">
                <img v-if="row.cover && /^https:\/\//i.test(row.cover)" :src="row.cover" :alt="`${row.title}封面`" class="cell-thumb" loading="lazy" style="object-fit: cover" />
                <div style="min-width: 0">
                  <div class="cell-title">{{ row.title }}</div>
                  <div class="cell-sub">{{ row.sourceName || '—' }} · 浏览 {{ row.viewCount ?? 0 }}<template v-if="row.cover && !/^https:\/\//i.test(row.cover)"> · 存量封面标识</template></div>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="频道" width="100">
            <template #default="{ row }">
              <el-tag size="small" effect="plain">{{ row.channelName || channelName(row.channelId) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="来源与日期" min-width="170">
            <template #default="{ row }">
              <div>发布 {{ row.publishDate || '—' }}</div>
              <div class="cell-sub">快照 {{ row.snapshotDate || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="地区 / 行业" min-width="140">
            <template #default="{ row }">
              <div>{{ row.region || '—' }}</div>
              <div class="cell-sub">{{ row.industry || '—' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="首页固定位" width="96" align="center">
            <template #default="{ row }">
              <el-tag v-if="flagTrue(row.top)" type="warning" size="small">置顶</el-tag>
              <span v-else class="muted-text">—</span>
            </template>
          </el-table-column>
          <el-table-column label="发布" width="82" align="center">
            <template #default="{ row }">
              <el-switch
                :model-value="row.status === '0'"
                :disabled="!hasPerm('portal:article:edit')"
                :aria-label="`切换文章 ${row.title} 发布状态`"
                @change="(v) => onTogglePublish(row, Boolean(v))"
              />
            </template>
          </el-table-column>
          <el-table-column label="状态" width="140" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.status === '0'" type="success" size="small">已发布</el-tag>
              <el-tag v-else-if="row.isDraft === '1'" type="warning" size="small">草稿</el-tag>
              <el-tag v-else type="info" size="small">已下架</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('portal:article:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('portal:article:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无文章数据</b>
              <span>可调整筛选条件或频道后重试</span>
              <el-button size="small" @click="reset">清空筛选</el-button>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 条内容</span>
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

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增文章' : '编辑文章'" width="760px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" label-position="left" @submit.prevent="onSubmit">
        <div class="two-col">
          <el-form-item label="文章标题" prop="title" style="grid-column: 1 / -1">
            <el-input v-model="form.title" placeholder="请输入标题" maxlength="80" show-word-limit />
          </el-form-item>
          <el-form-item label="所属频道" prop="channelId">
            <el-select v-model="form.channelId" placeholder="选择频道" style="width: 100%">
              <el-option v-for="ch in channels" :key="ch.id" :label="`${ch.channelName}（${ch.channelCode}）`" :value="ch.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="发布日期" prop="publishDate">
            <el-date-picker v-model="form.publishDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" />
          </el-form-item>
        </div>
        <el-form-item label="封面图">
          <div style="width: 100%">
            <MediaUploadField v-model="form.cover" biz-type="article" kind="image" :legacy-text="legacyCover" tip="可空（缺省前台占位）；OSS 图片 jpg/png/webp/gif ≤5MB，列表/首页面板/详情展示" />
            <div v-if="coverIsLegacy" class="form-tip">当前为存量图标标识（非 https），保持原样可保存；上传新图将替换为 OSS 地址。</div>
          </div>
        </el-form-item>
        <el-form-item label="摘要" prop="summary">
          <el-input v-model="form.summary" type="textarea" :rows="2" maxlength="200" show-word-limit placeholder="列表卡片摘要（必填）" />
        </el-form-item>
        <el-form-item label="正文" prop="content">
          <el-input v-model="form.content" type="textarea" :rows="8" placeholder="正文内容，每行一段；可插入 OSS 图片/视频" />
          <div style="margin-top: 6px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap">
            <input ref="imgInputRef" type="file" accept=".jpg,.jpeg,.png,.webp,.gif" class="sr-only-file" aria-label="插入正文图片" @change="onInsertMedia($event, 'image')" />
            <input ref="videoInputRef" type="file" accept=".mp4,.webm" class="sr-only-file" aria-label="插入正文视频" @change="onInsertMedia($event, 'video')" />
            <el-button size="small" plain @click="imgInputRef?.click()">插入图片（OSS）</el-button>
            <el-button size="small" plain @click="videoInputRef?.click()">插入视频（OSS）</el-button>
          </div>
          <div class="form-tip">每行渲染为一段；图片仅允许 https + 本站 OSS/白名单域名外链，视频仅 OSS mp4/webm；自动播放属性保存时自动移除。发布状态下前台详情页可直接阅读。</div>
        </el-form-item>
        <div class="two-col">
          <el-form-item label="来源名称" prop="sourceName">
            <el-input v-model="form.sourceName" placeholder="如：易运盈研究院" maxlength="40" />
          </el-form-item>
          <el-form-item label="来源链接" prop="sourceUrl">
            <el-input v-model="form.sourceUrl" placeholder="https://（可选，须为合法 URL）" />
          </el-form-item>
          <el-form-item label="快照日期">
            <el-date-picker v-model="form.snapshotDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" />
          </el-form-item>
          <el-form-item label="地区">
            <el-input v-model="form.region" placeholder="如：全球 / 欧盟 / 哈萨克斯坦" />
          </el-form-item>
          <el-form-item label="行业">
            <el-input v-model="form.industry" placeholder="如：关务 / 跨境" />
          </el-form-item>
          <el-form-item label="标签">
            <el-input v-model="form.tagsText" placeholder="多个标签用逗号分隔" />
          </el-form-item>
        </div>
        <div class="two-col">
          <el-form-item label="首页固定位">
            <el-switch v-model="form.top" active-value="1" inactive-value="0" />
          </el-form-item>
          <el-form-item label="状态">
            <el-radio-group v-model="form.status">
              <el-radio value="0">发布</el-radio>
              <el-radio value="1">下架</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>
        <el-form-item v-if="form.status !== '0'" label="草稿">
          <el-switch v-model="form.isDraft" active-value="1" inactive-value="0" />
          <span class="form-tip" style="margin-left: 8px">草稿不下发前台；发布时自动清除草稿标记</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>

  </section>
</template>

<style scoped>
.sr-only-file { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
</style>
