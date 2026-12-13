"use strict";
const KEY = "neuru-forest-v1";
const app = document.querySelector("#app");
const fresh = () => ({ team: "", start: 0, end: 0, hints: 0, done: {}, notes: {}, images: {}, open: {} });
let state = fresh();
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* 처음부터 */ }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { alert("저장 공간이 부족해요. 게임은 계속할 수 있지만 새로 고치면 일부가 사라질 수 있어요."); }
}

// 화면 조각 만들기. 입력한 글은 항상 글자로만 넣는다.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}
const show = (...nodes) => { app.replaceChildren(...nodes.filter(Boolean)); window.scrollTo(0, 0); };
const button = (text, onclick, className = "") => el("button", { type: "button", textContent: text, onclick, className });
const card = (...children) => el("section", { className: "card" }, ...children);
const normalize = (text) => text.replace(/[\s.,!?]/g, "").toLowerCase();

const FACES = {
  "느루": '<circle cx="23" cy="19" r="17" fill="#5c8a45"/><rect x="15" y="22" width="16" height="22" rx="5" fill="#8a5a2b"/><path d="M18 30h3M25 30h3M20 37q3 2 6 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>',
  "톡톡이": '<circle cx="21" cy="24" r="16" fill="#3b4a5a"/><path d="M10 12q11-12 22 0z" fill="#c8402f"/><circle cx="25" cy="21" r="4" fill="#fff"/><circle cx="26" cy="21" r="2" fill="#000"/><path d="M34 24l12 4-12 3z" fill="#e0a030"/>',
};
function talk([who, text]) {
  const face = el("div", { className: "face" });
  face.innerHTML = `<svg viewBox="0 0 46 46" aria-hidden="true">${FACES[who]}</svg>`;
  return el("div", { className: "talk" }, face, el("div", { className: "bubble" }, el("b", { textContent: who }), text));
}

const doneCount = () => GAME.stations.filter((_, i) => state.done[i]).length;
const pieces = () => el("div", { className: "pieces" },
  ...GAME.stations.map((s, i) => el("span", { textContent: state.done[i] ? s.piece : "?", className: state.done[i] ? "" : "empty" })));

function tick() {
  const clock = document.querySelector("#clock");
  if (!state.start) { clock.textContent = ""; return; }
  const sec = Math.floor(((state.end || Date.now()) - state.start) / 1000);
  clock.textContent = `⏱ ${Math.floor(sec / 60)}분 ${String(sec % 60).padStart(2, "0")}초`;
}
setInterval(tick, 1000);

function startScreen() {
  const name = el("input", { placeholder: "모둠 이름", maxLength: 20 });
  const message = el("p", { className: "message" });
  show(
    el("h1", { textContent: "느루의 잃어버린 나이테" }),
    el("p", { className: "center sub", textContent: "숲을 걸으며 기억 조각 8개를 찾는 생태 방탈출 · 약 50분" }),
    card(el("h2", { textContent: "시작 전에 약속해요" }),
      el("p", { textContent: "• 모둠이 함께 다니고, 선생님이 보이는 곳에 있어요.\n• 걸을 때는 화면을 보지 않아요.\n• 나뭇잎·꽃·벌레는 눈으로 보고, 꺾지 않아요.\n• 사진에 친구 얼굴이 나오지 않게 찍어요.", style: "white-space:pre-line;margin:0" })),
    card(name, button("이야기 시작하기", () => {
      if (!name.value.trim()) { message.textContent = "모둠 이름을 적어 주세요."; return; }
      state.team = name.value.trim(); save(); introScreen();
    }), message),
  );
}

function introScreen() {
  show(...GAME.intro.map(talk), button("숲으로 출발!", () => {
    if (!state.start) state.start = Date.now();
    save(); tick(); mapScreen();
  }));
}

function mapScreen() {
  const count = doneCount();
  const buttons = GAME.stations.map((s, i) => {
    const b = button("", () => (state.done[i] || state.open[i] ? stationScreen(i) : codeScreen(i)), state.done[i] ? "done" : "");
    b.append(el("span", { className: "icon", textContent: state.done[i] ? "✅" : s.icon }), s.place);
    return b;
  });
  show(
    card(el("h2", { textContent: `${state.team} 모둠 · 기억 ${count}/${GAME.stations.length}` }), pieces(),
      el("p", { className: "sub center", textContent: "아무 곳이나 먼저 가도 돼요. 장소에 있는 카드의 숫자를 넣으세요." })),
    el("div", { className: "map" }, ...buttons),
    count === GAME.stations.length ? button("느루에게 돌아가기 🌳", finalScreen) : null,
    button("처음부터 다시 하기", () => {
      if (confirm("지금까지의 기록이 모두 지워져요. 다시 시작할까요?")) { state = fresh(); save(); tick(); startScreen(); }
    }, "light"),
  );
}

function codeScreen(i) {
  const s = GAME.stations[i];
  const input = el("input", { inputMode: "numeric", maxLength: 4, placeholder: "장소 카드의 숫자 4개" });
  const message = el("p", { className: "message" });
  show(
    card(el("h2", { textContent: `${s.icon} ${s.place}` }),
      el("p", { textContent: "이 장소를 찾아가 카드를 확인하세요." }), input,
      button("미션 열기", () => {
        if (input.value.trim() !== s.code) { message.textContent = "숫자가 달라요. 장소 카드를 다시 확인해요."; return; }
        state.open[i] = true; save(); stationScreen(i);
      }), message),
    button("지도로 돌아가기", mapScreen, "light"),
  );
}

// 사진은 인터넷으로 보내지 않고, 작게 줄여 이 기기에만 둔다.
function shrink(source, width, height) {
  const scale = Math.min(1, 480 / Math.max(width, height));
  const canvas = el("canvas", { width: Math.round(width * scale), height: Math.round(height * scale) });
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
}

function photoBox(i) {
  const preview = el("img", { className: "photo", alt: "찍은 사진", hidden: !state.images[i], src: state.images[i] || "" });
  const input = el("input", { type: "file", accept: "image/*", capture: "environment", hidden: true });
  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      state.images[i] = shrink(img, img.width, img.height);
      preview.src = state.images[i]; preview.hidden = false; save();
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  };
  return el("div", {}, button("📷 사진 찍기", () => input.click(), "light"), input, preview);
}

function drawBox(i) {
  const canvas = el("canvas", { width: 500, height: 300 });
  const pen = canvas.getContext("2d");
  Object.assign(pen, { strokeStyle: "#5a3411", lineWidth: 5, lineCap: "round" });
  if (state.images[i]) { const img = new Image(); img.onload = () => pen.drawImage(img, 0, 0, 500, 300); img.src = state.images[i]; }
  let drawing = false;
  const point = (e) => {
    const box = canvas.getBoundingClientRect();
    return [(e.clientX - box.left) * (500 / box.width), (e.clientY - box.top) * (300 / box.height)];
  };
  const finish = () => {
    if (!drawing) return;
    drawing = false;
    // 배경색까지 함께 저장해야 앨범에서도 땅이 보인다.
    const out = el("canvas", { width: 500, height: 300 });
    const c = out.getContext("2d");
    c.fillStyle = "#d9bd92"; c.fillRect(0, 0, 500, 300);
    c.drawImage(canvas, 0, 0);
    state.images[i] = out.toDataURL("image/jpeg", 0.7); save();
  };
  canvas.onpointerdown = (e) => { drawing = true; canvas.setPointerCapture(e.pointerId); pen.beginPath(); pen.moveTo(...point(e)); };
  canvas.onpointermove = (e) => { if (drawing) { pen.lineTo(...point(e)); pen.stroke(); } };
  canvas.onpointerup = finish;
  canvas.onpointercancel = finish;
  return el("div", {}, canvas, button("지우고 다시 그리기", () => { pen.clearRect(0, 0, 500, 300); delete state.images[i]; save(); }, "light"));
}

function hintBox(hints) {
  const box = el("div");
  let used = 0;
  const b = button(`💡 힌트 보기 (${hints.length}개)`, () => {
    box.insertBefore(el("p", { className: "sub", textContent: `힌트 ${used + 1}: ${hints[used]}` }), b);
    used += 1; state.hints += 1; save();
    if (used === hints.length) b.disabled = true;
    b.textContent = `💡 힌트 보기 (${hints.length - used}개)`;
  }, "light");
  box.append(b);
  return box;
}

function stationScreen(i) {
  const s = GAME.stations[i];
  const solved = state.done[i];
  const note = el("textarea", { placeholder: s.placeholder, maxLength: 200, value: state.notes[i] || "" });
  note.oninput = () => { state.notes[i] = note.value; save(); };
  const answer = el("input", { placeholder: "정답", maxLength: 20 });
  const message = el("p", { className: "message" });

  const check = () => {
    if (!state.notes[i]?.trim()) { message.textContent = "먼저 위의 관찰 기록을 적어 주세요."; return; }
    if (s.photo && !state.images[i]) { message.textContent = "먼저 사진을 찍어 주세요."; return; }
    if (s.draw && !state.images[i]) { message.textContent = "먼저 뿌리를 그려 주세요."; return; }
    if (!s.answer.some((a) => normalize(a) === normalize(answer.value))) { message.textContent = "아직 아니에요. 다시 생각해 볼까요?"; return; }
    state.done[i] = true; save(); pieceScreen(i);
  };
  answer.onkeydown = (e) => { if (e.key === "Enter") check(); };

  show(
    el("h2", { textContent: `${s.icon} ${s.title}` }),
    ...s.story.map(talk),
    card(el("h2", { textContent: "관찰 미션" }), el("p", { textContent: s.task }),
      s.photo ? photoBox(i) : null, s.draw ? drawBox(i) : null, note),
    card(el("h2", { textContent: "기억의 자물쇠" }), el("p", { textContent: s.question }),
      solved ? el("p", { className: "message", textContent: `이미 풀었어요. 얻은 조각: ${s.piece}` }) : answer,
      solved ? null : button("자물쇠 열기", check),
      solved ? null : hintBox(s.hints), message),
    button("지도로 돌아가기", mapScreen, "light"),
  );
}

function pieceScreen(i) {
  const s = GAME.stations[i];
  show(card(
    el("h2", { className: "center", textContent: "🔓 기억 조각을 찾았어요!" }),
    el("div", { className: "pieces" }, el("span", { textContent: s.piece })),
    el("p", { className: "center", textContent: `${doneCount()} / ${GAME.stations.length} 조각` }),
    button("지도로 돌아가기", mapScreen),
  ));
}

function finalScreen() {
  if (state.end) return endScreen();
  const answer = el("input", { placeholder: "여덟 글자 문장", maxLength: 20 });
  const message = el("p", { className: "message" });
  const check = () => {
    if (normalize(answer.value) !== GAME.final.answer) { message.textContent = "느루가 고개를 갸웃해요. 조각의 순서를 바꿔 보세요."; return; }
    state.end = Date.now(); save(); tick(); endScreen();
  };
  answer.onkeydown = (e) => { if (e.key === "Enter") check(); };
  show(
    talk(["느루", "조각이 모두 모였구나. 그런데 순서가 뒤죽박죽이야. 바른 문장으로 말해 주겠니?"]),
    card(pieces(), answer, button("느루에게 말하기", check), hintBox(GAME.final.hints), message),
    button("지도로 돌아가기", mapScreen, "light"),
  );
}

const RING = `<svg class="ring" viewBox="0 0 100 100" aria-label="나이테">
<circle cx="50" cy="50" r="48" fill="#8a5a2b"/><circle cx="50" cy="50" r="43" fill="#e8cf9f"/>
${[37, 31, 25, 19, 13, 7].map((r) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="#a97c46" stroke-width="1.4"/>`).join("")}
<circle cx="50" cy="50" r="2.5" fill="#8a5a2b"/></svg>`;

function endScreen() {
  const minutes = Math.max(1, Math.round((state.end - state.start) / 60000));
  const ring = el("div"); ring.innerHTML = RING;
  const album = GAME.stations.map((s, i) => el("figure", {},
    state.images[i] ? el("img", { src: state.images[i], alt: s.title }) : null,
    el("figcaption", { textContent: `${s.icon} ${s.title}\n${state.notes[i] || ""}` })));
  show(
    ...GAME.ending.map(talk),
    el("section", { className: "card certificate" },
      el("h2", { textContent: "느루 숲 지킴이 임명장" }), ring,
      el("h1", { textContent: `${state.team} 모둠` }),
      el("p", { textContent: "위 모둠은 숲을 자세히 들여다보고 느루의 기억을 모두 찾았기에 숲 지킴이로 임명합니다." }),
      el("p", { className: "sub", textContent: `걸린 시간 ${minutes}분 · 힌트 ${state.hints}번` })),
    card(el("h2", { textContent: "우리 모둠 숲 기록" }), el("div", { className: "album" }, ...album)),
    button("인쇄하거나 PDF로 저장하기", () => window.print()),
    button("처음부터 다시 하기", () => {
      if (confirm("지금까지의 기록이 모두 지워져요. 다시 시작할까요?")) { state = fresh(); save(); tick(); startScreen(); }
    }, "light"),
  );
}

tick();
if (state.end) endScreen();
else if (state.start) mapScreen();
else startScreen();
