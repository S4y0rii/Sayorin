# blog-theme

极简静态博客主题，基于 Astro、Tailwind CSS 与 Markdown 构建。采用系统宋体排版、浅/深色模式切换与纯文本交互设计，内容与主题仓库解耦，可部署于 Cloudflare Workers Static Assets 或任意静态托管服务。

## 内容仓库结构

主题通过 `src/content-link` 读取独立的内容仓库（例如 `blog-content`），目录结构如下：

```text
blog-content/
├── site.yaml           # 站点配置（title, url, description, defaultOgImage, author, footerText）
├── index.md            # 首页引言内容（可选）
├── intro.md            # 个人简介页（可选 frontmatter: name, avatar, bio）
├── flinks.yaml         # 友链列表（必填: github, blog；可选覆盖: name, bio, avatar）
├── articles/           # 文章 Markdown（必填: title, time；可选: tags, draft, description, updated, cover, pinned）
├── memos/              # 碎碎念动态 Markdown（可无 frontmatter；可选: time, draft）
└── images/             # 本地图片目录（支持相对路径自动优化，也兼容 https:// 外链）
```

## 快速开始

### 1. 关联内容仓库

建议将主题仓库与内容仓库平级放置，并在主题目录下创建软链接：

```text
workspace/
├── blog-theme/
└── blog-content/
```

```bash
ln -sfn ../../blog-content src/content-link
```

> 若内容仓库不在 `../blog-content`，需同步调整 `astro.config.mjs` 中的 `vite.server.fs.allow`。

### 2. 本地预览与构建

```bash
npm install
npm run dev      # 本地预览（会显示 draft: true 的草稿）
npm run check    # 类型检查
npm run build    # 构建静态站点至 dist/
```

### 3. 写作脚本（可选）

内置 `blog` CLI 用于快速创建文章或动态模板及其对应的图片目录。

先通过环境变量或 `.env` 文件配置内容仓库路径：

```env
BLOG_CONTENT_PATH=/path/to/blog-content
```

执行 `npm link` 注册全局 `blog` 命令（或使用 `npm run blog -- <cmd>`）：

```bash
# 新建文章（默认 draft: true）并创建 images/arti-<name>/
blog article docker-intro "Docker 入门指南"

# 新建动态（无 frontmatter，按当前时间命名）并创建 images/memo-<timestamp>/
blog memo
```

### 4. 自定义外观

全站配色、字体与阅读栏宽度统一声明在 `src/styles/tokens.css`（`:root` 浅色与 `html.dark` 深色），修改该文件即可全局生效。

### 5. 部署

* 构建产物位于 `dist/`，可直接部署至任意静态托管平台。
* 如部署至 Cloudflare Workers Static Assets，请修改 `wrangler.jsonc` 中的 `name`（或部署时传入 `--name <worker-name>`）后执行 `npx wrangler deploy`。
* 如使用 `.github/workflows/deploy.yml` 自动部署，需在仓库 **Settings → Secrets and variables → Actions** 中配置以下 Secrets：
  * `CONTENT_REPO`：内容仓库全名（格式 `owner/repo`）
  * `CONTENT_READ_TOKEN`：可读取内容仓库的 GitHub Token
  * `CLOUDFLARE_API_TOKEN`：Cloudflare 部署 API Token
  * `CLOUDFLARE_ACCOUNT_ID`：Cloudflare Account ID
  * `CLOUDFLARE_WORKER_NAME`：目标 Cloudflare Worker 名称

## 注意事项

### 1. 时区与 Memos 文件名时间规则

* 全站日期与时间统一按东八区（`UTC+8`）解析和格式化；未显式标注时区的时间字符串默认按 `+08:00` 处理。
* `memos/*.md` 允许完全不写 YAML Frontmatter，构建时默认按文件名推导发布时间：
  * `YYYY-MM-DD-HHmm.md`（秒补 `00`）
  * `YYYY-MM-DD-HHmmss.md`
  * `YYYY-MM-DD.md`（时间补 `00:00:00`）
* 若在 Memo 顶部手动填写了 `time` 字段，则以 `time` 为准。

### 2. 草稿默认值与过滤

* **Articles** 默认 `draft: true`，发布前需手动改为 `draft: false`；**Memos** 默认 `draft: false`（直接发布）。
* `draft: true` 的内容仅在 `npm run dev` 下可见；执行 `npm run build` 时会被完全忽略，不生成页面，也不会进入文章列表、标签页、RSS（`/rss.xml`、`/memorss.xml`）及 Sitemap。

### 3. 缺省摘要与正文渲染

* 文章未填写 `description` 时，会自动去除 Markdown 语法并截取正文前 50 个字符作为列表摘要与 OG 描述。
* 正文支持 GitHub 风格提示块（`> [!NOTE]` / `TIP` / `IMPORTANT` / `WARNING` / `CAUTION`）、站外链接新标签页打开，以及独占一段且含 `alt` 的图片自动生成图注并启用灯箱预览。

### 4. 友链数据拉取与本地化

* `flinks.yaml` 仅需填写 `github` 与 `blog`；构建阶段会自动调用 GitHub REST API 获取头像、昵称与简介，并将头像下载至静态目录随站点分发。
* 构建环境设置 `GITHUB_TOKEN` 可避免匿名调用 GitHub API 触发限流；在 `flinks.yaml` 中显式填写 `name`、`bio` 或 `avatar` 会优先覆盖 API 返回值，并在离线构建时作为兜底。
