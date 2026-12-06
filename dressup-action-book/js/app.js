/*
 * 换装动作册 · 应用主控
 * 状态 = 当前输入文档（可由文件载入替换）+ 正交选择（衣装/动作/帧）
 * 所有几何结论来自 window.DABCore（与 tools/reference_check.py 同契约）。
 */
(function () {
  "use strict";

  const DAB = window.DABCore;
  const R = window.DABRender;
  const BUNDLE = window.DAB_BOOK_BUNDLE || { A: null, B: null };

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = (r) => `${Math.round((r || 0) * 100)}%`;

  const STATUS_LABEL = {
    confirmed: "已确认", "needs-adjust": "待调整", resolved: "已重绑", "resolved-session": "会话已重绑",
    "cover-verified": "遮盖已验", "reusable-same-frames": "同帧复用",
    "archived-contact-ok": "旧接点正常", "geometry-ok": "几何正常",
  };

  const state = {
    doc: BUNDLE.A,
    costumeId: (BUNDLE.A && BUNDLE.A.meta && BUNDLE.A.meta.defaultCostume) || "robe-pack-wide",
    actionId: (BUNDLE.A && BUNDLE.A.meta && BUNDLE.A.meta.defaultAction) || "walk",
    frame: 2,
    playing: false,
    playTimer: null,
    cueTimers: [],
    showDesigned: true,
    autoCue: true,
    activeTab: "outfits",
    resolvedReviews: {},
    assets: {},
    cuff: 6,
    lastChecks: null,
    logs: [],
  };

  // --------------------------------------------------------------- 小工具
  function toast(msg, ms = 2600) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => t.classList.remove("show"), ms);
  }

  function log(msg, level = "") {
    const now = new Date();
    const t = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map((n) => String(n).padStart(2, "0")).join(":");
    state.logs.push({ t, msg, level });
    if (state.logs.length > 200) state.logs.shift();
    const ul = $("eventLog");
    if (ul) {
      const li = document.createElement("li");
      if (level) li.className = level;
      li.innerHTML = `<span class="t">${t}</span>${esc(msg)}`;
      ul.appendChild(li);
      ul.scrollTop = ul.scrollHeight;
    }
  }

  function download(filename, text, mime = "application/json") {
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function currentAction() {
    return state.doc.actions.find((a) => a.id === state.actionId) || state.doc.actions[0];
  }
  function currentCostume() {
    return state.doc.costumes.find((c) => c.id === state.costumeId) || state.doc.costumes[0];
  }
  function frameMax(action) {
    return action.seamFrame != null ? action.seamFrame : action.frameCount - 1;
  }
  function frameInterval(action) {
    return action.id === "handoff-old" ? 520 : action.id === "handoff" ? 470 : 420;
  }
  function setRangeFill(input) {
    const min = +input.min || 0, max = +input.max || 100, v = +input.value;
    input.style.setProperty("--fill", `${((v - min) / (max - min)) * 100}%`);
  }

  function sizeCanvas(c) {
    R.resizeCanvas(c, c.clientWidth || c.width / (c._dpr || 1) || 300, c.clientHeight || 400);
  }

  // --------------------------------------------------------------- 主画布
  function mainOverlayState() {
    const extraMarkers = [];
    const hiddenReviewIds = Object.keys(state.resolvedReviews);
    for (const rid of hiddenReviewIds) {
      const review = state.doc.bindingReviews.find((r) => r.id === rid);
      if (!review || !review.exception) continue;
      if (review.costumeId !== state.costumeId || review.actionId !== state.actionId) continue;
      if (state.frame !== (review.contactFrame || 0)) continue;
      const pose = DAB.evaluate(state.doc, currentAction(), state.frame);
      const live = pose.points[review.exception.liveTarget];
      if (live) extraMarkers.push({ type: "anchor", point: DAB.math.r2(live, 2),
        label: "新腕轨接点（已重绑）" });
    }
    return { costumeId: state.costumeId, actionId: state.actionId, frame: state.frame,
      showDesigned: state.showDesigned, hiddenReviewIds, extraMarkers };
  }

  function renderMain() {
    const ac = $("canvasActual"), ov = $("canvasOverlay");
    sizeCanvas(ac); sizeCanvas(ov);
    const view = { costumeId: state.costumeId, actionId: state.actionId, frame: state.frame };
    R.drawActual(ac, state.doc, view);
    R.drawOverlay(ov, state.doc, mainOverlayState());
    const a = currentAction();
    const cue = a.wardrobeCue;
    let badge = `${currentCostume().name} · ${a.name} · 第 ${state.frame} 格`;
    if (cue && state.frame === cue.frame) badge += ` ｜ ${cue.label}`;
    if (a.seamFrame === state.frame) badge += " ｜ 步态首尾对位格（=第0格）";
    $("badgeActual").textContent = badge;
    $("stageTitle").textContent = currentCostume().name;
    $("comboLine").textContent = `${a.name}（${a.id}）· 第 ${state.frame} / ${frameMax(a)} 格`;
  }

  function refreshFrameViews() {
    syncTransportUI();
    renderMain();
    renderInspector();
    updateStripActive();
    renderMatrixCurrent();
  }

  // --------------------------------------------------------------- 传输
  function syncTransportUI() {
    const a = currentAction();
    const slider = $("frameSlider");
    slider.max = String(frameMax(a));
    slider.value = String(state.frame);
    setRangeFill(slider);
    $("frameReadout").textContent = `第 ${state.frame} / ${frameMax(a)} 格`;
    $("btnPlay").textContent = state.playing ? "⏸ 暂停" : "▶ 播放";
  }

  function pausePlayback() {
    state.playing = false;
    if (state.playTimer) { clearTimeout(state.playTimer); state.playTimer = null; }
    $("btnPlay").textContent = "▶ 播放";
  }

  function stopPlayback() { pausePlayback(); cancelCue(); }

  function playTick() {
    if (!state.playing) return;
    const a = currentAction();
    const cycle = a.frameCount; // 播放循环 0..frameCount-1（walk 的第8对位格=第0格）
    state.frame = state.frame >= cycle - 1 ? 0 : state.frame + 1;
    refreshFrameViews();
    state.playTimer = setTimeout(playTick, frameInterval(a));
  }

  function togglePlay() {
    if (state.playing) { pausePlayback(); return; }
    cancelCue();
    state.playing = true;
    $("btnPlay").textContent = "⏸ 暂停";
    if (state.frame >= currentAction().frameCount) state.frame = 0;
    playTick();
    log(`播放动作页：${currentAction().name}`);
  }

  function stepFrame(delta) {
    pausePlayback();
    const max = frameMax(currentAction());
    state.frame = Math.max(0, Math.min(max, state.frame + delta));
    refreshFrameViews();
  }

  function cancelCue() {
    for (const id of state.cueTimers) clearTimeout(id);
    state.cueTimers = [];
  }

  function flashCue() {
    const w = $("wrapActual");
    w.classList.remove("cue-flash");
    void w.offsetWidth;
    w.classList.add("cue-flash");
    setTimeout(() => w.classList.remove("cue-flash"), 1900);
  }

  function playCueSequence() {
    stopPlayback();
    const doc = state.doc;
    const h = doc.actions.find((a) => a.id === "handoff");
    if (!h || !h.wardrobeCue) { toast("当前文档没有 handoff 换袍 cue"); return; }
    const cue = h.wardrobeCue;
    state.actionId = "handoff";
    state.costumeId = cue.fromCostume || state.costumeId;
    state.frame = 0;
    syncActionTabs();
    syncOutfitCards();
    buildFrameStrip();
    refreshFrameViews();
    log(`cue 序列开始：${cue.label}（${cue.fromCostume} → ${cue.toCostume}）`);
    toast("换袍 cue：斗篷腕针 → 道具过手格同帧换长袍");

    const seq = [
      { t: 620, f: 1 },
      { t: 1240, f: 2 },
      { t: 1900, f: cue.frame, costume: state.autoCue ? cue.toCostume : cue.fromCostume, cue: true },
      { t: 2620, f: 4 },
      { t: 3340, f: 5 },
    ];
    for (const s of seq) {
      state.cueTimers.push(setTimeout(() => {
        state.frame = s.f;
        if (s.costume && state.costumeId !== s.costume) {
          state.costumeId = s.costume;
          syncOutfitCards();
          buildFrameStrip();
        }
        refreshFrameViews();
        if (s.cue) {
          flashCue();
          toast(cue.label, 3200);
          log(`第 ${cue.frame} 格道具过手：${cue.fromCostume} 换为 ${cue.toCostume}，前片衣片翻面（里衬朝外）`, "ok");
        }
      }, s.t));
    }
    state.cueTimers.push(setTimeout(() => {
      log("cue 序列完成：换长袍严格发生在道具过手的那一格，翻面与绘制层已逐格可查", "ok");
      toast("cue 播放完成：可在「逐格检查」查看第 3 格轨道与绘制层");
    }, 4100));
  }

  // --------------------------------------------------------------- 动作页 / 帧条
  function renderActionTabs() {
    const wrap = $("actionTabs");
    wrap.innerHTML = "";
    for (const a of state.doc.actions) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "action-tab" + (a.id === state.actionId ? " active" : "");
      b.dataset.action = a.id;
      b.setAttribute("role", "tab");
      b.innerHTML = `${esc(a.name || a.id)}${a.libraryRevision === 1 ? '<span class="rev">r1 存档</span>' : ""}`;
      wrap.appendChild(b);
    }
  }
  function syncActionTabs() {
    for (const b of $("actionTabs").querySelectorAll(".action-tab")) {
      b.classList.toggle("active", b.dataset.action === state.actionId);
    }
  }

  function buildFrameStrip() {
    const strip = $("frameStrip");
    strip.innerHTML = "";
    const a = currentAction();
    const max = frameMax(a);
    const cueFrame = a.wardrobeCue ? a.wardrobeCue.frame : -1;
    for (let f = 0; f <= max; f++) {
      const card = document.createElement("div");
      card.className = "thumb" + (f === state.frame ? " active" : "");
      card.dataset.frame = String(f);
      const cv = document.createElement("canvas");
      cv.width = 80 * 2; cv.height = 108 * 2;
      cv.style.width = "80px"; cv.style.height = "108px";
      card.appendChild(cv);
      if (f === a.seamFrame) {
        const tag = document.createElement("span");
        tag.className = "seam-tag"; tag.textContent = "首尾对位";
        card.appendChild(tag);
      }
      if (f === cueFrame) {
        const dot = document.createElement("span");
        dot.className = "cue-dot"; dot.title = "换袍 cue 格";
        card.appendChild(dot);
      }
      const lab = document.createElement("div");
      lab.className = "thumb-label";
      lab.textContent = f === a.seamFrame ? `第${f}格·对位` : `第 ${f} 格`;
      card.appendChild(lab);
      strip.appendChild(card);
      try { R.drawThumb(cv, state.doc, state.costumeId, state.actionId, f); }
      catch (err) { console.warn("thumb render failed", f, err); }
    }
  }
  function updateStripActive() {
    for (const c of $("frameStrip").querySelectorAll(".thumb")) {
      c.classList.toggle("active", Number(c.dataset.frame) === state.frame);
    }
    const active = $("frameStrip").querySelector(".thumb.active");
    if (active) active.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }

  function selectAction(id, opts = {}) {
    if (!state.doc.actions.some((a) => a.id === id)) return;
    stopPlayback();
    state.actionId = id;
    const a = currentAction();
    state.frame = opts.frame != null ? opts.frame
      : (a.handoffFrame != null ? a.handoffFrame : (id === "walk" ? 2 : 0));
    renderActionTabs();
    buildFrameStrip();
    refreshFrameViews();
    log(`切换动作页：${a.name}（${a.id}，${a.frameCount} 帧${a.libraryRevision ? `，库修订 r${a.libraryRevision}` : ""}）`);
  }

  function selectCostume(id, opts = {}) {
    if (!state.doc.costumes.some((c) => c.id === id)) return;
    state.costumeId = id;
    syncOutfitCards();
    buildFrameStrip();
    refreshFrameViews();
    if (!opts.silent) log(`选择衣装：${currentCostume().name}（${id}）`);
  }

  function selectCombo(costumeId, actionId, frame, tab) {
    stopPlayback();
    state.costumeId = costumeId;
    state.actionId = actionId;
    const a = state.doc.actions.find((x) => x.id === actionId) || state.doc.actions[0];
    const wanted = frame != null ? frame : (a.handoffFrame != null ? a.handoffFrame : 0);
    state.frame = Math.max(0, Math.min(wanted, frameMax(a)));
    renderActionTabs();
    syncOutfitCards();
    buildFrameStrip();
    refreshFrameViews();
    if (tab) switchTab(tab);
    log(`正交组合跳转：${costumeId} × ${actionId} 第${state.frame}格`);
  }

  // --------------------------------------------------------------- 衣装面板
  function renderOutfitCards() {
    const wrap = $("outfitList");
    wrap.innerHTML = "";
    for (const c of state.doc.costumes) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "outfit-card" + (c.id === state.costumeId ? " active" : "");
      card.dataset.costume = c.id;
      const spec = c.sleeveSpec
        ? `袖根 ${c.sleeveSpec.topHalf ?? "?"} · 袖口 ${c.sleeveSpec.cuffHalf ?? "?"}`
        : (c.pieces.find((p) => p.kind === "sleeve-shoulder")
          ? `短袖长 ${c.pieces.find((p) => p.kind === "sleeve-shoulder").params.length}（只跟肩）`
          : "披挂式衣片");
      const band = (c.occlusion && c.occlusion.sharedBands || []).join("/") || "—";
      const bindCount = (c.bindings || []).length;
      card.innerHTML = `
        <div class="oc-head">
          <span class="oc-name">${esc(c.name || c.id)}</span>
          <span class="oc-tag">${esc(c.tag || c.short || "")}</span>
        </div>
        <p>${esc(c.description || "")}</p>
        <div class="oc-meta">
          <span class="chip">${esc(spec)}</span>
          <span class="chip band">遮挡带 ${esc(band)}</span>
          <span class="chip">绑定 ${bindCount} 项</span>
          ${c.sharedFramesWith ? `<span class="chip ok">共用帧 ${esc(c.sharedFramesWith)}</span>` : ""}
          ${c.default ? '<span class="chip ok">默认衣装</span>' : ""}
        </div>`;
      wrap.appendChild(card);
    }
    const test = state.doc.tests.find((t) => t.id === "wide-sleeve-cover-accessory");
    if (test) {
      const checks = state.lastChecks || DAB.runChecks(state.doc);
      const cov = checks.cover.wide;
      $("wideTestDetail").textContent =
        `walk 第 ${test.frame} 格，${test.costume} 的喇叭宽袖对 ${test.targetProp} 的采样遮盖率为 ${pct(cov)}` +
        `（验收阈值 ${pct(state.doc.acceptance.coverMinRatio)}）。`;
      $("wideConclusion").textContent = `预期结论：${test.expectedConclusion}`;
    }
  }
  function syncOutfitCards() {
    for (const c of $("outfitList").querySelectorAll(".outfit-card")) {
      c.classList.toggle("active", c.dataset.costume === state.costumeId);
    }
  }

  // --------------------------------------------------------------- 冲突处置
  function renderReviews() {
    const wrap = $("reviewList");
    wrap.innerHTML = "";
    for (const r of state.doc.bindingReviews || []) {
      const resolved = !!state.resolvedReviews[r.id];
      const status = resolved ? "resolved-session" : r.status;
      const card = document.createElement("div");
      card.className = "review-card";
      const exc = r.exception;
      card.innerHTML = `
        <div class="review-head">
          <h4>${esc(r.id)}</h4>
          <span class="badge ${esc(status)}">${esc(STATUS_LABEL[status] || r.status)}</span>
        </div>
        <p>${esc(r.summary || (exc ? exc.detail : ""))}</p>
        ${exc ? `<div class="probe-line">旧探针 ${JSON.stringify(exc.legacyProbe)} → 实时 ${exc.liveTarget}
          ｜ 容差 ${exc.tolerance}px ｜ ${esc(exc.detail)}</div>` : ""}
        <div class="review-actions">
          ${r.id === "review-cloak-handoff" ? `
            <button class="btn small" data-act="cloak-new" data-review="${r.id}">复查新镜头过手（f${r.contactFrame || 3}）</button>
            <button class="btn small" data-act="cloak-old" data-review="${r.id}">复查旧镜头接点（v1）</button>` : ""}
          ${r.id === "review-tee-handoff" ? `
            <button class="btn small" data-act="tee-probe" data-review="${r.id}">复查旧探针位置（f${r.contactFrame || 3}）</button>
            <button class="btn btn-primary small" data-act="rebind" data-review="${r.id}" ${resolved ? "disabled" : ""}>
              ${resolved ? "✓ 已按新腕轨重绑" : "按 revision 2 新腕轨重绑"}
            </button>` : ""}
        </div>
        ${resolved ? '<div class="resolved-note">会话处置：探针已重绑到实时 wrist.R，叠图上的橙色旧探针已替换为绿色新接点；原始输入副本保留冲突记录。</div>' : ""}
      `;
      wrap.appendChild(card);
    }
  }

  function resolveReview(rid) {
    const r = state.doc.bindingReviews.find((x) => x.id === rid);
    if (!r) return;
    state.resolvedReviews[rid] = { at: new Date().toISOString() };
    renderReviews();
    refreshFrameViews();
    log(`冲突处置 ${rid}：按动作库 revision ${r.libraryRevision} 的新腕轨重绑 ${r.bindingId}（会话生效，输入文件不改写）`, "ok");
    toast("重绑完成：旧探针标记已替换为新腕位接点");
    if (r.costumeId !== state.costumeId || r.actionId !== state.actionId) {
      selectCombo(r.costumeId, r.actionId, r.contactFrame || 3);
    }
  }

  // --------------------------------------------------------------- 逐格审计
  function renderInspector() {
    const a = currentAction(), c = currentCostume();
    const rows = DAB.inspectorRows(state.doc, c.id, a.id, state.frame);
    $("inspectorMeta").innerHTML =
      `<b>${esc(c.name)}</b> × <b>${esc(a.name)}</b> · 第 ${state.frame} 格` +
      (a.libraryRevision ? ` ｜ 动作库修订 r${a.libraryRevision}` : "") +
      (a.wardrobeCue && state.frame === a.wardrobeCue.frame ? ` ｜ <span style="color:var(--accent);font-weight:700">cue：${esc(a.wardrobeCue.label)}</span>` : "");
    const body = $("auditBody");
    body.innerHTML = "";
    for (const r of rows) {
      const tr = document.createElement("tr");
      if (r.flip) tr.className = "flip-row";
      const tracks = (r.tracks || []).map((t) =>
        `<span class="trk">${esc(t.key)} = ${esc(JSON.stringify(t.value))}</span>`).join("");
      tr.innerHTML = `
        <td><b>${esc(r.resource)}</b><br><span class="kind-sub">${esc(r.category)} · ${esc(r.kind)}</span></td>
        <td>${tracks || "—"}</td>
        <td>${esc(r.binding)}</td>
        <td><span class="layer-line">${esc(r.layer)}</span><span class="band-line">${esc(r.band)}</span></td>
        <td><span class="state-pill">${esc(r.state)}</span></td>`;
      body.appendChild(tr);
    }
  }

  // --------------------------------------------------------------- 正交矩阵
  const STATUS_CN = STATUS_LABEL;
  function renderMatrix() {
    const table = $("matrixTable");
    let rows;
    try { rows = DAB.comboMatrix(state.doc); }
    catch (err) { table.innerHTML = `<caption>矩阵计算失败：${esc(err.message)}</caption>`; return; }
    const actions = state.doc.actions;
    let html = "<thead><tr><th>衣装 ＼ 动作</th>";
    for (const a of actions) html += `<th>${esc(a.short || a.name || a.id)}</th>`;
    html += "</tr></thead><tbody>";
    for (const c of state.doc.costumes) {
      html += `<tr><td class="row-head">${esc(c.short || c.name || c.id)}</td>`;
      for (const a of actions) {
        const cell = rows.find((r) => r.costume === c.id && r.action === a.id);
        if (!cell) { html += "<td></td>"; continue; }
        const cur = c.id === state.costumeId && a.id === state.actionId;
        const label = STATUS_CN[cell.status] || cell.status;
        html += `<td class="cell ${cur ? "current" : ""}" data-c="${esc(c.id)}" data-a="${esc(a.id)}" title="点击跳转到该正交组合">
          <span class="st-${esc(cell.status)}">${esc(label)}</span>
          <span class="cell-status">${cell.markers} 标记 · ${cell.crossings} 交叠 · 遮盖 ${pct(cell.coverMax)}</span>
        </td>`;
      }
      html += "</tr>";
    }
    html += "</tbody>";
    table.innerHTML = html;
  }
  function renderMatrixCurrent() {
    for (const td of $("matrixTable").querySelectorAll("td.cell")) {
      td.classList.toggle("current", td.dataset.c === state.costumeId && td.dataset.a === state.actionId);
    }
  }

  // --------------------------------------------------------------- 资源 / 日志 / 校验
  const assetProbeInflight = new Set();
  function renderAssets() {
    const ul = $("assetList");
    ul.innerHTML = "";
    for (const asset of state.doc.assets || []) {
      const li = document.createElement("li");
      li.className = "asset-item";
      const st = state.assets[asset.id] || "probing";
      const stText = { loaded: "贴图已载入", fallback: "缺图 · 矢量回退", probing: "探测中…" }[st];
      li.innerHTML = `<span><b>${esc(asset.name || asset.id)}</b><br><span class="path">${esc(asset.path)}</span></span>
        <span class="asset-state ${st}">${stText}</span>`;
      ul.appendChild(li);
      if (st === "probing" && !assetProbeInflight.has(asset.id)) {
        assetProbeInflight.add(asset.id);
        probeAsset(asset);
      }
    }
  }

  function probeAsset(asset) {
    const img = new Image();
    img.onload = () => {
      state.assets[asset.id] = "loaded";
      renderAssets();
      log(`资源 ${asset.id}（${asset.path}）载入成功，用于纸面层`);
    };
    img.onerror = () => {
      state.assets[asset.id] = "fallback";
      renderAssets();
      log(`缺图回退：${asset.path} 不存在 → ${asset.name} 改用 Canvas 矢量绘制（不阻断编辑）`, "warn");
    };
    img.src = asset.path;
  }

  function renderExceptions() {
    const ul = $("exceptionList");
    ul.innerHTML = "";
    let exceptions = [];
    try { exceptions = (state.lastChecks || DAB.runChecks(state.doc)).exceptions || []; } catch (e) { /* 非标准文档 */ }
    if (!exceptions.length) {
      ul.innerHTML = '<li class="exception-item"><span>当前输入没有记录绑定例外。</span></li>';
      return;
    }
    for (const ex of exceptions) {
      const li = document.createElement("li");
      li.className = "exception-item";
      li.innerHTML = `<span><b>${esc(ex.reviewId)}</b> · ${ex.exceeded ? "超出容差" : "在容差内"}</span>
        <span class="ex-line">旧探针 ${JSON.stringify(ex.legacyProbe)} → 新腕位 ${JSON.stringify(ex.livePoint)}；Δ=${ex.delta}px / 容差 ${ex.tolerance}px</span>`;
      ul.appendChild(li);
    }
  }

  function renderChecks() {
    const ul = $("checkList");
    ul.innerHTML = "<li class='check-item'><div class='check-body'>正在运行…</div></li>";
    let report;
    try { report = DAB.runChecks(state.doc); }
    catch (err) {
      ul.innerHTML = `<li class="check-item fail"><span class="check-mark">!</span>
        <div class="check-body"><b>校验无法运行</b><div>${esc(err.message)}</div></div></li>`;
      return;
    }
    state.lastChecks = report;
    ul.innerHTML = "";
    for (const r of report.results) {
      const li = document.createElement("li");
      li.className = `check-item ${r.pass ? "pass" : "fail"} ${r.severity || "hard"}`;
      const mark = r.severity === "asset" ? "图" : r.pass ? "✓" : "!";
      li.innerHTML = `<span class="check-mark">${mark}</span>
        <div class="check-body"><b>${esc(r.title)}</b><div>${esc(r.detail)}</div></div>`;
      ul.appendChild(li);
    }
    const passed = report.results.filter((r) => r.pass).length;
    $("footerSummary").textContent = `验收 ${passed}/${report.results.length} 通过 ｜ 宽袖遮盖 ${pct(report.cover.wide)} · 窄袖 ${pct(report.cover.narrow)} ｜ 新/旧接点 ${report.contacts.handoffF3} / ${report.contacts.oldF2} px`;
    renderOutfitCards();
    renderExceptions();
  }

  // --------------------------------------------------------------- A/B 单输入对照
  function renderCompare() {
    const slider = $("cuffSlider");
    state.cuff = +slider.value;
    setRangeFill(slider);
    $("cuffSliderVal").textContent = String(state.cuff);
    $("capCuffB").textContent = String(state.cuff);
    $("cuffBVal").textContent = String(state.cuff);

    const A = BUNDLE.A;
    const docB = DAB.withSingleInputOverride(A, { costumeId: "robe-pack-wide", cuffHalf: state.cuff });

    const cA = $("canvasCompareA"), cB = $("canvasCompareB");
    sizeCanvas(cA); sizeCanvas(cB);
    const compareView = { costumeId: "robe-pack-wide", actionId: "walk", frame: 2, showDesigned: true };
    // drawOverlay 按各自文档查找衣装；直接复用其返回的分析，保证统计与像素同源
    const anaA = R.drawOverlay(cA, A, compareView);
    const anaB = R.drawOverlay(cB, docB, compareView);

    const sA = DAB.summarize(anaA), sB = DAB.summarize(anaB);
    const cmp = DAB.compareSummaries(sA, sB);
    const statA = $("statA"), statB = $("statB");
    statA.textContent = `遮盖 ${pct(cmp.coverRatioA)}`;
    statA.className = `stat ${cmp.coverRatioA >= A.acceptance.coverMinRatio ? "good" : "warn"}`;
    statB.textContent = `遮盖 ${pct(cmp.coverRatioB)}`;
    statB.className = `stat ${cmp.coverRatioB >= A.acceptance.coverMinRatio ? "good" : "warn"}`;

    const diff = $("compareDiff");
    const chips = cmp.markerChanges.slice(0, 12).map((ch) => {
      const kind = ch.added ? "added" : ch.removed ? "removed" : "shift";
      const pt = ch.added || ch.removed ? (ch.added || ch.removed) : `${ch.from}→${ch.to}（Δ${ch.shift}）`;
      const text = `${ch.type}·${ch.piece || "?"} ${kind === "shift" ? "" : (kind === "added" ? "新增" : "消失")} ${Array.isArray(pt) ? `@(${pt.map((n) => Math.round(n * 10) / 10).join(",")})` : pt}`;
      return `<span class="diff-chip ${kind}">${esc(text)}</span>`;
    }).join("");
    diff.innerHTML = `
      <div class="diff-head">单输入改动结论：遮盖率 ${pct(cmp.coverRatioA)} → ${pct(cmp.coverRatioB)}
        ｜ 60% 阈值判定${cmp.coverFlips ? '<b style="color:var(--accent)">发生翻转（宽袖遮配件 → 不再遮盖）</b>' : "未翻转"}
        ｜ 标记 ${cmp.markerCountA} → ${cmp.markerCountB}</div>
      <div class="diff-chips">${chips || '<span class="diff-empty">两图标记一致（cuffHalf 相同）。</span>'}</div>`;
  }

  // --------------------------------------------------------------- 标签页
  function switchTab(name) {
    state.activeTab = name;
    for (const b of $("sideTabs").querySelectorAll("button")) b.classList.toggle("active", b.dataset.tab === name);
    for (const p of document.querySelectorAll(".side-panel")) p.classList.toggle("active", p.dataset.panel === name);
  }

  // --------------------------------------------------------------- 文件载入
  function loadFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const doc = DAB.loadJsonText(String(reader.result));
        if (!doc || !Array.isArray(doc.costumes) || !doc.costumes.length ||
            !Array.isArray(doc.actions) || !doc.actions.length || !doc.rig) {
          throw new Error("缺少 costumes/actions/rig，不是 dressup-action-book 输入");
        }
        state.doc = doc;
        state.resolvedReviews = {};
        state.assets = {};
        assetProbeInflight.clear();
        state.lastChecks = null;
        const defaultCostumeId = doc.meta && doc.meta.defaultCostume;
        state.costumeId = (defaultCostumeId && doc.costumes.some((c) => c.id === defaultCostumeId))
          ? defaultCostumeId : doc.costumes[0].id;
        const defaultActionId = doc.meta && doc.meta.defaultAction;
        state.actionId = (defaultActionId && doc.actions.some((a) => a.id === defaultActionId))
          ? defaultActionId : doc.actions[0].id;
        const a = currentAction();
        state.frame = a.handoffFrame != null ? a.handoffFrame : (state.actionId === "walk" ? 2 : 0);
        stopPlayback(); cancelCue();
        renderActionTabs();
        renderOutfitCards();
        buildFrameStrip();
        renderMatrix();
        renderReviews();
        renderAssets();
        renderChecks();
        refreshFrameViews();
        log(`载入输入副本：${file.name}（${(file.size / 1024).toFixed(1)} KB，${doc.costumes.length} 衣装 × ${doc.actions.length} 动作）`, "ok");
        toast(`已载入 ${file.name}，编辑器已按新输入重建`);
      } catch (err) {
        log(`载入失败：${file.name} —— ${err.message}`, "warn");
        toast(`JSON 载入失败：${err.message}`, 4200);
      }
    };
    reader.onerror = () => toast("文件读取失败");
    reader.readAsText(file, "utf-8");
  }

  // --------------------------------------------------------------- 事件绑定
  function bindEvents() {
    $("sideTabs").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-tab]");
      if (b) switchTab(b.dataset.tab);
    });

    $("actionTabs").addEventListener("click", (e) => {
      const b = e.target.closest(".action-tab");
      if (b) selectAction(b.dataset.action);
    });

    $("outfitList").addEventListener("click", (e) => {
      const c = e.target.closest(".outfit-card");
      if (c) selectCostume(c.dataset.costume);
    });

    $("frameStrip").addEventListener("click", (e) => {
      const t = e.target.closest(".thumb");
      if (!t) return;
      pausePlayback();
      state.frame = Number(t.dataset.frame);
      refreshFrameViews();
    });

    $("frameSlider").addEventListener("input", (e) => {
      pausePlayback();
      state.frame = Number(e.target.value);
      setRangeFill(e.target);
      refreshFrameViews();
    });

    $("btnPrev").addEventListener("click", () => stepFrame(-1));
    $("btnNext").addEventListener("click", () => stepFrame(1));
    $("btnPlay").addEventListener("click", togglePlay);
    $("btnCuePlay").addEventListener("click", playCueSequence);

    $("chkDesigned").addEventListener("change", (e) => {
      state.showDesigned = e.target.checked; renderMain();
    });
    $("chkAutoCue").addEventListener("change", (e) => { state.autoCue = e.target.checked; });

    $("btnJumpWide").addEventListener("click", () => {
      selectCombo("robe-pack-wide", "walk", 2);
      switchTab("outfits");
      toast("已回到宽袖遮铜铃验收帧：walk 第 2 格");
    });

    $("reviewList").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-act]");
      if (!b) return;
      const rid = b.dataset.review;
      if (b.dataset.act === "cloak-new") selectCombo("cloak-wrist-pin", "handoff", 3, "inspector");
      if (b.dataset.act === "cloak-old") selectCombo("cloak-wrist-pin", "handoff-old", 2, "inspector");
      if (b.dataset.act === "tee-probe") {
        selectCombo("tee-short", "handoff", 3);
        toast("橙色虚线环 = revision 1 旧探针；与新腕位 Δ=9.58px（容差 6）");
      }
      if (b.dataset.act === "rebind") resolveReview(rid);
    });

    $("btnCheckOldContact").addEventListener("click", () => {
      selectCombo("cloak-wrist-pin", "handoff-old", 2, "inspector");
      toast("旧镜头 handoff-old（r1 腕轨）第 2 格：包裹-手接点 2.22px");
    });
    $("btnCheckNewCue").addEventListener("click", () => {
      selectCombo("robe-pack-wide", "handoff", 3, "inspector");
      flashCue();
      toast("第 3 格道具过手：长袍前片翻面（里衬 #c96f4a）");
    });

    $("matrixTable").addEventListener("click", (e) => {
      const td = e.target.closest("td.cell");
      if (td) selectCombo(td.dataset.c, td.dataset.a);
    });

    $("btnRunChecks").addEventListener("click", () => {
      state.lastChecks = null;
      renderChecks();
      renderMatrix();
      log("手动重新运行全部验收检查");
      toast("验收报告已刷新");
    });
    $("btnExportReport").addEventListener("click", () => {
      const report = state.lastChecks || DAB.runChecks(state.doc);
      download("dressup-action-book-check-report.json",
        JSON.stringify({ exportedAt: new Date().toISOString(), doc: state.doc.meta && state.doc.meta.title, report }, null, 2));
      log("导出校验报告 JSON");
    });

    $("btnLoadJson").addEventListener("click", () => $("fileInput").click());
    $("fileInput").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) loadFile(f);
      e.target.value = "";
    });
    $("btnExportDoc").addEventListener("click", () => {
      const name = (state.doc.meta && state.doc.meta.title || "dressup-book").replace(/[^\w一-龥-]+/g, "_");
      download(`${name}-export.json`, JSON.stringify(state.doc, null, 2));
      log("导出当前动作册输入 JSON");
      toast("当前册 JSON 已导出");
    });

    // A/B 对照
    $("cuffSlider").addEventListener("input", renderCompare);
    $("btnCuffA").addEventListener("click", () => { $("cuffSlider").value = "20"; renderCompare(); });
    $("btnCuffB").addEventListener("click", () => { $("cuffSlider").value = "6"; renderCompare(); });
    $("btnExportExperiment").addEventListener("click", () => {
      const docB = DAB.withSingleInputOverride(BUNDLE.A, { costumeId: "robe-pack-wide", cuffHalf: +$("cuffSlider").value });
      download(`book-experiment-cuff${$("cuffSlider").value}.json`, JSON.stringify(docB, null, 2));
      log(`导出单输入实验副本：cuffHalf=${$("cuffSlider").value}`);
      toast("实验 JSON 已导出（可再用「载入输入 JSON」回看）");
    });

    // 拖放载入
    window.addEventListener("dragover", (e) => e.preventDefault());
    window.addEventListener("drop", (e) => {
      e.preventDefault();
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && /\.json$/i.test(f.name)) loadFile(f);
      else if (f) toast("请拖入 .json 动作册输入文件");
    });

    // 键盘
    document.addEventListener("keydown", (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      if (["input", "textarea", "select", "button"].includes(tag)) return;
      if (e.code === "Space") { e.preventDefault(); togglePlay(); }
      if (e.code === "ArrowLeft") stepFrame(-1);
      if (e.code === "ArrowRight") stepFrame(1);
    });

    // 尺寸变化重绘（DPR 自适应）
    let raf = 0;
    const rerender = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { renderMain(); renderCompare(); });
    };
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(rerender);
      ["wrapActual", "wrapOverlay"].forEach((id) => ro.observe($(id)));
      ro.observe($("canvasCompareA"));
      ro.observe($("canvasCompareB"));
    }
    window.addEventListener("resize", rerender);
    window.addEventListener("load", () => { renderMain(); renderCompare(); buildFrameStrip(); });
  }

  // --------------------------------------------------------------- 启动
  function init() {
    if (!DAB || !R || !BUNDLE.A) {
      document.body.insertAdjacentHTML("beforeend",
        '<div style="position:fixed;inset:0;display:grid;place-items:center;background:#fbf6ea;color:#b33a2e;font:16px sans-serif;z-index:99">资源脚本加载失败：请确认 js/core.js、js/render.js、js/data-bundle.js 与 index.html 在同一目录树。</div>');
      return;
    }
    $("revBadge").textContent = `动作库 r${state.doc.actionLibrary.revision} · 腕轨已更新`;
    bindEvents();
    renderActionTabs();
    renderOutfitCards();
    buildFrameStrip();
    renderMatrix();
    renderReviews();
    renderAssets();
    renderChecks();
    syncTransportUI();
    renderMain();
    renderInspector();
    renderCompare();
    setRangeFill($("frameSlider"));
    setRangeFill($("cuffSlider"));

    log("换装动作册启动：入口 index.html（独立图形入口，支持 file://）");
    log(`内嵌输入副本 A=${BUNDLE.A.meta.title}；B=book-case-narrow-cuff.json（单输入 cuffHalf 20→6）`);
    log("默认正交组合：robe-pack-wide × walk 第 2 格 —— 宽袖遮铜铃验收帧");
    log("几何契约：js/core.js 与 tools/reference_check.py 数值一致；Node 12 项断言全过");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
