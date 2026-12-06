/* 由 tools/build_data_bundle.py 生成：内嵌样例 A/B，使 index.html 经 file:// 直接打开也可用。
   A=背包与长袍标准输入副本；B=仅 cuffHalf 20→6 的单输入实验副本。
   修改样例后请重新运行：python3 -I tools/build_data_bundle.py */
window.DAB_BOOK_BUNDLE = {
  A: {
  "schema": "dressup-action-book/input@1",
  "meta": {
    "title": "换装动作册 · 背包与长袍",
    "entry": "index.html",
    "version": "1.0.0",
    "description": "姿势与衣装是正交资源组合：同一套动作帧授权给多套服装，穿插位置由同一套几何参照计算。",
    "defaultCostume": "robe-pack-wide",
    "defaultAction": "walk"
  },
  "rig": {
    "unit": "paper-px",
    "origin": "pelvis",
    "torsoLength": 70,
    "neckLength": 22,
    "headRadius": 19,
    "headOffset": 24,
    "shoulderHalf": 26,
    "upperArmLength": 32,
    "foreArmLength": 30,
    "handCenterOffset": 7,
    "handLength": 12,
    "thighLength": 40,
    "shinLength": 38,
    "footLength": 16,
    "hipOffset": {"L": [-11, 6], "R": [11, 6]},
    "bodyRadius": {"upperArm": 7.5, "foreArm": 6.5, "hand": 6.0, "thigh": 9.0, "shin": 7.5, "foot": 6.0}
  },
  "palette": {
    "ink": "#3a2e28",
    "skin": "#f0c49b",
    "skinShade": "#d9a878",
    "hair": "#4b362b",
    "trousers": "#4c5563",
    "boots": "#3a2f2a",
    "backpack": "#8a5a3b",
    "backpackDark": "#6f452d",
    "strap": "#7c4f33",
    "metal": "#d9b25f",
    "parcel": "#c98a3d",
    "ribbon": "#b33a2e",
    "bell": "#d8a84e",
    "markerAnchor": "#2f8f6b",
    "markerCover": "#2f6fd0",
    "markerCross": "#d2452c",
    "markerStale": "#c98a2e"
  },
  "character": {
    "id": "pack-robe-01",
    "name": "背包与长袍的角色",
    "note": "打开即见：背面旅行背包 + 及踝长袍；背包始终作为角色本体的一部分。",
    "backpack": {
      "id": "backpack-01",
      "name": "旅行背包",
      "anchor": "back",
      "z": 0,
      "layer": "behind-character",
      "center": [0, -56],
      "size": [58, 74],
      "radius": 13,
      "flapHeight": 30,
      "straps": true
    }
  },
  "props": [
    {
      "id": "parcel",
      "name": "道具包裹",
      "kind": "rect",
      "w": 26,
      "h": 19,
      "radius": 4,
      "z": 25,
      "layer": "prop",
      "placement": "tracks",
      "grip": [0, -2]
    },
    {
      "id": "bell",
      "name": "手中配件 · 铜铃",
      "kind": "bell",
      "r": 9,
      "z": 25,
      "layer": "prop",
      "placement": "attach",
      "attach": {"joint": "handCenter.R", "along": 3}
    }
  ],
  "actionLibrary": {
    "revision": 2,
    "previousRevision": 1,
    "updatedTracks": ["wrist.L.offset", "wrist.R.offset"],
    "change": "动作库手腕轨道更新为抓握角；道具过手接点以 revision 2 手腕为准，旧镜头保留 revision 1 归档。",
    "approvedFor": ["cloak-wrist-pin", "tee-short", "robe-pack-wide", "robe-pack-narrow"]
  },
  "actions": [
    {
      "id": "walk",
      "name": "步态循环",
      "page": "动作页 · 行走",
      "frameCount": 8,
      "sampleCount": 9,
      "loop": true,
      "seamFrame": 8,
      "propId": "bell",
      "note": "宽袖与窄袖共用同一套行走帧；第 8 采样点是首尾对位格（= 第 0 格）。",
      "tracks": {
        "root.x": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
        "root.y": [0.0, -1.8, -2.5, -1.8, 0.0, -1.8, -2.5, -1.8, 0.0],
        "root.rot": [0.0, 0.8, 1.2, 0.8, 0.0, -0.8, -1.2, -0.8, 0.0],
        "torso.angle": [-90.0, -87.9, -87.0, -87.9, -90.0, -92.1, -93.0, -92.1, -90.0],
        "upperArm.R.angle": [92.0, 76.4, 70.0, 76.4, 92.0, 107.6, 114.0, 107.6, 92.0],
        "foreArm.R.angle": [102.0, 86.4, 80.0, 86.4, 102.0, 117.6, 124.0, 117.6, 102.0],
        "wrist.R.offset": [-14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0],
        "upperArm.L.angle": [88.0, 103.6, 110.0, 103.6, 88.0, 72.4, 66.0, 72.4, 88.0],
        "foreArm.L.angle": [98.0, 113.6, 120.0, 113.6, 98.0, 82.4, 76.0, 82.4, 98.0],
        "wrist.L.offset": [-14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0],
        "thigh.R.angle": [90.0, 71.6, 64.0, 71.6, 90.0, 108.4, 116.0, 108.4, 90.0],
        "shin.R.angle": [98.0, 95.6, 102.0, 95.6, 98.0, 124.4, 144.0, 124.4, 98.0],
        "foot.R.angle": [160.0, 137.6, 124.0, 137.6, 160.0, 182.4, 194.0, 182.4, 160.0],
        "thigh.L.angle": [90.0, 108.4, 116.0, 108.4, 90.0, 71.6, 64.0, 71.6, 90.0],
        "shin.L.angle": [98.0, 124.4, 144.0, 124.4, 98.0, 95.6, 102.0, 95.6, 98.0],
        "foot.L.angle": [160.0, 182.4, 194.0, 182.4, 160.0, 137.6, 124.0, 137.6, 160.0]
      }
    },
    {
      "id": "handoff",
      "name": "道具过手 · 新镜头",
      "page": "动作页 · 过手（rev2）",
      "frameCount": 6,
      "sampleCount": 6,
      "loop": false,
      "handoffFrame": 3,
      "propId": "parcel",
      "libraryRevision": 2,
      "wardrobeCue": {
        "frame": 3,
        "event": "robe-change",
        "fromCostume": "cloak-wrist-pin",
        "toCostume": "robe-pack-wide",
        "label": "道具过手那一格换长袍"
      },
      "note": "第 3 格双方交接包裹，同时触发换长袍 cue；逐格审计衣片与道具实际使用的轨道和绘制层。",
      "tracks": {
        "root.x": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
        "root.y": [0.0, -1.0, -2.0, -2.0, -1.0, 0.0],
        "root.rot": [0.0, 1.0, 2.0, 2.0, 1.0, 0.0],
        "torso.angle": [-90.0, -88.0, -86.0, -88.0, -90.0, -92.0],
        "upperArm.R.angle": [105.7, 142.9, 57.3, 74.2, 44.1, 105.5],
        "foreArm.R.angle": [65.0, 31.7, 193.0, 207.2, 165.1, 69.4],
        "wrist.R.offset": [-6.0, -12.0, -22.0, -30.0, -24.0, -10.0],
        "upperArm.L.angle": [80.2, 76.7, 128.5, 107.6, 123.4, 65.8],
        "foreArm.L.angle": [108.4, 112.3, 5.3, 337.3, 351.0, 120.3],
        "wrist.L.offset": [6.0, 12.0, 22.0, 30.0, 24.0, 10.0],
        "thigh.R.angle": [92.0, 90.0, 88.0, 90.0, 92.0, 94.0],
        "shin.R.angle": [100.0, 98.0, 96.0, 98.0, 100.0, 102.0],
        "foot.R.angle": [160.0, 158.0, 156.0, 158.0, 160.0, 162.0],
        "thigh.L.angle": [88.0, 90.0, 92.0, 90.0, 88.0, 86.0],
        "shin.L.angle": [96.0, 98.0, 100.0, 98.0, 96.0, 94.0],
        "foot.L.angle": [160.0, 162.0, 164.0, 162.0, 160.0, 158.0],
        "prop.x": [33.6, 32.6, 7.1, 0.0, -7.2, -32.5],
        "prop.y": [-6.0, -31.6, -46.9, -51.4, -46.2, -8.7],
        "prop.angle": [59.0, 19.7, 171.0, 0.0, 15.0, 130.3],
        "prop.owner": ["R", "R", "R", "both", "L", "L"]
      }
    },
    {
      "id": "handoff-old",
      "name": "道具过手 · 旧镜头",
      "page": "动作页 · 过手（v1 归档）",
      "frameCount": 4,
      "sampleCount": 4,
      "loop": false,
      "handoffFrame": 2,
      "propId": "parcel",
      "libraryRevision": 1,
      "note": "动作库手腕更新前的归档镜头，用于验证旧镜头道具接点仍然成立。",
      "tracks": {
        "root.x": [0.0, 0.0, 0.0, 0.0],
        "root.y": [0.0, -1.0, -2.0, 0.0],
        "root.rot": [0.0, 1.0, 2.0, 0.0],
        "torso.angle": [-90.0, -88.0, -88.0, -90.0],
        "upperArm.R.angle": [105.7, 46.7, 78.4, 107.9],
        "foreArm.R.angle": [65.0, 176.5, 208.4, 66.7],
        "wrist.R.offset": [0.0, 0.0, 0.0, 0.0],
        "upperArm.L.angle": [80.2, 133.0, 103.4, 67.6],
        "foreArm.L.angle": [108.4, 6.7, 336.0, 118.3],
        "wrist.L.offset": [0.0, 0.0, 0.0, 0.0],
        "thigh.R.angle": [92.0, 90.0, 88.0, 92.0],
        "shin.R.angle": [100.0, 98.0, 96.0, 100.0],
        "foot.R.angle": [160.0, 158.0, 156.0, 160.0],
        "thigh.L.angle": [88.0, 90.0, 92.0, 88.0],
        "shin.L.angle": [96.0, 98.0, 100.0, 96.0],
        "foot.L.angle": [160.0, 162.0, 164.0, 160.0],
        "prop.x": [33.0, 11.0, 0.1, -31.3],
        "prop.y": [-5.7, -43.6, -55.1, -7.8],
        "prop.angle": [65.0, 176.5, 208.4, 118.3],
        "prop.owner": ["R", "R", "both", "L"]
      }
    }
  ],
  "costumes": [
    {
      "id": "robe-pack-wide",
      "name": "背包长袍 · 宽袖",
      "short": "宽袖长袍",
      "tag": "默认角色",
      "description": "及踝长袍与喇叭宽袖；袖根以肩关节为旋转中心，宽袖口可在行走第 2 格遮住手中铜铃。",
      "default": true,
      "walkFrames": "walk",
      "sleeveSpec": {"topHalf": 12, "elbowHalf": 14, "cuffHalf": 20, "cuffExtend": 14},
      "pieces": [
        {"id": "robe-skirt", "kind": "skirt", "z": 20, "layer": "garment-body", "band": "robe-body", "fill": "#6b7f8f", "edge": "#3f5260", "usesTracks": ["root.x", "root.y", "root.rot"], "params": {"waistHalf": 20, "hemHalf": 56, "length": 94}},
        {"id": "robe-bodice", "kind": "bodice", "z": 21, "layer": "garment-body", "band": "robe-body", "fill": "#6b7f8f", "edge": "#3f5260", "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"waistHalf": 21, "shoulderInset": 2}},
        {"id": "robe-front-panel", "kind": "panel", "z": 22, "layer": "garment-trim", "band": "robe-body", "fill": "#e7d9b8", "edge": "#b9a378", "lining": "#c96f4a", "flipCue": true, "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"halfWidth": 15, "length": 90}},
        {"id": "collar-robe", "kind": "collar", "z": 23, "layer": "garment-trim", "band": "robe-body", "fill": "#e7d9b8", "edge": "#b9a378", "usesTracks": ["torso.angle"], "params": {}},
        {"id": "sleeve.L", "kind": "sleeve-chain", "side": "L", "z": 24, "layer": "garment-sleeve", "band": "sleeve-prop", "fill": "#6b7f8f", "edge": "#3f5260", "specRef": "sleeveSpec", "usesTracks": ["upperArm.L.angle", "foreArm.L.angle", "wrist.L.offset", "root.x", "root.y", "root.rot"], "params": {}},
        {"id": "sleeve.R", "kind": "sleeve-chain", "side": "R", "z": 24, "layer": "garment-sleeve", "band": "sleeve-prop", "fill": "#6b7f8f", "edge": "#3f5260", "specRef": "sleeveSpec", "usesTracks": ["upperArm.R.angle", "foreArm.R.angle", "wrist.R.offset", "root.x", "root.y", "root.rot"], "params": {}}
      ],
      "bindings": [
        {"piece": "robe-skirt", "target": "pelvis", "mode": "follow-root"},
        {"piece": "robe-bodice", "target": "chest", "mode": "follow-spine"},
        {"piece": "robe-front-panel", "target": "waist", "mode": "follow-spine"},
        {"piece": "sleeve.L", "target": "shoulder.L", "mode": "pivot-rotate", "pivotExact": true},
        {"piece": "sleeve.R", "target": "shoulder.R", "mode": "pivot-rotate", "pivotExact": true}
      ],
      "occlusion": {"sharedBands": ["sleeve-prop"], "policy": "local-decoration-first", "note": "宽袖与铜铃/包裹共处 sleeve-prop 遮挡带：若几何判定袖口遮盖配件，则衣片后绘制（覆盖配件）；否则配件在上。"}
    },
    {
      "id": "robe-pack-narrow",
      "name": "背包长袍 · 窄袖",
      "short": "窄袖长袍",
      "tag": "共用行走帧",
      "description": "同一套 walk 行走帧换用窄袖资源；快速换装后仍以肩关节为旋转中心，袖口不再遮住铜铃。",
      "default": false,
      "walkFrames": "walk",
      "sharedFramesWith": "robe-pack-wide",
      "sleeveSpec": {"topHalf": 11, "elbowHalf": 10, "cuffHalf": 8, "cuffExtend": 2},
      "pieces": [
        {"id": "robe-skirt", "kind": "skirt", "z": 20, "layer": "garment-body", "band": "robe-body", "fill": "#6b7f8f", "edge": "#3f5260", "usesTracks": ["root.x", "root.y", "root.rot"], "params": {"waistHalf": 20, "hemHalf": 56, "length": 94}},
        {"id": "robe-bodice", "kind": "bodice", "z": 21, "layer": "garment-body", "band": "robe-body", "fill": "#6b7f8f", "edge": "#3f5260", "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"waistHalf": 21, "shoulderInset": 2}},
        {"id": "robe-front-panel", "kind": "panel", "z": 22, "layer": "garment-trim", "band": "robe-body", "fill": "#e7d9b8", "edge": "#b9a378", "lining": "#c96f4a", "flipCue": true, "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"halfWidth": 15, "length": 90}},
        {"id": "collar-robe", "kind": "collar", "z": 23, "layer": "garment-trim", "band": "robe-body", "fill": "#e7d9b8", "edge": "#b9a378", "usesTracks": ["torso.angle"], "params": {}},
        {"id": "sleeve.L", "kind": "sleeve-chain", "side": "L", "z": 24, "layer": "garment-sleeve", "band": "sleeve-prop", "fill": "#6b7f8f", "edge": "#3f5260", "specRef": "sleeveSpec", "usesTracks": ["upperArm.L.angle", "foreArm.L.angle", "wrist.L.offset", "root.x", "root.y", "root.rot"], "params": {}},
        {"id": "sleeve.R", "kind": "sleeve-chain", "side": "R", "z": 24, "layer": "garment-sleeve", "band": "sleeve-prop", "fill": "#6b7f8f", "edge": "#3f5260", "specRef": "sleeveSpec", "usesTracks": ["upperArm.R.angle", "foreArm.R.angle", "wrist.R.offset", "root.x", "root.y", "root.rot"], "params": {}}
      ],
      "bindings": [
        {"piece": "robe-skirt", "target": "pelvis", "mode": "follow-root"},
        {"piece": "robe-bodice", "target": "chest", "mode": "follow-spine"},
        {"piece": "robe-front-panel", "target": "waist", "mode": "follow-spine"},
        {"piece": "sleeve.L", "target": "shoulder.L", "mode": "pivot-rotate", "pivotExact": true},
        {"piece": "sleeve.R", "target": "shoulder.R", "mode": "pivot-rotate", "pivotExact": true}
      ],
      "occlusion": {"sharedBands": ["sleeve-prop"], "policy": "local-decoration-first", "note": "窄袖口与配件基本不构成遮盖，遮挡带内默认配件在上。"}
    },
    {
      "id": "cloak-wrist-pin",
      "name": "斗篷 · 手腕别针",
      "short": "腕针斗篷",
      "tag": "授权服装 A",
      "description": "斗篷两侧以别针固定在左右手腕，衣片接点直接绑定 wrist 轨道；动作库更新手腕后该份交接已确认。",
      "default": false,
      "walkFrames": "walk",
      "pieces": [
        {"id": "cloak-body", "kind": "cloak-pin", "z": 20, "layer": "garment-cloak", "band": "cloak-prop", "fill": "#7a4a52", "edge": "#54303a", "usesTracks": ["torso.angle", "upperArm.L.angle", "foreArm.L.angle", "wrist.L.offset", "upperArm.R.angle", "foreArm.R.angle", "wrist.R.offset", "root.x", "root.y", "root.rot"], "params": {"shoulderSpread": 7, "hemHalf": 48, "hemDrop": 106}},
        {"id": "cloak-hem-trim", "kind": "hem-trim", "z": 21, "layer": "garment-trim", "band": "cloak-prop", "fill": "#e3c9a0", "edge": "#a9885f", "usesTracks": ["wrist.L.offset", "wrist.R.offset", "root.x", "root.y", "root.rot"], "params": {}},
        {"id": "pin.L", "kind": "pin-hardware", "side": "L", "z": 28, "layer": "hardware", "band": "cloak-prop", "fill": "#d9b25f", "edge": "#8a6420", "target": "wrist.L", "usesTracks": ["upperArm.L.angle", "foreArm.L.angle", "wrist.L.offset"], "params": {}},
        {"id": "pin.R", "kind": "pin-hardware", "side": "R", "z": 28, "layer": "hardware", "band": "cloak-prop", "fill": "#d9b25f", "edge": "#8a6420", "target": "wrist.R", "usesTracks": ["upperArm.R.angle", "foreArm.R.angle", "wrist.R.offset"], "params": {}}
      ],
      "bindings": [
        {"piece": "cloak-body", "target": "wrist.L", "mode": "pin", "anchor": "wrist.L"},
        {"piece": "cloak-body", "target": "wrist.R", "mode": "pin", "anchor": "wrist.R"},
        {"piece": "pin.L", "target": "wrist.L", "mode": "pin"},
        {"piece": "pin.R", "target": "wrist.R", "mode": "pin"}
      ],
      "occlusion": {"sharedBands": ["cloak-prop"], "policy": "pin-anchor-first", "note": "别针接点重合手腕；斗篷与包裹共享遮挡带时按别针锚点与共用过手动作决定覆盖。"}
    },
    {
      "id": "tee-short",
      "name": "短袖 · 只跟肩",
      "short": "跟肩短袖",
      "tag": "授权服装 B",
      "description": "短袖袖片只采样肩→上臂轨道，旋转中心为肩关节，不跟随肘腕；手腕轨道更新后其接点探针仍引用旧值，待动画师调整。",
      "default": false,
      "walkFrames": "walk",
      "pieces": [
        {"id": "tee-body", "kind": "shirt", "z": 20, "layer": "garment-body", "band": "robe-body", "fill": "#3f7d74", "edge": "#27564f", "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"hemHalf": 23, "length": 42, "shoulderInset": 0}},
        {"id": "collar-tee", "kind": "collar", "z": 23, "layer": "garment-trim", "band": "robe-body", "fill": "#e9e2d0", "edge": "#b3a98c", "usesTracks": ["torso.angle"], "params": {}},
        {"id": "sleeve.L", "kind": "sleeve-shoulder", "side": "L", "z": 24, "layer": "garment-sleeve", "band": "sleeve-body", "fill": "#3f7d74", "edge": "#27564f", "usesTracks": ["upperArm.L.angle", "root.x", "root.y", "root.rot"], "params": {"length": 17, "topHalf": 11, "cuffHalf": 10}},
        {"id": "sleeve.R", "kind": "sleeve-shoulder", "side": "R", "z": 24, "layer": "garment-sleeve", "band": "sleeve-body", "fill": "#3f7d74", "edge": "#27564f", "usesTracks": ["upperArm.R.angle", "root.x", "root.y", "root.rot"], "params": {"length": 17, "topHalf": 11, "cuffHalf": 10}}
      ],
      "bindings": [
        {"piece": "tee-body", "target": "chest", "mode": "follow-spine"},
        {"piece": "sleeve.L", "target": "shoulder.L", "mode": "pivot-rotate", "pivotExact": true},
        {"piece": "sleeve.R", "target": "shoulder.R", "mode": "pivot-rotate", "pivotExact": true}
      ],
      "occlusion": {"sharedBands": ["sleeve-body"], "policy": "shoulder-only", "note": "短袖不进入手腕遮挡带；冲突来自过手接点探针的旧引用，而非袖片绑定。"}
    }
  ],
  "bindingReviews": [
    {
      "id": "review-cloak-handoff",
      "costumeId": "cloak-wrist-pin",
      "actionId": "handoff",
      "bindingId": "cloak-body.pin.wristR",
      "libraryRevision": 2,
      "status": "confirmed",
      "contactFrame": 3,
      "summary": "手腕轨道更新后，腕针与新手腕逐格重合；第 3 格包裹与交接手接点距离在容差内，道具交接已确认。"
    },
    {
      "id": "review-tee-handoff",
      "costumeId": "tee-short",
      "actionId": "handoff",
      "bindingId": "tee.contact-probe.shoulderR",
      "libraryRevision": 2,
      "status": "needs-adjust",
      "contactFrame": 3,
      "exception": {
        "type": "stale-contact-reference",
        "detail": "腕轨更新为抓握角后，短袖那份的过手接点探针仍指向 revision 1 的旧腕位，需按新动作重绑。",
        "legacyProbe": [12.0, -44.0],
        "liveTarget": "wrist.R",
        "tolerance": 6.0
      }
    }
  ],
  "assets": [
    {"id": "paper-grain", "name": "纸面颗粒底纹", "path": "assets/paper-grain.svg", "kind": "texture", "usedBy": ["paper"], "required": false},
    {"id": "robe-weave", "name": "长袍织纹贴图", "path": "assets/robe-weave.svg", "kind": "texture", "usedBy": ["robe-pack-wide", "robe-pack-narrow"], "required": false}
  ],
  "acceptance": {
    "gaitMaxDelta": 2.0,
    "coverMinRatio": 0.6,
    "coverMaxRatioNarrow": 0.5,
    "contactMaxDist": 12.0,
    "pivotEpsilon": 0.5,
    "staleProbeMinDelta": 6.0
  },
  "tests": [
    {"id": "wide-sleeve-cover-accessory", "title": "宽袖遮住手中配件", "action": "walk", "frame": 2, "costume": "robe-pack-wide", "targetProp": "bell", "expect": "coverRatio >= 0.6", "expectedConclusion": "同一姿势跨服装可复用"},
    {"id": "narrow-sleeve-reveal-accessory", "title": "窄袖不再遮住配件", "action": "walk", "frame": 2, "costume": "robe-pack-narrow", "targetProp": "bell", "expect": "coverRatio < 0.5"},
    {"id": "gait-loop-align", "title": "步态首尾对位", "action": "walk", "frameFirst": 0, "frameLast": 8, "expect": "maxJointDelta <= 2.0"},
    {"id": "shoulder-pivot-recheck", "title": "换装后重查肩旋转中心", "action": "walk", "costumes": ["robe-pack-wide", "robe-pack-narrow", "tee-short"], "expect": "袖根原点 == shoulder 关节"},
    {"id": "handoff-prop-contact", "title": "新镜头道具接点", "action": "handoff", "frame": 3, "expect": "手-道具接点距离 <= 12"},
    {"id": "old-shot-contact", "title": "旧镜头道具接点回归", "action": "handoff-old", "frame": 2, "expect": "旧腕轨下接点距离 <= 12"}
  ]
}
,
  B: {
  "schema": "dressup-action-book/input@1",
  "meta": {
    "title": "换装动作册 · 背包与长袍",
    "entry": "index.html",
    "version": "1.0.0",
    "description": "姿势与衣装是正交资源组合：同一套动作帧授权给多套服装，穿插位置由同一套几何参照计算。",
    "defaultCostume": "robe-pack-wide",
    "defaultAction": "walk"
  },
  "rig": {
    "unit": "paper-px",
    "origin": "pelvis",
    "torsoLength": 70,
    "neckLength": 22,
    "headRadius": 19,
    "headOffset": 24,
    "shoulderHalf": 26,
    "upperArmLength": 32,
    "foreArmLength": 30,
    "handCenterOffset": 7,
    "handLength": 12,
    "thighLength": 40,
    "shinLength": 38,
    "footLength": 16,
    "hipOffset": {"L": [-11, 6], "R": [11, 6]},
    "bodyRadius": {"upperArm": 7.5, "foreArm": 6.5, "hand": 6.0, "thigh": 9.0, "shin": 7.5, "foot": 6.0}
  },
  "palette": {
    "ink": "#3a2e28",
    "skin": "#f0c49b",
    "skinShade": "#d9a878",
    "hair": "#4b362b",
    "trousers": "#4c5563",
    "boots": "#3a2f2a",
    "backpack": "#8a5a3b",
    "backpackDark": "#6f452d",
    "strap": "#7c4f33",
    "metal": "#d9b25f",
    "parcel": "#c98a3d",
    "ribbon": "#b33a2e",
    "bell": "#d8a84e",
    "markerAnchor": "#2f8f6b",
    "markerCover": "#2f6fd0",
    "markerCross": "#d2452c",
    "markerStale": "#c98a2e"
  },
  "character": {
    "id": "pack-robe-01",
    "name": "背包与长袍的角色",
    "note": "打开即见：背面旅行背包 + 及踝长袍；背包始终作为角色本体的一部分。",
    "backpack": {
      "id": "backpack-01",
      "name": "旅行背包",
      "anchor": "back",
      "z": 0,
      "layer": "behind-character",
      "center": [0, -56],
      "size": [58, 74],
      "radius": 13,
      "flapHeight": 30,
      "straps": true
    }
  },
  "props": [
    {
      "id": "parcel",
      "name": "道具包裹",
      "kind": "rect",
      "w": 26,
      "h": 19,
      "radius": 4,
      "z": 25,
      "layer": "prop",
      "placement": "tracks",
      "grip": [0, -2]
    },
    {
      "id": "bell",
      "name": "手中配件 · 铜铃",
      "kind": "bell",
      "r": 9,
      "z": 25,
      "layer": "prop",
      "placement": "attach",
      "attach": {"joint": "handCenter.R", "along": 3}
    }
  ],
  "actionLibrary": {
    "revision": 2,
    "previousRevision": 1,
    "updatedTracks": ["wrist.L.offset", "wrist.R.offset"],
    "change": "动作库手腕轨道更新为抓握角；道具过手接点以 revision 2 手腕为准，旧镜头保留 revision 1 归档。",
    "approvedFor": ["cloak-wrist-pin", "tee-short", "robe-pack-wide", "robe-pack-narrow"]
  },
  "actions": [
    {
      "id": "walk",
      "name": "步态循环",
      "page": "动作页 · 行走",
      "frameCount": 8,
      "sampleCount": 9,
      "loop": true,
      "seamFrame": 8,
      "propId": "bell",
      "note": "宽袖与窄袖共用同一套行走帧；第 8 采样点是首尾对位格（= 第 0 格）。",
      "tracks": {
        "root.x": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
        "root.y": [0.0, -1.8, -2.5, -1.8, 0.0, -1.8, -2.5, -1.8, 0.0],
        "root.rot": [0.0, 0.8, 1.2, 0.8, 0.0, -0.8, -1.2, -0.8, 0.0],
        "torso.angle": [-90.0, -87.9, -87.0, -87.9, -90.0, -92.1, -93.0, -92.1, -90.0],
        "upperArm.R.angle": [92.0, 76.4, 70.0, 76.4, 92.0, 107.6, 114.0, 107.6, 92.0],
        "foreArm.R.angle": [102.0, 86.4, 80.0, 86.4, 102.0, 117.6, 124.0, 117.6, 102.0],
        "wrist.R.offset": [-14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0],
        "upperArm.L.angle": [88.0, 103.6, 110.0, 103.6, 88.0, 72.4, 66.0, 72.4, 88.0],
        "foreArm.L.angle": [98.0, 113.6, 120.0, 113.6, 98.0, 82.4, 76.0, 82.4, 98.0],
        "wrist.L.offset": [-14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0, -14.0],
        "thigh.R.angle": [90.0, 71.6, 64.0, 71.6, 90.0, 108.4, 116.0, 108.4, 90.0],
        "shin.R.angle": [98.0, 95.6, 102.0, 95.6, 98.0, 124.4, 144.0, 124.4, 98.0],
        "foot.R.angle": [160.0, 137.6, 124.0, 137.6, 160.0, 182.4, 194.0, 182.4, 160.0],
        "thigh.L.angle": [90.0, 108.4, 116.0, 108.4, 90.0, 71.6, 64.0, 71.6, 90.0],
        "shin.L.angle": [98.0, 124.4, 144.0, 124.4, 98.0, 95.6, 102.0, 95.6, 98.0],
        "foot.L.angle": [160.0, 182.4, 194.0, 182.4, 160.0, 137.6, 124.0, 137.6, 160.0]
      }
    },
    {
      "id": "handoff",
      "name": "道具过手 · 新镜头",
      "page": "动作页 · 过手（rev2）",
      "frameCount": 6,
      "sampleCount": 6,
      "loop": false,
      "handoffFrame": 3,
      "propId": "parcel",
      "libraryRevision": 2,
      "wardrobeCue": {
        "frame": 3,
        "event": "robe-change",
        "fromCostume": "cloak-wrist-pin",
        "toCostume": "robe-pack-wide",
        "label": "道具过手那一格换长袍"
      },
      "note": "第 3 格双方交接包裹，同时触发换长袍 cue；逐格审计衣片与道具实际使用的轨道和绘制层。",
      "tracks": {
        "root.x": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
        "root.y": [0.0, -1.0, -2.0, -2.0, -1.0, 0.0],
        "root.rot": [0.0, 1.0, 2.0, 2.0, 1.0, 0.0],
        "torso.angle": [-90.0, -88.0, -86.0, -88.0, -90.0, -92.0],
        "upperArm.R.angle": [105.7, 142.9, 57.3, 74.2, 44.1, 105.5],
        "foreArm.R.angle": [65.0, 31.7, 193.0, 207.2, 165.1, 69.4],
        "wrist.R.offset": [-6.0, -12.0, -22.0, -30.0, -24.0, -10.0],
        "upperArm.L.angle": [80.2, 76.7, 128.5, 107.6, 123.4, 65.8],
        "foreArm.L.angle": [108.4, 112.3, 5.3, 337.3, 351.0, 120.3],
        "wrist.L.offset": [6.0, 12.0, 22.0, 30.0, 24.0, 10.0],
        "thigh.R.angle": [92.0, 90.0, 88.0, 90.0, 92.0, 94.0],
        "shin.R.angle": [100.0, 98.0, 96.0, 98.0, 100.0, 102.0],
        "foot.R.angle": [160.0, 158.0, 156.0, 158.0, 160.0, 162.0],
        "thigh.L.angle": [88.0, 90.0, 92.0, 90.0, 88.0, 86.0],
        "shin.L.angle": [96.0, 98.0, 100.0, 98.0, 96.0, 94.0],
        "foot.L.angle": [160.0, 162.0, 164.0, 162.0, 160.0, 158.0],
        "prop.x": [33.6, 32.6, 7.1, 0.0, -7.2, -32.5],
        "prop.y": [-6.0, -31.6, -46.9, -51.4, -46.2, -8.7],
        "prop.angle": [59.0, 19.7, 171.0, 0.0, 15.0, 130.3],
        "prop.owner": ["R", "R", "R", "both", "L", "L"]
      }
    },
    {
      "id": "handoff-old",
      "name": "道具过手 · 旧镜头",
      "page": "动作页 · 过手（v1 归档）",
      "frameCount": 4,
      "sampleCount": 4,
      "loop": false,
      "handoffFrame": 2,
      "propId": "parcel",
      "libraryRevision": 1,
      "note": "动作库手腕更新前的归档镜头，用于验证旧镜头道具接点仍然成立。",
      "tracks": {
        "root.x": [0.0, 0.0, 0.0, 0.0],
        "root.y": [0.0, -1.0, -2.0, 0.0],
        "root.rot": [0.0, 1.0, 2.0, 0.0],
        "torso.angle": [-90.0, -88.0, -88.0, -90.0],
        "upperArm.R.angle": [105.7, 46.7, 78.4, 107.9],
        "foreArm.R.angle": [65.0, 176.5, 208.4, 66.7],
        "wrist.R.offset": [0.0, 0.0, 0.0, 0.0],
        "upperArm.L.angle": [80.2, 133.0, 103.4, 67.6],
        "foreArm.L.angle": [108.4, 6.7, 336.0, 118.3],
        "wrist.L.offset": [0.0, 0.0, 0.0, 0.0],
        "thigh.R.angle": [92.0, 90.0, 88.0, 92.0],
        "shin.R.angle": [100.0, 98.0, 96.0, 100.0],
        "foot.R.angle": [160.0, 158.0, 156.0, 160.0],
        "thigh.L.angle": [88.0, 90.0, 92.0, 88.0],
        "shin.L.angle": [96.0, 98.0, 100.0, 96.0],
        "foot.L.angle": [160.0, 162.0, 164.0, 160.0],
        "prop.x": [33.0, 11.0, 0.1, -31.3],
        "prop.y": [-5.7, -43.6, -55.1, -7.8],
        "prop.angle": [65.0, 176.5, 208.4, 118.3],
        "prop.owner": ["R", "R", "both", "L"]
      }
    }
  ],
  "costumes": [
    {
      "id": "robe-pack-wide",
      "name": "背包长袍 · 宽袖",
      "short": "宽袖长袍",
      "tag": "默认角色",
      "description": "及踝长袍与喇叭宽袖；袖根以肩关节为旋转中心，宽袖口可在行走第 2 格遮住手中铜铃。",
      "default": true,
      "walkFrames": "walk",
      "sleeveSpec": {"topHalf": 12, "elbowHalf": 14, "cuffHalf": 6, "cuffExtend": 14},
      "pieces": [
        {"id": "robe-skirt", "kind": "skirt", "z": 20, "layer": "garment-body", "band": "robe-body", "fill": "#6b7f8f", "edge": "#3f5260", "usesTracks": ["root.x", "root.y", "root.rot"], "params": {"waistHalf": 20, "hemHalf": 56, "length": 94}},
        {"id": "robe-bodice", "kind": "bodice", "z": 21, "layer": "garment-body", "band": "robe-body", "fill": "#6b7f8f", "edge": "#3f5260", "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"waistHalf": 21, "shoulderInset": 2}},
        {"id": "robe-front-panel", "kind": "panel", "z": 22, "layer": "garment-trim", "band": "robe-body", "fill": "#e7d9b8", "edge": "#b9a378", "lining": "#c96f4a", "flipCue": true, "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"halfWidth": 15, "length": 90}},
        {"id": "collar-robe", "kind": "collar", "z": 23, "layer": "garment-trim", "band": "robe-body", "fill": "#e7d9b8", "edge": "#b9a378", "usesTracks": ["torso.angle"], "params": {}},
        {"id": "sleeve.L", "kind": "sleeve-chain", "side": "L", "z": 24, "layer": "garment-sleeve", "band": "sleeve-prop", "fill": "#6b7f8f", "edge": "#3f5260", "specRef": "sleeveSpec", "usesTracks": ["upperArm.L.angle", "foreArm.L.angle", "wrist.L.offset", "root.x", "root.y", "root.rot"], "params": {}},
        {"id": "sleeve.R", "kind": "sleeve-chain", "side": "R", "z": 24, "layer": "garment-sleeve", "band": "sleeve-prop", "fill": "#6b7f8f", "edge": "#3f5260", "specRef": "sleeveSpec", "usesTracks": ["upperArm.R.angle", "foreArm.R.angle", "wrist.R.offset", "root.x", "root.y", "root.rot"], "params": {}}
      ],
      "bindings": [
        {"piece": "robe-skirt", "target": "pelvis", "mode": "follow-root"},
        {"piece": "robe-bodice", "target": "chest", "mode": "follow-spine"},
        {"piece": "robe-front-panel", "target": "waist", "mode": "follow-spine"},
        {"piece": "sleeve.L", "target": "shoulder.L", "mode": "pivot-rotate", "pivotExact": true},
        {"piece": "sleeve.R", "target": "shoulder.R", "mode": "pivot-rotate", "pivotExact": true}
      ],
      "occlusion": {"sharedBands": ["sleeve-prop"], "policy": "local-decoration-first", "note": "宽袖与铜铃/包裹共处 sleeve-prop 遮挡带：若几何判定袖口遮盖配件，则衣片后绘制（覆盖配件）；否则配件在上。"}
    },
    {
      "id": "robe-pack-narrow",
      "name": "背包长袍 · 窄袖",
      "short": "窄袖长袍",
      "tag": "共用行走帧",
      "description": "同一套 walk 行走帧换用窄袖资源；快速换装后仍以肩关节为旋转中心，袖口不再遮住铜铃。",
      "default": false,
      "walkFrames": "walk",
      "sharedFramesWith": "robe-pack-wide",
      "sleeveSpec": {"topHalf": 11, "elbowHalf": 10, "cuffHalf": 8, "cuffExtend": 2},
      "pieces": [
        {"id": "robe-skirt", "kind": "skirt", "z": 20, "layer": "garment-body", "band": "robe-body", "fill": "#6b7f8f", "edge": "#3f5260", "usesTracks": ["root.x", "root.y", "root.rot"], "params": {"waistHalf": 20, "hemHalf": 56, "length": 94}},
        {"id": "robe-bodice", "kind": "bodice", "z": 21, "layer": "garment-body", "band": "robe-body", "fill": "#6b7f8f", "edge": "#3f5260", "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"waistHalf": 21, "shoulderInset": 2}},
        {"id": "robe-front-panel", "kind": "panel", "z": 22, "layer": "garment-trim", "band": "robe-body", "fill": "#e7d9b8", "edge": "#b9a378", "lining": "#c96f4a", "flipCue": true, "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"halfWidth": 15, "length": 90}},
        {"id": "collar-robe", "kind": "collar", "z": 23, "layer": "garment-trim", "band": "robe-body", "fill": "#e7d9b8", "edge": "#b9a378", "usesTracks": ["torso.angle"], "params": {}},
        {"id": "sleeve.L", "kind": "sleeve-chain", "side": "L", "z": 24, "layer": "garment-sleeve", "band": "sleeve-prop", "fill": "#6b7f8f", "edge": "#3f5260", "specRef": "sleeveSpec", "usesTracks": ["upperArm.L.angle", "foreArm.L.angle", "wrist.L.offset", "root.x", "root.y", "root.rot"], "params": {}},
        {"id": "sleeve.R", "kind": "sleeve-chain", "side": "R", "z": 24, "layer": "garment-sleeve", "band": "sleeve-prop", "fill": "#6b7f8f", "edge": "#3f5260", "specRef": "sleeveSpec", "usesTracks": ["upperArm.R.angle", "foreArm.R.angle", "wrist.R.offset", "root.x", "root.y", "root.rot"], "params": {}}
      ],
      "bindings": [
        {"piece": "robe-skirt", "target": "pelvis", "mode": "follow-root"},
        {"piece": "robe-bodice", "target": "chest", "mode": "follow-spine"},
        {"piece": "robe-front-panel", "target": "waist", "mode": "follow-spine"},
        {"piece": "sleeve.L", "target": "shoulder.L", "mode": "pivot-rotate", "pivotExact": true},
        {"piece": "sleeve.R", "target": "shoulder.R", "mode": "pivot-rotate", "pivotExact": true}
      ],
      "occlusion": {"sharedBands": ["sleeve-prop"], "policy": "local-decoration-first", "note": "窄袖口与配件基本不构成遮盖，遮挡带内默认配件在上。"}
    },
    {
      "id": "cloak-wrist-pin",
      "name": "斗篷 · 手腕别针",
      "short": "腕针斗篷",
      "tag": "授权服装 A",
      "description": "斗篷两侧以别针固定在左右手腕，衣片接点直接绑定 wrist 轨道；动作库更新手腕后该份交接已确认。",
      "default": false,
      "walkFrames": "walk",
      "pieces": [
        {"id": "cloak-body", "kind": "cloak-pin", "z": 20, "layer": "garment-cloak", "band": "cloak-prop", "fill": "#7a4a52", "edge": "#54303a", "usesTracks": ["torso.angle", "upperArm.L.angle", "foreArm.L.angle", "wrist.L.offset", "upperArm.R.angle", "foreArm.R.angle", "wrist.R.offset", "root.x", "root.y", "root.rot"], "params": {"shoulderSpread": 7, "hemHalf": 48, "hemDrop": 106}},
        {"id": "cloak-hem-trim", "kind": "hem-trim", "z": 21, "layer": "garment-trim", "band": "cloak-prop", "fill": "#e3c9a0", "edge": "#a9885f", "usesTracks": ["wrist.L.offset", "wrist.R.offset", "root.x", "root.y", "root.rot"], "params": {}},
        {"id": "pin.L", "kind": "pin-hardware", "side": "L", "z": 28, "layer": "hardware", "band": "cloak-prop", "fill": "#d9b25f", "edge": "#8a6420", "target": "wrist.L", "usesTracks": ["upperArm.L.angle", "foreArm.L.angle", "wrist.L.offset"], "params": {}},
        {"id": "pin.R", "kind": "pin-hardware", "side": "R", "z": 28, "layer": "hardware", "band": "cloak-prop", "fill": "#d9b25f", "edge": "#8a6420", "target": "wrist.R", "usesTracks": ["upperArm.R.angle", "foreArm.R.angle", "wrist.R.offset"], "params": {}}
      ],
      "bindings": [
        {"piece": "cloak-body", "target": "wrist.L", "mode": "pin", "anchor": "wrist.L"},
        {"piece": "cloak-body", "target": "wrist.R", "mode": "pin", "anchor": "wrist.R"},
        {"piece": "pin.L", "target": "wrist.L", "mode": "pin"},
        {"piece": "pin.R", "target": "wrist.R", "mode": "pin"}
      ],
      "occlusion": {"sharedBands": ["cloak-prop"], "policy": "pin-anchor-first", "note": "别针接点重合手腕；斗篷与包裹共享遮挡带时按别针锚点与共用过手动作决定覆盖。"}
    },
    {
      "id": "tee-short",
      "name": "短袖 · 只跟肩",
      "short": "跟肩短袖",
      "tag": "授权服装 B",
      "description": "短袖袖片只采样肩→上臂轨道，旋转中心为肩关节，不跟随肘腕；手腕轨道更新后其接点探针仍引用旧值，待动画师调整。",
      "default": false,
      "walkFrames": "walk",
      "pieces": [
        {"id": "tee-body", "kind": "shirt", "z": 20, "layer": "garment-body", "band": "robe-body", "fill": "#3f7d74", "edge": "#27564f", "usesTracks": ["torso.angle", "root.x", "root.y", "root.rot"], "params": {"hemHalf": 23, "length": 42, "shoulderInset": 0}},
        {"id": "collar-tee", "kind": "collar", "z": 23, "layer": "garment-trim", "band": "robe-body", "fill": "#e9e2d0", "edge": "#b3a98c", "usesTracks": ["torso.angle"], "params": {}},
        {"id": "sleeve.L", "kind": "sleeve-shoulder", "side": "L", "z": 24, "layer": "garment-sleeve", "band": "sleeve-body", "fill": "#3f7d74", "edge": "#27564f", "usesTracks": ["upperArm.L.angle", "root.x", "root.y", "root.rot"], "params": {"length": 17, "topHalf": 11, "cuffHalf": 10}},
        {"id": "sleeve.R", "kind": "sleeve-shoulder", "side": "R", "z": 24, "layer": "garment-sleeve", "band": "sleeve-body", "fill": "#3f7d74", "edge": "#27564f", "usesTracks": ["upperArm.R.angle", "root.x", "root.y", "root.rot"], "params": {"length": 17, "topHalf": 11, "cuffHalf": 10}}
      ],
      "bindings": [
        {"piece": "tee-body", "target": "chest", "mode": "follow-spine"},
        {"piece": "sleeve.L", "target": "shoulder.L", "mode": "pivot-rotate", "pivotExact": true},
        {"piece": "sleeve.R", "target": "shoulder.R", "mode": "pivot-rotate", "pivotExact": true}
      ],
      "occlusion": {"sharedBands": ["sleeve-body"], "policy": "shoulder-only", "note": "短袖不进入手腕遮挡带；冲突来自过手接点探针的旧引用，而非袖片绑定。"}
    }
  ],
  "bindingReviews": [
    {
      "id": "review-cloak-handoff",
      "costumeId": "cloak-wrist-pin",
      "actionId": "handoff",
      "bindingId": "cloak-body.pin.wristR",
      "libraryRevision": 2,
      "status": "confirmed",
      "contactFrame": 3,
      "summary": "手腕轨道更新后，腕针与新手腕逐格重合；第 3 格包裹与交接手接点距离在容差内，道具交接已确认。"
    },
    {
      "id": "review-tee-handoff",
      "costumeId": "tee-short",
      "actionId": "handoff",
      "bindingId": "tee.contact-probe.shoulderR",
      "libraryRevision": 2,
      "status": "needs-adjust",
      "contactFrame": 3,
      "exception": {
        "type": "stale-contact-reference",
        "detail": "腕轨更新为抓握角后，短袖那份的过手接点探针仍指向 revision 1 的旧腕位，需按新动作重绑。",
        "legacyProbe": [12.0, -44.0],
        "liveTarget": "wrist.R",
        "tolerance": 6.0
      }
    }
  ],
  "assets": [
    {"id": "paper-grain", "name": "纸面颗粒底纹", "path": "assets/paper-grain.svg", "kind": "texture", "usedBy": ["paper"], "required": false},
    {"id": "robe-weave", "name": "长袍织纹贴图", "path": "assets/robe-weave.svg", "kind": "texture", "usedBy": ["robe-pack-wide", "robe-pack-narrow"], "required": false}
  ],
  "acceptance": {
    "gaitMaxDelta": 2.0,
    "coverMinRatio": 0.6,
    "coverMaxRatioNarrow": 0.5,
    "contactMaxDist": 12.0,
    "pivotEpsilon": 0.5,
    "staleProbeMinDelta": 6.0
  },
  "tests": [
    {"id": "wide-sleeve-cover-accessory", "title": "宽袖遮住手中配件", "action": "walk", "frame": 2, "costume": "robe-pack-wide", "targetProp": "bell", "expect": "coverRatio >= 0.6", "expectedConclusion": "同一姿势跨服装可复用"},
    {"id": "narrow-sleeve-reveal-accessory", "title": "窄袖不再遮住配件", "action": "walk", "frame": 2, "costume": "robe-pack-narrow", "targetProp": "bell", "expect": "coverRatio < 0.5"},
    {"id": "gait-loop-align", "title": "步态首尾对位", "action": "walk", "frameFirst": 0, "frameLast": 8, "expect": "maxJointDelta <= 2.0"},
    {"id": "shoulder-pivot-recheck", "title": "换装后重查肩旋转中心", "action": "walk", "costumes": ["robe-pack-wide", "robe-pack-narrow", "tee-short"], "expect": "袖根原点 == shoulder 关节"},
    {"id": "handoff-prop-contact", "title": "新镜头道具接点", "action": "handoff", "frame": 3, "expect": "手-道具接点距离 <= 12"},
    {"id": "old-shot-contact", "title": "旧镜头道具接点回归", "action": "handoff-old", "frame": 2, "expect": "旧腕轨下接点距离 <= 12"}
  ]
}

};
