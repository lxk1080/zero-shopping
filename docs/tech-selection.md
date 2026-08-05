# Mini Mall — 技术选型方案

> ⚠️ **已过时，仅参考。** 此为 Spring Boot 方案，已废弃。当前以 Next.js 全栈方案 [architecture-design.md](architecture-design.md) 为准。
>
> 版本：v1.0 | 日期：2026-08-05

---

## 1. 选型原则

- **微型优先**：不过度设计，先单体后微服务
- **现代化**：技术栈尽量新（2024-2025），避免历史包袱
- **开发体验**：热更新、类型安全、语法简洁
- **可演进**：保留向微服务、SSR、边缘计算的演进空间

---

## 2. 推荐方案

### 2.1 架构模式

**单体优先（Monolith First）**

| 阶段 | 架构 | 说明 |
|------|------|------|
| MVP | 单仓库单体 | 一个后端服务 + 两个前端应用 |
| 增长期 | 模块化单体 | 按功能拆 module，为拆分做准备 |
| 成熟期 | 微服务 | 按需拆分（商品/订单/用户），引入 Spring Cloud |

### 2.2 技术栈总览

```
┌─────────────────────────────────────────────────┐
│                   Mini Mall                       │
├─────────────────────────────────────────────────┤
│  管理后台 (Admin)    │   用户端 (H5/Web)          │
│  React + TS + Ant   │   Next.js + TS + Tailwind  │
├─────────────────────────────────────────────────┤
│              REST API (OpenAPI 3.1)               │
├─────────────────────────────────────────────────┤
│          Spring Boot 3 (模块化单体)               │
│  ├─ module-user    ├─ module-product             │
│  ├─ module-order   └─ module-payment             │
├─────────────────────────────────────────────────┤
│  MySQL 8.4    Redis 7    MinIO    RabbitMQ       │
├─────────────────────────────────────────────────┤
│  Docker Compose (本地)  │  Docker Swarm (生产)    │
└─────────────────────────────────────────────────┘
```

---

## 3. 详细选型

### 3.1 后端

| 技术 | 版本 | 选型理由 |
|------|------|----------|
| **JDK** | 21 (LTS) | Virtual Threads、Pattern Matching、最新 LTS |
| **Spring Boot** | 3.4+ | Spring 6 基线，原生支持 GraalVM、Observability |
| **Spring Security** | 6.x | 配合 SB3，基于 Lambda DSL |
| **MyBatis-Plus** | 3.5+ | 比 JPA 灵活，比原生 MyBatis 开发效率高 |
| **MySQL** | 8.4 (LTS) | 最成熟的 RDBMS，8.0+ 支持窗口函数、CTE |
| **Redis** | 7.4 (LTS) | 缓存 + 分布式锁 + 限流 |
| **RabbitMQ** | 4.0 | 异步解耦（订单、库存、通知） |
| **MinIO** | latest | S3 兼容对象存储，替代阿里云 OSS |
| **Flyway** | 10.x | 数据库版本迁移，比 Liquibase 更轻 |
| **MapStruct** | 1.6+ | 编译期 DTO 映射，零运行时开销 |

**不选而留意的替代方案：**

| 不选 | 原因 | 未来可能切换 |
|------|------|-------------|
| JPA/Hibernate | 复杂查询不灵活 | 简单 CRUD 场景可局部使用 |
| PostgreSQL | MySQL 更普及 | 需要高级特性时（地理空间、全文索引） |
| Kafka | 微型项目过度 | 事件驱动架构阶段 |
| Spring Cloud | 过早分布式 | 微服务拆分时引入 |

### 3.2 管理后台前端

| 技术 | 版本 | 选型理由 |
|------|------|----------|
| **React** | 19 | Hooks 生态成熟、社区最大 |
| **TypeScript** | 5.x | 类型安全 |
| **Vite** | 6.x | 开发体验碾压 Webpack |
| **Ant Design** | 5.x | 管理后台组件库第一选择 |
| **TanStack Query** | 5.x | 服务端状态管理，取代 Redux 80% 场景 |
| **Zustand** | 5.x | 轻量客户端状态，比 Redux 简洁 |
| **React Router** | 7.x | 路由标准 |
| **MSW** | 2.x | API Mock，前后端并行开发 |

**为什么不选 Vue：**
- 管理后台场景下 React + Ant Design 的组件丰富度和生态优于 Vue 方案
- 但如果团队更熟悉 Vue，Vue 3 + Element-Plus 同属第一梯队

### 3.3 用户端前端（H5/Web）

| 技术 | 版本 | 选型理由 |
|------|------|----------|
| **Next.js** | 15+ (App Router) | SSR + SSG，SEO 友好、首屏快 |
| **TypeScript** | 5.x | 类型安全 |
| **Tailwind CSS** | 4.x | 原子化 CSS，设计系统落地 |
| **Shadcn/ui** | latest | 基于 Radix 的无障碍组件库，可控性强 |
| **TanStack Query** | 5.x | 服务端状态 |
| **Zustand** | 5.x | 客户端状态（购物车等） |
| **React Hook Form** | 7.x | 表单性能最优解 |
| **Zod** | 3.x | 运行时校验，与 TS 互补 |

**备选方案：Vue 3 + Nuxt 3 + Vant**

| 优势 | 劣势 |
|------|------|
| 上手更快，中文生态好 | React 生态组件更丰富 |
| Vant 移动端组件成熟 | Next.js SSR 优势在内容型电商明显 |
| UniApp 一键生成小程序 | Tailwind/Shadcn 学习曲线 |

> 如果 Mini Mall 强依赖**微信小程序 + 移动端 H5**，建议选 Vue + Nuxt + UniApp；
> 如果以 **Web 端用户体验** 为核心，选 React + Next.js。

---

## 4. 开发工具链

| 类别 | 选型 | 说明 |
|------|------|------|
| **包管理** | pnpm | 节省磁盘空间，monorepo 友好 |
| **Monorepo** | Turborepo | Vercel 出品，比 Nx 轻 |
| **代码规范** | Biome | 替代 ESLint + Prettier，一个工具搞定 |
| **Git Hooks** | Lefthook | 比 Husky 快（Rust 实现） |
| **API 文档** | SpringDoc (OpenAPI 3.1) | Knife4j 增强的 Spring 版 Swagger |
| **API 类型生成** | Orval / openapi-ts | 从 OpenAPI 自动生成前端 TS 类型和请求函数 |
| **CI/CD** | GitHub Actions | 免费，生态好 |

---

## 5. 项目结构建议

```
mini-mall/
├── apps/
│   ├── admin/          # 管理后台 (React + Ant Design)
│   └── web/            # 用户端 (Next.js)
├── server/
│   ├── mall-common/    # 公共模块：实体、工具类、异常
│   ├── mall-user/      # 用户模块：登录、注册、地址
│   ├── mall-product/   # 商品模块：分类、商品、SKU
│   ├── mall-order/     # 订单模块：购物车、订单、支付
│   └── mall-admin/     # 后台管理 API 模块
├── docs/               # 项目文档
├── docker/             # Dockerfile、compose 配置
├── docker-compose.yml
├── turbo.json
└── README.md
```

---

## 6. 风险与应对

| 风险 | 影响 | 应对 |
|------|------|------|
| Spring Boot 3.x 迁移问题 | 依赖不兼容 | 优先选择已适配 SB3 的库 |
| Next.js App Router 不稳定 | 开发效率降低 | 复杂页面可回退 Pages Router |
| 单体向微服务演进困难 | 技术债 | Module 间用接口隔离，禁止跨 module 直接查 DB |
