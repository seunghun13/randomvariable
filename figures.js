/* Compact vector exhibits for the six project cards. */
(() => {
  "use strict";

  const typeface = "Pretendard, Noto Sans KR, Malgun Gothic, sans-serif";

  function frame(label, background, drawing) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 246"
      width="100%" height="100%" preserveAspectRatio="xMidYMid meet"
      role="img" aria-label="${label}" focusable="false"
      style="display:block;background:${background}" font-family="${typeface}">
      ${drawing}
    </svg>`;
  }

  function tag(x, y, rotation, color, ink, value, stitch) {
    return `<g transform="translate(${x} ${y}) rotate(${rotation})">
      <path d="M-63-38H36L62-12V32a6 6 0 0 1-6 6H-63a6 6 0 0 1-6-6v-64a6 6 0 0 1 6-6Z"
        transform="translate(2 5)" fill="#374c3a" opacity=".09"/>
      <path d="M-63-38H36L62-12V32a6 6 0 0 1-6 6H-63a6 6 0 0 1-6-6v-64a6 6 0 0 1 6-6Z"
        fill="${color}" stroke="${stitch}" stroke-width="1.5"/>
      <circle cx="41" cy="-10" r="4.5" fill="#f0f2e6" stroke="${stitch}"/>
      <text x="-55" y="-12" fill="${ink}" font-size="12" font-weight="600">예산 상한</text>
      <text x="-56" y="25" fill="${ink}" font-size="35" font-weight="750" letter-spacing="-1.7">${value}%</text>
    </g>`;
  }

  const budget = frame("같은 패션 협상에 게시가의 50%와 70%를 각각 예산으로 적용", "#edf1e7", `
    <ellipse cx="157" cy="201" rx="100" ry="7" fill="#cad4bc" opacity=".45"/>
    <path d="M91 38c47 5 103-27 114 17 3 14-5 31-18 36" fill="none" stroke="#96a580" stroke-width="2.2" stroke-linecap="round"/>
    ${tag(116, 108, -13, "#fbf8ec", "#5b644b", 50, "#c0c7ad")}
    ${tag(207, 147, 8, "#4f6c54", "#fff9e8", 70, "#4b654e")}
    <path d="M250 142c14-9 22-25 14-35-7-9-17-8-21-1" fill="none" stroke="#879b77" stroke-width="2.1" stroke-linecap="round"/>
  `);

  const minuteMarks = Array.from({length: 12}, (_, index) =>
    `<path d="M0-45v${index % 3 === 0 ? 6 : 3}" transform="rotate(${index*30})" stroke="${index % 3 === 0 ? "#546457" : "#a2aa97"}" stroke-width="2" stroke-linecap="round"/>`
  ).join("");
  const wait = frame("24시간 동안 다음 활동이 없었던 협상에서 구매확률을 다시 계산", "#f4ede5", `
    <ellipse cx="151" cy="202" rx="87" ry="7" fill="#d8c7b5" opacity=".4"/>
    <path d="M109 67a64 64 0 1 1-10 108" fill="none" stroke="#c8a889" stroke-width="1.7" stroke-dasharray="3 5" stroke-linecap="round"/>
    <g transform="translate(141 128)">
      <circle r="60" fill="#e6d8c7" stroke="#a68c72" stroke-width="1.5"/>
      <circle r="53" fill="#fffbef" stroke="#c4b8a0" stroke-width="1.2"/>
      ${minuteMarks}
      <path d="M0 0v-30m0 30 23 15" fill="none" stroke="#4d6654" stroke-width="5" stroke-linecap="round"/>
      <circle r="4.5" fill="#4d6654"/>
    </g>
    <path d="M198 57h46a12 12 0 0 1 12 12v21a12 12 0 0 1-12 12h-29l-13 10v-10h-4a12 12 0 0 1-12-12V69a12 12 0 0 1 12-12Z"
      fill="#a76749"/>
    <text x="220" y="88" fill="#fff8eb" font-size="22" font-weight="700" text-anchor="middle">24h</text>
  `);

  const counterValues = [
    {x:74, value:44.9, label:"75–80", fill:"#4e705d"},
    {x:140, value:20.9, label:"80–90", fill:"#819c88"},
    {x:206, value:3.7, label:"90–95", fill:"#b88466"}
  ];
  const bars = counterValues.map(({x, value, label, fill}) => {
    const y = 167 - value*1.77;
    return `<rect x="${x}" y="${y}" width="38" height="${167-y}" rx="2" fill="${fill}"/>
      <text x="${x+19}" y="${y-8}" text-anchor="middle" fill="#374e41" font-size="16" font-weight="700">${value}%</text>
      <text x="${x+19}" y="188" text-anchor="middle" fill="#657466" font-size="12">${label}%</text>`;
  }).join("");
  const counter = frame("역제안 구간 75~80%, 80~90%, 90~95% 순으로 구매자 재제안의 직접 수락률은 44.9%, 20.9%, 3.7%", "#eaf0e9", `
    <rect x="48" y="51" width="224" height="152" rx="11" fill="#f9fbf4" stroke="#c6d1c1" stroke-width="1.2"/>
    <path d="M63 110h195 M63 138h195" stroke="#dce4d6" fill="none" stroke-dasharray="2 4"/>
    ${bars}
    <path d="M62 167.7h195" stroke="#9aab98" stroke-width="1.2"/>
  `);

  const data = frame("구매자와 매물별로 재구성한 실제 협상 3,187,424건", "#e9eff0", `
    <ellipse cx="164" cy="201" rx="98" ry="8" fill="#b5c5c6" opacity=".34"/>
    <path d="M62 86a7 7 0 0 1 7-7h54l11 10h112a8 8 0 0 1 8 8v84a8 8 0 0 1-8 8H70a8 8 0 0 1-8-8Z" fill="#748f91" stroke="#648184" stroke-width="1.2"/>
    <g transform="rotate(-5 157 101)">
      <rect x="81" y="56" width="141" height="99" rx="3" fill="#d2dfdf" stroke="#a5b7b6"/>
      <rect x="88" y="64" width="145" height="95" rx="3" fill="#fbfaf3" stroke="#bdc9c2"/>
      <path d="M98 78h68m-68 8h94m-94 8h68" stroke="#c0ceca" stroke-width="2"/>
    </g>
    <path d="M59 108a6 6 0 0 1 6-6h184a6 6 0 0 1 6 6l-8 78a7 7 0 0 1-7 6H74a7 7 0 0 1-7-6Z" fill="#9db5b5" stroke="#7b9696" stroke-width="1.4"/>
    <rect x="83" y="119" width="145" height="54" rx="4" fill="#f5f5eb"/>
    <text x="94" y="136" fill="#576c66" font-size="11" font-weight="600">기록된 협상</text>
    <text x="93" y="160" fill="#344e49" font-size="24" font-weight="750" letter-spacing="-.9">3,187,424건</text>
  `);

  function seller(x, y, fill) {
    return `<g fill="${fill}"><circle cx="${x}" cy="${y}" r="6"/>
      <path d="M${x-10} ${y+17}a10 10 0 0 1 20 0Z"/></g>`;
  }
  const method = frame("서로 다른 판매자 집단으로 학습과 평가를 분리", "#eeeef2", `
    <rect x="112" y="52" width="96" height="33" rx="16.5" fill="#faf9f6" stroke="#bcbdc8" stroke-width="1.2"/>
    <text x="160" y="74" text-anchor="middle" fill="#585a69" font-size="15" font-weight="700">판매자</text>
    <path d="M160 85v13m0 0H95a4 4 0 0 0-4 4v13m69-17h65a4 4 0 0 1 4 4v13"
      stroke="#a1a4af" fill="none" stroke-width="2" stroke-linecap="round"/>
    <rect x="48" y="116" width="87" height="75" rx="10" fill="#dee7df" stroke="#b7c7ba"/>
    <rect x="185" y="116" width="87" height="75" rx="10" fill="#e6e1ed" stroke="#c4bed0"/>
    ${seller(79,137,"#739281")}${seller(103,137,"#739281")}
    ${seller(217,137,"#90869b")}${seller(241,137,"#90869b")}
    <text x="91.5" y="177" text-anchor="middle" fill="#435e50" font-size="16" font-weight="700">학습</text>
    <text x="228.5" y="177" text-anchor="middle" fill="#645b74" font-size="16" font-weight="700">평가</text>
  `);

  const cost = frame("다른 매물에서 구매하는 기대비용을 게시가의 86.7% 또는 78.3%로 가정한 두 시나리오", "#f3eee6", `
    <ellipse cx="158" cy="200" rx="80" ry="6" fill="#d7cbb8" opacity=".4"/>
    <path d="M160 91v96m-19 5h38" stroke="#756f5d" stroke-width="5" stroke-linecap="round"/>
    <path d="m72 108 176-28" stroke="#847b65" stroke-width="4" stroke-linecap="round"/>
    <circle cx="160" cy="94" r="7" fill="#8b785e" stroke="#f3eee6" stroke-width="2"/>
    <path d="m82 107-24 38h48Z" fill="none" stroke="#9a8b72" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="m234 83-24 38h48Z" fill="none" stroke="#9a8b72" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M55 145h54c-2 12-13 18-27 18s-25-6-27-18Z" fill="#8a9a79"/>
    <path d="M207 121h54c-2 12-13 18-27 18s-25-6-27-18Z" fill="#b98565"/>
    <text x="82" y="184" text-anchor="middle" fill="#4e644e" font-size="19" font-weight="700">86.7%</text>
    <text x="234" y="160" text-anchor="middle" fill="#875e45" font-size="19" font-weight="700">78.3%</text>
  `);

  const figures = Object.freeze({budget, wait, counter, data, method, cost});
  window.cardFigure = id => Object.prototype.hasOwnProperty.call(figures, id) ? figures[id] : "";
})();
