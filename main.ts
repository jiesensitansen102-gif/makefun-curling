// makefun-curling - 冰壶游戏 (TypeScript)
// 玩法: 按住冰壶向后拖拽蓄力, 松手投壶; 冰壶滑行时点击冰面扫冰可减小摩擦、延长滑行。
// 目标: 让冰壶停在圆垒 (house) 中心附近, 距离越近得分越高。共 5 壶。

type Vec = { x: number; y: number };
type Stone = { pos: Vec; vel: Vec; spin: number; moving: boolean; scored: boolean };

const W = 900, H = 520;
const HOUSE: Vec = { x: 720, y: H / 2 };
const RINGS = [110, 78, 46, 16];
const START: Vec = { x: 110, y: H / 2 };
const FRICTION = 0.992;
const SWEEP_FRICTION = 0.997;
const TOTAL = 5;

const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const info = document.getElementById("info")!;
canvas.width = W; canvas.height = H;

let stones: Stone[] = [];
let drag: Vec | null = null;
let sweeping = false;
let totalScore = 0;

function newStone(): Stone {
  return { pos: { ...START }, vel: { x: 0, y: 0 }, spin: 0, moving: false, scored: false };
}
function current(): Stone {
  if (!stones.length || stones[stones.length - 1].scored) stones.push(newStone());
  return stones[stones.length - 1];
}
function scoreOf(s: Stone): number {
  const d = Math.hypot(s.pos.x - HOUSE.x, s.pos.y - HOUSE.y);
  if (d <= RINGS[3]) return 10;
  if (d <= RINGS[2]) return 6;
  if (d <= RINGS[1]) return 3;
  if (d <= RINGS[0]) return 1;
  return 0;
}
function drawIce(): void {
  ctx.fillStyle = "#dceef7"; ctx.fillRect(0, 0, W, H);
  const colors = ["#2f6fb2", "#ffffff", "#d64545", "#ffffff"];
  RINGS.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2);
    ctx.fillStyle = colors[i]; ctx.fill();
  });
  ctx.strokeStyle = "#9db8c6"; ctx.beginPath();
  ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
}
function drawStone(s: Stone, i: number): void {
  ctx.beginPath(); ctx.arc(s.pos.x, s.pos.y, 18, 0, Math.PI * 2);
  ctx.fillStyle = "#8a8f94"; ctx.fill();
  ctx.strokeStyle = "#555"; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.pos.x, s.pos.y, 9, 0, Math.PI * 2);
  ctx.fillStyle = i % 2 ? "#f2c230" : "#d64545"; ctx.fill();
}
function render(): void {
  drawIce();
  stones.forEach(drawStone);
  const s = current();
  if (drag && !s.moving) {
    ctx.strokeStyle = "#d64545"; ctx.setLineDash([6, 4]); ctx.beginPath();
    ctx.moveTo(s.pos.x, s.pos.y);
    ctx.lineTo(s.pos.x + (s.pos.x - drag.x), s.pos.y + (s.pos.y - drag.y));
    ctx.stroke(); ctx.setLineDash([]);
  }
  const left = TOTAL - stones.filter((x) => x.scored).length;
  info.textContent = left > 0
    ? `第 ${TOTAL - left + 1} / ${TOTAL} 壶 · 总分 ${totalScore} · 拖拽投壶, 滑行时按住冰面扫冰`
    : `比赛结束! 总分 ${totalScore} / ${TOTAL * 10} · 刷新页面再来一局`;
}
function step(): void {
  const s = stones[stones.length - 1];
  if (s && s.moving) {
    const f = sweeping ? SWEEP_FRICTION : FRICTION;
    s.vel.x *= f; s.vel.y *= f;
    s.vel.y += s.spin * 0.004; // 旋转带来弧线 (curl)
    s.pos.x += s.vel.x; s.pos.y += s.vel.y;
    if (s.pos.y < 20 || s.pos.y > H - 20) s.vel.y *= -0.6;
    if (Math.hypot(s.vel.x, s.vel.y) < 0.08 || s.pos.x > W - 10) {
      s.moving = false; s.scored = true; totalScore += scoreOf(s);
    }
  }
  render();
  requestAnimationFrame(step);
}
function pointer(e: PointerEvent): Vec {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener("pointerdown", (e) => {
  const s = current();
  if (s.moving) { sweeping = true; return; }
  if (stones.filter((x) => x.scored).length < TOTAL) drag = pointer(e);
});
canvas.addEventListener("pointermove", (e) => { if (drag) drag = pointer(e); });
canvas.addEventListener("pointerup", () => {
  sweeping = false;
  const s = current();
  if (!drag || s.moving) { drag = null; return; }
  s.vel = { x: (s.pos.x - drag.x) * 0.09, y: (s.pos.y - drag.y) * 0.09 };
  s.spin = s.vel.y;
  if (Math.hypot(s.vel.x, s.vel.y) > 0.5) s.moving = true;
  drag = null;
});
current();
requestAnimationFrame(step);
