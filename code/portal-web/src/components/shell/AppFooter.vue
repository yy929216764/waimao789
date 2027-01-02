<script setup lang="ts">
import type { LegalType } from '@/api/types'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()

interface FooterLink {
  label: string
  to?: string
  legal?: LegalType
}

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: '探索',
    links: [
      { label: '资源导航', to: '/navs' },
      { label: 'AI 工具', to: '/items' },
      { label: '免费体验', to: '/items?cost=free' },
      { label: '全局搜索', to: '/search' },
    ],
  },
  {
    title: '内容',
    links: [
      { label: '资讯', to: '/contents' },
      { label: '政策', to: '/contents?ch=policy' },
      { label: '全球市场', to: '/contents?ch=global' },
      { label: '公开课程', to: '/courses' },
    ],
  },
  {
    title: '热门场景',
    links: [
      { label: '市场洞察', to: '/navs?cat=market' },
      { label: '选品与商品', to: '/navs?cat=product' },
      { label: '营销与内容', to: '/navs?cat=marketing' },
      { label: '跨境物流', to: '/navs?cat=logistics' },
      { label: '合规与关务', to: '/navs?cat=compliance' },
    ],
  },
  {
    title: '账户',
    links: [
      { label: '个人中心', to: '/me' },
      { label: '积分明细', to: '/me/points' },
      { label: '调用记录', to: '/me/records' },
      { label: '注册 / 登录', to: '/login' },
    ],
  },
  {
    title: '关于',
    links: [
      { label: '用户协议', legal: 'user-agreement' },
      { label: '隐私政策', legal: 'privacy' },
      { label: '帮助与说明', legal: 'help' },
      { label: '管理后台' },
    ],
  },
]
</script>

<template>
  <footer class="app-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <RouterLink to="/" class="brand" aria-label="易运盈 EZTRAVIA 首页">
            <span class="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="12" r="8.6" />
                <path d="M15.5 8.5 13.4 13.4 8.5 15.5l2.1-4.9z" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span class="brand-word"><strong>EZTRAVIA</strong></span>
          </RouterLink>
          <p>
            易运盈 EZTRAVIA 是面向跨境从业者的服务门户：资源导航汇总常用站点，AI
            工具在站内直接使用，资讯与公开课程持续更新。
          </p>
          <span class="pill pill-success">失败自动退回</span>
        </div>
        <nav v-for="col in columns" :key="col.title" class="footer-col" :aria-label="col.title">
          <h4>{{ col.title }}</h4>
          <ul>
            <li v-for="link in col.links" :key="link.label">
              <!-- 页脚是站内导览、不承担「当前页」指示：同一列里 `/items` 与 `/items?cost=free` 是同 target path 的 query 变体，vue-router 的 isExactActive 不比 query（契约 §2 规则 15）会整列误亮，故逐枚抑制注入 -->
              <RouterLink v-if="link.to" :to="link.to" aria-current-value="false">{{ link.label }}</RouterLink>
              <button
                v-else-if="link.legal"
                type="button"
                class="footer-legal"
                @click="ui.openLegal(link.legal)"
              >
                {{ link.label }}
              </button>
              <span v-else class="footer-inert">{{ link.label }}</span>
            </li>
          </ul>
        </nav>
      </div>
      <div class="footer-bottom">© 2027 易运盈 EZTRAVIA · 跨境服务门户</div>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  background: var(--surface);
  border-top: 1px solid var(--line);
  padding: 56px 0 28px;
}

.footer-grid {
  display: grid;
  grid-template-columns: 1.6fr repeat(5, minmax(0, 1fr));
  gap: 32px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--ink);
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: var(--brand-grad);
  color: #fff;
}

.brand-mark svg {
  width: 22px;
  height: 22px;
}

.brand-word strong {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.footer-brand p {
  margin: 14px 0 16px;
  font-size: 13.5px;
  color: var(--muted);
  max-width: 320px;
}

.footer-col h4 {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
  margin-bottom: 14px;
}

.footer-col ul {
  list-style: none;
  display: grid;
  gap: 10px;
}

.footer-col a,
.footer-legal,
.footer-inert {
  font-size: 13.5px;
  color: var(--muted);
  text-decoration: none;
  transition: color var(--dur-header) ease;
}

.footer-col a:hover,
.footer-legal:hover {
  color: var(--brand);
}

.footer-legal {
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  text-align: left;
}

.footer-inert {
  cursor: default;
}

.footer-bottom {
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
  font-size: 12.5px;
  color: var(--muted-2);
}

@media (max-width: 1180px) {
  .footer-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .footer-brand {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .footer-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 28px;
  }
}
</style>
