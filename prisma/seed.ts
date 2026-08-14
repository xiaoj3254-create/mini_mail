import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 开始填充种子数据...\n");

  // ===== 用户 =====
  // 使用 src/lib/password.ts 的 hashPassword 保持哈希逻辑一致
  const { hashPassword } = await import("../src/lib/password");

  const adminPassword = await hashPassword("admin123");
  const admin = await prisma.user.upsert({
    where: { email: "admin@minimall.com" },
    update: {},
    create: {
      email: "admin@minimall.com",
      password: adminPassword,
      name: "管理员",
      role: "ADMIN",
    },
  });
  console.log(`✅ 管理员: ${admin.email} / admin123`);

  const userPassword = await hashPassword("123456");
  await prisma.user.upsert({
    where: { email: "test@minimall.com" },
    update: {},
    create: {
      email: "test@minimall.com",
      password: userPassword,
      name: "测试用户",
      role: "CUSTOMER",
    },
  });
  console.log(`✅ 测试用户: test@minimall.com / 123456`);

  // ===== 分类 =====
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: "electronics" },
      update: {},
      create: { name: "电子产品", slug: "electronics", description: "手机、电脑、数码配件" },
    }),
    prisma.category.upsert({
      where: { slug: "clothing" },
      update: {},
      create: { name: "服装", slug: "clothing", description: "男装、女装、鞋帽" },
    }),
    prisma.category.upsert({
      where: { slug: "food" },
      update: {},
      create: { name: "食品", slug: "food", description: "零食、饮料、生鲜" },
    }),
    prisma.category.upsert({
      where: { slug: "books" },
      update: {},
      create: { name: "图书", slug: "books", description: "小说、技术、教育" },
    }),
  ]);
  console.log(`✅ ${categories.length} 个分类已创建`);

  // ===== 商品 =====
  const products = [
    // 电子产品
    {
      name: "iPhone 16 Pro Max",
      description:
        "搭载 A18 Pro 芯片，6.9 英寸超视网膜 XDR 显示屏，4800 万像素主摄，钛金属设计，支持 USB-C 接口，电池续航最长 33 小时。",
      price: 9999,
      stock: 50,
      images: JSON.stringify([
        "https://picsum.photos/seed/iphone16/600/600",
        "https://picsum.photos/seed/iphone16b/600/600",
        "https://picsum.photos/seed/iphone16c/600/600",
      ]),
      categoryId: categories[0].id,
    },
    {
      name: "MacBook Air M4",
      description:
        "13.6 英寸 Liquid Retina 显示屏，M4 芯片，16GB 统一内存，256GB 固态硬盘，18 小时电池续航，仅重 1.24 千克。",
      price: 8999,
      stock: 30,
      images: JSON.stringify([
        "https://picsum.photos/seed/macbookair/600/600",
        "https://picsum.photos/seed/macbookairb/600/600",
      ]),
      categoryId: categories[0].id,
    },
    {
      name: "AirPods Pro 第三代",
      description:
        "自适应音频，主动降噪升级至 2 倍效果，通透模式，个性化空间音频，USB-C 充电盒，防汗抗水 IPX4。",
      price: 1899,
      stock: 100,
      images: JSON.stringify([
        "https://picsum.photos/seed/airpods/600/600",
        "https://picsum.photos/seed/airpodsb/600/600",
      ]),
      categoryId: categories[0].id,
    },
    {
      name: "Apple Watch Ultra 2",
      description:
        "49 毫米钛金属表壳，精准双频 GPS，2000 尼特亮度，100 米防水，深度计与水温感应，86 小时低功耗模式。",
      price: 6499,
      stock: 25,
      images: JSON.stringify([
        "https://picsum.photos/seed/applewatch/600/600",
      ]),
      categoryId: categories[0].id,
    },
    {
      name: "机械键盘 K8 Pro",
      description:
        "87 键 TKL 布局，Gateron G Pro 轴体，热插拔可换轴，PBT 双色键帽，RGB 背光，有线/蓝牙/2.4G 三模连接。",
      price: 499,
      stock: 200,
      images: JSON.stringify([
        "https://picsum.photos/seed/keyboard/600/600",
        "https://picsum.photos/seed/keyboardb/600/600",
      ]),
      categoryId: categories[0].id,
    },
    // 服装
    {
      name: "春季轻薄羽绒服",
      description:
        "90% 白鹅绒填充，蓬松度 800+，防风防泼水面料，连帽设计，可收纳至便携袋，适合春秋季穿着。",
      price: 599,
      stock: 80,
      images: JSON.stringify([
        "https://picsum.photos/seed/jacket/600/600",
        "https://picsum.photos/seed/jacketb/600/600",
      ]),
      categoryId: categories[1].id,
    },
    {
      name: "纯棉圆领卫衣",
      description:
        "100% 新疆长绒棉，320g 加厚毛圈面料，宽松落肩版型，不易缩水褪色，8 色可选。",
      price: 199,
      stock: 300,
      images: JSON.stringify([
        "https://picsum.photos/seed/hoodie/600/600",
        "https://picsum.photos/seed/hoodieb/600/600",
      ]),
      categoryId: categories[1].id,
    },
    {
      name: "经典款小白鞋",
      description:
        "头层牛皮鞋面，橡胶大底，Ortholite 鞋垫，百搭设计，舒适透气，适合日常通勤和休闲出行。",
      price: 399,
      stock: 150,
      images: JSON.stringify([
        "https://picsum.photos/seed/shoes/600/600",
      ]),
      categoryId: categories[1].id,
    },
    // 食品
    {
      name: "精选混合坚果礼盒",
      description:
        "500g 装，含腰果、巴旦木、夏威夷果、核桃、榛子，原味烘焙无添加，每日坚果一袋装，健康零食首选。",
      price: 89,
      stock: 500,
      images: JSON.stringify([
        "https://picsum.photos/seed/nuts/600/600",
        "https://picsum.photos/seed/nutsb/600/600",
      ]),
      categoryId: categories[2].id,
    },
    {
      name: "精品挂耳咖啡礼盒",
      description:
        "30 片装，5 种风味混合，100% 阿拉比卡豆，氮气保鲜，独立包装，现磨风味随时随地享用。",
      price: 129,
      stock: 200,
      images: JSON.stringify([
        "https://picsum.photos/seed/coffee/600/600",
      ]),
      categoryId: categories[2].id,
    },
    // 图书
    {
      name: "深入理解计算机系统（原书第4版）",
      description:
        "从程序员视角揭示计算机系统本质，涵盖处理器架构、存储器层次、链接、异常控制流等核心主题，CS经典必读。",
      price: 139,
      stock: 60,
      images: JSON.stringify([
        "https://picsum.photos/seed/csbook/600/600",
      ]),
      categoryId: categories[3].id,
    },
    {
      name: "三体全集",
      description:
        "刘慈欣代表作，含《三体》《黑暗森林》《死神永生》，雨果奖获奖作品，中国科幻文学里程碑。",
      price: 99,
      stock: 120,
      images: JSON.stringify([
        "https://picsum.photos/seed/threebody/600/600",
        "https://picsum.photos/seed/threebodyb/600/600",
      ]),
      categoryId: categories[3].id,
    },
  ];

  // 幂等：先清空商品再重新插入（Product 无 name 唯一约束，createMany 不支持 upsert）
  await prisma.product.deleteMany();
  await prisma.product.createMany({ data: products });
  console.log(`✅ ${products.length} 个商品已创建`);
  console.log("\n🎉 种子数据填充完成！");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });