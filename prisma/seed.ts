import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // 1. 创建管理员
  const adminHash = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@mini-mall.dev' },
    update: {},
    create: {
      email: 'admin@mini-mall.dev',
      passwordHash: adminHash,
      name: 'Admin',
      role: 'ADMIN',
    },
  })
  console.log(`  ✓ Admin: ${admin.email}`)

  // 2. 创建演示用户
  const userHash = await bcrypt.hash('user123', 10)
  const demoUser = await prisma.user.upsert({
    where: { email: 'user@mini-mall.dev' },
    update: {},
    create: {
      email: 'user@mini-mall.dev',
      passwordHash: userHash,
      name: 'Demo User',
      role: 'USER',
    },
  })
  console.log(`  ✓ Demo User: ${demoUser.email}`)

  // 3. 创建分类
  const categoryData = [
    { name: '手机', slug: 'phone', sort: 1 },
    { name: '电脑', slug: 'pc', sort: 2 },
    { name: '耳机', slug: 'headphone', sort: 3 },
    { name: '配件', slug: 'accessory', sort: 4 },
    { name: '家居', slug: 'home', sort: 5 },
    { name: '运动', slug: 'sport', sort: 6 },
  ]

  const categories: Record<string, string> = {}
  for (const cat of categoryData) {
    const c = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sort: cat.sort },
      create: { name: cat.name, slug: cat.slug, sort: cat.sort },
    })
    categories[c.slug] = c.id
  }
  console.log(`  ✓ Categories: ${categoryData.length} created`)

  // 4. 创建商品（每分类 5 个）
  const productNames: Record<string, string[]> = {
    phone: ['智能手机 X1', '折叠屏 Z2', '拍照旗舰 P3', '性价比之王 A4', '商务旗舰 B5'],
    pc: ['轻薄本 Air', '游戏本 Pro', '台式工作站', '二合一平板', '迷你主机'],
    headphone: ['降噪耳机 ANC-1', '运动耳机 BT-2', '监听耳机 Pro', '真无线 TWS-3', '头戴式 HD-4'],
    accessory: ['65W 快充头', '无线充电板', 'Type-C 数据线', '蓝牙键盘', 'USB-C 扩展坞'],
    home: ['智能台灯', '空气净化器', '扫地机器人', '智能插座', '温湿度计'],
    sport: ['跑步鞋 Air', '瑜伽垫 Pro', '智能手表', '运动水壶', '跳绳'],
  }

  let productCount = 0
  for (const [catSlug, names] of Object.entries(productNames)) {
    for (let i = 0; i < names.length; i++) {
      const name = names[i]
      const slug = `${catSlug}-${i + 1}`
      const price = Math.floor(Math.random() * 50000) + 1000
      const stock = Math.floor(Math.random() * 200) + 10
      const sales = Math.floor(Math.random() * 100)

      await prisma.product.upsert({
        where: { slug },
        update: {},
        create: {
          name,
          slug,
          description: `${name} — 高品质，值得信赖。详细参数请查看商品详情。`,
          price,
          stock,
          image: `https://picsum.photos/seed/${slug}/600/600`,
          categoryId: categories[catSlug],
          sales,
          status: 'ACTIVE',
        },
      })
      productCount++
    }
  }
  console.log(`  ✓ Products: ${productCount} created`)

  console.log('✅ Seed completed!')
  console.log('')
  console.log('   Login credentials:')
  console.log('   Admin: admin@mini-mall.dev / admin123')
  console.log('   User:  user@mini-mall.dev  / user123')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
