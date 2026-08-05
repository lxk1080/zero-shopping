# Mini Mall — GitHub 同类项目分析

> ⚠️ **已过时，仅参考。** 技术选型已变更为 Next.js 全栈方案，以 [architecture-design.md](architecture-design.md) 为准。
>
> 调研时间：2026-08-05

## 1. 项目定位

Mini Mall 定位为**微型电商**，目标是小而美、快速启动、易于学习和扩展。以下从 GitHub 上筛选了 4 个最接近该定位的项目进行深入分析。

---

## 2. 项目详细分析

### 2.1 litemall ⭐ 最匹配

| 维度 | 详情 |
|------|------|
| **仓库** | https://github.com/linlinjava/litemall |
| **Star** | ~19.6k |
| **许可证** | MIT |
| **最后更新** | 2025-01 |

**技术栈：**
- 后端：Spring Boot + MyBatis + MySQL + Redis
- 管理后台：Vue 2 + Element UI
- 用户端 H5：Vue 2 + Vant
- 小程序：微信小程序原生

**优点：**
- MIT 协议，商用友好
- 功能完整：商品、订单、购物车、优惠券、团购、搜索、足迹、客服
- 文档齐全，社区活跃
- 轻量级，无过度设计

**缺点：**
- Vue 2 技术栈偏旧
- 单体架构，无微服务支持
- 无 TypeScript
- 测试覆盖低

---

### 2.2 newbee-mall ⭐ 技术栈最新

| 维度 | 详情 |
|------|------|
| **仓库** | https://github.com/newbee-ltd/newbee-mall |
| **Star** | ~11k |
| **许可证** | GPL-3.0（注意商用限制） |
| **最后更新** | 2025（持续活跃） |

**技术栈（前后端分离版）：**
- 后端：Spring Boot 2.x + MyBatis + MySQL + Redis
- 管理后台：Vue 3 + Element-Plus + Pinia + TypeScript
- 用户端：Vue 3 + Vant 4
- 微服务版：Spring Cloud Alibaba + Nacos + Sentinel + Seata + Gateway + ELK

**优点：**
- **Vue 3 + Vite + TypeScript**，技术栈先进
- 多版本可选（单体/前后端分离/微服务/秒杀/Go）
- 文档完善，教程丰富
- 有线上预览环境

**缺点：**
- GPL-3.0 协议，商用需谨慎
- 功能偏向 PC 端展示，移动端体验一般
- 代码注释较少

---

### 2.3 waynboot-mall ⭐ 2024 年新项目

| 维度 | 详情 |
|------|------|
| **仓库** | https://github.com/wayn111/waynboot-mall |
| **Star** | ~1k |
| **许可证** | MIT |
| **最后更新** | 2025-04 |

**技术栈：**
- 后端：Spring Boot 3.x + JDK 17 + MyBatis-Plus + MySQL + Redis + RabbitMQ + Elasticsearch
- 前端：Vue 3 + Element-Plus
- 部署：Docker Compose 一键部署

**优点：**
- **Spring Boot 3 + JDK 17**，技术栈非常新
- MIT 协议
- Docker 部署支持

**缺点：**
- Star 较少，社区还不够活跃
- 功能不如前两者完善
- 文档偏少

---

### 2.4 mall-swarm ⭐ 微服务标杆

| 维度 | 详情 |
|------|------|
| **仓库** | https://github.com/macrozheng/mall-swarm |
| **Star** | ~12k |
| **许可证** | Apache-2.0 |
| **最后更新** | 2025 |

**技术栈：**
- 后端：Spring Cloud Alibaba + Spring Boot 3 + MyBatis + MySQL + Redis + MongoDB + Elasticsearch + RabbitMQ + Seata
- 前端：Vue + Element UI + UniApp（移动端）
- 基础设施：Nacos + Gateway + Sentinel + Docker + K8s

**优点：**
- 微服务架构完整，企业级方案
- 文档非常齐全，附带全套 Spring Cloud 教程
- Apache-2.0 协议

**缺点：**
- **过重**，不符合 Mini Mall "微型"定位
- 学习曲线陡峭
- 启动依赖多（至少需要 6+ 个中间件）

---

## 3. 对比总结

| 维度 | litemall | newbee-mall | waynboot-mall | mall-swarm |
|------|----------|-------------|---------------|------------|
| 匹配度 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐ |
| 复杂度 | 低 | 中 | 中 | 高 |
| 技术栈新旧 | 偏旧 | 较新 | 最新 | 新 |
| 协议 | MIT | GPL-3.0 | MIT | Apache-2.0 |
| 文档 | 好 | 好 | 一般 | 最好 |
| 微服务 | ❌ | ✅ 可选 | ❌ | ✅ |

---

## 4. 结论

**Mini Mall 最值得参考的项目：**

1. **litemall** — 功能设计和模块划分最接近 Mini Mall 定位，取其架构思路
2. **newbee-mall** — 取其 Vue 3 + TypeScript 的现代化前端实践
3. **mall-swarm** — 为未来的微服务扩展提供架构参考
