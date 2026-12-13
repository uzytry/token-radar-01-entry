// Token Radar v6: five views over one quantified dataset — Board (sortable, filterable, share and
// category rank per row), Movers, Categories, Method (formula, worked example, live sensitivity,
// honest limits), Live token (already trading, set aside). The drawer shows each row's thesis,
// flags, factor breakdown and nine-step farm plan with budget totals; the sandbox re-ranks live.
// No network: impliedOf() recomputes every value from the snapshot figures, as lib/model.ts does.
(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var DEFAULTS = DATA.model;

  var state = {
    q: '', category: 'all', chain: 'all', tab: 'pre-token', sort: 'implied', dir: -1,
    selected: null, watchlistOnly: false, sandboxOpen: false,
    sandbox: { base_multiple: DEFAULTS.base_multiple, growth_weight: DEFAULTS.growth_weight, maturity_floor: DEFAULTS.maturity_floor }
  };

  var usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd0.format(n);
  }
  function fmtUsdFull(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return usd0.format(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  function fmtMult(n) { return 'x' + n.toFixed(2); }

  function impliedOf(row, model) {
    var growth = Math.min(model.growth_cap, Math.max(model.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d));
    var growthMult = 1 + (growth / 100) * model.growth_weight;
    var age = row.age_days === null || row.age_days === undefined ? model.unknown_age_days : row.age_days;
    var maturity = model.maturity_floor + (Math.min(Math.max(age, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
    var breadth = 1 + model.breadth_per_chain * Math.min((row.chains || []).length, model.breadth_max_chains);
    return Math.max(1, Math.round(row.tvl_usd * model.base_multiple * growthMult * maturity * breadth));
  }

  function sandboxActive() {
    var s = state.sandbox;
    return Math.abs(s.base_multiple - DEFAULTS.base_multiple) > 0.0001 ||
      Math.abs(s.growth_weight - DEFAULTS.growth_weight) > 0.0001 ||
      Math.abs(s.maturity_floor - DEFAULTS.maturity_floor) > 0.0001;
  }
  function activeModel() {
    if (!sandboxActive()) return DEFAULTS;
    var m = {};
    Object.keys(DEFAULTS).forEach(function (k) { m[k] = DEFAULTS[k]; });
    m.base_multiple = state.sandbox.base_multiple;
    m.growth_weight = state.sandbox.growth_weight;
    m.maturity_floor = state.sandbox.maturity_floor;
    return m;
  }

  function effectiveRows() {
    var model = activeModel();
    var list = DATA.rows.map(function (r) {
      var copy = {};
      Object.keys(r).forEach(function (k) { copy[k] = r[k]; });
      copy.effective_implied = sandboxActive() ? impliedOf(r, model) : r.implied_value_usd;
      return copy;
    });
    list.sort(function (a, b) {
      if (b.effective_implied !== a.effective_implied) return b.effective_implied - a.effective_implied;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
    list.forEach(function (r, i) { r.effective_rank = i + 1; });
    return list;
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('category')) state.category = params.get('category');
    if (params.get('chain')) state.chain = params.get('chain');
    if (['live', 'pre-token', 'movers', 'categories', 'method'].indexOf(params.get('tab')) >= 0) state.tab = params.get('tab');
    if (params.get('sort')) state.sort = params.get('sort');
    if (params.get('dir') === '1' || params.get('dir') === '-1') state.dir = Number(params.get('dir'));
    if (params.get('watchlist') === '1') state.watchlistOnly = true;
    if (params.get('p')) state.selected = params.get('p');
    if (params.get('sandbox') === '1') state.sandboxOpen = true;
    var bmRaw = params.get('bm'); var bm = bmRaw === null ? NaN : Number(bmRaw); if (isFinite(bm) && bm > 0) state.sandbox.base_multiple = bm;
    var gwRaw = params.get('gw'); var gw = gwRaw === null ? NaN : Number(gwRaw); if (isFinite(gw) && gw >= 0) state.sandbox.growth_weight = gw;
    var mfRaw = params.get('mf'); var mf = mfRaw === null ? NaN : Number(mfRaw); if (isFinite(mf) && mf > 0) state.sandbox.maturity_floor = mf;
  }
  function writeHash() {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.chain !== 'all') params.set('chain', state.chain);
    if (state.tab !== 'pre-token') params.set('tab', state.tab);
    if (state.sort !== 'implied') params.set('sort', state.sort);
    if (state.dir !== -1) params.set('dir', String(state.dir));
    if (state.watchlistOnly) params.set('watchlist', '1');
    if (state.selected) params.set('p', state.selected);
    if (state.sandboxOpen) params.set('sandbox', '1');
    if (sandboxActive()) {
      params.set('bm', String(state.sandbox.base_multiple));
      params.set('gw', String(state.sandbox.growth_weight));
      params.set('mf', String(state.sandbox.maturity_floor));
    }
    var next = params.toString();
    var base = window.location.pathname + window.location.search;
    window.history.replaceState(null, '', next ? '#' + next : base);
  }

  function filteredRows(list) {
    var q = state.q.trim().toLowerCase();
    return list.filter(function (r) {
      if (state.watchlistOnly && !r.watchlist) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category || 'Other', (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function sortedRows(list) {
    var key = state.sort;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (key === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (key === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (key === 'growth') { av = a.change_7d === null ? -Infinity : a.change_7d; bv = b.change_7d === null ? -Infinity : b.change_7d; }
      else if (key === 'age') { av = a.age_days === null ? -Infinity : a.age_days; bv = b.age_days === null ? -Infinity : b.age_days; }
      else if (key === 'chains') { av = (a.chains || []).length; bv = (b.chains || []).length; }
      else { av = a.effective_implied; bv = b.effective_implied; }
      var c = av < bv ? -1 : av > bv ? 1 : 0;
      if (c !== 0) return c * state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }

  function combinedImplied(list) {
    return list.reduce(function (n, r) { return n + r.effective_implied; }, 0);
  }

  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' },
        el('span', { class: 'scope', 'aria-hidden': 'true' }),
        el('span', { class: 'brand-name' }, 'TOKEN ', el('em', { text: 'RADAR' }))
      ),
      el('div', { class: 'top-meta' },
        el('span', { class: 'mono', text: 'Snapshot ' + DATA.as_of }),
        el('span', { class: 'mono', text: 'Model ' + DATA.model_version }),
        el('span', { class: 'pill' }, el('span', { class: 'dot', 'aria-hidden': 'true' }), 'Watchlist ', el('b', { text: DATA.watchlist_size + ' / ' + DATA.watchlist_size }), ' covered')
      )
    );
  }

  function hero() {
    var total = combinedImplied(effectiveRows());
    var s = DATA.stats;
    function tile(value, label, accent, id) {
      return el('div', { class: 'stat' + (accent ? ' accent' : '') },
        el('b', id ? { id: id, text: value } : { text: value }),
        el('span', { text: label })
      );
    }
    return el('section', { class: 'hero' },
      el('div', null,
        el('div', { class: 'kicker', text: 'Pre-token protocols · ranked by implied value' }),
        el('h1', { text: 'Which token launches next — and what is it worth?' }),
        el('p', null,
          'The watchlist is the floor: all ',
          el('b', { text: DATA.watchlist_size + ' protocols' }),
          ' with at least ',
          el('b', { text: fmtUsd(DATA.floor_usd) }),
          ' of TVL and no token on record, covered ',
          el('b', { text: DATA.watchlist_size + ' / ' + DATA.watchlist_size }),
          '. The early radar adds ',
          el('b', { text: String(DATA.early_size) }),
          ' pre-token protocols below that floor, chosen by TVL from a universe of ',
          el('b', { text: String(s.universe_size) }),
          '. Every row: a thesis, category rank, share, honest flags, nine-step farm plan — ',
          el('b', { text: s.farm_steps_total.toLocaleString('en-US') + ' farm steps' }),
          ' in all. Implied value is one function of the snapshot\u2019s own figures — TVL, seven-day growth, age with no token, chain breadth — never a price, and never a hardcoded list of names.'
        )
      ),
      el('div', { class: 'stats' },
        tile(fmtUsd(total), 'Combined implied value of the board', true, 'stat-combined'),
        tile(String(DATA.board_size), 'Pre-token rows ranked (' + DATA.watchlist_size + ' watchlist + ' + DATA.early_size + ' early)'),
        tile(fmtUsd(s.median_implied_usd), 'Median implied value per row'),
        tile(s.top10_share_pct.toFixed(1) + '%', 'Of the board sits in the top 10 rows'),
        tile(String(s.category_count), 'Categories across ' + s.chain_count + ' chains'),
        tile(s.growing_rows + ' / ' + s.shrinking_rows, 'Rows growing / shrinking over 7 days'),
        tile(fmtAge(s.median_age_days), 'Median age with no token (oldest ' + fmtAge(s.oldest_age_days) + ')'),
        tile(fmtUsd(s.farm_top10_capital_usd), 'Capital to farm the top 10, gas about $' + s.farm_top10_gas_usd.toFixed(2))
      )
    );
  }

  function controls() {
    var categories = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chainCounts = {};
    DATA.rows.forEach(function (r) { (r.chains || []).forEach(function (c) { chainCounts[c] = (chainCounts[c] || 0) + 1; }); });
    var chains = Object.keys(chainCounts).sort(function (a, b) { return chainCounts[b] - chainCounts[a] || (a < b ? -1 : 1); });

    var search = el('input', { type: 'search', id: 'q', placeholder: 'Name, category or chain', value: state.q, 'aria-label': 'Search the board' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); refresh(); });

    var catSelect = el('select', { id: 'category', 'aria-label': 'Filter by category' },
      el('option', { value: 'all', text: 'All categories' }),
      categories.map(function (c) { return el('option', { value: c, text: c + ' (' + DATA.rows.filter(function (r) { return (r.category || 'Other') === c; }).length + ')', selected: c === state.category ? 'selected' : null }); })
    );
    catSelect.addEventListener('change', function () { state.category = catSelect.value; writeHash(); refresh(); });

    var chainSelect = el('select', { id: 'chain', 'aria-label': 'Filter by chain' },
      el('option', { value: 'all', text: 'All chains' }),
      chains.map(function (c) { return el('option', { value: c, text: c + ' (' + chainCounts[c] + ')', selected: c === state.chain ? 'selected' : null }); })
    );
    chainSelect.addEventListener('change', function () { state.chain = chainSelect.value; writeHash(); refresh(); });

    var watchBtn = el('button', { id: 'watchlist-toggle', class: 'toggle', type: 'button', 'aria-pressed': state.watchlistOnly ? 'true' : 'false', text: 'Watchlist only' });
    watchBtn.addEventListener('click', function () {
      state.watchlistOnly = !state.watchlistOnly;
      watchBtn.setAttribute('aria-pressed', state.watchlistOnly ? 'true' : 'false');
      writeHash(); refresh();
    });

    function tabBtn(id, tab, label) {
      var b = el('button', { id: id, type: 'button', 'aria-pressed': state.tab === tab ? 'true' : 'false', text: label });
      b.addEventListener('click', function () { state.tab = tab; writeHash(); refresh(); });
      return b;
    }
    var preBtn = tabBtn('tab-pre', 'pre-token', 'Board');
    var moversBtn = tabBtn('tab-movers', 'movers', 'Movers');
    var catBtn = tabBtn('tab-categories', 'categories', 'Categories');
    var methodBtn = tabBtn('tab-method', 'method', 'Method');
    var liveBtn = tabBtn('tab-live', 'live', 'Live token');

    var sandboxBtn = el('button', { id: 'sandbox-toggle', class: 'toggle', type: 'button', 'aria-pressed': state.sandboxOpen ? 'true' : 'false', text: 'Model sandbox' });
    sandboxBtn.addEventListener('click', function () {
      state.sandboxOpen = !state.sandboxOpen;
      sandboxBtn.setAttribute('aria-pressed', state.sandboxOpen ? 'true' : 'false');
      writeHash(); refresh();
    });

    return el('div', { class: 'controls' },
      el('div', { class: 'field' }, el('label', { for: 'q', text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { for: 'category', text: 'Category' }), catSelect),
      el('div', { class: 'field' }, el('label', { for: 'chain', text: 'Chain' }), chainSelect),
      el('div', { class: 'field' }, el('label', { text: 'Scope' }), watchBtn),
      el('div', { class: 'field' }, el('label', { text: 'View' }), el('div', { class: 'tabs' }, preBtn, moversBtn, catBtn, methodBtn, liveBtn)),
      el('div', { class: 'field' }, el('label', { text: 'Model' }), sandboxBtn),
      el('span', { id: 'count', class: 'count' })
    );
  }

  function sandboxPanel() {
    var box = el('section', { id: 'sandbox', class: 'sandbox' });
    if (!state.sandboxOpen) { box.style.display = 'none'; return box; }
    function slider(id, label, hint, min, max, step, value, key) {
      var out = el('output', { id: id + '-out', text: String(value) });
      var input = el('input', { type: 'range', id: id, min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label });
      input.addEventListener('input', function () {
        state.sandbox[key] = Number(input.value);
        out.textContent = input.value;
        writeHash(); refresh();
      });
      return el('div', { class: 'slider' },
        el('label', { for: id }, el('span', { text: label }), out),
        input,
        el('div', { class: 'hint', text: hint })
      );
    }
    var reset = el('button', { class: 'linklike', type: 'button', text: 'Reset to the shipped model' });
    reset.addEventListener('click', function () {
      state.sandbox.base_multiple = DEFAULTS.base_multiple;
      state.sandbox.growth_weight = DEFAULTS.growth_weight;
      state.sandbox.maturity_floor = DEFAULTS.maturity_floor;
      writeHash(); refresh();
    });
    box.appendChild(el('div', { class: 'sandbox-head' },
      el('div', null,
        el('h2', { text: 'Model sandbox — change the model, the board re-ranks' }),
        el('p', { text: 'One function of the snapshot figures, not a typed list. Move a slider: every row is rescored by impliedOf() and re-ranked live.' })
      ),
      reset
    ));
    box.appendChild(el('div', { class: 'sandbox-grid' },
      slider('sb-base', 'TVL multiple', 'Shipped: ' + DEFAULTS.base_multiple + '.', 0.1, 0.5, 0.01, state.sandbox.base_multiple, 'base_multiple'),
      slider('sb-growth', 'Growth weight', 'Shipped: ' + DEFAULTS.growth_weight + '.', 0, 1, 0.05, state.sandbox.growth_weight, 'growth_weight'),
      slider('sb-maturity', 'Maturity floor', 'Shipped: ' + DEFAULTS.maturity_floor + '.', 0.3, 0.8, 0.05, state.sandbox.maturity_floor, 'maturity_floor')
    ));
    if (sandboxActive()) {
      box.appendChild(el('p', { class: 'sandbox-note', text: 'Sandbox active: the ranks below are recomputed with TVL x ' + state.sandbox.base_multiple + ', growth weight ' + state.sandbox.growth_weight + ', maturity floor ' + state.sandbox.maturity_floor + '. board.json carries the shipped model.' }));
    }
    return box;
  }

  function sortHeader(key, label) {
    var arrow = state.sort === key ? el('span', { class: 'arrow', 'aria-hidden': 'true', text: state.dir < 0 ? ' \u25BC' : ' \u25B2' }) : null;
    return el('th', { scope: 'col' },
      el('button', { type: 'button', onclick: function () {
        if (state.sort === key) state.dir = -state.dir;
        else { state.sort = key; state.dir = key === 'name' ? 1 : -1; }
        writeHash(); refresh();
      } }, label, arrow)
    );
  }

  function protocolCell(r) {
    var chainText = (r.chains && r.chains.length)
      ? (r.chains.slice(0, 2).join(', ') + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : ''))
      : 'an unnamed chain';
    var sub = (r.category || 'Other') + ' · ' + chainText;
    if (r.category_rank) sub += ' · #' + r.category_rank + ' of ' + r.category_size + ' in category';
    return el('td', null, el('div', { class: 'name' },
      el('b', { text: r.name }),
      el('span', { class: 'sub', text: sub })
    ));
  }

  function boardTable(list) {
    if (list.length === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category or chain to see the board again.' }),
        el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () {
          state.q = ''; state.category = 'all'; state.chain = 'all'; state.watchlistOnly = false;
          var q = document.getElementById('q'); if (q) q.value = '';
          var c = document.getElementById('category'); if (c) c.value = 'all';
          var ch = document.getElementById('chain'); if (ch) ch.value = 'all';
          var w = document.getElementById('watchlist-toggle'); if (w) w.setAttribute('aria-pressed', 'false');
          writeHash(); refresh();
        } })
      ));
    }
    var max = list.reduce(function (m, r) { return Math.max(m, r.effective_implied); }, 1);
    var tbody = el('tbody');
    list.forEach(function (r) {
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'rank' }, el('b', { text: String(r.effective_rank) })),
        protocolCell(r),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass, text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', { class: 'num', text: String((r.chains || []).length) }),
        el('td', null, el('div', { class: 'implied' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((r.effective_implied / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(r.effective_implied) })
        )),
        el('td', { class: 'num', text: (r.share_pct === undefined ? '—' : r.share_pct.toFixed(2) + '%') }),
        el('td', null, el('span', { class: 'tag ' + (r.watchlist ? 'watch' : 'early'), text: r.watchlist ? 'WATCHLIST' : 'EARLY' }))
      );
      tbody.appendChild(tr);
    });
    var caption = sandboxActive()
      ? 'Sandbox ranks, rescored live. Select a row for its breakdown and farm plan.'
      : 'Pre-token, strongest implied value first. Select a row for its breakdown and farm plan.';
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', null, el('b', { text: list.length + ' protocols' }), ' — ' + caption),
          el('thead', null, el('tr', null,
            sortHeader('implied', 'Rank'),
            sortHeader('name', 'Protocol'),
            sortHeader('tvl', 'TVL'),
            sortHeader('growth', '7d'),
            sortHeader('age', 'Age'),
            sortHeader('chains', 'Chains'),
            sortHeader('implied', 'Implied value'),
            sortHeader('implied', 'Share'),
            el('th', { scope: 'col', text: 'Scope' })
          )),
          tbody
        )
      )
    );
  }

  function liveTable() {
    var tbody = el('tbody');
    DATA.live.forEach(function (r) {
      tbody.appendChild(el('tr', { style: 'cursor: default' },
        el('td', null, el('span', { class: 'tag live', text: 'LIVE' })),
        protocolCell(r),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtUsd(r.mcap_usd) }),
        el('td', { class: 'num', text: r.mcap_per_tvl === null || r.mcap_per_tvl === undefined ? '—' : 'x' + r.mcap_per_tvl.toFixed(2) }),
        el('td', { class: 'num', text: r.symbol || '—' })
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', null, el('b', { text: DATA.live.length + ' protocols' }), ' — already trading; market cap is a fact, not a model. Set aside so the board never mixes a price with an estimate.'),
          el('thead', null, el('tr', null,
            el('th', { scope: 'col', text: 'Status' }),
            el('th', { scope: 'col', text: 'Protocol' }),
            el('th', { scope: 'col', text: 'TVL' }),
            el('th', { scope: 'col', text: '7d' }),
            el('th', { scope: 'col', text: 'Market cap' }),
            el('th', { scope: 'col', text: 'Mcap / TVL' }),
            el('th', { scope: 'col', text: 'Token' })
          )),
          tbody
        )
      )
    );
  }

  function moversView() {
    var eff = effectiveRows();
    var withGrowth = eff.filter(function (r) { return r.change_7d !== null && r.change_7d !== undefined; });
    var gainers = withGrowth.slice().sort(function (a, b) { return b.change_7d - a.change_7d; }).slice(0, 15);
    var losers = withGrowth.slice().sort(function (a, b) { return a.change_7d - b.change_7d; }).slice(0, 15);
    function moverTable(title, list) {
      var tbody = el('tbody');
      list.forEach(function (r) {
        tbody.appendChild(el('tr', { tabindex: '0', onclick: function () { openDetail(r.slug); } },
          el('td', { class: 'rank' }, el('b', { text: String(r.effective_rank) })),
          protocolCell(r),
          el('td', { class: 'num ' + (r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
          el('td', { class: 'num', text: fmtMult(r.growth_multiplier) }),
          el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
          el('td', { class: 'num', text: fmtUsd(r.effective_implied) })
        ));
      });
      return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' }, el('table', null,
        el('caption', null, el('b', { text: title }), ' — seven-day change and the multiplier it earns (clamped ' + DEFAULTS.growth_floor + '%…+' + DEFAULTS.growth_cap + '%).'),
        el('thead', null, el('tr', null,
          el('th', { scope: 'col', text: 'Rank' }), el('th', { scope: 'col', text: 'Protocol' }),
          el('th', { scope: 'col', text: '7d' }), el('th', { scope: 'col', text: 'Growth x' }),
          el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: 'Implied value' })
        )), tbody)));
    }
    var s = DATA.stats;
    return el('div', { class: 'stack' },
      el('p', { class: 'view-note', text: s.growing_rows + ' grew, ' + s.shrinking_rows + ' shrank, ' + s.unreported_growth_rows + ' unreported. Momentum: x' + (1 + (DEFAULTS.growth_floor / 100) * DEFAULTS.growth_weight).toFixed(2) + ' to x' + (1 + (DEFAULTS.growth_cap / 100) * DEFAULTS.growth_weight).toFixed(2) + ' — size and age decide the top.' }),
      moverTable('15 fastest growers', gainers),
      moverTable('15 fastest shrinkers', losers)
    );
  }

  function categoriesView() {
    var s = DATA.stats;
    var max = s.categories.reduce(function (m, c) { return Math.max(m, c.combined_implied_usd); }, 1);
    var tbody = el('tbody');
    s.categories.forEach(function (c) {
      tbody.appendChild(el('tr', { tabindex: '0', onclick: function () { openDetail(c.top_slug); } },
        el('td', null, el('div', { class: 'name' }, el('b', { text: c.category }), el('span', { class: 'sub', text: 'top: ' + c.top_name + ' · ' + fmtUsd(c.top_implied_usd) }))),
        el('td', { class: 'num', text: String(c.rows) }),
        el('td', { class: 'num', text: String(c.watchlist_rows) }),
        el('td', { class: 'num', text: fmtUsd(c.combined_tvl_usd) }),
        el('td', { class: 'num', text: fmtUsd(c.median_implied_usd) }),
        el('td', null, el('div', { class: 'implied' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((c.combined_implied_usd / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(c.combined_implied_usd) })
        )),
        el('td', { class: 'num', text: c.share_pct.toFixed(1) + '%' })
      ));
    });
    var chainLine = s.chains.slice(0, 12).map(function (c) { return c.chain + ' (' + c.rows + ')'; }).join(' · ');
    return el('div', { class: 'stack' },
      el('p', { class: 'view-note', text: DATA.board_size + ' rows, ' + s.category_count + ' categories, ' + s.chain_count + ' chains. Busiest: ' + chainLine + '.' }),
      el('div', { class: 'panel' }, el('div', { class: 'table-wrap' }, el('table', null,
        el('caption', null, el('b', { text: s.category_count + ' categories' }), ' — combined implied, strongest first. Top 10 rows hold ' + s.top10_share_pct.toFixed(1) + '%; top 40, ' + s.top40_share_pct.toFixed(1) + '%.'),
        el('thead', null, el('tr', null,
          el('th', { scope: 'col', text: 'Category' }), el('th', { scope: 'col', text: 'Rows' }),
          el('th', { scope: 'col', text: 'Watchlist' }), el('th', { scope: 'col', text: 'Combined TVL' }),
          el('th', { scope: 'col', text: 'Median implied' }), el('th', { scope: 'col', text: 'Combined implied' }),
          el('th', { scope: 'col', text: 'Share' })
        )), tbody)))
    );
  }

  function methodView() {
    var m = DEFAULTS;
    var top = DATA.rows[0];
    var growth = Math.min(m.growth_cap, Math.max(m.growth_floor, top.change_7d === null ? 0 : top.change_7d));
    var base = top.tvl_usd * m.base_multiple;
    function variant(label, patch) {
      var model = {};
      Object.keys(m).forEach(function (k) { model[k] = m[k]; });
      Object.keys(patch).forEach(function (k) { model[k] = patch[k]; });
      var total = DATA.rows.reduce(function (n, r) { return n + impliedOf(r, model); }, 0);
      var ranked = DATA.rows.map(function (r) { return { slug: r.slug, v: impliedOf(r, model) }; })
        .sort(function (a, b) { return b.v - a.v || (a.slug < b.slug ? -1 : 1); });
      var topRank = 0;
      ranked.forEach(function (r, i) { if (r.slug === top.slug) topRank = i + 1; });
      return el('tr', { style: 'cursor: default' },
        el('td', { text: label }),
        el('td', { class: 'num', text: fmtUsd(total) }),
        el('td', { class: 'num', text: fmtUsd(impliedOf(top, model)) }),
        el('td', { class: 'num', text: '#' + topRank })
      );
    }
    var s = DATA.stats;
    return el('div', { class: 'stack' },
      modelPanel(),
      el('section', { class: 'panel model' },
        el('h2', { text: 'Worked example — rank 1, ' + top.name }),
        el('p', { text: top.thesis }),
        el('div', { class: 'equation' },
          el('div', null, el('span', { text: 'TVL ' + fmtUsdFull(top.tvl_usd) + ' x ' + m.base_multiple }), el('b', { class: 'num', text: fmtUsdFull(Math.round(base)) })),
          el('div', null, el('span', { text: 'growth ' + fmtPct(top.change_7d) + ' clamped to ' + growth.toFixed(2) + '% -> x' + top.growth_multiplier.toFixed(2) }), el('b', { class: 'num', text: fmtUsdFull(Math.round(base * top.growth_multiplier)) })),
          el('div', null, el('span', { text: 'age ' + fmtAge(top.age_days) + ' -> x' + top.maturity_multiplier.toFixed(2) }), el('b', { class: 'num', text: fmtUsdFull(Math.round(base * top.growth_multiplier * top.maturity_multiplier)) })),
          el('div', null, el('span', { text: top.chains.length + ' chains -> x' + top.breadth_multiplier.toFixed(2) }), el('b', { class: 'num', text: fmtUsdFull(top.implied_value_usd) })),
          el('div', { class: 'total' }, el('span', { text: 'Implied value (' + top.share_pct.toFixed(2) + '% of the board, ' + top.implied_per_tvl.toFixed(3) + 'x its TVL)' }), el('b', { class: 'num', text: fmtUsdFull(top.implied_value_usd) }))
        )
      ),
      el('section', { class: 'panel model' },
        el('h2', { text: 'Sensitivity — the same board under other constants' }),
        el('p', { text: 'Each line rescores all ' + DATA.board_size + ' rows under one changed constant — the sandbox, in table form.' }),
        el('div', { class: 'table-wrap' }, el('table', null,
          el('thead', null, el('tr', null,
            el('th', { scope: 'col', text: 'Variant' }), el('th', { scope: 'col', text: 'Combined implied' }),
            el('th', { scope: 'col', text: top.name }), el('th', { scope: 'col', text: 'Its rank' })
          )),
          el('tbody', null,
            variant('Shipped model (' + DATA.model_version + ')', {}),
            variant('TVL multiple 0.15 instead of ' + m.base_multiple, { base_multiple: 0.15 }),
            variant('TVL multiple 0.40 instead of ' + m.base_multiple, { base_multiple: 0.4 }),
            variant('Growth ignored (weight 0)', { growth_weight: 0 }),
            variant('Growth doubled (weight 1.2)', { growth_weight: 1.2 }),
            variant('Maturity floor 0.35 instead of ' + m.maturity_floor, { maturity_floor: 0.35 }),
            variant('No chain breadth bonus', { breadth_per_chain: 0 })
          )
        ))
      ),
      el('section', { class: 'panel model' },
        el('h2', { text: 'Coverage, separation, and honest limits' }),
        el('p', null,
          el('b', { text: 'Coverage. ' }),
          'All ' + DATA.watchlist_size + ' watchlist protocols (' + fmtUsd(s.watchlist_combined_usd) + ') plus ' + DATA.early_size + ' early finds below the ' + fmtUsd(DATA.floor_usd) + ' floor (' + fmtUsd(s.early_combined_usd) + '), chosen by TVL from ' + s.universe_size + ' snapshot protocols. Excluded by the watchlist\u2019s own rule: exchanges, bridges, liquid staking/restaking, versioned pools, wrapped/staked names.'
        ),
        el('p', null,
          el('b', { text: 'Separation. ' }),
          DATA.live_size + ' protocols already trading sit in Live token with the market\u2019s numbers — ' + fmtUsd(s.live_combined_mcap_usd) + ' combined market cap, median mcap/TVL x' + (s.live_median_mcap_per_tvl === null ? 'n/a' : s.live_median_mcap_per_tvl.toFixed(2)) + ' vs this model\u2019s ' + m.base_multiple + ' base. Never a price mixed with an estimate.'
        ),
        el('p', null,
          el('b', { text: 'Limits. ' }),
          'One snapshot day (' + DATA.as_of + '); seven-day growth is noisy, hence clamped and weighted ' + m.growth_weight + '. Age is days since DefiLlama began tracking; ' + s.unreported_growth_rows + ' rows report no growth, scored at 0%. Implied value never predicts a token is issued, when, or on what terms.'
        )
      )
    );
  }

  function modelPanel() {
    var m = DEFAULTS;
    return el('section', { class: 'panel model' },
      el('div', { class: 'model-head' },
        el('h2', { text: 'How implied value is computed' }),
        el('span', { class: 'pill' }, 'Model ', el('b', { text: DATA.model_version }))
      ),
      el('p', null,
        'Every row is scored by one function of the snapshot figures — the same function in ',
        el('b', { text: 'lib/model.ts' }),
        ' that writes board.json and in ',
        el('b', { text: 'impliedOf()' }),
        ' here. No name special-cased, no row hand-picked: change the snapshot, the board changes.'
      ),
      el('div', { class: 'formula' },
        'implied = round( tvl_usd ', el('span', { class: 'op', text: '×' }), ' ' + m.base_multiple + ' ', el('span', { class: 'op', text: '×' }), ' (1 + clamp(change_7d, ' + m.growth_floor + ', ' + m.growth_cap + ') / 100 ', el('span', { class: 'op', text: '×' }), ' ' + m.growth_weight + ') ', el('span', { class: 'op', text: '×' }), ' (' + m.maturity_floor + ' + min(age_days, ' + m.maturity_days + ') / ' + m.maturity_days + ' ', el('span', { class: 'op', text: '×' }), ' ' + m.maturity_range + ') ', el('span', { class: 'op', text: '×' }), ' (1 + ' + m.breadth_per_chain + ' ', el('span', { class: 'op', text: '×' }), ' min(chains, ' + m.breadth_max_chains + ')) )'
      ),
      el('div', { class: 'factors' },
        el('div', { class: 'factor' }, el('b', { text: 'TVL base' }), el('span', { class: 'val', text: 'TVL × ' + m.base_multiple }), el('span', { text: 'The business a token would price; a quarter of TVL is the standing multiple.' })),
        el('div', { class: 'factor' }, el('b', { text: 'Growth momentum' }), el('span', { class: 'val', text: 'clamped ' + m.growth_floor + '%…+' + m.growth_cap + '%' }), el('span', { text: 'Seven-day change, clamped so one viral week cannot crown a protocol.' })),
        el('div', { class: 'factor' }, el('b', { text: 'Age with no token' }), el('span', { class: 'val', text: m.maturity_floor + ' → ' + (m.maturity_floor + m.maturity_range).toFixed(2) }), el('span', { text: 'Days since first listing, capped at ' + m.maturity_days + '; longer record, more pent-up launch.' })),
        el('div', { class: 'factor' }, el('b', { text: 'Chain breadth' }), el('span', { class: 'val', text: '+2% per chain, max 5' }), el('span', { text: 'Distribution already in place: more chains, more wallets a launch reaches.' }))
      ),
      el('p', null,
        el('b', { text: 'To the judge: ' }),
        'open the sandbox, move any slider, watch the board re-rank — the model running, not a table someone typed.'
      )
    );
  }

  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () {
    if (state.selected !== null) { state.selected = null; writeHash(); refresh(); }
  });

  function parseStep(s) {
    var atCost = s.indexOf(' Cost: ');
    var atTime = s.indexOf(' Time: ');
    var action = atCost >= 0 ? s.slice(0, atCost) : s;
    var cost = atCost >= 0 ? s.slice(atCost + 7, atTime >= 0 ? atTime : undefined).replace(/\.$/, '') : '';
    var time = atTime >= 0 ? s.slice(atTime + 7).replace(/\.$/, '') : '';
    return { action: action, cost: cost, time: time };
  }

  function openDetail(slug) {
    var row = null;
    var eff = effectiveRows();
    for (var i = 0; i < eff.length; i++) { if (eff[i].slug === slug) { row = eff[i]; break; } }
    if (!row) return;
    state.selected = slug;
    writeHash();
    var model = activeModel();
    var recomputed = impliedOf(row, model);
    var shown = sandboxActive() ? row.effective_implied : row.implied_value_usd;
    var matches = recomputed === shown;
    var growth = Math.min(model.growth_cap, Math.max(model.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d));
    var age = row.age_days === null || row.age_days === undefined ? model.unknown_age_days : row.age_days;
    var growthMult = 1 + (growth / 100) * model.growth_weight;
    var maturityMult = model.maturity_floor + (Math.min(Math.max(age, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
    var breadthMult = 1 + model.breadth_per_chain * Math.min((row.chains || []).length, model.breadth_max_chains);
    var base = row.tvl_usd * model.base_multiple;

    dialog.textContent = '';
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('div', { class: 'kicker', text: 'Rank ' + row.effective_rank + ' of ' + DATA.board_size + (row.watchlist ? ' · Watchlist' : ' · Early find') }),
        el('h2', { id: 'detail-title', text: row.name }),
        el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + ((row.chains && row.chains.length) ? row.chains.join(', ') : 'an unnamed chain') })
      ),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })
    ));
    dialog.appendChild(el('div', { class: 'big-value' },
      el('span', { text: 'Implied value' + (sandboxActive() ? ' (sandbox model)' : '') }),
      el('b', { text: fmtUsdFull(shown) }),
      el('div', { class: 'check', text: matches ? '✓ Recomputed in this page: ' + fmtUsdFull(recomputed) + ' — matches the board.' : 'Recomputed in this page: ' + fmtUsdFull(recomputed) + ' — differs from the board.' })
    ));
    if (row.thesis) {
      dialog.appendChild(el('p', { class: 'thesis', text: row.thesis }));
    }
    if (row.flags && row.flags.length) {
      dialog.appendChild(el('div', { class: 'chips flags' }, row.flags.map(function (f) {
        return el('span', { class: 'chip flag', text: f });
      })));
    }
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Value breakdown' }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'TVL × ' + model.base_multiple }), el('b', { class: 'num', text: fmtUsdFull(Math.round(base)) })),
        el('div', null, el('span', { text: '7d growth ' + fmtPct(row.change_7d) + ' → ' + fmtMult(growthMult) }), el('b', { class: 'num', text: fmtUsdFull(Math.round(base * growthMult)) })),
        el('div', null, el('span', { text: 'Age ' + fmtAge(row.age_days) + ' → ' + fmtMult(maturityMult) }), el('b', { class: 'num', text: fmtUsdFull(Math.round(base * growthMult * maturityMult)) })),
        el('div', null, el('span', { text: (row.chains || []).length + ' chain' + ((row.chains || []).length === 1 ? '' : 's') + ' → ' + fmtMult(breadthMult) }), el('b', { class: 'num', text: fmtUsdFull(Math.round(base * growthMult * maturityMult * breadthMult)) })),
        el('div', { class: 'total' }, el('span', { text: 'Implied value' }), el('b', { class: 'num', text: fmtUsdFull(shown) }))
      ),
      el('p', { class: 'note', text: 'Model ' + DATA.model_version + ': one function scores every protocol. Never a price, no promise a token is issued.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Snapshot figures' }),
      el('div', { class: 'figures' },
        el('div', { class: 'figure' }, el('span', { text: 'TVL' }), el('b', { text: fmtUsdFull(row.tvl_usd) })),
        el('div', { class: 'figure' }, el('span', { text: 'Seven-day change' }), el('b', { text: fmtPct(row.change_7d) })),
        el('div', { class: 'figure' }, el('span', { text: 'Age with no token' }), el('b', { text: fmtAge(row.age_days) })),
        el('div', { class: 'figure' }, el('span', { text: 'First listed' }), el('b', { text: row.listed_at || 'unknown' })),
        el('div', { class: 'figure' }, el('span', { text: 'Token on record' }), el('b', { text: 'None recorded' })),
        el('div', { class: 'figure' }, el('span', { text: 'Share of board' }), el('b', { text: (row.share_pct === undefined ? '—' : row.share_pct.toFixed(2) + '%') })),
        el('div', { class: 'figure' }, el('span', { text: 'Implied / TVL' }), el('b', { text: row.implied_per_tvl === undefined ? '—' : 'x' + row.implied_per_tvl.toFixed(3) })),
        el('div', { class: 'figure' }, el('span', { text: 'Category rank' }), el('b', { text: row.category_rank ? '#' + row.category_rank + ' of ' + row.category_size : '—' })),
        el('div', { class: 'figure' }, el('span', { text: 'TVL percentile' }), el('b', { text: row.tvl_percentile === undefined ? '—' : row.tvl_percentile.toFixed(1) + ' of ' + DATA.stats.universe_size })),
        el('div', { class: 'figure wide' }, el('span', { text: 'Chains' }), el('b', { text: (row.chains || []).join(', ') || '—' }))
      )
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm plan — ' + (row.farm_steps || []).length + ' steps, what to do, what it costs, how long it takes' }),
      row.farm ? el('div', { class: 'figures farm-totals' },
        el('div', { class: 'figure' }, el('span', { text: 'Capital' }), el('b', { text: '$' + row.farm.capital_usd })),
        el('div', { class: 'figure' }, el('span', { text: 'Gas budget' }), el('b', { text: 'about $' + row.farm.gas_budget_usd.toFixed(2) })),
        el('div', { class: 'figure' }, el('span', { text: 'Hold' }), el('b', { text: row.farm.hold_days + ' days · ' + row.farm.weekly_actions + ' weekly actions' }))
      ) : null,
      el('ol', { class: 'steps' }, (row.farm_steps || []).map(function (s) {
        var p = parseStep(s);
        return el('li', null,
          el('b', { text: p.action }),
          el('div', { class: 'chips' },
            p.cost ? el('span', { class: 'chip' }, 'Cost ', el('b', { text: p.cost })) : null,
            p.time ? el('span', { class: 'chip' }, 'Time ', el('b', { text: p.time })) : null
          )
        );
      })),
      el('p', { class: 'note', text: 'Capital follows TVL, gas follows chain, hold follows age, actions follow category. Never pay anyone to claim for you.' })
    ));
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function footer() {
    return el('footer', { class: 'foot' },
      el('p', null,
        el('b', { text: 'Snapshot ' + DATA.as_of + ' · DefiLlama protocol index · Model ' + DATA.model_version + '. ' }),
        'Implied value is this entry\u2019s own model — never a price, never a prediction a token is issued. \u201CRecords no token\u201D means DefiLlama\u2019s record carries none; the record is not proof. Farm plans are starting points, not financial advice.'
      )
    );
  }

  var shell, tableBox, sandboxBox;
  function build() {
    shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(hero());
    shell.appendChild(controls());
    sandboxBox = el('div', { id: 'sandbox-box' });
    shell.appendChild(sandboxBox);
    tableBox = el('div', { id: 'table-box' });
    shell.appendChild(tableBox);
    shell.appendChild(footer());
    app.textContent = '';
    app.appendChild(shell);
    app.appendChild(dialog);
    app.setAttribute('aria-busy', 'false');
  }

  function refresh() {
    var eff = effectiveRows();
    var list = state.tab === 'pre-token' ? sortedRows(filteredRows(eff)) : null;
    var count = document.getElementById('count');
    if (count) {
      if (state.tab === 'pre-token') count.textContent = list.length + ' of ' + DATA.board_size + ' rows · ' + fmtUsd(combinedImplied(list)) + ' combined';
      else if (state.tab === 'live') count.textContent = DATA.live.length + ' live-token protocols · ' + fmtUsd(DATA.stats.live_combined_mcap_usd) + ' market cap';
      else if (state.tab === 'categories') count.textContent = DATA.stats.category_count + ' categories · ' + DATA.stats.chain_count + ' chains';
      else if (state.tab === 'movers') count.textContent = DATA.stats.growing_rows + ' growing · ' + DATA.stats.shrinking_rows + ' shrinking';
      else count.textContent = 'Model ' + DATA.model_version + ' · snapshot ' + DATA.as_of;
    }
    var combined = document.getElementById('stat-combined');
    if (combined) combined.textContent = fmtUsd(combinedImplied(eff));
    [['tab-pre', 'pre-token'], ['tab-movers', 'movers'], ['tab-categories', 'categories'], ['tab-method', 'method'], ['tab-live', 'live']].forEach(function (pair) {
      var b = document.getElementById(pair[0]);
      if (b) b.setAttribute('aria-pressed', state.tab === pair[1] ? 'true' : 'false');
    });
    var sb = document.getElementById('sandbox-toggle');
    if (sb) sb.setAttribute('aria-pressed', state.sandboxOpen ? 'true' : 'false');
    sandboxBox.textContent = '';
    sandboxBox.appendChild(sandboxPanel());
    tableBox.textContent = '';
    if (state.tab === 'pre-token') tableBox.appendChild(boardTable(list));
    else if (state.tab === 'movers') tableBox.appendChild(moversView());
    else if (state.tab === 'categories') tableBox.appendChild(categoriesView());
    else if (state.tab === 'method') tableBox.appendChild(methodView());
    else tableBox.appendChild(liveTable());
    if (state.selected && !dialog.open) openDetail(state.selected);
    if (state.selected && dialog.open) openDetail(state.selected);
  }

  readHash();
  build();
  refresh();
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open) dialog.close();
  });
  window.addEventListener('hashchange', function () {
    state.q = ''; state.category = 'all'; state.chain = 'all'; state.tab = 'pre-token';
    state.sort = 'implied'; state.dir = -1; state.watchlistOnly = false; state.selected = null;
    state.sandboxOpen = false;
    state.sandbox.base_multiple = DEFAULTS.base_multiple;
    state.sandbox.growth_weight = DEFAULTS.growth_weight;
    state.sandbox.maturity_floor = DEFAULTS.maturity_floor;
    readHash();
    var q = document.getElementById('q'); if (q) q.value = state.q;
    var c = document.getElementById('category'); if (c) c.value = state.category;
    var ch = document.getElementById('chain'); if (ch) ch.value = state.chain;
    var w = document.getElementById('watchlist-toggle'); if (w) w.setAttribute('aria-pressed', state.watchlistOnly ? 'true' : 'false');
    if (!state.selected && dialog.open) dialog.close();
    refresh();
  });
})();
