#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把内网穿透拿到的公网地址写进前端配置，并重建小程序包。

改的只是 `frontend/common/config.js` 里的一行：
    const PUBLIC_BASE = ''

文件其余部分（TIER_LABEL / authImgUrl 等导出）原样保留。

用法
----
    python tools/set-public-url.py https://xxx.serveousercontent.com
    python tools/set-public-url.py --revert       # 清空，回落到局域网 IP
    python tools/set-public-url.py --build-only   # 不改地址，只重建

跑完会：
  1. 写 config.js
  2. `npm run build:mp-weixin`（内部走 scripts/uni-build.cjs，自动设 UNI_INPUT_DIR + 剪枝）
  3. 把产物同步到仓库的 miniprogram/

前提：`cd frontend && npm install` 已经跑过。
"""
from __future__ import annotations

import argparse
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "frontend"
CONFIG = FRONTEND / "common" / "config.js"
BUILD_OUT = FRONTEND / "unpackage" / "dist" / "build" / "mp-weixin"
MINIPROGRAM = ROOT / "miniprogram"

PAT = re.compile(r"^const PUBLIC_BASE = .*$", re.M)


def set_public(value: str) -> None:
    src = CONFIG.read_text(encoding="utf-8")
    if not PAT.search(src):
        raise SystemExit(f"{CONFIG} 里找不到 `const PUBLIC_BASE = ...` 这一行，先人工确认")
    src = PAT.sub(lambda _m: f"const PUBLIC_BASE = '{value}'", src, count=1)
    CONFIG.write_text(src, encoding="utf-8", newline="\n")
    print(f"config.js  PUBLIC_BASE = {value!r}")


def build() -> bool:
    print("\n开始构建小程序包 …")
    r = subprocess.run(
        ["npm", "run", "build:mp-weixin"],
        cwd=str(FRONTEND),
        shell=(sys.platform == "win32"),
        text=True,
        encoding="utf-8",
        errors="replace",
        capture_output=True,
    )
    out = (r.stdout or "") + (r.stderr or "")
    print(out[-1200:])
    if r.returncode != 0 or not (BUILD_OUT / "app.json").exists():
        print("[!] 构建失败")
        return False
    return True


def sync() -> None:
    if not BUILD_OUT.exists():
        print(f"[!] 产物目录不存在：{BUILD_OUT}")
        return
    keep = MINIPROGRAM / "README.md"
    readme = keep.read_text(encoding="utf-8") if keep.exists() else None

    if MINIPROGRAM.exists():
        shutil.rmtree(MINIPROGRAM)
    shutil.copytree(BUILD_OUT, MINIPROGRAM)

    # /MIR 式同步会删掉仓库里手写的 README，补回
    if readme is not None:
        keep.write_text(readme, encoding="utf-8")
    print(f"已同步到 {MINIPROGRAM.relative_to(ROOT)}/")


def main() -> int:
    ap = argparse.ArgumentParser(description="写入公网地址并重建小程序包")
    ap.add_argument("url", nargs="?", help="https://... 公网地址")
    ap.add_argument("--revert", action="store_true", help="清空 PUBLIC_BASE")
    ap.add_argument("--build-only", action="store_true", help="不改地址，只重建")
    args = ap.parse_args()

    if not (args.url or args.revert or args.build_only):
        ap.print_help()
        return 1

    if not args.build_only:
        value = "" if args.revert else args.url.strip().rstrip("/")
        if value and not value.startswith(("http://", "https://")):
            print(f"[!] 地址必须以 http:// 或 https:// 开头：{value}", file=sys.stderr)
            return 1
        set_public(value)

    if not build():
        return 1
    sync()
    return 0


if __name__ == "__main__":
    sys.exit(main())
