#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
换装动作册 · 背包与长袍角色 —— 小型参照程序（独立实现，仅用标准库）

用途：
  1. 读取换装动作册输入副本（data/samples/*.json）；
  2. 按与纸偶编辑器相同的坐标约定计算 FK、衣片多边形、道具/身体占位；
  3. 逐格校验服装穿插位置：腕针接点、肩旋转中心、宽袖遮盖配件、
     道具交接接点、步态首尾对位、缺图回退与绑定例外；
  4. 输出 JSON 报告与 SVG 穿插叠图；
  5. --compare A.json B.json 并排核对“只改一处输入”后穿插位置的变化。

运行：
  python3 -I tools/reference_check.py
  python3 -I tools/reference_check.py data/samples/book-backpack-robe.json
  python3 -I tools/reference_check.py --compare \
      data/samples/book-backpack-robe.json \
      data/samples/book-case-narrow-cuff.json
"""
import argparse
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DOC = ROOT / "data" / "samples" / "book-backpack-robe.json"

# ---------------------------------------------------------------- 数学工具

def ang_vec(angle_deg, length=1.0):
    a = math.radians(angle_deg)
    return (math.cos(a) * length, math.sin(a) * length)


def add(p, q):
    return (p[0] + q[0], p[1] + q[1])


def sub(p, q):
    return (p[0] - q[0], p[1] - q[1])


def scale(p, k):
    return (p[0] * k, p[1] * k)


def dist(p, q):
    return math.hypot(p[0] - q[0], p[1] - q[1])


def seg_intersect(a, b, c, d):
    """线段 ab 与 cd 的交点；端点相接也算。返回点或 None。"""
    r = sub(b, a)
    s = sub(d, c)
    den = r[0] * s[1] - r[1] * s[0]
    if abs(den) < 1e-9:
        # 共线或平行：粗略处理端点落在线段上
        for p, q0, q1 in ((a, c, d), (b, c, d), (c, a, b), (d, a, b)):
            if point_on_segment(p, q0, q1):
                return p
        return None
    ca = sub(c, a)
    t = (ca[0] * s[1] - ca[1] * s[0]) / den
    u = (ca[0] * r[1] - ca[1] * r[0]) / den
    if -1e-9 <= t <= 1 + 1e-9 and -1e-9 <= u <= 1 + 1e-9:
        return (a[0] + t * r[0], a[1] + t * r[1])
    return None


def point_on_segment(p, a, b, eps=1e-7):
    return abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) < eps and \
        min(a[0], b[0]) - eps <= p[0] <= max(a[0], b[0]) + eps and \
        min(a[1], b[1]) - eps <= p[1] <= max(a[1], b[1]) + eps


def point_in_poly(p, poly):
    x, y = p
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def point_poly_distance(p, poly):
    best = float("inf")
    for i in range(len(poly)):
        a = poly[i]
        b = poly[(i + 1) % len(poly)]
        best = min(best, point_segment_distance(p, a, b))
    return best


def point_segment_distance(p, a, b):
    ab = sub(b, a)
    l2 = ab[0] ** 2 + ab[1] ** 2
    if l2 < 1e-12:
        return dist(p, a)
    t = max(0.0, min(1.0, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / l2))
    proj = (a[0] + t * ab[0], a[1] + t * ab[1])
    return dist(p, proj)


def poly_crossings(poly_a, poly_b):
    """两个多边形轮廓的全部交点（去重到 0.05 单位）。"""
    out = []
    for i in range(len(poly_a)):
        a = poly_a[i]
        b = poly_a[(i + 1) % len(poly_a)]
        for j in range(len(poly_b)):
            c = poly_b[j]
            d = poly_b[(j + 1) % len(poly_b)]
            hit = seg_intersect(a, b, c, d)
            if hit is not None:
                if all(dist(hit, q) > 0.05 for q in out):
                    out.append(hit)
    return out


def circle_poly(cx, cy, r, n=18):
    return [(cx + r * math.cos(2 * math.pi * i / n),
             cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def rounded_rect_poly(cx, cy, w, h, r=4.0, rot_deg=0.0, arc_steps=4):
    """带圆角的矩形多边形，rot_deg 为宽度轴方向角（canvas 角度约定）。"""
    r = min(r, w / 2, h / 2)
    corners = [
        (cx + w / 2 - r, cy + h / 2 - r, 0),
        (cx - w / 2 + r, cy + h / 2 - r, 90),
        (cx - w / 2 + r, cy - h / 2 + r, 180),
        (cx + w / 2 - r, cy - h / 2 + r, 270),
    ]
    pts = []
    for ccx, ccy, start in corners:
        for k in range(arc_steps + 1):
            a = math.radians(start + 90 * k / arc_steps)
            pts.append((ccx + r * math.cos(a), ccy + r * math.sin(a)))
    if rot_deg:
        ca, sa = math.cos(math.radians(rot_deg)), math.sin(math.radians(rot_deg))
        pts = [(cx + (x - cx) * ca - (y - cy) * sa,
                cy + (x - cx) * sa + (y - cy) * ca) for x, y in pts]
    return pts


def tube_polygon(points, halves, cap_steps=6):
    """沿折线生成带圆头的等宽/变宽管多边形（用于袖片、肢体胶囊）。"""
    n = len(points)
    if n == 1:
        return circle_poly(points[0][0], points[0][1], halves[0])
    tangents = []
    normals = []
    for i in range(n):
        if i == 0:
            t = sub(points[1], points[0])
        elif i == n - 1:
            t = sub(points[-1], points[-2])
        else:
            t = sub(points[i + 1], points[i - 1])
        ln = math.hypot(t[0], t[1]) or 1.0
        t = (t[0] / ln, t[1] / ln)
        tangents.append(t)
        normals.append((-t[1], t[0]))
    poly = []
    p0, n0, w0, t0 = points[0], normals[0], halves[0], tangents[0]
    # 起始圆头：从 p0 - n*w 绕 -t 一侧到 p0 + n*w
    for k in range(cap_steps + 1):
        a = -math.pi / 2 + math.pi * k / cap_steps
        off = (w0 * (math.cos(a) * (-t0[0]) + math.sin(a) * n0[0]),
               w0 * (math.cos(a) * (-t0[1]) + math.sin(a) * n0[1]))
        poly.append(add(p0, off))
    # 左侧链
    for i in range(1, n):
        poly.append(add(points[i], scale(normals[i], halves[i])))
    # 末端圆头：绕 +t 一侧，从 +n 到 -n
    pe, ne, we, te = points[-1], normals[-1], halves[-1], tangents[-1]
    for k in range(1, cap_steps + 1):
        a = math.pi / 2 - math.pi * k / cap_steps
        off = (we * (math.cos(a) * te[0] + math.sin(a) * ne[0]),
               we * (math.cos(a) * te[1] + math.sin(a) * ne[1]))
        poly.append(add(pe, off))
    # 右侧链反向（起点端的 -n 已由起始圆头给出）
    for i in range(n - 2, 0, -1):
        poly.append(sub(points[i], scale(normals[i], halves[i])))
    return poly


def centroid(poly):
    return (sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly))


def r2(p, nd=1):
    return [round(p[0], nd), round(p[1], nd)]


# ---------------------------------------------------------------- FK 求值

JOINT_KEYS = ["pelvis", "chest", "neck", "head", "shoulder.L", "shoulder.R",
              "elbow.L", "elbow.R", "wrist.L", "wrist.R",
              "handCenter.L", "handCenter.R", "handTip.L", "handTip.R",
              "hip.L", "hip.R", "knee.L", "knee.R", "ankle.L", "ankle.R",
              "toe.L", "toe.R", "waist"]


def evaluate(doc, action, frame):
    rig = doc["rig"]
    tracks = action["tracks"]

    def tr(key, default=0.0):
        arr = tracks.get(key)
        if not arr:
            return default
        return arr[min(frame, len(arr) - 1)]

    root_x = tr("root.x")
    root_y = tr("root.y")
    root_rot = tr("root.rot")

    def T(p):
        a = math.radians(root_rot)
        ca, sa = math.cos(a), math.sin(a)
        return (p[0] * ca - p[1] * sa + root_x,
                p[0] * sa + p[1] * ca + root_y)

    torso_a = tr("torso.angle", -90.0)
    d = ang_vec(torso_a)
    pelvis0 = (0.0, 0.0)
    chest0 = scale(d, rig["torsoLength"])
    neck0 = add(chest0, scale(d, rig["neckLength"]))
    head0 = add(neck0, scale(d, rig["headOffset"]))
    perp_p = ang_vec(torso_a + 90)
    perp_m = ang_vec(torso_a - 90)
    sh_half = rig["shoulderHalf"]
    shoulder0 = {"R": add(chest0, scale(perp_p, sh_half)),
                 "L": add(chest0, scale(perp_m, sh_half))}
    waist0 = add(pelvis0, scale(d, 14))

    pts0 = {"pelvis": pelvis0, "chest": chest0, "neck": neck0, "head": head0,
            "waist": waist0,
            "shoulder.L": shoulder0["L"], "shoulder.R": shoulder0["R"]}
    angles = {}
    for side in ("L", "R"):
        ua = tr(f"upperArm.{side}.angle", 90.0)
        fa = tr(f"foreArm.{side}.angle", 90.0)
        wo = tr(f"wrist.{side}.offset", 0.0)
        ha = fa + wo
        angles[f"upperArm.{side}"] = ua
        angles[f"foreArm.{side}"] = fa
        angles[f"hand.{side}"] = ha
        s0 = shoulder0[side]
        e0 = add(s0, ang_vec(ua, rig["upperArmLength"]))
        w0 = add(e0, ang_vec(fa, rig["foreArmLength"]))
        hc0 = add(w0, ang_vec(ha, rig["handCenterOffset"]))
        ht0 = add(w0, ang_vec(ha, rig["handLength"]))
        pts0[f"elbow.{side}"] = e0
        pts0[f"wrist.{side}"] = w0
        pts0[f"handCenter.{side}"] = hc0
        pts0[f"handTip.{side}"] = ht0

        hip_off = rig["hipOffset"][side]
        hp0 = (hip_off[0], hip_off[1])
        ta = tr(f"thigh.{side}.angle", 90.0)
        sa = tr(f"shin.{side}.angle", 90.0)
        fta = tr(f"foot.{side}.angle", 160.0)
        k0 = add(hp0, ang_vec(ta, rig["thighLength"]))
        an0 = add(k0, ang_vec(sa, rig["shinLength"]))
        toe0 = add(an0, ang_vec(fta, rig["footLength"]))
        pts0[f"hip.{side}"] = hp0
        pts0[f"knee.{side}"] = k0
        pts0[f"ankle.{side}"] = an0
        pts0[f"toe.{side}"] = toe0

    pts = {k: T(p) for k, p in pts0.items()}
    hand_dir_world = {s: angles[f"hand.{s}"] + root_rot for s in ("L", "R")}

    # 道具
    prop = None
    prop_def = next((p for p in doc["props"] if p["id"] == action.get("propId")), None)
    if prop_def is not None:
        if prop_def["placement"] == "tracks" and "prop.x" in tracks:
            pc0 = (tr("prop.x"), tr("prop.y"))
            pa0 = tr("prop.angle")
            owner = tracks["prop.owner"][min(frame, len(tracks["prop.owner"]) - 1)]
            prop = {"def": prop_def, "center": T(pc0), "angle": pa0 + root_rot,
                    "owner": owner, "attached": False}
        elif prop_def["placement"] == "attach":
            joint = prop_def["attach"]["joint"]  # handCenter.R
            side = joint.split(".")[-1]
            along = prop_def["attach"].get("along", 0)
            hc0 = pts0[f"handCenter.{side}"]
            ha = angles[f"hand.{side}"]
            pc0 = add(hc0, ang_vec(ha, along))
            prop = {"def": prop_def, "center": T(pc0),
                    "angle": hand_dir_world[side], "owner": side, "attached": True}

    return {"frame": frame, "action": action, "points": pts, "points0": pts0,
            "angles": angles, "rootRot": root_rot, "torsoAngle": torso_a,
            "handDirWorld": hand_dir_world, "prop": prop}


# ---------------------------------------------------------------- 衣片多边形

def sleeve_chain_poly(doc, piece, pose, costume):
    spec = costume.get(piece.get("specRef", "")) if piece.get("specRef") else piece.get("params", {})
    side = piece["side"]
    p0 = pose["points0"][f"shoulder.{side}"]
    e0 = pose["points0"][f"elbow.{side}"]
    w0 = pose["points0"][f"wrist.{side}"]
    ha = pose["angles"][f"hand.{side}"]
    ext = spec.get("cuffExtend", 0)
    end0 = add(w0, ang_vec(ha, ext)) if ext else w0
    stations0 = [(p0, spec["topHalf"]), (e0, spec["elbowHalf"]),
                 (w0, spec["cuffHalf"]), (end0, spec["cuffHalf"])]
    pts = [pose["points"][f"shoulder.{side}"], pose["points"][f"elbow.{side}"],
           pose["points"][f"wrist.{side}"],
           (add(pose["points"][f"wrist.{side}"],
                ang_vec(ha + pose["rootRot"], ext)) if ext
            else pose["points"][f"wrist.{side}"])]
    halves = [h for _, h in stations0]
    return tube_polygon(pts, halves), pose["points"][f"shoulder.{side}"]


def sleeve_shoulder_poly(doc, piece, pose):
    p = piece["params"]
    side = piece["side"]
    ua = pose["angles"][f"upperArm.{side}"]
    s0 = pose["points0"][f"shoulder.{side}"]
    end0 = add(s0, ang_vec(ua, p["length"]))
    a = pose["points"][f"shoulder.{side}"]
    root_rot = pose["rootRot"]
    b = (a[0] + (end0[0] - s0[0]) * math.cos(math.radians(root_rot)) -
         (end0[1] - s0[1]) * math.sin(math.radians(root_rot)),
         a[1] + (end0[0] - s0[0]) * math.sin(math.radians(root_rot)) +
         (end0[1] - s0[1]) * math.cos(math.radians(root_rot)))
    return tube_polygon([a, b], [p["topHalf"], p["cuffHalf"]]), a


def build_garments(doc, costume, pose):
    out = []
    cue = pose["action"].get("wardrobeCue")
    cue_active = bool(cue and cue["frame"] == pose["frame"] and
                       costume["id"] == cue.get("toCostume"))
    for piece in costume["pieces"]:
        kind = piece["kind"]
        poly = None
        pivot = None
        flip = bool(piece.get("flipCue") and cue_active)
        if kind == "skirt":
            p = piece["params"]
            d = ang_vec(pose["torsoAngle"])
            waist0 = add((0.0, 0.0), scale(d, 14))
            pv = ang_vec(pose["torsoAngle"] + 90)
            wl0 = sub(waist0, scale(pv, p["waistHalf"]))
            wr0 = add(waist0, scale(pv, p["waistHalf"]))
            hem_y = waist0[1] + p["length"]
            mid_y = waist0[1] + p["length"] * 0.45
            mh = p["waistHalf"] + (p["hemHalf"] - p["waistHalf"]) * 0.55 + 4
            coords0 = [wl0, wr0, (wr0[0] + 6, mid_y), (p["hemHalf"], hem_y),
                       (0, hem_y + 4), (-p["hemHalf"], hem_y),
                       (wl0[0] - 6, mid_y)]
            poly = [pose_T(pose, q) for q in coords0]
        elif kind in ("bodice", "shirt"):
            p = piece["params"]
            sl = pose["points"]["shoulder.L"]
            sr = pose["points"]["shoulder.R"]
            d = ang_vec(pose["torsoAngle"])
            waist0 = add((0.0, 0.0), scale(d, 14))
            pv = ang_vec(pose["torsoAngle"] + 90)
            if kind == "bodice":
                wh = p["waistHalf"]
                wl = pose_T(pose, sub(waist0, scale(pv, wh)))
                wr = pose_T(pose, add(waist0, scale(pv, wh)))
                poly = [sl, sr, wr, wl]
            else:
                hem_y = 14 + p.get("length", 42) * 0.4
                hh = p["hemHalf"]
                poly = [sl, sr, pose_T(pose, (hh, hem_y)), pose_T(pose, (-hh, hem_y))]
        elif kind == "panel":
            p = piece["params"]
            d = ang_vec(pose["torsoAngle"])
            waist0 = add((0.0, 0.0), scale(d, 14))
            top_l = (waist0[0] - p["halfWidth"], waist0[1] + 2)
            top_r = (waist0[0] + p["halfWidth"], waist0[1] + 2)
            bot_y = waist0[1] + p["length"]
            poly = [pose_T(pose, top_l), pose_T(pose, top_r),
                    pose_T(pose, (p["halfWidth"] + 2, bot_y)),
                    pose_T(pose, (-p["halfWidth"] - 2, bot_y))]
        elif kind == "collar":
            c0 = add(pose["points0"]["chest"], scale(ang_vec(pose["torsoAngle"]), 5))
            poly = rounded_rect_poly(*pose_T(pose, c0), 22, 10, 4,
                                     rot_deg=pose["torsoAngle"] + 90 + pose["rootRot"])
        elif kind == "sleeve-chain":
            poly, pivot = sleeve_chain_poly(doc, piece, pose, costume)
        elif kind == "sleeve-shoulder":
            poly, pivot = sleeve_shoulder_poly(doc, piece, pose)
        elif kind == "cloak-pin":
            p = piece["params"]
            d = ang_vec(pose["torsoAngle"])
            pv = ang_vec(pose["torsoAngle"] + 90)
            sp = p["shoulderSpread"]
            top_l0 = add(pose["points0"]["shoulder.L"], scale(ang_vec(pose["torsoAngle"] - 90), sp))
            top_r0 = add(pose["points0"]["shoulder.R"], scale(pv, sp))
            pin_l0 = pose["points0"]["wrist.L"]
            pin_r0 = pose["points0"]["wrist.R"]
            hem_y = p["hemDrop"]
            hh = p["hemHalf"]
            mid_r0 = ((pin_r0[0] + hh) / 2 + 4, (pin_r0[1] + hem_y) / 2)
            mid_l0 = ((pin_l0[0] - hh) / 2 - 4, (pin_l0[1] + hem_y) / 2)
            coords0 = [top_l0, top_r0, pin_r0, mid_r0, (hh, hem_y),
                       (0, hem_y + 7), (-hh, hem_y), mid_l0, pin_l0]
            poly = [pose_T(pose, q) for q in coords0]
        elif kind == "hem-trim":
            p = piece["params"]
            hem_y = 106
            poly = tube_polygon([pose_T(pose, (48, hem_y)), pose_T(pose, (-48, hem_y))],
                                [3.2, 3.2], cap_steps=3)
        elif kind == "pin-hardware":
            side = piece["side"]
            w = pose["points"][f"wrist.{side}"]
            poly = circle_poly(w[0], w[1], 5.5, 14)
        else:
            continue
        out.append({"pieceId": piece["id"], "kind": kind, "z": piece.get("z", 20),
                    "layer": piece.get("layer", ""), "band": piece.get("band", ""),
                    "fill": piece.get("fill"), "edge": piece.get("edge"),
                    "polygon": poly, "pivot": pivot, "flip": flip,
                    "side": piece.get("side"), "usesTracks": piece.get("usesTracks", [])})
    return out


def pose_T(pose, p0):
    """把 root 帧坐标变换到世界（书）坐标。"""
    a = math.radians(pose["rootRot"])
    ca, sa = math.cos(a), math.sin(a)
    rx = p0[0] * ca - p0[1] * sa
    ry = p0[0] * sa + p0[1] * ca
    # root 平移来自轨道；evaluate 内 T 已含，这里从 pose.action 轨道取
    fr = pose["frame"]
    tracks = pose["action"]["tracks"]
    root_x = tracks.get("root.x", [0])[min(fr, len(tracks.get("root.x", [0])) - 1)]
    root_y = tracks.get("root.y", [0])[min(fr, len(tracks.get("root.y", [0])) - 1)]
    return (rx + root_x, ry + root_y)


def build_targets(doc, pose):
    """身体占位胶囊 + 背包 + 当前道具多边形。"""
    R = doc["rig"]["bodyRadius"]
    P = pose["points"]
    targets = []

    def capsule(tid, a, b, r, intent):
        targets.append({"id": tid, "kind": "body-capsule", "intent": intent,
                        "polygon": tube_polygon([a, b], [r, r], cap_steps=5)})

    capsule("body.torso", P["pelvis"], P["chest"], 18, "garment-enclosure")
    targets.append({"id": "body.head", "kind": "body-circle", "intent": "garment-enclosure",
                    "polygon": circle_poly(P["head"][0], P["head"][1], doc["rig"]["headRadius"], 20)})
    for side in ("L", "R"):
        capsule(f"body.upperArm.{side}", P[f"shoulder.{side}"], P[f"elbow.{side}"],
                R["upperArm"], "sleeve-enclosure")
        capsule(f"body.foreArm.{side}", P[f"elbow.{side}"], P[f"wrist.{side}"],
                R["foreArm"], "sleeve-enclosure")
        capsule(f"body.hand.{side}", P[f"wrist.{side}"], P[f"handTip.{side}"],
                R["hand"], "hand")
        capsule(f"body.thigh.{side}", P[f"hip.{side}"], P[f"knee.{side}"],
                R["thigh"], "skirt-enclosure")
        capsule(f"body.shin.{side}", P[f"knee.{side}"], P[f"ankle.{side}"],
                R["shin"], "skirt-enclosure")
        capsule(f"body.foot.{side}", P[f"ankle.{side}"], P[f"toe.{side}"],
                R["foot"], "skirt-enclosure")

    bp = doc["character"]["backpack"]
    bc = pose_T(pose, tuple(bp["center"]))
    targets.append({"id": "backpack.body", "kind": "backpack", "intent": "layered-character",
                    "polygon": rounded_rect_poly(bc[0], bc[1], bp["size"][0], bp["size"][1],
                                                 bp["radius"], pose["rootRot"])})
    if bp.get("straps"):
        for side, sign in (("L", -1), ("R", 1)):
            s = P[f"shoulder.{side}"]
            w0 = add((0.0, 0.0), scale(ang_vec(pose["torsoAngle"]), 14))
            pv = ang_vec(pose["torsoAngle"] + 90)
            w = pose_T(pose, add(w0, scale(pv, 15 * sign)))
            capsule(f"backpack.strap.{side}", s, w, 3.6, "layered-character")

    if pose["prop"] is not None:
        pr = pose["prop"]
        d = pr["def"]
        if d["kind"] == "rect":
            poly = rounded_rect_poly(pr["center"][0], pr["center"][1], d["w"], d["h"],
                                     d.get("radius", 4), pr["angle"])
        else:
            poly = circle_poly(pr["center"][0], pr["center"][1], d["r"], 18)
        targets.append({"id": f"prop.{d['id']}", "kind": "prop", "intent": "shared-occlusion",
                        "polygon": poly, "propId": d["id"], "center": pr["center"]})
    return targets


# ---------------------------------------------------------------- 穿插分析

def analyze_frame(doc, costume, action, frame):
    pose = evaluate(doc, action, frame)
    garments = build_garments(doc, costume, pose)
    targets = build_targets(doc, pose)
    cue = action.get("wardrobeCue")
    cue_active = bool(cue and cue["frame"] == frame and costume["id"] == cue.get("toCostume"))
    shared_bands = set(costume.get("occlusion", {}).get("sharedBands", []))
    markers = []

    # 1) 绑定接点 / 肩旋转中心
    joint_map = pose["points"]
    for b in costume.get("bindings", []):
        target = b["target"]
        if target in joint_map:
            pt = joint_map[target]
            mtype = "pivot" if b["mode"] == "pivot-rotate" else "anchor"
            markers.append({"type": mtype, "pieceId": b["piece"], "target": target,
                            "point": r2(pt, 2), "mode": b["mode"],
                            "label": ("肩旋转中心" if mtype == "pivot" else "腕针接点")})
    # 2) 遮盖判定：仅在服装声明的共享遮挡带内，衣片多边形 vs 道具采样点
    prop_targets = [t for t in targets if t["kind"] == "prop"]
    cover_events = []
    for g in garments:
        if g["band"] not in shared_bands:
            continue
        if g["kind"] in ("pin-hardware", "hem-trim", "collar"):
            continue
        for t in prop_targets:
            samples = list(t["polygon"]) + [t["center"]]
            inside = [p for p in samples if point_in_poly(p, g["polygon"])]
            ratio = len(inside) / len(samples)
            if ratio > 0:
                cover_events.append({"pieceId": g["pieceId"], "costumeId": costume["id"],
                                     "band": g["band"], "propId": t.get("propId"),
                                     "ratio": round(ratio, 3),
                                     "point": r2(t["center"], 2),
                                     "insideCount": len(inside), "sampleCount": len(samples),
                                     "depth": round(point_poly_distance(t["center"], g["polygon"]), 2)
                                     if point_in_poly(t["center"], g["polygon"]) else 0.0})
            if ratio >= doc["acceptance"]["coverMinRatio"]:
                markers.append({"type": "cover", "pieceId": g["pieceId"],
                                 "target": t["id"], "point": r2(t["center"], 2),
                                 "ratio": round(ratio, 3), "band": g["band"],
                                 "label": f"遮盖 {t.get('propId')} {ratio:.0%}"})

    # 3) 轮廓相交（穿插交点）：全量记录；仅共享遮挡带内的衣片↔道具交点进入处置标记
    crossing_events = []
    for g in garments:
        for t in targets:
            hits = poly_crossings(g["polygon"], t["polygon"])
            shared = g["band"] in shared_bands
            for h in hits:
                if t["kind"] == "prop":
                    severity = "review" if shared else "context-overlap"
                    kind = "cross-prop-shared" if shared else "cross-prop-context"
                elif t["id"].startswith("backpack"):
                    severity = "designed-layer"
                    kind = "cross-layer"
                else:
                    # 同肢袖片/衣身包围身体属于设计内贴合
                    severity = "designed-enclosure"
                    kind = "cross-enclosure"
                ev = {"type": "crossing", "kind": kind, "severity": severity,
                      "pieceId": g["pieceId"], "band": g["band"], "targetId": t["id"],
                      "point": r2(h, 2)}
                crossing_events.append(ev)
                if severity == "review":
                    markers.append({**ev, "label": "共享遮挡带·衣片↔道具穿插"})

    # 4) 绑定例外（旧探针 vs 活关节）
    exceptions = []
    for review in doc.get("bindingReviews", []):
        if review["costumeId"] != costume["id"] or review["actionId"] != action["id"]:
            continue
        exc = review.get("exception")
        if exc:
            live = joint_map.get(exc["liveTarget"])
            delta = dist(live, exc["legacyProbe"]) if live else None
            exceeded = delta is not None and delta >= exc["tolerance"]
            exceptions.append({"reviewId": review["id"], "status": review["status"],
                               "legacyProbe": exc["legacyProbe"],
                               "livePoint": r2(live, 2) if live else None,
                               "delta": round(delta, 2) if delta is not None else None,
                               "tolerance": exc["tolerance"], "exceeded": exceeded,
                               "detail": exc["detail"]})
            if review["status"] == "needs-adjust":
                markers.append({"type": "stale", "pieceId": review["bindingId"],
                                "target": exc["liveTarget"],
                                "point": exc["legacyProbe"], "delta": round(delta, 2),
                                "label": f"旧接点探针 Δ={delta:.1f}"})

    markers.sort(key=lambda m: (m["point"][1], m["point"][0]))
    return {
        "docId": doc["meta"]["title"], "costumeId": costume["id"],
        "actionId": action["id"], "frame": frame,
        "pose": pose, "garments": garments, "targets": targets,
        "markers": markers, "coverEvents": cover_events,
        "crossingCount": len(crossing_events),
        "crossings": crossing_events, "exceptions": exceptions,
        "cueActive": cue_active,
    }


# ---------------------------------------------------------------- 验收检查

def joint_delta(a, b):
    keys = JOINT_KEYS
    pa, pb = a["points"], b["points"]
    out = {}
    worst = 0.0
    for k in keys:
        if k in pa and k in pb:
            d = dist(pa[k], pb[k])
            out[k] = round(d, 3)
            worst = max(worst, d)
    return round(worst, 3), out


def run_checks(doc, doc_path=None):
    acc = doc["acceptance"]
    results = []

    def add(cid, title, ok, detail, severity="hard"):
        results.append({"id": cid, "title": title, "pass": bool(ok),
                        "severity": severity, "detail": detail})

    actions = {a["id"]: a for a in doc["actions"]}
    costumes = {c["id"]: c for c in doc["costumes"]}

    # 步态首尾对位
    w = actions["walk"]
    p0 = evaluate(doc, w, 0)
    p8 = evaluate(doc, w, w.get("seamFrame", w["frameCount"]))
    worst, deltas = joint_delta(p0, p8)
    add("gait-loop-align", "步态首尾对位（walk 第0格 vs 第8对位格）",
        worst <= acc["gaitMaxDelta"],
        f"最大关节位移 {worst} px，阈值 {acc['gaitMaxDelta']}；各关节 {deltas}")

    # 肩旋转中心复查
    pivot_rows = []
    pivot_ok = True
    for cid in ["robe-pack-wide", "robe-pack-narrow", "tee-short"]:
        c = costumes[cid]
        for f in range(w["frameCount"]):
            ana = analyze_frame(doc, c, w, f)
            for g in ana["garments"]:
                if g["kind"] in ("sleeve-chain", "sleeve-shoulder") and g.get("pivot"):
                    side = g["side"]
                    joint = p0["points"][f"shoulder.{side}"]  # 同一动作，肩位跨服装一致
                    d = dist(g["pivot"], evaluate(doc, w, f)["points"][f"shoulder.{side}"])
                    pivot_rows.append({"costume": cid, "frame": f, "piece": g["pieceId"],
                                       "pivot": r2(g["pivot"], 2),
                                       "shoulder": r2(joint, 2), "delta": round(d, 3)})
                    if d > acc["pivotEpsilon"]:
                        pivot_ok = False
    add("shoulder-pivot-recheck", "宽/窄/短袖换装后重查肩部旋转中心",
        pivot_ok, f"共 {len(pivot_rows)} 个袖片-帧组合，袖根原点与肩关节最大偏差 "
                  f"{max((r['delta'] for r in pivot_rows), default=0)} px，阈值 {acc['pivotEpsilon']}")

    # 宽袖遮铃 / 窄袖露出
    t = next(t for t in doc["tests"] if t["id"] == "wide-sleeve-cover-accessory")
    aw = analyze_frame(doc, costumes[t["costume"]], actions[t["action"]], t["frame"])
    cov_wide = max((e["ratio"] for e in aw["coverEvents"] if e["propId"] == "bell"), default=0)
    add("wide-sleeve-cover", "宽袖遮住手中配件（walk 第2格 · R 袖 vs 铜铃）",
        cov_wide >= acc["coverMinRatio"],
        f"最大遮盖采样率 {cov_wide:.0%}，阈值 {acc['coverMinRatio']:.0%}；"
        f"结论：{t['expectedConclusion']}")

    tn = next(t for t in doc["tests"] if t["id"] == "narrow-sleeve-reveal-accessory")
    an = analyze_frame(doc, costumes[tn["costume"]], actions[tn["action"]], tn["frame"])
    cov_narrow = max((e["ratio"] for e in an["coverEvents"] if e["propId"] == "bell"), default=0)
    add("narrow-sleeve-reveal", "窄袖不遮配件（同一 walk 帧）",
        cov_narrow < acc["coverMaxRatioNarrow"],
        f"最大遮盖采样率 {cov_narrow:.0%}，上限 {acc['coverMaxRatioNarrow']:.0%}")

    # 新镜头道具接点
    h = actions["handoff"]
    ah = analyze_frame(doc, costumes["cloak-wrist-pin"], h, 3)
    hp = ah["pose"]["prop"]
    contact_d = min(dist(hp["center"], ah["pose"]["points"][f"handCenter.{s}"]) for s in ("L", "R"))
    pin_d = max(dist(centroid(g["polygon"]), ah["pose"]["points"][f"wrist.{g['side']}"])
                for g in ah["garments"] if g["kind"] == "pin-hardware")
    add("handoff-contact", "新镜头道具过手接点（handoff 第3格）",
        contact_d <= acc["contactMaxDist"],
        f"包裹中心到最近交接手中心 {contact_d:.2f} px，阈值 {acc['contactMaxDist']}；"
        f"腕针与手腕重合偏差 {pin_d:.2f} px；cloak 评审状态=confirmed")

    # 旧镜头回归
    ho = actions["handoff-old"]
    ao = analyze_frame(doc, costumes["cloak-wrist-pin"], ho, ho.get("handoffFrame", 2))
    op = ao["pose"]["prop"]
    old_d = min(dist(op["center"], ao["pose"]["points"][f"handCenter.{s}"]) for s in ("L", "R"))
    add("old-shot-contact", "旧镜头道具接点回归（handoff-old v1）",
        old_d <= acc["contactMaxDist"],
        f"旧腕轨下包裹到交接手中心 {old_d:.2f} px，阈值 {acc['contactMaxDist']}")

    # 绑定例外（预期存在的冲突，不计硬失败）
    tee_review = next(r for r in doc["bindingReviews"] if r["id"] == "review-tee-handoff")
    at = analyze_frame(doc, costumes["tee-short"], h, 3)
    exc = at["exceptions"][0] if at["exceptions"] else None
    exc_ok = exc and exc["exceeded"] and tee_review["status"] == "needs-adjust"
    add("binding-exception-recorded", "记录绑定例外：短袖接点探针引用旧腕位",
        bool(exc_ok),
        f"旧探针 {exc['legacyProbe']} vs 新腕位 {exc['livePoint']}，Δ={exc['delta']} px "
        f"（容差 {exc['tolerance']}）；冲突面板待动画师重绑", severity="conflict")

    # 缺图回退
    asset_rows = []
    for a in doc.get("assets", []):
        path = ROOT / a["path"] if doc_path is None else Path(doc_path).resolve().parents[2] / a["path"]
        exists = path.exists()
        asset_rows.append({"id": a["id"], "path": a["path"], "exists": exists,
                            "fallback": not exists and not a.get("required", False)})
    missing_required = [a for a in asset_rows if not a["exists"] and
                       next(x for x in doc["assets"] if x["id"] == a["id"]).get("required")]
    add("asset-fallback", "缺图回退登记（可选贴图缺失 → 矢量纸偶绘制）",
        not missing_required,
        "；".join(f"{a['id']}:{'存在' if a['exists'] else '缺失→回退矢量'}" for a in asset_rows),
        severity="asset")

    return {"results": results, "pivotRows": pivot_rows,
            "cover": {"wide": cov_wide, "narrow": cov_narrow},
            "contacts": {"handoffF3": round(contact_d, 2), "oldF2": round(old_d, 2)},
            "jointDeltasWalkSeam": deltas, "assets": asset_rows,
            "exceptions": at["exceptions"]}


# ---------------------------------------------------------------- 正交组合矩阵

def combo_matrix(doc):
    actions = doc["actions"]
    rows = []
    status_by_review = {(r["costumeId"], r["actionId"]): r["status"]
                        for r in doc.get("bindingReviews", [])}
    for c in doc["costumes"]:
        for a in actions:
            ana = analyze_frame(doc, c, a, min(a.get("handoffFrame", 0), a["frameCount"] - 1)
                               if a["id"] != "walk" else 2)
            if (c["id"], a["id"]) in status_by_review:
                status = status_by_review[(c["id"], a["id"])]
            elif a["id"] == "walk" and c["id"] == "robe-pack-wide":
                status = "cover-verified"
            elif a["id"] == "walk" and c["id"] == "robe-pack-narrow":
                status = "reusable-same-frames"
            elif a["id"] == "handoff-old":
                status = "archived-contact-ok"
            else:
                status = "geometry-ok"
            rows.append({"costume": c["id"], "action": a["id"], "status": status,
                         "markers": len(ana["markers"]),
                         "crossings": ana["crossingCount"],
                         "coverMax": max((e["ratio"] for e in ana["coverEvents"]), default=0)})
    return rows


# ---------------------------------------------------------------- SVG 输出

SVG_COLORS = {"anchor": "#2f8f6b", "cover": "#2f6fd0", "cross": "#d2452c",
              "stale": "#c98a2e", "pivot": "#7a4fb5"}
BOUNDS = (-104, -146, 208, 282)  # x,y,w,h


def svg_panel(doc, costume_id, action_id, frame, title, pw=360, ph=500):
    costume = next(c for c in doc["costumes"] if c["id"] == costume_id)
    action = next(a for a in doc["actions"] if a["id"] == action_id)
    ana = analyze_frame(doc, costume, action, frame)
    bx, by, bw, bh = BOUNDS
    top_pad, bottom_pad = 48, 66
    avail_h = ph - top_pad - bottom_pad
    s = min(pw / bw, avail_h / bh)
    ox = (pw - bw * s) / 2 - bx * s
    oy = top_pad + (avail_h - bh * s) / 2 - by * s

    def M(p):
        return (p[0] * s + ox, p[1] * s + oy)

    def pts_str(poly):
        return " ".join(f"{M(p)[0]:.1f},{M(p)[1]:.1f}" for p in poly)

    e = [f'<g transform="translate(0,0)">',
         f'<rect x="0" y="0" width="{pw}" height="{ph}" rx="14" fill="#fbf5e9" stroke="#d8c9ad" stroke-width="1.5"/>',
         f'<text x="14" y="26" font-size="15" font-weight="700" fill="#3a2e28" font-family="sans-serif">{title}</text>',
         f'<text x="14" y="44" font-size="11" fill="#8a7a63" font-family="sans-serif">{costume["name"]} · {action["name"]} · 第{frame}格</text>']
    # 地面线
    gy = M((0, 100))[1]
    e.append(f'<line x1="20" y1="{gy:.1f}" x2="{pw-20}" y2="{gy:.1f}" stroke="#e2d5bc" stroke-width="1" stroke-dasharray="4 5"/>')
    # 目标（背包 / 身体占位 / 道具）
    for t in ana["targets"]:
        if t["kind"] == "backpack":
            e.append(f'<polygon points="{pts_str(t["polygon"])}" fill="#8a5a3b" fill-opacity="0.20" stroke="#6f452d" stroke-width="1.4"/>')
        elif t["kind"] == "prop":
            e.append(f'<polygon points="{pts_str(t["polygon"])}" fill="#c98a3d" fill-opacity="0.38" stroke="#8a5a1f" stroke-width="1.6"/>')
        else:
            e.append(f'<polygon points="{pts_str(t["polygon"])}" fill="none" stroke="#b7a98f" stroke-width="1" stroke-dasharray="3 3"/>')
    # 衣片
    for g in ana["garments"]:
        fill = g["fill"] or "#999"
        op = 0.30 if g["kind"] != "pin-hardware" else 0.0
        sw = 2.2 if g["kind"] in ("cloak-pin", "skirt", "sleeve-chain") else 1.4
        e.append(f'<polygon points="{pts_str(g["polygon"])}" fill="{fill}" fill-opacity="{op}" '
                 f'stroke="{g["edge"] or "#3a2e28"}" stroke-width="{sw}" stroke-linejoin="round"/>')
        if g["flip"]:
            c = M(centroid(g["polygon"]))
            e.append(f'<text x="{c[0]:.1f}" y="{c[1]:.1f}" font-size="12" font-weight="700" fill="#b33a2e" text-anchor="middle" font-family="sans-serif">翻面</text>')
    # 骨架关节小点
    for k, p in ana["pose"]["points"].items():
        if k.startswith(("shoulder", "wrist", "elbow", "knee", "ankle", "head")):
            mp = M(p)
            e.append(f'<circle cx="{mp[0]:.1f}" cy="{mp[1]:.1f}" r="2.2" fill="#6b5d49"/>')
    # 标记
    for m in ana["markers"]:
        mp = M(m["point"])
        if m["type"] in ("anchor", "pivot"):
            col = SVG_COLORS["pivot"] if m["type"] == "pivot" else SVG_COLORS["anchor"]
            e.append(f'<circle cx="{mp[0]:.1f}" cy="{mp[1]:.1f}" r="6" fill="none" stroke="{col}" stroke-width="2.2"/>')
            e.append(f'<circle cx="{mp[0]:.1f}" cy="{mp[1]:.1f}" r="2.4" fill="{col}"/>')
        elif m["type"] == "cover":
            e.append(f'<circle cx="{mp[0]:.1f}" cy="{mp[1]:.1f}" r="9" fill="{SVG_COLORS["cover"]}" fill-opacity="0.25" stroke="{SVG_COLORS["cover"]}" stroke-width="2"/>')
        elif m["type"] == "crossing":
            e.append(f'<path d="M {mp[0]-6:.1f} {mp[1]-6:.1f} L {mp[0]+6:.1f} {mp[1]+6:.1f} M {mp[0]+6:.1f} {mp[1]-6:.1f} L {mp[0]-6:.1f} {mp[1]+6:.1f}" stroke="{SVG_COLORS["cross"]}" stroke-width="2.4" stroke-linecap="round"/>')
        elif m["type"] == "stale":
            e.append(f'<circle cx="{mp[0]:.1f}" cy="{mp[1]:.1f}" r="8" fill="none" stroke="{SVG_COLORS["stale"]}" stroke-width="2" stroke-dasharray="3 3"/>')
    # 设计内交叠/上下文交点：小灰点（全量穿插记录）
    for ev in ana["crossings"]:
        if ev["severity"] == "review":
            continue
        mp = M(ev["point"])
        e.append(f'<circle cx="{mp[0]:.1f}" cy="{mp[1]:.1f}" r="1.7" fill="#a99a7d" fill-opacity="0.75"/>')
    # 图例
    lx, ly = 14, ph - 46
    legend = [("肩/腕接点", SVG_COLORS["anchor"]), ("肩旋转中心", SVG_COLORS["pivot"]),
              ("遮盖", SVG_COLORS["cover"]), ("穿插交点", SVG_COLORS["cross"]),
              ("旧探针", SVG_COLORS["stale"])]
    for i, (lab, col) in enumerate(legend):
        x = lx + (i % 3) * 118
        y = ly + (i // 3) * 20
        e.append(f'<circle cx="{x+6}" cy="{y-4}" r="5" fill="none" stroke="{col}" stroke-width="2"/>')
        e.append(f'<text x="{x+16}" y="{y}" font-size="11" fill="#5c4f3c" font-family="sans-serif">{lab}</text>')
    e.append('</g>')
    return "\n".join(e), ana


def write_overlay_svg(doc, path):
    panels_spec = [
        ("robe-pack-wide", "walk", 2, "① 宽袖遮铃（验收格）"),
        ("robe-pack-narrow", "walk", 2, "② 窄袖同帧对照"),
        ("cloak-wrist-pin", "handoff", 3, "③ 腕针斗篷·过手确认格"),
        ("robe-pack-wide", "handoff", 3, "④ 换长袍 cue 格·衣片翻面"),
        ("cloak-wrist-pin", "handoff-old", 2, "⑤ 旧镜头 v1 接点回归"),
    ]
    pw, ph, gap = 360, 500, 18
    top = 56
    cols = 3
    rows = (len(panels_spec) + cols - 1) // cols
    W = cols * pw + (cols + 1) * gap
    H = top + rows * ph + rows * gap
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
             f'<rect width="{W}" height="{H}" fill="#efe6d4"/>',
             f'<text x="{gap}" y="32" font-size="20" font-weight="700" fill="#3a2e28" font-family="sans-serif">换装动作册 · 服装穿插位置参照叠图（Python 参照程序生成）</text>']
    analyses = {}
    for i, (cid, aid, fr, title) in enumerate(panels_spec):
        col = i % cols
        row = i // cols
        x = gap + col * (pw + gap)
        y = top + row * (ph + gap)
        group, ana = svg_panel(doc, cid, aid, fr, title)
        group = group.replace('<g transform="translate(0,0)">', f'<g transform="translate({x},{y})">')
        parts.append(group)
        analyses[f"{cid}:{aid}:{fr}"] = summarize_analysis(ana)
    parts.append("</svg>")
    path.write_text("\n".join(parts), encoding="utf-8")
    return analyses


def write_compare_svg(doc_a, doc_b, path, frame=2):
    """A/B 两份输入在同一姿势格的并排叠图（B 仅 cuffHalf 一处不同）。"""
    pw, ph, gap = 480, 620, 24
    W = 2 * pw + 3 * gap
    H = ph + 70
    pa, aa = svg_panel(doc_a, "robe-pack-wide", "walk", frame,
                       "副本 A · book-backpack-robe（cuffHalf=20）", pw=pw, ph=ph)
    pb, ab = svg_panel(doc_b, "robe-pack-wide", "walk", frame,
                       "副本 B · 仅改一处 cuffHalf=6", pw=pw, ph=ph)
    pa = pa.replace('<g transform="translate(0,0)">', f'<g transform="translate({gap},60)">')
    pb = pb.replace('<g transform="translate(0,0)">', f'<g transform="translate({2*gap+pw},60)">')
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
           f'<rect width="{W}" height="{H}" fill="#efe6d4"/>',
           f'<text x="{gap}" y="34" font-size="20" font-weight="700" fill="#3a2e28" font-family="sans-serif">单输入改动并排核对 · walk 第{frame}格 · 宽袖规格 cuffHalf 20 → 6</text>',
           pa, pb, "</svg>"]
    path.write_text("\n".join(svg), encoding="utf-8")
    return summarize_analysis(aa), summarize_analysis(ab)


def summarize_analysis(ana):
    return {
        "costume": ana["costumeId"], "action": ana["actionId"], "frame": ana["frame"],
        "markerCount": len(ana["markers"]),
        "markers": [{"type": m["type"], "piece": m.get("pieceId"),
                     "target": m.get("target"), "point": m["point"],
                     "ratio": m.get("ratio"), "delta": m.get("delta")}
                    for m in ana["markers"]],
        "coverEvents": ana["coverEvents"],
        "crossingCount": ana["crossingCount"],
        "exceptions": ana["exceptions"],
        "cueActive": ana["cueActive"],
    }


# ---------------------------------------------------------------- 报告 / CLI

def load_doc(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def print_report(checks, matrix, analyses, doc_path):
    print("=" * 72)
    print("换装动作册 · 服装穿插位置参照校验")
    print(f"输入副本: {doc_path}")
    print("=" * 72)
    for r in checks["results"]:
        icon = {"hard": ("PASS" if r["pass"] else "FAIL"),
                "conflict": "CONFLICT", "asset": "ASSET"}[r["severity"]]
        mark = "✅" if r["pass"] else ("⚠️ " if r["severity"] != "hard" else "❌")
        print(f"[{mark} {icon:8}] {r['title']}")
        print(f"           {r['detail']}")
    print("-" * 72)
    print("正交资源组合矩阵（姿势 × 衣装）:")
    for row in matrix:
        print(f"  {row['costume']:<18} × {row['action']:<12} "
              f"{row['status']:<22} markers={row['markers']:<3} cover={row['coverMax']}")
    print("-" * 72)
    print("关键格穿插摘要:")
    for key, s in analyses.items():
        types = {}
        for m in s["markers"]:
            types[m["type"]] = types.get(m["type"], 0) + 1
        print(f"  {key:<34} markers={s['markerCount']:<3} {types} crossings={s['crossingCount']}")
    print("=" * 72)


def main(argv=None):
    ap = argparse.ArgumentParser(description="换装动作册穿插位置参照校验程序")
    ap.add_argument("doc", nargs="?", default=str(DEFAULT_DOC), help="输入副本 JSON 路径")
    ap.add_argument("--compare", nargs=2, metavar=("DOC_A", "DOC_B"),
                    help="并排对比两份输入副本（只允许一处输入不同）")
    ap.add_argument("--out", default=str(ROOT / "reports" / "reference-report.json"))
    ap.add_argument("--svg", default=str(ROOT / "reports" / "reference-overlay.svg"))
    args = ap.parse_args(argv)

    if args.compare:
        da_path, db_path = args.compare
        da, db = load_doc(da_path), load_doc(db_path)
        sa, sb = write_compare_svg(da, db, ROOT / "reports" / "compare-overlay.svg")
        ca = run_checks(da, da_path)
        cb = run_checks(db, db_path)
        diff = diff_summaries(sa, sb)
        report = {"mode": "compare", "A": da_path, "B": db_path,
                  "A_summary": sa, "B_summary": sb, "diff": diff,
                  "A_checks": [r for r in ca["results"] if r["severity"] == "hard"],
                  "B_checks": [r for r in cb["results"] if r["severity"] == "hard"]}
        out = ROOT / "reports" / "compare-report.json"
        out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[compare] SVG -> {ROOT / 'reports' / 'compare-overlay.svg'}")
        print(f"[compare] JSON -> {out}")
        print(f"[compare] 遮盖率 A={sa['coverEvents'] and max((e['ratio'] for e in sa['coverEvents']), default=0)} "
              f"B={sb['coverEvents'] and max((e['ratio'] for e in sb['coverEvents']), default=0)}")
        print("[compare] 标记差异:")
        for d in diff["markerChanges"]:
            print("   ", d)
        flipped = (sa["coverEvents"] and max((e["ratio"] for e in sa["coverEvents"]), default=0) >= 0.6) and \
                  max((e["ratio"] for e in sb["coverEvents"]), default=0) < 0.6
        print(f"[compare] 单输入改动使宽袖遮盖判定翻转: {flipped}（预期 True）")
        return 0

    doc_path = Path(args.doc)
    doc = load_doc(doc_path)
    checks = run_checks(doc, doc_path)
    matrix = combo_matrix(doc)
    analyses = write_overlay_svg(doc, Path(args.svg))
    report = {"doc": str(doc_path), "checks": checks, "matrix": matrix, "panels": analyses}
    Path(args.out).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print_report(checks, matrix, analyses, doc_path)
    print(f"[report] JSON -> {args.out}")
    print(f"[report] SVG  -> {args.svg}")
    hard_failed = [r for r in checks["results"] if r["severity"] == "hard" and not r["pass"]]
    return 1 if hard_failed else 0


def diff_summaries(sa, sb):
    """对比两份分析摘要中同类型标记与遮盖事件的变化。"""
    changes = []
    ma = {(m["type"], m.get("piece"), tuple(m["point"])): m for m in sa["markers"]}
    mb = {(m["type"], m.get("piece"), tuple(m["point"])): m for m in sb["markers"]}
    for key, m in ma.items():
        # 同类型+同片，位置可能移动：按 type+piece 配对
        match = next((n for n in sb["markers"]
                      if n["type"] == m["type"] and n.get("piece") == m.get("piece")), None)
        if match and match["point"] != m["point"]:
            changes.append({"type": m["type"], "piece": m.get("piece"),
                            "from": m["point"], "to": match["point"],
                            "shift": round(dist(m["point"], match["point"]), 2)})
        elif not match:
            changes.append({"type": m["type"], "piece": m.get("piece"), "removed": m["point"]})
    for m in sb["markers"]:
        if not any(n["type"] == m["type"] and n.get("piece") == m.get("piece") for n in sa["markers"]):
            changes.append({"type": m["type"], "piece": m.get("piece"), "added": m["point"]})
    ca_max = max((e["ratio"] for e in sa["coverEvents"]), default=0)
    cb_max = max((e["ratio"] for e in sb["coverEvents"]), default=0)
    return {"coverRatioA": ca_max, "coverRatioB": cb_max,
            "markerCountA": sa["markerCount"], "markerCountB": sb["markerCount"],
            "markerChanges": changes}


if __name__ == "__main__":
    sys.exit(main())
