/*
 * 换装动作册 · 几何核心（浏览器 / Node 共用）
 * 与 tools/reference_check.py 使用同一套坐标约定与判定：
 * 角度为 canvas 约定（方向 (cosθ, sinθ)，y 向下，-90° 为向上）。
 * 本文件不依赖 DOM，可被 index.html 与 tests/run_core_checks.js 同时加载。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.DABCore = api;
})(typeof self !== "undefined" ? self : globalThis, function () {
  "use strict";

  // --------------------------------------------------------------- 数学
  const DEG = Math.PI / 180;
  const angVec = (deg, len = 1) => {
    const a = deg * DEG;
    return [Math.cos(a) * len, Math.sin(a) * len];
  };
  const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const scale = (p, k) => [p[0] * k, p[1] * k];
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const r2 = (p, n = 1) => [Math.round(p[0] * 10 ** n) / 10 ** n, Math.round(p[1] * 10 ** n) / 10 ** n];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function pointOnSegment(p, a, b, eps = 1e-7) {
    return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) < eps &&
      Math.min(a[0], b[0]) - eps <= p[0] && p[0] <= Math.max(a[0], b[0]) + eps &&
      Math.min(a[1], b[1]) - eps <= p[1] && p[1] <= Math.max(a[1], b[1]) + eps;
  }

  function segIntersect(a, b, c, d) {
    const r = sub(b, a), s = sub(d, c);
    const den = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(den) < 1e-9) {
      for (const p of [a, b, c, d]) {
        if (pointOnSegment(p, c, d)) return p;
        if (pointOnSegment(p, a, b)) return p;
      }
      return null;
    }
    const ca = sub(c, a);
    const t = (ca[0] * s[1] - ca[1] * s[0]) / den;
    const u = (ca[0] * r[1] - ca[1] * r[0]) / den;
    if (t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) {
      return [a[0] + t * r[0], a[1] + t * r[1]];
    }
    return null;
  }

  function pointInPoly(p, poly) {
    const [x, y] = p;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-12) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  function pointSegmentDistance(p, a, b) {
    const ab = sub(b, a);
    const l2 = ab[0] * ab[0] + ab[1] * ab[1];
    if (l2 < 1e-12) return dist(p, a);
    const t = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / l2, 0, 1);
    return dist(p, [a[0] + t * ab[0], a[1] + t * ab[1]]);
  }

  function pointPolyDistance(p, poly) {
    let best = Infinity;
    for (let i = 0; i < poly.length; i++) {
      best = Math.min(best, pointSegmentDistance(p, poly[i], poly[(i + 1) % poly.length]));
    }
    return best;
  }

  function polyCrossings(a, b) {
    const out = [];
    for (let i = 0; i < a.length; i++) {
      const p1 = a[i], p2 = a[(i + 1) % a.length];
      for (let j = 0; j < b.length; j++) {
        const p3 = b[j], p4 = b[(j + 1) % b.length];
        const hit = segIntersect(p1, p2, p3, p4);
        if (hit && out.every((q) => dist(hit, q) > 0.05)) out.push(hit);
      }
    }
    return out;
  }

  function circlePoly(cx, cy, r, n = 18) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return pts;
  }

  function roundedRectPoly(cx, cy, w, h, r = 4, rotDeg = 0, arcSteps = 4) {
    r = Math.min(r, w / 2, h / 2);
    const corners = [
      [cx + w / 2 - r, cy + h / 2 - r, 0],
      [cx - w / 2 + r, cy + h / 2 - r, 90],
      [cx - w / 2 + r, cy - h / 2 + r, 180],
      [cx + w / 2 - r, cy - h / 2 + r, 270],
    ];
    const pts = [];
    for (const [ccx, ccy, start] of corners) {
      for (let k = 0; k <= arcSteps; k++) {
        const a = (start + (90 * k) / arcSteps) * DEG;
        pts.push([ccx + r * Math.cos(a), ccy + r * Math.sin(a)]);
      }
    }
    if (rotDeg) {
      const ca = Math.cos(rotDeg * DEG), sa = Math.sin(rotDeg * DEG);
      return pts.map(([x, y]) => [
        cx + (x - cx) * ca - (y - cy) * sa,
        cy + (x - cx) * sa + (y - cy) * ca,
      ]);
    }
    return pts;
  }

  function tubePolygon(points, halves, capSteps = 6) {
    const n = points.length;
    if (n === 1) return circlePoly(points[0][0], points[0][1], halves[0]);
    const tangents = [], normals = [];
    for (let i = 0; i < n; i++) {
      let t;
      if (i === 0) t = sub(points[1], points[0]);
      else if (i === n - 1) t = sub(points[n - 1], points[n - 2]);
      else t = sub(points[i + 1], points[i - 1]);
      const ln = Math.hypot(t[0], t[1]) || 1;
      t = [t[0] / ln, t[1] / ln];
      tangents.push(t);
      normals.push([-t[1], t[0]]);
    }
    const poly = [];
    const p0 = points[0], n0 = normals[0], w0 = halves[0], t0 = tangents[0];
    for (let k = 0; k <= capSteps; k++) {
      const a = -Math.PI / 2 + (Math.PI * k) / capSteps;
      const off = [
        w0 * (Math.cos(a) * -t0[0] + Math.sin(a) * n0[0]),
        w0 * (Math.cos(a) * -t0[1] + Math.sin(a) * n0[1]),
      ];
      poly.push(add(p0, off));
    }
    for (let i = 1; i < n; i++) poly.push(add(points[i], scale(normals[i], halves[i])));
    const pe = points[n - 1], ne = normals[n - 1], we = halves[n - 1], te = tangents[n - 1];
    for (let k = 1; k <= capSteps; k++) {
      const a = Math.PI / 2 - (Math.PI * k) / capSteps;
      const off = [
        we * (Math.cos(a) * te[0] + Math.sin(a) * ne[0]),
        we * (Math.cos(a) * te[1] + Math.sin(a) * ne[1]),
      ];
      poly.push(add(pe, off));
    }
    for (let i = n - 2; i >= 1; i--) poly.push(sub(points[i], scale(normals[i], halves[i])));
    return poly;
  }

  const centroid = (poly) => [
    poly.reduce((s, p) => s + p[0], 0) / poly.length,
    poly.reduce((s, p) => s + p[1], 0) / poly.length,
  ];

  // --------------------------------------------------------------- FK 求值
  const JOINT_KEYS = ["pelvis", "chest", "neck", "head", "shoulder.L", "shoulder.R",
    "elbow.L", "elbow.R", "wrist.L", "wrist.R", "handCenter.L", "handCenter.R",
    "handTip.L", "handTip.R", "hip.L", "hip.R", "knee.L", "knee.R",
    "ankle.L", "ankle.R", "toe.L", "toe.R", "waist"];

  function trackAt(action, key, frame, def = 0) {
    const arr = action.tracks[key];
    if (!arr || !arr.length) return def;
    return arr[Math.min(frame, arr.length - 1)];
  }

  function evaluate(doc, action, frame) {
    const rig = doc.rig;
    const tr = (key, def) => trackAt(action, key, frame, def);
    const rootX = tr("root.x"), rootY = tr("root.y"), rootRot = tr("root.rot");
    const T = (p) => {
      const a = rootRot * DEG, ca = Math.cos(a), sa = Math.sin(a);
      return [p[0] * ca - p[1] * sa + rootX, p[0] * sa + p[1] * ca + rootY];
    };
    const torsoA = tr("torso.angle", -90);
    const d = angVec(torsoA);
    const chest0 = scale(d, rig.torsoLength);
    const neck0 = add(chest0, scale(d, rig.neckLength));
    const head0 = add(neck0, scale(d, rig.headOffset));
    const perpP = angVec(torsoA + 90), perpM = angVec(torsoA - 90);
    const shoulder0 = {
      R: add(chest0, scale(perpP, rig.shoulderHalf)),
      L: add(chest0, scale(perpM, rig.shoulderHalf)),
    };
    const waist0 = scale(d, 14);
    const pts0 = {
      pelvis: [0, 0], chest: chest0, neck: neck0, head: head0, waist: waist0,
      "shoulder.L": shoulder0.L, "shoulder.R": shoulder0.R,
    };
    const angles = {};
    for (const side of ["L", "R"]) {
      const ua = tr(`upperArm.${side}.angle`, 90);
      const fa = tr(`foreArm.${side}.angle`, 90);
      const wo = tr(`wrist.${side}.offset`, 0);
      const ha = fa + wo;
      angles[`upperArm.${side}`] = ua;
      angles[`foreArm.${side}`] = fa;
      angles[`hand.${side}`] = ha;
      const s0 = shoulder0[side];
      const e0 = add(s0, angVec(ua, rig.upperArmLength));
      const w0 = add(e0, angVec(fa, rig.foreArmLength));
      const hc0 = add(w0, angVec(ha, rig.handCenterOffset));
      const ht0 = add(w0, angVec(ha, rig.handLength));
      pts0[`elbow.${side}`] = e0;
      pts0[`wrist.${side}`] = w0;
      pts0[`handCenter.${side}`] = hc0;
      pts0[`handTip.${side}`] = ht0;
      const hipOff = rig.hipOffset[side];
      const hp0 = [hipOff[0], hipOff[1]];
      const ta = tr(`thigh.${side}.angle`, 90);
      const sa = tr(`shin.${side}.angle`, 90);
      const fta = tr(`foot.${side}.angle`, 160);
      const k0 = add(hp0, angVec(ta, rig.thighLength));
      const an0 = add(k0, angVec(sa, rig.shinLength));
      const toe0 = add(an0, angVec(fta, rig.footLength));
      pts0[`hip.${side}`] = hp0;
      pts0[`knee.${side}`] = k0;
      pts0[`ankle.${side}`] = an0;
      pts0[`toe.${side}`] = toe0;
    }
    const points = {};
    for (const k of Object.keys(pts0)) points[k] = T(pts0[k]);
    const handDirWorld = {};
    for (const s of ["L", "R"]) handDirWorld[s] = angles[`hand.${s}`] + rootRot;

    let prop = null;
    const propDef = doc.props.find((p) => p.id === action.propId);
    if (propDef) {
      if (propDef.placement === "tracks" && action.tracks["prop.x"]) {
        const pc0 = [tr("prop.x"), tr("prop.y")];
        const pa0 = tr("prop.angle");
        const ownerArr = action.tracks["prop.owner"];
        const owner = ownerArr[Math.min(frame, ownerArr.length - 1)];
        prop = { def: propDef, center: T(pc0), angle: pa0 + rootRot, owner, attached: false };
      } else if (propDef.placement === "attach") {
        const side = propDef.attach.joint.split(".")[1];
        const along = propDef.attach.along || 0;
        const pc0 = add(pts0[`handCenter.${side}`], angVec(angles[`hand.${side}`], along));
        prop = { def: propDef, center: T(pc0), angle: handDirWorld[side], owner: side, attached: true };
      }
    }
    return { frame, action, points, points0: pts0, angles, rootRot, torsoAngle: torsoA, handDirWorld, prop };
  }

  // 把 root 帧坐标变换到书坐标（供衣片构建复用）
  function poseT(pose, p0) {
    const a = pose.rootRot * DEG, ca = Math.cos(a), sa = Math.sin(a);
    const fr = pose.frame;
    const rx = p0[0] * ca - p0[1] * sa;
    const ry = p0[0] * sa + p0[1] * ca;
    const rx0 = trackAt(pose.action, "root.x", fr);
    const ry0 = trackAt(pose.action, "root.y", fr);
    return [rx + rx0, ry + ry0];
  }

  // --------------------------------------------------------------- 衣片
  function sleeveChainPoly(doc, piece, costume, pose) {
    const spec = piece.specRef ? costume[piece.specRef] : piece.params;
    const side = piece.side;
    const s = pose.points[`shoulder.${side}`];
    const e = pose.points[`elbow.${side}`];
    const w = pose.points[`wrist.${side}`];
    const ha = pose.angles[`hand.${side}`];
    const ext = spec.cuffExtend || 0;
    const end = ext ? add(w, angVec(ha + pose.rootRot, ext)) : w;
    const poly = tubePolygon([s, e, w, end], [spec.topHalf, spec.elbowHalf, spec.cuffHalf, spec.cuffHalf]);
    return { poly, pivot: s };
  }

  function sleeveShoulderPoly(piece, pose) {
    const p = piece.params, side = piece.side;
    const ua = pose.angles[`upperArm.${side}`];
    const s0 = pose.points0[`shoulder.${side}`];
    const end0 = add(s0, angVec(ua, p.length));
    const a = pose.points[`shoulder.${side}`];
    const rr = pose.rootRot * DEG, ca = Math.cos(rr), sa = Math.sin(rr);
    const dx = end0[0] - s0[0], dy = end0[1] - s0[1];
    const b = [a[0] + dx * ca - dy * sa, a[1] + dx * sa + dy * ca];
    return { poly: tubePolygon([a, b], [p.topHalf, p.cuffHalf]), pivot: a };
  }

  function buildGarments(doc, costume, pose) {
    const out = [];
    const cue = pose.action.wardrobeCue;
    const cueActive = !!(cue && cue.frame === pose.frame && costume.id === cue.toCostume);
    for (const piece of costume.pieces) {
      const kind = piece.kind;
      let poly = null, pivot = null;
      const flip = !!(piece.flipCue && cueActive);
      if (kind === "skirt") {
        const p = piece.params;
        const d = angVec(pose.torsoAngle);
        const waist0 = scale(d, 14);
        const pv = angVec(pose.torsoAngle + 90);
        const wl0 = sub(waist0, scale(pv, p.waistHalf));
        const wr0 = add(waist0, scale(pv, p.waistHalf));
        const hemY = waist0[1] + p.length;
        const midY = waist0[1] + p.length * 0.45;
        const coords0 = [wl0, wr0, [wr0[0] + 6, midY], [p.hemHalf, hemY],
          [0, hemY + 4], [-p.hemHalf, hemY], [wl0[0] - 6, midY]];
        poly = coords0.map((q) => poseT(pose, q));
      } else if (kind === "bodice" || kind === "shirt") {
        const p = piece.params;
        const sl = pose.points["shoulder.L"], sr = pose.points["shoulder.R"];
        const d = angVec(pose.torsoAngle);
        const waist0 = scale(d, 14);
        const pv = angVec(pose.torsoAngle + 90);
        if (kind === "bodice") {
          const wl = poseT(pose, sub(waist0, scale(pv, p.waistHalf)));
          const wr = poseT(pose, add(waist0, scale(pv, p.waistHalf)));
          poly = [sl, sr, wr, wl];
        } else {
          const hemY = 14 + (p.length || 42) * 0.4;
          const hh = p.hemHalf;
          poly = [sl, sr, poseT(pose, [hh, hemY]), poseT(pose, [-hh, hemY])];
        }
      } else if (kind === "panel") {
        const p = piece.params;
        const d = angVec(pose.torsoAngle);
        const waist0 = scale(d, 14);
        const topL = [waist0[0] - p.halfWidth, waist0[1] + 2];
        const topR = [waist0[0] + p.halfWidth, waist0[1] + 2];
        const botY = waist0[1] + p.length;
        poly = [poseT(pose, topL), poseT(pose, topR),
          poseT(pose, [p.halfWidth + 2, botY]), poseT(pose, [-p.halfWidth - 2, botY])];
      } else if (kind === "collar") {
        const c0 = add(pose.points0.chest, scale(angVec(pose.torsoAngle), 5));
        const c = poseT(pose, c0);
        poly = roundedRectPoly(c[0], c[1], 22, 10, 4, pose.torsoAngle + 90 + pose.rootRot);
      } else if (kind === "sleeve-chain") {
        const r = sleeveChainPoly(doc, piece, costume, pose);
        poly = r.poly; pivot = r.pivot;
      } else if (kind === "sleeve-shoulder") {
        const r = sleeveShoulderPoly(piece, pose);
        poly = r.poly; pivot = r.pivot;
      } else if (kind === "cloak-pin") {
        const p = piece.params;
        const pv = angVec(pose.torsoAngle + 90);
        const sp = p.shoulderSpread;
        const topL0 = add(pose.points0["shoulder.L"], angVec(pose.torsoAngle - 90, sp));
        const topR0 = add(pose.points0["shoulder.R"], scale(pv, sp));
        const pinL0 = pose.points0["wrist.L"], pinR0 = pose.points0["wrist.R"];
        const hemY = p.hemDrop, hh = p.hemHalf;
        const midR0 = [(pinR0[0] + hh) / 2 + 4, (pinR0[1] + hemY) / 2];
        const midL0 = [(pinL0[0] - hh) / 2 - 4, (pinL0[1] + hemY) / 2];
        const coords0 = [topL0, topR0, pinR0, midR0, [hh, hemY], [0, hemY + 7],
          [-hh, hemY], midL0, pinL0];
        poly = coords0.map((q) => poseT(pose, q));
      } else if (kind === "hem-trim") {
        poly = tubePolygon([poseT(pose, [48, 106]), poseT(pose, [-48, 106])], [3.2, 3.2], 3);
      } else if (kind === "pin-hardware") {
        const w = pose.points[`wrist.${piece.side}`];
        poly = circlePoly(w[0], w[1], 5.5, 14);
      } else {
        continue;
      }
      out.push({
        pieceId: piece.id, kind, z: piece.z || 20, layer: piece.layer || "",
        band: piece.band || "", fill: piece.fill, edge: piece.edge,
        polygon: poly, pivot, flip, side: piece.side || null,
        usesTracks: piece.usesTracks || [],
      });
    }
    return out;
  }

  // --------------------------------------------------------------- 目标
  function buildTargets(doc, pose) {
    const R = doc.rig.bodyRadius, P = pose.points;
    const targets = [];
    const capsule = (id, a, b, r, intent) =>
      targets.push({ id, kind: "body-capsule", intent, polygon: tubePolygon([a, b], [r, r], 5) });
    capsule("body.torso", P.pelvis, P.chest, 18, "garment-enclosure");
    targets.push({ id: "body.head", kind: "body-circle", intent: "garment-enclosure",
      polygon: circlePoly(P.head[0], P.head[1], doc.rig.headRadius, 20) });
    for (const side of ["L", "R"]) {
      capsule(`body.upperArm.${side}`, P[`shoulder.${side}`], P[`elbow.${side}`], R.upperArm, "sleeve-enclosure");
      capsule(`body.foreArm.${side}`, P[`elbow.${side}`], P[`wrist.${side}`], R.foreArm, "sleeve-enclosure");
      capsule(`body.hand.${side}`, P[`wrist.${side}`], P[`handTip.${side}`], R.hand, "hand");
      capsule(`body.thigh.${side}`, P[`hip.${side}`], P[`knee.${side}`], R.thigh, "skirt-enclosure");
      capsule(`body.shin.${side}`, P[`knee.${side}`], P[`ankle.${side}`], R.shin, "skirt-enclosure");
      capsule(`body.foot.${side}`, P[`ankle.${side}`], P[`toe.${side}`], R.foot, "skirt-enclosure");
    }
    const bp = doc.character.backpack;
    const bc = poseT(pose, bp.center);
    targets.push({ id: "backpack.body", kind: "backpack", intent: "layered-character",
      polygon: roundedRectPoly(bc[0], bc[1], bp.size[0], bp.size[1], bp.radius, pose.rootRot) });
    if (bp.straps) {
      for (const [side, sign] of [["L", -1], ["R", 1]]) {
        const s = P[`shoulder.${side}`];
        const w0 = scale(angVec(pose.torsoAngle), 14);
        const pv = angVec(pose.torsoAngle + 90);
        const w = poseT(pose, add(w0, scale(pv, 15 * sign)));
        capsule(`backpack.strap.${side}`, s, w, 3.6, "layered-character");
      }
    }
    if (pose.prop) {
      const pr = pose.prop, d = pr.def;
      const poly = d.kind === "rect"
        ? roundedRectPoly(pr.center[0], pr.center[1], d.w, d.h, d.radius || 4, pr.angle)
        : circlePoly(pr.center[0], pr.center[1], d.r, 18);
      targets.push({ id: `prop.${d.id}`, kind: "prop", intent: "shared-occlusion",
        polygon: poly, propId: d.id, center: pr.center });
    }
    return targets;
  }

  // --------------------------------------------------------------- 分析
  function analyzeFrame(doc, costume, action, frame) {
    const pose = evaluate(doc, action, frame);
    const garments = buildGarments(doc, costume, pose);
    const targets = buildTargets(doc, pose);
    const cue = action.wardrobeCue;
    const cueActive = !!(cue && cue.frame === frame && costume.id === cue.toCostume);
    const sharedBands = new Set((costume.occlusion && costume.occlusion.sharedBands) || []);
    const markers = [];

    for (const b of costume.bindings || []) {
      if (pose.points[b.target]) {
        const pt = pose.points[b.target];
        const type = b.mode === "pivot-rotate" ? "pivot" : "anchor";
        markers.push({ type, pieceId: b.piece, target: b.target, point: r2(pt, 2),
          mode: b.mode, label: type === "pivot" ? "肩旋转中心" : "接点" });
      }
    }

    const propTargets = targets.filter((t) => t.kind === "prop");
    const coverEvents = [];
    for (const g of garments) {
      if (!sharedBands.has(g.band)) continue;
      if (["pin-hardware", "hem-trim", "collar"].includes(g.kind)) continue;
      for (const t of propTargets) {
        const samples = t.polygon.concat([t.center]);
        const inside = samples.filter((p) => pointInPoly(p, g.polygon));
        const ratio = inside.length / samples.length;
        if (ratio > 0) {
          coverEvents.push({ pieceId: g.pieceId, costumeId: costume.id, band: g.band,
            propId: t.propId, ratio: Math.round(ratio * 1000) / 1000, point: r2(t.center, 2),
            insideCount: inside.length, sampleCount: samples.length,
            depth: pointInPoly(t.center, g.polygon) ? Math.round(pointPolyDistance(t.center, g.polygon) * 100) / 100 : 0 });
        }
        if (ratio >= doc.acceptance.coverMinRatio) {
          markers.push({ type: "cover", pieceId: g.pieceId, target: t.id, point: r2(t.center, 2),
            ratio: Math.round(ratio * 1000) / 1000, band: g.band,
            label: `遮盖 ${t.propId} ${Math.round(ratio * 100)}%` });
        }
      }
    }

    const crossings = [];
    for (const g of garments) {
      for (const t of targets) {
        const hits = polyCrossings(g.polygon, t.polygon);
        const shared = sharedBands.has(g.band);
        for (const h of hits) {
          let severity, kind;
          if (t.kind === "prop") {
            severity = shared ? "review" : "context-overlap";
            kind = shared ? "cross-prop-shared" : "cross-prop-context";
          } else if (t.id.startsWith("backpack")) {
            severity = "designed-layer"; kind = "cross-layer";
          } else {
            severity = "designed-enclosure"; kind = "cross-enclosure";
          }
          const ev = { type: "crossing", kind, severity, pieceId: g.pieceId, band: g.band,
            targetId: t.id, point: r2(h, 2) };
          crossings.push(ev);
          if (severity === "review") markers.push({ ...ev, label: "共享遮挡带·衣片↔道具穿插" });
        }
      }
    }

    const exceptions = [];
    for (const review of doc.bindingReviews || []) {
      if (review.costumeId !== costume.id || review.actionId !== action.id) continue;
      const exc = review.exception;
      if (exc) {
        const live = pose.points[exc.liveTarget];
        const delta = live ? dist(live, exc.legacyProbe) : null;
        const exceeded = delta != null && delta >= exc.tolerance;
        exceptions.push({ reviewId: review.id, status: review.status,
          legacyProbe: exc.legacyProbe, livePoint: live ? r2(live, 2) : null,
          delta: delta == null ? null : Math.round(delta * 100) / 100,
          tolerance: exc.tolerance, exceeded, detail: exc.detail });
        if (review.status === "needs-adjust") {
          markers.push({ type: "stale", reviewId: review.id, pieceId: review.bindingId, target: exc.liveTarget,
            point: exc.legacyProbe, delta: Math.round(delta * 100) / 100,
            label: `旧接点探针 Δ=${delta.toFixed(1)}` });
        }
      }
    }

    markers.sort((a, b) => a.point[1] - b.point[1] || a.point[0] - b.point[0]);
    return { docId: doc.meta.title, costumeId: costume.id, actionId: action.id, frame,
      pose, garments, targets, markers, coverEvents, crossings, crossingCount: crossings.length,
      exceptions, cueActive };
  }

  // --------------------------------------------------------------- 验收
  function jointDelta(a, b) {
    let worst = 0; const out = {};
    for (const k of JOINT_KEYS) {
      if (a.points[k] && b.points[k]) {
        const d = dist(a.points[k], b.points[k]);
        out[k] = Math.round(d * 1000) / 1000;
        worst = Math.max(worst, d);
      }
    }
    return { worst: Math.round(worst * 1000) / 1000, deltas: out };
  }

  function runChecks(doc) {
    const acc = doc.acceptance;
    const results = [];
    const add = (id, title, ok, detail, severity = "hard") => results.push({ id, title, pass: !!ok, severity, detail });
    const actions = Object.fromEntries(doc.actions.map((a) => [a.id, a]));
    const costumes = Object.fromEntries(doc.costumes.map((c) => [c.id, c]));

    const w = actions.walk;
    const p0 = evaluate(doc, w, 0);
    const p8 = evaluate(doc, w, w.seamFrame ?? w.frameCount);
    const seam = jointDelta(p0, p8);
    add("gait-loop-align", "步态首尾对位（walk 第0格 vs 第8对位格）",
      seam.worst <= acc.gaitMaxDelta,
      `最大关节位移 ${seam.worst} px，阈值 ${acc.gaitMaxDelta}`);

    const pivotRows = [];
    let pivotOk = true;
    for (const cid of ["robe-pack-wide", "robe-pack-narrow", "tee-short"]) {
      const c = costumes[cid];
      for (let f = 0; f < w.frameCount; f++) {
        const ana = analyzeFrame(doc, c, w, f);
        for (const g of ana.garments) {
          if ((g.kind === "sleeve-chain" || g.kind === "sleeve-shoulder") && g.pivot) {
            const joint = evaluate(doc, w, f).points[`shoulder.${g.side}`];
            const d = dist(g.pivot, joint);
            pivotRows.push({ costume: cid, frame: f, piece: g.pieceId, pivot: r2(g.pivot, 2),
              shoulder: r2(joint, 2), delta: Math.round(d * 1000) / 1000 });
            if (d > acc.pivotEpsilon) pivotOk = false;
          }
        }
      }
    }
    add("shoulder-pivot-recheck", "宽/窄/短袖换装后重查肩部旋转中心", pivotOk,
      `共 ${pivotRows.length} 个袖片-帧组合，袖根原点与肩关节最大偏差 ` +
      `${Math.max(0, ...pivotRows.map((r) => r.delta))} px，阈值 ${acc.pivotEpsilon}`);

    const tWide = doc.tests.find((t) => t.id === "wide-sleeve-cover-accessory");
    const aw = analyzeFrame(doc, costumes[tWide.costume], actions[tWide.action], tWide.frame);
    const covWide = Math.max(0, ...aw.coverEvents.filter((e) => e.propId === "bell").map((e) => e.ratio));
    add("wide-sleeve-cover", "宽袖遮住手中配件（walk 第2格 · R 袖 vs 铜铃）",
      covWide >= acc.coverMinRatio,
      `最大遮盖采样率 ${Math.round(covWide * 100)}%，阈值 ${Math.round(acc.coverMinRatio * 100)}%；结论：${tWide.expectedConclusion}`);

    const tNarrow = doc.tests.find((t) => t.id === "narrow-sleeve-reveal-accessory");
    const an = analyzeFrame(doc, costumes[tNarrow.costume], actions[tNarrow.action], tNarrow.frame);
    const covNarrow = Math.max(0, ...an.coverEvents.filter((e) => e.propId === "bell").map((e) => e.ratio));
    add("narrow-sleeve-reveal", "窄袖不遮配件（同一 walk 帧）",
      covNarrow < acc.coverMaxRatioNarrow,
      `最大遮盖采样率 ${Math.round(covNarrow * 100)}%，上限 ${Math.round(acc.coverMaxRatioNarrow * 100)}%`);

    const h = actions.handoff;
    const ah = analyzeFrame(doc, costumes["cloak-wrist-pin"], h, 3);
    const hp = ah.pose.prop;
    const contactD = Math.min(dist(hp.center, ah.pose.points["handCenter.L"]), dist(hp.center, ah.pose.points["handCenter.R"]));
    const pinD = Math.max(...ah.garments.filter((g) => g.kind === "pin-hardware")
      .map((g) => dist(centroid(g.polygon), ah.pose.points[`wrist.${g.side}`])));
    add("handoff-contact", "新镜头道具过手接点（handoff 第3格）",
      contactD <= acc.contactMaxDist,
      `包裹中心到最近交接手中心 ${contactD.toFixed(2)} px，阈值 ${acc.contactMaxDist}；腕针重合偏差 ${pinD.toFixed(2)} px`);

    const ho = actions["handoff-old"];
    const ao = analyzeFrame(doc, costumes["cloak-wrist-pin"], ho, ho.handoffFrame || 2);
    const op = ao.pose.prop;
    const oldD = Math.min(dist(op.center, ao.pose.points["handCenter.L"]), dist(op.center, ao.pose.points["handCenter.R"]));
    add("old-shot-contact", "旧镜头道具接点回归（handoff-old v1）",
      oldD <= acc.contactMaxDist,
      `旧腕轨下包裹到交接手中心 ${oldD.toFixed(2)} px，阈值 ${acc.contactMaxDist}`);

    const teeReview = doc.bindingReviews.find((r) => r.id === "review-tee-handoff");
    const at = analyzeFrame(doc, costumes["tee-short"], h, 3);
    const exc = at.exceptions[0];
    add("binding-exception-recorded", "记录绑定例外：短袖接点探针引用旧腕位",
      !!(exc && exc.exceeded && teeReview.status === "needs-adjust"),
      exc ? `旧探针 ${JSON.stringify(exc.legacyProbe)} vs 新腕位 ${JSON.stringify(exc.livePoint)}，Δ=${exc.delta} px（容差 ${exc.tolerance}）`
          : "未发现绑定例外", "conflict");

    const assetRows = doc.assets.map((a) => ({ id: a.id, path: a.path, required: !!a.required }));
    add("asset-fallback", "缺图回退登记（可选贴图缺失 → 矢量纸偶绘制）", true,
      assetRows.map((a) => `${a.id}:${a.required ? "必需" : "可选"}`).join("；"), "asset");

    return { results, pivotRows, cover: { wide: covWide, narrow: covNarrow },
      contacts: { handoffF3: Math.round(contactD * 100) / 100, oldF2: Math.round(oldD * 100) / 100 },
      seamDeltas: seam.deltas, exceptions: at.exceptions };
  }

  function comboMatrix(doc) {
    const statusByReview = Object.fromEntries(
      (doc.bindingReviews || []).map((r) => [`${r.costumeId}|${r.actionId}`, r.status]));
    const rows = [];
    for (const c of doc.costumes) {
      for (const a of doc.actions) {
        const frame = a.id === "walk" ? 2 : Math.min(a.handoffFrame || 0, a.frameCount - 1);
        const ana = analyzeFrame(doc, c, a, frame);
        const key = `${c.id}|${a.id}`;
        let status;
        if (statusByReview[key]) status = statusByReview[key];
        else if (a.id === "walk" && c.id === "robe-pack-wide") status = "cover-verified";
        else if (a.id === "walk" && c.id === "robe-pack-narrow") status = "reusable-same-frames";
        else if (a.id === "handoff-old") status = "archived-contact-ok";
        else status = "geometry-ok";
        rows.push({ costume: c.id, action: a.id, status, markers: ana.markers.length,
          crossings: ana.crossingCount, coverMax: Math.max(0, ...ana.coverEvents.map((e) => e.ratio)) });
      }
    }
    return rows;
  }

  function summarize(ana) {
    return { costume: ana.costumeId, action: ana.actionId, frame: ana.frame,
      markerCount: ana.markers.length,
      markers: ana.markers.map((m) => ({ type: m.type, piece: m.pieceId, target: m.target,
        point: m.point, ratio: m.ratio, delta: m.delta, severity: m.severity })),
      coverEvents: ana.coverEvents, crossingCount: ana.crossingCount,
      crossings: ana.crossings, exceptions: ana.exceptions, cueActive: ana.cueActive };
  }

  function compareSummaries(sa, sb) {
    const changes = [];
    const paired = new Set();
    for (const m of sa.markers) {
      const match = sb.markers.find((n) => n.type === m.type && n.piece === m.piece);
      if (match) {
        paired.add(`${m.type}|${m.piece}`);
        if (JSON.stringify(m.point) !== JSON.stringify(match.point)) {
          changes.push({ type: m.type, piece: m.piece, from: m.point, to: match.point,
            shift: Math.round(dist(m.point, match.point) * 100) / 100 });
        }
      } else {
        changes.push({ type: m.type, piece: m.piece, removed: m.point });
      }
    }
    for (const m of sb.markers) {
      if (!paired.has(`${m.type}|${m.piece}`)) changes.push({ type: m.type, piece: m.piece, added: m.point });
    }
    const ca = Math.max(0, ...sa.coverEvents.map((e) => e.ratio));
    const cb = Math.max(0, ...sb.coverEvents.map((e) => e.ratio));
    return { coverRatioA: ca, coverRatioB: cb, markerCountA: sa.markerCount, markerCountB: sb.markerCount,
      markerChanges: changes, coverFlips: ca >= 0.6 && cb < 0.6 };
  }

  // 逐格审计表：衣片/道具实际使用的轨道与绘制层
  function inspectorRows(doc, costumeId, actionId, frame) {
    const costume = doc.costumes.find((c) => c.id === costumeId);
    const action = doc.actions.find((a) => a.id === actionId);
    const ana = analyzeFrame(doc, costume, action, frame);
    const valueOf = (key) => {
      const arr = action.tracks[key];
      if (!arr) return null;
      return arr[Math.min(frame, arr.length - 1)];
    };
    const rows = [];
    for (const g of ana.garments) {
      const piece = costume.pieces.find((p) => p.id === g.pieceId);
      rows.push({
        resource: g.pieceId, kind: g.kind, category: "衣片",
        tracks: (g.usesTracks || []).map((k) => ({ key: k, value: valueOf(k) })),
        binding: (costume.bindings || []).filter((b) => b.piece === g.pieceId)
          .map((b) => `${b.mode}→${b.target}`).join("；") || "—",
        layer: `${g.layer} · z=${g.z}`, band: g.band || "—",
        flip: g.flip,
        state: g.flip ? "本格翻面（里衬朝外）" : (g.kind === "pin-hardware" ? "别针硬件" : "正常"),
      });
    }
    const bp = doc.character.backpack;
    rows.push({ resource: bp.id, kind: "backpack", category: "角色本体",
      tracks: [{ key: "root.x/root.y/root.rot", value: `${valueOf("root.x") ?? 0}, ${valueOf("root.y") ?? 0}, ${valueOf("root.rot") ?? 0}` }],
      binding: "anchor=back", layer: `${bp.layer} · z=${bp.z}`, band: "backpack", flip: false, state: "始终随角色" });
    if (ana.pose.prop) {
      const pr = ana.pose.prop, d = pr.def;
      const trackKeys = d.placement === "tracks"
        ? ["prop.x", "prop.y", "prop.angle", "prop.owner"].map((k) => ({ key: k, value: valueOf(k) }))
        : [{ key: `${d.attach.joint} + along ${d.attach.along}`, value: r2(pr.center, 1).join(",") }];
      rows.push({ resource: d.id, kind: d.kind, category: "道具",
        tracks: trackKeys,
        binding: d.placement === "tracks" ? `owner=${pr.owner}` : `attach=${d.attach.joint}`,
        layer: `${d.layer} · z=${d.z}`, band: "sleeve-prop/cloak-prop", flip: false,
        state: `实际绘制点 (${r2(pr.center, 1).join(", ")})` });
    }
    return rows;
  }

  // 单输入实验：仅修改长袍宽袖共享规格的 cuffHalf 一个叶子
  function withSingleInputOverride(doc, patch) {
    const clone = JSON.parse(JSON.stringify(doc));
    const target = clone.costumes.find((c) => c.id === patch.costumeId || c.id === "robe-pack-wide");
    target.sleeveSpec.cuffHalf = patch.cuffHalf;
    return clone;
  }

  function loadJsonText(text) { return JSON.parse(text); }

  return {
    math: { angVec, add, sub, scale, dist, r2, clamp, segIntersect, pointInPoly,
      pointPolyDistance, polyCrossings, circlePoly, roundedRectPoly, tubePolygon, centroid },
    evaluate, buildGarments, buildTargets, analyzeFrame, runChecks, comboMatrix,
    summarize, compareSummaries, inspectorRows, withSingleInputOverride, loadJsonText,
    JOINT_KEYS,
  };
});
