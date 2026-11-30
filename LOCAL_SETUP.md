# 本地开发说明

本项目用于本人和亲友使用，在 AI Virtual Phone 上继续开发。

## 原版基线

- 上游：https://github.com/xiaolongbao0709/ai-virtual-phone
- 上游分支：main
- 基线提交：d9ca6fab12112bdefe1751207aba4c4d13c63359
- 原版标签：upstream-baseline-2026-11-14
- 本地开发分支：personal-dev
- 保留原项目的 LICENSE、NOTICE 和素材授权说明。

## 启动

在 PowerShell 中执行：

```powershell
Set-Location E:\IDEA_WORK\ai-phone
npm run dev
```

打开 http://localhost:3001 。终端按 Ctrl+C 停止服务。若已有服务占用端口，先停止原服务。

依赖已经安装；以后重新安装使用 `npm ci`，保持 package-lock.json 的锁定版本。

`.env.local` 已根据 `.env.example` 创建，开启 `NEXT_PUBLIC_SELF_HOSTED_MODE=true`，使用本地单机账号。该文件被 Git 忽略，不提交真实密钥。

## 首次使用

1. 进入应用的“设置 → API 设置”，填写自己的模型 Base URL、API Key 和模型。
2. 创建或导入一个角色，发送一条消息，确认回复正常。
3. 在设置的数据管理中导出备份，并确认能够恢复。恢复前先备份当前数据。

模型调用需要有效的 API 配置；未配置时无法验证真实模型回复。
聊天使用浏览器 IndexedDB 等本地存储；同一网址在不同浏览器、设备中并不自动同步。不要用清理浏览器数据的方式更新应用。私密浏览模式不适合作为长期数据存储。

## 构建及检查

```powershell
npm run build
npm run start
```

生产运行与开发运行默认都使用 3001 端口，请先停止另一服务。

上游 next.config.mjs 默认跳过构建时的 TypeScript 和 ESLint 检查。构建成功不代表类型检查或代码规范检查通过；后续二开应另行检查。

## 本次验证（2026-11-14）

- Node.js 22.21.0、npm 10.9.4，`npm ci` 安装成功。
- `npm run build` 生产构建通过。
- `npx tsc --noEmit --pretty false` 独立类型检查通过。
- `npm run check:push` 通过。
- `npm run check:weixin` 通过，覆盖 385 个场景。修复了该脚本在 Windows 上通过 URL pathname 解析目录造成盘符重复的问题，改用 fileURLToPath。
- `npm run check:sdk` 没有严重不一致，保留上游 5 项提醒。
- 在 Edge 浏览器模拟 390×844 和 412×915 两种手机尺寸，确认启动页可以进入桌面，无页面脚本异常、无横向溢出。
- 首页、PWA 清单和桌面图标均返回 HTTP 200。
- 单机模式下未配置 Supabase，账号接口 `/api/auth/me` 返回 503；应用跳过账号门禁，可以进入桌面。
- 未验证真实 iOS/安卓设备、真实模型回复和用户数据备份恢复；这些仍需在配置模型并产生数据后验收。
- 浏览器截图在 `.codex/verification/`，该目录被 Git 忽略。

## 自己的 GitHub 仓库

已创建 Fork：https://github.com/Cen65/ai-virtual-phone ，`personal-dev` 分支及原版基线标签均已推送。以下命令仅供重新连接仓库时参考（已连接时无需重复执行）：

```powershell
git remote add origin https://github.com/Cen65/ai-virtual-phone.git
git push -u origin personal-dev
git push origin upstream-baseline-2026-11-14
```

`upstream` 保留原项目地址。后续可以用 `git fetch upstream` 获取更新，再在独立分支中评估合并。

给亲友提供修改后的网络版本时，保留许可证、版权声明，并按 AGPL 要求向使用者提供对应版本源码入口。第三方素材按 NOTICE 单独处理。
