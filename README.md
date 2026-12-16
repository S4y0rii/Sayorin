# blog-theme

极简静态博客主题（Astro + Tailwind CSS + Markdown），与私有内容仓库 `blog-content` 完全解耦，部署于 Cloudflare Workers Static Assets。

## 开发分支约定

* **日常修改主题务必在 `dev` 分支进行**。
* `main` 分支专用于线上稳定版本；合并到 `main`（或 `blog-content` 推送触发 `repository_dispatch`）时自动构建并部署。

## 本地开发环境

1. 将 `blog-theme` 与 `blog-content` 平级存放于 `~/Sayori/blog/`：
   ```text
   ~/Sayori/blog/
   ├── blog-theme/
   └── blog-content/
   ```
2. 创建软链接（已被 `.gitignore` 忽略）：
   ```bash
   ln -sfn ../../blog-content src/content-link
   ```
3. 配置环境变量 `BLOG_CONTENT_PATH`（或在 `blog-theme/.env` 中写入）：
   ```env
   BLOG_CONTENT_PATH=/home/lin/Sayori/blog/blog-content
   ```
4. 安装依赖并启动本地预览（`dev` 模式下会显示 `draft: true` 的文章与动态）：
   ```bash
   npm install
   npm run dev
   ```

## 写作脚本（`blog` CLI）

可通过 `npm link` 将 `./scripts/cli.mjs` 链接为全局 `blog` 命令，或使用 `npm run blog -- <cmd>`：

* 新建文章（同时生成 `images/arti-<name>/`，默认 `draft: true`）：
  ```bash
  blog article docker-intro "Docker 入门指南"
  ```
* 新建碎碎念动态（同时生成 `images/memo-<timestamp>/`，无 YAML 头直接开写）：
  ```bash
  blog memo
  ```

## 非透明构建规则说明（务必知晓）

### 1. Memos 的时间戳隐式解析规则

`blog-content/memos/*.md` **允许完全不写 YAML Frontmatter**，构建脚本按以下规则推导每条 Memo 的发布时间与状态：

1. **默认从文件名解析东八区时间（`+08:00`）**：
   * 支持 `YYYY-MM-DD-HHmm.md`（精确到分，秒补 `00`，例如 `2026-12-16-1405.md` → `2026-12-16T14:05:00+08:00`）；
   * 支持 `YYYY-MM-DD-HHmmss.md`（精确到秒，例如 `2026-12-16-140530.md` → `2026-12-16T14:05:30+08:00`）；
   * 也兼容仅日期格式 `YYYY-MM-DD.md`（时间补 `00:00:00+08:00`）。
2. **显式字段优先覆盖**：若在 Memo 顶部手动写了 YAML `time` 字段，则**以 YAML 中的 `time` 为准**，覆盖文件名解析结果。
3. **草稿规则**：未写 `draft` 时默认 `draft: false`（直接发布）；手动添加 `draft: true` 后，仅在 `dev` 模式可见，生产构建完全忽略。

### 2. Articles 缺省摘要与草稿过滤

* `description` 未填写时，构建脚本会自动去除 Markdown 语法后**截取正文前 50 个字符**作为列表摘要与 OG 描述。
* 生产构建（`npm run build`）会完全过滤 `draft: true` 的文章与动态：不生成对应 HTML 页面，也不会进入列表、标签页、RSS 与 Sitemap。

### 3. Flinks 友链信息构建时拉取与本地化

* `flinks.yaml` 仅需提供 `github` 与 `blog` 链接；构建阶段通过 GitHub REST API 拉取头像、昵称与简介，并将头像下载至静态构建目录随站点 CDN 分发，避免访客端直连 GitHub 限流或裂图。
* 若在 `flinks.yaml` 中显式填写了 `name`、`bio` 或 `avatar`，则覆盖 API 返回值，同时在离线构建时作为兜底。

## 配色修改

全站所有颜色统一声明于 `src/styles/tokens.css`（`:root` 浅色与 `html.dark` 深色），修改该文件即可全局生效。
