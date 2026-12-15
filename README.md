# cfq

需求澄清与规则沉淀工具。发布到 npm 后，用户通过 **npx** 即可使用，无需全局安装、无需 `npm link`、无需克隆仓库。

## 快速使用（发布后）

在业务项目根目录执行：

```bash
npx @oimgo/cfq init
npx @oimgo/cfq .cfq/questions.json
npx @oimgo/cfq rules
```

可选：

```bash
npx @oimgo/cfq --help
npx @oimgo/cfq --version
npx @oimgo/cfq rules add business
npx @oimgo/cfq rules open
```

## 设计约定

| 约定 | 说明 |
|------|------|
| 运行时零依赖 | `dependencies` 为空；React 已打进 `web/dist` |
| 静态资源内置 | 确认页由 Vite 预构建，随 npm 包分发 |
| 原生 HTTP | 不使用 Express；CLI 启动即服务页面 + API |
| 数据与安装分离 | `.cfq/` 始终写在 `process.cwd()`，不写 CLI 安装目录 |
| 跨平台 | Windows / macOS / Linux（Node.js ≥ 18） |

## package.json 要点

- `name`: `@oimgo/cfq`
- `bin.cfq`: `./dist/cli.js`（含 `#!/usr/bin/env node`）
- `files`: `dist`、`web/dist`、`templates`、`README.md`、`LICENSE`
- `prepack`: 发布 / `npm pack` 前自动 `build`
- 无运行时 `dependencies`

## 本地开发与发布

```bash
cd docs/需求澄清与规则沉淀工具/app
npm install
npm run build

# 检查将打进 tarball 的文件
npm run pack:check
npm pack

# 发布（需已登录 npm）
npm publish --access public
```

### 用 tarball 模拟 npx 验收

```bash
npm pack
mkdir /tmp/rr-test && cd /tmp/rr-test
npm install /path/to/oimgo-cfq-1.0.0.tgz
npx @oimgo/cfq init
npx @oimgo/cfq .cfq/questions.json
```

## 工作流

```text
产品提供需求文档
  → Cursor 读 .cfq/rules + 生成 questions.json
  → npx @oimgo/cfq questions.json
  → 产品局域网确认 → answers.json
  → Cursor 按确认结果开发
  → 长期规则人工沉淀到 rules/*.md
```

## 目录结构（包内）

```text
dist/           CLI + 原生 HTTP（编译产物）
web/dist/       预构建确认页
templates/      init 用的规则 / Cursor / 示例 questions
```

用户项目生成：

```text
.cfq/
  rules/*.md
  questions.json
  answers.json
.cursor/rules/cfq.mdc
```
