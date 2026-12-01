#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""生成微信小程序码（不需要开发者工具，只要 AppID + AppSecret）

用法：
    python tools/make_wxacode.py --appid wx... --secret ... --page pages/index/index \
        --env develop --out wxacode.png [--logo path/to/logo.png]

说明：
  env   = develop（开发版，只有开发者能扫）
        | trial（体验版，体验成员能扫）
        | release（正式版，所有人能扫）
  带 --logo 时会把码中央的占位头像换成圆形 logo。
"""
import argparse
import io
import json
import os
import sys
import urllib.parse
import urllib.request

API_TOKEN = "https://api.weixin.qq.com/cgi-bin/token"
API_CODE = "https://api.weixin.qq.com/wxa/getwxacodeunlimit"


def get_token(appid, secret):
    qs = urllib.parse.urlencode(
        {"grant_type": "client_credential", "appid": appid, "secret": secret}
    )
    with urllib.request.urlopen("%s?%s" % (API_TOKEN, qs), timeout=20) as r:
        data = json.loads(r.read().decode("utf-8"))
    if "access_token" not in data:
        raise SystemExit("取 token 失败: %s" % data)
    return data["access_token"]


def get_code(token, page, env, width):
    body = json.dumps(
        {
            "scene": "a=1",
            "page": page,
            "width": width,
            "check_path": False,
            "env_version": env,
            "auto_color": False,
            "line_color": {"r": 18, "g": 24, "b": 30},
            "is_hyaline": False,
        },
        ensure_ascii=False,
    ).encode("utf-8")
    req = urllib.request.Request(
        "%s?access_token=%s" % (API_CODE, token),
        data=body,
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        raw = r.read()
    if raw[:1] == b"{":
        raise SystemExit("生成失败: %s" % raw.decode("utf-8")[:300])
    return raw


def paste_logo(code_path, logo_path, out_path):
    from PIL import Image, ImageDraw

    code = Image.open(code_path).convert("RGB")
    logo = Image.open(logo_path).convert("RGBA")
    W = code.width
    d = int(W * 0.345)
    cx = cy = W // 2
    ls = int(d * 0.88)
    lg = logo.resize((ls, ls), Image.LANCZOS)
    mask = Image.new("L", (ls, ls), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, ls - 1, ls - 1], fill=255)
    lg.putalpha(Image.composite(lg.getchannel("A"), Image.new("L", (ls, ls), 0), mask))
    plate = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    ImageDraw.Draw(plate).ellipse(
        [cx - d // 2, cy - d // 2, cx + d // 2, cy + d // 2], fill=(255, 255, 255, 255)
    )
    base = Image.alpha_composite(code.convert("RGBA"), plate)
    base.paste(lg, (cx - ls // 2, cy - ls // 2), lg)
    base.convert("RGB").save(out_path)
    return out_path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--appid", required=True)
    ap.add_argument("--secret", required=True)
    ap.add_argument("--page", default="pages/index/index")
    ap.add_argument("--env", default="develop", choices=["develop", "trial", "release"])
    ap.add_argument("--width", type=int, default=1000)
    ap.add_argument("--out", default="wxacode.png")
    ap.add_argument("--logo", default="")
    a = ap.parse_args()

    token = get_token(a.appid, a.secret)
    raw = get_code(token, a.page, a.env, a.width)

    tmp = a.out
    if a.logo:
        tmp = os.path.splitext(a.out)[0] + "-raw.jpg"
    with io.open(tmp, "wb") as f:
        f.write(raw)
    print("saved", tmp, len(raw), "bytes")

    if a.logo:
        paste_logo(tmp, a.logo, a.out)
        print("logo pasted ->", a.out)


if __name__ == "__main__":
    main()
