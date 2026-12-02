---
name: project-init
description: 初始化全新软件项目的 Engineering Standards 接入、技术栈识别、项目规则、版本锁和基线检查；不用于已开发或已上线的存量项目，后者使用 project-onboarding。
---

# Project Init

1. 先读项目及上级 `AGENTS.md`，确认工作树和技术栈；非空或已有历史项目改用 `project-onboarding`。
2. 从用户安装清单定位标准仓库，运行 `node <repo>/scripts/es.mjs init --project . --dry-run` 审查计划，再执行不带 dry-run 的命令。
3. 生成项目 AGENTS 受管理块、project config 和精确版本锁；不得覆盖已有文件或写入密钥。
4. 读取锁定规则并列出适用能力、默认值、需人工确认的风险和基线检查结果。
5. 报告生成文件、锁定版本/提交、测试结果和未验证的云端/数据库状态。
