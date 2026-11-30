/* cmini — 수업용 작은 C 해석기 (2~14장).
   CMini.run(source, stdin, opts) → { out, err, line, code, phase, files }
   opts.files = { "이름": "내용" } 은 실행 전에 있는 파일, 결과 files 는 실행 뒤 파일.
   변수, 배열, 구조체는 바이트 메모리(U8)에 두고 칸마다 상태(ST)를 기록한다:
   0 = 쓸 수 없는 곳(배열 밖, 사라진 변수), 1 = 초기화 안 됨, 2 = 값 있음, 3 = 문자열 상수(읽기 전용).
   의미는 Windows MSVC x64 기준: int, long 32비트, 포인터 8바이트, rand()는 MSVC LCG. */
(function (G) {
"use strict";
class CErr extends Error { constructor(msg, line) { super(msg); this.line = line; } }
const KW = new Set("auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while".split(" "));
const TYPEKW = new Set(["void", "char", "short", "int", "long", "float", "double", "signed", "unsigned", "const", "static", "register", "auto", "extern", "volatile"]);
const PUNCT = [">>=", "<<=", "...", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "->"];
const PREDEF = { NULL: "0", EOF: "(-1)", RAND_MAX: "32767", INT_MAX: "2147483647", INT_MIN: "(-2147483647-1)", UINT_MAX: "4294967295u", LONG_MAX: "2147483647L", LONG_MIN: "(-2147483647L-1)", ULONG_MAX: "4294967295UL", SHRT_MAX: "32767", SHRT_MIN: "(-32768)", USHRT_MAX: "65535", CHAR_MAX: "127", CHAR_MIN: "(-128)", SCHAR_MAX: "127", SCHAR_MIN: "(-128)", UCHAR_MAX: "255", CHAR_BIT: "8", true: "1", false: "0", EXIT_SUCCESS: "0", EXIT_FAILURE: "1", SEEK_SET: "0", SEEK_CUR: "1", SEEK_END: "2", BUFSIZ: "512", FILENAME_MAX: "260" };
const TE = new TextEncoder(), TD = new TextDecoder();

/* ---------------- lexer + tiny preprocessor ---------------- */
function lex(src) {
  src = src.replace(/\r\n?/g, "\n").replace(/\\\n/g, "");
  const toks = []; let i = 0, line = 1; const n = src.length;
  let macros = Object.assign({}, PREDEF);
  let bol = true;
  const err = m => { throw new CErr(m, line); };
  const cc = k => (k < n ? src[k] : "");
  while (i < n) {
    const c = src[i];
    if (c === "\n") { line++; i++; bol = true; continue; }
    if (c === " " || c === "\t" || c === "\f" || c === "\v") { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") { const j = src.indexOf("*/", i + 2); const end = j < 0 ? n : j + 2; for (let k = i; k < end; k++) if (src[k] === "\n") line++; i = end; continue; }
    if (c === "#" && bol) {
      let j = i; while (j < n && src[j] !== "\n") j++;
      const d = src.slice(i + 1, j).replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "").trim();
      let m;
      if ((m = /^define\s+([A-Za-z_]\w*)(\(?)\s*(.*)$/.exec(d))) {
        if (m[2] === "(") err("함수형 매크로(#define 이름(…))는 지원하지 않습니다.");
        macros = Object.assign({}, macros, { [m[1]]: m[3] });
      } else if ((m = /^undef\s+([A-Za-z_]\w*)/.exec(d))) { macros = Object.assign({}, macros); delete macros[m[1]]; }
      else if (/^(include|pragma|if|ifdef|ifndef|endif|else|elif|error|line)\b/.test(d) || d === "") { /* ignored */ }
      else err("알 수 없는 전처리 지시자: #" + d.split(/\s/)[0]);
      i = j; continue;
    }
    bol = false;
    const start = i;
    if (/[A-Za-z_]/.test(c)) {
      let j = i + 1; while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
      const w = src.slice(i, j); i = j;
      toks.push({ t: KW.has(w) ? "kw" : "id", v: w, line, mac: macros }); continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(cc(i + 1)))) {
      let j = i, isF = false, txt;
      if (c === "0" && /[xX]/.test(cc(i + 1))) { j += 2; while (/[0-9a-fA-F]/.test(cc(j))) j++; }
      else {
        while (/[0-9]/.test(cc(j))) j++;
        if (src[j] === ".") { isF = true; j++; while (/[0-9]/.test(cc(j))) j++; }
        if (/[eE]/.test(cc(j)) && /[0-9+-]/.test(cc(j + 1))) { isF = true; j++; if (/[+-]/.test(cc(j))) j++; while (/[0-9]/.test(cc(j))) j++; }
      }
      txt = src.slice(i, j);
      let suf = ""; while (/[uUlLfF]/.test(cc(j))) suf += src[j++];
      i = j;
      if (/[A-Za-z_0-9]/.test(src[i] || "")) err("잘못된 숫자 표기: " + src.slice(start, i + 1));
      suf = suf.toLowerCase();
      if (isF || (suf.includes("f") && !/^0x/i.test(txt))) { toks.push({ t: "num", v: parseFloat(txt), ty: suf.includes("f") ? "f" : "d", line }); continue; }
      let v = /^0x/i.test(txt) ? parseInt(txt, 16) : (txt.length > 1 && txt[0] === "0" ? parseInt(txt, 8) : parseInt(txt, 10));
      if (txt.length > 1 && txt[0] === "0" && !/^0x/i.test(txt) && /[89]/.test(txt)) err("8진수에는 8, 9를 쓸 수 없습니다: " + txt);
      const u = suf.includes("u"), L = (suf.match(/l/g) || []).length;
      let ty = L >= 2 ? (u ? "ull" : "ll") : L === 1 ? (u ? "ul" : "l") : (u ? "ui" : "i");
      if (ty === "i" && v > 2147483647) ty = (txt[0] === "0" && v <= 4294967295) ? "ui" : "ll";
      if ((ty === "l") && v > 2147483647) ty = "ll";
      toks.push({ t: "num", v, ty, line }); continue;
    }
    if (c === "'") {
      let j = i + 1; const r = readChar(src, j, err); j = r.j;
      if (src[j] !== "'") err("문자 상수는 작은따옴표 안에 문자 하나만 쓸 수 있습니다.");
      i = j + 1; toks.push({ t: "num", v: r.v, ty: "i", line, ch: true }); continue;
    }
    if (c === '"') {
      let j = i + 1, s = "";
      // 이스케이프로 만든 128~255 바이트는 U+F700+바이트로 표시해 두고, 나머지 글자는 UTF-8로 메모리에 넣는다
      while (j < n && src[j] !== '"') { if (src[j] === "\n") err("문자열의 닫는 큰따옴표(\")가 없습니다."); const esc = src[j] === "\\"; const r = readChar(src, j, err); const v = r.v < 0 ? r.v + 256 : r.v; s += String.fromCodePoint(esc && v >= 128 && v < 256 ? 0xF700 + v : v); j = r.j; }
      if (j >= n) err("문자열의 닫는 큰따옴표(\")가 없습니다.");
      i = j + 1;
      const last = toks[toks.length - 1];
      if (last && last.t === "str") last.v += s; else toks.push({ t: "str", v: s, line });
      continue;
    }
    let p = PUNCT.find(q => src.startsWith(q, i));
    if (!p) { if ("+-*/%=<>!&|^~?:;,.(){}[]".includes(c)) p = c; else err("알 수 없는 문자 '" + c + "'" + (/[“”‘’]/.test(c) ? " — 따옴표를 영문 따옴표로 바꾸세요." : (c.charCodeAt(0) > 127 ? " — 한글이나 특수문자는 문자열/주석 안에만 쓸 수 있습니다." : ""))); }
    toks.push({ t: "p", v: p, line }); i += p.length;
  }
  toks.push({ t: "eof", v: "<끝>", line });
  const out = [];
  const expand = (tok, depth, seen) => {
    if (tok.t === "id" && tok.mac && Object.prototype.hasOwnProperty.call(tok.mac, tok.v) && !seen.has(tok.v)) {
      if (depth > 30) throw new CErr("매크로가 너무 깊게 중첩되었습니다.", tok.line);
      const body = lex0(tok.mac[tok.v], tok.line);
      const s2 = new Set(seen); s2.add(tok.v);
      body.forEach(b => { b.mac = tok.mac; expand(b, depth + 1, s2); });
    } else out.push(tok);
  };
  toks.forEach(t => expand(t, 0, new Set()));
  return out;
}
function lex0(s, line) {
  if (!s.trim()) return [];
  const r = lex(s.replace(/\n/g, " ")); r.pop();
  r.forEach(t => { t.line = line; delete t.mac; });
  return r;
}
function readChar(src, j, err) {
  let c = src[j];
  if (c !== "\\") { const cp = src.codePointAt(j); return { v: cp, j: j + (cp > 0xffff ? 2 : 1) }; }
  j++; c = src[j];
  const map = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, "\\": 92, "'": 39, '"': 34, "?": 63, "0": 0 };
  if (c === "x") { let k = j + 1, h = ""; while (k < src.length && /[0-9a-fA-F]/.test(src[k]) && h.length < 2) h += src[k++]; return { v: sx8(parseInt(h || "0", 16)), j: k }; }
  if (/[0-7]/.test(c)) { let k = j, o = ""; while (k < src.length && /[0-7]/.test(src[k]) && o.length < 3) o += src[k++]; return { v: sx8(parseInt(o, 8)), j: k }; }
  if (c in map) return { v: map[c], j: j + 1 };
  err("알 수 없는 이스케이프 시퀀스: \\" + c);
}
const sx8 = v => (v << 24) >> 24;
function enc(s) { // 문자열 상수 → 바이트
  const a = [];
  for (const ch of s) { const c = ch.codePointAt(0); if (c >= 0xF780 && c <= 0xF7FF) a.push(c - 0xF700); else if (c < 128) a.push(c); else for (const x of TE.encode(ch)) a.push(x); }
  return a;
}
const dec = a => TD.decode(Uint8Array.from(a));

/* ---------------- types ----------------
   기본형은 글자("i", "c", "d" …), 포인터 {k:"p", to, c(가리키는 값이 const)}, 배열 {k:"a", of, n}, 구조체 {k:"st", def} */
const SIZE = { c: 1, uc: 1, s: 2, us: 2, i: 4, ui: 4, l: 4, ul: 4, ll: 8, ull: 8, f: 4, d: 8, v: 0 };
const isF = t => t === "f" || t === "d";
const isP = t => typeof t === "object" && t.k === "p";
const isA = t => typeof t === "object" && t.k === "a";
const isS = t => typeof t === "object" && t.k === "st";
const isCharT = t => t === "c" || t === "uc";
const P = (t, c) => ({ k: "p", to: t, c: !!c });
const decay = t => isA(t) ? P(t.of) : t;
const sz = t => typeof t === "string" ? SIZE[t] : t.k === "p" ? 8 : t.k === "a" ? sz(t.of) * (t.n || 0) : t.def.size;
const al = t => typeof t === "string" ? Math.max(1, SIZE[t]) : t.k === "p" ? 8 : t.k === "a" ? al(t.of) : t.def.align;
const NAME = { c: "char", uc: "unsigned char", s: "short", us: "unsigned short", i: "int", ui: "unsigned int", l: "long", ul: "unsigned long", ll: "long long", ull: "unsigned long long", f: "float", d: "double", v: "void" };
const tname = t => typeof t === "string" ? NAME[t] : t.k === "p" ? tname(t.to) + " *" : t.k === "a" ? tname(t.of) + "[" + (t.n == null ? "" : t.n) + "]" : (t.def.union ? "union " : "struct ") + t.def.tag;
const FILE_T = { k: "st", def: { tag: "FILE", union: false, fields: [], size: 8, align: 8 } };
function conv(v, t) {
  if (typeof t !== "string") return v;
  switch (t) {
    case "d": return +v;
    case "f": return Math.fround(v);
    case "v": return 0;
  }
  if (!isFinite(v)) v = 0;
  v = Math.trunc(v);
  switch (t) {
    case "i": case "l": return v | 0;
    case "ui": case "ul": return v >>> 0;
    case "s": return (v << 16) >> 16;
    case "us": return v & 0xffff;
    case "c": return (v << 24) >> 24;
    case "uc": return v & 0xff;
    case "ll": return v;
    case "ull": return v < 0 ? v + 18446744073709551616 : v;
  }
  return v;
}
function promote(t) { return (t === "c" || t === "uc" || t === "s" || t === "us") ? "i" : t; }
function arith(a, b) {
  if (a === "d" || b === "d") return "d";
  if (a === "f" || b === "f") return "f";
  a = promote(a); b = promote(b);
  if (a === "ull" || b === "ull") return "ull";
  if (a === "ll" || b === "ll") return "ll";
  if (a === "ul" || b === "ul") return "ul";
  if ((a === "l" && b === "ui") || (a === "ui" && b === "l")) return "ul";
  if (a === "ui" || b === "ui") return "ui";
  if (a === "l" || b === "l") return "l";
  return "i";
}
function layout(def, fields) {
  let off = 0, align = 1, size = 0;
  for (const f of fields) {
    const a = al(f.t); align = Math.max(align, a);
    if (def.union) { f.off = 0; size = Math.max(size, sz(f.t)); }
    else { off = Math.ceil(off / a) * a; f.off = off; off += sz(f.t); size = off; }
  }
  def.fields = fields; def.align = align; def.size = Math.max(1, Math.ceil(size / align) * align);
}

/* ---------------- parser ---------------- */
function parse(toks) {
  let p = 0;
  const typedefs = Object.create(null), tags = Object.create(null), enums = Object.create(null);
  typedefs.FILE = FILE_T; typedefs.size_t = "ui"; typedefs.BOOL = "i";
  const peek = (k = 0) => toks[p + k];
  const is = (v, k = 0) => { const t = toks[p + k]; return (t.t === "p" || t.t === "kw") && t.v === v; };
  const err = (m, t) => { t = t || peek(); throw new CErr(m, t.line); };
  const near = t => t.t === "eof" ? "코드 끝" : "'" + (t.t === "str" ? '"…"' : t.v) + "'";
  const eat = (v, what) => { if (is(v)) return toks[p++]; const t = peek(); err((what || "'" + v + "'") + "이(가) 필요합니다 (" + near(t) + " 앞)." + (v === ";" ? " 문장 끝에 세미콜론을 빠뜨리지 않았는지 확인하세요." : ""), v === ";" && p > 0 ? toks[p - 1] : t); };
  const isTypeStart = (k = 0) => { const t = peek(k); if (t.t === "kw") return TYPEKW.has(t.v) || t.v === "struct" || t.v === "union" || t.v === "enum" || t.v === "typedef"; return t.t === "id" && typedefs[t.v] !== undefined; };
  function specs() {
    const s = { static: false, const: false, typedef: false }; const ws = []; let named = null; const t0 = peek();
    for (;;) {
      const t = peek();
      if (t.t === "kw" && TYPEKW.has(t.v)) { p++; if (t.v === "static") s.static = true; else if (t.v === "const") s.const = true; else if (!["register", "auto", "extern", "volatile"].includes(t.v)) ws.push(t.v); continue; }
      if (t.t === "kw" && t.v === "typedef") { p++; s.typedef = true; continue; }
      if (t.t === "kw" && (t.v === "struct" || t.v === "union")) { p++; named = structSpec(t.v === "union"); continue; }
      if (t.t === "kw" && t.v === "enum") { p++; named = enumSpec(); continue; }
      if (t.t === "id" && typedefs[t.v] !== undefined && !named && !ws.length) { p++; named = typedefs[t.v]; continue; }
      break;
    }
    if (named) { s.t = named; return s; }
    if (!ws.length) { if (s.const || s.static) ws.push("int"); else err("자료형이 필요합니다.", t0); }
    const has = w => ws.includes(w), cnt = w => ws.filter(x => x === w).length;
    const u = has("unsigned");
    let t;
    if (has("void")) t = "v";
    else if (has("double")) t = "d";
    else if (has("float")) t = "f";
    else if (has("char")) t = u ? "uc" : "c";
    else if (has("short")) t = u ? "us" : "s";
    else if (cnt("long") >= 2) t = u ? "ull" : "ll";
    else if (has("long")) t = u ? "ul" : "l";
    else t = u ? "ui" : "i";
    s.t = t; return s;
  }
  function structSpec(union) {
    const kw = union ? "union" : "struct";
    let tag = null; if (peek().t === "id") tag = toks[p++].v;
    if (is("{")) {
      const t0 = toks[p++];
      if (tag && tags[tag] && tags[tag].fields) err(kw + " " + tag + "이(가) 두 번 정의되었습니다.", t0);
      const def = (tag && tags[tag]) || { tag: tag || "(이름 없음)", union, fields: null };
      if (tag) tags[tag] = def;
      const fields = [];
      while (!is("}")) {
        if (peek().t === "eof") err(kw + " 선언의 닫는 중괄호 '}'가 없습니다.", t0);
        if (!isTypeStart()) err("멤버의 자료형이 필요합니다 (" + near(peek()) + ").");
        const fs = specs();
        do {
          const d = declarator(fs.t, fs.const, false);
          if (isS(d.t) && !d.t.def.fields) err("멤버로 쓸 " + tname(d.t) + "가 아직 완성되지 않았습니다. 자기 자신은 포인터(struct " + d.t.def.tag + " *)로만 가질 수 있습니다.", d.tok);
          if (isA(d.t) && d.t.n == null) err("구조체 멤버 배열에는 크기가 필요합니다.", d.tok);
          if (d.t === "v") err("void 형 멤버는 만들 수 없습니다.", d.tok);
          if (fields.some(f => f.n === d.n)) err("멤버 '" + d.n + "'가 두 번 선언되었습니다.", d.tok);
          fields.push({ n: d.n, t: d.t });
        } while (is(",") && ++p);
        eat(";", "멤버 선언 뒤의 ';'");
      }
      p++;
      if (!fields.length) err(kw + "에는 멤버가 하나 이상 있어야 합니다.", t0);
      layout(def, fields);
      return { k: "st", def };
    }
    if (!tag) err(kw + " 다음에 이름이나 '{'가 필요합니다.");
    if (!tags[tag]) tags[tag] = { tag, union, fields: null };
    return { k: "st", def: tags[tag] };
  }
  function enumSpec() {
    if (peek().t === "id") p++;
    if (is("{")) {
      const t0 = toks[p++]; let v = 0;
      while (!is("}")) {
        const nt = toks[p++]; if (nt.t !== "id") err("열거형 상수 이름이 필요합니다 (" + near(nt) + ").", nt);
        if (is("=")) { p++; v = constVal(cond()); }
        enums[nt.v] = v | 0; v = (v | 0) + 1;
        if (is(",")) p++; else break;
      }
      eat("}", "열거형의 닫는 중괄호 '}'");
      void t0;
    }
    return "i";
  }
  function declarator(base, bconst, abstract) {
    let t = base, pc = bconst, oc = bconst;
    while (is("*")) { p++; let c = false; while (is("const") || is("volatile")) { if (peek().v === "const") c = true; p++; } t = P(t, pc); pc = c; oc = c; }
    let inner = 0; // (*이름)[3] 처럼 괄호로 묶은 포인터: 배열을 가리키는 포인터
    if (is("(") && is("*", 1)) { p++; while (is("*")) { p++; inner++; } }
    else if (is("(")) err("괄호가 들어간 선언(함수 포인터 등)은 지원하지 않습니다.");
    const nt = peek(); let n = null;
    if (nt.t === "id") { n = nt.v; p++; } else if (!abstract) err("변수 이름이 필요합니다 (" + near(nt) + ").", nt);
    if (inner) { eat(")", "선언의 닫는 괄호 ')'"); if (is("(")) err("함수 포인터는 지원하지 않습니다."); }
    const dims = [];
    while (is("[")) { p++; if (is("]")) dims.push(null); else dims.push(constVal(cond(), true)); eat("]", "배열 크기 뒤의 ']'"); }
    for (let i = dims.length - 1; i >= 0; i--) { if ((i > 0 || inner) && dims[i] == null) err("배열은 첫 번째 크기만 생략할 수 있습니다 (예: int a[][3])."); t = { k: "a", of: t, n: dims[i] }; }
    for (let i = 0; i < inner; i++) t = P(t);
    return { n, t, c: inner ? false : oc, tok: nt };
  }
  function constVal(e, dim) {
    const v = (function cv(e) {
      switch (e.k) {
        case "num": return e.v;
        case "un": { const a = cv(e.a); return e.op === "-" ? -a : e.op === "+" ? a : e.op === "!" ? +!a : ~a; }
        case "bin": { const a = cv(e.a), b = cv(e.b); switch (e.op) { case "+": return a + b; case "-": return a - b; case "*": return a * b; case "/": if (!b) err("상수식에서 0으로 나누었습니다.", e); return Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b; case "%": return a % b; case "<<": return a << b; case ">>": return a >> b; case "&": return a & b; case "|": return a | b; case "^": return a ^ b; case "==": return +(a === b); case "!=": return +(a !== b); case "<": return +(a < b); case ">": return +(a > b); case "<=": return +(a <= b); case ">=": return +(a >= b); } break; }
        case "log": { const a = cv(e.a); return e.op === "&&" ? +(!!a && !!cv(e.b)) : +(!!a || !!cv(e.b)); }
        case "cond": return cv(e.c) ? cv(e.a) : cv(e.b);
        case "cast": return conv(cv(e.a), e.t);
        case "id": err(dim ? "배열의 크기는 상수여야 합니다. 변수 '" + e.n + "'는 쓸 수 없습니다 (#define 기호 상수를 쓰세요)." : "상수식이 와야 할 자리에 변수 '" + e.n + "'가 왔습니다.", e);
      }
      err(dim ? "배열의 크기는 상수여야 합니다." : "상수식이 필요합니다.", e);
    })(e);
    if (dim && (!Number.isInteger(v) || v <= 0)) err("배열의 크기는 양의 정수여야 합니다 (지금 값: " + v + ").", e);
    return v;
  }
  function typeName() { const s = specs(); const d = declarator(s.t, s.const, true); if (d.n) err("형 이름 자리에 변수 이름 '" + d.n + "'가 왔습니다."); return d.t; }
  // ---- expressions
  const BIN = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
  const ASG = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="]);
  const LV = new Set(["id", "idx", "mem", "deref"]);
  function expr() { let e = assign(); while (is(",")) { const t = toks[p++]; e = { k: "comma", a: e, b: assign(), line: t.line }; } return e; }
  function assign() {
    const e = cond();
    const t = peek();
    if (t.t === "p" && ASG.has(t.v)) { p++; if (!LV.has(e.k)) err("대입 연산자의 왼쪽에는 변수가 와야 합니다.", t); return { k: "asg", op: t.v, a: e, b: assign(), line: t.line }; }
    return e;
  }
  function cond() {
    const c = bin(0);
    if (is("?")) { const t = toks[p++]; const a = expr(); eat(":", "조건 연산자의 ':'"); const b = cond(); return { k: "cond", c, a, b, line: t.line }; }
    return c;
  }
  function bin(lv) {
    if (lv >= BIN.length) return unary();
    let a = bin(lv + 1);
    for (;;) {
      const t = peek();
      if (t.t === "p" && BIN[lv].includes(t.v)) { p++; const b = bin(lv + 1); a = { k: lv < 2 ? "log" : "bin", op: t.v, a, b, line: t.line }; }
      else return a;
    }
  }
  function unary() {
    const t = peek();
    if (t.t === "p") {
      if (t.v === "++" || t.v === "--") { p++; const a = unary(); if (!LV.has(a.k)) err(t.v + " 는 변수에만 쓸 수 있습니다.", t); return { k: "pre", op: t.v, a, line: t.line }; }
      if (t.v === "+" || t.v === "-" || t.v === "!" || t.v === "~") { p++; return { k: "un", op: t.v, a: unary(), line: t.line }; }
      if (t.v === "&") { p++; const a = unary(); if (!LV.has(a.k) && a.k !== "str") err("& 뒤에는 변수(배열 원소, 구조체 멤버 포함)가 와야 합니다.", t); return { k: "addr", a, line: t.line }; }
      if (t.v === "*") { p++; return { k: "deref", a: unary(), line: t.line }; }
      if (t.v === "(" && isTypeStart(1)) { p++; const ty = typeName(); eat(")"); return { k: "cast", t: ty, a: unary(), line: t.line }; }
    }
    if (t.t === "kw" && t.v === "sizeof") {
      p++;
      if (is("(") && isTypeStart(1)) { p++; const ty = typeName(); eat(")"); if (isS(ty) && !ty.def.fields) err("완성되지 않은 " + tname(ty) + "의 크기는 알 수 없습니다.", t); return { k: "num", v: sz(ty), ty: "ui", line: t.line }; }
      return { k: "sizeof", a: unary(), line: t.line };
    }
    return postfix();
  }
  function postfix() {
    let e = primary();
    for (;;) {
      const t = peek();
      if (t.t === "p" && (t.v === "++" || t.v === "--")) { p++; if (!LV.has(e.k)) err(t.v + " 는 변수에만 쓸 수 있습니다.", t); e = { k: "post", op: t.v, a: e, line: t.line }; }
      else if (t.t === "p" && t.v === "(") {
        if (e.k !== "id") err("함수 호출 형태가 올바르지 않습니다.", t);
        p++; const args = [];
        if (!is(")")) { do { args.push(assign()); } while (is(",") && ++p); }
        eat(")", "함수 호출의 닫는 괄호 ')'");
        e = { k: "call", f: e.n, args, line: e.line };
      }
      else if (t.t === "p" && t.v === "[") { p++; const i = expr(); eat("]", "배열 인덱스 뒤의 ']'"); e = { k: "idx", a: e, i, line: t.line }; }
      else if (t.t === "p" && (t.v === "." || t.v === "->")) { p++; const nt = toks[p++]; if (nt.t !== "id") err((t.v === "." ? "'.'" : "'->'") + " 다음에는 멤버 이름이 와야 합니다.", nt); e = { k: "mem", a: e, n: nt.v, arrow: t.v === "->", line: t.line }; }
      else return e;
    }
  }
  function primary() {
    const t = toks[p++];
    if (t.t === "num") return { k: "num", v: t.v, ty: t.ty, line: t.line };
    if (t.t === "str") return { k: "str", v: t.v, line: t.line };
    if (t.t === "id") { if (enums[t.v] !== undefined) return { k: "num", v: enums[t.v], ty: "i", line: t.line }; return { k: "id", n: t.v, line: t.line }; }
    if (t.t === "p" && t.v === "(") { const e = expr(); eat(")", "닫는 괄호 ')'"); return e; }
    p--; err("수식이 와야 할 자리에 " + near(t) + "이(가) 왔습니다.", t);
  }
  // ---- declarations
  function initializer() {
    if (is("{")) {
      const t = toks[p++]; const items = [];
      while (!is("}")) { if (peek().t === "eof") err("초기값 목록의 닫는 중괄호 '}'가 없습니다.", t); items.push(initializer()); if (is(",")) p++; else break; }
      eat("}", "초기값 목록의 닫는 중괄호 '}'");
      return { k: "list", items, line: t.line };
    }
    return assign();
  }
  const scal = t => isA(t) ? t.n * scal(t.of) : isS(t) ? (t.def.union ? scal(t.def.fields[0].t) : t.def.fields.reduce((n, f) => n + scal(f.t), 0)) : 1;
  function inferLen(t, init, tok) {
    if (init.k === "str" && isCharT(t.of)) return enc(init.v).length + 1;
    if (init.k !== "list") err("크기를 생략한 배열은 { } 로 감싼 초기값이나 문자열로 초기화해야 합니다.", tok);
    if (!init.items.length) err("배열의 크기를 정할 수 없습니다 (초기값이 비어 있습니다).", tok);
    if (!isA(t.of) && !isS(t.of)) return init.items.length;
    if (init.items.every(x => x.k === "list" || (x.k === "str" && isA(t.of)))) return init.items.length;
    return Math.ceil(init.items.length / scal(t.of));
  }
  // specs 뒤에 오는 선언자들 (first: 이미 읽은 첫 선언자)
  function declRest(s, first, isGlobal) {
    const list = [];
    let d = first;
    for (;;) {
      if (!d) d = declarator(s.t, s.const, false);
      if (s.typedef) typedefs[d.n] = d.t;
      else {
        if (is("(")) err(isGlobal ? "함수 선언 형태가 올바르지 않습니다." : "함수 안에서 다른 함수를 정의하거나 선언할 수 없습니다.");
        let init = null; if (is("=")) { p++; init = initializer(); }
        if (d.t === "v") err("void 형 변수는 만들 수 없습니다.", d.tok);
        if (isS(d.t) && !d.t.def.fields) err("완성되지 않은 " + tname(d.t) + "로는 변수를 만들 수 없습니다. 구조체를 먼저 선언하세요.", d.tok);
        let t = d.t;
        if (isA(t) && t.n == null) { if (!init) err("배열 '" + d.n + "'의 크기를 지정해야 합니다.", d.tok); t = { k: "a", of: t.of, n: inferLen(t, init, d.tok) }; }
        list.push({ n: d.n, t, init, st: s.static || isGlobal, c: d.c, line: d.tok.line });
      }
      d = null;
      if (is(",")) { p++; continue; }
      break;
    }
    eat(";");
    return list.length ? { k: "decl", list, line: list[0].line } : { k: "empty" };
  }
  function declaration(isGlobal) { const s = specs(); if (is(";")) { p++; return { k: "empty" }; } return declRest(s, null, isGlobal); }
  // ---- statements
  function stmt() {
    const t = peek();
    if (t.t === "p" && t.v === "{") return block();
    if (t.t === "p" && t.v === ";") { p++; return { k: "empty" }; }
    if (isTypeStart() && !(t.t === "id" && peek(1).t === "p" && ["=", "(", "[", ".", "->", "++", "--", "+=", "-="].includes(peek(1).v))) return declaration(false);
    if (t.t === "kw") {
      switch (t.v) {
        case "if": { p++; eat("(", "if 다음의 '('"); const c = expr(); eat(")", "조건식 뒤의 ')'"); const a = stmt(); let b = null; if (is("else")) { p++; b = stmt(); } return { k: "if", c, a, b, line: t.line }; }
        case "while": { p++; eat("(", "while 다음의 '('"); const c = expr(); eat(")", "조건식 뒤의 ')'"); return { k: "while", c, b: stmt(), line: t.line }; }
        case "do": { p++; const b = stmt(); eat("while", "do 블록 뒤의 while"); eat("("); const c = expr(); eat(")"); eat(";"); return { k: "do", b, c, line: t.line }; }
        case "for": {
          p++; eat("(", "for 다음의 '('"); let init = null;
          if (isTypeStart()) init = declaration(false); else { if (!is(";")) init = { k: "expr", e: expr() }; eat(";", "for 초기식 뒤의 ';'"); }
          const c = is(";") ? null : expr(); eat(";", "for 조건식 뒤의 ';'");
          const step = is(")") ? null : expr(); eat(")", "for 증감식 뒤의 ')'");
          return { k: "for", init, c, step, b: stmt(), line: t.line };
        }
        case "switch": { p++; eat("("); const e = expr(); eat(")"); return { k: "switch", e, b: stmt(), line: t.line }; }
        case "case": { p++; const v = cond(); eat(":", "case 값 뒤의 ':'"); return { k: "case", v, s: is("}") ? { k: "empty" } : stmt(), line: t.line }; }
        case "default": { p++; eat(":", "default 뒤의 ':'"); return { k: "default", s: is("}") ? { k: "empty" } : stmt(), line: t.line }; }
        case "break": p++; eat(";"); return { k: "break", line: t.line };
        case "continue": p++; eat(";"); return { k: "continue", line: t.line };
        case "return": { p++; const e = is(";") ? null : expr(); eat(";"); return { k: "return", e, line: t.line }; }
        case "goto": err("goto는 지원하지 않습니다.", t);
        case "else": err("짝이 되는 if 없이 else가 나왔습니다. if 문의 중괄호를 확인하세요.", t);
      }
    }
    const e = expr(); eat(";"); return { k: "expr", e, line: t.line };
  }
  function block() { const t = eat("{"); const body = []; while (!is("}")) { if (peek().t === "eof") err("닫는 중괄호 '}'가 없습니다.", t); body.push(stmt()); } p++; return { k: "block", body, line: t.line }; }
  // ---- top level
  const funcs = {}, globals = [];
  while (peek().t !== "eof") {
    if (!isTypeStart()) { const t = peek(); if (t.t === "id" && is("(", 1)) err("함수 '" + t.v + "' 앞에 반환형(int, void 등)이 필요합니다.", t); err("함수나 전역 변수 선언이 와야 할 자리에 " + near(t) + "이(가) 왔습니다.", t); }
    const s = specs();
    if (is(";")) { p++; continue; }
    const d = declarator(s.t, s.const, false);
    if (!s.typedef && is("(")) {
      p++;
      const params = [];
      if (is("void") && is(")", 1)) p++;
      else if (!is(")")) {
        do {
          if (is("...")) { p++; break; }
          if (!isTypeStart()) err("매개변수의 자료형이 필요합니다 (" + near(peek()) + ").");
          const ps = specs(); const pd = declarator(ps.t, ps.const, true);
          let pt = pd.t; if (isA(pt)) pt = P(pt.of, ps.const);
          if (pt === "v") err("void 형 매개변수는 만들 수 없습니다.", pd.tok);
          params.push({ t: pt, n: pd.n, c: !isP(pt) && pd.c });
        } while (is(",") && ++p);
      }
      eat(")", "매개변수 목록의 닫는 괄호 ')'");
      if (isA(d.t)) err("함수는 배열을 돌려줄 수 없습니다.", d.tok);
      if (is(";")) { p++; if (!funcs[d.n]) funcs[d.n] = { n: d.n, ret: d.t, params, body: null, line: d.tok.line, proto: true }; continue; }
      if (!is("{")) err("함수 정의에는 '{' 가, 함수 원형 선언에는 ';' 가 필요합니다.");
      if (funcs[d.n] && funcs[d.n].body) err("함수 '" + d.n + "'가 두 번 정의되었습니다.", d.tok);
      const body = block();
      funcs[d.n] = { n: d.n, ret: d.t, params, body, line: d.tok.line, statics: new Map() };
      continue;
    }
    globals.push(declRest(s, d, true));
  }
  return { funcs, globals };
}

/* ---------------- memory ---------------- */
const MEM = 8 << 20, DATA0 = 0x1000, HEAP0 = 1 << 20, STACK0 = 3 << 20;
let DV = null, U8 = null, ST = null;
const MARK = { d: DATA0, h: HEAP0, s: STACK0 };

/* ---------------- interpreter ---------------- */
const BRK = { k: "break" }, CNT = { k: "continue" };
const CMP = new Set(["==", "!=", "<", ">", "<=", ">="]);
function run(src, stdin, opts) {
  opts = opts || {};
  const MAXSTEP = opts.maxSteps || 2e7, MAXOUT = opts.maxOut || 200000;
  let out = "", pend = [], steps = 0, depth = 0, seed = 1, line = 0;
  const fail = (m, l) => { throw new CErr(m, l != null ? l : line); };
  // ---- 출력: 바이트를 UTF-8로 풀어 out에 붙인다
  function emit(b) {
    b &= 255;
    if (pend.length) {
      if ((b & 0xC0) === 0x80) { pend.push(b); const need = pend[0] >= 0xF0 ? 4 : pend[0] >= 0xE0 ? 3 : 2; if (pend.length === need) { out += dec(pend); pend = []; } return; }
      out += "?".repeat(pend.length); pend = [];
    }
    if (b < 0x80) out += String.fromCharCode(b);
    else if (b >= 0xC2 && b <= 0xF4) pend.push(b);
    else out += "?";
  }
  function emitBytes(a) { for (let i = 0; i < a.length; i++) emit(a[i]); if (out.length > MAXOUT) fail("출력이 너무 많습니다 (무한 반복 출력?)."); }
  let prog;
  try { prog = parse(lex(src)); }
  catch (e) { if (e instanceof CErr) return { out: "", err: e.message, line: e.line, phase: "compile" }; return { out: "", err: "내부 오류: " + e.message, phase: "compile" }; }
  const { funcs } = prog;
  if (!funcs.main || !funcs.main.body) return { out: "", err: "main 함수가 없습니다. 프로그램은 int main(void) { … } 에서 시작해야 합니다.", line: 1, phase: "compile" };

  // ---- 메모리 준비 (지난 실행에서 쓴 곳만 지운다)
  if (!U8) { const buf = new ArrayBuffer(MEM); DV = new DataView(buf); U8 = new Uint8Array(buf); ST = new Uint8Array(MEM); }
  else { U8.fill(0, DATA0, MARK.d); ST.fill(0, DATA0, MARK.d); U8.fill(0, HEAP0, MARK.h); ST.fill(0, HEAP0, MARK.h); U8.fill(0, STACK0, MARK.s); ST.fill(0, STACK0, MARK.s); }
  let dp = DATA0, hp = HEAP0, sp = STACK0;
  const gobjs = [], sobjs = [], heap = new Map();
  const up = (x, a) => Math.ceil(x / a) * a;
  function allocData(size, align, n, t, stv) {
    dp = up(dp, align || 1); const a = dp; dp += Math.max(size, 1);
    if (dp + 8 > HEAP0) fail("전역 변수와 문자열이 너무 큽니다.");
    ST.fill(stv, a, a + size); dp += 8; if (dp > MARK.d) MARK.d = dp;
    gobjs.push({ a, size, n, t }); return a;
  }
  function allocStack(size, align, n, t) {
    sp = up(sp, align || 1); const a = sp; sp += Math.max(size, 1);
    if (sp + 8 > MEM) fail("스택 공간이 모자랍니다. 지역 배열이 너무 크거나 재귀가 너무 깊습니다.");
    ST.fill(1, a, a + size); sp += 8; if (sp > MARK.s) MARK.s = sp;
    sobjs.push({ a, size, n, t }); return a;
  }
  function freeTo(s0) { if (sp > s0) ST.fill(0, s0, sp); sp = s0; while (sobjs.length && sobjs[sobjs.length - 1].a >= s0) sobjs.pop(); }
  function zero(a, n) { U8.fill(0, a, a + n); ST.fill(2, a, a + n); }
  // ---- 오류 문구용: 주소가 어느 변수의 어디인지
  function objAt(a) {
    for (let i = sobjs.length - 1; i >= 0; i--) { const o = sobjs[i]; if (a >= o.a && a < o.a + o.size) return o; }
    for (let i = gobjs.length - 1; i >= 0; i--) { const o = gobjs[i]; if (a >= o.a && a < o.a + o.size) return o; }
    for (const o of heap.values()) if (a >= o.a && a < o.a + o.size) return o;
    return null;
  }
  function placeName(a) {
    const o = objAt(a); if (!o || !o.n) return null;
    let s = o.n, t = o.t, off = a - o.a;
    for (let k = 0; k < 6 && t; k++) {
      if (isA(t)) { const es = sz(t.of) || 1; const i = Math.floor(off / es); s += "[" + i + "]"; off -= i * es; t = t.of; }
      else if (isS(t)) { const f = t.def.fields.find(f => off >= f.off && off < f.off + sz(f.t)); if (!f) break; s += "." + f.n; off -= f.off; t = f.t; }
      else break;
    }
    return s;
  }
  const OOB = "배열 범위를 벗어난 곳이나 이미 사라진 변수에 접근했습니다. 인덱스가 0 ~ 크기-1 안에 있는지, 포인터가 가리키는 변수가 아직 살아 있는지 확인하세요.";
  function badAddr(a, wr) {
    if (a === 0) fail("NULL 포인터가 가리키는 곳" + (wr ? "에 값을 쓰려" : "의 값을 읽으려") + " 했습니다. 포인터가 변수의 주소를 가리키는지 확인하세요.");
    if (a < DATA0 || a >= MEM) fail("잘못된 주소" + (wr ? "에 값을 쓰려" : "를 읽으려") + " 했습니다. 포인터에 변수의 주소를 넣었는지 확인하세요.");
    fail(OOB);
  }
  function chkR(a, n, what) {
    if (a < DATA0 || a + n > MEM) badAddr(a, false);
    for (let i = 0; i < n; i++) { const s = ST[a + i]; if (s === 0) badAddr(a + i, false); if (s === 1) { const nm = what || placeName(a); fail(what ? "초기화되지 않은 변수 '" + what + "'를 사용했습니다. 값을 먼저 대입하세요." : "초기화되지 않은 값" + (nm ? "(" + nm + ")" : "") + "을 사용했습니다. 값을 먼저 대입하세요."); } }
  }
  function chkW(a, n) {
    if (a < DATA0 || a + n > MEM) badAddr(a, true);
    for (let i = 0; i < n; i++) { const s = ST[a + i]; if (s === 0) badAddr(a + i, true); if (s === 3) fail("문자열 상수(\"…\")의 내용은 바꿀 수 없습니다. 바꿀 문자열은 char 배열에 담으세요 (char s[] = \"…\";)."); }
  }
  function load(a, t, what) {
    chkR(a, sz(t), what);
    if (typeof t !== "string") return DV.getUint32(a, true);
    switch (t) {
      case "c": return DV.getInt8(a); case "uc": return U8[a];
      case "s": return DV.getInt16(a, true); case "us": return DV.getUint16(a, true);
      case "i": case "l": return DV.getInt32(a, true); case "ui": case "ul": return DV.getUint32(a, true);
      case "ll": return Number(DV.getBigInt64(a, true)); case "ull": return Number(DV.getBigUint64(a, true));
      case "f": return DV.getFloat32(a, true); case "d": return DV.getFloat64(a, true);
    }
    return 0;
  }
  function store(a, t, v) {
    const n = sz(t); chkW(a, n);
    if (typeof t !== "string") { DV.setUint32(a, v >>> 0, true); DV.setUint32(a + 4, 0, true); }
    else switch (t) {
      case "c": case "uc": U8[a] = v & 255; break;
      case "s": case "us": DV.setUint16(a, v & 0xffff, true); break;
      case "i": case "l": case "ui": case "ul": DV.setUint32(a, v >>> 0, true); break;
      case "ll": case "ull": DV.setBigInt64(a, BigInt.asIntN(64, BigInt(Math.trunc(v))), true); break;
      case "f": DV.setFloat32(a, v, true); break; case "d": DV.setFloat64(a, v, true); break;
    }
    ST.fill(2, a, a + n);
  }
  function rawR(a, n) { if (a < DATA0 || a + n > MEM) badAddr(a, false); for (let i = 0; i < n; i++) if (ST[a + i] === 0) badAddr(a + i, false); }
  const readBlob = (a, t) => { const n = sz(t); rawR(a, n); return { blob: true, t, b: U8.slice(a, a + n), s: ST.slice(a, a + n).map(x => x === 3 ? 2 : x) }; };
  const writeBlob = (a, bl) => { chkW(a, bl.b.length); U8.set(bl.b, a); ST.set(bl.s, a); };
  // ---- 문자열
  function cstr(a, fn) {
    if (a === 0) fail(fn + ": 문자열 자리에 NULL 포인터를 넘겼습니다.");
    const r = [];
    for (;;) {
      if (a < DATA0 || a >= MEM) fail(fn + ": 잘못된 주소를 문자열로 넘겼습니다.");
      const s = ST[a];
      if (s === 0) fail(fn + ": 문자열 끝을 나타내는 '\\0'을 찾기 전에 배열 범위를 벗어났습니다. 문자 배열 끝에 '\\0'이 들어 있는지 확인하세요.");
      if (s === 1) fail(fn + ": 문자열 끝을 나타내는 '\\0'이 없습니다 (값을 넣지 않은 문자 배열을 문자열로 쓰지 않았는지 확인하세요).");
      const b = U8[a++]; if (!b) return r; r.push(b);
    }
  }
  function wbytes(a, arr, fn) {
    for (let i = 0; i < arr.length; i++) {
      const x = a + i;
      if (x < DATA0 || x >= MEM) badAddr(a, true);
      const s = ST[x];
      if (s === 0) fail(fn + ": 저장할 곳이 작아서 배열 범위를 넘어 썼습니다. 배열 크기를 끝의 '\\0' 자리까지 넉넉히 잡으세요.");
      if (s === 3) chkW(x, 1);
      U8[x] = arr[i]; ST[x] = 2;
    }
  }
  const lits = new Map();
  const litBytes = e => e._b || (e._b = enc(e.v));
  function litAddr(e) {
    let a = lits.get(e); if (a != null) return a;
    const b = litBytes(e); a = allocData(b.length + 1, 1, null, null, 3);
    for (let i = 0; i < b.length; i++) U8[a + i] = b[i];
    lits.set(e, a); return a;
  }
  // ---- 변수
  const globalScope = new Map();
  let scope = null;
  function lookup(n, l) {
    for (let s = scope; s; s = s.up) { const v = s.vars.get(n); if (v) return v; }
    const g = globalScope.get(n); if (g) return g;
    fail("선언되지 않은 변수 '" + n + "'를 사용했습니다.", l);
  }
  function declare(d, target) {
    const vars = target || scope.vars;
    if (vars.has(d.n) && !target) fail("변수 '" + d.n + "'가 같은 블록에서 이미 선언되었습니다.", d.line);
    const a = target ? allocData(sz(d.t), al(d.t), d.n, d.t, 2) : allocStack(sz(d.t), al(d.t), d.n, d.t);
    if (!target && isS(d.t) && d.t.def.union) { U8.fill(0xCC, a, a + sz(d.t)); ST.fill(2, a, a + sz(d.t)); }
    if (d.init) initAt(a, d.t, d.init);
    const v = { a, t: d.t, n: d.n, c: d.c }; vars.set(d.n, v); return v;
  }
  function initAt(a, t, init) {
    if (init.k === "list") {
      zero(a, sz(t));
      if (!isA(t) && !isS(t)) { if (init.items.length > 1) fail("변수 하나에는 초기값을 하나만 줄 수 있습니다.", init.line); if (init.items.length) initAt(a, t, init.items[0]); return; }
      const k = { i: 0 }; fillAgg(a, t, init.items, k);
      if (k.i < init.items.length) fail(isA(t) ? "초기값의 개수가 배열 크기(" + t.n + ")보다 많습니다." : "초기값의 개수가 구조체 멤버 수보다 많습니다.", init.line);
      return;
    }
    if (isA(t)) {
      if (init.k === "str" && isCharT(t.of)) {
        const b = litBytes(init);
        if (b.length + 1 > t.n) fail("문자열 \"" + init.v + "\"이(가) 배열보다 깁니다. 끝의 '\\0'까지 " + (b.length + 1) + "칸이 필요한데 배열은 " + t.n + "칸입니다.", init.line);
        zero(a, sz(t)); for (let i = 0; i < b.length; i++) U8[a + i] = b[i]; return;
      }
      fail("배열은 { } 로 감싼 초기값" + (isCharT(t.of) ? "이나 문자열" : "") + "로 초기화해야 합니다.", init.line);
    }
    if (isS(t)) { const bt = ty(init); if (!isS(bt) || bt.def !== t.def) fail(tname(t) + "는 { } 로 감싼 초기값으로 초기화해야 합니다.", init.line); writeBlob(a, ev(init)); return; }
    const it = dty(init); if (isS(it)) fail("구조체로 이 변수를 초기화할 수 없습니다.", init.line);
    let v = ev(init);
    if (isP(t)) { if (!isP(it) && !(v === 0)) fail("포인터는 주소(&변수, 배열 이름)나 NULL로 초기화해야 합니다.", init.line); v = v >>> 0; }
    else if (!isP(it)) v = conv(v, t);
    store(a, t, isP(t) ? v : conv(v, t));
  }
  function fillAgg(a, t, items, k) {
    if (isA(t)) { const es = sz(t.of); for (let j = 0; j < t.n && k.i < items.length; j++) elemInit(a + j * es, t.of, items, k); }
    else { const fs = t.def.union ? t.def.fields.slice(0, 1) : t.def.fields; for (const f of fs) { if (k.i >= items.length) break; elemInit(a + f.off, f.t, items, k); } }
  }
  function elemInit(a, t, items, k) {
    const it = items[k.i];
    if (it.k === "list") {
      k.i++;
      if (isA(t) || isS(t)) { const k2 = { i: 0 }; fillAgg(a, t, it.items, k2); if (k2.i < it.items.length) fail("{ } 안의 초기값이 너무 많습니다.", it.line); }
      else if (it.items.length) initAt(a, t, it.items[0]);
      return;
    }
    if (isA(t) && !(it.k === "str" && isCharT(t.of))) return fillAgg(a, t, items, k);
    if (isS(t) && !isS(ty(it))) return fillAgg(a, t, items, k);
    k.i++; initAt(a, t, it);
  }
  // ---- 형 추론 (변수 이름이 든 식은 매번 찾는다)
  const dty = e => decay(ty(e));
  function field(def, n, l) { const f = def.fields && def.fields.find(f => f.n === n); if (!f) fail((def.union ? "union " : "struct ") + def.tag + "에는 멤버 '" + n + "'가 없습니다.", l); return f; }
  function ptrStep(t, l) { if (t.to === "v") fail("void 포인터로는 주소 계산을 할 수 없습니다. 형변환한 뒤 쓰세요.", l); if (isS(t.to) && !t.to.def.fields) fail("완성되지 않은 구조체를 가리키는 포인터입니다.", l); return sz(t.to); }
  function ty(e) {
    if (e._t) return e._t;
    let t;
    switch (e.k) {
      case "num": t = e.ty; break;
      case "str": t = { k: "a", of: "c", n: litBytes(e).length + 1 }; break;
      case "id": return lookup(e.n, e.line).t;
      case "deref": { const pt = dty(e.a); if (!isP(pt)) fail("포인터가 아닌 값에 * 를 썼습니다.", e.line); if (pt.to === "v") fail("void 포인터는 형변환한 뒤에 * 를 쓸 수 있습니다.", e.line); t = pt.to; break; }
      case "idx": {
        const bt = dty(e.a), it = dty(e.i); const pt = isP(bt) ? bt : isP(it) ? it : null;
        if (!pt) fail("배열이나 포인터가 아닌 것에 [ ] 를 썼습니다.", e.line);
        if (isF(isP(bt) ? it : bt) || isS(isP(bt) ? it : bt)) fail("배열 인덱스는 정수여야 합니다.", e.line);
        if (pt.to === "v") fail("void 포인터에는 [ ] 를 쓸 수 없습니다.", e.line);
        t = pt.to; break;
      }
      case "mem": {
        let s;
        if (e.arrow) { const pt = dty(e.a); if (!isP(pt) || !isS(pt.to)) fail(isS(ty(e.a)) ? "구조체 변수의 멤버는 -> 대신 . 으로 씁니다: ." + e.n : "-> 왼쪽에는 구조체를 가리키는 포인터가 와야 합니다.", e.line); s = pt.to; }
        else { s = ty(e.a); if (!isS(s)) fail(isP(s) && isS(s.to) ? "구조체 포인터로 멤버에 접근할 때는 . 대신 -> 를 씁니다: ->" + e.n : ". 왼쪽에는 구조체 변수가 와야 합니다.", e.line); }
        const f = field(s.def, e.n, e.line); e._off = f.off; t = f.t; break;
      }
      case "addr": t = P(ty(e.a)); break;
      case "bin": {
        const a = dty(e.a), b = dty(e.b);
        if (CMP.has(e.op)) t = "i";
        else if (isP(a) || isP(b)) t = (e.op === "-" && isP(a) && isP(b)) ? "ll" : isP(a) ? a : b;
        else if (isS(a) || isS(b)) t = "i";
        else t = (e.op === "<<" || e.op === ">>") ? promote(a) : arith(a, b);
        break;
      }
      case "log": t = "i"; break;
      case "asg": case "pre": case "post": return ty(e.a);
      case "un": { const a = dty(e.a); t = e.op === "!" ? "i" : isP(a) ? a : promote(a); break; }
      case "cond": { const a = dty(e.a), b = dty(e.b); t = isP(a) ? a : isP(b) ? b : isS(a) ? a : arith(a, b); break; }
      case "call": { const f = funcs[e.f]; t = f ? f.ret : (BUILTIN_T[e.f] || "i"); break; }
      case "cast": t = e.t; break;
      case "sizeof": t = "ui"; break;
      case "comma": return ty(e.b);
    }
    e._t = t; return t;
  }
  function tick(l) { if (++steps > MAXSTEP) fail("실행이 너무 오래 걸립니다 — 무한 루프는 아닌지 확인하세요.", l); }
  function binop(op, a, b, t, l) {
    switch (op) {
      case "+": return conv(a + b, t);
      case "-": return conv(a - b, t);
      case "*": if (t === "i" || t === "l") return Math.imul(a, b); if (t === "ui" || t === "ul") return Math.imul(a, b) >>> 0; return conv(a * b, t);
      case "/": if (isF(t)) return conv(a / b, t); if (b === 0) fail("0으로 나누었습니다 (정수 나눗셈).", l); return conv(Math.trunc(a / b), t);
      case "%": if (isF(t)) fail("% 연산자는 정수에만 쓸 수 있습니다.", l); if (b === 0) fail("0으로 나머지 연산을 했습니다.", l); return conv(a % b, t);
      case "&": return conv(a & b, t);
      case "|": return conv(a | b, t);
      case "^": return conv(a ^ b, t);
      case "<<": return conv(a * Math.pow(2, b & 63), t);
      case ">>": return conv((t === "ui" || t === "ul") ? (a >>> (b & 31)) : (t === "ll" || t === "ull") ? Math.floor(a / Math.pow(2, b)) : (a >> (b & 31)), t);
    }
  }
  const lvName = e => e.k === "id" ? e.n : e.k === "mem" ? (lvName(e.a) || "") + (e.arrow ? "->" : ".") + e.n : e.k === "idx" ? (lvName(e.a) || "") + "[…]" : e.k === "deref" ? "*" + (lvName(e.a) || "") : null;
  const isLv = e => e.k === "id" || e.k === "idx" || e.k === "deref" || e.k === "str" || (e.k === "mem" && (e.arrow || isLv(e.a)));
  // 값을 저장할 수 있는 식 → { a 주소, t 형, c const 여부, oob 범위 밖 안내 }
  function lv(e) {
    switch (e.k) {
      case "id": { const v = lookup(e.n, e.line); return { a: v.a, t: v.t, c: v.c, n: e.n }; }
      case "str": return { a: litAddr(e), t: ty(e), c: true };
      case "deref": { const t = ty(e), pt = dty(e.a); return { a: ev(e.a) >>> 0, t, c: pt.c }; }
      case "idx": {
        const t = ty(e);
        let bt = ty(e.a), be = e.a, ie = e.i;
        if (!isP(decay(bt))) { bt = ty(e.i); be = e.i; ie = e.a; }
        let base, c, oob = null;
        if (isA(bt) && isLv(be)) { const L = lv(be); base = L.a; c = L.c; oob = L.oob; }
        else { base = ev(be) >>> 0; c = decay(bt).c; }
        const i = ev(ie);
        if (!oob && isA(bt) && bt.n != null && (i < 0 || i >= bt.n)) oob = "범위를 벗어난 인덱스를 썼습니다: " + (lvName(be) || "배열") + "[" + i + "]. 크기가 " + bt.n + "인 배열의 인덱스는 0 ~ " + (bt.n - 1) + "만 쓸 수 있습니다.";
        return { a: base + i * sz(t), t, c, oob };
      }
      case "mem": {
        const t = ty(e);
        if (e.arrow) { const pt = dty(e.a); const b = ev(e.a) >>> 0; if (b === 0) fail("NULL 포인터로 멤버(->" + e.n + ")에 접근했습니다.", e.line); return { a: b + e._off, t, c: pt.c }; }
        const L = lv(e.a); return { a: L.a + e._off, t, c: L.c, oob: L.oob };
      }
    }
    fail("값을 저장할 수 있는 변수가 아닙니다.", e.line);
  }
  function lvLoad(L, what) {
    if (L.oob) fail(L.oob);
    if (isA(L.t)) return L.a;
    if (isS(L.t)) return readBlob(L.a, L.t);
    return load(L.a, L.t, what);
  }
  function ev(e) {
    tick(e.line);
    switch (e.k) {
      case "num": return e.v;
      case "str": return litAddr(e);
      case "id": { const v = lookup(e.n, e.line); if (isA(v.t)) return v.a; if (isS(v.t)) return readBlob(v.a, v.t); return load(v.a, v.t, e.n); }
      case "deref": case "idx": return lvLoad(lv(e));
      case "mem": {
        if (!e.arrow && !isLv(e.a)) { const bl = ev(e.a), t = ty(e); const off = e._off, n = sz(t); if (isA(t) || isS(t)) fail("함수가 돌려준 구조체의 배열, 구조체 멤버는 변수에 담은 뒤 쓰세요.", e.line); const tmp = allocStack(n, al(t), null, t); U8.set(bl.b.subarray(off, off + n), tmp); ST.set(bl.s.subarray(off, off + n), tmp); return load(tmp, t); }
        return lvLoad(lv(e));
      }
      case "addr": { if (e.a.k === "id" && funcs[e.a.n]) fail("함수의 주소(함수 포인터)는 지원하지 않습니다.", e.line); return lv(e.a).a; }
      case "bin": {
        const ta = dty(e.a), tb = dty(e.b), op = e.op;
        if (isS(ta) || isS(tb)) fail(op === "==" || op === "!=" ? "구조체는 == 나 != 로 비교할 수 없습니다. 멤버를 하나씩 비교하세요." : "구조체로는 '" + op + "' 연산을 할 수 없습니다.", e.line);
        if (isP(ta) || isP(tb)) {
          const a = ev(e.a), b = ev(e.b);
          if (CMP.has(op)) { if (isF(ta) || isF(tb)) fail("포인터와 실수는 비교할 수 없습니다.", e.line); switch (op) { case "==": return +(a === b); case "!=": return +(a !== b); case "<": return +(a < b); case ">": return +(a > b); case "<=": return +(a <= b); default: return +(a >= b); } }
          if (op === "+" && isP(ta) && !isP(tb)) { if (isF(tb)) fail("포인터에는 정수만 더할 수 있습니다.", e.line); return (a + b * ptrStep(ta, e.line)) >>> 0; }
          if (op === "+" && isP(tb) && !isP(ta)) { if (isF(ta)) fail("포인터에는 정수만 더할 수 있습니다.", e.line); return (b + a * ptrStep(tb, e.line)) >>> 0; }
          if (op === "-" && isP(ta) && !isP(tb)) { if (isF(tb)) fail("포인터에서는 정수만 뺄 수 있습니다.", e.line); return (a - b * ptrStep(ta, e.line)) >>> 0; }
          if (op === "-" && isP(ta) && isP(tb)) return Math.trunc((a - b) / ptrStep(ta, e.line));
          fail(op === "+" ? "포인터끼리는 더할 수 없습니다." : "포인터(주소)로는 '" + op + "' 연산을 할 수 없습니다.", e.line);
        }
        let a = ev(e.a), b = ev(e.b);
        if (CMP.has(op)) {
          const ct = arith(ta, tb); a = conv(a, ct); b = conv(b, ct);
          switch (op) { case "==": return +(a === b); case "!=": return +(a !== b); case "<": return +(a < b); case ">": return +(a > b); case "<=": return +(a <= b); default: return +(a >= b); }
        }
        const t = ty(e);
        if (op === "<<" || op === ">>") { if (isF(ta) || isF(tb)) fail("시프트 연산은 정수에만 쓸 수 있습니다.", e.line); return binop(op, conv(a, t), conv(b, promote(tb)), t, e.line); }
        if ((op === "&" || op === "|" || op === "^") && (isF(ta) || isF(tb))) fail("비트 연산(" + op + ")은 정수에만 쓸 수 있습니다.", e.line);
        return binop(op, conv(a, t), conv(b, t), t, e.line);
      }
      case "log": if (e.op === "&&") return ev(e.a) ? +!!ev(e.b) : 0; return ev(e.a) ? 1 : +!!ev(e.b);
      case "asg": {
        const L = lv(e.a), t = L.t;
        if (L.c) fail(e.a.k === "id" ? "const 변수 '" + e.a.n + "'의 값은 바꿀 수 없습니다." : "const로 선언된 곳의 값은 바꿀 수 없습니다.", e.line);
        if (isA(t)) fail(isCharT(t.of) ? "문자 배열에는 = 로 문자열을 대입할 수 없습니다. strcpy(배열, \"문자열\")로 복사하세요." : "배열에는 = 로 대입할 수 없습니다 (배열 이름은 상수입니다). 원소를 하나씩 대입하세요.", e.line);
        if (isS(t)) {
          if (e.op !== "=") fail("구조체에는 '" + e.op + "' 를 쓸 수 없습니다.", e.line);
          const bt = ty(e.b); if (!isS(bt) || bt.def !== t.def) fail(tname(t) + "에는 같은 형의 구조체만 대입할 수 있습니다.", e.line);
          const bl = ev(e.b); if (L.oob) fail(L.oob); writeBlob(L.a, bl); return bl;
        }
        const tb = dty(e.b); if (isS(tb)) fail("구조체를 " + tname(t) + " 변수에 대입할 수 없습니다.", e.line);
        let r = ev(e.b);
        if (e.op !== "=") {
          if (L.oob) fail(L.oob);
          const cur = load(L.a, t, e.a.k === "id" ? e.a.n : null), op = e.op.slice(0, -1);
          if (isP(t)) { if (op !== "+" && op !== "-") fail("포인터에는 += 와 -= 만 쓸 수 있습니다.", e.line); if (isP(tb) || isF(tb)) fail("포인터에는 정수만 더하거나 뺄 수 있습니다.", e.line); r = cur + (op === "+" ? 1 : -1) * r * ptrStep(t, e.line); }
          else { if (isP(tb)) fail("주소(포인터)로는 '" + e.op + "' 연산을 할 수 없습니다.", e.line); const ct = (op === "<<" || op === ">>") ? promote(t) : arith(t, tb); r = binop(op, conv(cur, ct), conv(r, (op === "<<" || op === ">>") ? promote(tb) : ct), ct, e.line); }
        } else if (isP(t) && !isP(tb) && r !== 0 && e.b.k !== "cast") fail("포인터에는 주소(&변수, 배열 이름)나 NULL을 대입해야 합니다.", e.line);
        if (L.oob) fail(L.oob);
        const v = isP(t) ? r >>> 0 : conv(r, t); store(L.a, t, v); return v;
      }
      case "pre": case "post": {
        const L = lv(e.a), t = L.t;
        if (L.c) fail(e.a.k === "id" ? "const 변수 '" + e.a.n + "'의 값은 바꿀 수 없습니다." : "const로 선언된 곳의 값은 바꿀 수 없습니다.", e.line);
        if (isA(t)) fail("배열 이름에는 " + e.op + " 를 쓸 수 없습니다 (배열 이름은 상수입니다). 포인터 변수를 따로 만들어 쓰세요.", e.line);
        if (isS(t)) fail("구조체에는 " + e.op + " 를 쓸 수 없습니다.", e.line);
        if (L.oob) fail(L.oob);
        const old = load(L.a, t, e.a.k === "id" ? e.a.n : null);
        const nv = isP(t) ? (old + (e.op === "++" ? 1 : -1) * ptrStep(t, e.line)) >>> 0 : conv(old + (e.op === "++" ? 1 : -1), t);
        store(L.a, t, nv);
        return e.k === "pre" ? nv : old;
      }
      case "un": {
        const ta = dty(e.a); if (isS(ta)) fail("구조체에는 '" + e.op + "' 를 쓸 수 없습니다.", e.line);
        const a = ev(e.a);
        if (e.op === "!") return +!a;
        if (isP(ta)) fail("포인터에는 '" + e.op + "' 를 쓸 수 없습니다.", e.line);
        const t = ty(e);
        switch (e.op) { case "+": return conv(a, t); case "-": return conv(-a, t); case "~": if (isF(t)) fail("~ 연산은 정수에만 쓸 수 있습니다.", e.line); return conv(~a, t); }
        return a;
      }
      case "cond": { const t = ty(e); const r = ev(e.c) ? ev(e.a) : ev(e.b); return isS(t) ? r : isP(t) ? r >>> 0 : conv(r, t); }
      case "cast": {
        const st = dty(e.a);
        if (isS(e.t) || isA(e.t)) fail(tname(e.t) + "(으)로는 형변환할 수 없습니다.", e.line);
        if (isS(st)) fail("구조체는 형변환할 수 없습니다.", e.line);
        const v = ev(e.a);
        if (isP(e.t)) { if (isF(st)) fail("실수를 포인터로 형변환할 수 없습니다.", e.line); return v >>> 0; }
        return conv(v, e.t);
      }
      case "sizeof": { const t = ty(e.a); return sz(t); }
      case "comma": ev(e.a); return ev(e.b);
      case "call": return call(e);
    }
  }
  function argVal(a, pt, fname, i) {
    const at = dty(a), nth = (i + 1) + "번째";
    if (isS(pt)) { if (!isS(at) || at.def !== pt.def) fail("함수 '" + fname + "'의 " + nth + " 인수는 " + tname(pt) + "여야 합니다.", a.line); return ev(a); }
    if (isS(at)) fail("함수 '" + fname + "'의 " + nth + " 매개변수는 " + tname(pt) + "인데 구조체를 넘겼습니다.", a.line);
    const v = ev(a);
    if (isP(pt)) { if (!isP(at)) { if (v === 0) return 0; fail("함수 '" + fname + "'의 " + nth + " 매개변수는 포인터인데 주소가 아닌 값을 넘겼습니다." + (a.k === "id" ? " &" + a.n + " 처럼 주소를 넘기세요." : ""), a.line); } return v >>> 0; }
    if (isP(at)) fail("함수 '" + fname + "'의 " + nth + " 매개변수는 " + tname(pt) + "인데 주소(배열 이름이나 포인터)를 넘겼습니다.", a.line);
    return conv(v, pt);
  }
  function call(e) {
    const f = funcs[e.f];
    if (f) {
      if (!f.body) fail("함수 '" + e.f + "'는 원형만 있고 정의가 없습니다.", e.line);
      if (e.args.length !== f.params.length) fail("함수 '" + e.f + "'는 인수 " + f.params.length + "개가 필요한데 " + e.args.length + "개를 넘겼습니다.", e.line);
      const vals = e.args.map((a, i) => argVal(a, f.params[i].t, e.f, i));
      if (++depth > 3000) fail("재귀 호출이 너무 깊습니다 — 종료 조건을 확인하세요.", e.line);
      const saved = scope, savedLine = line, s0 = sp;
      scope = { vars: new Map(), up: null, fn: f };
      f.params.forEach((pp, i) => {
        if (!pp.n) return;
        const a = allocStack(sz(pp.t), al(pp.t), pp.n, pp.t);
        if (isS(pp.t)) writeBlob(a, vals[i]); else store(a, pp.t, vals[i]);
        scope.vars.set(pp.n, { a, t: pp.t, n: pp.n, c: pp.c });
      });
      const r = exec(f.body, true);
      scope = saved; depth--; line = savedLine; freeTo(s0);
      if (r && r.k === "return") { if (f.ret === "v") return 0; if (isS(f.ret)) { if (!r.v || !r.v.blob || r.v.t.def !== f.ret.def) fail("함수 '" + e.f + "'는 " + tname(f.ret) + "를 돌려줘야 합니다.", e.line); return r.v; } if (r.v && r.v.blob) fail("함수 '" + e.f + "'의 반환형은 구조체가 아닙니다.", e.line); return isP(f.ret) ? r.v >>> 0 : conv(r.v, f.ret); }
      if (isS(f.ret)) fail("함수 '" + e.f + "'가 return 없이 끝났습니다.", e.line);
      return 0;
    }
    const b = BUILTIN[e.f];
    if (!b) fail(e.f === "gets" ? "gets는 Visual Studio에서 쓸 수 없습니다. gets_s(배열, 크기)나 fgets(배열, 크기, stdin)을 쓰세요." : "함수 '" + e.f + "'가 정의되지 않았습니다." + (e.f === "scanf_s" ? " (이 사이트에서는 scanf를 쓰세요)" : e.f === "Printf" || e.f === "print" ? " printf의 철자를 확인하세요." : ""), e.line);
    return b(e);
  }
  // ---- 파일과 표준 입출력 (스트림 = { d 바이트 배열, p 위치 })
  const FS = new Map(Object.entries(opts.files || {}).map(([k, v]) => [k, Array.from(TE.encode(String(v)))]));
  const H = new Map();
  const newH = o => { const a = allocData(8, 8, null, null, 2); H.set(a, o); return a; };
  const STDIN = newH({ d: Array.from(TE.encode(String(stdin == null ? "" : stdin))), p: 0, r: true, eof: false, std: true });
  const STDOUT = newH({ out: true, w: true, std: true }), STDERR = newH({ out: true, w: true, std: true });
  for (const [n, h] of [["stdin", STDIN], ["stdout", STDOUT], ["stderr", STDERR]]) { const a = allocData(8, 8, n, P(FILE_T), 2); DV.setUint32(a, h, true); globalScope.set(n, { a, t: P(FILE_T), n, c: true }); }
  const getB = h => { if (h.p < h.d.length) return h.d[h.p++]; h.eof = true; return -1; };
  function putB(h, arr) {
    if (h.out) return emitBytes(arr);
    if (h.app) h.p = h.d.length;
    for (const b of arr) { while (h.d.length < h.p) h.d.push(0); h.d[h.p++] = b & 255; }
    if (h.d.length > 2000000) fail("파일에 너무 많이 썼습니다 (무한 반복?).");
  }
  // ---- 내장 함수 인수
  const argN = (e, i) => { if (!e.args[i]) fail("함수 " + e.f + "의 인수가 부족합니다.", e.line); return e.args[i]; };
  const num = (e, i) => { const a = argN(e, i); if (isS(dty(a))) fail("함수 " + e.f + "에 구조체를 넘겼습니다.", e.line); return ev(a); };
  const ptr = (e, i) => { const a = argN(e, i), t = dty(a); if (!isP(t)) { const v = ev(a); if (v === 0) return 0; fail(e.f + "의 " + (i + 1) + "번째 인수는 주소(배열 이름이나 포인터)여야 합니다." + (a.k === "id" ? " (&" + a.n + "?)" : ""), e.line); } return ev(a) >>> 0; };
  const str = (e, i) => cstr(ptr(e, i), e.f);
  function hnd(e, i, mode) {
    const a = ptr(e, i);
    if (a === 0) fail(e.f + ": 파일 포인터가 NULL입니다. fopen이 실패하지 않았는지(fp == NULL) 먼저 확인하세요.", e.line);
    const h = H.get(a); if (!h) fail(e.f + ": 열린 파일을 가리키는 FILE 포인터가 아닙니다.", e.line);
    if (h.closed) fail(e.f + ": 이미 fclose로 닫은 파일입니다.", e.line);
    if (mode === "r" && !h.r) fail(e.f + ": 쓰기 모드로 연 파일에서는 읽을 수 없습니다. 읽으려면 \"r\" 모드로 다시 여세요.", e.line);
    if (mode === "w" && !h.w) fail(e.f + ": 읽기 모드(\"r\")로 연 파일에는 쓸 수 없습니다.", e.line);
    return h;
  }
  const memBytes = (a, n) => { rawR(a, n); return Array.from(U8.subarray(a, a + n)); };
  const toPtr = (a, i) => a + i;
  let tok = 0;
  const isSpace = c => c === 32 || (c >= 9 && c <= 13);
  const BUILTIN = {
    printf(e) { const f = ptr(e, 0); const s = fmt(cstr(f, "printf"), e.args.slice(1), e.line); emitBytes(s); return s.length; },
    puts(e) { emitBytes(str(e, 0).concat([10])); return 0; },
    putchar(e) { const c = num(e, 0); emitBytes([c]); return c & 255; },
    _putch(e) { return BUILTIN.putchar(e); }, putch(e) { return BUILTIN.putchar(e); },
    getchar() { return getB(H.get(STDIN)); },
    _getch() { const h = H.get(STDIN); const c = getB(h); return c < 0 ? 0 : c; },
    getch(e) { return BUILTIN._getch(e); },
    scanf(e) { const f = ptr(e, 0); return scan(H.get(STDIN), cstr(f, "scanf"), e.args.slice(1), e.line, "scanf"); },
    sscanf(e) { const s = str(e, 0); return scan({ d: s, p: 0 }, str(e, 1), e.args.slice(2), e.line, "sscanf"); },
    sprintf(e) { const a = ptr(e, 0); const s = fmt(str(e, 1), e.args.slice(2), e.line); wbytes(a, s.concat([0]), "sprintf"); return s.length; },
    sprintf_s(e) { const a = ptr(e, 0), n = num(e, 1); const s = fmt(str(e, 2), e.args.slice(3), e.line); if (s.length + 1 > n) fail("sprintf_s: 만든 문자열이 배열 크기보다 깁니다.", e.line); wbytes(a, s.concat([0]), "sprintf_s"); return s.length; },
    gets_s(e) {
      const a = ptr(e, 0), n = num(e, 1), h = H.get(STDIN);
      if (h.p >= h.d.length) { h.eof = true; return 0; }
      const r = []; for (;;) { const c = getB(h); if (c < 0 || c === 10) break; if (c !== 13) r.push(c); }
      if (r.length + 1 > n) fail("gets_s: 입력한 줄(" + r.length + "글자)이 배열 크기(" + n + ")보다 깁니다.", e.line);
      wbytes(a, r.concat([0]), "gets_s"); return a;
    },
    fgets(e) {
      const a = ptr(e, 0), n = num(e, 1), h = hnd(e, 2, "r");
      if (n <= 1) return 0;
      if (h.p >= h.d.length) { h.eof = true; return 0; }
      const r = []; while (r.length < n - 1) { const c = getB(h); if (c < 0) break; if (c === 13 && h.d[h.p] === 10 && !h.bin) continue; r.push(c); if (c === 10) break; }
      wbytes(a, r.concat([0]), "fgets"); return a;
    },
    fputs(e) { const s = str(e, 0); putB(hnd(e, 1, "w"), s); return 0; },
    fputc(e) { const c = num(e, 0); putB(hnd(e, 1, "w"), [c]); return c & 255; },
    putc(e) { return BUILTIN.fputc(e); },
    fgetc(e) { return getB(hnd(e, 0, "r")); },
    getc(e) { return BUILTIN.fgetc(e); },
    ungetc(e) { const c = num(e, 0), h = hnd(e, 1, "r"); if (c < 0 || h.p === 0) return -1; h.p--; h.eof = false; return c; },
    fprintf(e) { const h = hnd(e, 0, "w"); const s = fmt(str(e, 1), e.args.slice(2), e.line); putB(h, s); return s.length; },
    fscanf(e) { const h = hnd(e, 0, "r"); return scan(h, str(e, 1), e.args.slice(2), e.line, "fscanf"); },
    fopen(e) {
      const name = dec(str(e, 0)), mode = dec(str(e, 1));
      const m = /^([rwa])(\+?)([bt]?)(\+?)$/.exec(mode);
      if (!m) fail("fopen의 모드는 \"r\", \"w\", \"a\"이고 뒤에 + 나 b를 붙일 수 있습니다 (지금: \"" + mode + "\").", e.line);
      const plus = !!(m[2] || m[4]), k = m[1];
      if (k === "r" && !FS.has(name)) return 0;
      if (k === "w") FS.set(name, []);
      if (k === "a" && !FS.has(name)) FS.set(name, []);
      const d = FS.get(name);
      return newH({ d, p: k === "a" ? d.length : 0, r: k === "r" || plus, w: k !== "r" || plus, app: k === "a", eof: false, bin: m[3] === "b", name });
    },
    fopen_s(e) { fail("이 사이트에서는 fopen_s 대신 fp = fopen(이름, 모드); 를 쓰세요.", e.line); },
    fclose(e) { const h = hnd(e, 0); if (h.std) return 0; h.closed = true; return 0; },
    feof(e) { return +!!hnd(e, 0).eof; },
    ferror(e) { hnd(e, 0); return 0; },
    fflush(e) { return 0; },
    fread(e) {
      const a = ptr(e, 0), size = num(e, 1), cnt = num(e, 2), h = hnd(e, 3, "r");
      const want = size * cnt, r = [];
      while (r.length < want) { const c = getB(h); if (c < 0) break; r.push(c); }
      const full = size ? Math.floor(r.length / size) : 0;
      wbytes(a, r.slice(0, full * size), "fread"); return full;
    },
    fwrite(e) { const a = ptr(e, 0), size = num(e, 1), cnt = num(e, 2), h = hnd(e, 3, "w"); putB(h, memBytes(a, size * cnt)); return cnt; },
    fseek(e) { const h = hnd(e, 0), off = num(e, 1), wh = num(e, 2); const base = wh === 0 ? 0 : wh === 1 ? h.p : wh === 2 ? h.d.length : NaN; if (isNaN(base)) fail("fseek의 세 번째 인수는 SEEK_SET, SEEK_CUR, SEEK_END 중 하나여야 합니다.", e.line); const np = base + off; if (np < 0) return -1; h.p = np; h.eof = false; return 0; },
    ftell(e) { const h = hnd(e, 0); return h.out ? 0 : h.p; },
    rewind(e) { const h = hnd(e, 0); h.p = 0; h.eof = false; return 0; },
    remove(e) { return FS.delete(dec(str(e, 0))) ? 0 : -1; },
    rename(e) { const a = dec(str(e, 0)), b = dec(str(e, 1)); if (!FS.has(a)) return -1; FS.set(b, FS.get(a)); FS.delete(a); return 0; },
    // string.h
    strlen(e) { return str(e, 0).length; },
    strcpy(e) { const d = ptr(e, 0); wbytes(d, str(e, 1).concat([0]), "strcpy"); return d; },
    strcpy_s(e) { const d = ptr(e, 0), n = num(e, 1), s = str(e, 2); if (s.length + 1 > n) fail("strcpy_s: 복사할 문자열이 배열 크기보다 깁니다.", e.line); wbytes(d, s.concat([0]), "strcpy_s"); return 0; },
    strncpy(e) { const d = ptr(e, 0), s = str(e, 1), n = num(e, 2); const r = s.slice(0, n); while (r.length < n) r.push(0); wbytes(d, r, "strncpy"); return d; },
    strcat(e) { const d = ptr(e, 0); const cur = cstr(d, "strcat"); wbytes(d + cur.length, str(e, 1).concat([0]), "strcat"); return d; },
    strcat_s(e) { const d = ptr(e, 0), n = num(e, 1); const cur = cstr(d, "strcat_s"), s = str(e, 2); if (cur.length + s.length + 1 > n) fail("strcat_s: 붙인 결과가 배열 크기보다 깁니다.", e.line); wbytes(d + cur.length, s.concat([0]), "strcat_s"); return 0; },
    strncat(e) { const d = ptr(e, 0); const cur = cstr(d, "strncat"); wbytes(d + cur.length, str(e, 1).slice(0, num(e, 2)).concat([0]), "strncat"); return d; },
    strcmp(e) { return cmpB(str(e, 0), str(e, 1), Infinity); },
    strncmp(e) { return cmpB(str(e, 0), str(e, 1), num(e, 2)); },
    _stricmp(e) { const lo = a => a.map(c => c >= 65 && c <= 90 ? c + 32 : c); return cmpB(lo(str(e, 0)), lo(str(e, 1)), Infinity); },
    strchr(e) { const a = ptr(e, 0), s = cstr(a, "strchr"), c = num(e, 1) & 255; if (c === 0) return a + s.length; const i = s.indexOf(c); return i < 0 ? 0 : toPtr(a, i); },
    strrchr(e) { const a = ptr(e, 0), s = cstr(a, "strrchr"), c = num(e, 1) & 255; if (c === 0) return a + s.length; const i = s.lastIndexOf(c); return i < 0 ? 0 : toPtr(a, i); },
    strstr(e) { const a = ptr(e, 0), h = cstr(a, "strstr"), n = str(e, 1); outer: for (let i = 0; i + n.length <= h.length; i++) { for (let j = 0; j < n.length; j++) if (h[i + j] !== n[j]) continue outer; return a + i; } return 0; },
    strtok(e) {
      const a = ptr(e, 0), del = str(e, 1); if (a) tok = a; if (!tok) return 0;
      let q = tok; const at = x => { const s = ST[x]; if (s === 0 || s === 1) fail("strtok: 문자열 끝의 '\\0'을 찾지 못했습니다.", e.line); return U8[x]; };
      while (at(q) && del.includes(U8[q])) q++;
      if (!U8[q]) { tok = 0; return 0; }
      const start = q; while (at(q) && !del.includes(U8[q])) q++;
      if (U8[q]) { wbytes(q, [0], "strtok"); tok = q + 1; } else tok = 0;
      return start;
    },
    strcspn(e) { const s = str(e, 0), r = str(e, 1); let i = 0; while (i < s.length && !r.includes(s[i])) i++; return i; },
    strspn(e) { const s = str(e, 0), r = str(e, 1); let i = 0; while (i < s.length && r.includes(s[i])) i++; return i; },
    memset(e) { const a = ptr(e, 0), v = num(e, 1), n = num(e, 2); wbytes(a, new Array(n).fill(v & 255), "memset"); return a; },
    memcpy(e) { const d = ptr(e, 0), s = ptr(e, 1), n = num(e, 2); rawR(s, n); chkW(d, n); const b = U8.slice(s, s + n), st = ST.slice(s, s + n).map(x => x === 3 ? 2 : x); U8.set(b, d); ST.set(st, d); return d; },
    memcmp(e) { const a = ptr(e, 0), b = ptr(e, 1), n = num(e, 2); return cmpB(memBytes(a, n), memBytes(b, n), n); },
    // stdlib.h
    atoi(e) { const m = /^\s*([+-]?\d+)/.exec(String.fromCharCode(...str(e, 0))); return m ? conv(parseInt(m[1], 10), "i") : 0; },
    atol(e) { return BUILTIN.atoi(e); },
    atof(e) { const m = /^\s*([+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)/.exec(String.fromCharCode(...str(e, 0))); return m ? parseFloat(m[1]) : 0; },
    strtol(e) { const base = e.args[2] ? num(e, 2) : 10; const s = String.fromCharCode(...str(e, 0)); const m = /^\s*([+-]?[0-9a-zA-Z]+)/.exec(s); return m ? (parseInt(m[1], base || 10) | 0) : 0; },
    malloc(e) { return halloc(num(e, 0), false); },
    calloc(e) { return halloc(num(e, 0) * num(e, 1), true); },
    realloc(e) { const old = ptr(e, 0), n = num(e, 1); const a = halloc(n, false); if (old) { const o = heap.get(old); if (!o) fail("realloc에는 malloc으로 받은 주소만 넘길 수 있습니다.", e.line); const k = Math.min(o.size, n); U8.copyWithin(a, old, old + k); ST.copyWithin(a, old, old + k); hfree(old, e.line); } return a; },
    free(e) { const a = ptr(e, 0); if (a) hfree(a, e.line); return 0; },
    rand() { seed = (Math.imul(seed, 214013) + 2531011) >>> 0; return (seed >>> 16) & 0x7fff; },
    srand(e) { seed = num(e, 0) >>> 0; return 0; },
    time(e) { if (e.args[0] && !(e.args[0].k === "num" && e.args[0].v === 0)) fail("time에는 NULL을 넘기세요: time(NULL)", e.line); return Math.floor(Date.now() / 1000); },
    sqrt: e => Math.sqrt(num(e, 0)), pow: e => Math.pow(num(e, 0), num(e, 1)), fabs: e => Math.abs(num(e, 0)), abs: e => Math.abs(num(e, 0)) | 0, labs: e => Math.abs(num(e, 0)) | 0,
    sin: e => Math.sin(num(e, 0)), cos: e => Math.cos(num(e, 0)), tan: e => Math.tan(num(e, 0)), asin: e => Math.asin(num(e, 0)), acos: e => Math.acos(num(e, 0)), atan: e => Math.atan(num(e, 0)), atan2: e => Math.atan2(num(e, 0), num(e, 1)),
    floor: e => Math.floor(num(e, 0)), ceil: e => Math.ceil(num(e, 0)), log: e => Math.log(num(e, 0)), log10: e => Math.log10(num(e, 0)), exp: e => Math.exp(num(e, 0)), fmod: e => { const a = num(e, 0), b = num(e, 1); return a % b; }, round: e => { const v = num(e, 0); return v < 0 ? -Math.round(-v) : Math.round(v); },
    // ctype.h
    toupper: e => { const c = num(e, 0); return c >= 97 && c <= 122 ? c - 32 : c; }, tolower: e => { const c = num(e, 0); return c >= 65 && c <= 90 ? c + 32 : c; },
    isdigit: e => { const c = num(e, 0); return +(c >= 48 && c <= 57); }, isalpha: e => { const c = num(e, 0); return +((c >= 65 && c <= 90) || (c >= 97 && c <= 122)); }, isupper: e => { const c = num(e, 0); return +(c >= 65 && c <= 90); }, islower: e => { const c = num(e, 0); return +(c >= 97 && c <= 122); }, isspace: e => { const c = num(e, 0); return +(c === 32 || (c >= 9 && c <= 13)); },
    isalnum: e => { const c = num(e, 0); return +((c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122)); }, ispunct: e => { const c = num(e, 0); return +((c >= 33 && c <= 47) || (c >= 58 && c <= 64) || (c >= 91 && c <= 96) || (c >= 123 && c <= 126)); },
    isxdigit: e => { const c = num(e, 0); return +((c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102)); }, isprint: e => { const c = num(e, 0); return +(c >= 32 && c <= 126); }, iscntrl: e => { const c = num(e, 0); return +((c >= 0 && c < 32) || c === 127); },
    system: () => 0, Sleep: () => 0,
    exit(e) { throw { exit: num(e, 0) }; },
  };
  function cmpB(a, b, n) { for (let i = 0; i < n; i++) { const x = i < a.length ? a[i] : 0, y = i < b.length ? b[i] : 0; if (x !== y) return x < y ? -1 : 1; if (!x) return 0; } return 0; }
  function halloc(n, z) {
    if (!(n > 0)) return 0;
    hp = up(hp, 8); const a = hp; hp += n + 8;
    if (hp > STACK0) return 0;
    if (hp > MARK.h) MARK.h = hp;
    if (z) zero(a, n); else ST.fill(1, a, a + n);
    heap.set(a, { a, size: n, n: null, t: null }); return a;
  }
  function hfree(a, l) { const o = heap.get(a); if (!o) fail("free에는 malloc으로 받은 주소를 그대로 넘겨야 합니다 (이미 free한 주소는 아닌지 확인하세요).", l); ST.fill(0, a, a + o.size); heap.delete(a); }
  const chrB = c => [c & 255];
  function argRef(a, l, fn) {
    const t = dty(a);
    if (!isP(t)) { if (a.k === "id") fail(fn + "에서 변수 '" + a.n + "' 앞에 &를 붙여야 합니다: &" + a.n, l); fail(fn + "의 인수는 &변수 형태(문자열은 배열 이름)여야 합니다.", l); }
    let pt = t.to; if (isA(pt)) pt = pt.of;
    return { a: ev(a) >>> 0, t: pt, n: a.k === "addr" && a.a.k === "id" ? a.a.n : lvName(a.k === "addr" ? a.a : a) || "변수" };
  }
  function scan(h, f, args, l, fn) {
    let ai = 0, cnt = 0, i = 0;
    const d = h.d, peekc = () => h.p < d.length ? d[h.p] : -1;
    const ws = () => { while (h.p < d.length && isSpace(d[h.p])) h.p++; };
    const end = () => { if (h.p >= d.length) { h.eof = true; return true; } return false; };
    while (i < f.length) {
      const c = f[i];
      if (isSpace(c)) { ws(); i++; continue; }
      if (c !== 37) { if (peekc() === c) { h.p++; i++; continue; } return cnt; }
      i++;
      if (f[i] === 37) { ws(); if (peekc() === 37) { h.p++; i++; continue; } return cnt; }
      let suppress = false; if (f[i] === 42) { suppress = true; i++; }
      let width = ""; while (f[i] >= 48 && f[i] <= 57) width += String.fromCharCode(f[i++]);
      let len = ""; while ("hlLqjzt".includes(String.fromCharCode(f[i] || 0)) && f[i]) len += String.fromCharCode(f[i++]);
      let cv = f[i] != null ? String.fromCharCode(f[i++]) : "";
      if (!cv) fail(fn + " 서식 문자열이 잘못되었습니다.", l);
      let set = null;
      if (cv === "[") { let neg = false; if (f[i] === 94) { neg = true; i++; } const mem = []; if (f[i] === 93) mem.push(f[i++]); while (i < f.length && f[i] !== 93) { if (f[i + 1] === 45 && f[i + 2] !== 93 && i + 2 < f.length) { for (let x = f[i]; x <= f[i + 2]; x++) mem.push(x); i += 3; } else mem.push(f[i++]); } i++; set = { neg, mem }; }
      const ref = suppress ? null : (() => { if (ai >= args.length) fail(fn + "의 서식 지정자 개수보다 인수가 적습니다.", l); return argRef(args[ai++], l, fn); })();
      const W = width ? +width : Infinity;
      if (cv === "c") {
        const k = W === Infinity ? 1 : W;
        if (end()) return cnt || -1;
        const r = []; while (r.length < k && h.p < d.length) r.push(d[h.p++]);
        if (ref) { if (isF(ref.t) || isP(ref.t)) fail("%c 로 읽은 값은 char 변수에 저장해야 합니다.", l); if (k === 1) store(ref.a, ref.t, conv(r[0], ref.t)); else wbytes(ref.a, r, fn); cnt++; }
        continue;
      }
      if (cv === "s" || set) {
        if (cv === "s") ws();
        if (end()) return cnt || -1;
        const r = []; while (r.length < W && h.p < d.length) { const x = d[h.p]; if (set ? (set.mem.includes(x) === set.neg) : isSpace(x)) break; r.push(x); h.p++; }
        if (h.p >= d.length) h.eof = true; // 끝 다음 글자를 보려다 파일 끝에 닿음
        if (set && !r.length) return cnt;
        if (ref) { if (!isCharT(ref.t)) fail("%" + (set ? "[" : "s") + " 로 읽은 문자열은 char 배열에 저장해야 합니다.", l); wbytes(ref.a, r.concat([0]), fn + "(%s)"); cnt++; }
        continue;
      }
      ws();
      if (end()) return cnt || -1;
      let m;
      const rest = String.fromCharCode(...d.slice(h.p, h.p + (W === Infinity ? 400 : W)));
      if ("di".includes(cv)) m = /^[+-]?\d+/.exec(rest);
      else if (cv === "u") m = /^[+-]?\d+/.exec(rest);
      else if (cv === "x" || cv === "X") m = /^[+-]?(0[xX])?[0-9a-fA-F]+/.exec(rest);
      else if (cv === "o") m = /^[+-]?[0-7]+/.exec(rest);
      else if ("feEgGaA".includes(cv)) m = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(rest);
      else fail(fn + "에서 지원하지 않는 서식 %" + cv, l);
      if (!m) return cnt;
      h.p += m[0].length;
      if (h.p >= d.length) h.eof = true;
      if (!ref) continue;
      let v;
      if ("feEgGaA".includes(cv)) {
        v = parseFloat(m[0]);
        if (!isF(ref.t)) fail("%" + len + cv + " 로 읽은 실수를 정수 변수 '" + ref.n + "'에 저장하려 했습니다. 자료형을 확인하세요.", l);
        if (ref.t === "d" && len !== "l" && len !== "L") fail("double 변수 '" + ref.n + "'는 %lf 로 입력받아야 합니다 (%f 는 float용).", l);
        if (ref.t === "f" && len === "l") fail("float 변수 '" + ref.n + "'는 %f 로 입력받아야 합니다 (%lf 는 double용).", l);
      } else {
        v = cv === "x" || cv === "X" ? parseInt(m[0], 16) : cv === "o" ? parseInt(m[0], 8) : parseInt(m[0], 10);
        if (isF(ref.t)) fail("%" + len + cv + " 로 실수 변수 '" + ref.n + "'에 입력받을 수 없습니다. float는 %f, double은 %lf 를 쓰세요.", l);
        if (isP(ref.t) || isS(ref.t)) fail("%" + cv + " 로 읽은 정수는 정수 변수에 저장해야 합니다.", l);
      }
      store(ref.a, ref.t, conv(v, ref.t)); cnt++;
    }
    return cnt;
  }
  // printf 계열: 서식 바이트 → 결과 바이트
  function fmt(f, args, l) {
    const o = [], ai = { i: 0 };
    const next = (cv) => { if (ai.i >= args.length) fail("printf 서식의 %" + cv + " 에 대응하는 인수가 없습니다.", l); const a = args[ai.i++]; const t = dty(a); if (isS(t)) fail("printf에는 구조체를 통째로 넘길 수 없습니다. 멤버를 하나씩 넘기세요.", l); return { v: ev(a), t, e: a }; };
    const S = s => { for (let k = 0; k < s.length; k++) o.push(s.charCodeAt(k)); };
    for (let i = 0; i < f.length; i++) {
      const c = f[i];
      if (c !== 37) { o.push(c); continue; }
      i++;
      if (f[i] === 37) { o.push(37); continue; }
      const ch = () => String.fromCharCode(f[i] || 0);
      let flags = ""; while (f[i] && "-+ #0".includes(ch())) flags += ch(), i++;
      let width = ""; if (f[i] === 42) { i++; width = String(next("*").v); } else while (f[i] >= 48 && f[i] <= 57) width += ch(), i++;
      let prec = null; if (f[i] === 46) { i++; prec = ""; if (f[i] === 42) { i++; prec = String(next("*").v); } else while (f[i] >= 48 && f[i] <= 57) prec += ch(), i++; prec = +prec || 0; }
      let len = ""; while (f[i] && "hlLqjzt".includes(ch())) len += ch(), i++;
      if (f[i] == null) { o.push(37); break; }
      const cv = ch();
      let s, body = null, a, neg = false;
      switch (cv) {
        case "d": case "i": {
          a = next(cv); if (a.e.k === "str") fail("%d 에 문자열을 넘겼습니다.", l);
          let v = isF(a.t) ? Math.trunc(a.v) : a.v; v = (len === "ll" || isP(a.t)) ? v : (len === "h" ? (v << 16) >> 16 : len === "hh" ? (v << 24) >> 24 : (a.t === "ll" || a.t === "ull") ? v : v | 0);
          neg = v < 0; s = String(Math.abs(v)); if (prec != null) s = s.padStart(prec, "0"); break;
        }
        case "u": { a = next(cv); let v = isF(a.t) ? Math.trunc(a.v) : a.v; v = len === "ll" || len === "z" ? v : len === "h" ? v & 0xffff : v >>> 0; s = String(v); if (prec != null) s = s.padStart(prec, "0"); break; }
        case "x": case "X": case "o": {
          a = next(cv); let v = isF(a.t) ? Math.trunc(a.v) : a.v; v = len === "ll" ? (v < 0 ? v + 18446744073709551616 : v) : len === "h" ? v & 0xffff : v >>> 0;
          s = v.toString(cv === "o" ? 8 : 16); if (cv === "X") s = s.toUpperCase(); if (prec != null) s = s.padStart(prec, "0");
          if (flags.includes("#") && v !== 0) s = (cv === "o" ? "0" : cv === "x" ? "0x" : "0X") + s; break;
        }
        case "p": { a = next(cv); s = (a.v >>> 0).toString(16).toUpperCase().padStart(16, "0"); break; }
        case "c": { a = next(cv); if (isP(a.t)) fail("%c 에는 문자 하나('A')를 넘겨야 합니다. 문자열은 %s 를 쓰세요.", l); body = chrB(a.v); break; }
        case "s": {
          a = next(cv); if (!isP(a.t)) fail("%s 에는 문자열(문자 배열 이름이나 char 포인터)을 넘겨야 합니다." + (isCharT(a.t) ? " 문자 하나는 %c 를 쓰세요." : ""), l);
          body = cstr(a.v, "printf(%s)"); if (prec != null) body = body.slice(0, prec); break;
        }
        case "f": case "F": case "e": case "E": case "g": case "G": {
          a = next(cv); if (a.e.k === "str" || isP(a.t)) fail("%" + cv + " 에 문자열이나 주소를 넘겼습니다.", l);
          let v = a.v; if (!isF(a.t)) v = 0;
          const PP0 = prec == null ? 6 : prec;
          if (!isFinite(v)) { neg = v < 0; s = isNaN(v) ? "nan" : "inf"; if (cv === "F" || cv === "E" || cv === "G") s = s.toUpperCase(); break; }
          neg = v < 0 || Object.is(v, -0); v = Math.abs(v);
          if (cv === "f" || cv === "F") s = fixed(v, PP0);
          else if (cv === "e" || cv === "E") s = expo(v, PP0, cv === "E");
          else { const PP = PP0 === 0 ? 1 : PP0; const X = v === 0 ? 0 : +expo(v, PP - 1).split("e")[1]; if (PP > X && X >= -4) s = fixed(v, PP - 1 - X); else s = expo(v, PP - 1, cv === "G"); if (!flags.includes("#")) s = s.replace(/(\.\d*?)0+(?=$|[eE])/, "$1").replace(/\.(?=$|[eE])/, ""); }
          if (flags.includes("#") && !s.includes(".") && /^[0-9]+$/.test(s)) s += ".";
          break;
        }
        default: fail("printf에서 지원하지 않는 서식 %" + cv, l);
      }
      const W = +width || 0;
      if (body) { const pad = Math.max(0, W - body.length); if (flags.includes("-")) { o.push(...body); for (let k = 0; k < pad; k++) o.push(32); } else { for (let k = 0; k < pad; k++) o.push(32); o.push(...body); } continue; }
      const numeric = "diuxXofFeEgG".includes(cv);
      const sign = neg ? "-" : (numeric && "dfFeEgGi".includes(cv) && flags.includes("+")) ? "+" : (numeric && "dfFeEgGi".includes(cv) && flags.includes(" ")) ? " " : "";
      const bs = sign + s;
      if (bs.length >= W) S(bs);
      else if (flags.includes("-")) S(bs.padEnd(W, " "));
      else if (flags.includes("0") && numeric && !(prec != null && "diuxXo".includes(cv))) S(sign + s.padStart(W - sign.length, "0"));
      else S(bs.padStart(W, " "));
    }
    return o;
  }
  // ---- statements
  function exec(s, fnBody) {
    if (s.line) line = s.line;
    switch (s.k) {
      case "block": {
        const saved = scope, s0 = sp; if (!fnBody) scope = { vars: new Map(), up: scope, fn: scope && scope.fn };
        let r;
        for (let i = 0; i < s.body.length; i++) { r = exec(s.body[i]); if (r) break; }
        scope = saved; if (!fnBody && !(r && r.k === "return")) freeTo(s0); return r;
      }
      case "decl":
        for (const d of s.list) {
          if (d.st) {
            const fs = scope.fn.statics; let v = fs.get(d);
            if (!v) { const a = allocData(sz(d.t), al(d.t), d.n, d.t, 2); v = { a, t: d.t, n: d.n, c: d.c }; fs.set(d, v); if (d.init) initAt(a, d.t, d.init); }
            scope.vars.set(d.n, v);
          } else declare(d);
        }
        return;
      case "expr": tick(s.line); ev(s.e); return;
      case "empty": return;
      case "if": return ev(s.c) ? exec(s.a) : (s.b ? exec(s.b) : undefined);
      case "while": for (;;) { tick(s.line); if (!ev(s.c)) return; const r = exec(s.b); if (r) { if (r === BRK) return; if (r === CNT) continue; return r; } }
      case "do": for (;;) { tick(s.line); const r = exec(s.b); if (r) { if (r === BRK) return; if (r !== CNT) return r; } if (!ev(s.c)) return; }
      case "for": {
        const saved = scope, s0 = sp; scope = { vars: new Map(), up: scope, fn: scope.fn };
        if (s.init) exec(s.init);
        let ret;
        for (;;) { tick(s.line); if (s.c && !ev(s.c)) break; const r = exec(s.b); if (r) { if (r === BRK) break; if (r !== CNT) { ret = r; break; } } if (s.step) ev(s.step); }
        scope = saved; if (!ret) freeTo(s0); return ret;
      }
      case "switch": {
        if (isF(ty(s.e)) || isP(dty(s.e)) || isS(dty(s.e))) fail("switch의 값은 정수(또는 문자)여야 합니다.", s.line);
        const v = conv(ev(s.e), promote(ty(s.e)));
        const body = s.b.k === "block" ? s.b.body : [s.b];
        let start = -1, def = -1;
        const labels = (st) => { const L = []; while (st && (st.k === "case" || st.k === "default")) { L.push(st); st = st.s; } return L; };
        for (let i = 0; i < body.length && start < 0; i++) for (const lb of labels(body[i])) { if (lb.k === "default") { if (def < 0) def = i; } else if (conv(ev(lb.v), "ll") === v) { start = i; break; } }
        if (start < 0) start = def;
        if (start < 0) return;
        const saved = scope, s0 = sp; scope = { vars: new Map(), up: scope, fn: scope.fn };
        let ret;
        for (let i = start; i < body.length; i++) { let st = body[i]; while (st.k === "case" || st.k === "default") st = st.s; const r = exec(st); if (r) { if (r !== BRK) ret = r; break; } }
        scope = saved; if (!(ret && ret.k === "return")) freeTo(s0); return ret;
      }
      case "case": case "default": return exec(s.s);
      case "break": return BRK;
      case "continue": return CNT;
      case "return": return { k: "return", v: s.e ? ev(s.e) : 0 };
    }
  }
  const files = () => { const o = {}; for (const [k, v] of FS) o[k] = dec(v); return o; };
  // ---- go
  try {
    scope = { vars: new Map(), up: null, fn: { statics: new Map() } };
    for (const g of prog.globals) if (g.k === "decl") for (const d of g.list) declare(d, globalScope);
    scope = null;
    line = funcs.main.line;
    const m = funcs.main, args = [];
    if (m.params.length) { // int main(int argc, char *argv[])
      const name = litAddr({ v: "prog" }), av = allocData(16, 8, "argv", null, 2); DV.setUint32(av, name, true);
      args.push({ k: "num", v: 1, ty: "i" }, { k: "cast", t: P(P("c")), a: { k: "num", v: av, ty: "ui" } });
    }
    const r = call({ f: "main", args: args.slice(0, m.params.length), line: m.line });
    if (pend.length) out += "?".repeat(pend.length);
    return { out, code: r, steps, files: files() };
  } catch (e) {
    if (pend.length) out += "?".repeat(pend.length);
    if (e && e.exit != null) return { out, code: e.exit, steps, files: files() };
    if (e instanceof CErr) return { out, err: e.message, line: e.line, phase: "run", steps };
    if (e instanceof RangeError) return { out, err: "재귀 호출이 너무 깊습니다 — 종료 조건을 확인하세요.", line, phase: "run" };
    return { out, err: "내부 오류: " + (e && e.message), line, phase: "run" };
  }
}
const PC = P("c"), PV = P("v");
const BUILTIN_T = { sqrt: "d", pow: "d", fabs: "d", sin: "d", cos: "d", tan: "d", asin: "d", acos: "d", atan: "d", atan2: "d", floor: "d", ceil: "d", log: "d", log10: "d", exp: "d", fmod: "d", round: "d", atof: "d", time: "ll", printf: "i", scanf: "i", getchar: "i", putchar: "i", rand: "i", srand: "v", abs: "i",
  strlen: "ui", strcspn: "ui", strspn: "ui", strcpy: PC, strncpy: PC, strcat: PC, strncat: PC, strchr: PC, strrchr: PC, strstr: PC, strtok: PC, fgets: PC, gets_s: PC, memset: PV, memcpy: PV, malloc: PV, calloc: PV, realloc: PV, free: "v",
  fopen: P(FILE_T), fread: "ui", fwrite: "ui", ftell: "l", atol: "l", strtol: "l", rewind: "v", exit: "v" };
function fixed(v, P) { // exact decimal expansion + round-half-even, like the C runtime
  if (v === 0) return P ? "0." + "0".repeat(P) : "0";
  const dv = new DataView(new ArrayBuffer(8)); dv.setFloat64(0, v);
  const hi = dv.getUint32(0), lo = dv.getUint32(4);
  const ex = (hi >>> 20) & 0x7ff;
  let m = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo), e;
  if (ex === 0) e = -1074; else { m |= 1n << 52n; e = ex - 1075; }
  let num = m * 10n ** BigInt(P), den = 1n;
  if (e >= 0) num <<= BigInt(e); else den <<= BigInt(-e);
  let q = num / den; const r = num % den;
  if (r * 2n > den || (r * 2n === den && (q & 1n))) q += 1n;
  let s = q.toString();
  if (!P) return s;
  s = s.padStart(P + 1, "0");
  return s.slice(0, -P) + "." + s.slice(-P);
}
function expo(v, P, up) {
  let s = v.toExponential(Math.min(P, 100));
  s = s.replace(/e([+-])(\d)$/, "e$10$2");
  return up ? s.toUpperCase() : s;
}
G.CMini = { run, version: "2.0" };
if (typeof module !== "undefined") module.exports = G.CMini;
})(typeof window !== "undefined" ? window : globalThis);
