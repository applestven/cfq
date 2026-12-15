# @oimgo/cfq 发布与 npx 验收规范

## 目标

发布到 npm Registry 后，任意机器（仅需 Node.js ≥ 18）可直接：

```bash
npx @oimgo/cfq init
npx @oimgo/cfq questions.json
npx @oimgo/cfq rules
```

禁止要求用户执行 `npm install`（业务项目内）、`npm link`、全局安装或克隆本仓库。

## 包结构要求

发布物必须包含：

1. `dist/cli.js` — CLI 入口，首行 `#!/usr/bin/env node`
2. `dist/**` — CLI / 原生 HTTP 运行代码
3. `web/dist/**` — 预构建确认页（Vite 产物）
4. `templates/**` — init 模板
5. `package.json` — `bin.cfq` 指向 `./dist/cli.js`

不得依赖运行时 `dependencies`（React 等仅作构建期依赖并打进 `web/dist`）。

## 数据隔离

- CLI 安装目录：`node_modules/@oimgo/cfq` 或 npx 缓存目录
- 用户数据目录：始终为 `process.cwd()/.cfq/`
- 二者不得混淆；模板从包内读取，确认结果写入用户 cwd

## 发布前检查清单

```bash
npm run build
npm run pack:check   # 或 npm pack --dry-run
npm pack             # 生成 oimgo-cfq-x.y.z.tgz
```

确认 tarball 含 `dist/`、`web/dist/`、`templates/`，且无 `src/`、无 `node_modules/`。

本地模拟：

```bash
mkdir /tmp/rr && cd /tmp/rr
npm install /path/to/oimgo-cfq-1.0.0.tgz
npx @oimgo/cfq --version
npx @oimgo/cfq init
npx @oimgo/cfq .cfq/questions.json
```

## 发布

```bash
npm login
npm publish --access public
```

发布后在干净环境验证：

```bash
npx @oimgo/@oimgo/cfq@1.0.0 --version
npx @oimgo/@oimgo/cfq@1.0.0 init
```
