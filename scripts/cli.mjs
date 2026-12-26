#!/usr/bin/env node
/**
 * 博客写作脚手架 CLI
 *
 * 用法：
 *   blog article <name> [title...]  -> 新建 /articles/<name>.md 与 /images/arti-<name>/
 *   blog memo                       -> 新建 /memos/<YYYY-MM-DD-HHmm>.md 与 /images/memo-<timestamp>/
 *
 * 内容仓库路径读取优先级：
 *   1. 环境变量 BLOG_CONTENT_PATH
 *   2. blog-theme/.env 中的 BLOG_CONTENT_PATH
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const THEME_ROOT = path.resolve(__dirname, '..');

function loadEnvFallback() {
  if (process.env.BLOG_CONTENT_PATH) {
    return process.env.BLOG_CONTENT_PATH;
  }

  const envFile = path.join(THEME_ROOT, '.env');
  if (!fs.existsSync(envFile)) return '';

  const lines = fs.readFileSync(envFile, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key === 'BLOG_CONTENT_PATH' && val) {
      return val;
    }
  }
  return '';
}

function getCstParts(date = new Date()) {
  // 统一转换至东八区（UTC+8），避免机器时区差异导致时间偏移
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60_000;
  const cst = new Date(utcMs + 8 * 3_600_000);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    year: String(cst.getFullYear()),
    month: pad(cst.getMonth() + 1),
    day: pad(cst.getDate()),
    hour: pad(cst.getHours()),
    minute: pad(cst.getMinutes()),
    second: pad(cst.getSeconds()),
  };
}

function formatCstIso(date = new Date()) {
  const { year, month, day, hour, minute, second } = getCstParts(date);
  return `${year}-${month}-${day}T${hour}:${minute}:${second}+08:00`;
}

function printUsage() {
  console.log(`用法：
  blog article <name> [title]   在 articles/ 下新建文章，并创建 images/arti-<name>/
  blog memo                     在 memos/ 下新建时间戳动态，并创建 images/memo-<timestamp>/

环境变量：
  BLOG_CONTENT_PATH             blog-content 仓库路径（未设置时回退读取 blog-theme/.env）`);
}

function ensureContentPath() {
  const rawPath = loadEnvFallback();
  if (!rawPath) {
    console.error('错误：未找到环境变量 BLOG_CONTENT_PATH，且 blog-theme/.env 中未配置。');
    process.exit(1);
  }
  const resolved = path.resolve(rawPath);
  if (!fs.existsSync(resolved)) {
    console.error(`错误：BLOG_CONTENT_PATH 指向的目录不存在：${resolved}`);
    process.exit(1);
  }
  return resolved;
}

function escapeYamlString(value) {
  return JSON.stringify(value);
}

function createArticle(contentDir, rawName, titleParts) {
  if (!rawName) {
    console.error('错误：请提供文章文件名，例如：blog article docker-intro "Docker 入门"');
    process.exit(1);
  }

  const name = rawName.replace(/\.md$/i, '').trim();
  if (!name || name.includes('/') || name.includes('\\') || name === '.' || name === '..') {
    console.error(`错误：非法的文章名称 "${rawName}"，请使用不含路径分隔符的短名称（如 docker-intro）。`);
    process.exit(1);
  }

  const articlesDir = path.join(contentDir, 'articles');
  const imagesDir = path.join(contentDir, 'images', `arti-${name}`);
  const mdPath = path.join(articlesDir, `${name}.md`);

  if (fs.existsSync(mdPath)) {
    console.error(`错误：文章文件已存在：${mdPath}`);
    process.exit(1);
  }

  fs.mkdirSync(articlesDir, { recursive: true });
  fs.mkdirSync(imagesDir, { recursive: true });

  const title = titleParts.join(' ').trim();
  const isoTime = formatCstIso();
  const content = `---
title: ${escapeYamlString(title)}
time: ${isoTime}
tags: []
draft: true
# 可选: description | updated | cover | pinned
---

`;

  fs.writeFileSync(mdPath, content, 'utf8');
  console.log(`已创建文章：${mdPath}`);
  console.log(`图片目录：  ${imagesDir}`);
  console.log(`文内引用：  ![图注](../images/arti-${name}/xxx.png)`);
}

function createMemo(contentDir) {
  const memosDir = path.join(contentDir, 'memos');
  fs.mkdirSync(memosDir, { recursive: true });

  const { year, month, day, hour, minute, second } = getCstParts();
  let stamp = `${year}-${month}-${day}-${hour}${minute}`;
  let mdPath = path.join(memosDir, `${stamp}.md`);

  // 若同一分钟内已存在文件，则自动精确到秒
  if (fs.existsSync(mdPath)) {
    stamp = `${year}-${month}-${day}-${hour}${minute}${second}`;
    mdPath = path.join(memosDir, `${stamp}.md`);
  }

  if (fs.existsSync(mdPath)) {
    console.error(`错误：Memo 文件已存在：${mdPath}`);
    process.exit(1);
  }

  const imagesDir = path.join(contentDir, 'images', `memo-${stamp}`);
  fs.mkdirSync(imagesDir, { recursive: true });
  fs.writeFileSync(mdPath, '', 'utf8');

  console.log(`已创建动态：${mdPath}`);
  console.log(`图片目录：  ${imagesDir}`);
  console.log(`文内引用：  ![图注](../images/memo-${stamp}/xxx.png)`);
}

const [, , command, ...rest] = process.argv;

if (!command || command === '-h' || command === '--help') {
  printUsage();
  process.exit(0);
}

const contentDir = ensureContentPath();

if (command === 'article') {
  const [name, ...titleParts] = rest;
  createArticle(contentDir, name, titleParts);
} else if (command === 'memo') {
  createMemo(contentDir);
} else {
  console.error(`错误：未知子命令 "${command}"`);
  printUsage();
  process.exit(1);
}
