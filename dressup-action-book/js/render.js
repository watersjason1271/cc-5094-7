/*
 * 换装动作册 · Canvas 纸偶渲染器
 * drawActual  : 实际绘制结果（按 z 与共享遮挡带遮盖判定动态排序）
 * drawOverlay : 服装穿插位置叠图（骨架 + 衣片多边形 + 事件标记）
 * drawThumb   : 动作页缩略图（复用 drawActual）
 */
(function (root, factory) {
  const api = factory(root.DABCore);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.DABRender = api;
})(typeof self !== "undefined" ? self : globalThis, function (DAB) {
  "use strict";
  const M = DAB.math;
  const DEG = Math.PI / 180;
  const BOUNDS = { x: -104, y: -146, w: 208, h: 282 };
  const THUMB_BOUNDS = { x: -96, y: -142, w: 192, h: 272 };

  const COLORS = {
    anchor: "#2f8f6b", pivot: "#7a4fb5", cover: "#2f6fd0",
    cross: "#d2452c", stale: "#c98a2e", designed: "#a99a7d",
  };

  function createView(canvas, bounds) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const dpr = canvas._dpr || 1;
    const s = Math.min(W / bounds.w, H / bounds.h);
    const ox = (W - bounds.w * s) / 2 - bounds.x * s;
    const oy = (H - bounds.h * s) / 2 - bounds.y * s;
    ctx.setTransform(s, 0, 0, s, ox, oy);
    return {
      ctx, s, dpr,
      // 1 CSS px 对应的书坐标长度 / 字号
      u: (cssPx) => (cssPx * dpr) / s,
      toBook: (cssX, cssY) => [(cssX * dpr - ox) / s, (cssY * dpr - oy) / s],
    };
  }

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(hex, a) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  function pathPoly(ctx, poly) {
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
  }

  function strokeSegment(ctx, a, b, widthBook, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = widthBook;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }

  function outlinedLimb(ctx, a, b, radiusBook, fill, ink, u) {
    strokeSegment(ctx, a, b, radiusBook * 2 + u(1.6), ink);
    strokeSegment(ctx, a, b, radiusBook * 2, fill);
  }

  function drawShadow(ctx, pose, u) {
    const y = Math.max(pose.points["ankle.L"][1], pose.points["ankle.R"][1]) + 14;
    ctx.fillStyle = "rgba(58,46,40,0.16)";
    ctx.beginPath();
    ctx.ellipse(0, y, 64, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ----------------------------------------------------------- 成品绘制
  function drawActual(canvas, doc, state) {
    const costume = doc.costumes.find((c) => c.id === state.costumeId) || doc.costumes[0];
    const action = doc.actions.find((a) => a.id === state.actionId) || doc.actions[0];
    const frame = state.frame || 0;
    const ana = DAB.analyzeFrame(doc, costume, action, frame);
    const pose = ana.pose, ctx = canvas.getContext("2d");
    const V = createView(canvas, state.bounds || BOUNDS);
    const { u } = V;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const pal = doc.palette;

    drawShadow(ctx, pose, u);

    // 组装绘制操作并按 z 排序；共享遮挡带的遮盖判定可把衣片移到道具之后
    const ops = [];
    const pushOp = (key, z, draw) => ops.push({ key, z, draw });

    // 背包本体（角色最底层）
    const bp = doc.character.backpack;
    const bc = M.centroid(ana.targets.find((t) => t.id === "backpack.body").polygon);
    pushOp("backpack-body", bp.z, () => {
      const c = poseTcenter(pose, bp.center);
      ctx.save();
      ctx.translate(c[0], c[1]);
      ctx.rotate(pose.rootRot * Math.PI / 180);
      const w = bp.size[0], h = bp.size[1], r = bp.radius;
      roundRectPath(ctx, -w / 2, -h / 2, w, h, r);
      ctx.fillStyle = pal.backpack; ctx.fill();
      ctx.lineWidth = u(2); ctx.strokeStyle = pal.ink; ctx.stroke();
      // 盖袋
      roundRectPath(ctx, -w / 2 + 2, -h / 2 + 4, w - 4, bp.flapHeight, 8);
      ctx.fillStyle = pal.backpackDark; ctx.fill(); ctx.lineWidth = u(1.6); ctx.stroke();
      // 扣具
      ctx.fillStyle = pal.metal;
      roundRectPath(ctx, -5, -h / 2 + bp.flapHeight - 6, 10, 8, 2); ctx.fill();
      ctx.strokeStyle = pal.ink; ctx.lineWidth = u(1.2); ctx.stroke();
      // 侧袋
      for (const sx of [-1, 1]) {
        roundRectPath(ctx, sx * (w / 2 - 12) - 6, -6, 12, 20, 4);
        ctx.fillStyle = pal.backpackDark; ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    });

    // 腿与靴
    for (const side of ["L", "R"]) {
      const P = pose.points;
      pushOp(`leg-${side}`, 5, () => {
        outlinedLimb(ctx, P[`hip.${side}`], P[`knee.${side}`], doc.rig.bodyRadius.thigh, pal.trousers, pal.ink, u);
        outlinedLimb(ctx, P[`knee.${side}`], P[`ankle.${side}`], doc.rig.bodyRadius.shin, pal.trousers, pal.ink, u);
        outlinedLimb(ctx, P[`ankle.${side}`], P[`toe.${side}`], 6.5, pal.boots, pal.ink, u);
        ctx.fillStyle = pal.boots;
        ctx.beginPath();
        ctx.ellipse(P[`toe.${side}`][0], P[`toe.${side}`][1], 9, 6, pose.rootRot * DEG, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 颈 / 头 / 脸 / 发
    pushOp("head", 9, () => {
      outlinedLimb(ctx, pose.points.chest, pose.points.neck, 7, pal.skin, pal.ink, u);
      const h = pose.points.head, hr = doc.rig.headRadius;
      // 头发后层
      ctx.fillStyle = pal.hair;
      ctx.beginPath();
      ctx.arc(h[0], h[1] - 1, hr + 1.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(h[0] + hr + 2, h[1] + 6, h[0] + hr - 2, h[1] + 10);
      ctx.lineTo(h[0] - hr + 2, h[1] + 10);
      ctx.quadraticCurveTo(h[0] - hr - 2, h[1] + 6, h[0] - hr - 1.5, h[1] - 1);
      ctx.closePath(); ctx.fill();
      // 脸
      ctx.beginPath(); ctx.arc(h[0], h[1], hr, 0, Math.PI * 2);
      ctx.fillStyle = pal.skin; ctx.fill();
      ctx.lineWidth = u(2); ctx.strokeStyle = pal.ink; ctx.stroke();
      // 刘海
      ctx.fillStyle = pal.hair;
      ctx.beginPath();
      ctx.arc(h[0], h[1] - 2, hr, Math.PI * 1.08, Math.PI * 1.92);
      ctx.quadraticCurveTo(h[0] + 10, h[1] - 12, h[0] + 4, h[1] - 8);
      ctx.quadraticCurveTo(h[0], h[1] - 14, h[0] - 4, h[1] - 8);
      ctx.quadraticCurveTo(h[0] - 10, h[1] - 12, h[0] - hr, h[1] - 2);
      ctx.closePath(); ctx.fill();
      // 五官
      ctx.fillStyle = pal.ink;
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.arc(h[0] + sx * 7, h[1] - 1, u(2.2), 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = pal.ink; ctx.lineWidth = u(1.5);
      ctx.beginPath(); ctx.arc(h[0], h[1] + 5, 5, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      ctx.fillStyle = "rgba(214,120,100,0.35)";
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.arc(h[0] + sx * 11, h[1] + 5, u(3.2), 0, Math.PI * 2); ctx.fill();
      }
    });

    // 手臂基底（皮肤）
    for (const side of ["L", "R"]) {
      const P = pose.points;
      pushOp(`arm-${side}`, 10, () => {
        outlinedLimb(ctx, P[`shoulder.${side}`], P[`elbow.${side}`], doc.rig.bodyRadius.upperArm, pal.skin, pal.ink, u);
        outlinedLimb(ctx, P[`elbow.${side}`], P[`wrist.${side}`], doc.rig.bodyRadius.foreArm, pal.skin, pal.ink, u);
        ctx.beginPath(); ctx.arc(P[`handCenter.${side}`][0], P[`handCenter.${side}`][1], 6.2, 0, Math.PI * 2);
        ctx.fillStyle = pal.skin; ctx.fill(); ctx.lineWidth = u(1.6); ctx.strokeStyle = pal.ink; ctx.stroke();
      });
    }

    // 衣片 ops
    const pieceDefs = Object.fromEntries(costume.pieces.map((p) => [p.id, p]));
    for (const g of ana.garments) {
      const def = pieceDefs[g.pieceId];
      pushOp(`garment-${g.pieceId}`, g.z, () => drawGarment(ctx, g, def, doc, costume, pose, u, pal));
    }

    // 道具 ops
    if (pose.prop) {
      const pr = pose.prop;
      pushOp(`prop-${pr.def.id}`, pr.def.z || 25, () => drawProp(ctx, pr, u, pal));
    }

    // 背包肩带（压在衣片之上）
    for (const side of ["L", "R"]) {
      const strap = ana.targets.find((t) => t.id === `backpack.strap.${side}`);
      if (strap) {
        pushOp(`strap-${side}`, 26, () => {
          const poly = strap.polygon;
          // 用胶囊中心线近似：取多边形首尾圆心不可得，直接描多边形
          pathPoly(ctx, poly);
          ctx.fillStyle = pal.strap; ctx.fill();
          ctx.lineWidth = u(1.4); ctx.strokeStyle = pal.ink; ctx.stroke();
        });
      }
    }

    // 排序：z 升序；遮盖事件要求对应衣片排在道具之后
    const order = ops.slice().sort((a, b) => a.z - b.z);
    const coverMoves = ana.markers.filter((m) => m.type === "cover");
    for (const cm of coverMoves) {
      const gKey = `garment-${cm.pieceId}`;
      const pKey = cm.target.startsWith("prop.") ? `prop-${cm.target.slice(5)}` : null;
      const gi = order.findIndex((o) => o.key === gKey);
      const pi = pKey ? order.findIndex((o) => o.key === pKey) : -1;
      if (gi >= 0 && pi >= 0 && gi < pi) {
        const [gOp] = order.splice(gi, 1);
        const newPi = order.findIndex((o) => o.key === pKey);
        order.splice(newPi + 1, 0, gOp);
      }
    }
    for (const op of order) op.draw();
  }

  function poseTcenter(pose, p0) {
    const a = pose.rootRot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const fr = pose.frame;
    const rx = p0[0] * ca - p0[1] * sa, ry = p0[0] * sa + p0[1] * ca;
    const rx0 = pose.action.tracks["root.x"]?.[Math.min(fr, (pose.action.tracks["root.x"] || [0]).length - 1)] || 0;
    const ry0 = pose.action.tracks["root.y"]?.[Math.min(fr, (pose.action.tracks["root.y"] || [0]).length - 1)] || 0;
    return [rx + rx0, ry + ry0];
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawGarment(ctx, g, def, doc, costume, pose, u, pal) {
    if (g.kind === "pin-hardware") {
      const w = pose.points[`wrist.${g.side}`];
      ctx.save();
      ctx.translate(w[0], w[1]);
      ctx.rotate((pose.handDirWorld[g.side] + 90) * DEG);
      // 别针：杆 + 圆头 + 卡扣
      ctx.strokeStyle = pal.ink; ctx.lineWidth = u(3.4);
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke();
      ctx.strokeStyle = pal.metal; ctx.lineWidth = u(2);
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke();
      ctx.fillStyle = pal.metal; ctx.strokeStyle = pal.ink; ctx.lineWidth = u(1.4);
      ctx.beginPath(); ctx.arc(-7, 0, u(2.6) * 0 + 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      roundRectPath(ctx, 4, -3, 5, 6, 1.5); ctx.fillStyle = pal.metal; ctx.fill(); ctx.stroke();
      ctx.restore();
      return;
    }
    const fill = g.flip && def.lining ? def.lining : g.fill;
    pathPoly(ctx, g.polygon);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = u(1.8);
    ctx.strokeStyle = g.edge || pal.ink;
    ctx.stroke();

    // 局部装饰线
    ctx.save();
    pathPoly(ctx, g.polygon);
    ctx.clip();
    ctx.strokeStyle = rgba(g.edge || pal.ink, 0.35);
    ctx.lineWidth = u(1);
    if (g.kind === "skirt" || g.kind === "panel") {
      const c = M.centroid(g.polygon);
      for (const off of [-26, -10, 10, 26]) {
        ctx.beginPath();
        ctx.moveTo(c[0] + off * 0.35, c[1] - 40);
        ctx.quadraticCurveTo(c[0] + off * 0.8, c[1] + 10, c[0] + off, c[1] + 46);
        ctx.stroke();
      }
    } else if (g.kind === "cloak-pin") {
      const wL = pose.points["wrist.L"], wR = pose.points["wrist.R"];
      const hem = [0, 100];
      for (const [anchor, dx] of [[wL, -18], [wR, 18]]) {
        ctx.beginPath(); ctx.moveTo(anchor[0], anchor[1] + 4);
        ctx.quadraticCurveTo((anchor[0] + hem[0]) / 2 + dx, (anchor[1] + hem[1]) / 2, hem[0] + dx * 1.4, hem[1]);
        ctx.stroke();
      }
    } else if (g.kind === "sleeve-chain" || g.kind === "sleeve-shoulder") {
      // 袖口压线
      const poly = g.polygon;
      const a = poly[poly.length - 2] || poly[0];
      const b = poly[Math.floor(poly.length / 2)];
      ctx.beginPath();
      ctx.moveTo(poly[poly.length - 4] ? poly[poly.length - 4][0] : a[0], poly[poly.length - 4] ? poly[poly.length - 4][1] : a[1]);
      ctx.lineTo(poly[9] || b[0], poly[9] ? poly[9][1] : b[1]);
      ctx.stroke();
    }
    ctx.restore();

    if (g.flip) {
      // 翻面提示角标（成品上的里衬高光）
      const c = M.centroid(g.polygon);
      ctx.fillStyle = "rgba(179,58,46,0.9)";
      ctx.font = `700 ${u(11)}px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("翻面", c[0], c[1]);
    }
  }

  function drawProp(ctx, pr, u, pal) {
    const d = pr.def;
    ctx.save();
    ctx.translate(pr.center[0], pr.center[1]);
    ctx.rotate(pr.angle * DEG);
    if (d.kind === "rect") {
      roundRectPath(ctx, -d.w / 2, -d.h / 2, d.w, d.h, d.radius || 4);
      ctx.fillStyle = pal.parcel; ctx.fill();
      ctx.lineWidth = u(1.8); ctx.strokeStyle = pal.ink; ctx.stroke();
      ctx.strokeStyle = pal.ribbon; ctx.lineWidth = u(2.6);
      ctx.beginPath(); ctx.moveTo(0, -d.h / 2); ctx.lineTo(0, d.h / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-d.w / 2, 0); ctx.lineTo(d.w / 2, 0); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, d.r, 0, Math.PI * 2);
      ctx.fillStyle = pal.bell; ctx.fill();
      ctx.lineWidth = u(1.8); ctx.strokeStyle = pal.ink; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, d.r * 0.25, d.r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = pal.ink; ctx.fill();
      ctx.strokeStyle = pal.ink; ctx.lineWidth = u(1.6);
      ctx.beginPath(); ctx.arc(0, -d.r + 1, 3, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath(); ctx.arc(-d.r * 0.35, -d.r * 0.35, d.r * 0.22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ----------------------------------------------------------- 穿插叠图
  function drawOverlay(canvas, doc, state) {
    const costume = doc.costumes.find((c) => c.id === state.costumeId) || doc.costumes[0];
    const action = doc.actions.find((a) => a.id === state.actionId) || doc.actions[0];
    const frame = state.frame || 0;
    const ana = DAB.analyzeFrame(doc, costume, action, frame);
    const pose = ana.pose, ctx = canvas.getContext("2d");
    const V = createView(canvas, state.bounds || BOUNDS);
    const { u } = V;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineJoin = "round"; ctx.lineCap = "round";

    // 地面参考
    ctx.strokeStyle = "rgba(120,104,80,0.35)"; ctx.lineWidth = u(1);
    ctx.setLineDash([u(4), u(5)]);
    ctx.beginPath(); ctx.moveTo(-90, 102); ctx.lineTo(90, 102); ctx.stroke();
    ctx.setLineDash([]);

    // 目标占位
    for (const t of ana.targets) {
      if (t.kind === "backpack") {
        pathPoly(ctx, t.polygon);
        ctx.fillStyle = "rgba(138,90,59,0.16)"; ctx.fill();
        ctx.strokeStyle = "rgba(111,69,45,0.8)"; ctx.lineWidth = u(1.3); ctx.stroke();
      } else if (t.kind === "prop") {
        pathPoly(ctx, t.polygon);
        ctx.fillStyle = "rgba(201,138,61,0.30)"; ctx.fill();
        ctx.strokeStyle = "#8a5a1f"; ctx.lineWidth = u(1.6); ctx.stroke();
      } else {
        pathPoly(ctx, t.polygon);
        ctx.strokeStyle = "rgba(120,104,80,0.55)"; ctx.lineWidth = u(0.9);
        ctx.setLineDash([u(3), u(3)]); ctx.stroke(); ctx.setLineDash([]);
      }
    }

    // 衣片半透明多边形
    for (const g of ana.garments) {
      pathPoly(ctx, g.polygon);
      ctx.fillStyle = M ? rgba(g.fill || "#888", 0.20) : "rgba(136,136,136,0.2)";
      ctx.fill();
      ctx.strokeStyle = g.edge || "#3a2e28";
      ctx.lineWidth = u(1.5);
      ctx.stroke();
      if (g.flip) {
        const c = M.centroid(g.polygon);
        drawTag(ctx, c, "翻面", "#b33a2e", u);
      }
    }

    // 骨架
    const P = pose.points;
    ctx.strokeStyle = "rgba(58,46,40,0.55)"; ctx.lineWidth = u(1.3);
    const bone = (a, b) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
    bone(P.pelvis, P.chest); bone(P.chest, P.neck);
    bone(P["shoulder.L"], P["shoulder.R"]);
    for (const s of ["L", "R"]) {
      bone(P[`shoulder.${s}`], P[`elbow.${s}`]);
      bone(P[`elbow.${s}`], P[`wrist.${s}`]);
      bone(P[`wrist.${s}`], P[`handTip.${s}`]);
      bone(P[`hip.${s}`], P[`knee.${s}`]);
      bone(P[`knee.${s}`], P[`ankle.${s}`]);
      bone(P[`ankle.${s}`], P[`toe.${s}`]);
    }
    for (const k of ["pelvis", "chest", "neck", "head", "shoulder.L", "shoulder.R",
      "elbow.L", "elbow.R", "wrist.L", "wrist.R", "knee.L", "knee.R", "ankle.L", "ankle.R"]) {
      ctx.beginPath(); ctx.arc(P[k][0], P[k][1], u(2.4), 0, Math.PI * 2);
      ctx.fillStyle = "#6b5d49"; ctx.fill();
    }

    // 设计内交叠小灰点
    if (state.showDesigned !== false) {
      for (const ev of ana.crossings) {
        if (ev.severity === "review") continue;
        ctx.beginPath(); ctx.arc(ev.point[0], ev.point[1], u(1.6), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(169,154,125,0.8)"; ctx.fill();
      }
    }

    // 事件标记：先画符号，再对文字标签做统一防重叠布局
    const labelFont = `600 ${u(10.5)}px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`;
    const hiddenReviewIds = new Set(state.hiddenReviewIds || []);
    const shown = [];
    for (const m of ana.markers) {
      if (m.type === "stale" && m.reviewId && hiddenReviewIds.has(m.reviewId)) continue;
      shown.push(m);
    }
    for (const m of state.extraMarkers || []) shown.push(m);

    for (const m of shown) paintMarkerSymbol(ctx, m, u);

    const tagDefs = [];
    const seenTag = new Set();
    for (const m of shown) {
      const t = markerTagDef(m, u);
      if (!t) continue;
      const key = `${t.text}|${t.p[0].toFixed(1)}|${t.p[1].toFixed(1)}|${t.color}`;
      if (seenTag.has(key)) continue;
      seenTag.add(key);
      tagDefs.push(t);
    }
    layoutTags(ctx, tagDefs, u, labelFont);
    return ana;
  }

  function markerTagDef(m, u) {
    const p = m.point;
    if (m.type === "anchor") {
      return { p, text: m.label || "接点", color: COLORS.anchor,
        ax: p[0] + u(9), ay: p[1] - u(8), align: "left" };
    }
    if (m.type === "pivot") {
      const outerLeft = p[0] < 0;
      return { p, text: m.label || "肩旋转中心", color: COLORS.pivot,
        ax: p[0] + (outerLeft ? -u(10) : u(10)), ay: p[1] - u(10),
        align: outerLeft ? "right" : "left" };
    }
    if (m.type === "cover") {
      return { p, text: m.label || "遮盖", color: COLORS.cover,
        ax: p[0] + u(12), ay: p[1] + u(14), align: "left" };
    }
    if (m.type === "stale") {
      return { p, text: m.label || "旧探针", color: COLORS.stale,
        ax: p[0] + u(10), ay: p[1] + u(16), align: "left" };
    }
    return null;
  }

  function paintMarkerSymbol(ctx, m, u) {
    const p = m.point;
    if (m.type === "anchor") {
      ring(ctx, p, u(6), COLORS.anchor, u(2));
      dot(ctx, p, u(2.2), COLORS.anchor);
    } else if (m.type === "pivot") {
      ring(ctx, p, u(7.5), COLORS.pivot, u(2.2));
      crosshair(ctx, p, u(10), COLORS.pivot, u(1.6));
    } else if (m.type === "cover") {
      ctx.beginPath(); ctx.arc(p[0], p[1], u(10), 0, Math.PI * 2);
      ctx.fillStyle = rgba(COLORS.cover, 0.18); ctx.fill();
      ring(ctx, p, u(10), COLORS.cover, u(2.2));
    } else if (m.type === "crossing") {
      const r = u(6.5);
      ctx.strokeStyle = COLORS.cross; ctx.lineWidth = u(2.4);
      ctx.beginPath();
      ctx.moveTo(p[0] - r, p[1] - r); ctx.lineTo(p[0] + r, p[1] + r);
      ctx.moveTo(p[0] + r, p[1] - r); ctx.lineTo(p[0] - r, p[1] + r);
      ctx.stroke();
    } else if (m.type === "stale") {
      ctx.strokeStyle = COLORS.stale; ctx.lineWidth = u(2);
      ctx.setLineDash([u(3.5), u(3)]);
      ring(ctx, p, u(9), COLORS.stale, u(2));
      ctx.setLineDash([]);
    }
  }

  function tagRect(ax, ay, align, w, pad, h) {
    return align === "right"
      ? { x0: ax - w - pad, x1: ax + pad, y0: ay - h / 2, y1: ay + h / 2 }
      : { x0: ax - pad, x1: ax + w + pad, y0: ay - h / 2, y1: ay + h / 2 };
  }

  function rectsHit(a, b, gap) {
    return !(a.x1 + gap < b.x0 || b.x1 + gap < a.x0 ||
             a.y1 + gap < b.y0 || b.y1 + gap < a.y0);
  }

  function nearestRectPoint(p, r) {
    return [Math.max(r.x0, Math.min(p[0], r.x1)), Math.max(r.y0, Math.min(p[1], r.y1))];
  }

  function layoutTags(ctx, tags, u, font) {
    ctx.font = font;
    const pad = u(4), h = u(16), gap = u(2.5), step = h + gap;
    const minX = BOUNDS.x + 2, maxX = BOUNDS.x + BOUNDS.w - 2;
    const minY = BOUNDS.y + 2, maxY = BOUNDS.y + BOUNDS.h - 2;
    const placed = [];
    for (const t of tags) {
      const w = ctx.measureText(t.text).width;
      const bx = t.ax, by = t.ay;
      const candidates = [
        [bx, by],
        [bx, by + step], [bx, by + 2 * step], [bx, by + 3 * step], [bx, by + 4 * step],
        [bx, by - step],
        [bx + w + gap * 2, by],
        [bx - w - gap * 2, by],
        [bx + w + gap * 2, by + step],
        [bx, by + 5 * step],
      ];
      let pick = null;
      for (const [ax, ay] of candidates) {
        const r = tagRect(ax, ay, t.align, w, pad, h);
        if (r.x0 < minX || r.x1 > maxX || r.y0 < minY || r.y1 > maxY) continue;
        if (placed.some((q) => rectsHit(r, q, gap))) continue;
        pick = [ax, ay, r];
        break;
      }
      if (!pick) pick = [bx, by, tagRect(bx, by, t.align, w, pad, h)];
      t.fx = pick[0]; t.fy = pick[1]; t.box = pick[2];
      placed.push(pick[2]);
    }
    for (const t of tags) {
      if (Math.hypot(t.fx - t.ax, t.fy - t.ay) > u(1.5)) {
        const edge = nearestRectPoint(t.p, t.box);
        ctx.strokeStyle = rgba(t.color, 0.7);
        ctx.lineWidth = u(1);
        ctx.setLineDash([u(2.5), u(2.5)]);
        ctx.beginPath(); ctx.moveTo(t.p[0], t.p[1]); ctx.lineTo(edge[0], edge[1]); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    for (const t of tags) drawTagAt(ctx, t.fx, t.fy, t.text, t.color, u, font, t.align);
  }

  function ring(ctx, p, r, color, lw) {
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke();
  }
  function dot(ctx, p, r, color) {
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  }
  function crosshair(ctx, p, r, color, lw) {
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(p[0] - r, p[1]); ctx.lineTo(p[0] + r, p[1]);
    ctx.moveTo(p[0], p[1] - r); ctx.lineTo(p[0], p[1] + r);
    ctx.stroke();
  }
  function drawTagAt(ctx, posX, posY, text, color, u, font, align) {
    ctx.font = font || `600 ${u(10.5)}px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`;
    ctx.textAlign = align === "right" ? "right" : "left";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width;
    const pad = u(4);
    const x0 = align === "right" ? posX - w - pad : posX - pad;
    roundRectPath(ctx, x0, posY - u(8), w + pad * 2, u(16), u(4));
    ctx.fillStyle = "rgba(255,252,244,0.94)";
    ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = u(1); ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, posX, posY + u(0.5));
    ctx.textAlign = "left";
  }

  function drawTag(ctx, pos, text, color, u, font) {
    drawTagAt(ctx, pos[0], pos[1], text, color, u, font, "left");
  }

  function drawThumb(canvas, doc, costumeId, actionId, frame) {
    canvas._dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || 84, cssH = canvas.clientHeight || 112;
    canvas.width = Math.round(cssW * canvas._dpr);
    canvas.height = Math.round(cssH * canvas._dpr);
    drawActual(canvas, doc, { costumeId, actionId, frame, bounds: THUMB_BOUNDS });
  }

  function resizeCanvas(canvas, cssW, cssH) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas._dpr = dpr;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }

  return { drawActual, drawOverlay, drawThumb, resizeCanvas, BOUNDS, THUMB_BOUNDS, COLORS };
});
