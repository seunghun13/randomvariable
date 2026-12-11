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
  const budget = () => $('input[name="budget"]:checked').value;
  const selectedRows = () => window.BUDGET_DATA[$('#price-band').value][budget()];
  const best = rows => rows.reduce((a,b) => a.yes/a.total >= b.yes/b.total ? a : b);
  let returnFocus = null;

  function renderDemo() {
    const winner = best(selectedRows());
    $('#demo-rate').textContent = rate(winner);
    $('#demo-interval').textContent = '첫 제안이 게시가의 ' + interval(winner) + '일 때';
  }
  $('#price-band').addEventListener('change', renderDemo);
  $('.budget-field').addEventListener('change', renderDemo);

  function renderGallery() {
    const topic = $('#topic').value;
    const savedOnly = $('#saved-filter').getAttribute('aria-pressed') === 'true';
    const selected = cards.filter(card => {
      const project = card.rq === '자료' || card.rq === '과정';
      const matches = topic === 'all' || topic === card.rq || (topic === 'project' && project);
      return matches && (!savedOnly || saved.has(card.id));
    });
    $('#saved-count').textContent = saved.size;
    $('#card-count').textContent = selected.length;
    $('#empty').hidden = selected.length > 0;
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

  function compareBody() {
    const rows = selectedRows();
    const winner = best(rows);
    const band = $('#price-band').selectedOptions[0].textContent;
    return `<p>게시가 ${band}인 패션 매물에서 예산을 게시가의 <strong>${budget()}%</strong>로 두었습니다.</p>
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
    if (card) info = [card.rq+' · '+card.category, card.title, card.body];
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
    const link = event.target.closest('a[href^="#card/"]');
    if (link) {
      event.preventDefault();
      openPanel(link.getAttribute('href').slice(1));
    }
  });
  $('[data-open="about"]').addEventListener('click', () => openPanel('about'));
  $('#compare').addEventListener('click', () => openPanel('compare'));
  $('#close').addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dismiss();
  });
  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', route);
  renderDemo();
  renderGallery();
  route();
})();
