<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { createOssConfig, deleteOssConfigs, getOssConfigList, updateOssConfig } from '../api/oss'
import { getMediaLimits } from '../api/media'
import type { MediaLimits, SysOssConfigRow } from '../api/types'
import { useTable } from '../composables/useTable'
import { confirmAction } from '../utils/confirm'
import { showToast } from '../components/toast'
import { hasPerm } from '../stores/auth'
import { fmtDateTime } from '../utils/format'

/**
 * 媒体存储（OSS）配置入口（契约 v1.1 §13.3，复用基线 /resource/oss/config/**）。
 * 安全红线：密钥只进不出——列表/详情出参 accessKey 为掩码、secretKey 不回显；
 * 保存时留空或保留掩码 = 服务端维持原值；页面不回显、不缓存任何凭据。
 */
const { query, rows, total, loading, loadError, load, search, onPageChange } = useTable<SysOssConfigRow>(getOssConfigList)

const limits = ref<MediaLimits | null>(null)
onMounted(async () => {
  try {
    limits.value = await getMediaLimits(true)
  } catch {
    limits.value = null
  }
})

const POLICY_TEXT: Record<string, string> = { 0: '私有', 1: '公共读', 2: '自定义' }

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<SysOssConfigRow>({
  ossConfigId: '',
  configKey: '',
  bucketName: '',
  prefix: 'portal',
  endpoint: '',
  domain: '',
  isHttps: 'Y',
  accessPolicy: '1',
  accessKey: '',
  secretKey: '',
  region: '',
  status: '0',
  remark: '',
})

const rules: FormRules = {
  configKey: [
    { required: true, message: '请填写配置键（如 aliyun）', trigger: 'blur' },
    { max: 64, message: '最多 64 个字符', trigger: 'blur' },
  ],
  bucketName: [{ required: true, message: '请填写 Bucket 名称', trigger: 'blur' }],
  endpoint: [{ required: true, message: '请填写 Endpoint', trigger: 'blur' }],
}

function openCreate(): void {
  dialogMode.value = 'create'
  Object.assign(form, {
    ossConfigId: '',
    configKey: '',
    bucketName: '',
    prefix: 'portal',
    endpoint: '',
    domain: '',
    isHttps: 'Y',
    accessPolicy: '1',
    accessKey: '',
    secretKey: '',
    region: '',
    status: '0',
    remark: '',
  })
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(row: any): void {
  dialogMode.value = 'edit'
  Object.assign(form, {
    ...row,
    // 密钥不回显：编辑态一律留空，留空提交 = 保留服务端原值
    accessKey: '',
    secretKey: '',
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
    const payload: Partial<SysOssConfigRow> = { ...form }
    if (dialogMode.value === 'create') await createOssConfig(payload)
    else await updateOssConfig(payload)
    showToast(dialogMode.value === 'create' ? 'OSS 配置已新增' : 'OSS 配置已保存（密钥留空即保留原值）', 'success')
    dialogVisible.value = false
    await load()
  } catch {
    /* 请求层提示；弹窗保留 */
  } finally {
    saving.value = false
  }
}

async function onDelete(row: any): Promise<void> {
  const ok = await confirmAction(`确定删除 OSS 配置「${row.configKey}」？已上传对象的访问地址不受影响，但后续新上传将使用其余默认配置。`, {
    title: '删除 OSS 配置',
    danger: true,
    confirmText: '确认删除',
  })
  if (!ok) return
  try {
    await deleteOssConfigs([row.ossConfigId])
    showToast('OSS 配置已删除', 'success')
    await load()
  } catch {
    /* 请求层提示 */
  }
}
</script>

<template>
  <section class="admin-page" aria-labelledby="page-title">
    <header class="page-head">
      <div>
        <h1 id="page-title">媒体存储（OSS）</h1>
        <p class="page-head-sub">复用基线「OSS 配置」维护课程/资讯媒体上传所用的对象存储；密钥只进不出、接口与页面均不回显明文</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" :disabled="!hasPerm('system:ossConfig:add')" @click="openCreate">新增配置</el-button>
      </div>
    </header>

    <div class="panel">
      <div class="panel-title">媒体上传参数（「参数设置」维护，保存后即时生效）</div>
      <div class="stat-grid" style="grid-template-columns: repeat(auto-fit, minmax(220px, 1fr))">
        <div class="stat-card">
          <div class="cell-title">图片</div>
          <div class="stat-sub">{{ limits ? limits.imageExts.join('/') : 'jpg/jpeg/png/webp/gif' }} · ≤{{ limits ? Math.round(limits.imageMaxBytes / 1048576) : 5 }}MB</div>
        </div>
        <div class="stat-card">
          <div class="cell-title">视频</div>
          <div class="stat-sub">{{ limits ? limits.videoExts.join('/') : 'mp4/webm' }} · ≤{{ limits ? Math.round(limits.videoMaxBytes / 1048576) : 200 }}MB</div>
        </div>
        <div class="stat-card">
          <div class="cell-title">正文外链图片白名单</div>
          <div class="cell-sub mono">portal.media.allowedDomains</div>
          <div class="stat-sub">空 = 仅本站 OSS 域名</div>
        </div>
        <div class="stat-card">
          <div class="cell-title">凭据注入口径</div>
          <div class="stat-sub mono" style="line-height: 1.7">PORTAL_OSS_ACCESS_KEY / SECRET_KEY / ENDPOINT / BUCKET / REGION / PREFIX / DOMAIN / IS_HTTPS / ACCESS_POLICY</div>
        </div>
      </div>
      <div class="form-tip" style="margin-top: 8px">
        门户侧删除/替换媒体仅解除引用，不物理删除 OSS 对象；确需清理由系统管理员走基线文件管理（system:oss:remove）。默认配置行须「公共读 + 强制 HTTPS + 前缀 portal」。
      </div>
    </div>

    <div class="panel">
      <el-form class="filter-bar" inline @submit.prevent="search">
        <el-form-item label="配置键">
          <el-input v-model="query.configKey" placeholder="如 aliyun" clearable @keyup.enter="search" />
        </el-form-item>
        <div class="filter-actions">
          <el-button type="primary" :loading="loading" @click="search">查询</el-button>
        </div>
      </el-form>

      <div v-if="loadError" class="notice-tip">
        列表加载失败：{{ loadError }}
        <el-button link type="primary" @click="load">重试</el-button>
      </div>

      <div class="table-wrap">
        <el-table v-loading="loading" :data="rows" class="admin-table" border stripe>
          <el-table-column label="配置键" min-width="120">
            <template #default="{ row }">
              <div class="cell-title mono">{{ row.configKey }}</div>
              <div class="cell-sub">{{ row.status === '0' ? '默认启用' : '未启用' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="Endpoint / Bucket" min-width="200">
            <template #default="{ row }">
              <div class="mono">{{ row.endpoint || '—' }}</div>
              <div class="cell-sub mono">{{ row.bucketName || '—' }}{{ row.prefix ? ` / ${row.prefix}` : '' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="访问域名" min-width="160">
            <template #default="{ row }"><span class="mono">{{ row.domain || '—' }}</span></template>
          </el-table-column>
          <el-table-column label="访问策略" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="row.accessPolicy === '1' ? 'success' : 'info'" size="small">{{ POLICY_TEXT[String(row.accessPolicy)] || row.accessPolicy || '—' }}</el-tag>
              <div class="cell-sub">{{ row.isHttps === 'Y' ? 'HTTPS' : 'HTTP' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="密钥状态" width="130">
            <template #default="{ row }">
              <div class="cell-sub mono" style="margin: 0">AK {{ row.accessKey || '未配置' }}</div>
              <div class="cell-sub" style="margin: 0">SK {{ row.secretKey ? '已配置（掩码）' : '已配置（不回显）' }}</div>
            </template>
          </el-table-column>
          <el-table-column label="更新/创建" min-width="150">
            <template #default="{ row }">{{ fmtDateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="130" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" :disabled="!hasPerm('system:ossConfig:edit')" @click="openEdit(row)">编辑</el-button>
              <el-button link type="danger" :disabled="!hasPerm('system:ossConfig:remove')" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="state-block">
              <b>暂无 OSS 配置</b>
              <span>请先由管理员录入 OSS 配置（或由环境变量 PORTAL_OSS_* 注入）</span>
            </div>
          </template>
        </el-table>
      </div>

      <div class="table-foot">
        <span>共 {{ total }} 条配置</span>
        <el-pagination :current-page="Number(query.pageNum)" :page-size="Number(query.pageSize)" :total="total" layout="prev, pager, next" background @current-change="onPageChange" />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增 OSS 配置' : '编辑 OSS 配置'" width="680px" class="adm-dialog" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px" label-position="left" @submit.prevent="onSubmit">
        <div class="two-col">
          <el-form-item label="配置键" prop="configKey">
            <el-input v-model="form.configKey" placeholder="如 aliyun / minio" maxlength="64" />
          </el-form-item>
          <el-form-item label="Bucket" prop="bucketName">
            <el-input v-model="form.bucketName" placeholder="Bucket 名称" maxlength="128" />
          </el-form-item>
          <el-form-item label="Endpoint" prop="endpoint">
            <el-input v-model="form.endpoint" placeholder="如 oss-cn-beijing.aliyuncs.com" maxlength="128" />
          </el-form-item>
          <el-form-item label="Region">
            <el-input v-model="form.region" placeholder="如 cn-beijing（可空）" maxlength="64" />
          </el-form-item>
          <el-form-item label="对象前缀">
            <el-input v-model="form.prefix" placeholder="portal" maxlength="64" />
          </el-form-item>
          <el-form-item label="自定义域名">
            <el-input v-model="form.domain" placeholder="媒体访问域名（可空，如 bucket.oss.example.com）" maxlength="128" />
          </el-form-item>
          <el-form-item label="强制 HTTPS">
            <el-switch v-model="form.isHttps" active-value="Y" inactive-value="N" />
          </el-form-item>
          <el-form-item label="访问策略">
            <el-select v-model="form.accessPolicy" style="width: 100%">
              <el-option label="私有（签名访问）" value="0" />
              <el-option label="公共读（门户媒体默认）" value="1" />
              <el-option label="自定义" value="2" />
            </el-select>
          </el-form-item>
          <el-form-item label="启用状态">
            <el-switch v-model="form.status" active-value="0" inactive-value="1" active-text="默认启用" />
          </el-form-item>
        </div>
        <el-form-item label="AccessKey">
          <el-input v-model="form.accessKey" placeholder="留空或保留掩码 = 维持服务端原值" maxlength="128" autocomplete="off" />
        </el-form-item>
        <el-form-item label="SecretKey">
          <el-input v-model="form.secretKey" type="password" show-password :placeholder="dialogMode === 'edit' ? '留空 = 维持服务端原值' : '请输入 SecretKey（保存后不再回显）'" maxlength="192" autocomplete="new-password" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="200" placeholder="可选" />
        </el-form-item>
        <div class="form-tip">凭据仅提交至服务端加密存储；接口出参 accessKey 掩码、secretKey 不回显，审计日志排除密钥参数（§13.3 基线最小扩展）。本地/测试环境建议由 PORTAL_OSS_* 环境变量注入而非落库。</div>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
