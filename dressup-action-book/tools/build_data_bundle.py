#!/usr/bin/env python3
"""重建随书输入副本 B 与浏览器内嵌数据束 js/data-bundle.js。

规则（与任务约定一致）：
  A = data/samples/book-backpack-robe.json            （权威样例）
  B = A 仅改动背包长袍宽袖 sleeveSpec.cuffHalf 20 -> 6（单输入实验副本）
  data-bundle.js 内嵌 A/B 原文，保证 index.html 经 file:// 打开也能直接开始。

运行：python3 -I tools/build_data_bundle.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
A_PATH = ROOT / "data" / "samples" / "book-backpack-robe.json"
B_PATH = ROOT / "data" / "samples" / "book-case-narrow-cuff.json"
BUNDLE_PATH = ROOT / "js" / "data-bundle.js"

OLD = '"cuffHalf": 20'
NEW = '"cuffHalf": 6'


def deep_diff(a, b, path=""):
    diffs = []
    if type(a) is not type(b):
        return [(path, a, b)]
    if isinstance(a, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b:
                diffs.append((f"{path}.{k}", a.get(k), b.get(k)))
            else:
                diffs.extend(deep_diff(a[k], b[k], f"{path}.{k}"))
    elif isinstance(a, list):
        if len(a) != len(b):
            diffs.append((path + "[length]", len(a), len(b)))
        for i, (x, y) in enumerate(zip(a, b)):
            diffs.extend(deep_diff(x, y, f"{path}[{i}]"))
    elif a != b:
        diffs.append((path, a, b))
    return diffs


def main():
    a_text = A_PATH.read_text(encoding="utf-8")
    assert a_text.count(OLD) == 1, f"expected exactly one {OLD!r} in A, got {a_text.count(OLD)}"
    b_text = a_text.replace(OLD, NEW, 1)
    B_PATH.write_text(b_text, encoding="utf-8")

    a_doc = json.loads(a_text)
    b_doc = json.loads(b_text)
    diffs = deep_diff(a_doc, b_doc)
    assert len(diffs) == 1, f"B must differ from A at exactly one leaf, got {diffs}"
    leaf, old_v, new_v = diffs[0]
    assert leaf.endswith("sleeveSpec.cuffHalf") and old_v == 20 and new_v == 6, diffs

    header = (
        "/* 由 tools/build_data_bundle.py 生成：内嵌样例 A/B，"
        "使 index.html 经 file:// 直接打开也可用。\n"
        "   A=背包与长袍标准输入副本；B=仅 cuffHalf 20→6 的单输入实验副本。\n"
        "   修改样例后请重新运行：python3 -I tools/build_data_bundle.py */\n"
        "window.DAB_BOOK_BUNDLE = {\n"
        "  A: "
    )
    bundle = header + a_text + ",\n  B: " + b_text + "\n};\n"
    BUNDLE_PATH.write_text(bundle, encoding="utf-8")
    print(f"[bundle] A={A_PATH.relative_to(ROOT)} ({len(a_text)} bytes)")
    print(f"[bundle] B={B_PATH.relative_to(ROOT)} ({len(b_text)} bytes), single leaf diff: {leaf} {old_v}->{new_v}")
    print(f"[bundle] -> {BUNDLE_PATH.relative_to(ROOT)} ({len(bundle)} bytes)")


if __name__ == "__main__":
    main()
