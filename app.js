(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const cards = window.PROJECT_CARDS;
  const dialog = $('#detail');
  const grid = $('#card-grid');
  const savedKey = 'negotiation-study.saved.v1';
  let saved = new Set();
  try {
    const entries = JSON.parse(localStorage.getItem(savedKey) || '[]');
    if (Array.isArray(entries)) saved = new Set(entries.filter(id => cards.some(card => card.id === id)));
  } catch { /* Reading works when local storage is unavailable. */ }
  const rate = row => (row.yes / row.total * 100).toFixed(1) + '%';
  const interval = row => row.offer + '~' + (row.offer + 10) + '%';
  const count = value => value.toLocaleString('ko-KR');
  const legacy = { band:'all', budget:'70' };
  const bands = {all:'50달러 이상~200달러 미만',lower:'50달러 이상~100달러 미만',higher:'100달러 이상~200달러 미만'};
  let graphMode = false;
  const exhibits = [
    ['budget','fashion-price-distribution.svg','추가 협상 후 할인 구매가의 분포','패션 협상 10,473건의 실측 히스토그램과 학습 자료로 정한 정규곡선'],
    ['wait','wait-by-hour.svg','1시간에서 24시간까지의 무응답','네 시점에서 실제 구매율과 베이즈 모형의 예측 비교'],
    ['counter',null,'역제안에 따른 직접 수락률','전자제품의 세 역제안 구간에서 관측한 재제안 수락률'],
    ['cost','action-costs.svg','수락·재제안·이동의 기대비용','대체 매물 조건 두 가지에서 비교한 세 행동의 비용']
  ];
  const best = rows => rows.reduce((a,b) => a.yes/a.total >= b.yes/b.total ? a : b);
  let returnFocus = null;

  function renderGallery() {
    const topic = $('#topic').value;
    const savedOnly = $('#saved-filter').getAttribute('aria-pressed') === 'true';
    const selected = cards.filter(card => {
      const project = card.rq === '자료' || card.rq === '과정';
      const matches = topic === 'all' || topic === card.rq || (topic === 'project' && project);
      return matches && (!savedOnly || saved.has(card.id));
    });
    $('#saved-count').textContent = saved.size;
    const plots = exhibits.filter(([id]) => selected.some(card => card.id === id));
    $('#card-count').textContent = graphMode ? plots.length : selected.length;
    grid.hidden = graphMode;
    $('#graph-gallery').hidden = !graphMode;
    const empty = graphMode ? !plots.length : !selected.length;
    $('#empty').hidden = !empty;
    if (empty) $('#empty').textContent = savedOnly ? '이 조건에 저장한 결과가 없어요. 분석 카드 위의 책갈피를 눌러 보세요.' : '이 주제는 분석 카드에서 설명과 과정으로 볼 수 있어요.';
    $('#view-graphs').setAttribute('aria-pressed', String(graphMode));
    $('#view-cards').setAttribute('aria-pressed', String(!graphMode));
    if (graphMode) $('#graph-gallery').innerHTML = plots.map(([id,asset,title,sub]) =>
      `<a class="plot-card" href="#card/${id}"><figure><figcaption><strong>${title}</strong><span>${sub}</span></figcaption>${asset ? `<img loading="lazy" src="./assets/study/${asset}" alt="${title}">` : window.cardFigure(id)}</figure></a>`
    ).join('');
    grid.innerHTML = selected.map(card => `<article class="card">
      <a class="card-link" href="#card/${card.id}" data-card="${card.id}">
        <span class="thumb"><span aria-hidden="true">${window.cardFigure(card.id)}</span><span class="card-type">${card.rq}</span></span>
        <span class="card-copy"><strong>${card.title}</strong><small>${card.category}</small></span>
      </a>
      <button class="save" data-save="${card.id}" aria-label="${card.title} 저장" aria-pressed="${saved.has(card.id)}"><span class="bookmark" aria-hidden="true"></span></button>
    </article>`).join('');
  }

  grid.addEventListener('click', event => {
    const button = event.target.closest('[data-save]');
    if (!button) return;
    const id = button.dataset.save;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    try { localStorage.setItem(savedKey, JSON.stringify([...saved])); } catch { /* In-memory bookmarks still work. */ }
    renderGallery();
    const restoredButton = grid.querySelector('[data-save="' + id + '"]') || $('#saved-filter');
    restoredButton.focus({preventScroll:true});
  });
  $('#saved-filter').addEventListener('click', event => {
    const button = event.currentTarget;
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
    renderGallery();
  });
  $('#topic').addEventListener('change', renderGallery);
  $('#view-cards').addEventListener('click', () => { graphMode = false; renderGallery(); });
  $('#view-graphs').addEventListener('click', () => { graphMode = true; renderGallery(); });

  function compareBody() {
    const rows = window.BUDGET_DATA[legacy.band][legacy.budget];
    const winner = best(rows);
    return `<label for="legacy-band">패션 매물의 게시가</label><select id="legacy-band">${Object.entries(bands).map(([id,name])=>`<option value="${id}" ${id===legacy.band?'selected':''}>${name}</option>`).join('')}</select>
      <label for="legacy-budget">예산 상한</label><select id="legacy-budget">${['50','70'].map(b=>`<option ${legacy.budget===b?'selected':''} value="${b}">게시가의 ${b}%</option>`).join('')}</select>
      <h3>첫 제안 구간별 예산 내 구매율</h3>
      ${rows.map(row => `<div class="compare-row"><span>${interval(row)}</span><span class="track" aria-hidden="true"><span class="bar ${row === winner ? 'winner' : ''}" style="width:${row.yes/row.total/0.35*100}%"></span></span><strong>${rate(row)}</strong></div>`).join('')}
      <figure class="detail-figure"><figcaption>예산 안에 산 협상 수</figcaption><div class="table-scroll"><table><thead><tr><th scope="col">첫 제안 / 게시가</th><th scope="col">구매</th><th scope="col">전체 협상</th></tr></thead><tbody>
      ${rows.map(row => `<tr><th scope="row">${interval(row)}</th><td>${count(row.yes)}건</td><td>${count(row.total)}건</td></tr>`).join('')}</tbody></table></div></figure>
      <p class="detail-callout">세 구간 중 관측 구매율이 가장 높은 구간은 <strong>${interval(winner)}</strong>였습니다. 구간에는 하한을 포함하고 상한을 제외합니다.</p>
      <p><a data-card="budget" href="#card/budget">RQ1의 분석 과정과 가격대별 결과 보기</a></p>`;
  }

  const aboutBody = `<p>“첫 제안을 낮게 하면 정말 싸게 살 수 있을까?” 평균 구매가만 보면 거래에 실패한 사람은 빠집니다. 그래서 한 구매자가 협상을 시작한 순간부터 가격, 응답, 최종 구매를 함께 살펴봤습니다.</p>
    <h3>분석의 세 장면</h3><ol><li><a href="#card/budget">첫 제안과 예산 내 구매율</a></li><li><a href="#card/wait">24시간 무응답과 베이즈 갱신</a></li><li><a href="#card/counter">역제안과 재제안의 수락률</a></li></ol>
    <p><a href="#card/data">어떤 자료를 사용했는지</a>와 <a href="#card/method">같은 범주의 매물 편차를 어떻게 비교했는지</a>도 확인할 수 있습니다.</p>
    <p class="detail-callout">확률과 랜덤변수 5조 · 김한성, 임성민, 정승훈</p>`;

  function route() {
    const hash = location.hash.slice(1);
    const card = cards.find(item => 'card/'+item.id === hash);
    let info = null;
    if (card) info = [card.rq+' · '+card.category, card.title, card.body + (card.id === 'budget' ? '<p><a href="#compare">패션 가격대와 예산을 바꿔 직접 비교하기</a></p>' : '')];
    if (hash === 'about') info = ['프로젝트 소개','중고거래 가격 협상 전략',aboutBody];
    if (hash === 'compare') info = ['RQ1 · 패션 매물','세 제안 구간 비교',compareBody()];
    if (!info) {
      if (dialog.open) {
        dialog.close();
        if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
        returnFocus = null;
      }
      return;
    }
    if (!dialog.open) returnFocus = document.activeElement;
    $('#detail-category').textContent = info[0];
    $('#detail-title').textContent = info[1];
    $('#detail-body').innerHTML = info[2];
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $('#close').focus({preventScroll:true});
  }

  function openPanel(hash) {
    const state = {studyPanel:true};
    if (dialog.open) history.replaceState(state,'','#'+hash);
    else history.pushState(state,'','#'+hash);
    route();
  }
  function dismiss() {
    if (history.state?.studyPanel) history.back();
    else {
      history.replaceState(null,'',location.pathname+location.search);
      route();
    }
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#card/"],a[href="#compare"]');
    if (link) {
      event.preventDefault();
      openPanel(link.getAttribute('href').slice(1));
    }
  });
  $('[data-open="about"]').addEventListener('click', () => openPanel('about'));
  $('#detail-body').addEventListener('change', event => {
    if (event.target.id !== 'legacy-budget' && event.target.id !== 'legacy-band') return;
    const id=event.target.id;
    legacy[id==='legacy-budget'?'budget':'band']=event.target.value;
    $('#detail-body').innerHTML=compareBody();
    document.getElementById(id).focus({preventScroll:true});
  });
  $('#close').addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dismiss();
  });
  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', route);
  renderGallery();
  route();
})();
