/** Simplified Chinese overlay for the `industries` collection (keyed by id; link labels merge by index). */
export const industriesZh: Record<string, any> = {
  'electronics': { name: "电子产品", risk: "设备往往在外壳出现损坏之前，就已因冲击和电路板弯折而失效——而退货成本远高于包装本身。", recommendation: "按设备尺寸定制的气柱袋，配合气垫膜保护配件并填充纸箱空隙。", productLinks: [{ label: "气柱袋" }, { label: "气垫膜" }] },
  'bottles': { name: "葡萄酒与瓶装产品", risk: "玻璃会在第一个受力点破碎——通常是包裹网络中的一次边角跌落——一只瓶子破碎就会毁掉整箱货。", recommendation: "按瓶子尺寸定制的瓶用气柱袋，单瓶或多瓶装均可。", productLinks: [{ label: "瓶装 / 葡萄酒气柱袋" }, { label: "气柱袋" }] },
  'cosmetics': { name: "化妆品", risk: "玻璃罐、泵头瓶和套装在盒内晃动，到货时就会刮花或渗漏——这不只是破损问题，更是退货和差评问题。", recommendation: "用气柱包裹罐子和瓶子；套装和不规则形状用气泡膜。", productLinks: [{ label: "气柱袋" }, { label: "气泡膜" }] },
  'ecommerce': { name: "电商与第三方仓配", risk: "在包裹量大的情况下，打包速度是瓶颈——拖慢产线的防护方案，撑不过旺季。", recommendation: "由打包台机器按需生产的填充气袋和气垫膜。", productLinks: [{ label: "填充气袋" }, { label: "气垫机" }] },
  'glassware': { name: "陶瓷与玻璃器皿", risk: "餐具、装饰品和瓷砖会因物品在纸箱内移位而出现边缘崩口和面与面的碰撞损伤。", recommendation: "每件用气柱包裹，层与层之间用气泡膜隔开。", productLinks: [{ label: "气柱袋" }, { label: "气泡膜" }] },
  'automotive': { name: "汽车零部件", risk: "灯具、饰件和成品部件一旦刮伤或开裂就成了废品——而笨重的泡沫包装还会抬高每票货的运费。", recommendation: "按零件形状定制的气柱袋；板材和壳体用护边护角。", productLinks: [{ label: "气柱袋" }, { label: "边角防护" }] },
  'appliances': { name: "家电与板材", risk: "边角在搬运中首当其冲——一个磕瘪的边角，就会让一台 A 级家电变成折价品。", recommendation: "充气护边护角，必要时配合气柱包裹。", productLinks: [{ label: "边角防护" }, { label: "气柱袋" }] },
  'fragile': { name: "其他易碎商品", risk: "只要在运输中会破碎、渗漏、刮花或磕凹，就需要专门设计的防护——而不是打包台边上随手抓来的填充物。", recommendation: "请提供产品的尺寸和重量——我们围绕它设计包装。", productLinks: [{ label: "定制包装" }, { label: "全部产品" }] },
};
