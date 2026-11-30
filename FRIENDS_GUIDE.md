# 给朋友使用

你和朋友不在同一个网络，因此应部署为 HTTPS 网站。当前改用 Netlify，局域网预览仅供自己调试参考。

## Netlify 部署（当前方案）

仓库的 netlify.toml 已设置构建命令 `npm run build`、发布目录 `.next`、Next.js 适配插件、Node.js 22，以及 `NEXT_PUBLIC_SELF_HOSTED_MODE=true`。配置不包含模型密钥。

通过 Netlify 网页部署时：

1. 在 https://app.netlify.com/ 注册或登录，可使用 GitHub 账号。
2. 选择新增项目，从 Git 导入（Import an existing project），连接 GitHub。
3. 选择 `Cen65/ai-virtual-phone`，部署分支选 `personal-dev`。
4. 使用 netlify.toml 中的构建设置；首次部署等待构建及 Next.js 适配步骤完成。
5. 将部署成功后的生产 HTTPS 地址发给朋友，各自在设置中配置模型 API。

如果项目暂未出现在仓库列表中，检查 Netlify GitHub App 是否获准访问这个仓库。

Netlify 部署是包含服务端 API 的 Next.js 应用，不能仅把源码或 `.next` 目录拖进静态网站上传框。

## 同一 Wi-Fi 下临时预览

当前开发服务监听 `0.0.0.0:3001`。本机浏览器打开 http://localhost:3001。

2026-11-14 检测到电脑 WLAN 地址为 `172.20.10.5`。朋友与电脑连接同一网络后，可以尝试打开：

http://172.20.10.5:3001

电脑需要保持开机且开发服务持续运行；更换网络后 IP 可能变化。若无法连接，确认设备不在隔离的访客网络，并检查 Windows 防火墙是否允许 Node.js 在对应网络接收连接。

普通局域网 HTTP 适合页面预览。手机浏览器的录音、Service Worker 等能力可能要求安全上下文，完整使用应部署到 HTTPS 网站。

## 长期使用：部署为 HTTPS 网站

推荐先沿用上游支持的 Vercel 部署方式。

1. 登录 GitHub，打开 https://github.com/xiaolongbao0709/ai-virtual-phone ，点击 Fork，创建自己账号下的仓库。
2. 本地开发成果目前在 `personal-dev` 分支。将它推送到自己的 Fork（替换用户名）：

```powershell
Set-Location E:\IDEA_WORK\ai-phone
git remote add origin https://github.com/你的GitHub用户名/ai-virtual-phone.git
git push -u origin personal-dev
git push origin upstream-baseline-2026-11-14
```

3. 登录 https://vercel.com/ ，新建项目，导入自己的 GitHub 仓库。
4. 框架使用 Next.js，项目根目录保持仓库根目录，Node.js 版本选择已在本地验证的 22.x。生产分支选择 `personal-dev`，构建命令使用 `npm run build`，输出目录保持框架默认。若第一次导入默认部署了 main，在项目 Git 设置中调整生产分支后重新部署。
5. 在环境变量中添加 `NEXT_PUBLIC_SELF_HOSTED_MODE=true`，用于 Production 环境。平台不会自动读取本地 `.env.local`。
6. 部署成功后，用生产站点的 HTTPS 地址在自己和朋友的实际网络中测试访问、聊天和备份恢复，再决定是否绑定域名。

GitHub Fork 已创建，开发分支已推送到 `Cen65/ai-virtual-phone`。公网地址以实际部署成功的结果为准。

模型 API Key 先由每位使用者在自己的应用设置中配置。不要将共享模型密钥放进 `NEXT_PUBLIC_*` 环境变量；若后续统一承担模型费用，需要增加服务端密钥管理、身份验证和额度限制。

## 朋友第一次打开

1. 用手机浏览器打开你发的 HTTPS 网址。
2. 点击启动画面的箭头进入桌面，确认初次通知。
3. 在“设置 → API 设置”中填写模型地址、API Key 和模型。
4. 创建或导入角色，发送一条消息。
5. iPhone 可用 Safari 分享菜单中的“添加到主屏幕”；安卓可在支持的浏览器菜单中选择“安装应用”或“添加到主屏幕”。具体名称随浏览器版本变化。
6. 使用数据管理导出备份，并妥善保存。

每个浏览器配置中的本地数据分别保存。你和朋友访问同一个网址不会自动共享聊天记录，也不代表多设备同步已经启用。清理站点数据、使用隐私浏览、换浏览器或换域名都可能导致看不到原有记录；变更访问地址前先导出备份。

当前单机模式跳过账号门禁，知道网址的人可能访问网站；它没有实现邀请制的私人站点。需要严格限定访问人数时，应在公开部署前增加访问控制。

## 参考

- 上游部署说明：https://github.com/xiaolongbao0709/ai-virtual-phone#部署到-netlify--vercel
- Vercel 入门：https://vercel.com/docs/getting-started-with-vercel
- PWA 安装：https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing
- 浏览器安全上下文：https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts
