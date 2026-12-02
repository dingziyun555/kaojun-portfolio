# KaoJun 交互作品集

当前版本：透明 CD 专辑目录，斜向叠放、悬停展开、选中转正、分类筛选、17 个项目详情。定稿封面保留原样。

## 本地运行

在本文件所在目录运行：

```sh
python3 -m http.server 8080
```

浏览器访问 http://localhost:8080 。请通过 HTTP 服务打开此源码版本，项目数据由 projects.json 读取。另有单文件离线版本，可直接用浏览器打开。

## 文件

- index.html：页面结构
- style.css：版式、专辑外观、黑白主题、响应式样式
- app.js：预览、滚轮、详情、图片放大、目录导航
- projects.json：项目标题、年份、职责、图注和图片列表
- assets/：图片与字体
- licenses/：随附字体许可

## 同事协作

可以导入自己的 GitHub 仓库，通过分支和 Pull Request 协作。私有仓库也可以邀请同事，不要求公开源码。本包不包含原站点的 .git 历史、.openai 站点配置、访问令牌或本机绝对路径。

## 静态托管

此项目无需后端、数据库或构建步骤，可放在支持 HTML/CSS/JS 静态文件的托管服务上。

若选择 GitHub Pages：将这些文件放在仓库根目录，并在 Settings → Pages 选择相应分支的根目录作为发布源。可用性以 GitHub 当前计划和设置为准。所有资源使用相对路径，兼容项目子路径。

官方说明：https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages

## 内容维护

项目事实沿用用户提供的作品集。使用实际项目图片、经用户确认的资福寺画面及定稿封面。此交接包用于继续开发；创建仓库、开放访问、域名绑定是独立操作。
