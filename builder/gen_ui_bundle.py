#!/usr/bin/env python3
"""
Generate a C++ "UI bundle" from the built UI (bubbleos node/dist).

Why: This keeps the UI authored in TS/React, but produces a set of C++ sources
that embed the exact built assets as byte arrays. This matches the "HTML -> C++"
idea (AI-friendly edits, diffable) without claiming the kernel can execute HTML.
"""

from __future__ import annotations

import argparse
import hashlib
import os
from pathlib import Path
from typing import Iterable, List, Tuple


def _iter_files(root: Path) -> List[Path]:
    files: List[Path] = []
    for p in root.rglob("*"):
        if p.is_file():
            files.append(p)
    files.sort(key=lambda p: p.as_posix())
    return files


def _c_ident(s: str) -> str:
    # Stable identifier: keep ASCII alnum, map others to underscores.
    out = []
    for ch in s:
        if ("a" <= ch <= "z") or ("A" <= ch <= "Z") or ("0" <= ch <= "9"):
            out.append(ch)
        else:
            out.append("_")
    ident = "".join(out)
    if not ident or ident[0].isdigit():
        ident = "_" + ident
    return ident


def _read_bytes(p: Path) -> bytes:
    return p.read_bytes()


def _sha256(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def _emit_cpp(
    entries: List[Tuple[str, str, bytes]],
    namespace: str,
    header_path: Path,
    cpp_path: Path,
) -> None:
    header_guard = _c_ident(str(header_path).upper()) + "_"

    header_lines: List[str] = []
    header_lines.append("#pragma once")
    header_lines.append("")
    header_lines.append('#include "bubble_types.hpp"')
    header_lines.append("")
    header_lines.append(f"namespace {namespace} {{")
    header_lines.append("  struct Asset {")
    header_lines.append("    const char* path;")
    header_lines.append("    const uint8_t* data;")
    header_lines.append("    size_t size;")
    header_lines.append("    const char* sha256;")
    header_lines.append("  };")
    header_lines.append("")
    header_lines.append("  const Asset* Assets();")
    header_lines.append("  size_t AssetCount();")
    header_lines.append("  const Asset* Find(const char* path);")
    header_lines.append("}  // namespace " + namespace)
    header_lines.append("")

    cpp_lines: List[str] = []
    cpp_lines.append('#include "ui_bundle/ui_bundle.hpp"')
    cpp_lines.append("")
    cpp_lines.append('#include "bubble_types.hpp"')
    cpp_lines.append("")
    cpp_lines.append(f"namespace {namespace} {{")
    cpp_lines.append("")

    for rel_path, ident, data in entries:
        cpp_lines.append(f"static const uint8_t {ident}[] = {{")
        # Emit in 12-byte rows for diffability.
        row: List[str] = []
        for byte in data:
            row.append(f"0x{byte:02x}")
            if len(row) == 12:
                cpp_lines.append("  " + ", ".join(row) + ",")
                row = []
        if row:
            cpp_lines.append("  " + ", ".join(row) + ",")
        cpp_lines.append("};")
        cpp_lines.append("")

    cpp_lines.append("static const Asset kAssets[] = {")
    for rel_path, ident, data in entries:
        sha = _sha256(data)
        cpp_lines.append(
            f'  {{ "{rel_path}", {ident}, {len(data)}u, "{sha}" }},'
        )
    cpp_lines.append("};")
    cpp_lines.append("")

    cpp_lines.append("const Asset* Assets() { return kAssets; }")
    cpp_lines.append("size_t AssetCount() { return sizeof(kAssets) / sizeof(kAssets[0]); }")
    cpp_lines.append("")
    cpp_lines.append("const Asset* Find(const char* path) {")
    cpp_lines.append("  if (!path) return nullptr;")
    cpp_lines.append("  auto streq = [](const char* a, const char* b) -> bool {")
    cpp_lines.append("    if (!a || !b) return false;")
    cpp_lines.append("    while (*a && *b) { if (*a != *b) return false; a++; b++; }")
    cpp_lines.append("    return *a == *b;")
    cpp_lines.append("  };")
    cpp_lines.append("  for (size_t i = 0; i < AssetCount(); i++) {")
    cpp_lines.append("    if (streq(kAssets[i].path, path)) return &kAssets[i];")
    cpp_lines.append("  }")
    cpp_lines.append("  return nullptr;")
    cpp_lines.append("}")
    cpp_lines.append("")
    cpp_lines.append(f"}}  // namespace {namespace}")
    cpp_lines.append("")

    header_path.parent.mkdir(parents=True, exist_ok=True)
    cpp_path.parent.mkdir(parents=True, exist_ok=True)

    header_path.write_text("\n".join(header_lines), encoding="utf-8")
    cpp_path.write_text("\n".join(cpp_lines), encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dist", required=True, help="Path to UI dist/ directory")
    ap.add_argument("--out-include", required=True, help="Output kernel include/ dir")
    ap.add_argument("--out-src", required=True, help="Output kernel src/ dir")
    ap.add_argument("--namespace", default="BubbleOS_UIBundle", help="C++ namespace")
    args = ap.parse_args()

    dist = Path(args.dist).resolve()
    out_inc = Path(args.out_include).resolve()
    out_src = Path(args.out_src).resolve()

    if not dist.exists() or not dist.is_dir():
        raise SystemExit(f"dist directory not found: {dist}")

    files = _iter_files(dist)
    entries: List[Tuple[str, str, bytes]] = []
    for p in files:
        rel = "/" + p.relative_to(dist).as_posix()
        data = _read_bytes(p)
        ident = _c_ident("ui_" + p.relative_to(dist).as_posix())
        entries.append((rel, ident, data))

    header_path = out_inc / "ui_bundle" / "ui_bundle.hpp"
    cpp_path = out_src / "ui_bundle" / "ui_bundle.cpp"
    _emit_cpp(entries, args.namespace, header_path, cpp_path)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
