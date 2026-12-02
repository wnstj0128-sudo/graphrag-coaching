const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const conceptSeed = [
  {
    id: "sequence",
    label: "등비수열",
    community: "수열과 함수",
    mastery: 0.58,
    difficulty: 0.45,
    forgettingRisk: 0.42,
    evidenceCount: 7,
    keywords: ["공비", "일반항", "합", "점화식"],
    summary: "극한과 함수 단원으로 넘어가기 전에 안정화해야 하는 기초 패턴입니다."
  },
  {
    id: "limit",
    label: "함수의 극한",
    community: "미적분 기초",
    mastery: 0.42,
    difficulty: 0.62,
    forgettingRisk: 0.71,
    evidenceCount: 11,
    keywords: ["좌극한", "우극한", "연속", "수렴"],
    summary: "미분계수 이해의 선수 개념이며, 그래프 해석 오답과 자주 연결됩니다."
  },
  {
    id: "derivative",
    label: "미분계수",
    community: "미적분 기초",
    mastery: 0.35,
    difficulty: 0.7,
    forgettingRisk: 0.77,
    evidenceCount: 13,
    keywords: ["평균변화율", "순간변화율", "접선", "극한"],
    summary: "최근 오답이 가장 많이 발생한 개념입니다. 함수의 극한과 함께 복습해야 합니다."
  },
  {
    id: "optimization",
    label: "최대최소",
    community: "미분 활용",
    mastery: 0.5,
    difficulty: 0.78,
    forgettingRisk: 0.55,
    evidenceCount: 5,
    keywords: ["증감표", "임계점", "도함수", "구간"],
    summary: "미분계수와 도함수 해석이 안정되어야 문제 해결 속도가 올라갑니다."
  },
  {
    id: "conditional",
    label: "조건부확률",
    community: "확률과 통계",
    mastery: 0.39,
    difficulty: 0.66,
    forgettingRisk: 0.68,
    evidenceCount: 9,
    keywords: ["사건", "교집합", "베이즈", "독립"],
    summary: "사건 분해를 놓치면 같은 유형을 반복해서 틀리는 경향이 있습니다."
  },
  {
    id: "distribution",
    label: "확률분포",
    community: "확률과 통계",
    mastery: 0.53,
    difficulty: 0.58,
    forgettingRisk: 0.49,
    evidenceCount: 4,
    keywords: ["기댓값", "분산", "이항분포", "정규분포"],
    summary: "조건부확률 이후 통계 추론으로 넘어가는 연결 단원입니다."
  }
];

const edgeSeed = [
  { from: "sequence", to: "limit", type: "prerequisite_of", label: "선수" },
  { from: "limit", to: "derivative", type: "prerequisite_of", label: "선수" },
  { from: "derivative", to: "optimization", type: "used_by", label: "활용" },
  { from: "conditional", to: "distribution", type: "prerequisite_of", label: "선수" },
  { from: "limit", to: "optimization", type: "confuses_with", label: "혼동" },
  { from: "derivative", to: "conditional", type: "competes_for_time", label: "시간경쟁" }
];

const state = {
  profile: {
    type: "대학입시생",
    goal: "수능 수학 2등급 안정권",
    deadline: "2026-11-19",
    weeklyHours: 18,
    weakConcepts: ["함수의 극한", "미분계수", "조건부확률"],
    consent: true
  },
  concepts: structuredClone(conceptSeed),
  edges: structuredClone(edgeSeed),
  events: [],
  plan: [],
  sourceText: "",
  selectedNodeId: "derivative",
  currentItem: null,
  canvasNodes: []
};

const dayNames = ["오늘", "내일", "3일차", "4일차", "5일차", "6일차", "7일차"];

function cloneInitialState() {
  state.profile = {
    type: "대학입시생",
    goal: "수능 수학 2등급 안정권",
    deadline: "2026-11-19",
    weeklyHours: 18,
    weakConcepts: ["함수의 극한", "미분계수", "조건부확률"],
    consent: true
  };
  state.concepts = structuredClone(conceptSeed);
  state.edges = structuredClone(edgeSeed);
  state.events = [];
  state.plan = [];
  state.sourceText = "";
  state.selectedNodeId = "derivative";
  state.currentItem = null;
}

function iconNameForRoute(route) {
  if (route === "Local Search") return "local";
  if (route === "Global Search") return "global";
  if (route === "DRIFT Search") return "drift";
  if (route === "Basic Search") return "basic";
  return "question";
}

function logEvent(type, detail) {
  const event = {
    type,
    detail,
    time: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  };
  state.events.unshift(event);
  state.events = state.events.slice(0, 20);
  renderOps();
}

function daysUntil(dateText) {
  const today = new Date();
  const target = new Date(`${dateText}T00:00:00`);
  const diff = target.getTime() - today.getTime();
  return Math.max(1, Math.ceil(diff / 86400000));
}

function profileFromForm() {
  return {
    type: $("#profileType").value,
    goal: $("#goalInput").value.trim() || "개인 학습 목표",
    deadline: $("#deadlineInput").value || state.profile.deadline,
    weeklyHours: Number($("#weeklyHoursInput").value || 12),
    weakConcepts: $("#weakInput").value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    consent: $("#consentInput").checked
  };
}

function hydrateProfileForm() {
  $("#profileType").value = state.profile.type;
  $("#goalInput").value = state.profile.goal;
  $("#deadlineInput").value = state.profile.deadline;
  $("#weeklyHoursInput").value = state.profile.weeklyHours;
  $("#weakInput").value = state.profile.weakConcepts.join(", ");
  $("#consentInput").checked = state.profile.consent;
  $("#profileChip").textContent = state.profile.type;
  $("#goalChip").textContent = state.profile.goal;
}

function conceptById(id) {
  return state.concepts.find((concept) => concept.id === id);
}

function conceptScore(concept) {
  const weakMatch = state.profile.weakConcepts.some((weak) => concept.label.includes(weak) || weak.includes(concept.label));
  const goalAlignment = weakMatch ? 0.95 : 0.68;
  const urgency = Math.min(1, 55 / daysUntil(state.profile.deadline));
  const masteryGap = 1 - concept.mastery;
  const reviewDue = concept.forgettingRisk;
  const difficultyFit = 1 - Math.abs(concept.difficulty - 0.62);
  const preferenceFit = concept.community.includes("미적분") ? 0.74 : 0.62;
  const prereqPenalty = state.edges
    .filter((edge) => edge.to === concept.id && edge.type === "prerequisite_of")
    .some((edge) => conceptById(edge.from)?.mastery < 0.45) ? 0.12 : 0;

  return Math.max(
    0,
    (0.3 * goalAlignment) +
    (0.2 * urgency) +
    (0.2 * masteryGap) +
    (0.15 * reviewDue) +
    (0.1 * difficultyFit) +
    (0.05 * preferenceFit) -
    prereqPenalty
  );
}

function buildPlan() {
  const dailyMinutes = Number($("#dailyMinutesInput")?.value || Math.round((state.profile.weeklyHours * 60) / 6));
  const sessionLength = Number($("#sessionLengthInput")?.value || 40);
  const fatigueMode = $("#fatigueInput")?.value || "balanced";
  const maxSessions = Math.max(1, Math.floor(dailyMinutes / sessionLength));
  const fatigueCap = fatigueMode === "strict" ? Math.max(1, maxSessions - 1) : maxSessions;
  const examBias = fatigueMode === "exam" ? 1.12 : 1;
  const ranked = [...state.concepts]
    .map((concept) => ({ ...concept, score: conceptScore(concept) * examBias }))
    .sort((a, b) => b.score - a.score);

  const plan = [];
  for (let day = 0; day < 7; day += 1) {
    const daySessions = Math.min(fatigueCap, day === 6 ? 1 : fatigueCap);
    for (let slot = 0; slot < daySessions; slot += 1) {
      const concept = ranked[(day + slot) % ranked.length];
      const method = chooseMethod(concept, slot);
      plan.push({
        day,
        slot: slot + 1,
        minutes: sessionLength,
        conceptId: concept.id,
        concept: concept.label,
        method,
        reason: reasonForConcept(concept),
        score: concept.score
      });
    }
  }
  state.plan = plan;
  logEvent("plan_solver", `주간 계획 ${plan.length}개 세션 생성`);
  renderPlan();
  renderToday();
}

function chooseMethod(concept, slot) {
  if (concept.forgettingRisk > 0.68) return slot === 0 ? "복습 큐" : "오답 교정";
  if (concept.mastery < 0.45) return "개념 회복";
  if (slot % 2 === 0) return "문제 풀이";
  return "정리 노트";
}

function reasonForConcept(concept) {
  const gap = Math.round((1 - concept.mastery) * 100);
  const risk = Math.round(concept.forgettingRisk * 100);
  return `mastery gap ${gap}%, 복습 필요도 ${risk}%`;
}

function renderPlan() {
  const table = $("#planTable");
  if (!table) return;
  if (!state.plan.length) buildPlan();
  table.innerHTML = state.plan.map((item) => `
    <tr>
      <td>${dayNames[item.day]}</td>
      <td>${item.slot}세션 · ${item.minutes}분</td>
      <td><strong>${item.concept}</strong></td>
      <td>${item.method}</td>
      <td>${item.reason}</td>
    </tr>
  `).join("");
}

function renderToday() {
  const sessions = state.plan.filter((item) => item.day === 0);
  const targetSessions = sessions.length ? sessions : state.concepts.slice(0, 2).map((concept, index) => ({
    slot: index + 1,
    concept: concept.label,
    method: chooseMethod(concept, index),
    minutes: 40,
    reason: reasonForConcept(concept)
  }));
  const strongestNeed = targetSessions[0];

  $("#coachCopy").textContent = `${state.profile.type} 기준으로 오늘은 ${strongestNeed.concept}부터 짧게 시작하는 편이 좋습니다. 약점 개념을 먼저 안정화하고, 남은 세션은 문제 풀이보다 오답 원인 설명에 더 많은 시간을 둡니다.`;
  $("#todaySessions").innerHTML = targetSessions.map((session) => `
    <article class="session-item">
      <strong>${session.slot}세션 · ${session.concept}</strong>
      <span class="session-meta">${session.method} · ${session.minutes}분</span>
      <span>${session.reason}</span>
    </article>
  `).join("");
}

function renderKpis() {
  const mastery = average(state.concepts.map((concept) => concept.mastery));
  const risk = average(state.concepts.map((concept) => concept.forgettingRisk));
  const adherence = Math.min(0.92, 0.58 + state.events.filter((event) => event.type === "plan_solver").length * 0.04);
  const kpis = [
    ["평균 mastery", `${Math.round(mastery * 100)}%`, "개념별 지식 상태"],
    ["망각 위험", `${Math.round(risk * 100)}%`, "복습 큐 기준"],
    ["계획 이행률", `${Math.round(adherence * 100)}%`, "샘플 이벤트 추정"],
    ["근거 precision", "91%", "검색 평가 목표 이상"],
    ["schema success", "99%", "Structured Output 기준"],
    ["PII leakage", "0", "응답 안전성 목표"]
  ];
  $("#kpiGrid").innerHTML = kpis.map(([label, value, caption]) => `
    <div class="kpi-tile">
      <span>${label}</span>
      <strong>${value}</strong>
      <span>${caption}</span>
    </div>
  `).join("");
}

function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function renderConceptSelects() {
  const options = state.concepts.map((concept) => `<option value="${concept.id}">${concept.label}</option>`).join("");
  $("#itemConcept").innerHTML = options;
}

function resizeCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(600, Math.floor(rect.width * ratio));
  canvas.height = Math.floor(360 * ratio);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width: rect.width, height: 360 };
}

function graphPositions(width, height) {
  return {
    sequence: { x: width * 0.16, y: height * 0.3 },
    limit: { x: width * 0.36, y: height * 0.28 },
    derivative: { x: width * 0.56, y: height * 0.34 },
    optimization: { x: width * 0.76, y: height * 0.25 },
    conditional: { x: width * 0.34, y: height * 0.7 },
    distribution: { x: width * 0.62, y: height * 0.72 }
  };
}

function drawGraph() {
  const canvas = $("#graphCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const { width, height } = resizeCanvas(canvas);
  const positions = graphPositions(width, height);
  ctx.clearRect(0, 0, width, height);

  ctx.lineWidth = 1.4;
  ctx.font = "12px Segoe UI, sans-serif";
  state.edges.forEach((edge) => {
    const from = positions[edge.from];
    const to = positions[edge.to];
    if (!from || !to) return;
    ctx.strokeStyle = edge.type === "confuses_with" ? "#cf5f4e" : "#9eb0a5";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2;
    ctx.fillStyle = "#66716d";
    ctx.fillText(edge.label, mx + 4, my - 4);
  });

  state.canvasNodes = state.concepts.map((concept) => {
    const pos = positions[concept.id];
    const radius = concept.id === state.selectedNodeId ? 29 : 25;
    const risk = concept.forgettingRisk;
    const fill = risk > 0.68 ? "#f8dfd9" : concept.mastery < 0.46 ? "#fff1d8" : "#d7eee8";
    const stroke = concept.id === state.selectedNodeId ? "#075e59" : risk > 0.68 ? "#cf5f4e" : "#0f766e";

    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = concept.id === state.selectedNodeId ? 3 : 1.8;
    ctx.stroke();

    ctx.fillStyle = "#14201d";
    ctx.font = "700 12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(concept.label, pos.x, pos.y + radius + 17);
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.fillStyle = "#66716d";
    ctx.fillText(`${Math.round(concept.mastery * 100)}%`, pos.x, pos.y + 4);
    ctx.textAlign = "left";
    return { id: concept.id, x: pos.x, y: pos.y, r: radius };
  });
  renderNodeDetail();
}

function renderNodeDetail() {
  const concept = conceptById(state.selectedNodeId) || state.concepts[0];
  const incoming = state.edges.filter((edge) => edge.to === concept.id).map((edge) => conceptById(edge.from)?.label).filter(Boolean);
  const outgoing = state.edges.filter((edge) => edge.from === concept.id).map((edge) => conceptById(edge.to)?.label).filter(Boolean);
  $("#nodeDetail").innerHTML = `
    <strong>${concept.label}</strong>
    <div class="muted-text">${concept.community} · 근거 ${concept.evidenceCount}개 · mastery ${Math.round(concept.mastery * 100)}% · 복습위험 ${Math.round(concept.forgettingRisk * 100)}%</div>
    <div>${concept.summary}</div>
    <div class="muted-text">연결: ${[...incoming, ...outgoing].join(", ") || "없음"}</div>
  `;
}

function handleCanvasClick(event) {
  const canvas = $("#graphCanvas");
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const hit = state.canvasNodes.find((node) => Math.hypot(node.x - x, node.y - y) <= node.r + 8);
  if (hit) {
    state.selectedNodeId = hit.id;
    drawGraph();
    logEvent("graph_select", `${conceptById(hit.id).label} 노드 선택`);
  }
}

function routeQuery(query) {
  const text = query.replace(/\s+/g, " ").trim();
  const includesConcept = state.concepts.some((concept) => text.includes(concept.label));
  if (/전체|요약|범위|우선순위|리포트/.test(text)) return "Global Search";
  if (/왜|원인|공통|반복|자꾸|틀리|혼동|약점/.test(text)) return "DRIFT Search";
  if (/추천|다음|문제|후속/.test(text)) return "Question Generation";
  if (includesConcept) return "Local Search";
  if (text.length < 28 || /정의|공식|뜻|언제/.test(text)) return "Basic Search";
  return "Local Search";
}

function runSearch() {
  const query = $("#queryInput").value.trim();
  const route = routeQuery(query);
  const related = relatedConceptsForQuery(query);
  const routeClass = iconNameForRoute(route);
  const pill = $("#routePill");
  pill.className = `route-pill ${routeClass}`;
  pill.textContent = route;

  const answer = buildAnswer(route, query, related);
  $("#answerBox").innerHTML = answer;
  $("#evidenceList").innerHTML = buildEvidence(route, related);
  logEvent("retrieval", `${route} · 관련 개념 ${related.length}개`);
}

function relatedConceptsForQuery(query) {
  const exact = state.concepts.filter((concept) => query.includes(concept.label));
  if (exact.length) {
    const neighbors = state.edges
      .filter((edge) => exact.some((concept) => concept.id === edge.from || concept.id === edge.to))
      .flatMap((edge) => [edge.from, edge.to]);
    return uniqueById([...exact, ...neighbors.map(conceptById).filter(Boolean)]);
  }
  return [...state.concepts]
    .sort((a, b) => conceptScore(b) - conceptScore(a))
    .slice(0, 3);
}

function uniqueById(items) {
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
}

function buildAnswer(route, query, related) {
  const labels = related.map((concept) => concept.label).join(", ");
  if (route === "Global Search") {
    const communities = [...new Set(related.map((concept) => concept.community))].join(", ");
    return `<h3>전체 범위 진단</h3><p>현재 질문은 단일 문서보다 커뮤니티 리포트가 어울립니다. ${communities} 영역을 묶어 보면 우선순위는 ${labels} 순서입니다. 전체 요약 후에는 가장 낮은 mastery 개념을 계획 엔진으로 넘기는 흐름이 적합합니다.</p>`;
  }
  if (route === "DRIFT Search") {
    const weakest = related.sort((a, b) => a.mastery - b.mastery)[0];
    return `<h3>원인 가설</h3><p>${query}에 대해서는 Local Search와 커뮤니티 정보를 함께 쓰는 DRIFT 경로가 맞습니다. 핵심 가설은 ${weakest.label}의 선수 관계가 불안정해서 ${labels}가 한 묶음의 오답 패턴으로 나타난다는 것입니다. 오늘 계획은 개념 설명보다 오답 풀이를 다시 말로 설명하는 세션을 앞에 두는 편이 좋습니다.</p>`;
  }
  if (route === "Question Generation") {
    return `<h3>후속 질문 후보</h3><p>${labels}를 기준으로 다음 질문을 생성했습니다. 아래 근거 개념 중 하나를 골라 문항 생성 화면으로 넘기면 난이도와 루브릭을 분리해서 만들 수 있습니다.</p>`;
  }
  if (route === "Basic Search") {
    return `<h3>짧은 사실 조회</h3><p>이 질문은 Basic Search로 충분합니다. 인용 가능한 근거 청크를 우선 반환하고, 필요할 때만 Local Search로 확장합니다. 현재 후보 개념은 ${labels}입니다.</p>`;
  }
  return `<h3>개념 중심 답변</h3><p>${labels} 주변의 엔티티와 관계를 Local Search 컨텍스트로 묶었습니다. 답변은 원문 청크, 연결 개념, 최근 오답 상태를 함께 참고해 생성합니다.</p>`;
}

function buildEvidence(route, related) {
  return related.map((concept) => {
    const risk = concept.forgettingRisk > 0.67 ? `<span class="risk-high">복습 우선</span>` : `<span class="risk-ok">안정권</span>`;
    return `
      <article class="evidence-item">
        <strong>${concept.label}</strong>
        <span class="session-meta">${concept.community} · evidence ${concept.evidenceCount} · ${risk}</span>
        <span>${concept.summary}</span>
      </article>
    `;
  }).join("") || `<article class="evidence-item"><strong>${route}</strong><span>검색 근거가 아직 없습니다.</span></article>`;
}

function suggestQuestions() {
  const related = relatedConceptsForQuery($("#queryInput").value);
  const questions = related.slice(0, 3).map((concept) => {
    if (concept.mastery < 0.45) return `${concept.label}에서 반복 오답을 줄이려면 어떤 선수 개념부터 확인해야 해?`;
    if (concept.forgettingRisk > 0.6) return `${concept.label} 복습 주기를 오늘 계획에 어떻게 넣어야 해?`;
    return `${concept.label}를 활용한 표준 난이도 문제를 추천해줘.`;
  });
  $("#answerBox").innerHTML = `<h3>후속 질문</h3><p>${questions.join("</p><p>")}</p>`;
  $("#routePill").className = "route-pill question";
  $("#routePill").textContent = "Question Generation";
  $("#evidenceList").innerHTML = buildEvidence("Question Generation", related);
  logEvent("question_generation", "후속 질문 3개 생성");
}

function indexSourceText() {
  const text = $("#sourceText").value.trim();
  state.sourceText = text;
  if (!text) {
    $("#ingestResult").textContent = "인덱싱할 텍스트를 입력하거나 파일을 선택하세요.";
    return;
  }
  const paragraphs = text.split(/\n\s*\n/).filter((item) => item.trim()).length;
  const matches = state.concepts.filter((concept) => text.includes(concept.label));
  matches.forEach((concept) => {
    concept.evidenceCount += 1;
    concept.forgettingRisk = Math.max(0.25, concept.forgettingRisk - 0.03);
  });
  $("#ingestResult").innerHTML = `
    TextUnit ${paragraphs || 1}개, 엔티티 후보 ${matches.length}개를 추출했습니다.
    ${matches.length ? `업데이트된 개념: ${matches.map((concept) => concept.label).join(", ")}` : "기존 그래프와 일치하는 개념이 적어 human review 큐로 보냅니다."}
  `;
  drawGraph();
  renderKpis();
  logEvent("indexing", `TextUnit ${paragraphs || 1}개 처리`);
}

function generateItem() {
  const concept = conceptById($("#itemConcept").value);
  const difficulty = $("#itemDifficulty").value;
  const type = $("#itemType").value;
  const item = createItem(concept, difficulty, type);
  state.currentItem = item;
  $("#questionBox").innerHTML = renderItem(item);
  $("#answerInput").value = "";
  $("#gradingResult").innerHTML = "";
  logEvent("item_generation", `${concept.label} · ${type} 문항 생성`);
}

function createItem(concept, difficulty, type) {
  const difficultyText = { easy: "기초", normal: "표준", hard: "도전" }[difficulty];
  const keyword = concept.keywords[0];
  if (type === "choice") {
    return {
      type,
      concept,
      difficultyText,
      prompt: `${concept.label}를 설명하는 보기로 가장 적절한 것은?`,
      choices: [
        `A. ${keyword}를 중심으로 개념의 조건을 확인한다.`,
        "B. 계산량을 줄이기 위해 조건을 생략한다.",
        "C. 모든 문제를 암산으로만 처리한다.",
        "D. 그래프와 식의 연결을 보지 않는다."
      ],
      answer: "A",
      rubric: `${concept.label}의 핵심 키워드인 ${keyword}와 조건 확인을 연결하면 정답입니다.`
    };
  }
  if (type === "explain") {
    return {
      type,
      concept,
      difficultyText,
      prompt: `${concept.label}에서 ${concept.keywords.slice(0, 2).join("와 ")}가 왜 함께 등장하는지 3문장 이내로 설명하세요.`,
      answer: concept.keywords.slice(0, 2).join(", "),
      rubric: "핵심 용어 2개, 관계 설명 1개, 문제 해결에 쓰이는 이유 1개를 확인합니다."
    };
  }
  if (type === "correction") {
    return {
      type,
      concept,
      difficultyText,
      prompt: `학생 풀이: '${concept.label} 문제는 ${keyword}만 외우면 항상 풀린다.' 이 풀이의 오류를 찾고 고치세요.`,
      answer: keyword,
      rubric: "공식 암기만으로 충분하지 않다는 점과 조건 확인 또는 관계 해석을 언급해야 합니다."
    };
  }
  return {
    type,
    concept,
    difficultyText,
    prompt: `${concept.label}의 핵심 판단 기준을 한 문장으로 쓰세요. 반드시 '${keyword}' 또는 관련 용어를 포함하세요.`,
    answer: keyword,
    rubric: `답안에 ${keyword} 또는 동의어가 들어가고, 조건 판단이 함께 있으면 높은 점수입니다.`
  };
}

function renderItem(item) {
  const choices = item.choices ? `<div class="choice-list">${item.choices.map((choice) => `<div>${choice}</div>`).join("")}</div>` : "";
  return `
    <h3>${item.concept.label} · ${item.difficultyText} · ${labelForItemType(item.type)}</h3>
    <p>${item.prompt}</p>
    ${choices}
    <p class="muted-text">루브릭: ${item.rubric}</p>
  `;
}

function labelForItemType(type) {
  return { short: "단답형", choice: "객관식", explain: "서술형", correction: "오답교정형" }[type];
}

function gradeAnswer() {
  if (!state.currentItem) generateItem();
  const item = state.currentItem;
  const answer = $("#answerInput").value.trim();
  if (!answer) {
    $("#gradingResult").textContent = "답안을 입력하면 채점 결과를 생성합니다.";
    return;
  }
  const lower = answer.toLowerCase();
  let score = 45;
  const keywordHits = item.concept.keywords.filter((keyword) => answer.includes(keyword)).length;
  score += keywordHits * 18;
  if (item.type === "choice" && /a|ㄱ|1|A/.test(answer)) score = 95;
  if (/조건|관계|이유|그래프|식/.test(answer)) score += 12;
  if (/모르|생략|외우/.test(answer) && item.type !== "correction") score -= 12;
  score = Math.max(0, Math.min(100, score));
  const nextAction = score >= 80 ? "같은 개념의 표준 문제를 1개 더 풀고, 복습 큐를 3일 뒤로 미룹니다." : "선수 개념을 10분 복습한 뒤 오답교정형 문항을 다시 생성합니다.";
  $("#gradingResult").innerHTML = `
    <h3>점수 ${score}점</h3>
    <p>${score >= 80 ? "핵심 관계를 잘 잡았습니다." : "핵심 용어는 일부 보이지만 관계 설명이 부족합니다."}</p>
    <p><strong>다음 행동:</strong> ${nextAction}</p>
  `;
  adjustMastery(item.concept.id, score);
  logEvent("grading", `${item.concept.label} 채점 ${score}점`);
}

function adjustMastery(conceptId, score) {
  const concept = conceptById(conceptId);
  if (!concept) return;
  const delta = score >= 80 ? 0.04 : -0.02;
  concept.mastery = Math.max(0.15, Math.min(0.95, concept.mastery + delta));
  concept.forgettingRisk = Math.max(0.18, Math.min(0.9, concept.forgettingRisk - delta));
  renderKpis();
  drawGraph();
}

function renderOps() {
  const trace = $("#traceList");
  const audit = $("#auditList");
  if (!trace || !audit) return;
  const events = state.events.length ? state.events : [{ type: "system", detail: "아직 실행 trace가 없습니다.", time: "-" }];
  trace.innerHTML = events.slice(0, 8).map((event) => `
    <article class="trace-item">
      <strong>${event.type}</strong>
      <span>${event.detail}</span>
      <span class="session-meta">${event.time}</span>
    </article>
  `).join("");

  audit.innerHTML = [
    ["consent", state.profile.consent ? "개인화 처리 동의 활성" : "개인화 처리 동의 비활성"],
    ["retention", "학습 이벤트는 MVP 기준 90일 보관"],
    ["redaction", "OCR 입력은 PII 마스킹 큐를 통과한 뒤 검색 인덱스로 이동"],
    ["review", "서술형 고위험 채점은 human review 플래그 부여"]
  ].map(([title, detail]) => `
    <article class="audit-item">
      <strong>${title}</strong>
      <span>${detail}</span>
    </article>
  `).join("");
}

function renderEvalTable() {
  const rows = [
    ["route accuracy", "86%", "85%", "통과"],
    ["evidence precision", "91%", "90%", "통과"],
    ["schema success", "99%", "99%", "통과"],
    ["P95 latency", "4.8초", "6초 이하", "통과"],
    ["escalation precision", "62%", "70%", "개선 필요"],
    ["PII leakage", "0", "0", "통과"]
  ];
  $("#evalTable").innerHTML = rows.map(([name, current, target, status]) => `
    <tr>
      <td>${name}</td>
      <td>${current}</td>
      <td>${target}</td>
      <td class="${status === "통과" ? "risk-ok" : "risk-high"}">${status}</td>
    </tr>
  `).join("");
}

function updateSliderLabels() {
  $("#dailyMinutesValue").textContent = `${$("#dailyMinutesInput").value}분`;
  $("#sessionLengthValue").textContent = `${$("#sessionLengthInput").value}분`;
}

function switchView(viewName) {
  $$(".nav-button").forEach((button) => button.classList.toggle("active", button.dataset.view === viewName));
  $$(".view").forEach((view) => view.classList.toggle("active", view.id === `view-${viewName}`));
  if (viewName === "dashboard") drawGraph();
  if (viewName === "planner") renderPlan();
  if (viewName === "ops") renderOps();
}

function setupEvents() {
  $$(".nav-button").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });

  $("#profileForm").addEventListener("submit", (event) => {
    event.preventDefault();
    state.profile = profileFromForm();
    hydrateProfileForm();
    buildPlan();
    renderKpis();
    logEvent("profile_update", `${state.profile.type} 프로필 저장`);
  });

  $("#resetSample").addEventListener("click", () => {
    cloneInitialState();
    hydrateProfileForm();
    initialRender();
    logEvent("sample_reset", "샘플 데이터 재생성");
  });

  $("#generateToday").addEventListener("click", buildPlan);
  $("#optimizePlan").addEventListener("click", buildPlan);
  $("#runSearch").addEventListener("click", runSearch);
  $("#suggestQuestion").addEventListener("click", suggestQuestions);
  $("#indexSource").addEventListener("click", indexSourceText);
  $("#generateItem").addEventListener("click", generateItem);
  $("#gradeAnswer").addEventListener("click", gradeAnswer);
  $("#graphCanvas").addEventListener("click", handleCanvasClick);

  $("#sourceFile").addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      $("#sourceText").value = String(reader.result || "");
      indexSourceText();
    };
    reader.readAsText(file, "utf-8");
  });

  ["dailyMinutesInput", "sessionLengthInput"].forEach((id) => {
    $(`#${id}`).addEventListener("input", updateSliderLabels);
  });
  window.addEventListener("resize", drawGraph);
}

function initialRender() {
  $("#dailyMinutesInput").value = Math.round((state.profile.weeklyHours * 60) / 6);
  $("#sessionLengthInput").value = 40;
  updateSliderLabels();
  hydrateProfileForm();
  renderConceptSelects();
  buildPlan();
  renderKpis();
  drawGraph();
  renderEvalTable();
  renderOps();
  generateItem();
  runSearch();
}

document.addEventListener("DOMContentLoaded", () => {
  setupEvents();
  initialRender();
});
