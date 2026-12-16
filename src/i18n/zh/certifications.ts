/** Simplified Chinese overlay for src/data/certifications.ts (keyed by id; fields merge by index). */
export const certificationsZh: Record<string, any> = {
  iso9001: {
    title: 'ISO 9001:2015',
    kind: '质量管理体系认证证书',
    holder: '惠州市凯一晨包装材料有限公司（Huizhou Kaiyichen Packaging Materials Co., Ltd.）',
    fields: [
      { label: '证书编号' },
      { label: '颁发机构', value: '广东坤泽国际认证有限公司（KZIC）' },
      { label: '认证标准' },
      { label: '认证范围', value: '塑料包装材料及包装机械设备的生产' },
      { label: '首次认证', value: '2022 年 10 月 20 日' },
      { label: '现行证书', value: '2026 年 9 月 15 日颁发 · 有效期至 2028 年 10 月 19 日' },
    ],
    note: '该证书涵盖位于惠州市博罗县的生产工厂的质量管理体系。证书由工厂持有，而非广州硕优科技有限公司。',
  },
  'ce-machinery': {
    title: '机械指令符合性（CE）',
    kind: 'SGS 机械指令（MD）符合性验证',
    holder: '惠州市凯一晨包装材料有限公司（Huizhou Kai Yi Chen Packaging Materials Co., Ltd.）',
    fields: [
      { label: '文件编号', value: 'MD GZES2406011697MD（SGS-CSTC，2024 年 7 月 10 日）' },
      { label: '测试标准', value: '机械指令 2006/42/EC 附录 I；EN 60204-1:2018；EN ISO 12100:2010' },
      { label: '涵盖型号', value: 'XYD-H045、XYD-H045PLUS、XYD-H035、XYD-C10、XYD-T30、XYD-T30S（以及 H045、C10、T30、T30S 型号系列）' },
    ],
    note: 'SGS 依据上述标准对所列气垫机型号的样机进行了测试。该验证用于支持制造商自身的欧盟合规声明（EC Declaration of Conformity）——它不是独立的产品认证，且仅适用于所列型号。未列出的机器型号，报价时不带 CE 声明。',
  },
  'rohs-pa-pe': {
    title: 'RoHS 测试报告——PA/PE 气柱膜',
    kind: 'SGS 针对送检样品的测试报告',
    holder: '送检方：惠州市凯一晨包装材料有限公司（Huizhou Kaiyichen Packaging Materials Co., Ltd.）',
    fields: [
      { label: '报告编号', value: 'SZXPC26000922309（SGS-CSTC 深圳，2026 年 3 月 4 日）' },
      { label: '送检样品', value: 'PA/PE 多层共挤膜（气柱材料）' },
      { label: '结果', value: '十项 RoHS 物质（重金属、PBB、PBDE、四种邻苯二甲酸酯）：均未检出' },
    ],
    note: '这是针对一个送检薄膜样品、按 IEC 62321 系列标准出具的测试报告——并非整条产品线的认证。完整报告可在报价时应要求提供。',
  },
  'rohs-hdpe': {
    title: 'RoHS 测试报告——HDPE 气垫 / 填充膜',
    kind: 'SGS 针对送检样品的测试报告',
    holder: '送检方：惠州市凯一晨包装材料有限公司（Huizhou Kaiyichen Packaging Materials Co., Ltd.）',
    fields: [
      { label: '报告编号', value: 'SZXPC26000922303（SGS-CSTC 深圳，2026 年 3 月）' },
      { label: '送检样品', value: 'HDPE 膜（气垫及填充材料）' },
      { label: '结果', value: '十项 RoHS 物质（重金属、PBB、PBDE、四种邻苯二甲酸酯）：均未检出' },
    ],
    note: '这是针对一个送检 HDPE 膜样品的单独测试报告——气垫及填充产品线使用的薄膜与 PA/PE 气柱材料不同，因此两份报告分别列出。完整报告可应要求提供。',
  },
};
