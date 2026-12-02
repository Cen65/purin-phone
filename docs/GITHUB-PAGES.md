# GitHub Pages 发布

2026-12-02，用户授权改为GitHub Pages。站点 https://cen65.github.io/purin-phone/ ，仓库main，GitHub Actions发布dist，无需Netlify额度。

构建：pnpm build --base=/purin-phone/。图标/manifest使用构建基础路径；manifest相对起点和图标；Service Worker按安装scope预缓存，仅管理当前项目路径和对应缓存，不接管其他Pages项目。默认根路径部署依然可用。

本地278项测试、子路径构建通过。check-pages.mjs验证资源、manifest、SW作用域、设置深链刷新和离线启动；check-chat.mjs、check-backup.mjs在同一子路径回归通过。工作流每次main推送先测试再构建，使用GitHub Pages环境发布。公网验收待本次Actions完成后记录。

跨域名浏览器数据不自动迁移：原站设置导出全量备份，到新站设置恢复。包不带API密钥，模型设置需用户后续自行填写。

发布成功：GitHub Actions run 46907970746，部署提交958faf165e929cbadc2d734c00934baac6cb840f，结论success。线上地址 https://cen65.github.io/purin-phone/ 。工作流链接：https://github.com/Cen65/purin-phone/actions/runs/46907970746 。线上完整浏览器验收结果另附完成记录。

公网验收完成：2026-12-02，35/35浏览器脚本在 https://cen65.github.io/purin-phone 执行通过，含子路径PWA/离线、聊天、备份、全部可选应用、主线分支和多标签保护。278项单元测试由本地及Actions通过。结果见docs/QA-GITHUB-PAGES.json。真实模型配置与真机输入/后台播放仍按用户约定后续复查。
