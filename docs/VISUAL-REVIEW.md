# 视觉复查 · 2026-12-12

旧版日历文字重叠、组件截断，先前流程通过的记录无法证明视觉合格。逐项修改和界面操作见 [应用重建](UI-REBUILD.md)。

- 用 Chrome 打开 27 个应用首页，查看截图，同时检查默认桌面、安装扩展后的分页和图标编辑。桌面布局额外检查了 360、390、430、534、1280 像素宽度。展开月历检查七列日期是否可读、底部是否被 Dock 遮挡。
- 分离月历的内部网格样式，取消组件区嵌套滚动，修正表单撑高、复选框宽度、联系人按钮折行、推特空状态标题和列表进入详情时的滚动位置。
- 移除默认风景壁纸，桌面使用柔粉淡紫渐变。检查果冻、雾面、月白三种图标，单独替换、取消、刷新、恢复默认和错误文件处理。
- 本地生产预览串行执行 49 个浏览器脚本（含兼容入口），首轮通过 46 个。修正世界书标题定位、项目根路径尾斜杠和线下模式按钮的可访问名称。复测 browser、desktop、offline、icon-studio、beauty、twitter-redesign、visual-layout、pages 均通过。
- 浏览器中的角色服务使用受控响应。真实模型、实体 iPhone 和系统软键盘尚未验证。购物、支付和社交数据仅用于虚拟手机。

## 复现

设置 PURIN_QA_URL 为站点根地址（结尾不带斜杠），PURIN_QA_PLAYWRIGHT 指向本机 Playwright 模块。用 node scripts/run-browser-suite.mjs 串行执行浏览器检查。用 node scripts/capture-visual-review.mjs 生成首页截图和索引，打开 .qa-artifacts/visual-review 下的 build 或 pages 目录逐图查看。图像与运行产物只保留在本机。
