#!/usr/bin/env node
/**
 * 零依赖构建脚本：
 * 1. 利用 Node.js 24 内置 stripTypeScriptTypes，将 src/index.ts 与 src/library.ts
 *    合并构建为纯浏览器/Node 原生 ESM 单文件 dist/lura.js；
 * 2. 零依赖提取 src/index.ts 与 src/library.ts 的全部导出声明与 JSDoc，
 *    合并生成零相对导入、零 `.ts` 后缀的单一类型声明文件 dist/lura.d.ts，
 *    确保 TypeScript 消费方在默认 tsconfig 下（不开启 allowImportingTsExtensions）零 TS5097 报错。
 */
import fs from "node:fs";
import path from "node:path";
import { stripTypeScriptTypes } from "node:module";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const indexPath = path.join(root, "src", "index.ts");
const libPath = path.join(root, "src", "library.ts");
const distDir = path.join(root, "dist");
const outJsPath = path.join(distDir, "lura.js");
const outDtsPath = path.join(distDir, "lura.d.ts");

const indexTs = fs.readFileSync(indexPath, "utf8");
const libTs = fs.readFileSync(libPath, "utf8");

// ==================== 1. 构建单文件 ESM：dist/lura.js ====================

const indexStripped = stripTypeScriptTypes(indexTs, { mode: "transform" })
  .replace(/import\s+type\s*\{[\s\S]*?\}\s*from\s*["']\.\/library\.ts["'];?\s*/g, "")
  .replace(/import\s*\{[\s\S]*?\}\s*from\s*["']\.\/library\.ts["'];?\s*/g, "")
  .replace(/export\s*\{[\s\S]*?\}\s*from\s*["']\.\/library\.ts["'];?\s*/g, "")
  .replace(/export\s+type\s*\{[\s\S]*?\}\s*from\s*["']\.\/library\.ts["'];?\s*/g, "");

const libStripped = stripTypeScriptTypes(libTs, { mode: "transform" })
  .replace(/import\s*\{[\s\S]*?\}\s*from\s*["']\.\/index\.ts["'];?\s*/g, "")
  .replace(/import\s+type\s*\{[\s\S]*?\}\s*from\s*["']\.\/index\.ts["'];?\s*/g, "")
  .replace(/export\s*\{[\s\S]*?\}\s*from\s*["']\.\/index\.ts["'];?\s*/g, "")
  .replace(/export\s+type\s*\{[\s\S]*?\}\s*from\s*["']\.\/index\.ts["'];?\s*/g, "");

const jsHeader =
  "// 由 Lura.ts/src/{index.ts,library.ts} 自动构建生成（浏览器与 Node.js 原生 ESM），请勿手动修改。\n";
const jsBundle = `${jsHeader}${indexStripped.trimEnd()}\n\n// ==================== LuraLibrary & Studio 适配层 ====================\n${libStripped.trimStart()}`;

if (/(?:import|export)\s+[^;\n]*from\s+["']\.(?:\/index\.ts|\/library\.ts)["']/.test(jsBundle)) {
  throw new Error("构建校验失败：dist/lura.js 中仍残留未剥离的内部相对模块导入/导出。");
}

// ==================== 2. 零依赖生成单文件类型声明：dist/lura.d.ts ====================

const REGEX_PRECEDING_KEYWORDS = new Set([
  "return",
  "throw",
  "case",
  "in",
  "of",
  "typeof",
  "void",
  "delete",
  "new",
  "yield",
  "await",
  "else",
  "do",
]);

function isIdentStart(ch) {
  return ch !== undefined && /[A-Za-z_$]/.test(ch);
}

function isIdentPart(ch) {
  return ch !== undefined && /[A-Za-z0-9_$]/.test(ch);
}

function skipString(src, start) {
  const quote = src[start];
  let i = start + 1;
  while (i < src.length) {
    if (src[i] === "\\") {
      i += 2;
      continue;
    }
    if (src[i] === quote) return i + 1;
    i++;
  }
  return i;
}

function skipRegex(src, start) {
  let i = start + 1;
  let inClass = false;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "[") {
      inClass = true;
      i++;
      continue;
    }
    if (ch === "]") {
      inClass = false;
      i++;
      continue;
    }
    if (ch === "/" && !inClass) {
      i++;
      while (i < src.length && /[a-zA-Z]/.test(src[i])) i++;
      return i;
    }
    if (ch === "\n") return i;
    i++;
  }
  return i;
}

function skipTemplate(src, start) {
  let i = start + 1;
  while (i < src.length) {
    if (src[i] === "\\") {
      i += 2;
      continue;
    }
    if (src[i] === "`") return i + 1;
    if (src[i] === "$" && src[i + 1] === "{") {
      i = findMatching(src, i + 1, "{", "}") + 1;
      continue;
    }
    i++;
  }
  return i;
}

function skipComment(src, i) {
  if (src[i] === "/" && src[i + 1] === "/") {
    i += 2;
    while (i < src.length && src[i] !== "\n") i++;
    return i;
  }
  if (src[i] === "/" && src[i + 1] === "*") {
    i += 2;
    while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++;
    return Math.min(src.length, i + 2);
  }
  return i;
}

function skipTrivia(src, pos) {
  let i = pos;
  let lastJsdoc = "";
  while (i < src.length) {
    if (/\s/.test(src[i])) {
      i++;
      continue;
    }
    if (src[i] === "/" && src[i + 1] === "/") {
      i = skipComment(src, i);
      continue;
    }
    if (src[i] === "/" && src[i + 1] === "*") {
      const start = i;
      i = skipComment(src, i);
      const comment = src.slice(start, i);
      if (comment.startsWith("/**") && !comment.startsWith("/***")) {
        lastJsdoc = comment;
      }
      continue;
    }
    break;
  }
  return { pos: i, jsdoc: lastJsdoc };
}

function findMatching(src, openPos, openChar, closeChar) {
  if (src[openPos] !== openChar) {
    throw new Error(`内部解析错误：期望 '${openChar}'，实得 '${src[openPos] ?? "EOF"}'（偏移 ${openPos}）`);
  }
  let i = openPos + 1;
  let depth = 1;
  let canPrecedeRegex = true;

  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "/" && (src[i + 1] === "/" || src[i + 1] === "*")) {
      i = skipComment(src, i);
      continue;
    }
    if (ch === "'" || ch === '"') {
      i = skipString(src, i);
      canPrecedeRegex = false;
      continue;
    }
    if (ch === "`") {
      i = skipTemplate(src, i);
      canPrecedeRegex = false;
      continue;
    }
    if (ch === "/" && openChar !== "<" && canPrecedeRegex) {
      i = skipRegex(src, i);
      canPrecedeRegex = false;
      continue;
    }
    if (isIdentStart(ch)) {
      const s = i;
      i++;
      while (isIdentPart(src[i])) i++;
      const word = src.slice(s, i);
      canPrecedeRegex = REGEX_PRECEDING_KEYWORDS.has(word);
      continue;
    }
    if (/[0-9]/.test(ch)) {
      while (i < src.length && /[0-9a-fA-FxXoObBn._eE]/.test(src[i])) i++;
      canPrecedeRegex = false;
      continue;
    }
    if (openChar === "<" && ch === "=" && src[i + 1] === ">") {
      i += 2;
      continue;
    }
    if (ch === openChar) {
      depth++;
      canPrecedeRegex = true;
      i++;
      continue;
    }
    if (ch === closeChar) {
      depth--;
      if (depth === 0) return i;
      canPrecedeRegex = closeChar === "}";
      i++;
      continue;
    }
    if (ch === ")" || ch === "]") {
      canPrecedeRegex = false;
    } else {
      canPrecedeRegex = true;
    }
    i++;
  }
  throw new Error(`内部解析错误：未找到与 '${openChar}'（偏移 ${openPos}）匹配的 '${closeChar}'`);
}

function scanStatementEnd(src, start) {
  let i = start;
  let brace = 0;
  let paren = 0;
  let bracket = 0;
  let canPrecedeRegex = true;

  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "/" && (src[i + 1] === "/" || src[i + 1] === "*")) {
      i = skipComment(src, i);
      continue;
    }
    if (ch === "'" || ch === '"') {
      i = skipString(src, i);
      canPrecedeRegex = false;
      continue;
    }
    if (ch === "`") {
      i = skipTemplate(src, i);
      canPrecedeRegex = false;
      continue;
    }
    if (ch === "/" && canPrecedeRegex) {
      i = skipRegex(src, i);
      canPrecedeRegex = false;
      continue;
    }
    if (isIdentStart(ch)) {
      const s = i;
      i++;
      while (isIdentPart(src[i])) i++;
      canPrecedeRegex = REGEX_PRECEDING_KEYWORDS.has(src.slice(s, i));
      continue;
    }
    if (ch === "{") {
      brace++;
      canPrecedeRegex = true;
      i++;
      continue;
    }
    if (ch === "}") {
      brace--;
      canPrecedeRegex = true;
      i++;
      continue;
    }
    if (ch === "(") {
      paren++;
      canPrecedeRegex = true;
      i++;
      continue;
    }
    if (ch === ")") {
      paren--;
      canPrecedeRegex = false;
      i++;
      continue;
    }
    if (ch === "[") {
      bracket++;
      canPrecedeRegex = true;
      i++;
      continue;
    }
    if (ch === "]") {
      bracket--;
      canPrecedeRegex = false;
      i++;
      continue;
    }
    if (ch === ";" && brace === 0 && paren === 0 && bracket === 0) {
      return i;
    }
    canPrecedeRegex = true;
    i++;
  }
  return src.length;
}

/** 扫描函数/方法返回类型并定位实现体左大括号 `{`（正确区分对象字面量返回类型 `{ ... }` 与函数体）。 */
function scanReturnTypeAndBodyOpen(src, start) {
  let i = skipTrivia(src, start).pos;
  if (src[i] === "{") {
    return { returnType: "", bodyOpen: i };
  }
  if (src[i] !== ":") {
    throw new Error(`内部解析错误：期望返回类型 ':' 或函数体 '{'，实得 '${src.slice(i, i + 20)}'`);
  }
  const typeStart = i;
  i++;
  let expectTypeToken = true;
  let paren = 0;
  let bracket = 0;
  let angle = 0;

  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "/" && (src[i + 1] === "/" || src[i + 1] === "*")) {
      i = skipComment(src, i);
      continue;
    }
    if (ch === "'" || ch === '"') {
      i = skipString(src, i);
      expectTypeToken = false;
      continue;
    }
    if (ch === "`") {
      i = skipTemplate(src, i);
      expectTypeToken = false;
      continue;
    }
    if (ch === "=" && src[i + 1] === ">") {
      expectTypeToken = true;
      i += 2;
      continue;
    }
    if (ch === "(") {
      paren++;
      expectTypeToken = true;
      i++;
      continue;
    }
    if (ch === ")") {
      paren--;
      expectTypeToken = false;
      i++;
      continue;
    }
    if (ch === "[") {
      bracket++;
      expectTypeToken = true;
      i++;
      continue;
    }
    if (ch === "]") {
      bracket--;
      expectTypeToken = false;
      i++;
      continue;
    }
    if (ch === "<") {
      angle++;
      expectTypeToken = true;
      i++;
      continue;
    }
    if (ch === ">") {
      if (angle > 0) angle--;
      expectTypeToken = false;
      i++;
      continue;
    }
    if (ch === "{") {
      if (paren === 0 && bracket === 0 && angle === 0 && !expectTypeToken) {
        return { returnType: src.slice(typeStart, i).trim(), bodyOpen: i };
      }
      i = findMatching(src, i, "{", "}") + 1;
      expectTypeToken = false;
      continue;
    }
    if (isIdentStart(ch)) {
      const s = i;
      i++;
      while (isIdentPart(src[i])) i++;
      const word = src.slice(s, i);
      expectTypeToken = word === "typeof" || word === "keyof" || word === "readonly" || word === "is" || word === "asserts" || word === "infer";
      continue;
    }
    if (ch === "|" || ch === "&" || ch === "," || ch === ":" || ch === "?") {
      expectTypeToken = true;
      i++;
      continue;
    }
    i++;
  }
  throw new Error("内部解析错误：未找到函数体左大括号 '{'");
}

function splitTopLevelCommas(text) {
  const parts = [];
  let start = 0;
  let paren = 0;
  let brace = 0;
  let bracket = 0;
  let angle = 0;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    if (ch === "/" && (text[i + 1] === "/" || text[i + 1] === "*")) {
      i = skipComment(text, i);
      continue;
    }
    if (ch === "'" || ch === '"') {
      i = skipString(text, i);
      continue;
    }
    if (ch === "`") {
      i = skipTemplate(text, i);
      continue;
    }
    if (ch === "=" && text[i + 1] === ">") {
      i += 2;
      continue;
    }
    if (ch === "(") paren++;
    else if (ch === ")") paren--;
    else if (ch === "{") brace++;
    else if (ch === "}") brace--;
    else if (ch === "[") bracket++;
    else if (ch === "]") bracket--;
    else if (ch === "<") angle++;
    else if (ch === ">" && angle > 0) angle--;
    else if (ch === "," && paren === 0 && brace === 0 && bracket === 0 && angle === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
    i++;
  }
  parts.push(text.slice(start));
  return parts;
}

function findTopLevelChar(text, target) {
  let paren = 0;
  let brace = 0;
  let bracket = 0;
  let angle = 0;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    if (ch === "/" && (text[i + 1] === "/" || text[i + 1] === "*")) {
      i = skipComment(text, i);
      continue;
    }
    if (ch === "'" || ch === '"') {
      i = skipString(text, i);
      continue;
    }
    if (ch === "`") {
      i = skipTemplate(text, i);
      continue;
    }
    if (ch === "=" && text[i + 1] === ">") {
      i += 2;
      continue;
    }
    if (ch === "(") paren++;
    else if (ch === ")") paren--;
    else if (ch === "{") brace++;
    else if (ch === "}") brace--;
    else if (ch === "[") bracket++;
    else if (ch === "]") bracket--;
    else if (ch === "<") angle++;
    else if (ch === ">" && angle > 0) angle--;
    else if (ch === target && paren === 0 && brace === 0 && bracket === 0 && angle === 0) {
      if (target === "=" && (text[i + 1] === "=" || text[i - 1] === "!" || text[i - 1] === "<" || text[i - 1] === ">")) {
        i++;
        continue;
      }
      return i;
    }
    i++;
  }
  return -1;
}

function inferPrimitiveLiteralType(expr) {
  const s = expr.trim();
  if (/^(['"])(?:\\.|(?!\1)[^\\])*\1$/s.test(s)) return "string";
  if (/^[+-]?(?:\d[\d_]*(?:\.\d[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?$/.test(s)) return "number";
  if (s === "true" || s === "false") return "boolean";
  return null;
}

function normalizeParamList(rawParams) {
  const parts = splitTopLevelCommas(rawParams)
    .map((p) => p.trim())
    .filter(Boolean);
  const out = parts.map((param) => {
    const eqIdx = findTopLevelChar(param, "=");
    if (eqIdx < 0) {
      return param.replace(/\s+/g, " ");
    }
    const lhs = param.slice(0, eqIdx).trim();
    const rhs = param.slice(eqIdx + 1).trim();
    const colonIdx = findTopLevelChar(lhs, ":");
    if (colonIdx >= 0) {
      const namePart = lhs.slice(0, colonIdx).trim();
      const typePart = lhs.slice(colonIdx + 1).trim().replace(/\s+/g, " ");
      const optName = namePart.endsWith("?") ? namePart : `${namePart}?`;
      return `${optName}: ${typePart}`;
    }
    const inferred = inferPrimitiveLiteralType(rhs);
    if (!inferred) {
      throw new Error(`无法自动推导默认参数 "${lhs}" 的类型（默认值：${rhs}），请显式标注参数类型。`);
    }
    const optName = lhs.endsWith("?") ? lhs : `${lhs}?`;
    return `${optName}: ${inferred}`;
  });
  return out.join(", ");
}

function readIdent(src, pos) {
  if (!isIdentStart(src[pos])) return null;
  let i = pos + 1;
  while (isIdentPart(src[i])) i++;
  return { text: src.slice(pos, i), end: i };
}

function formatJsdoc(jsdoc, indent = "") {
  if (!jsdoc) return "";
  if (!indent) return `${jsdoc}\n`;
  const lines = jsdoc.split("\n");
  return `${lines
    .map((line, idx) => (idx === 0 ? `${indent}${line.trimStart()}` : `${indent} ${line.trimStart()}`))
    .join("\n")}\n`;
}

function emitClassDeclarations(src, headerStart, bodyOpen, bodyClose, jsdoc) {
  const header = src.slice(headerStart, bodyOpen).trim();
  const out = [];
  if (jsdoc) out.push(jsdoc);
  out.push(`export declare ${header} {`);

  let i = bodyOpen + 1;
  const MODIFIERS = new Set(["public", "private", "protected", "static", "readonly", "async", "override", "abstract", "declare", "get", "set"]);

  while (i < bodyClose) {
    const trivia = skipTrivia(src, i);
    i = trivia.pos;
    if (i >= bodyClose) break;
    if (src[i] === ";") {
      i++;
      continue;
    }

    const mods = [];
    let memberName = "";
    while (i < bodyClose) {
      const id = readIdent(src, i);
      if (!id) {
        throw new Error(`类成员解析失败，意外字符 '${src[i]}'（偏移 ${i}）`);
      }
      const nextPos = skipTrivia(src, id.end).pos;
      const nextCh = src[nextPos];
      if (MODIFIERS.has(id.text) && isIdentStart(nextCh)) {
        mods.push(id.text);
        i = nextPos;
        continue;
      }
      memberName = id.text;
      i = nextPos;
      break;
    }

    const isPrivate = mods.includes("private");
    let generics = "";
    if (src[i] === "<") {
      const gClose = findMatching(src, i, "<", ">");
      generics = src.slice(i, gClose + 1);
      i = skipTrivia(src, gClose + 1).pos;
    }

    if (src[i] === "(") {
      const pClose = findMatching(src, i, "(", ")");
      const rawParams = src.slice(i + 1, pClose);
      const { returnType, bodyOpen: mOpen } = scanReturnTypeAndBodyOpen(src, pClose + 1);
      const mClose = findMatching(src, mOpen, "{", "}");
      i = mClose + 1;

      if (isPrivate) {
        out.push(`  private ${memberName};`);
        continue;
      }
      const normParams = normalizeParamList(rawParams);
      if (memberName === "constructor") {
        if (trivia.jsdoc) out.push(formatJsdoc(trivia.jsdoc, "  ").trimEnd());
        out.push(`  constructor(${normParams});`);
      } else {
        if (!returnType) {
          throw new Error(`公开方法 "${memberName}" 缺少显式返回类型标注，无法零依赖生成精确 .d.ts。`);
        }
        const keptMods = mods.filter((m) => m === "protected" || m === "static" || m === "get" || m === "set");
        const modPrefix = keptMods.length ? `${keptMods.join(" ")} ` : "";
        if (trivia.jsdoc) out.push(formatJsdoc(trivia.jsdoc, "  ").trimEnd());
        out.push(`  ${modPrefix}${memberName}${generics}(${normParams})${returnType};`);
      }
      continue;
    }

    // 类属性声明
    const stmtEnd = scanStatementEnd(src, i);
    const propTail = src.slice(i, stmtEnd).trim();
    i = stmtEnd + 1;

    if (isPrivate) {
      const ro = mods.includes("readonly") ? "readonly " : "";
      out.push(`  private ${ro}${memberName};`);
      continue;
    }

    const eqIdx = findTopLevelChar(propTail, "=");
    const declPart = (eqIdx >= 0 ? propTail.slice(0, eqIdx) : propTail).trim();
    const initPart = eqIdx >= 0 ? propTail.slice(eqIdx + 1).trim() : "";

    let optMark = "";
    let typeText = "";
    if (declPart.startsWith("?:")) {
      optMark = "?";
      typeText = declPart.slice(2).trim();
    } else if (declPart.startsWith(":")) {
      typeText = declPart.slice(1).trim();
    } else if (initPart) {
      const inferred = inferPrimitiveLiteralType(initPart);
      if (!inferred) {
        throw new Error(`公开属性 "${memberName}" 缺少显式类型标注，无法零依赖生成精确 .d.ts。`);
      }
      typeText = inferred;
    } else {
      throw new Error(`公开属性 "${memberName}" 缺少类型标注。`);
    }

    const keptMods = mods.filter((m) => m === "protected" || m === "static" || m === "readonly");
    const modPrefix = keptMods.length ? `${keptMods.join(" ")} ` : "";
    if (trivia.jsdoc) out.push(formatJsdoc(trivia.jsdoc, "  ").trimEnd());
    out.push(`  ${modPrefix}${memberName}${optMark}: ${typeText};`);
  }

  out.push("}");
  return out.join("\n");
}

function extractDeclarations(src, label) {
  const chunks = [];
  let i = 0;

  while (i < src.length) {
    const trivia = skipTrivia(src, i);
    i = trivia.pos;
    if (i >= src.length) break;
    if (src[i] === ";") {
      i++;
      continue;
    }

    const first = readIdent(src, i);
    if (!first) {
      throw new Error(`${label} 顶层解析遇到意外字符 '${src[i]}'（偏移 ${i}）`);
    }

    // 跳过 import 语句
    if (first.text === "import") {
      i = scanStatementEnd(src, first.end) + 1;
      continue;
    }

    // 非导出语句：跳过实现代码
    if (first.text !== "export") {
      if (first.text === "function" || first.text === "async") {
        let p = skipTrivia(src, first.end).pos;
        if (first.text === "async") {
          const kw = readIdent(src, p);
          if (kw?.text === "function") p = skipTrivia(src, kw.end).pos;
        }
        const fnName = readIdent(src, p);
        p = skipTrivia(src, fnName ? fnName.end : p).pos;
        if (src[p] === "<") p = skipTrivia(src, findMatching(src, p, "<", ">") + 1).pos;
        const pClose = findMatching(src, p, "(", ")");
        const { bodyOpen } = scanReturnTypeAndBodyOpen(src, pClose + 1);
        i = findMatching(src, bodyOpen, "{", "}") + 1;
        continue;
      }
      if (first.text === "class" || first.text === "interface") {
        let p = first.end;
        while (p < src.length && src[p] !== "{") {
          if (src[p] === "/" && (src[p + 1] === "/" || src[p + 1] === "*")) p = skipComment(src, p);
          else p++;
        }
        i = findMatching(src, p, "{", "}") + 1;
        continue;
      }
      i = scanStatementEnd(src, first.end) + 1;
      continue;
    }

    // export ...
    let p = skipTrivia(src, first.end).pos;
    const kw = readIdent(src, p);

    // export { ... } from "./..." 或 export type { ... } from "./..."
    if (!kw && src[p] === "{") {
      const end = scanStatementEnd(src, p);
      const stmt = src.slice(i, end + 1);
      if (!/from\s+["']\./.test(stmt)) {
        chunks.push(stmt);
      }
      i = end + 1;
      continue;
    }

    if (!kw) {
      throw new Error(`${label} export 语句解析失败（偏移 ${p}）`);
    }

    if (kw.text === "type") {
      const afterType = skipTrivia(src, kw.end).pos;
      if (src[afterType] === "{") {
        const end = scanStatementEnd(src, afterType);
        const stmt = src.slice(i, end + 1);
        if (!/from\s+["']\./.test(stmt)) {
          chunks.push(stmt);
        }
        i = end + 1;
        continue;
      }
      const end = scanStatementEnd(src, afterType);
      const decl = src.slice(i, end + 1).trim();
      chunks.push(trivia.jsdoc ? `${trivia.jsdoc}\n${decl}` : decl);
      i = end + 1;
      continue;
    }

    if (kw.text === "interface") {
      let bracePos = kw.end;
      while (bracePos < src.length && src[bracePos] !== "{") {
        if (src[bracePos] === "/" && (src[bracePos + 1] === "/" || src[bracePos + 1] === "*")) {
          bracePos = skipComment(src, bracePos);
        } else {
          bracePos++;
        }
      }
      const closeBrace = findMatching(src, bracePos, "{", "}");
      const decl = src.slice(i, closeBrace + 1).trim();
      chunks.push(trivia.jsdoc ? `${trivia.jsdoc}\n${decl}` : decl);
      i = closeBrace + 1;
      continue;
    }

    if (kw.text === "const") {
      const end = scanStatementEnd(src, kw.end);
      const nameTok = readIdent(src, skipTrivia(src, kw.end).pos);
      if (!nameTok) throw new Error(`${label} 无法解析 export const 名称`);
      const tail = src.slice(nameTok.end, end).trim();
      let typeExpr = "";
      if (tail.startsWith(":")) {
        const eqIdx = findTopLevelChar(tail, "=");
        typeExpr = (eqIdx >= 0 ? tail.slice(1, eqIdx) : tail.slice(1)).trim();
      } else if (tail.startsWith("=")) {
        const expr = tail.slice(1).trim();
        if (/\bas\s+const$/.test(expr)) {
          const inner = expr.replace(/\s+as\s+const$/, "").trim();
          if (inferPrimitiveLiteralType(inner)) {
            typeExpr = inner;
          } else if (inner.startsWith("[") && inner.endsWith("]")) {
            typeExpr = `readonly ${inner}`;
          }
        } else {
          const inferred = inferPrimitiveLiteralType(expr);
          if (inferred) typeExpr = inferred;
        }
      }
      if (!typeExpr) {
        throw new Error(`${label} 导出常量 "${nameTok.text}" 无法自动推导声明类型，请显式标注或使用 as const。`);
      }
      const decl = `export declare const ${nameTok.text}: ${typeExpr};`;
      chunks.push(trivia.jsdoc ? `${trivia.jsdoc}\n${decl}` : decl);
      i = end + 1;
      continue;
    }

    if (kw.text === "async" || kw.text === "function") {
      let fnPos = kw.end;
      if (kw.text === "async") {
        const fnKw = readIdent(src, skipTrivia(src, fnPos).pos);
        if (!fnKw || fnKw.text !== "function") {
          throw new Error(`${label} export async 后期望 function`);
        }
        fnPos = fnKw.end;
      }
      const fnName = readIdent(src, skipTrivia(src, fnPos).pos);
      if (!fnName) throw new Error(`${label} 无法解析导出函数名`);
      let cursor = skipTrivia(src, fnName.end).pos;
      let generics = "";
      if (src[cursor] === "<") {
        const gClose = findMatching(src, cursor, "<", ">");
        generics = src.slice(cursor, gClose + 1);
        cursor = skipTrivia(src, gClose + 1).pos;
      }
      const pClose = findMatching(src, cursor, "(", ")");
      const rawParams = src.slice(cursor + 1, pClose);
      const { returnType, bodyOpen } = scanReturnTypeAndBodyOpen(src, pClose + 1);
      const bodyClose = findMatching(src, bodyOpen, "{", "}");
      if (!returnType) {
        throw new Error(`${label} 导出函数 "${fnName.text}" 缺少显式返回类型标注。`);
      }
      const decl = `export declare function ${fnName.text}${generics}(${normalizeParamList(rawParams)})${returnType};`;
      chunks.push(trivia.jsdoc ? `${trivia.jsdoc}\n${decl}` : decl);
      i = bodyClose + 1;
      continue;
    }

    if (kw.text === "class") {
      let bracePos = kw.end;
      while (bracePos < src.length && src[bracePos] !== "{") {
        if (src[bracePos] === "/" && (src[bracePos + 1] === "/" || src[bracePos + 1] === "*")) {
          bracePos = skipComment(src, bracePos);
        } else {
          bracePos++;
        }
      }
      const bodyClose = findMatching(src, bracePos, "{", "}");
      chunks.push(emitClassDeclarations(src, p, bracePos, bodyClose, trivia.jsdoc));
      i = bodyClose + 1;
      continue;
    }

    throw new Error(`${label} 暂不支持的导出语法：export ${kw.text}`);
  }

  return chunks.join("\n\n");
}

const dtsHeader = [
  "/**",
  " * @ai4energy/lura 单文件 TypeScript 类型声明（由 Lura.ts/src/{index.ts,library.ts} 自动构建生成，请勿手动修改）。",
  " *",
  " * 零相对路径导入、零 `.ts` 扩展名导入：外部消费方在默认 tsconfig.json 下无需开启 `allowImportingTsExtensions`。",
  " * 维护团队：Ai4Energy · 数智能源研究组（西安交通大学 绿色氢电全国重点实验室 / 新能源科学技术与工程学院）",
  " *",
  " * @module @ai4energy/lura",
  " */",
].join("\n");

const indexDecls = extractDeclarations(indexTs, "src/index.ts");
const libDecls = extractDeclarations(libTs, "src/library.ts");
const dtsBundle = `${dtsHeader}\n\n${indexDecls}\n\n// ==================== LuraLibrary & Studio 适配层 ====================\n\n${libDecls}\n`;

// 构建期类型声明门禁：严格禁止任何相对路径或 .ts 后缀导入/重导出
if (/(?:import|export)\s+[^;\n]*from\s+["']\./.test(dtsBundle)) {
  throw new Error("构建校验失败：dist/lura.d.ts 中仍存在相对路径 import/export。");
}
if (/from\s+["'][^"']+\.ts["']/.test(dtsBundle)) {
  throw new Error("构建校验失败：dist/lura.d.ts 中仍存在 .ts 后缀导入（会触发消费方 TS5097）。");
}

fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(outJsPath, jsBundle, "utf8");
fs.writeFileSync(outDtsPath, dtsBundle, "utf8");

// 运行时与类型声明导出一致性门禁：每个运行时导出必须在 dist/lura.d.ts 中存在对应 declare 声明
const builtMod = await import(`${pathToFileURL(outJsPath).href}?t=${Date.now()}`);
for (const sym of Object.keys(builtMod)) {
  const re = new RegExp(`export\\s+declare\\s+(?:const|function|class)\\s+${sym}\\b`);
  if (!re.test(dtsBundle)) {
    throw new Error(`构建校验失败：dist/lura.d.ts 缺少运行时导出符号 "${sym}" 的声明。`);
  }
}

console.log(`Built ${path.relative(root, outJsPath)} (${Buffer.byteLength(jsBundle)} bytes)`);
console.log(
  `Built ${path.relative(root, outDtsPath)} (${Buffer.byteLength(dtsBundle)} bytes, ${Object.keys(builtMod).length} runtime exports verified)`,
);
