// =========================================================================
// Level 8 中间房间 · 顶部三连指挥大屏（整体翻新 · 指挥系统统一标准）
// 职责：
//   - 严格沿用原三屏外框梯形几何坐标（1055..2145, y: 490..820），不动墙体/碰撞/道具/玩法逻辑。
//   - 对标东侧主控室五联屏与站台安检扫描屏：2× 超采样静态底座烘焙 + 60fps 轻量动态层，全链路 shadowBlur = 0，
//     视口外自动裁剪；三屏共用统一机加工暗钢外框、标题栏、底部状态栏/滚动日志、同步跳秒时钟与统一状态色。
//   - 三屏主题与色板严格区分：
//       * 左屏 (INFERNAL DEEP MONITOR)：唯一暖色屏（暗红黑底 + 深红/熔岩橙/硫磺黄），对应地狱三区真实俯视地形、
//         三头地狱犬精细解剖线图、暴怒变体对照小窗（湿亮红+滴翡翠液）与实时读数，含橙色扫线与克制信号故障。
//       * 中屏 (GLOBAL STRATEGIC COMMAND — WORLD THEATER MAP)：完全照东侧主控室蓝屏 EAST_PAL.retro* 配色，
//         真实大陆轮廓与经纬网，精确标定 6 处行动节点（含莫斯科→伊尔库茨克西伯利亚铁路段与当前节点呼吸闪烁）。
//       * 右屏 (PERSONNEL & TRAIN TELEMETRY)：完全照东侧主控室亮绿屏 EAST_PAL.mfd* (#00FF66) 配色，
//         3 名人员实时滚动心电图、6 节满编装甲列车停靠图（车厢无字+图例+SPEED 0 KM/H DOCKED）与右侧房间
//         三项子系统实时只读状态小窗（站台/潜艇船坞/停机坪）。
// =========================================================================

import { getDrydockWaterState } from './level7_test_submarine.js';
import { getGantryCraneCycleState, getLoadingCraneCycleState } from './level7_test_cranes.js';

const MODULE_START_MS = Date.now();

// -------------------------------------------------------------------------
// 1. 统一指挥系统配色与硬件材质（严格复用东侧主控室实际色值）
// -------------------------------------------------------------------------
const PAL = {
    // 统一机加工暗钢外框（取自 level7_test_east_console.js EAST_PAL）
    ink: '#070b10',
    bezelSpec: '#9cb4c9',
    bezelHi: '#445a6e',
    bezelMid: '#263544',
    bezelBase: '#1d2935',
    bezelDark: '#16202a',
    bezelDeep: '#0f1720',

    // 三屏统一状态色（正常绿 / 警告黄 / 危险红）
    stOk: '#22c55e',
    stOkBright: '#00FF66',
    stWarn: '#fbbf24',
    stDanger: '#ef4444',
    stDangerHi: '#f87171',

    // 左屏暖色（深红 / 熔岩橙 / 硫磺黄，暗红黑底）
    warmBg0: '#100303',
    warmBg1: '#1d0605',
    warmBg2: '#2c0a07',
    warmGrid: 'rgba(234, 88, 12, 0.14)',
    warmDim: 'rgba(185, 28, 28, 0.30)',
    warmDeep: '#7f1d1d',
    warmRed: '#dc2626',
    warmRedHi: '#ef4444',
    warmLava: '#ea580c',
    warmOrange: '#f97316',
    warmOrangeHi: '#fb923c',
    warmSulfur: '#eab308',
    warmYellow: '#facc15',
    warmHot: '#fde047',
    warmEmerald: '#34d399',
    warmEmeraldHi: '#6ee7b7',

    // 中屏蓝色（完全照抄 level7_test_east_console.js EAST_PAL.retro*）
    retroBg: '#061138',
    retroBgSoft: '#0b205c',
    retroDim: 'rgba(31, 93, 181, 0.26)',
    retroMid: '#1f5db5',
    retroMain: '#47a6ff',
    retroBright: '#7ecbff',
    retroHot: '#d6efff',
    mapCleared: '#16a34a',
    mapClearedHi: '#22c55e',
    mapActive: '#ff4d2e',
    mapActiveHi: '#ff8a65',

    // 右屏亮绿（完全照抄 level7_test_east_console.js EAST_PAL.mfd*）
    mfdBg: '#020a05',
    mfdBgSoft: '#061c0e',
    mfdGrid: 'rgba(0, 255, 102, 0.12)',
    mfdDim: 'rgba(0, 184, 74, 0.22)',
    mfdMid: '#00b84a',
    mfdMain: '#00FF66',
    mfdHi: '#33ff85',
    mfdPeak: '#99ffc2',
};

// 三屏原始梯形外轮廓（严守既有坐标）
const POLY_LEFT = [
    [1055, 490], [1403, 490], [1445, 740], [1110, 820],
];
const POLY_CENTER = [
    [1403, 490], [1797, 490], [1755, 740], [1445, 740],
];
const POLY_RIGHT = [
    [1797, 490], [2145, 490], [2090, 820], [1755, 740],
];

// 静态缓存外接包围盒
const BOX_X = 1048;
const BOX_Y = 484;
const BOX_W = 1104; // 1048..2152
const BOX_H = 344;  // 484..828

// -------------------------------------------------------------------------
// 2. 真实地图数据：地狱深渊三区真实轮廓（直取 level0_test.js 2300×1000 实测坐标）
// -------------------------------------------------------------------------
const L0_WORLD_W = 2300;
const L0_WORLD_H = 1000;

const L0_FROZEN_LAKE = [
    [250, 250], [500, 180], [750, 280], [830, 500],
    [700, 720], [430, 780], [200, 620], [170, 400],
];
const L0_ZONE1_STALAGMITES = [
    [360, 305, 22], [710, 565, 24], [290, 565, 22], [720, 290, 22],
];
const L0_ZONE1_ROCKS = [
    [500, 140, 62, 34], [515, 840, 66, 36],
];

const L0_NORTH_MAGMA = [
    [960, 120], [1240, 100], [1380, 280], [1260, 400], [1040, 360], [910, 250],
];
const L0_SOUTH_MAGMA = [
    [1000, 600], [1280, 550], [1520, 720], [1700, 660],
    [1650, 880], [1380, 920], [1080, 860], [920, 750],
];
const L0_VOLCANO = [
    [1380, 400], [1450, 320], [1550, 330], [1620, 390], [1640, 480],
    [1600, 570], [1480, 600], [1390, 540], [1360, 460],
];
const L0_ZONE2_ROCKS = [
    [1160, 230, 38, 28], [1285, 710, 44, 30], [1110, 465, 24, 24], [1615, 205, 24, 24],
];

const L0_ALTAR_HEX = [
    [1890, 440], [1950, 440], [1990, 500], [1950, 560], [1890, 560], [1850, 500],
];
const L0_MONOLITHS = [
    [1815, 335], [1815, 675], [2065, 335], [2065, 675],
];
const L0_GATEKEEPERS = [
    [2220, 310, 62, 62], [2225, 665, 65, 65],
];

// 左屏地图绘制区（精确落于左屏上盒内部）
const L0_MAP_RECT = { x: 1088, y: 534, w: 308, h: 76 };
function l0ToMap(wx, wy) {
    return [
        L0_MAP_RECT.x + ((wx - 80) / (L0_WORLD_W - 100)) * L0_MAP_RECT.w,
        L0_MAP_RECT.y + ((wy - 50) / (L0_WORLD_H - 90)) * L0_MAP_RECT.h,
    ];
}

// -------------------------------------------------------------------------
// 3. 中屏真实世界地图投影与大陆轮廓（北半球战区宽幅投影 lon:-132..+144, lat:-6..+74，
//    水平 1.19 px/° × 垂直 1.45 px/°，比例贴合北纬 35°~55° 真实地貌观感，杜绝瘦高拉伸）
// -------------------------------------------------------------------------
const WMAP = {
    x: 1436,
    y: 520,
    w: 328,
    h: 116,
    lonMin: -132,
    lonMax: 144,
    latMin: -6,
    latMax: 74,
};

function geoToMap(lat, lon) {
    const x = WMAP.x + ((lon - WMAP.lonMin) / (WMAP.lonMax - WMAP.lonMin)) * WMAP.w;
    const y = WMAP.y + ((WMAP.latMax - lat) / (WMAP.latMax - WMAP.latMin)) * WMAP.h;
    return [x, y];
}

// 高辨识度真实大陆轮廓（[lon, lat] 经纬度折线，按真实海岸线绘制）
const WORLD_CONTINENTS = [
    // 北美洲（阿拉斯加→加拿大→美国→墨西哥→中美地峡）
    [
        [-138, 69], [-125, 70], [-110, 68], [-94, 68], [-82, 63], [-78, 53], [-64, 60],
        [-55, 52], [-60, 46], [-67, 45], [-70, 42], [-75, 35], [-81, 30], [-81, 25],
        [-84, 30], [-90, 29], [-97, 26], [-96, 19], [-88, 21], [-83, 15], [-78, 8],
        [-82, 8], [-87, 13], [-93, 15], [-105, 20], [-110, 24], [-115, 31], [-120, 34],
        [-124, 41], [-124, 48], [-131, 55], [-138, 60],
    ],
    // 格陵兰
    [
        [-52, 60], [-42, 60], [-32, 68], [-20, 73], [-42, 74], [-56, 72], [-54, 66],
    ],
    // 南美洲
    [
        [-78, 9], [-71, 12], [-61, 10], [-50, 2], [-35, -6], [-39, -15], [-42, -23],
        [-52, -33], [-62, -40], [-67, -50], [-73, -51], [-74, -40], [-71, -30],
        [-71, -18], [-81, -5], [-79, 2],
    ],
    // 英国与爱尔兰
    [
        [-6, 50], [1.5, 51], [1.5, 53], [-2, 57], [-5, 58], [-6, 55], [-5, 52],
    ],
    // 欧亚大陆主体（伊比利亚→西欧→北欧→西伯利亚→远东→东亚→东南亚→印度→中东→地中海）
    [
        [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 58], [5, 61],
        [14, 68], [28, 71], [44, 67], [60, 70], [76, 72], [104, 73], [128, 72],
        [152, 68], [154, 60], [142, 54], [136, 45], [129, 39], [126, 35], [121, 39],
        [122, 31], [116, 23], [108, 21], [109, 12], [103, 2], [100, 14], [96, 16],
        [89, 22], [80, 13], [77, 8], [72, 20], [67, 25], [56, 26], [50, 29],
        [58, 22], [52, 16], [44, 13], [39, 22], [35, 30], [36, 36], [27, 37],
        [26, 41], [20, 40], [14, 45], [16, 40], [12, 42], [7, 44], [3, 42], [-5, 36],
    ],
    // 非洲
    [
        [-6, 35], [10, 37], [15, 32], [25, 32], [33, 31], [38, 21], [43, 12],
        [51, 11], [45, 2], [40, -10], [35, -24], [28, -33], [18, -34], [14, -22],
        [12, -6], [9, 4], [0, 5], [-8, 5], [-16, 12], [-17, 15], [-13, 27],
    ],
    // 马达加斯加
    [
        [44, -25], [47, -25], [50, -13], [48, -12], [44, -19],
    ],
    // 日本列岛
    [
        [130, 32], [135, 34], [140, 36], [142, 41], [145, 44], [141, 45], [138, 39], [132, 34],
    ],
    // 东南亚岛屿（苏门答腊/爪哇/婆罗洲）
    [
        [96, 5], [105, -6], [114, -8], [104, -7], [95, 4],
    ],
    [
        [109, 2], [118, 6], [118, -3], [111, -3],
    ],
    // 澳大利亚
    [
        [114, -22], [122, -17], [130, -12], [137, -15], [142, -11], [146, -18],
        [153, -27], [150, -37], [141, -38], [135, -34], [124, -33], [115, -34], [113, -26],
    ],
];

// 6 处真实坐标行动节点（严守对照表：洛杉矶/苏黎世/摩纳哥/伦敦/莫斯科/伊尔库茨克）
const CAMPAIGN_NODES = [
    {
        id: 'LOC-01',
        code: 'AIRPORT',
        city: 'LOS ANGELES',
        short: 'LAX',
        lat: 33.9,
        lon: -118.4,
        latStr: '33.9°N',
        lonStr: '118.4°W',
        status: 'CLEARED',
        labelDx: 8,
        labelDy: 15,
        align: 'left',
    },
    {
        id: 'LOC-02',
        code: 'BANK',
        city: 'ZURICH',
        short: 'ZUR',
        lat: 47.3,
        lon: 8.5,
        latStr: '47.3°N',
        lonStr: '8.5°E',
        status: 'CLEARED',
        labelDx: 10,
        labelDy: 14,
        align: 'left',
    },
    {
        id: 'LOC-03',
        code: 'YACHT',
        city: 'MONACO',
        short: 'MCO',
        lat: 43.7,
        lon: 7.4,
        latStr: '43.7°N',
        lonStr: '7.4°E',
        status: 'CLEARED',
        labelDx: -18,
        labelDy: 16,
        align: 'right',
    },
    {
        id: 'LOC-04',
        code: 'HOTEL',
        city: 'LONDON',
        short: 'LON',
        lat: 51.5,
        lon: -0.1,
        latStr: '51.5°N',
        lonStr: '0.1°W',
        status: 'CLEARED',
        labelDx: -16,
        labelDy: -13,
        align: 'right',
    },
    {
        id: 'LOC-05',
        code: 'STATION',
        city: 'MOSCOW',
        short: 'MOW',
        lat: 55.7,
        lon: 37.6,
        latStr: '55.7°N',
        lonStr: '37.6°E',
        status: 'CLEARED',
        labelDx: 0,
        labelDy: -13,
        align: 'center',
    },
    {
        id: 'LOC-06',
        code: 'CMD/RAIL',
        city: 'IRKUTSK',
        short: 'IKT',
        lat: 52.3,
        lon: 104.3,
        latStr: '52.3°N',
        lonStr: '104.3°E',
        status: 'ACTIVE',
        labelDx: -2,
        labelDy: 18,
        align: 'center',
    },
];

// 西伯利亚铁路弯折航路点（莫斯科 → 叶卡捷琳堡 → 新西伯利亚 → 克拉斯诺亚尔斯克 → 伊尔库茨克/贝加尔湖）
const TRANS_SIB_POINTS = [
    [55.7, 37.6],
    [56.8, 60.6],
    [55.0, 82.9],
    [56.0, 92.8],
    [52.3, 104.3],
];

// -------------------------------------------------------------------------
// 4. 通用绘图工具（无 shadowBlur，克制高效）
// -------------------------------------------------------------------------
function tracePoly(ctx, pts) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
}

function insetPoly(pts, inset) {
    // 计算质心并向内收缩（保持梯形平行边）
    let cx = 0;
    let cy = 0;
    for (const p of pts) {
        cx += p[0];
        cy += p[1];
    }
    cx /= pts.length;
    cy /= pts.length;
    // 更精准的边向内平移（按每条边内法线求交点）
    const edges = [];
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const len = Math.hypot(dx, dy) || 1;
        let nx = -dy / len;
        let ny = dx / len;
        // 指向质心方向
        if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) {
            nx = -nx;
            ny = -ny;
        }
        edges.push({
            x1: a[0] + nx * inset,
            y1: a[1] + ny * inset,
            x2: b[0] + nx * inset,
            y2: b[1] + ny * inset,
        });
    }
    const out = [];
    for (let i = 0; i < edges.length; i++) {
        const e1 = edges[(i + edges.length - 1) % edges.length];
        const e2 = edges[i];
        const a1 = e1.y2 - e1.y1;
        const b1 = e1.x1 - e1.x2;
        const c1 = a1 * e1.x1 + b1 * e1.y1;
        const a2 = e2.y2 - e2.y1;
        const b2 = e2.x1 - e2.x2;
        const c2 = a2 * e2.x1 + b2 * e2.y1;
        const det = a1 * b2 - a2 * b1;
        if (Math.abs(det) < 1e-6) {
            out.push([e2.x1, e2.y1]);
        } else {
            out.push([(b2 * c1 - b1 * c2) / det, (a1 * c2 - a2 * c1) / det]);
        }
    }
    return out;
}

const INNER_LEFT = insetPoly(POLY_LEFT, 5.5);
const INNER_CENTER = insetPoly(POLY_CENTER, 5.5);
const INNER_RIGHT = insetPoly(POLY_RIGHT, 5.5);

function drawMachinedBezel(ctx, outerPoly, innerPoly, accentStroke, bgGrad) {
    // 1. 底座投影
    ctx.save();
    ctx.translate(0, 2.5);
    tracePoly(ctx, outerPoly);
    ctx.fillStyle = 'rgba(4, 7, 12, 0.55)';
    ctx.fill();
    ctx.restore();

    // 2. 机加工黑铁蓝钢外框（同东侧主控室金属材质）
    const minX = Math.min(...outerPoly.map((p) => p[0]));
    const maxX = Math.max(...outerPoly.map((p) => p[0]));
    const minY = Math.min(...outerPoly.map((p) => p[1]));
    const maxY = Math.max(...outerPoly.map((p) => p[1]));
    const frameGrad = ctx.createLinearGradient(minX, minY, maxX, maxY);
    frameGrad.addColorStop(0.0, PAL.bezelHi);
    frameGrad.addColorStop(0.28, PAL.bezelMid);
    frameGrad.addColorStop(0.68, PAL.bezelBase);
    frameGrad.addColorStop(1.0, PAL.bezelDeep);

    tracePoly(ctx, outerPoly);
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 顶部倒角冷金属高光棱
    ctx.strokeStyle = 'rgba(156, 180, 201, 0.58)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(outerPoly[0][0] + 2, outerPoly[0][1] + 1.2);
    ctx.lineTo(outerPoly[1][0] - 2, outerPoly[1][1] + 1.2);
    ctx.stroke();

    // 四角紧固铆钉
    for (let i = 0; i < outerPoly.length; i++) {
        const rx = outerPoly[i][0] * 0.52 + innerPoly[i][0] * 0.48;
        const ry = outerPoly[i][1] * 0.52 + innerPoly[i][1] * 0.48;
        ctx.fillStyle = PAL.ink;
        ctx.beginPath();
        ctx.arc(rx, ry, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PAL.bezelSpec;
        ctx.beginPath();
        ctx.arc(rx - 0.35, ry - 0.35, 1.15, 0, Math.PI * 2);
        ctx.fill();
    }

    // 3. 屏面内凹槽 + 屏底渐变 + 细主题镶边
    tracePoly(ctx, innerPoly);
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = accentStroke;
    ctx.lineWidth = 1.0;
    ctx.stroke();
}

function drawScanlinesAndGlass(ctx, innerPoly, scanColor) {
    const minX = Math.min(...innerPoly.map((p) => p[0]));
    const maxX = Math.max(...innerPoly.map((p) => p[0]));
    const minY = Math.min(...innerPoly.map((p) => p[1]));
    const maxY = Math.max(...innerPoly.map((p) => p[1]));

    ctx.save();
    tracePoly(ctx, innerPoly);
    ctx.clip();

    // 细微水平扫描线纹理
    ctx.strokeStyle = scanColor;
    ctx.lineWidth = 0.7;
    for (let y = Math.floor(minY); y <= maxY; y += 3) {
        ctx.beginPath();
        ctx.moveTo(minX, y + 0.5);
        ctx.lineTo(maxX, y + 0.5);
        ctx.stroke();
    }

    // 克制玻璃斜向微反光带
    ctx.beginPath();
    ctx.moveTo(innerPoly[0][0], innerPoly[0][1]);
    ctx.lineTo(innerPoly[0][0] + (innerPoly[1][0] - innerPoly[0][0]) * 0.44, innerPoly[0][1]);
    ctx.lineTo(innerPoly[3][0] + (innerPoly[2][0] - innerPoly[3][0]) * 0.16, innerPoly[3][1]);
    ctx.lineTo(innerPoly[3][0], innerPoly[3][1]);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
    ctx.fill();

    // 内边暗角压边
    tracePoly(ctx, innerPoly);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 3.0;
    ctx.stroke();

    ctx.restore();
}

function drawPanelBox(ctx, x, y, w, h, fillStyle, strokeStyle, cornerColor) {
    ctx.fillStyle = fillStyle;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x, y, w, h);
    if (cornerColor) {
        const c = 4.5;
        ctx.strokeStyle = cornerColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y + c); ctx.lineTo(x, y); ctx.lineTo(x + c, y);
        ctx.moveTo(x + w - c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + c);
        ctx.moveTo(x, y + h - c); ctx.lineTo(x, y + h); ctx.lineTo(x + c, y + h);
        ctx.moveTo(x + w - c, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - c);
        ctx.stroke();
    }
}

function formatSyncedClock(timeSec) {
    // 基地统一时钟（以 14:32:00 UTC+8 为任务起始基点，三屏严格同步跳秒）
    const totalSec = Math.floor(14 * 3600 + 32 * 60 + Math.max(0, timeSec));
    const hh = String(Math.floor(totalSec / 3600) % 24).padStart(2, '0');
    const mm = String(Math.floor(totalSec / 60) % 60).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
}

function drawScrollingLog(ctx, x, y, w, h, textColor, messages, timeSec, speedPxPerSec) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const joined = messages.join('   //   ') + '   //   ';
    ctx.font = 'bold 6.5px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const textW = Math.max(120, ctx.measureText(joined).width);
    const offset = (timeSec * speedPxPerSec) % textW;

    ctx.fillStyle = textColor;
    const cy = y + h * 0.5 + 0.3;
    ctx.fillText(joined, x - offset, cy);
    ctx.fillText(joined, x - offset + textW, cy);
    ctx.restore();
}

// -------------------------------------------------------------------------
// 5. 左屏静态层：地狱监测（INFERNAL DEEP MONITOR）
// -------------------------------------------------------------------------
function drawCerberusWireframe(ctx, cx, cy, scale, isEnraged, timeSec, isStaticPass) {
    // 严格对照 engine-draw-world.js drawCerberus / drawHoundHead 的俯视造型：
    // 1. 八节龙鳞长尾（带尾尖毒蛇头）  2. 四条肌肉爪腿  3. 肌肉躯干+熔岩肋骨脉络+骨质脊柱
    // 4. 颈部八条扭动毒蛇鬃毛          5. 三颗带弯角与獠牙的地狱犬头（左 -26° / 右 +26° / 中央大头 0°）
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    const lineMain = isEnraged ? '#ff3b30' : PAL.warmOrange;
    const lineBright = isEnraged ? '#ff6b6b' : PAL.warmHot;
    const fillBody = isEnraged ? 'rgba(220, 38, 38, 0.34)' : 'rgba(185, 28, 28, 0.24)';
    const veinColor = isEnraged ? PAL.warmEmeraldHi : PAL.warmYellow;

    // 1) 龙鳞长尾（向左侧 -X 摆动延伸）
    const tailWag = isStaticPass ? 0 : Math.sin(timeSec * 3.1) * 4.5;
    ctx.strokeStyle = lineMain;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.bezierCurveTo(-36, -6 + tailWag * 0.4, -46, 8 + tailWag, -56, -4 + tailWag * 0.8);
    ctx.stroke();

    // 尾节龙鳞节点（8节）
    for (let s = 1; s <= 7; s++) {
        const t = s / 8;
        const tx = -22 - t * 32;
        const ty = Math.sin(t * Math.PI * 1.4) * (4.5 - t * 1.5) + tailWag * t * 0.6;
        const r = 3.2 * (1 - t * 0.55);
        ctx.fillStyle = fillBody;
        ctx.strokeStyle = lineMain;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(tx, ty, r * 1.2, r * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
    // 尾尖蛇头
    const tipX = -56;
    const tipY = -4 + tailWag * 0.8;
    ctx.fillStyle = lineMain;
    ctx.beginPath();
    ctx.moveTo(tipX - 5, tipY);
    ctx.lineTo(tipX + 2, tipY - 3.2);
    ctx.lineTo(tipX + 2, tipY + 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = veinColor;
    ctx.beginPath();
    ctx.arc(tipX - 1.5, tipY - 1.1, 0.8, 0, Math.PI * 2);
    ctx.arc(tipX - 1.5, tipY + 1.1, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // 2) 四条肌肉腿与三趾利爪（前后左右对称）
    const limbs = [
        { x0: -12, y0: -11, x1: -20, y1: -22, x2: -13, y2: -27 }, // 左后腿
        { x0: -12, y0: 11,  x1: -20, y1: 22,  x2: -13, y2: 27 },  // 右后腿
        { x0: 11,  y0: -12, x1: 20,  y1: -24, x2: 28,  y2: -23 }, // 左前腿
        { x0: 11,  y0: 12,  x1: 20,  y1: 24,  x2: 28,  y2: 23 },  // 右前腿
    ];
    for (const lb of limbs) {
        ctx.strokeStyle = lineMain;
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lb.x0, lb.y0);
        ctx.lineTo(lb.x1, lb.y1);
        ctx.lineTo(lb.x2, lb.y2);
        ctx.stroke();

        // 肌肉关节线
        ctx.fillStyle = fillBody;
        ctx.strokeStyle = lineBright;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(lb.x1, lb.y1, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 三趾利爪
        const cDir = Math.atan2(lb.y2 - lb.y1, lb.x2 - lb.x1);
        ctx.strokeStyle = lineBright;
        ctx.lineWidth = 0.9;
        for (const da of [-0.38, 0, 0.38]) {
            ctx.beginPath();
            ctx.moveTo(lb.x2, lb.y2);
            ctx.lineTo(lb.x2 + Math.cos(cDir + da) * 4.5, lb.y2 + Math.sin(cDir + da) * 4.5);
            ctx.stroke();
        }
    }

    // 3) 肌肉躯干轮廓（宽厚肩胸+收腰+强壮后臀）
    ctx.fillStyle = fillBody;
    ctx.strokeStyle = lineMain;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(21, -13);
    ctx.bezierCurveTo(10, -17, -6, -15, -22, -10);
    ctx.quadraticCurveTo(-28, 0, -22, 10);
    ctx.bezierCurveTo(-6, 15, 10, 17, 21, 13);
    ctx.quadraticCurveTo(26, 0, 21, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 暴怒变体：躯干高光湿亮反光带
    if (isEnraged) {
        ctx.strokeStyle = 'rgba(255, 220, 210, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(16, -9);
        ctx.quadraticCurveTo(2, -12, -14, -7);
        ctx.stroke();
    }

    // 熔岩肋骨脉络 + 骨质脊柱骨刺
    ctx.strokeStyle = veinColor;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-19, 0);
    ctx.lineTo(18, 0);
    ctx.stroke();
    for (let r = -12; r <= 12; r += 6) {
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.quadraticCurveTo(r - 3, -7, r - 6, -11);
        ctx.moveTo(r, 0);
        ctx.quadraticCurveTo(r - 3, 7, r - 6, 11);
        ctx.stroke();
        // 脊柱骨节菱形
        ctx.fillStyle = lineBright;
        ctx.beginPath();
        ctx.moveTo(r + 2.2, 0);
        ctx.lineTo(r, -1.8);
        ctx.lineTo(r - 2.2, 0);
        ctx.lineTo(r, 1.8);
        ctx.closePath();
        ctx.fill();
    }

    // 4) 颈部 8 条扭动毒蛇鬃毛（对照 drawCerberus 8-snake collar）
    ctx.strokeStyle = isEnraged ? PAL.warmEmerald : PAL.warmOrangeHi;
    ctx.lineWidth = 0.95;
    for (let i = 0; i < 8; i++) {
        const baseA = -1.25 + (i / 7) * 2.5;
        const wriggle = isStaticPass ? 0 : Math.sin(timeSec * 4.2 + i * 1.1) * 2.2;
        const sx = 17 + Math.cos(baseA) * 5;
        const sy = Math.sin(baseA) * 12;
        const ex = sx + Math.cos(baseA) * 9 - 2;
        const ey = sy + Math.sin(baseA) * 9 + wriggle;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo((sx + ex) * 0.5, (sy + ey) * 0.5 - wriggle * 0.7, ex, ey);
        ctx.stroke();
        ctx.fillStyle = veinColor;
        ctx.beginPath();
        ctx.arc(ex, ey, 0.9, 0, Math.PI * 2);
        ctx.fill();
    }

    // 5) 三颗带弯角与獠牙的地狱犬头（左 -26° / 右 +26° / 中央主头 0°）
    const drawHoundHeadWire = (hx, hy, ang, s) => {
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(ang);
        ctx.scale(s, s);

        // 粗壮颈部
        ctx.strokeStyle = lineMain;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(0, 0);
        ctx.stroke();

        // 尖耳与后掠恶魔双角
        ctx.strokeStyle = lineBright;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(-2, -5.5);
        ctx.quadraticCurveTo(-7, -11, -13, -10.5);
        ctx.moveTo(-2, 5.5);
        ctx.quadraticCurveTo(-7, 11, -13, 10.5);
        ctx.stroke();

        // 颅骨与吻部多边形
        ctx.fillStyle = fillBody;
        ctx.strokeStyle = lineMain;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-5, -6.5);
        ctx.lineTo(4, -5.2);
        ctx.lineTo(13, -2.8);
        ctx.lineTo(14.5, 0);
        ctx.lineTo(13, 2.8);
        ctx.lineTo(4, 5.2);
        ctx.lineTo(-5, 6.5);
        ctx.lineTo(-7, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 颌部尖牙轮廓线
        ctx.strokeStyle = lineBright;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(8, -3.5); ctx.lineTo(10.5, -1.6);
        ctx.moveTo(8, 3.5);  ctx.lineTo(10.5, 1.6);
        ctx.stroke();

        // 发光双目
        ctx.fillStyle = isEnraged ? '#ffffff' : PAL.warmHot;
        ctx.beginPath();
        ctx.arc(3.2, -3.0, 1.4, 0, Math.PI * 2);
        ctx.arc(3.2, 3.0, 1.4, 0, Math.PI * 2);
        ctx.fill();
        if (isEnraged) {
            ctx.fillStyle = PAL.warmEmeraldHi;
            ctx.beginPath();
            ctx.arc(3.5, -3.0, 0.7, 0, Math.PI * 2);
            ctx.arc(3.5, 3.0, 0.7, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    };

    drawHoundHeadWire(27, -14, -0.45, 0.86);
    drawHoundHeadWire(27, 14, 0.45, 0.86);
    drawHoundHeadWire(32, 0, 0, 1.06);

    ctx.restore();
}

function drawLeftScreenStatic(ctx) {
    const bgGrad = ctx.createRadialGradient(1250, 635, 24, 1250, 635, 300);
    bgGrad.addColorStop(0.0, PAL.warmBg2);
    bgGrad.addColorStop(0.55, PAL.warmBg1);
    bgGrad.addColorStop(1.0, PAL.warmBg0);

    drawMachinedBezel(ctx, POLY_LEFT, INNER_LEFT, 'rgba(234, 88, 12, 0.75)', bgGrad);

    ctx.save();
    tracePoly(ctx, INNER_LEFT);
    ctx.clip();

    // 1. 统一风格顶部标题栏 (y: 496..515, x: 1064..1396)
    drawPanelBox(ctx, 1064, 496, 332, 19, 'rgba(127, 29, 29, 0.34)', 'rgba(249, 115, 22, 0.72)', PAL.warmYellow);
    ctx.font = 'bold 9.5px monospace';
    ctx.fillStyle = PAL.warmHot;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('INFERNAL DEEP MONITOR', 1078, 505.8);

    ctx.font = 'bold 7px monospace';
    ctx.fillStyle = PAL.warmOrangeHi;
    ctx.fillText('ABYSSAL THERMAL ARRAY', 1222, 505.8);

    // 2. 上区：真实三区域俯视地形图框 (x: 1084..1400, y: 519..624)
    drawPanelBox(ctx, 1084, 519, 316, 105, 'rgba(28, 7, 6, 0.80)', 'rgba(234, 88, 12, 0.58)', PAL.warmOrange);

    ctx.font = 'bold 7px monospace';
    ctx.fillStyle = PAL.warmYellow;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('DEEP TOPOGRAPHY · 3-SECTOR THERMAL SURVEY', 1090, 526.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = PAL.warmOrangeHi;
    ctx.fillText('SCALE 1:250 · LIVE', 1394, 526.5);

    // 地图底纹与等高网格
    const M = L0_MAP_RECT;
    ctx.fillStyle = '#140504';
    ctx.fillRect(M.x, M.y, M.w, M.h);
    ctx.strokeStyle = PAL.warmGrid;
    ctx.lineWidth = 0.6;
    for (let gx = M.x; gx <= M.x + M.w; gx += 16) {
        ctx.beginPath(); ctx.moveTo(gx, M.y); ctx.lineTo(gx, M.y + M.h); ctx.stroke();
    }
    for (let gy = M.y; gy <= M.y + M.h; gy += 15) {
        ctx.beginPath(); ctx.moveTo(M.x, gy); ctx.lineTo(M.x + M.w, gy); ctx.stroke();
    }

    // 区域分割虚线（对应真实三区边界 x=885, x=1720）
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.48)';
    ctx.lineWidth = 0.85;
    for (const bx of [885, 1720]) {
        const [sx] = l0ToMap(bx, 500);
        ctx.beginPath();
        ctx.moveTo(sx, M.y);
        ctx.lineTo(sx, M.y + M.h);
        ctx.stroke();
    }
    ctx.restore();

    // --- 区域 1：撒旦领域（真实 Cocytus 冰湖轮廓 + 等高线 + 冰封双翼轮廓 + 石笋/黑曜石） ---
    const lakePts = L0_FROZEN_LAKE.map(([x, y]) => l0ToMap(x, y));
    tracePoly(ctx, lakePts);
    ctx.fillStyle = 'rgba(127, 29, 29, 0.34)';
    ctx.fill();
    ctx.strokeStyle = PAL.warmRedHi;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // 冰湖内等高线收缩环
    const lakeInner = insetPoly(lakePts, 4.5);
    tracePoly(ctx, lakeInner);
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // 冰封路西法/撒旦双翼拓扑剪影（中心 490, 480）
    const [satX, satY] = l0ToMap(490, 480);
    ctx.save();
    ctx.translate(satX, satY);
    ctx.strokeStyle = PAL.warmOrangeHi;
    ctx.fillStyle = 'rgba(220, 38, 38, 0.32)';
    ctx.lineWidth = 0.9;
    // 左翼与右翼
    for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.bezierCurveTo(dir * 8, -10, dir * 21, -8, dir * 24, 1);
        ctx.bezierCurveTo(dir * 16, 6, dir * 11, 11, dir * 5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    ctx.fillStyle = PAL.warmHot;
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 区域 1 石笋与南北黑曜石
    for (const [sx, sy] of L0_ZONE1_STALAGMITES) {
        const [mx, my] = l0ToMap(sx, sy);
        ctx.fillStyle = PAL.warmOrange;
        ctx.beginPath(); ctx.arc(mx, my, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    for (const [rx, ry, rw, rh] of L0_ZONE1_ROCKS) {
        const [mx, my] = l0ToMap(rx, ry);
        ctx.fillStyle = 'rgba(185, 28, 28, 0.55)';
        ctx.strokeStyle = PAL.warmOrange;
        ctx.lineWidth = 0.7;
        ctx.fillRect(mx - rw * 0.06, my - rh * 0.06, rw * 0.12, rh * 0.12);
        ctx.strokeRect(mx - rw * 0.06, my - rh * 0.06, rw * 0.12, rh * 0.12);
    }

    // --- 区域 2：熔岩盆地（真实北熔岩池 + 南熔岩河 + 中央火山与火山口 + 踏脚石） ---
    for (const poly of [L0_NORTH_MAGMA, L0_SOUTH_MAGMA]) {
        const mPts = poly.map(([x, y]) => l0ToMap(x, y));
        tracePoly(ctx, mPts);
        ctx.fillStyle = 'rgba(234, 88, 12, 0.42)';
        ctx.fill();
        ctx.strokeStyle = PAL.warmOrange;
        ctx.lineWidth = 1.05;
        ctx.stroke();
        // 内层等温线
        tracePoly(ctx, insetPoly(mPts, 3.0));
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
    }
    // 中央地狱火山 + 熔岩火山口
    const volPts = L0_VOLCANO.map(([x, y]) => l0ToMap(x, y));
    tracePoly(ctx, volPts);
    ctx.fillStyle = 'rgba(127, 29, 29, 0.72)';
    ctx.fill();
    ctx.strokeStyle = PAL.warmYellow;
    ctx.lineWidth = 1.05;
    ctx.stroke();
    const [vcx, vcy] = l0ToMap(1496, 460);
    ctx.fillStyle = PAL.warmOrange;
    ctx.beginPath(); ctx.ellipse(vcx, vcy, 6.2, 4.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.warmHot;
    ctx.beginPath(); ctx.ellipse(vcx, vcy, 2.8, 2.0, 0, 0, Math.PI * 2); ctx.fill();

    // 踏脚石与石笋
    for (const [rx, ry] of L0_ZONE2_ROCKS) {
        const [mx, my] = l0ToMap(rx, ry);
        ctx.fillStyle = '#3b1510';
        ctx.strokeStyle = PAL.warmOrangeHi;
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // --- 区域 3：献祭祭坛（真实六边形祭坛 + 4 符文石碑 + 南北守门黑曜石） ---
    const altPts = L0_ALTAR_HEX.map(([x, y]) => l0ToMap(x, y));
    tracePoly(ctx, altPts);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.36)';
    ctx.fill();
    ctx.strokeStyle = PAL.warmYellow;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    const [acx, acy] = l0ToMap(1920, 500);
    ctx.strokeStyle = PAL.warmOrangeHi;
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(acx, acy, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(acx, acy, 17, 0, Math.PI * 2); ctx.stroke();
    // 4 根角落符文石碑 + 连线
    for (const [mx0, my0] of L0_MONOLITHS) {
        const [mx, my] = l0ToMap(mx0, my0);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.32)';
        ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(acx, acy); ctx.lineTo(mx, my); ctx.stroke();
        ctx.fillStyle = PAL.warmYellow;
        ctx.fillRect(mx - 1.8, my - 1.8, 3.6, 3.6);
    }
    // 南北守门巨石
    for (const [gx0, gy0] of L0_GATEKEEPERS) {
        const [mx, my] = l0ToMap(gx0, gy0);
        ctx.fillStyle = 'rgba(127, 29, 29, 0.70)';
        ctx.strokeStyle = PAL.warmRedHi;
        ctx.lineWidth = 0.85;
        ctx.fillRect(mx - 4.5, my - 3.8, 9, 7.6);
        ctx.strokeRect(mx - 4.5, my - 3.8, 9, 7.6);
    }

    ctx.strokeStyle = 'rgba(249, 115, 22, 0.65)';
    ctx.lineWidth = 0.85;
    ctx.strokeRect(M.x, M.y, M.w, M.h);

    // 三区域底栏标题
    ctx.font = 'bold 6.6px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.warmRedHi;
    ctx.fillText('SEC-1 SATAN DOMAIN', 1140, 617);
    ctx.fillStyle = PAL.warmOrangeHi;
    ctx.fillText('SEC-2 MOLTEN BASIN', 1244, 617);
    ctx.fillStyle = PAL.warmYellow;
    ctx.fillText('SEC-3 SACRIFICE ALTAR', 1347, 617);

    // 3. 中区：三头地狱犬解剖线图 + 暴怒变体对照小窗 + 实时分析读数 (y: 628..714, x: 1100..1422)
    // 3A. 地狱犬线图主框 (x: 1100..1234, w: 134, h: 86)
    drawPanelBox(ctx, 1100, 628, 134, 86, 'rgba(26, 6, 5, 0.84)', 'rgba(234, 88, 12, 0.58)', PAL.warmOrange);
    ctx.font = 'bold 6.6px monospace';
    ctx.fillStyle = PAL.warmHot;
    ctx.textAlign = 'left';
    ctx.fillText('SUBJECT: CERBERUS-X · ANATOMY', 1105, 635.5);

    // 细十字坐标网格底纹
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.14)';
    ctx.lineWidth = 0.5;
    for (let x = 1114; x < 1232; x += 16) {
        ctx.beginPath(); ctx.moveTo(x, 641); ctx.lineTo(x, 711); ctx.stroke();
    }
    for (let y = 652; y < 711; y += 16) {
        ctx.beginPath(); ctx.moveTo(1103, y); ctx.lineTo(1231, y); ctx.stroke();
    }

    // 硫磺黄解剖标注引线（指向头部/毒蛇鬃毛/熔岩肋骨/龙尾）
    ctx.strokeStyle = PAL.warmSulfur;
    ctx.lineWidth = 0.7;
    ctx.font = 'bold 5.5px monospace';
    ctx.fillStyle = PAL.warmYellow;
    const callouts = [
        { tx: 1196, ty: 673, lx: 1229, ly: 646, txt: 'TRI-SKULL', align: 'right' },
        { tx: 1179, ty: 664, lx: 1166, ly: 646, txt: 'VIPER MANE', align: 'right' },
        { tx: 1164, ty: 681, lx: 1184, ly: 706, txt: 'MAGMA RIBS', align: 'left' },
        { tx: 1126, ty: 677, lx: 1105, ly: 705, txt: 'DRAGON TAIL', align: 'left' },
    ];
    for (const c of callouts) {
        ctx.beginPath();
        ctx.moveTo(c.tx, c.ty);
        ctx.lineTo(c.lx, c.ly);
        ctx.stroke();
        ctx.fillStyle = PAL.warmHot;
        ctx.beginPath(); ctx.arc(c.tx, c.ty, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PAL.warmYellow;
        ctx.textAlign = c.align;
        ctx.fillText(c.txt, c.align === 'left' ? c.lx + 2 : c.lx - 2, c.ly);
    }

    // 3B. 暴怒变体对照小窗 (x: 1238..1316, w: 78, h: 86)
    drawPanelBox(ctx, 1238, 628, 78, 86, 'rgba(42, 7, 7, 0.88)', 'rgba(239, 68, 68, 0.72)', PAL.warmRedHi);
    ctx.font = 'bold 6.3px monospace';
    ctx.fillStyle = PAL.stDangerHi;
    ctx.textAlign = 'center';
    ctx.fillText('ENRAGED VARIANT', 1277, 635.5);
    ctx.font = 'bold 5.5px monospace';
    ctx.fillStyle = PAL.warmEmeraldHi;
    ctx.fillText('EMERALD ICHOR', 1277, 700.5);
    ctx.fillStyle = PAL.warmYellow;
    ctx.fillText('AGGRO +240%', 1277, 708.5);

    // 3C. 生物威胁分析读数框 (x: 1320..1422, w: 102, h: 86)
    drawPanelBox(ctx, 1320, 628, 102, 86, 'rgba(26, 6, 5, 0.84)', 'rgba(234, 88, 12, 0.58)', PAL.warmYellow);
    ctx.font = 'bold 6.5px monospace';
    ctx.fillStyle = PAL.warmHot;
    ctx.textAlign = 'left';
    ctx.fillText('BIO-THREAT PROFILE', 1325, 635.5);
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.45)';
    ctx.beginPath(); ctx.moveTo(1324, 641); ctx.lineTo(1418, 641); ctx.stroke();

    // 静态标签键（数值在动态层微跳刷新）
    ctx.font = 'bold 6.0px monospace';
    ctx.fillStyle = PAL.warmOrangeHi;
    const labels = [
        ['CLASS:', 650],
        ['SIZE :', 661],
        ['TEMP :', 672],
        ['WEAK :', 683],
        ['MODE :', 694],
        ['SEAL :', 705],
    ];
    for (const [lb, ly] of labels) {
        ctx.fillText(lb, 1325, ly);
    }

    // 4. 统一底栏 + 日志框 (x: 1104..1414, y: 718..740)
    drawPanelBox(ctx, 1104, 718, 310, 22, 'rgba(42, 8, 6, 0.86)', 'rgba(239, 68, 68, 0.65)', PAL.warmOrange);

    // 5. 左下梯形斜角深层地热/地震波形补充条 (x: 1108..1290, y: 746..772 & 776..794)
    drawPanelBox(ctx, 1108, 746, 182, 26, 'rgba(24, 5, 5, 0.82)', 'rgba(234, 88, 12, 0.50)');
    ctx.font = 'bold 5.8px monospace';
    ctx.fillStyle = PAL.warmYellow;
    ctx.textAlign = 'left';
    ctx.fillText('SEISMIC / MAGMA FLUX', 1113, 753);

    drawPanelBox(ctx, 1112, 776, 88, 18, 'rgba(48, 8, 8, 0.82)', 'rgba(239, 68, 68, 0.58)');
    ctx.font = 'bold 6.2px monospace';
    ctx.fillStyle = PAL.warmHot;
    ctx.fillText('ABYSSAL LINK', 1124, 785.5);

    ctx.restore();
    drawScanlinesAndGlass(ctx, INNER_LEFT, 'rgba(249, 115, 22, 0.045)');
}

// -------------------------------------------------------------------------
// 6. 中屏静态层：世界地图（GLOBAL STRATEGIC COMMAND — WORLD THEATER MAP）
//    配色严格照抄 level7_test_east_console.js EAST_PAL.retro*
// -------------------------------------------------------------------------
function drawCenterScreenStatic(ctx) {
    const bgGrad = ctx.createRadialGradient(1600, 615, 25, 1600, 615, 290);
    bgGrad.addColorStop(0.0, PAL.retroBgSoft);
    bgGrad.addColorStop(0.58, PAL.retroBg);
    bgGrad.addColorStop(1.0, '#040a24');

    drawMachinedBezel(ctx, POLY_CENTER, INNER_CENTER, PAL.retroMain, bgGrad);

    ctx.save();
    tracePoly(ctx, INNER_CENTER);
    ctx.clip();

    // 1. 统一风格顶部标题栏 (x: 1416..1784, y: 496..515)
    drawPanelBox(ctx, 1416, 496, 368, 19, 'rgba(31, 93, 181, 0.30)', PAL.retroMain, PAL.retroHot);
    ctx.font = 'bold 9.2px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GLOBAL STRATEGIC COMMAND — WORLD THEATER MAP', 1428, 505.8);

    // 2. 宽幅北半球战区主地图视口 (x: 1436..1764, y: 520..636)
    drawPanelBox(ctx, WMAP.x, WMAP.y, WMAP.w, WMAP.h, 'rgba(6, 17, 56, 0.92)', PAL.retroMain, PAL.retroHot);

    ctx.save();
    ctx.beginPath();
    ctx.rect(WMAP.x + 0.5, WMAP.y + 0.5, WMAP.w - 1, WMAP.h - 1);
    ctx.clip();

    // 经纬网格线（严格按真实经纬度投影）
    ctx.strokeStyle = PAL.retroDim;
    ctx.lineWidth = 0.65;
    const latLines = [60, 30, 0];
    for (const lat of latLines) {
        const [, gy] = geoToMap(lat, 0);
        ctx.beginPath();
        ctx.moveTo(WMAP.x, gy);
        ctx.lineTo(WMAP.x + WMAP.w, gy);
        ctx.stroke();
        // 赤道略微加亮
        if (lat === 0) {
            ctx.strokeStyle = 'rgba(71, 166, 255, 0.38)';
            ctx.beginPath(); ctx.moveTo(WMAP.x, gy); ctx.lineTo(WMAP.x + WMAP.w, gy); ctx.stroke();
            ctx.strokeStyle = PAL.retroDim;
        }
        ctx.font = 'bold 5.5px monospace';
        ctx.fillStyle = 'rgba(126, 203, 255, 0.72)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        const lbl = lat === 0 ? '0°' : (lat > 0 ? `${lat}°N` : `${-lat}°S`);
        ctx.fillText(lbl, WMAP.x + 2.5, gy - 1);
    }

    const lonLines = [-120, -60, 0, 60, 120];
    for (const lon of lonLines) {
        const [gx] = geoToMap(0, lon);
        ctx.strokeStyle = PAL.retroDim;
        ctx.beginPath();
        ctx.moveTo(gx, WMAP.y);
        ctx.lineTo(gx, WMAP.y + WMAP.h);
        ctx.stroke();
        ctx.font = 'bold 5.5px monospace';
        ctx.fillStyle = 'rgba(126, 203, 255, 0.68)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const lbl = lon === 0 ? '0°' : (lon > 0 ? `${lon}°E` : `${-lon}°W`);
        ctx.fillText(lbl, gx, WMAP.y + 2);
    }

    // 绘制真实大陆多边形（蓝屏底色+亮蓝海岸线）
    ctx.fillStyle = 'rgba(31, 93, 181, 0.42)';
    ctx.strokeStyle = PAL.retroBright;
    ctx.lineWidth = 0.85;
    for (const poly of WORLD_CONTINENTS) {
        ctx.beginPath();
        for (let i = 0; i < poly.length; i++) {
            const [px, py] = geoToMap(poly[i][1], poly[i][0]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    // 贝加尔湖微标志（伊尔库茨克东南紧邻处）
    const [bkx, bky] = geoToMap(53.4, 108.0);
    ctx.strokeStyle = PAL.retroHot;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bkx - 2.2, bky + 2.5);
    ctx.quadraticCurveTo(bkx + 0.5, bky, bkx + 2.2, bky - 3.2);
    ctx.stroke();

    // 绘制行动路线（LOC-01 → LOC-02 → LOC-03 → LOC-04 → LOC-05：蓝色航路虚线）
    ctx.save();
    ctx.strokeStyle = 'rgba(126, 203, 255, 0.78)';
    ctx.lineWidth = 1.0;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
        const [nx, ny] = geoToMap(CAMPAIGN_NODES[i].lat, CAMPAIGN_NODES[i].lon);
        if (i === 0) ctx.moveTo(nx, ny);
        else ctx.lineTo(nx, ny);
    }
    ctx.stroke();
    ctx.restore();

    // 莫斯科 → 伊尔库茨克：西伯利亚铁路样式（双线轨道 + 轨枕短横线）
    const railPts = TRANS_SIB_POINTS.map(([lat, lon]) => geoToMap(lat, lon));
    ctx.strokeStyle = PAL.retroHot;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < railPts.length; i++) {
        if (i === 0) ctx.moveTo(railPts[i][0], railPts[i][1]);
        else ctx.lineTo(railPts[i][0], railPts[i][1]);
    }
    ctx.stroke();

    ctx.strokeStyle = PAL.retroBg;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 0; i < railPts.length; i++) {
        if (i === 0) ctx.moveTo(railPts[i][0], railPts[i][1]);
        else ctx.lineTo(railPts[i][0], railPts[i][1]);
    }
    ctx.stroke();

    // 轨枕刻度
    ctx.strokeStyle = PAL.retroBright;
    ctx.lineWidth = 0.65;
    for (let i = 0; i < railPts.length - 1; i++) {
        const [x0, y0] = railPts[i];
        const [x1, y1] = railPts[i + 1];
        const segLen = Math.hypot(x1 - x0, y1 - y0);
        const steps = Math.max(2, Math.floor(segLen / 3.2));
        const nx = -(y1 - y0) / (segLen || 1);
        const ny = (x1 - x0) / (segLen || 1);
        for (let s = 1; s < steps; s++) {
            const t = s / steps;
            const px = x0 + (x1 - x0) * t;
            const py = y0 + (y1 - y0) * t;
            ctx.beginPath();
            ctx.moveTo(px - nx * 1.9, py - ny * 1.9);
            ctx.lineTo(px + nx * 1.9, py + ny * 1.9);
            ctx.stroke();
        }
    }

    // 标注各节点（静态引线+代码标签，节点呼吸光环与动点在动态层绘制）
    for (const node of CAMPAIGN_NODES) {
        const [nx, ny] = geoToMap(node.lat, node.lon);
        const isActive = node.status === 'ACTIVE';
        const lx = nx + node.labelDx;
        const ly = ny + node.labelDy;

        ctx.strokeStyle = isActive ? PAL.mapActiveHi : 'rgba(126, 203, 255, 0.55)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(lx, ly);
        ctx.stroke();

        ctx.font = isActive ? 'bold 6.4px monospace' : 'bold 5.8px monospace';
        ctx.textAlign = node.align;
        ctx.textBaseline = 'middle';
        const tag = isActive ? `${node.id} IKT` : `${node.id.slice(-2)} ${node.short}`;
        const tw = ctx.measureText(tag).width;
        const bx = node.align === 'left' ? lx : (node.align === 'right' ? lx - tw - 4 : lx - tw * 0.5 - 2);
        ctx.fillStyle = isActive ? 'rgba(85, 16, 12, 0.90)' : 'rgba(6, 17, 56, 0.86)';
        ctx.fillRect(bx, ly - 4.5, tw + 4, 9);
        ctx.strokeStyle = isActive ? PAL.mapActive : PAL.retroMid;
        ctx.lineWidth = 0.7;
        ctx.strokeRect(bx, ly - 4.5, tw + 4, 9);

        ctx.fillStyle = isActive ? '#ffffff' : PAL.retroHot;
        ctx.fillText(tag, node.align === 'left' ? lx + 2 : (node.align === 'right' ? lx - 2 : lx), ly + 0.3);
    }

    // 地图左下角紧凑图例（位于开阔太平洋区域，零遮挡）
    ctx.fillStyle = 'rgba(6, 17, 56, 0.86)';
    ctx.fillRect(WMAP.x + 4, WMAP.y + WMAP.h - 19, 134, 15);
    ctx.strokeStyle = PAL.retroMid;
    ctx.lineWidth = 0.7;
    ctx.strokeRect(WMAP.x + 4, WMAP.y + WMAP.h - 19, 134, 15);

    ctx.fillStyle = PAL.mapClearedHi;
    ctx.beginPath(); ctx.arc(WMAP.x + 10, WMAP.y + WMAP.h - 14.5, 2.0, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 5.2px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('CLEARED (5)', WMAP.x + 15, WMAP.y + WMAP.h - 14.5);

    ctx.fillStyle = PAL.mapActive;
    ctx.beginPath(); ctx.arc(WMAP.x + 71, WMAP.y + WMAP.h - 14.5, 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('ACTIVE (IKT)', WMAP.x + 76, WMAP.y + WMAP.h - 14.5);

    ctx.strokeStyle = PAL.retroHot;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(WMAP.x + 8, WMAP.y + WMAP.h - 7.5);
    ctx.lineTo(WMAP.x + 24, WMAP.y + WMAP.h - 7.5);
    ctx.stroke();
    ctx.fillStyle = PAL.retroBright;
    ctx.fillText('TRANS-SIBERIAN RAIL · 5,185 KM', WMAP.x + 27, WMAP.y + WMAP.h - 7.5);

    ctx.restore();

    // 3. 地图下方 2×3 行动节点状态与坐标一览栅格 (x: 1446..1754, y: 640..684)
    CAMPAIGN_NODES.forEach((n, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const cx0 = 1446 + col * 104;
        const cy0 = 640 + row * 23.5;
        const cw = 100;
        const ch = 20.5;
        const isActive = n.status === 'ACTIVE';

        ctx.fillStyle = isActive ? 'rgba(255, 77, 46, 0.20)' : 'rgba(11, 32, 92, 0.72)';
        ctx.fillRect(cx0, cy0, cw, ch);
        ctx.strokeStyle = isActive ? PAL.mapActive : 'rgba(71, 166, 255, 0.44)';
        ctx.lineWidth = 0.75;
        ctx.strokeRect(cx0, cy0, cw, ch);

        // 状态点
        ctx.fillStyle = isActive ? PAL.mapActive : PAL.mapClearedHi;
        ctx.beginPath();
        ctx.arc(cx0 + 5.5, cy0 + 6.2, 2.0, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = 'bold 5.8px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${n.id} ${n.code}`, cx0 + 10.5, cy0 + 6.2);

        ctx.font = 'bold 5.2px monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = isActive ? PAL.mapActiveHi : PAL.mapClearedHi;
        ctx.fillText(isActive ? 'ACTIVE' : 'OK', cx0 + cw - 3.5, cy0 + 6.2);

        ctx.font = '5.3px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = isActive ? '#ffffff' : PAL.retroBright;
        ctx.fillText(`${n.short} · ${n.latStr} ${n.lonStr}`, cx0 + 4.5, cy0 + 14.8);
    });

    // 4. 底部战术信息条 + 统一状态栏与滚动日志 (x: 1448..1752, y: 688..732)
    drawPanelBox(ctx, 1448, 688, 304, 17, 'rgba(11, 32, 92, 0.72)', PAL.retroMid);
    ctx.font = 'bold 6.3px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.retroHot;
    ctx.fillText('NORTHERN THEATER · LOC-06 IRKUTSK (52.3°N 104.3°E)', 1454, 696.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = PAL.stOkBright;
    ctx.fillText('EXPRESS: DOCKED', 1746, 696.5);

    drawPanelBox(ctx, 1448, 709, 304, 23, 'rgba(6, 17, 56, 0.90)', PAL.retroMain, PAL.retroHot);

    ctx.restore();
    drawScanlinesAndGlass(ctx, INNER_CENTER, 'rgba(71, 166, 255, 0.042)');
}

// -------------------------------------------------------------------------
// 7. 右屏静态层：人员与列车遥测（PERSONNEL & TRAIN TELEMETRY）
//    配色严格照抄 level7_test_east_console.js 亮绿屏 EAST_PAL.mfd* (#00FF66)
// -------------------------------------------------------------------------
function drawRightScreenStatic(ctx) {
    const bgGrad = ctx.createRadialGradient(1950, 635, 24, 1950, 635, 300);
    bgGrad.addColorStop(0.0, PAL.mfdBgSoft);
    bgGrad.addColorStop(0.55, PAL.mfdBg);
    bgGrad.addColorStop(1.0, '#010502');

    drawMachinedBezel(ctx, POLY_RIGHT, INNER_RIGHT, PAL.mfdMain, bgGrad);

    ctx.save();
    tracePoly(ctx, INNER_RIGHT);
    ctx.clip();

    // 1. 统一风格顶部标题栏 (x: 1804..2136, y: 496..515)
    drawPanelBox(ctx, 1804, 496, 332, 19, 'rgba(0, 184, 74, 0.20)', PAL.mfdMain, PAL.mfdPeak);
    ctx.font = 'bold 9.2px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PERSONNEL & TRAIN TELEMETRY', 1818, 505.8);

    // 2. 上区：3 名人员生命体征 + 实时心电波槽位 (x: 1798..2116, y: 519..600)
    drawPanelBox(ctx, 1798, 519, 318, 81, 'rgba(2, 14, 7, 0.86)', 'rgba(0, 255, 102, 0.56)', PAL.mfdMain);
    ctx.font = 'bold 6.8px monospace';
    ctx.fillStyle = PAL.mfdPeak;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PERSONNEL VITAL SIGNS · BIO-TELEMETRY', 1804, 526.2);
    ctx.textAlign = 'right';
    ctx.fillStyle = PAL.mfdMain;
    ctx.fillText('3 LINKS ACTIVE', 2110, 526.2);

    const personnelMeta = [
        { name: 'SPECTRE',  role: 'FIELD AGENT', status: 'ACTIVE',  stCol: PAL.stOkBright },
        { name: 'NEXUS',    role: 'SYS OPS',     status: 'ONLINE',  stCol: PAL.mfdHi },
        { name: 'OVERLORD', role: 'COMMANDER',   status: 'STANDBY', stCol: PAL.stWarn },
    ];
    personnelMeta.forEach((p, idx) => {
        const ry = 532 + idx * 22;
        ctx.fillStyle = 'rgba(0, 255, 102, 0.05)';
        ctx.fillRect(1802, ry, 310, 19.5);
        ctx.strokeStyle = 'rgba(0, 184, 74, 0.36)';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(1802, ry, 310, 19.5);

        // 人员徽章简像
        ctx.fillStyle = '#03190c';
        ctx.fillRect(1805, ry + 2.2, 14, 15);
        ctx.strokeStyle = PAL.mfdMid;
        ctx.strokeRect(1805, ry + 2.2, 14, 15);
        ctx.fillStyle = PAL.mfdMain;
        ctx.beginPath(); ctx.arc(1812, ry + 7.2, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(1812, ry + 15.2, 4.6, Math.PI, 0); ctx.fill();

        // 代号与状态
        ctx.font = 'bold 6.8px monospace';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.fillText(p.name, 1823, ry + 6.5);
        ctx.font = 'bold 5.6px monospace';
        ctx.fillStyle = p.stCol;
        ctx.fillText(`[${p.status}]`, 1823, ry + 14.5);

        // 心电图网格底窗 (x: 1898..2012, w: 114, h: 15.5)
        ctx.fillStyle = '#010904';
        ctx.fillRect(1898, ry + 2, 114, 15.5);
        ctx.strokeStyle = PAL.mfdGrid;
        ctx.lineWidth = 0.5;
        for (let gx = 1910; gx < 2012; gx += 12) {
            ctx.beginPath(); ctx.moveTo(gx, ry + 2); ctx.lineTo(gx, ry + 17.5); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(1898, ry + 9.7); ctx.lineTo(2012, ry + 9.7); ctx.stroke();
        ctx.strokeStyle = 'rgba(0, 184, 74, 0.45)';
        ctx.strokeRect(1898, ry + 2, 114, 15.5);
    });

    // 3. 中区：6 节满编装甲列车停靠图（车厢上无文字，配编号+图例；状态 DOCKED / 0 KM/H）
    //    (x: 1786..2104, y: 604..662, w: 318, h: 58)
    drawPanelBox(ctx, 1786, 604, 318, 58, 'rgba(2, 14, 7, 0.86)', 'rgba(0, 255, 102, 0.56)', PAL.mfdMain);

    ctx.font = 'bold 6.8px monospace';
    ctx.fillStyle = PAL.mfdPeak;
    ctx.textAlign = 'left';
    ctx.fillText('ARMORED EXPRESS · 6-CAR FORMATION', 1792, 611.2);
    ctx.textAlign = 'right';
    ctx.fillStyle = PAL.stOkBright;
    ctx.fillText('DOCKED · CMD PLATFORM · 0 KM/H', 2098, 611.2);

    // 铁轨基线与站台缘线
    ctx.strokeStyle = 'rgba(0, 255, 102, 0.35)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(1791, 642.5);
    ctx.lineTo(2018, 642.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 184, 74, 0.25)';
    for (let rx = 1794; rx <= 2016; rx += 6) {
        ctx.beginPath(); ctx.moveTo(rx, 642.5); ctx.lineTo(rx, 645); ctx.stroke();
    }

    // 6 节车厢精细轮廓（车厢本体不写车名，仅配微小序码 01..06 + 结构特征）
    // 01 客车 / 02 餐车 / 03 VIP / 04 控制+通讯(高亮) / 05 动力 / 06 货运兼车头装甲鼻
    const carX0 = 1793;
    const carY = 621;
    const carW = 31;
    const carH = 19;
    const carGap = 4;

    for (let i = 0; i < 6; i++) {
        const cx = carX0 + i * (carW + carGap);
        const isCtrl = i === 3;
        const isCargoNose = i === 5;

        // 车厢连接风挡（车厢间）
        if (i > 0) {
            ctx.fillStyle = PAL.mfdMid;
            ctx.fillRect(cx - carGap, carY + 4, carGap, carH - 8);
        }

        // 车体外形
        ctx.fillStyle = isCtrl ? 'rgba(0, 255, 102, 0.26)' : 'rgba(0, 184, 74, 0.14)';
        ctx.strokeStyle = isCtrl ? PAL.mfdPeak : PAL.mfdMain;
        ctx.lineWidth = isCtrl ? 1.3 : 0.95;

        if (isCargoNose) {
            // 第 6 节含装甲斜面车头
            ctx.beginPath();
            ctx.moveTo(cx, carY);
            ctx.lineTo(cx + carW - 5, carY);
            ctx.lineTo(cx + carW + 7, carY + 6);
            ctx.lineTo(cx + carW + 7, carY + carH - 2);
            ctx.lineTo(cx + carW + 2, carY + carH);
            ctx.lineTo(cx, carY + carH);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.fillRect(cx, carY, carW, carH);
            ctx.strokeRect(cx, carY, carW, carH);
        }

        // 转向架轮对
        ctx.fillStyle = PAL.mfdMid;
        ctx.fillRect(cx + 4, carY + carH, 6, 2.2);
        ctx.fillRect(cx + carW - 10, carY + carH, 6, 2.2);

        // 各节独特屋顶/舱面构造细节（无文字）
        ctx.strokeStyle = isCtrl ? '#ffffff' : PAL.mfdHi;
        ctx.fillStyle = isCtrl ? 'rgba(153, 255, 194, 0.35)' : 'rgba(0, 255, 102, 0.20)';
        ctx.lineWidth = 0.7;
        if (i === 0) {
            // 01 客车：两排长条舷窗 + 车顶空调包
            for (let w = 0; w < 4; w++) {
                ctx.fillRect(cx + 3 + w * 6.5, carY + 6, 4.8, 5);
            }
            ctx.strokeRect(cx + 8, carY + 2, 15, 2.5);
        } else if (i === 1) {
            // 02 餐车：全景长观景窗 + 厨房排风口
            ctx.fillRect(cx + 3, carY + 5, 17, 6.5);
            ctx.strokeRect(cx + 3, carY + 5, 17, 6.5);
            ctx.strokeRect(cx + 22, carY + 4, 6, 9);
        } else if (i === 2) {
            // 03 VIP：加厚双层装甲顶盖 + 中央行政天窗
            ctx.strokeRect(cx + 2.5, carY + 2.5, carW - 5, carH - 5);
            ctx.fillRect(cx + 9, carY + 6, 13, 7);
            ctx.strokeRect(cx + 9, carY + 6, 13, 7);
        } else if (i === 3) {
            // 04 控制车（含通讯）：高亮舰桥视窗 + 通讯雷达碟 + 双天线
            ctx.fillRect(cx + 4, carY + 4.5, 12, 10);
            ctx.strokeRect(cx + 4, carY + 4.5, 12, 10);
            ctx.beginPath(); ctx.arc(cx + 23, carY + 9.5, 4.2, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx + 23, carY + 9.5); ctx.lineTo(cx + 26.5, carY + 6.5); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx + 19, carY); ctx.lineTo(cx + 19, carY - 3.5); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx + 26, carY); ctx.lineTo(cx + 26, carY - 4.2); ctx.stroke();
        } else if (i === 4) {
            // 05 动力车：四道散热格栅 + 双反应堆排气筒
            for (let g = 0; g < 4; g++) {
                ctx.beginPath();
                ctx.moveTo(cx + 4 + g * 4, carY + 4);
                ctx.lineTo(cx + 4 + g * 4, carY + 15);
                ctx.stroke();
            }
            ctx.beginPath(); ctx.arc(cx + 24, carY + 6.5, 2.4, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(cx + 24, carY + 12.5, 2.4, 0, Math.PI * 2); ctx.stroke();
        } else {
            // 06 货运车+装甲车头：双货舱压条 + 斜面破障犁
            ctx.strokeRect(cx + 3, carY + 4, 10, 11);
            ctx.strokeRect(cx + 15, carY + 4, 10, 11);
            ctx.beginPath();
            ctx.moveTo(cx + 3, carY + 4); ctx.lineTo(cx + 13, carY + 15);
            ctx.moveTo(cx + 15, carY + 4); ctx.lineTo(cx + 25, carY + 15);
            ctx.stroke();
        }

        // 仅在轨道下方标极简两位序号 01..06（对应图例）
        ctx.font = 'bold 5.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isCtrl ? PAL.mfdPeak : PAL.mfdHi;
        ctx.fillText(`0${i + 1}`, cx + carW * 0.5, 650.5);
    }

    // 底部简洁图例（车名统一放在图例，不写在车厢上）
    ctx.font = 'bold 5.4px monospace';
    ctx.textAlign = 'left';
    const keyPart1 = 'KEY: 01 PASS · 02 DINE · 03 VIP · ';
    const keyPart2 = '04 CTRL+COM';
    const keyPart3 = ' · 05 PWR · 06 CGO';
    const w1 = ctx.measureText(keyPart1).width;
    const w2 = ctx.measureText(keyPart2).width;
    ctx.fillStyle = PAL.mfdHi;
    ctx.fillText(keyPart1, 1791, 657.8);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(keyPart2, 1791 + w1, 657.8);
    ctx.fillStyle = PAL.mfdHi;
    ctx.fillText(keyPart3, 1791 + w1 + w2, 657.8);

    // 列车右侧停靠参数简表 (x: 2022..2100, y: 618..658)
    ctx.fillStyle = 'rgba(0, 255, 102, 0.06)';
    ctx.fillRect(2022, 618, 78, 40);
    ctx.strokeStyle = 'rgba(0, 184, 74, 0.45)';
    ctx.lineWidth = 0.7;
    ctx.strokeRect(2022, 618, 78, 40);

    ctx.font = 'bold 5.8px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = PAL.stOkBright;
    ctx.fillText('STAT: DOCKED', 2026, 625);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SPD : 0 KM/H', 2026, 634);
    ctx.fillStyle = PAL.mfdHi;
    ctx.fillText('UNIT: 06 CARS', 2026, 643);
    ctx.fillStyle = PAL.mfdPeak;
    ctx.fillText('BRK : LOCKED', 2026, 652);

    // 4. 下区：右侧房间三项实时子系统小窗骨架 (x: 1776..2096, y: 666..714, h: 48)
    const subBoxes = [
        { x: 1776, w: 103, title: 'STATION / PLATFORM' },
        { x: 1884, w: 104, title: 'SUB / DRYDOCK' },
        { x: 1993, w: 103, title: 'HELIPAD / CV-22' },
    ];
    for (const sb of subBoxes) {
        drawPanelBox(ctx, sb.x, 666, sb.w, 48, 'rgba(2, 14, 7, 0.88)', 'rgba(0, 255, 102, 0.52)', PAL.mfdMain);
        ctx.fillStyle = 'rgba(0, 255, 102, 0.14)';
        ctx.fillRect(sb.x + 1, 667, sb.w - 2, 10);
        ctx.font = 'bold 6.0px monospace';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.fillText(sb.title, sb.x + 4, 672.2);
    }

    // 5. 统一底栏 + 滚动日志框 (x: 1786..2094, y: 718..740)
    drawPanelBox(ctx, 1786, 718, 308, 22, 'rgba(2, 18, 9, 0.90)', PAL.mfdMain, PAL.mfdPeak);

    // 6. 右下梯形斜角电源/链路补充条（与左屏镜像对称）
    drawPanelBox(ctx, 1910, 746, 180, 26, 'rgba(2, 14, 7, 0.84)', 'rgba(0, 255, 102, 0.48)');
    ctx.font = 'bold 5.8px monospace';
    ctx.fillStyle = PAL.mfdPeak;
    ctx.textAlign = 'left';
    ctx.fillText('EAST WING BUS / TELEMETRY', 1915, 753);

    drawPanelBox(ctx, 2000, 776, 86, 18, 'rgba(2, 22, 11, 0.86)', 'rgba(0, 255, 102, 0.60)');
    ctx.font = 'bold 6.2px monospace';
    ctx.fillStyle = PAL.mfdMain;
    ctx.fillText('CMD SYNC OK', 2012, 785.5);

    ctx.restore();
    drawScanlinesAndGlass(ctx, INNER_RIGHT, 'rgba(0, 255, 102, 0.038)');
}

// -------------------------------------------------------------------------
// 8. 动态层绘制：三屏节奏错开 + 统一同步时钟 + 只读挂钩真实状态
// -------------------------------------------------------------------------
function drawLeftScreenDynamic(ctx, time, clockStr) {
    ctx.save();
    tracePoly(ctx, INNER_LEFT);
    ctx.clip();

    // 1. 顶部状态灯 + 统一时钟
    const alertPulse = 0.55 + 0.45 * Math.sin(time * 2.4);
    ctx.fillStyle = PAL.stDanger;
    ctx.globalAlpha = alertPulse;
    ctx.beginPath(); ctx.arc(1071.5, 505.5, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0;

    ctx.font = 'bold 7.2px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.warmHot;
    ctx.fillText(clockStr, 1391, 505.8);

    // 2. 真实三区域图动态：熔岩缓慢流动发光 + 祭坛呼吸明暗 + 亮橙扫线扫过点亮区域
    const M = L0_MAP_RECT;
    ctx.save();
    ctx.beginPath();
    ctx.rect(M.x, M.y, M.w, M.h);
    ctx.clip();

    // 2A. 扫线周期（7.4s 从左扫到右，照亮当前所在区域）
    const sweepU = ((time / 7.4) % 1 + 1) % 1;
    const sweepX = M.x + sweepU * M.w;

    const [sec1End] = l0ToMap(885, 500);
    const [sec2End] = l0ToMap(1720, 500);
    const activeSec = sweepX < sec1End ? 0 : (sweepX < sec2End ? 1 : 2);
    const secBounds = [
        [M.x, sec1End - M.x],
        [sec1End, sec2End - sec1End],
        [sec2End, M.x + M.w - sec2End],
    ];
    // 扫到哪区哪区微亮
    ctx.fillStyle = 'rgba(251, 146, 60, 0.10)';
    ctx.fillRect(secBounds[activeSec][0], M.y, secBounds[activeSec][1], M.h);

    // 2B. 区域 2 熔岩池与熔岩河缓慢流动发光丝
    const lavaShift = (time * 8.5) % 18;
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.58)';
    ctx.lineWidth = 0.85;
    ctx.setLineDash([5, 7]);
    ctx.lineDashOffset = -lavaShift;
    const northFlow = [[975, 225], [1120, 210], [1265, 285]].map(([x, y]) => l0ToMap(x, y));
    ctx.beginPath();
    ctx.moveTo(northFlow[0][0], northFlow[0][1]);
    ctx.quadraticCurveTo(northFlow[1][0], northFlow[1][1], northFlow[2][0], northFlow[2][1]);
    ctx.stroke();

    const southFlow = [[985, 710], [1240, 745], [1480, 790], [1645, 760]].map(([x, y]) => l0ToMap(x, y));
    ctx.beginPath();
    ctx.moveTo(southFlow[0][0], southFlow[0][1]);
    ctx.bezierCurveTo(southFlow[1][0], southFlow[1][1], southFlow[2][0], southFlow[2][1], southFlow[3][0], southFlow[3][1]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 火山口热脉冲呼吸
    const [vcx, vcy] = l0ToMap(1496, 460);
    const vPulse = 0.5 + 0.5 * Math.sin(time * 1.9 + 0.8);
    ctx.fillStyle = `rgba(253, 224, 71, ${(0.35 + 0.45 * vPulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(vcx, vcy, 3.2 + vPulse * 2.2, 2.2 + vPulse * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2C. 区域 3 祭坛呼吸明暗脉冲
    const [acx, acy] = l0ToMap(1920, 500);
    const altarBreath = 0.5 + 0.5 * Math.sin(time * 1.55);
    ctx.fillStyle = `rgba(249, 115, 22, ${(0.12 + 0.28 * altarBreath).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(acx, acy, 9 + altarBreath * 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(253, 224, 71, ${(0.30 + 0.55 * altarBreath).toFixed(3)})`;
    ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.arc(acx, acy, 6 + altarBreath * 8, 0, Math.PI * 2); ctx.stroke();

    // 2D. 亮橙扫描线本体 + 尾迹
    const sweepGrad = ctx.createLinearGradient(sweepX - 24, 0, sweepX, 0);
    sweepGrad.addColorStop(0.0, 'rgba(255, 122, 24, 0)');
    sweepGrad.addColorStop(1.0, 'rgba(255, 122, 24, 0.34)');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(sweepX - 24, M.y, 24, M.h);
    ctx.fillStyle = PAL.warmHot;
    ctx.fillRect(sweepX - 0.8, M.y, 1.6, M.h);

    ctx.restore();

    // 3. 中区左：三头地狱犬精细线图（含偶发克制信号干扰故障闪烁）
    ctx.save();
    ctx.beginPath();
    ctx.rect(1101, 640, 132, 72);
    ctx.clip();

    // 每 6.8s 触发一次 0.22s 克制故障抖动
    const gMod = ((time + 1.9) % 6.8 + 6.8) % 6.8;
    const isGlitch = gMod < 0.22;
    const gxOff = isGlitch ? (Math.sin(time * 95) > 0 ? 2.4 : -2.2) : 0;

    if (isGlitch) {
        // 信号干扰红/黄错位重影与局部扫描错切条
        ctx.globalAlpha = 0.38;
        drawCerberusWireframe(ctx, 1168 + gxOff, 678, 0.92, false, time, false);
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.20)';
        ctx.fillRect(1102, 662 + Math.floor(gMod * 90) % 28, 130, 3.2);
    }
    drawCerberusWireframe(ctx, 1168, 678, 0.92, false, time, false);
    ctx.restore();

    // 4. 中区中：暴怒变体小窗（湿亮亮红 + 滴落翡翠液动态）
    ctx.save();
    ctx.beginPath();
    ctx.rect(1239, 640, 76, 56);
    ctx.clip();
    drawCerberusWireframe(ctx, 1277, 668, 0.54, true, time * 1.25, false);

    // 滴落翡翠液微粒（4 滴错相下落）
    for (let d = 0; d < 4; d++) {
        const dropT = ((time * 0.72 + d * 0.27) % 1 + 1) % 1;
        const dx = 1261 + d * 10.5;
        const dy = 676 + dropT * 18;
        ctx.fillStyle = PAL.warmEmeraldHi;
        ctx.globalAlpha = 1.0 - dropT * 0.75;
        ctx.beginPath();
        ctx.ellipse(dx, dy, 1.1, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;
    ctx.restore();

    // 5. 中区右：实时微跳生物威胁分析读数（彻底替换所有 UNKNOWN）
    const coreTemp = Math.round(1142 + Math.sin(time * 0.9) * 14 + Math.cos(time * 2.3) * 5);
    const sealBlink = Math.sin(time * 3.0) > -0.25;
    ctx.font = 'bold 6.0px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.stDangerHi;
    ctx.fillText('OMEGA-IV', 1351, 650);
    ctx.fillStyle = PAL.warmHot;
    ctx.fillText('4.8M / 680KG', 1351, 661);
    ctx.fillStyle = PAL.warmYellow;
    ctx.fillText(`${coreTemp}°C`, 1351, 672);
    ctx.fillStyle = PAL.warmOrangeHi;
    ctx.fillText('NECK / CORE', 1351, 683);
    ctx.fillStyle = PAL.warmHot;
    ctx.fillText('PACK-POUNCE', 1351, 694);
    ctx.fillStyle = sealBlink ? PAL.stDanger : PAL.stWarn;
    ctx.fillText('BREACHED', 1351, 705);

    // 6. 统一底栏状态 + 滚动日志 (x: 1104..1414, y: 718..740)
    ctx.fillStyle = PAL.stDanger;
    ctx.beginPath(); ctx.arc(1112, 729, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 6.4px monospace';
    ctx.fillStyle = PAL.stDangerHi;
    ctx.textAlign = 'left';
    ctx.fillText('ALERT', 1118, 729.3);

    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.beginPath(); ctx.moveTo(1145, 721); ctx.lineTo(1145, 737); ctx.stroke();

    drawScrollingLog(
        ctx, 1149, 720, 261, 18, PAL.warmYellow,
        [
            'THERMAL SPIKE AT MOLTEN BASIN CRATER',
            'SACRIFICE ALTAR RUNE RESONANCE +18%',
            'CERBERUS-X BIO-SIG DETECTED · ENRAGED SPECIMEN CONTAINMENT BREACHED',
            'COCYTUS CRUST FRACTURE MONITOR ACTIVE',
        ],
        time, 22
    );

    // 7. 左下斜角补充条动态：地热地震实时波形 + 链接指示灯
    ctx.strokeStyle = PAL.warmOrangeHi;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let sx = 0; sx <= 168; sx += 3) {
        const w = Math.sin(time * 3.8 + sx * 0.14) * 3.2 + Math.sin(time * 8.2 + sx * 0.31) * 1.4;
        const px = 1114 + sx;
        const py = 763 + w;
        if (sx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = PAL.warmOrange;
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 2.1 + 1.1);
    ctx.beginPath(); ctx.arc(1118, 785, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0;

    ctx.restore();
}

function drawCenterScreenDynamic(ctx, time, clockStr) {
    ctx.save();
    tracePoly(ctx, INNER_CENTER);
    ctx.clip();

    // 1. 顶部状态指示点 + 同步时钟
    ctx.fillStyle = PAL.stOkBright;
    ctx.beginPath(); ctx.arc(1422.5, 505.5, 2.4, 0, Math.PI * 2); ctx.fill();

    ctx.font = 'bold 7.2px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.retroHot;
    ctx.fillText(clockStr, 1779, 505.8);

    // 2. 地图内节点呼吸 + 路线白色光点流动 + 当前节点（伊尔库茨克）橙红闪烁
    ctx.save();
    ctx.beginPath();
    ctx.rect(WMAP.x + 0.5, WMAP.y + 0.5, WMAP.w - 1, WMAP.h - 1);
    ctx.clip();

    // 2A. 路线白色光点流动（覆盖全行动路径 LA→ZUR→MCO→LON→MOW→IKT，终点停靠于伊尔库茨克）
    const routePts = [
        geoToMap(CAMPAIGN_NODES[0].lat, CAMPAIGN_NODES[0].lon),
        geoToMap(CAMPAIGN_NODES[1].lat, CAMPAIGN_NODES[1].lon),
        geoToMap(CAMPAIGN_NODES[2].lat, CAMPAIGN_NODES[2].lon),
        geoToMap(CAMPAIGN_NODES[3].lat, CAMPAIGN_NODES[3].lon),
        geoToMap(CAMPAIGN_NODES[4].lat, CAMPAIGN_NODES[4].lon),
        ...TRANS_SIB_POINTS.slice(1).map(([lat, lon]) => geoToMap(lat, lon)),
    ];
    const segLens = [];
    let totalLen = 0;
    for (let i = 0; i < routePts.length - 1; i++) {
        const l = Math.hypot(routePts[i + 1][0] - routePts[i][0], routePts[i + 1][1] - routePts[i][1]);
        segLens.push(l);
        totalLen += l;
    }
    const sampleRoute = (u) => {
        let target = Math.max(0, Math.min(1, u)) * totalLen;
        for (let i = 0; i < segLens.length; i++) {
            if (target <= segLens[i] || i === segLens.length - 1) {
                const f = segLens[i] > 1e-4 ? (target / segLens[i]) : 0;
                return [
                    routePts[i][0] + (routePts[i + 1][0] - routePts[i][0]) * f,
                    routePts[i][1] + (routePts[i + 1][1] - routePts[i][1]) * f,
                ];
            }
            target -= segLens[i];
        }
        return routePts[routePts.length - 1];
    };

    // 3 枚白色光点错相沿航线缓慢向伊尔库茨克流动
    for (let p = 0; p < 3; p++) {
        const u = ((time * 0.11 + p / 3) % 1 + 1) % 1;
        const [px, py] = sampleRoute(u);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.beginPath(); ctx.arc(px, py, 3.0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(px, py, 1.45, 0, Math.PI * 2); ctx.fill();
    }

    // 2B. 6 处行动节点呼吸（已清暗绿 + 当前伊尔库茨克鲜明橙红闪烁波纹）
    CAMPAIGN_NODES.forEach((node, idx) => {
        const [nx, ny] = geoToMap(node.lat, node.lon);
        const isActive = node.status === 'ACTIVE';

        if (isActive) {
            // 当前节点（伊尔库茨克 · 基地与列车停靠同节点）：双环扩散呼吸 + 鲜明橙红闪烁核心
            const r1 = ((time * 0.55) % 1 + 1) % 1;
            const r2 = ((time * 0.55 + 0.5) % 1 + 1) % 1;
            for (const rf of [r1, r2]) {
                ctx.strokeStyle = `rgba(255, 77, 46, ${(1 - rf) * 0.85})`;
                ctx.lineWidth = 1.15;
                ctx.beginPath();
                ctx.arc(nx, ny, 3.2 + rf * 11.5, 0, Math.PI * 2);
                ctx.stroke();
            }
            const blink = 0.65 + 0.35 * Math.sin(time * 4.2);
            ctx.fillStyle = PAL.mapActive;
            ctx.globalAlpha = blink;
            ctx.beginPath(); ctx.arc(nx, ny, 3.4, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1.0;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(nx, ny, 1.4, 0, Math.PI * 2); ctx.fill();
        } else {
            // 已清节点：暗绿稳态呼吸
            const b = 0.45 + 0.35 * Math.sin(time * 1.45 + idx * 1.1);
            ctx.strokeStyle = `rgba(34, 197, 94, ${b.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.arc(nx, ny, 4.4, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = PAL.mapCleared;
            ctx.beginPath(); ctx.arc(nx, ny, 2.3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = PAL.mapClearedHi;
            ctx.beginPath(); ctx.arc(nx, ny, 1.1, 0, Math.PI * 2); ctx.fill();
        }
    });

    ctx.restore();

    // 3. 下方 2×3 节点栅格中当前节点 (LOC-06) 闪烁高亮指示点
    const listPulse = 0.45 + 0.55 * Math.sin(time * 3.8);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = listPulse;
    ctx.beginPath(); ctx.arc(1654 + 5.5, 663.5 + 6.2, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0;

    // 4. 统一底部状态栏 + 战术滚动日志 (x: 1448..1752, y: 709..732)
    ctx.fillStyle = PAL.stOk;
    ctx.beginPath(); ctx.arc(1456, 720.5, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 6.4px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SAT-OK', 1462, 720.8);

    ctx.strokeStyle = PAL.retroMid;
    ctx.beginPath(); ctx.moveTo(1494, 712); ctx.lineTo(1494, 729); ctx.stroke();

    drawScrollingLog(
        ctx, 1498, 711, 250, 19, PAL.retroHot,
        [
            'LOC-01 LAX CLEARED · LOC-02 ZUR CLEARED · LOC-03 MCO CLEARED',
            'LOC-04 LON CLEARED · LOC-05 MOW CLEARED · TRANS-SIBERIAN LEG COMPLETE',
            'LOC-06 IRKUTSK COMMAND HUB ACTIVE · ARMORED EXPRESS DOCKED AT PLATFORM',
            'GLOBAL ORBITAL UPLINK NOMINAL · ENCRYPTION KEY ROTATED',
        ],
        time + 4.0, 20
    );

    ctx.restore();
}

// 生成拟真 P-QRS-T 心电波形值（相角 u ∈ [0, 1)）
function ecgSample(u, ampScale) {
    if (u > 0.10 && u < 0.18) {
        // P 波
        return -0.22 * Math.sin(((u - 0.10) / 0.08) * Math.PI) * ampScale;
    }
    if (u >= 0.24 && u < 0.27) {
        // Q 谷
        return 0.26 * ((u - 0.24) / 0.03) * ampScale;
    }
    if (u >= 0.27 && u < 0.31) {
        // R 尖峰
        const f = (u - 0.27) / 0.04;
        return (f < 0.5 ? (0.26 - 2.36 * f) : (-0.92 + 2.52 * (f - 0.5))) * ampScale;
    }
    if (u >= 0.31 && u < 0.35) {
        // S 回基线
        return 0.34 * (1 - (u - 0.31) / 0.04) * ampScale;
    }
    if (u > 0.48 && u < 0.62) {
        // T 波
        return -0.30 * Math.sin(((u - 0.48) / 0.14) * Math.PI) * ampScale;
    }
    return 0;
}

function readEastPlatformDoorsState() {
    if (typeof window === 'undefined' || !Array.isArray(window.props)) {
        return { openProgress: 0, isMoving: false, preCloseWarn: false };
    }
    for (let i = 0; i < window.props.length; i++) {
        const p = window.props[i];
        if (p && (p.id === 'l8_east_station_platform_doors' || p.isStationPlatformDoors)) {
            return {
                openProgress: p.openProgress || 0,
                isMoving: !!p.isMoving,
                preCloseWarn: !!p.preCloseWarn,
            };
        }
    }
    return { openProgress: 0, isMoving: false, preCloseWarn: false };
}

function drawRightScreenDynamic(ctx, time, clockStr) {
    ctx.save();
    tracePoly(ctx, INNER_RIGHT);
    ctx.clip();

    // 1. 顶部状态灯 + 同步时钟
    ctx.fillStyle = PAL.stOkBright;
    ctx.beginPath(); ctx.arc(1811.5, 505.5, 2.5, 0, Math.PI * 2); ctx.fill();

    ctx.font = 'bold 7.2px monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.mfdPeak;
    ctx.fillText(clockStr, 2131, 505.8);

    // 2. 3 名人员实时滚动心电波形 + 跳动生命体征读数
    const bioConfigs = [
        { baseBpm: 74, drift: 3.2, o2: 98, temp: 36.7, phase: 0.0,  amp: 6.2, col: PAL.mfdMain },
        { baseBpm: 65, drift: 2.1, o2: 99, temp: 36.5, phase: 0.37, amp: 5.8, col: PAL.mfdHi },
        { baseBpm: 80, drift: 3.8, o2: 97, temp: 36.9, phase: 0.71, amp: 6.0, col: PAL.stWarn },
    ];
    bioConfigs.forEach((b, idx) => {
        const ry = 532 + idx * 22;
        const bpm = Math.round(b.baseBpm + Math.sin(time * 0.55 + idx * 2.1) * b.drift);
        const hz = bpm / 60;
        const o2Val = Math.min(100, b.o2 + (Math.sin(time * 0.35 + idx) > 0.75 ? 1 : 0));

        // 实时滚动心电图 (x: 1899..2011, y: ry+2..ry+17.5)
        ctx.save();
        ctx.beginPath();
        ctx.rect(1899, ry + 2.2, 112, 15.1);
        ctx.clip();
        ctx.strokeStyle = b.col;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        const midY = ry + 10.6;
        for (let px = 0; px <= 112; px += 2) {
            const sampleT = time - (112 - px) * 0.018;
            const u = ((sampleT * hz + b.phase) % 1 + 1) % 1;
            const wy = midY + ecgSample(u, b.amp);
            if (px === 0) ctx.moveTo(1899 + px, wy);
            else ctx.lineTo(1899 + px, wy);
        }
        ctx.stroke();

        // 右端当前采样亮点
        const headU = ((time * hz + b.phase) % 1 + 1) % 1;
        const headY = midY + ecgSample(headU, b.amp);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(2010, headY, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 右侧跳动读数（BPM / O2 / TEMP）
        ctx.font = 'bold 6.1px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`HR ${String(bpm).padStart(2, '0')} BPM`, 2016, ry + 6.5);
        ctx.fillStyle = PAL.mfdPeak;
        ctx.fillText(`O2 ${o2Val}% · ${b.temp.toFixed(1)}°`, 2016, ry + 14.5);
    });

    // 3. 6 节装甲列车控制车高亮通讯脉冲 + 动力车待机稳态指示
    const ctrlX = 1793 + 3 * 35; // 第 4 节控制车
    const comPulse = 0.5 + 0.5 * Math.sin(time * 2.8);
    ctx.strokeStyle = `rgba(153, 255, 194, ${(0.35 + 0.55 * comPulse).toFixed(3)})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(ctrlX + 23, 621 + 9.5, 2.2 + comPulse * 2.2, 0, Math.PI * 2);
    ctx.stroke();

    // 控制车天线尖端信号点
    ctx.fillStyle = comPulse > 0.5 ? '#ffffff' : PAL.mfdMain;
    ctx.beginPath(); ctx.arc(ctrlX + 26, 616.8, 1.2, 0, Math.PI * 2); ctx.fill();

    // 第 6 节车头停靠绿灯（已进站制动）
    const noseX = 1793 + 5 * 35 + 36;
    ctx.fillStyle = PAL.stOkBright;
    ctx.beginPath(); ctx.arc(noseX, 631, 1.6, 0, Math.PI * 2); ctx.fill();

    // 4. 下区三项右侧房间实时子系统只读小窗
    // 4A. 站台 / 屏蔽门状态（直读真实 l8_east_station_platform_doors）
    const psd = readEastPlatformDoorsState();
    const psdOpenPct = Math.round(psd.openProgress * 100);
    const psdStatusTxt = psd.preCloseWarn
        ? 'CLOSING'
        : (psd.openProgress > 0.92 ? 'OPEN' : (psd.openProgress > 0.05 ? 'MOVING' : 'SEALED'));
    const psdCol = psd.preCloseWarn ? PAL.stWarn : (psd.openProgress > 0.05 ? PAL.stOkBright : PAL.mfdHi);

    ctx.font = 'bold 5.8px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = psdCol;
    ctx.fillText(`PSD: ${psdStatusTxt}`, 1780, 684.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('TRN: DOCKED', 1780, 694.5);

    // 迷你双开屏蔽门实时动画示意
    const doorBoxX = 1838;
    const doorBoxY = 681;
    const doorBoxW = 36;
    ctx.fillStyle = '#010b05';
    ctx.fillRect(doorBoxX, doorBoxY, doorBoxW, 14);
    ctx.strokeStyle = PAL.mfdMid;
    ctx.strokeRect(doorBoxX, doorBoxY, doorBoxW, 14);
    const leafW = Math.max(2, (doorBoxW * 0.5 - 1.5) * (1 - psd.openProgress * 0.82));
    ctx.fillStyle = psdCol;
    ctx.fillRect(doorBoxX + 1, doorBoxY + 1.5, leafW, 11);
    ctx.fillRect(doorBoxX + doorBoxW - 1 - leafW, doorBoxY + 1.5, leafW, 11);

    ctx.fillStyle = PAL.mfdPeak;
    ctx.fillText(`GATE 01-02 · ${String(psdOpenPct).padStart(2, '0')}%`, 1780, 706.5);

    // 4B. 潜艇 / 干船坞（直读真实 48s 循环 getDrydockWaterState + 吊车）
    const dock = getDrydockWaterState(time);
    const gantry = getGantryCraneCycleState(time, dock);
    const loader = getLoadingCraneCycleState(time, dock);
    const waterPct = Math.round((dock.level || 0) * 100);
    const dockPhaseTag =
        dock.phase === 'flood' ? 'FLOOD' :
        dock.phase === 'high'  ? 'HIGH' :
        dock.phase === 'drain' ? 'DRAIN' : 'DRY';
    const cranesBusy = !!((gantry && gantry.moving) || (loader && loader.stage && loader.stage !== 'idle'));

    ctx.fillStyle = dock.pumpActive ? PAL.stWarn : PAL.stOkBright;
    ctx.fillText(`DOCK: ${dockPhaseTag}`, 1888, 684.5);
    ctx.fillStyle = cranesBusy ? PAL.stWarn : PAL.mfdHi;
    ctx.fillText(`CRN : ${cranesBusy ? 'ACTIVE' : 'PARKED'}`, 1888, 694.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`WTR : ${String(waterPct).padStart(3, ' ')}%`, 1888, 706.5);

    // 干船坞水位竖条指示
    const lvlX = 1966;
    const lvlY = 680;
    const lvlH = 29;
    ctx.fillStyle = '#010b05';
    ctx.fillRect(lvlX, lvlY, 16, lvlH);
    const fillH = Math.max(2, lvlH * (dock.level || 0));
    ctx.fillStyle = dock.pumpActive ? 'rgba(251, 191, 36, 0.55)' : 'rgba(0, 255, 102, 0.45)';
    ctx.fillRect(lvlX + 1, lvlY + lvlH - fillH, 14, fillH);
    ctx.strokeStyle = PAL.mfdMain;
    ctx.strokeRect(lvlX, lvlY, 16, lvlH);

    // 4C. 停机坪 / CV-22（同步东侧主控室 26s 真实起降周期）
    const vtolT = ((time + 5.3) % 26.0 + 26.0) % 26.0;
    let vtolStage = 'STBY';
    let rpmTarget = 0.24;
    if (vtolT >= 7.0 && vtolT < 13.0) {
        vtolStage = 'PRE';
        rpmTarget = 0.24 + 0.30 * ((vtolT - 7.0) / 6.0);
    } else if (vtolT >= 13.0 && vtolT < 20.0) {
        vtolStage = 'SPUP';
        rpmTarget = 0.54 + 0.34 * ((vtolT - 13.0) / 7.0);
    } else if (vtolT >= 20.0) {
        vtolStage = 'RDY';
        rpmTarget = 0.88 - 0.64 * Math.max(0, (vtolT - 23.2) / 2.8);
    }
    const rpmPct = Math.round(rpmTarget * 100);
    const vtolCol = vtolStage === 'SPUP' ? PAL.stWarn : (vtolStage === 'RDY' ? PAL.stOkBright : PAL.mfdHi);

    ctx.fillStyle = vtolCol;
    ctx.fillText(`PAD : ${vtolStage}`, 1997, 684.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`RPM : ${rpmPct}%`, 1997, 694.5);
    ctx.fillStyle = PAL.mfdPeak;
    ctx.fillText('VTOL: CLEAR', 1997, 706.5);

    // 迷你双旋翼转速示意圈
    const rotorAng = time * (2.5 + rpmTarget * 12.0);
    for (const rcx of [2064, 2082]) {
        const rcy = 692;
        ctx.strokeStyle = 'rgba(0, 255, 102, 0.35)';
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(rcx, rcy, 6.2, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = vtolCol;
        ctx.lineWidth = 1.0;
        for (let b = 0; b < 3; b++) {
            const a = rotorAng + (b * Math.PI * 2) / 3;
            ctx.beginPath();
            ctx.moveTo(rcx, rcy);
            ctx.lineTo(rcx + Math.cos(a) * 5.4, rcy + Math.sin(a) * 5.4);
            ctx.stroke();
        }
    }

    // 5. 统一底部状态栏 + 滚动日志 (x: 1786..2094, y: 718..740)
    const anyWarn = dock.pumpActive || vtolStage === 'SPUP' || psd.preCloseWarn;
    ctx.fillStyle = anyWarn ? PAL.stWarn : PAL.stOkBright;
    ctx.beginPath(); ctx.arc(1794, 729, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 6.4px monospace';
    ctx.fillStyle = anyWarn ? PAL.stWarn : '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(anyWarn ? 'OPS-ACT' : 'NOMINAL', 1800, 729.3);

    ctx.strokeStyle = PAL.mfdMid;
    ctx.beginPath(); ctx.moveTo(1836, 721); ctx.lineTo(1836, 737); ctx.stroke();

    drawScrollingLog(
        ctx, 1840, 720, 250, 18, PAL.mfdPeak,
        [
            'BIO-TELEMETRY SYNCED: SPECTRE ACTIVE · NEXUS ONLINE · OVERLORD STANDBY',
            'ARMORED EXPRESS 06 CARS DOCKED AT CMD PLATFORM · BRAKES LOCKED · 0 KM/H',
            `EAST BAY SYNC: DRYDOCK ${dockPhaseTag} ${waterPct}% · VTOL ${vtolStage} ${rpmPct}% · PSD ${psdStatusTxt}`,
            'CONTROL CAR 04 COMMS ARRAY LINKED TO CENTRAL COMMAND',
        ],
        time + 8.5, 21
    );

    // 6. 右下斜角总线负载动态条 + 同步灯（与左屏镜像对称）
    for (let b = 0; b < 14; b++) {
        const load = 0.28 + 0.52 * (0.5 + 0.5 * Math.sin(time * 1.4 + b * 0.65));
        const bx = 1916 + b * 12;
        const bh = Math.round(load * 9);
        ctx.fillStyle = load > 0.72 ? PAL.stWarn : PAL.mfdMain;
        ctx.fillRect(bx, 768 - bh, 8, bh);
    }
    ctx.fillStyle = PAL.stOkBright;
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 1.8 + 0.5);
    ctx.beginPath(); ctx.arc(2006, 785, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0;

    ctx.restore();
}

// -------------------------------------------------------------------------
// 9. 静态层总烘焙（2× 超采样抗锯齿）+ 导出独立道具构造器
// -------------------------------------------------------------------------
function drawAllThreeScreensStatic(ctx) {
    drawLeftScreenStatic(ctx);
    drawCenterScreenStatic(ctx);
    drawRightScreenStatic(ctx);
}

export function getMiddleRoomTopScreensProp() {
    const cacheKey = '__l8MiddleTopScreensStatic_v2';
    let lastNowMs = 0;
    let simTimeSec = 0;

    return {
        id: 'l8_middle_top_command_screens',
        type: 'command_screens_triptych',
        x: BOX_X,
        y: BOX_Y,
        w: BOX_W,
        h: BOX_H,
        cx: 1600,
        cy: 635,
        label: 'CENTRAL COMMAND TRIPTYCH MONITORS',
        displayName: 'COMMAND MONITORS',
        noCollision: true,
        hideLabel: true,
        draw: (ctx) => {
            // 视口裁剪：屏幕在画面外时跳过动态计算与绘制
            const camX = Math.max(0, window.cameraX || 0);
            const camY = Math.max(0, window.cameraY || 0);
            const vw = window.innerWidth || 1920;
            const vh = window.innerHeight || 1080;
            if (BOX_X + BOX_W + 40 < camX || BOX_X - 40 > camX + vw ||
                BOX_Y + BOX_H + 40 < camY || BOX_Y - 40 > camY + vh) {
                return;
            }

            // 1. 首次 2× 超采样烘焙静态底座
            if (!window[cacheKey]) {
                const SS = 2;
                const hi = document.createElement('canvas');
                hi.width = BOX_W * SS;
                hi.height = BOX_H * SS;
                const hctx = hi.getContext('2d');
                hctx.save();
                hctx.scale(SS, SS);
                hctx.translate(-BOX_X, -BOX_Y);
                drawAllThreeScreensStatic(hctx);
                hctx.restore();

                const baked = document.createElement('canvas');
                baked.width = BOX_W;
                baked.height = BOX_H;
                const bctx = baked.getContext('2d');
                bctx.imageSmoothingEnabled = true;
                bctx.imageSmoothingQuality = 'high';
                bctx.drawImage(hi, 0, 0, BOX_W, BOX_H);
                window[cacheKey] = baked;
            }

            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(window[cacheKey], BOX_X, BOX_Y);
            ctx.restore();

            // 2. 暂停感知统一时钟推进（保证三屏时间严格同步，暂停时冻结）
            const nowMs = (typeof performance !== 'undefined' && performance.now)
                ? performance.now()
                : (Date.now() - MODULE_START_MS);
            if (lastNowMs > 0) {
                const dt = Math.min(0.1, Math.max(0, (nowMs - lastNowMs) * 0.001));
                if (!window.__l8IsPaused) {
                    simTimeSec += dt;
                }
            }
            lastNowMs = nowMs;

            // 与东侧船坞/主控室统一时间轴（未暂停时取真实墙钟秒，确保船坞水位/吊车/停机坪 100% 同步）
            const liveTime = window.__l8IsPaused ? simTimeSec : (nowMs * 0.001);
            if (!window.__l8IsPaused) {
                simTimeSec = liveTime;
            }
            const clockStr = formatSyncedClock(liveTime);

            // 3. 三屏动态叠加层（零 shadowBlur）
            drawLeftScreenDynamic(ctx, liveTime, clockStr);
            drawCenterScreenDynamic(ctx, liveTime, clockStr);
            drawRightScreenDynamic(ctx, liveTime, clockStr);
        },
    };
}
