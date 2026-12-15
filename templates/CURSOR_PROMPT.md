# Cursor 对话提示（复制即用）

把下面整段粘贴到 Cursor Chat。把 `源需求.md` 换成你的实际需求文档路径。

---

请阅读项目固定规则与需求文档，生成本次需求澄清问题。

1. 先阅读：
   - `.cfq/rules/business.md`
   - `.cfq/rules/database.md`
   - `.cfq/rules/api.md`
   - `.cfq/rules/development.md`
2. 再分析需求文档：`源需求.md`（若路径不同请改成实际文件）
3. 只提出真正影响开发的问题（业务模糊、规则缺失、异常/边界未定义、多种业务解释、与现有规则冲突）。不要为了提问而提问；纯技术实现细节不要问产品。
4. 覆盖写入 `.cfq/questions.json`，格式如下：

```json
{
  "title": "需求标题",
  "description": "一句话说明为何需要确认",
  "questions": [
    {
      "id": "Q001",
      "title": "问题标题",
      "context": "问题背景",
      "recommendation": "后端推荐方案",
      "options": ["选项A", "选项B", "选项C"],
      "allowCustom": true
    }
  ]
}
```

写完后告诉我问题数量，并提示运行：`npx @oimgo/cfq questions.json`
