#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
拉取七地区菜品图（catalog*/images，共 1525 张，约 128 MB）。

背景
----
菜品图体积大，没有放进 git 历史，而是作为 GitHub Release 资产单独分发：
    v0.4.0 → worldimg-1525.zip（约 126 MB）

clone 完仓库后跑一次这个脚本，图片就补齐了；不跑也能启动，只是
/worldimg/<REGION>/<file> 会全部 404（数据库里 1525 条记录的 image 字段
都指向这些文件）。

用法
----
    python tools/fetch-images.py              # 下载 + 解压到仓库根
    python tools/fetch-images.py --check      # 只检查本地缺多少张
    python tools/fetch-images.py --zip PATH   # 用已有的 zip，不联网
    python tools/fetch-images.py --tag v0.4.0 # 指定 release tag

退出码：0 = 图片齐全；1 = 仍有缺失
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path


def _fix_console_encoding() -> None:
    """Windows 中文控制台默认是 GBK；如果 Python 被 PYTHONUTF8/PYTHONIOENCODING
    强制成 UTF-8，中文会变成「���ݿ�」。这里按控制台实际代码页改回来。"""
    if sys.platform != "win32":
        return
    try:
        import ctypes

        cp = ctypes.windll.kernel32.GetConsoleOutputCP()
    except Exception:  # noqa: BLE001
        return
    if not cp:
        return
    enc = "utf-8" if cp == 65001 else f"cp{cp}"
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding=enc, errors="replace")
        except Exception:  # noqa: BLE001
            pass


_fix_console_encoding()

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / "database" / "sushi_house.db"
ASSET_NAME = "worldimg-1525.zip"
DEFAULT_TAG = "v0.4.0"
REPO = "JagerChoi0313/Sushi_House"

# 数据库里 image 字段的 /worldimg/<REG>/<file> → 磁盘目录
REGION_DIR = {
    "TW": "catalog",
    "JP": "catalog_jp",
    "KR": "catalog_kr",
    "HK": "catalog_hk",
    "SG": "catalog_sg",
    "MY": "catalog_my",
    "ID": "catalog_id",
}


def want() -> list[tuple[str, Path]]:
    """从数据库读出所有世界菜图片，返回 [(db 路径, 磁盘路径)]。"""
    if not DB.exists():
        print(f"[!] 找不到数据库 {DB}", file=sys.stderr)
        return []
    con = sqlite3.connect(str(DB))
    rows = con.execute(
        "SELECT region, image FROM world_dishes WHERE image IS NOT NULL AND image <> ''"
    ).fetchall()
    con.close()

    out = []
    for region, image in rows:
        # image 形如 /worldimg/TW/005_90ec931a.png
        parts = image.strip("/").split("/")
        if len(parts) != 3 or parts[0] != "worldimg":
            continue
        reg, fname = parts[1], parts[2]
        base = REGION_DIR.get(reg)
        if not base:
            continue
        out.append((image, ROOT / base / "images" / fname))
    return out


def report(verbose: bool = False) -> int:
    items = want()
    missing = [(db, p) for db, p in items if not p.exists()]
    print(f"数据库引用世界菜图：{len(items)} 张")
    print(f"本地已有：{len(items) - len(missing)} 张")
    print(f"本地缺失：{len(missing)} 张")
    if missing:
        by_dir: dict[str, int] = {}
        for _, p in missing:
            key = p.parent.parent.name
            by_dir[key] = by_dir.get(key, 0) + 1
        for k in sorted(by_dir):
            print(f"  - {k:<12} 缺 {by_dir[k]} 张")
        if verbose:
            for db, p in missing[:20]:
                print(f"    {db} -> {p.relative_to(ROOT)}")
    return 0 if not missing else 1


def download(tag: str, dest: Path) -> bool:
    """优先用 gh（走 api.github.com，比 github.com 稳），退化为 curl / urllib。"""
    dest.parent.mkdir(parents=True, exist_ok=True)

    gh = shutil.which("gh")
    if gh:
        print(f"[1/3] gh release download {tag} --pattern {ASSET_NAME}")
        r = subprocess.run(
            [gh, "release", "download", tag, "--repo", REPO,
             "--pattern", ASSET_NAME, "--dir", str(dest.parent), "--clobber"],
            cwd=str(ROOT),
        )
        if r.returncode == 0 and dest.exists() and dest.stat().st_size > 1_000_000:
            return True
        print("[!] gh 下载失败，换直链")

    url = f"https://github.com/{REPO}/releases/download/{tag}/{ASSET_NAME}"
    print(f"[2/3] 直链下载 {url}")
    try:
        with urllib.request.urlopen(url, timeout=60) as resp, open(dest, "wb") as fh:
            total = int(resp.headers.get("Content-Length") or 0)
            got = 0
            while True:
                chunk = resp.read(1 << 20)
                if not chunk:
                    break
                fh.write(chunk)
                got += len(chunk)
                if total:
                    pct = got * 100 // total
                    print(f"\r      {got/1e6:.1f}/{total/1e6:.1f} MB ({pct}%)", end="")
            print()
        return dest.exists() and dest.stat().st_size > 1_000_000
    except Exception as exc:  # noqa: BLE001
        print(f"[!] 直链下载失败：{exc}")
        return False


def extract(zip_path: Path) -> None:
    print(f"[3/3] 解压 {zip_path.name} -> {ROOT}")
    with zipfile.ZipFile(zip_path) as zf:
        names = zf.namelist()
        # 兼容两种打包方式：带 catalog/ 前缀，或只有 images/
        has_prefix = any(n.startswith(("catalog/", "catalog_")) for n in names)
        print(f"      压缩包内 {len(names)} 个条目，带目录前缀 = {has_prefix}")
        zf.extractall(str(ROOT))


def main() -> int:
    ap = argparse.ArgumentParser(description="拉取七地区菜品图")
    ap.add_argument("--check", action="store_true", help="只检查，不下载")
    ap.add_argument("--zip", help="用已有的 zip 文件，不联网")
    ap.add_argument("--tag", default=DEFAULT_TAG, help=f"release tag（默认 {DEFAULT_TAG}）")
    ap.add_argument("-v", "--verbose", action="store_true")
    args = ap.parse_args()

    if args.check:
        return report(args.verbose)

    if args.zip:
        zp = Path(args.zip).expanduser().resolve()
        if not zp.exists():
            print(f"[!] 文件不存在：{zp}", file=sys.stderr)
            return 1
        extract(zp)
    else:
        tmp = Path(tempfile.gettempdir()) / ASSET_NAME
        if not download(args.tag, tmp):
            print(
                "\n[!] 自动下载失败。手动方式：\n"
                f"    打开 https://github.com/{REPO}/releases/tag/{args.tag}\n"
                f"    下载 {ASSET_NAME}，解压到 {ROOT}\n"
                f"    或：python tools/fetch-images.py --zip <下载到的路径>",
                file=sys.stderr,
            )
            return 1
        extract(tmp)

    rc = report(args.verbose)
    if rc == 0:
        print("\n[OK] 菜品图已齐全，可以启动后端了。")
    return rc


if __name__ == "__main__":
    sys.exit(main())
