(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const form = $('#strategy-form');
  const result = $('#strategy-output');
  const data = window.STRATEGY_DATA;
  const reactions = window.REACTION_DATA;
  const moneyFormatter = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'});
  const money = cents => moneyFormatter.format(cents / 100).replace(/\.00$/, '');
  const centsOf = n => Math.round(n * 100);
  const pct = fraction => (fraction * 100).toFixed(1) + '%';
  const nfmt = n => n.toLocaleString('ko-KR');
  const lower = (list,p) => Math.ceil(list * p / 100);
  const upper = (list,p) => lower(list,p) - 1;
  const binned = (cents,list,width) => Math.floor(cents * 100 / (list * width)) * width;
  const settings = {response:'wait', hours:24, threshold:20};
  let run;

  function readForm() {
    return {
      category:$('#category').value,
      listing:centsOf($('#listing').valueAsNumber),
      cap:centsOf($('#budget-input').valueAsNumber)
    };
  }

  function selectionChanged() {
    const s = readForm();
    const input = $('#budget-input');
    input.setCustomValidity(input.value !== '' && !Number.isSafeInteger(s.cap) ? '센트 단위로 계산할 수 있는 금액을 입력해 주세요.' : '');
    const valid = input.validity.valid && $('#listing').validity.valid;
    $('#budget-ratio').textContent = valid
      ? '게시가의 '+(s.cap/s.listing).toLocaleString('ko-KR',{style:'percent', maximumFractionDigits:3})+'예요.'
      : '이 물건에 쓸 수 있는 최대 금액을 입력하세요.';
    const changed = run && (s.category !== run.category || s.listing !== run.listing || s.cap !== run.cap);
    $('#strategy-note').textContent = changed && !result.hidden ? '변경한 조건으로 보려면 버튼을 눌러 주세요.' : '';
  }
  form.addEventListener('input', selectionChanged);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const selection = readForm();
    const band = data.priceBands.find(b => selection.listing >= b.lo*100 && (selection.listing < b.hi*100 || b.includeHi && selection.listing === b.hi*100));
    const rows = window.RQ1Budget.rows(selection.category,band.lo,selection.cap,selection.listing);
    const candidates = rows.filter(row => lower(selection.listing,row.offer) <= selection.cap && row.affordableTrain > 0);
    const winner = candidates.reduce((best,row) => !best || row.predictedRate > best.predictedRate ? row : best, null);
    run = {...selection,band,rows,winner};
    settings.response = 'wait';
    settings.hours = 24;
    settings.threshold = 20;
    settings.counter = Math.round(run.listing * .82);
    $('#strategy-note').textContent = '';
    $('#strategy-context').textContent = data.categories[run.category]+' · 게시가 '+money(run.listing)+' · 예산 '+money(run.cap);
    $('.next-step').hidden = !winner;
    if (winner) {
      const rawQuote = Math.round(selection.listing * winner.affordableMedian);
      run.quote = Math.max(lower(selection.listing,winner.offer),Math.min(selection.cap,upper(selection.listing,winner.offer+10),rawQuote));
      renderOffer();
      renderResponseControls();
    } else {
      const minOffer = lower(selection.listing,30);
      $('#recommendation').innerHTML = selection.cap < minOffer
        ? note('이 예산은 분석한 첫 제안 범위보다 낮아요.',`이 매물에서 분석한 가장 낮은 첫 제안은 ${money(minOffer)}(게시가의 30%)예요. 입력한 예산 ${money(selection.cap)}에 맞는 첫 제안 구간이 없어요.`)
        : note('이 예산에 맞는 첫 제안 기록이 부족해요.', '선택한 상품군과 가격대에서 참고할 만한 금액을 찾을 수 없어요.');
    }
    result.hidden = false;
    result.focus({preventScroll:true});
    result.scrollIntoView({block:'start', behavior:'instant'});
  });
  $('#collapse-sim').addEventListener('click', () => {
    result.hidden = true;
    $('#category').focus();
    selectionChanged();
  });

  function renderOffer() {
    const {winner, rows, quote, listing, cap, band} = run;
    const posterGroup = run.category === 'fashion' && (band.lo === 50 || band.lo === 100);
    const posterLink = posterGroup
      ? '<p class="sim-text">포스터는 두 가격대($50 이상 $200 미만)를 합쳤어요. <a class="study-link" href="#compare">포스터의 예산별 구매율 비교</a></p>'
      : '';
    const top = Math.max(.1,Math.ceil(Math.max(...rows.map(r=>Math.max(r.predictedRate,r.yes/r.total)))*10)/10);
    const comparison = rows.map(row => {
      const badge = row === winner ? '추천 구간' : (lower(listing,row.offer) > cap ? '예산 초과' : (upper(listing,row.offer+10) > cap ? '일부만 예산 내' : ''));
      return `<div class="offer-row"><div class="offer-row-title"><strong>${row.offer}~${row.offer+10}%</strong>${badge ? `<span>${badge}</span>` : ''}</div>
        <div class="paired-bars"><div class="bar-track"><i style="width:${row.predictedRate/top*100}%"></i></div><b>${pct(row.predictedRate)}</b>
        <div class="bar-track empirical"><i style="width:${row.yes/row.total/top*100}%"></i></div><b>${pct(row.yes/row.total)}</b></div></div>`;
    }).join('');
    $('#recommendation').innerHTML = `<div class="quote-block">
        <div><p class="section-label">추천 첫 제안</p><strong class="quote-price">${money(quote)}</strong></div>
        <div class="quote-range"><b>게시가의 ${winner.offer}% 이상 ${winner.offer+10}% 미만</b><span>예산 내 제안 범위 ${money(lower(listing,winner.offer))}~${money(Math.min(cap,upper(listing,winner.offer+10)))}</span></div></div>
      <p class="sim-text">예산 안에서 제안할 수 있는 구간 중 예상 구매율이 가장 높은 구간을 골랐어요. 추천 금액은 그 구간에서 예산을 넘지 않은 첫 제안 비율의 중앙값을 게시가에 적용해 계산했어요.</p>
      ${cap >= listing ? `<p class="evidence-note">게시가 ${money(listing)}도 예산 안이에요. 아래는 가격을 더 낮추기 위해 협상하는 경우예요.</p>` : ''}
      ${winner.limited ? '<p class="evidence-note">이 도서 가격대는 기존 분석의 학습 표본 기준을 충족하지 못했어요. 아래 수치를 탐색 결과로 보세요.</p>' : ''}
      <details class="offer-evidence" open><summary>첫 제안 구간별 예산 내 구매율</summary>
        <div class="chart-key"><span><i></i>모형 예측</span><span><i></i>다른 판매자 실측</span></div>${comparison}
        <p class="field-hint">게시가 $${band.lo} 이상 $${band.hi} ${band.includeHi?'이하':'미만'} · 추천 구간 전체 ${nfmt(winner.total)}건 중 ${nfmt(winner.yes)}건이 입력한 예산 비율 안에서 구매했어요. 각 막대의 분모는 해당 구간의 전체 협상이에요.</p>
        ${posterLink}</details>
      <div class="sent-offer"><label for="sent-price">실제로 보낸 첫 제안 · 달러</label><input id="sent-price" type="number" inputmode="decimal" step=".01" min="${lower(listing,30)/100}" max="${Math.min(upper(listing,60),run.cap)/100}" value="${(quote/100).toFixed(2)}" required><span class="field-hint">보낸 금액이 다르면 바꿔서 다음 행동을 확인하세요.</span></div>`;
    $('#sent-price').addEventListener('input', renderAdvice);
  }

  const options = (items,selected,unit) => items.map(item=>`<option value="${item}" ${item===selected?'selected':''}>${item}${unit}</option>`).join('');
  function renderResponseControls() {
    document.querySelectorAll('[data-response]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.response===settings.response)));
    const controls = $('#response-controls');
    controls.innerHTML = '';
    if (settings.response === 'wait') {
      controls.innerHTML = `<div class="response-fields"><label>대기 시간<select id="elapsed">${options(reactions.hours,settings.hours,'시간')}</select></label>
        <label>기다릴 최소 예산 내 구매확률<select id="min-chance">${options([10,20,30,40,50],settings.threshold,'%')}</select></label></div>`;
      $('#elapsed').addEventListener('change', event => {settings.hours=Number(event.target.value);renderAdvice();});
      $('#min-chance').addEventListener('change', event => {settings.threshold=Number(event.target.value);renderAdvice();});
    }
    if (settings.response === 'counter') {
      controls.innerHTML = `<label class="counter-field" for="counter-price">판매자가 부른 금액 · 달러<input id="counter-price" type="number" inputmode="decimal" min=".01" max="${run.listing/100}" step=".01" required></label>`;
      if (Number.isFinite(settings.counter)) $('#counter-price').value = (settings.counter/100).toFixed(2);
      $('#counter-price').addEventListener('input', event => {settings.counter=centsOf(event.target.valueAsNumber);renderAdvice();});
    }
    renderAdvice();
  }
  document.querySelectorAll('[data-response]').forEach(button => button.addEventListener('click', () => {
    settings.response = button.dataset.response;
    renderResponseControls();
  }));

  const note = (title,copy) => `<div class="advice-note"><strong>${title}</strong><p>${copy}</p></div>`;
  function renderAdvice() {
    const {listing,cap} = run;
    const sent = $('#sent-price');
    const first = centsOf(sent.valueAsNumber);
    const offer = binned(first,listing,10);
    let html;
    if (!sent.validity.valid || !Number.isFinite(first)) {
      html = note('첫 제안 금액을 확인해 주세요.',`예산 이내에서 ${money(lower(listing,30))}~${money(Math.min(upper(listing,60),cap))} 사이 금액을 센트 단위로 입력해 주세요.`);
    } else if (settings.response === 'accepted') {
      html = note(`${money(first)}에 구매하면 예산 안이에요.`,`예산 ${money(cap)} 가운데 ${money(cap-first)}가 남아요. 협상 기록에서는 판매자가 제안을 수락하면 합의로 집계해요.`);
    } else if (settings.response === 'declined') {
      const ceiling = Math.min(cap,listing);
      html = note('다시 제안하기 전에 상한을 정하세요.',`예산과 게시가를 고려한 상한은 ${money(ceiling)}예요. 현재 제안에서 ${money(ceiling-first)}까지 더 낼 수 있어요. 같은 가격대의 다른 매물도 함께 비교해 보세요.`);
    } else if (settings.response === 'wait') {
      html = waitAdvice(offer);
    } else {
      html = counterAdvice(first,offer);
    }
    $('#response-advice').innerHTML = html;
  }

  function waitAdvice(offer) {
    const {category,band,cap,listing} = run;
    const exact = window.REACTION_BUDGETS;
    const initial = exact.initial(category,band.lo,offer,cap,listing);
    const row = exact.wait(category,band.lo,offer,settings.hours,cap,listing);
    if (!row || row.n < reactions.minN) return note('이 조건에서는 대기 여부를 판단할 기록이 적어요.',`${settings.hours}시간까지 남은 평가 협상은 ${row?.n ?? 0}건이에요. 30건 이상인 시점을 선택해 비교할 수 있어요.`);
    const successes=row.boughtInBudget;
    const prob=successes/row.n;
    const title = prob >= settings.threshold/100 ? '지금 조건은 더 기다릴 기준에 들어요.' : '답을 기다리면서 다른 매물도 살펴보세요.';
    return note(title, `비슷한 협상에서 ${settings.hours}시간째 무응답일 때 <strong>${pct(prob)}</strong>가 예산 ${money(cap)}에 해당하는 비율 이내에서 구매했어요. 내가 정한 기준은 <strong>${settings.threshold}%</strong>예요.`)
      + `<p class="evidence-detail">대기 ${nfmt(row.n)}건 중 예산 내 구매 ${nfmt(successes)}건 · 예산 제한 없이 구매 ${nfmt(row.y)}건. 같은 유형의 전체 첫 제안에서는 ${pct(initial.boughtInBudget/initial.n)}가 예산 안에 샀어요. 자동응답을 제외한 후기 판매자 평가 자료에서 그 시간까지 남은 협상만 집계했어요.</p><a class="study-link" href="#card/wait">연구의 베이즈 예측과 시간별 그래프 보기</a>`;
  }

  function matchingBids(first,offer,counter) {
    const {category,band,listing,cap} = run;
    for (const level of reactions.counterResolutions) {
      const counterLo=binned(counter,listing,level.counterWidth);
      const cells=reactions[level.table][category]?.[band.lo]?.[offer]?.[counterLo] || {};
      const bids=[];
      for (const [key,stats] of Object.entries(cells)) {
        const lo=Number(key), hi=lo+level.bidWidth;
        const lowPrice=lower(listing,lo), highPrice=upper(listing,hi);
        if (lowPrice < first || highPrice > cap || highPrice >= counter || stats.n < reactions.minN) continue;
        const demo=Math.round(listing*(lo+hi)/200);
        if (demo<=first || demo>=counter || demo>cap) continue;
        bids.push({lo,hi,stats,demo,q:stats.y/stats.n});
      }
      if (bids.length) return {bids,counterLo,width:level.counterWidth};
    }
    return {bids:[]};
  }

  function counterAdvice(first,offer) {
    const {listing,cap,category,band}=run;
    const counter=settings.counter;
    const input=$('#counter-price');
    if (!input.validity.valid || !Number.isFinite(counter) || counter<=first) return note('역제안 금액을 확인해 주세요.',`내 첫 제안 ${money(first)}보다 높고 게시가 ${money(listing)} 이하인 금액을 입력해 주세요.`);
    const matched=matchingBids(first,offer,counter);
    const outside=window.REACTION_BUDGETS.outside(category,band.lo,offer,cap,listing);
    if (!matched.bids.length || outside.n<30 || outside.y<10) {
      const title=counter<=cap ? `${money(counter)}는 지금 예산 안에서 수락할 수 있어요.` : `${money(counter)}는 예산을 ${money(counter-cap)} 넘어요.`;
      let action=counter<=cap ? '더 낮게 사고 싶다면 재제안 가능 여부를 확인하세요.' : `재제안한다면 상한은 ${money(cap)}예요. 그 가격을 맞추기 어렵다면 다른 매물을 비교하세요.`;
      if(first===cap && counter>cap) action='첫 제안이 이미 예산 상한이어서 지금은 더 올릴 여지가 없어요. 다른 매물을 비교하세요.';
      return note(title,action)+`<p class="evidence-detail">이 조건은 예산 안에서 비교할 재제안 기록이나 대체 매물의 구매 사례가 충분하지 않아 수락률과 비용 순위를 생략했어요.</p><a class="study-link" href="#card/cost">연구에서 비교한 세 행동 보기</a>`;
    }
    const visit=.02;
    const v=outside.meanPaid+visit/(outside.y/outside.n);
    const offerCost=bid=>visit+bid.q*(bid.stats.meanAcceptedRatio ?? 0)+(1-bid.q)*v;
    const bid=matched.bids.reduce((a,b)=>offerCost(a)<=offerCost(b)?a:b);
    const choices=[{name:'다른 매물로 이동',cost:v,action:'다른 매물을 비교해 보세요.'},{name:'한 번 재제안',cost:offerCost(bid),action:`${money(bid.demo)}로 한 번 더 제안해 보세요.`}];
    if(counter<=cap) choices.push({name:'지금 수락',cost:counter/listing,action:`${money(counter)} 역제안을 수락하는 쪽이에요.`});
    choices.sort((a,b)=>a.cost-b.cost);
    const cb=matched.counterLo===100 ? '게시가와 같은' : `게시가의 ${matched.counterLo}% 이상 ${matched.counterLo+matched.width}% 미만인`;
    const beyond=counter>cap ? `지금 수락하면 예산을 ${money(counter-cap)} 넘어요. ` : '';
    return note(choices[0].action,`${beyond}비교 가능한 행동 중 가정한 기대 총비용이 가장 낮아요. ${cb} 역제안 뒤 ${bid.lo}~${bid.hi}%로 다시 제안한 ${nfmt(bid.stats.n)}건 중 ${nfmt(bid.stats.y)}건(${pct(bid.q)})이 바로 수락됐어요.`)
      + `<dl class="cost-list">${choices.map(c=>`<div><dt>${c.name}</dt><dd>${money(Math.round(c.cost*listing))}</dd></div>`).join('')}</dl>
      <details class="model-assumptions"><summary>예산과 비용을 어떻게 비교했나요?</summary><p>재제안 금액 예시 ${money(bid.demo)}는 해당 구간의 중간값이에요. 수락률은 그 구간에서 실제로 재제안한 협상의 빈도예요. 구간에 평가 협상이 30건 이상 있을 때 비교해요.</p>
      <p>새 매물 방문이나 재제안 한 번에 게시가의 2%(${money(Math.round(visit*listing))})가 들고, 다른 매물을 독립적으로 반복 방문한다고 가정했어요. 예산은 상품 가격에 적용하고, 기대 총비용에는 방문·재제안 비용까지 포함해요.</p>
      <p>대체 매물 학습 협상 ${nfmt(outside.n)}건 중 ${nfmt(outside.y)}건이 예산 안에서 구매로 이어졌어요. 이동 비용은 그때의 평균 구매가격에 ‘방문비 ÷ 예산 내 구매율’을 더했어요. 재제안이 거절되면 다른 매물로 이동해요.</p></details>
      <a class="study-link" href="#card/cost">연구의 기대비용 그래프 보기</a>`;
  }
  selectionChanged();
})();
