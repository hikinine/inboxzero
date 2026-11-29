'use strict';
// ------------------------------------------------------------------ utilidades
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const nf = new Intl.NumberFormat('pt-BR');
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const pct = (a, b) => b ? (100 * a / b).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : '—';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtCNPJ = c => c && c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : (c || '');
const fmtDate = d => d ? d.split('-').reverse().join('/') : '—';
const fmtCEP = c => c && c.length === 8 ? `${c.slice(0, 5)}-${c.slice(5)}` : (c || '');
const fmtTel = (ddd, t) => t ? `(${(ddd || '').trim()}) ${t.length > 8 ? t.slice(0, -4) + '-' + t.slice(-4) : t.slice(0, -4) + '-' + t.slice(-4)}` : null;
const compact = n => n == null ? '—' : n >= 1e6 ? (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : n >= 1e4 ? (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil' : nf.format(n);
const idade = d => { if (!d) return null; const y = (Date.now() - new Date(d)) / 31557600000; return y < 1 ? `${Math.round(y * 12)} meses` : `${y.toFixed(y < 10 ? 1 : 0).replace('.', ',')} anos`; };
let META = null;
const SIT = () => META?.situacoes || {};
const sitBadge = s => `<span class="badge s${s}">${esc(SIT()[s] || s || '—')}</span>`;
const PORTE = p => (META?.portes || {})[p] ?? '—';

async function api(path, params) {
  const qs = params ? '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)) : '';
  const r = await fetch(path.replace(/^\/api\//, '/api/x/') + qs);
  if (r.status === 401) { location.href = '/login?next=' + encodeURIComponent('/explorer' + location.hash); throw new Error('Faça login.'); }
  const j = await r.json().catch(() => ({ erro: `HTTP ${r.status}` }));
  if (!r.ok || j.erro) throw new Error(j.erro || `HTTP ${r.status}`);
  return j;
}
const errBox = e => `<div class="err">${esc(e.message || e)}</div>`;
function parseHash() {
  const h = location.hash.slice(1) || '/';
  const [path, qs] = h.split('?');
  return { parts: path.split('/').filter(Boolean), params: Object.fromEntries(new URLSearchParams(qs || '')) };
}
function go(path, params) {
  const qs = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString() : '';
  location.hash = path + (qs ? '?' + qs : '');
}

// tooltip
const tip = $('#tip');
document.addEventListener('mousemove', e => {
  const t = e.target.closest?.('[data-tip]');
  if (!t) { tip.hidden = true; return; }
  tip.textContent = t.dataset.tip; tip.hidden = false;
  tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 10) + 'px';
  tip.style.top = (e.clientY + 14) + 'px';
});

// ------------------------------------------------------------------ autocomplete com chips
function acField(el, { endpoint, extra, render, value, label, multi = true, onChange }) {
  const sel = [];
  el.innerHTML = `<div class="ac"><input type="text" placeholder="${esc(el.dataset.ph || 'digite para buscar…')}"><div class="ac-list" hidden></div></div><div class="chips"></div>`;
  const inp = $('input', el), list = $('.ac-list', el), chips = $('.chips', el);
  let timer, items = [], hi = -1;
  const draw = () => {
    chips.innerHTML = sel.map((s, i) => `<span class="chip" title="${esc(s.label)}"><span>${esc(s.label)}</span><button data-i="${i}" aria-label="remover">×</button></span>`).join('');
  };
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sel.splice(+b.dataset.i, 1); draw(); onChange?.(); } });
  const pick = it => {
    if (!multi) sel.length = 0;
    if (!sel.some(s => s.value === value(it))) sel.push({ value: value(it), label: label(it) });
    inp.value = ''; list.hidden = true; draw(); onChange?.();
  };
  inp.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const t = inp.value.trim();
      if (!t) { list.hidden = true; return; }
      try { items = await api(endpoint, { q: t, ...(extra?.() || {}) }); } catch { items = []; }
      hi = -1;
      list.innerHTML = items.length ? items.map((it, i) => `<div data-i="${i}">${render(it)}</div>`).join('') : '<div class="sub">nada encontrado</div>';
      list.hidden = false;
    }, 180);
  });
  inp.addEventListener('keydown', e => {
    const n = $$('div[data-i]', list);
    if (e.key === 'ArrowDown') { hi = Math.min(hi + 1, n.length - 1); }
    else if (e.key === 'ArrowUp') { hi = Math.max(hi - 1, 0); }
    else if (e.key === 'Enter' && hi >= 0) { e.preventDefault(); pick(items[hi]); return; }
    else return;
    e.preventDefault(); n.forEach((d, i) => d.classList.toggle('sel', i === hi));
  });
  list.addEventListener('mousedown', e => { const d = e.target.closest('div[data-i]'); if (d) { e.preventDefault(); pick(items[+d.dataset.i]); } });
  inp.addEventListener('blur', () => setTimeout(() => list.hidden = true, 150));
  return {
    get: () => sel.map(s => s.value),
    set: arr => { sel.length = 0; sel.push(...arr); draw(); },
    clear: () => { sel.length = 0; draw(); },
    labels: () => sel,
  };
}

// ------------------------------------------------------------------ gráficos
function hbars(data, { fmt = nf.format, color = 'var(--accent)', onClick, max } = {}) {
  if (!data?.length) return '<div class="sub">Sem dados.</div>';
  const m = max || Math.max(...data.map(d => d.n), 1);
  return `<div class="hbar">${data.map((d, i) => `
    <div class="lb ${onClick ? 'click' : ''}" data-i="${i}" data-tip="${esc(d.label)}">${esc(d.label)}</div>
    <div class="tr"><i style="width:${Math.max(100 * d.n / m, .5)}%;background:${d.color || color}"></i></div>
    <div class="vl">${fmt(d.n)}</div>`).join('')}</div>`;
}
function stack(parts) {
  const tot = parts.reduce((a, p) => a + p.n, 0) || 1;
  const cs = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)', 'var(--muted)'];
  return `<div class="stack">${parts.map((p, i) => `<i style="width:${100 * p.n / tot}%;background:${p.color || cs[i % cs.length]}" data-tip="${esc(p.label)}: ${nf.format(p.n)} (${pct(p.n, tot)})"></i>`).join('')}</div>
    <div class="legend">${parts.map((p, i) => `<span style="--c:${p.color || cs[i % cs.length]}">${esc(p.label)} · ${pct(p.n, tot)}</span>`).join('')}</div>`;
}
function columns(data, { h = 170, series = [{ key: 'n', color: 'var(--accent)', label: '' }], labelEvery } = {}) {
  if (!data?.length) return '<div class="sub">Sem dados.</div>';
  const W = 760, pad = 34, bw = (W - pad) / data.length;
  const max = Math.max(1, ...data.flatMap(d => series.map(s => d[s.key] || 0)));
  const every = labelEvery || Math.ceil(data.length / 12);
  const ticks = [0, .5, 1].map(f => Math.round(max * f));
  return `<div class="chart"><svg viewBox="0 0 ${W} ${h + 22}">
    ${ticks.map(t => { const y = h - (h - 8) * t / max; return `<line x1="${pad}" x2="${W}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${pad - 4}" y="${y + 3}" text-anchor="end">${compact(t)}</text>`; }).join('')}
    ${data.map((d, i) => {
      const x = pad + i * bw, sw = Math.max((bw - 2) / series.length, .6);
      return series.map((s, j) => { const v = d[s.key] || 0, bh = (h - 8) * v / max;
        return `<rect x="${x + 1 + j * sw}" y="${h - bh}" width="${sw}" height="${bh}" rx="${sw > 4 ? 1.5 : 0}" fill="${s.color}" data-tip="${esc(d.label)} · ${series.map(z => `${z.label ? z.label + ': ' : ''}${nf.format(d[z.key] || 0)}`).join(' · ')}"/>`; }).join('')
        + (i % every === 0 ? `<text x="${x + bw / 2}" y="${h + 15}" text-anchor="middle">${esc(d.short ?? d.label)}</text>` : '');
    }).join('')}
  </svg></div>${series.length > 1 ? `<div class="legend">${series.map(s => `<span style="--c:${s.color}">${s.label}</span>`).join('')}</div>` : ''}`;
}
function lines(data, series, { h = 180 } = {}) {
  if (!data?.length) return '<div class="sub">Sem dados.</div>';
  const W = 760, pad = 36, max = Math.max(1, ...data.flatMap(d => series.map(s => d[s.key] || 0)));
  const x = i => pad + (W - pad) * i / Math.max(data.length - 1, 1), y = v => h - (h - 8) * v / max;
  const every = Math.ceil(data.length / 10);
  return `<div class="chart"><svg viewBox="0 0 ${W} ${h + 22}">
    ${[0, .5, 1].map(f => { const t = Math.round(max * f); return `<line x1="${pad}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${pad - 4}" y="${y(t) + 3}" text-anchor="end">${compact(t)}</text>`; }).join('')}
    ${series.map(s => `<polyline fill="none" stroke="${s.color}" stroke-width="1.8" stroke-linejoin="round" points="${data.map((d, i) => `${x(i)},${y(d[s.key] || 0)}`).join(' ')}"/>`).join('')}
    ${data.map((d, i) => `<rect x="${x(i) - (W - pad) / data.length / 2}" y="0" width="${(W - pad) / data.length}" height="${h}" fill="transparent" data-tip="${esc(d.label)} · ${series.map(s => `${s.label}: ${nf.format(d[s.key] || 0)}`).join(' · ')}"/>`
      + (i % every === 0 ? `<text x="${x(i)}" y="${h + 15}" text-anchor="middle">${esc(d.short ?? d.label)}</text>` : '')).join('')}
  </svg></div><div class="legend">${series.map(s => `<span style="--c:${s.color}">${s.label}</span>`).join('')}</div>`;
}
const TILES = { RR: [2, 0], AP: [4, 0], AM: [1, 1], PA: [3, 1], MA: [4, 1], CE: [5, 1], RN: [6, 1], AC: [0, 2], RO: [1, 2], MT: [2, 2], TO: [3, 2], PI: [4, 2], PE: [5, 2], PB: [6, 2], MS: [2, 3], GO: [3, 3], DF: [4, 3], BA: [5, 3], AL: [6, 3], PR: [2, 4], SP: [3, 4], MG: [4, 4], ES: [5, 4], SE: [6, 4], SC: [2, 5], RJ: [4, 5], RS: [2, 6] };
function tileMap(counts, onClick) {
  const max = Math.max(1, ...Object.values(counts));
  const cells = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
    const uf = Object.keys(TILES).find(k => TILES[k][0] === c && TILES[k][1] === r);
    if (!uf) { cells.push('<span></span>'); continue; }
    const v = counts[uf] || 0, f = Math.sqrt(v / max);
    cells.push(`<div data-uf="${uf}" class="${f > .55 ? 'dark' : ''}" style="background:color-mix(in srgb, var(--accent) ${Math.round(8 + 92 * f)}%, var(--soft))" data-tip="${uf}: ${nf.format(v)}">${uf}<small>${compact(v)}</small></div>`);
  }
  setTimeout(() => $$('.tiles div[data-uf]').forEach(d => d.onclick = () => onClick?.(d.dataset.uf)));
  return `<div class="tiles">${cells.join('')}</div>`;
}

// ------------------------------------------------------------------ BUSCA
function viewBusca(params) {
  app.innerHTML = `
  <div class="hero">
    <input type="search" id="q" placeholder="Razão social, nome fantasia ou CNPJ (ex.: padaria bom pão, 00.000.000/0001-91)" value="${esc(params.q || '')}" autofocus>
    <button class="btn primary" id="go">Buscar</button>
  </div>
  <div class="layout">
    <aside class="card filters" id="filters">
      <div class="f"><label>Situação</label><div class="checks" id="sit">
        ${Object.entries(SIT()).map(([k, v]) => `<label><input type="checkbox" value="${k}">${v}</label>`).join('')}</div></div>
      <div class="f"><label>UF</label><div class="checks" id="uf">${META.ufs.map(u => `<label><input type="checkbox" value="${u}">${u}</label>`).join('')}</div></div>
      <div class="f"><label>Município</label><div id="mun" data-ph="ex.: Salvador"></div></div>
      <div class="f"><label>Atividade (CNAE)</label><div id="cnae" data-ph="código ou descrição"></div>
        <div class="checks" style="margin-top:6px"><label><input type="checkbox" id="cnae_sec">incluir secundárias</label></div></div>
      <div class="f"><label>Divisão CNAE</label><div id="div" data-ph="ex.: restaurantes, 56"></div></div>
      <div class="f"><label>Natureza jurídica</label><div id="nat" data-ph="ex.: limitada, 2062"></div></div>
      <div class="f"><label>Porte</label><div class="checks" id="porte">${Object.entries(META.portes).map(([k, v]) => `<label><input type="checkbox" value="${k}">${v}</label>`).join('')}</div></div>
      <div class="f row2">
        <div><label>MEI</label><select id="mei"><option value="">todos</option><option value="S">só MEI</option><option value="N">sem MEI</option></select></div>
        <div><label>Simples</label><select id="simples"><option value="">todos</option><option value="S">optante</option><option value="N">não optante</option></select></div>
      </div>
      <div class="f"><label>Tipo</label><select id="matriz"><option value="">matriz e filiais</option><option value="1">só matrizes</option><option value="2">só filiais</option></select></div>
      <div class="f"><label>Abertura</label><div class="row2"><input type="date" id="ab_de"><input type="date" id="ab_ate"></div></div>
      <div class="f"><label>Capital social (R$)</label><div class="row2"><input type="number" id="cap_min" placeholder="mín"><input type="number" id="cap_max" placeholder="máx"></div></div>
      <div class="f row2"><div><label>Bairro</label><input type="text" id="bairro"></div><div><label>CEP (prefixo)</label><input type="text" id="cep" placeholder="40000"></div></div>
      <div class="f"><div class="checks"><label><input type="checkbox" id="com_email">com e-mail</label><label><input type="checkbox" id="com_tel">com telefone</label></div></div>
      <div class="row2"><button class="btn" id="limpar">Limpar</button><button class="btn primary" id="aplicar">Aplicar</button></div>
    </aside>
    <section>
      <div class="toolbar"><span class="sub" id="count"></span>
        <select id="ordem" class="btn sm"><option value="">ordem: automática</option><option value="relevancia">relevância</option><option value="abertura_desc">abertura (recentes)</option><option value="abertura_asc">abertura (antigas)</option><option value="capital_desc">maior capital</option><option value="nome">nome</option></select>
        <a class="btn sm" id="csv" href="#" title="1 crédito por linha, até 5.000 linhas">Exportar CSV (1 crédito/linha)</a>
        <a class="btn sm" id="toAnalise" href="#">Analisar recorte</a>
      </div>
      <div id="res"></div>
    </section>
  </div>`;
  const mun = acField($('#mun'), { endpoint: '/api/ac/municipio', extra: () => ({ uf: checked('#uf').length === 1 ? checked('#uf')[0] : '' }),
    render: m => `${esc(m.nome)} <small>${m.uf || ''}</small>`, value: m => m.codigo, label: m => `${m.nome}/${m.uf || ''}` });
  const cnae = acField($('#cnae'), { endpoint: '/api/ac/cnae', render: c => `<b class="mono">${String(c.codigo).padStart(7, '0')}</b> ${esc(c.descricao)}`, value: c => c.codigo, label: c => `${String(c.codigo).padStart(7, '0')} ${c.descricao}` });
  const div = acField($('#div'), { endpoint: '/api/ac/divisao', render: d => `<b class="mono">${d.codigo}</b> ${esc(d.descricao)} <small>seção ${d.secao}</small>`, value: d => d.codigo, label: d => `${d.codigo} ${d.descricao}` });
  const nat = acField($('#nat'), { endpoint: '/api/ac/natureza', render: n => `<b class="mono">${n.codigo}</b> ${esc(n.descricao)}`, value: n => n.codigo, label: n => `${n.codigo} ${n.descricao}` });
  function checked(sel) { return $$(sel + ' input:checked').map(i => i.value); }
  function setChecks(sel, vals) { $$(sel + ' input').forEach(i => i.checked = vals.includes(i.value)); }
  // estado a partir da URL (chips guardam rótulos em _l_*)
  setChecks('#sit', (params.situacao ?? '2').split(','));
  setChecks('#uf', (params.uf || '').split(','));
  setChecks('#porte', (params.porte || '').split(','));
  const restore = (field, key) => { if (params[key]) { const vs = params[key].split(','), ls = (params['_l_' + key] || '').split('|'); field.set(vs.map((v, i) => ({ value: isNaN(+v) ? v : +v, label: ls[i] || v }))); } };
  restore(mun, 'municipio'); restore(cnae, 'cnae'); restore(div, 'divisao'); restore(nat, 'natureza');
  $('#cnae_sec').checked = params.cnae_sec === '1';
  for (const [id, k] of [['mei', 'mei'], ['simples', 'simples'], ['matriz', 'matriz'], ['ab_de', 'abertura_de'], ['ab_ate', 'abertura_ate'], ['cap_min', 'capital_min'], ['cap_max', 'capital_max'], ['bairro', 'bairro'], ['cep', 'cep'], ['ordem', 'ordem']]) $('#' + id).value = params[k] || '';
  $('#com_email').checked = params.com_email === '1'; $('#com_tel').checked = params.com_telefone === '1';

  const collect = (page = 1) => {
    const p = {
      q: $('#q').value.trim(), situacao: checked('#sit').join(',') || 'todas', uf: checked('#uf').join(','),
      municipio: mun.get().join(','), cnae: cnae.get().join(','), cnae_sec: $('#cnae_sec').checked ? '1' : '',
      divisao: div.get().join(','), natureza: nat.get().join(','), porte: checked('#porte').join(','),
      mei: $('#mei').value, simples: $('#simples').value, matriz: $('#matriz').value,
      abertura_de: $('#ab_de').value, abertura_ate: $('#ab_ate').value, capital_min: $('#cap_min').value, capital_max: $('#cap_max').value,
      bairro: $('#bairro').value.trim(), cep: $('#cep').value.trim(), com_email: $('#com_email').checked ? '1' : '', com_telefone: $('#com_tel').checked ? '1' : '',
      ordem: $('#ordem').value, page: page > 1 ? page : '',
    };
    for (const [k, f] of [['municipio', mun], ['cnae', cnae], ['divisao', div], ['natureza', nat]]) if (f.get().length) p['_l_' + k] = f.labels().map(s => s.label).join('|');
    return p;
  };
  const submit = (page) => go('/', collect(page));
  $('#go').onclick = () => submit(); $('#aplicar').onclick = () => submit();
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  $('#ordem').onchange = () => submit();
  $('#limpar').onclick = () => go('/', { q: $('#q').value.trim() });

  const p = { ...params };
  const apiParams = Object.fromEntries(Object.entries(p).filter(([k]) => !k.startsWith('_l_')));
  $('#csv').href = '/api/x/export.csv?' + new URLSearchParams(apiParams);
  $('#toAnalise').onclick = e => { e.preventDefault(); go('/analise', { uf: (p.uf || '').split(',').length === 1 ? p.uf : '', municipio: (p.municipio || '').split(',')[0], cnae: (p.cnae || '').split(',')[0], divisao: (p.divisao || '').split(',')[0] }); };
  const hasQuery = Object.keys(apiParams).some(k => !['situacao', 'ordem', 'page'].includes(k) && apiParams[k]);
  if (!hasQuery) {
    $('#res').innerHTML = `<div class="card empty">Busque por nome ou CNPJ, ou combine filtros (ex.: <a href="#/?uf=BA&_l_divisao=56%20Alimenta%C3%A7%C3%A3o&divisao=56&situacao=2">restaurantes ativos na Bahia</a>).<br><br>
      ${META.totais ? `Base com <b>${nf.format(META.totais.estabelecimentos)}</b> estabelecimentos, <b>${nf.format(META.totais.ativos)}</b> ativos, <b>${nf.format(META.totais.socios)}</b> vínculos de sócios.` : ''}</div>`;
    $('#count').textContent = ''; return;
  }
  // CNPJ completo digitado: vai direto para a ficha
  const d = (p.q || '').replace(/\D/g, '');
  if (d.length === 14 && d.length === (p.q || '').replace(/[\s./-]/g, '').length) { go('/cnpj/' + d); return; }
  $('#res').innerHTML = '<div class="card loading">Buscando…</div>';
  api('/api/busca', apiParams).then(r => {
    $('#count').innerHTML = `${r.total_mais ? 'mais de ' : ''}<b>${nf.format(r.total)}</b> estabelecimento${r.total === 1 ? '' : 's'} · ${nf.format(r.ms)} ms`;
    if (!r.rows.length) { $('#res').innerHTML = '<div class="card empty">Nada encontrado com esses critérios.</div>'; return; }
    const pages = Math.ceil(r.total / r.per_page);
    $('#res').innerHTML = `<div class="card" style="padding:0"><div class="tw"><table class="t"><thead><tr>
      <th>Empresa</th><th>CNPJ</th><th>Situação</th><th>Atividade</th><th>Local</th><th class="n">Abertura</th><th class="n">Capital</th></tr></thead><tbody>
      ${r.rows.map(x => `<tr>
        <td><a class="name" href="#/cnpj/${x.cnpj}">${esc(x.razao_social)}</a>${x.nome_fantasia ? `<div class="name2">${esc(x.nome_fantasia)}</div>` : ''}
          <div>${x.matriz_filial === 2 ? '<span class="badge">filial</span> ' : ''}${x.opcao_mei === 'S' ? '<span class="badge acc">MEI</span> ' : x.opcao_simples === 'S' ? '<span class="badge acc">Simples</span> ' : ''}</div></td>
        <td class="mono nowrap">${fmtCNPJ(x.cnpj)}</td><td>${sitBadge(x.situacao_cadastral)}</td>
        <td style="max-width:260px"><span class="mono">${x.cnae_fiscal_principal ?? ''}</span><div class="name2">${esc(x.cnae_descricao || '')}</div></td>
        <td class="nowrap">${esc(x.municipio_nome || '')}/${esc(x.uf || '')}${x.bairro ? `<div class="name2">${esc(x.bairro)}</div>` : ''}</td>
        <td class="n">${fmtDate(x.data_inicio_atividade)}</td><td class="n">${x.capital_social != null ? brl.format(x.capital_social) : '—'}</td></tr>`).join('')}
      </tbody></table></div></div>
      <div class="pager">${r.page > 1 ? `<button class="btn sm" data-p="${r.page - 1}">‹ anterior</button>` : ''}
        <span class="sub">página ${r.page} de ${nf.format(pages)}${r.total_mais ? '+' : ''}</span>
        ${r.page < pages ? `<button class="btn sm" data-p="${r.page + 1}">próxima ›</button>` : ''}</div>`;
    $$('.pager button').forEach(b => b.onclick = () => submit(+b.dataset.p));
  }).catch(e => { $('#res').innerHTML = errBox(e); $('#count').textContent = ''; });
}

// ------------------------------------------------------------------ FICHA DA EMPRESA
async function viewEmpresa(cnpj, params) {
  app.innerHTML = '<div class="loading">Carregando ficha…</div>';
  let d;
  try { d = await api('/api/cnpj/' + cnpj); } catch (e) { app.innerHTML = errBox(e); return; }
  const e = d.estabelecimento, emp = d.empresa || {}, si = d.simples || {};
  const tel = [fmtTel(e.ddd_1, e.telefone_1), fmtTel(e.ddd_2, e.telefone_2)].filter(Boolean);
  const end = [e.tipo_logradouro, e.logradouro].filter(Boolean).join(' ') + (e.numero ? `, ${e.numero}` : '') + (e.complemento ? ` — ${e.complemento}` : '');
  const endFull = `${end}, ${e.bairro || ''}, ${e.municipio_nome || ''} - ${e.uf || ''}, ${fmtCEP(e.cep)}`;
  const tab = params.tab || 'resumo';
  const sv = d.sancoes?.vigentes || 0, dv = d.divida_ativa?.resumo;
  const tabs = [['resumo', 'Resumo'], ['compliance', 'Sanções e dívida', d.sancoes || d.divida_ativa ? sv + (dv ? dv.inscricoes : 0) : null], ['socios', 'Sócios', d.socios.length], ['filiais', 'Estabelecimentos', d.filiais_total], ['participacoes', 'Participações', d.participacoes.length], ['relacionadas', 'Empresas relacionadas'], ['rede', 'Rede'], ['json', 'Dados brutos']];
  app.innerHTML = `
  <div class="head">
    <div style="min-width:0;flex:1 1 480px">
      <h1>${esc(emp.razao_social || '')}</h1>
      ${e.nome_fantasia ? `<div class="sub" style="font-size:15px">${esc(e.nome_fantasia)}</div>` : ''}
      <div class="ids"><span class="mono" style="font-size:15px">${fmtCNPJ(e.cnpj)}</span>${sitBadge(e.situacao_cadastral)}
        <span class="badge">${e.matriz_filial === 1 ? 'Matriz' : 'Filial'}</span>
        ${si.opcao_mei === 'S' ? '<span class="badge acc">MEI</span>' : si.opcao_simples === 'S' ? '<span class="badge acc">Simples Nacional</span>' : ''}
        ${sv ? `<a class="badge s8" href="#/cnpj/${e.cnpj}?tab=compliance">${sv} sanç${sv > 1 ? 'ões' : 'ão'} vigente${sv > 1 ? 's' : ''}</a>` : ''}
        ${dv ? `<a class="badge s3" href="#/cnpj/${e.cnpj}?tab=compliance">Dívida Ativa ${brl.format(dv.valor_total)}</a>` : ''}
        ${e.data_inicio_atividade ? `<span class="sub">aberta há ${idade(e.data_inicio_atividade)}</span>` : ''}</div>
    </div>
    <div class="actions">
      <button class="btn sm" id="copy">Copiar CNPJ</button>
      <a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endFull)}">Ver no mapa</a>
      <a class="btn sm" href="#/?q=${e.cnpj_basico}&situacao=todas">Todos os estabelecimentos</a>
    </div>
  </div>
  <div class="tabs">${tabs.map(([k, l, c]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}${c != null ? `<span class="c">${nf.format(c)}</span>` : ''}</button>`).join('')}</div>
  <div id="tab"></div>`;
  $('#copy').onclick = () => navigator.clipboard?.writeText(e.cnpj).then(() => $('#copy').textContent = 'Copiado!');
  $$('.tabs button').forEach(b => b.onclick = () => go('/cnpj/' + e.cnpj, { tab: b.dataset.tab }));
  const T = $('#tab');
  if (tab === 'resumo') {
    const atv = d.atividades;
    const tl = [
      [e.data_inicio_atividade, 'Início das atividades'],
      [e.data_situacao_cadastral, `Situação: ${SIT()[e.situacao_cadastral] || ''}${e.motivo_descricao && e.motivo_situacao_cadastral ? ` (${e.motivo_descricao})` : ''}`],
      [si.data_opcao_simples, 'Optou pelo Simples Nacional'], [si.data_exclusao_simples, 'Excluída do Simples Nacional'],
      [si.data_opcao_mei, 'Virou MEI'], [si.data_exclusao_mei, 'Deixou de ser MEI'],
      [e.data_situacao_especial, `Situação especial: ${e.situacao_especial || ''}`],
    ].filter(x => x[0]).sort((a, b) => a[0].localeCompare(b[0]));
    T.innerHTML = `<div class="grid g2">
      <div class="card"><h2>Cadastro</h2><dl class="kv">
        <dt>Razão social</dt><dd>${esc(emp.razao_social)}</dd>
        <dt>Nome fantasia</dt><dd>${esc(e.nome_fantasia || '—')}</dd>
        <dt>Natureza jurídica</dt><dd>${emp.natureza_juridica ?? ''} — ${esc(emp.natureza_descricao || '')}</dd>
        <dt>Porte</dt><dd>${PORTE(emp.porte)}</dd>
        <dt>Capital social</dt><dd>${emp.capital_social != null ? brl.format(emp.capital_social) : '—'}</dd>
        <dt>Abertura</dt><dd>${fmtDate(e.data_inicio_atividade)}</dd>
        <dt>Situação</dt><dd>${sitBadge(e.situacao_cadastral)} desde ${fmtDate(e.data_situacao_cadastral)}${e.motivo_situacao_cadastral ? `<div class="sub">${esc(e.motivo_descricao || '')}</div>` : ''}</dd>
        <dt>Responsável</dt><dd>${esc(emp.qualificacao_responsavel_descricao || '—')}</dd>
        ${emp.ente_federativo ? `<dt>Ente federativo</dt><dd>${esc(emp.ente_federativo)}</dd>` : ''}
        <dt>Simples Nacional</dt><dd>${si.opcao_simples === 'S' ? 'Optante' : 'Não optante'}${si.data_opcao_simples ? ` desde ${fmtDate(si.data_opcao_simples)}` : ''}</dd>
        <dt>MEI</dt><dd>${si.opcao_mei === 'S' ? 'Sim' : 'Não'}${si.data_opcao_mei ? ` desde ${fmtDate(si.data_opcao_mei)}` : ''}</dd>
      </dl></div>
      <div class="card"><h2>Endereço e contato</h2><dl class="kv">
        <dt>Endereço</dt><dd>${esc(end || '—')}</dd><dt>Bairro</dt><dd>${esc(e.bairro || '—')}</dd>
        <dt>Município</dt><dd>${e.municipio ? `<a href="#/analise?municipio=${e.municipio}&_l=${encodeURIComponent(e.municipio_nome + '/' + e.uf)}">${esc(e.municipio_nome)}</a>` : '—'} / ${esc(e.uf || '')}</dd>
        <dt>CEP</dt><dd><a href="#/?cep=${e.cep || ''}&situacao=2">${fmtCEP(e.cep)}</a></dd>
        ${e.nome_cidade_exterior ? `<dt>Exterior</dt><dd>${esc(e.nome_cidade_exterior)} (${esc(e.pais_descricao || '')})</dd>` : ''}
        <dt>Telefone</dt><dd>${tel.length ? tel.map(esc).join('<br>') : '—'}</dd>
        ${e.fax ? `<dt>Fax</dt><dd>${esc(fmtTel(e.ddd_fax, e.fax))}</dd>` : ''}
        <dt>E-mail</dt><dd>${e.email ? `<a href="mailto:${esc(e.email)}">${esc(e.email)}</a>` : '—'}</dd>
      </dl></div>
      <div class="card"><h2>Atividades (${atv.length})</h2>
        ${atv.map((a, i) => `<div style="margin-bottom:9px"><span class="badge ${i === 0 ? 'acc' : ''}">${i === 0 ? 'principal' : 'secundária'}</span>
          <a class="mono" href="#/?cnae=${a.codigo}&_l_cnae=${encodeURIComponent(a.codigo + ' ' + a.descricao)}&uf=${e.uf}">${String(a.codigo).padStart(7, '0')}</a> ${esc(a.descricao)}
          ${a.divisao ? `<div class="name2">${esc(a.secao)} ${esc(a.secao_desc || '')} › ${esc(a.divisao)} ${esc(a.divisao_desc || '')}</div>` : ''}</div>`).join('')}</div>
      <div class="card"><h2>Linha do tempo</h2><div class="timeline">${tl.map(([dt, t]) => `<div><b>${fmtDate(dt)}</b>${esc(t)}</div>`).join('') || '<span class="sub">—</span>'}</div>
        <h2 style="margin-top:18px">Quadro societário</h2>
        ${d.socios.length ? d.socios.slice(0, 6).map(s => `<div style="margin-bottom:6px">${socioLink(s)} <span class="name2">· ${esc(s.qualificacao_descricao || '')}</span></div>`).join('') + (d.socios.length > 6 ? `<a href="#/cnpj/${e.cnpj}?tab=socios">ver todos (${d.socios.length})</a>` : '') : '<span class="sub">Sem sócios informados (comum em MEI e empresário individual).</span>'}
      </div></div>`;
  } else if (tab === 'compliance') {
    const S = d.sancoes, D = d.divida_ativa;
    const sist = { SIDA: 'Não previdenciária', PREV: 'Previdenciária', FGTS: 'FGTS' };
    T.innerHTML = `<div class="card"><h2>Sanções (CGU)</h2>
      ${!S ? '<span class="sub">Base de sanções indisponível.</span>' : !S.itens.length ? '<span class="sub">Nenhuma sanção da empresa no CEIS, CNEP, CEPIM ou em acordos de leniência.</span>' : `<div class="tw"><table class="t"><thead><tr><th>Cadastro</th><th>Categoria</th><th>Órgão</th><th class="n">Início</th><th class="n">Fim</th><th class="n">Multa</th><th></th></tr></thead><tbody>
        ${S.itens.map(x => `<tr><td><b>${esc(x.cadastro)}</b>${x.cnpj && x.cnpj !== e.cnpj ? `<div class="name2 mono">${fmtCNPJ(x.cnpj)}</div>` : ''}</td><td>${esc(x.categoria || '')}${x.situacao ? `<div class="name2">${esc(x.situacao)}</div>` : ''}</td>
          <td>${esc(x.orgao || '')}<div class="name2">${esc([x.esfera, x.uf_orgao].filter(Boolean).join(' · '))}</div></td><td class="n">${fmtDate(x.data_inicio)}</td><td class="n">${fmtDate(x.data_fim) || '—'}</td>
          <td class="n">${x.valor_multa != null ? brl.format(x.valor_multa) : '—'}</td><td>${x.vigente ? '<span class="badge s8">vigente</span>' : '<span class="badge">encerrada</span>'}</td></tr>`).join('')}</tbody></table></div>`}
      <p class="sub">Fonte: ${esc(S?.fonte || 'CGU')}${S?.atualizado_em?.versao ? ` · arquivos ${esc(S.atualizado_em.versao)}` : ''}. Vale para a empresa toda (raiz ${e.cnpj_basico}).</p></div>
      <div class="card" style="margin-top:14px"><h2>Dívida Ativa da União (PGFN)</h2>
      ${!D ? '<span class="sub">Base da Dívida Ativa indisponível.</span>' : !D.tem_divida ? '<span class="sub">Nenhuma inscrição em Dívida Ativa da União.</span>' : `<dl class="kv">
        <dt>Total</dt><dd><b>${brl.format(D.resumo.valor_total)}</b> em ${nf.format(D.resumo.inscricoes)} inscriç${D.resumo.inscricoes > 1 ? 'ões' : 'ão'}</dd>
        <dt>Ajuizado</dt><dd>${brl.format(D.resumo.valor_ajuizado || 0)}</dd>
        <dt>Por tipo</dt><dd>Não previdenciária ${brl.format(D.resumo.valor_nao_previdenciario || 0)} · Previdenciária ${brl.format(D.resumo.valor_previdenciario || 0)} · FGTS ${brl.format(D.resumo.valor_fgts || 0)}</dd>
        <dt>Período</dt><dd>${fmtDate(D.resumo.primeira_inscricao)} a ${fmtDate(D.resumo.ultima_inscricao)}</dd></dl>
        <div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>Inscrição</th><th>Tipo</th><th>Receita</th><th>Situação</th><th class="n">Inscrita em</th><th class="n">Valor</th></tr></thead><tbody>
        ${D.inscricoes.map(x => `<tr><td class="mono">${esc(x.numero_inscricao)}${x.cnpj !== e.cnpj ? `<div class="name2">${fmtCNPJ(x.cnpj)}</div>` : ''}</td><td>${sist[x.sistema] || x.sistema}<div class="name2">${esc(x.tipo_devedor || '')}</div></td>
          <td>${esc(x.receita || '')}</td><td>${esc(x.situacao || '')}${x.ajuizado ? ' <span class="badge s3">ajuizada</span>' : ''}</td><td class="n">${fmtDate(x.data_inscricao)}</td><td class="n">${brl.format(x.valor || 0)}</td></tr>`).join('')}</tbody></table></div>
        ${D.inscricoes_omitidas ? `<p class="sub">Mostrando as ${D.inscricoes.length} maiores; outras ${nf.format(D.inscricoes_omitidas)} na API.</p>` : ''}`}
      <p class="sub">Fonte: ${esc(D?.fonte || 'PGFN')}${D?.referencia?.versao ? ` · ${esc(D.referencia.versao.replace('_trimestre_', ', trimestre '))}` : ''}. Inclui inscrições em que a empresa é corresponsável.</p></div>`;
  } else if (tab === 'socios') {
    T.innerHTML = d.socios.length ? `<div class="card" style="padding:0"><div class="tw"><table class="t"><thead><tr><th>Sócio</th><th>Documento</th><th>Qualificação</th><th>Faixa etária</th><th class="n">Entrada</th><th>Representante</th><th class="n">Empresas</th></tr></thead><tbody>
      ${d.socios.map(s => `<tr><td>${socioLink(s)}<div class="name2">${esc(META.tipos_socio[s.identificador_socio] || '')}${s.pais_descricao && s.pais !== 105 ? ' · ' + esc(s.pais_descricao) : ''}</div></td>
        <td class="mono">${s.identificador_socio === 1 && s.cnpj_cpf_socio?.length === 14 ? `<a href="#/cnpj/${s.cnpj_cpf_socio}">${fmtCNPJ(s.cnpj_cpf_socio)}</a>` : esc(s.cnpj_cpf_socio || '—')}</td>
        <td>${esc(s.qualificacao_descricao || '')}</td><td>${esc(META.faixas[s.faixa_etaria] || '—')}</td><td class="n">${fmtDate(s.data_entrada_sociedade)}</td>
        <td>${s.nome_representante ? esc(s.nome_representante) + `<div class="name2">${esc(s.qualificacao_representante_descricao || '')}</div>` : '—'}</td>
        <td class="n">${s.participacoes > 1 ? `<a href="#/socio?${new URLSearchParams({ nome: s.nome_socio, doc: s.cnpj_cpf_socio || '' })}">${nf.format(s.participacoes)}</a>` : nf.format(s.participacoes)}</td></tr>`).join('')}</tbody></table></div></div>
      <p class="sub">O CPF vem mascarado pela Receita (só os 6 dígitos do meio). "Empresas" conta vínculos com o mesmo nome e mesmo documento mascarado.</p>`
      : '<div class="card empty">Sem sócios informados.</div>';
  } else if (tab === 'filiais') {
    T.innerHTML = `<div class="card" style="padding:0"><div class="tw"><table class="t"><thead><tr><th>CNPJ</th><th>Tipo</th><th>Nome fantasia</th><th>Situação</th><th>Local</th><th>CNAE</th><th class="n">Abertura</th></tr></thead><tbody>
      ${d.filiais.map(f => `<tr><td class="mono nowrap"><a href="#/cnpj/${f.cnpj}">${fmtCNPJ(f.cnpj)}</a></td><td>${f.matriz_filial === 1 ? 'Matriz' : 'Filial'}</td><td>${esc(f.nome_fantasia || '—')}</td><td>${sitBadge(f.situacao_cadastral)}</td>
        <td>${esc(f.municipio_nome || '')}/${esc(f.uf || '')}<div class="name2">${esc(f.bairro || '')}</div></td><td class="mono" data-tip="${esc(f.cnae_descricao || '')}">${f.cnae_fiscal_principal ?? ''}</td><td class="n">${fmtDate(f.data_inicio_atividade)}</td></tr>`).join('')}
      </tbody></table></div></div>${d.filiais_total > d.filiais.length ? `<p class="sub">Mostrando ${d.filiais.length} de ${nf.format(d.filiais_total)}. <a href="#/?q=${e.cnpj_basico}&situacao=todas">Ver todos na busca</a>.</p>` : ''}`;
  } else if (tab === 'participacoes') {
    T.innerHTML = d.participacoes.length ? `<div class="card" style="padding:0"><div class="tw"><table class="t"><thead><tr><th>Empresa investida</th><th>CNPJ</th><th>Situação</th><th>Qualificação</th><th class="n">Desde</th></tr></thead><tbody>
      ${d.participacoes.map(p => `<tr><td><a class="name" href="#/cnpj/${p.cnpj}">${esc(p.razao_social)}</a></td><td class="mono">${fmtCNPJ(p.cnpj)}</td><td>${sitBadge(p.situacao_cadastral)}</td><td>${esc(p.qualificacao || '')}</td><td class="n">${fmtDate(p.data_entrada_sociedade)}</td></tr>`).join('')}
      </tbody></table></div></div>` : '<div class="card empty">Esta empresa não aparece como sócia de outras.</div>';
  } else if (tab === 'relacionadas') {
    T.innerHTML = '<div class="card loading">Procurando outras empresas dos mesmos sócios…</div>';
    try {
      const rel = await api('/api/relacionadas', { basico: e.cnpj_basico });
      if (!rel.length) { T.innerHTML = '<div class="card empty">Nenhum sócio desta empresa aparece em outras empresas.</div>'; return; }
      const by = {};
      rel.forEach(r => (by[r.nome_socio + '|' + (r.cnpj_cpf_socio || '')] ||= []).push(r));
      T.innerHTML = Object.entries(by).map(([k, rs]) => `<div class="card mt"><h3>${socioLink(rs[0])} <span class="sub">· ${rs.length}${rs.length >= 40 ? '+' : ''} outra${rs.length > 1 ? 's' : ''}</span></h3>
        <div class="tw"><table class="t"><tbody>${rs.map(r => `<tr><td><a class="name" href="#/cnpj/${r.cnpj}">${esc(r.razao_social)}</a></td><td class="mono nowrap">${fmtCNPJ(r.cnpj)}</td><td>${sitBadge(r.situacao_cadastral)}</td><td>${esc(r.qualificacao || '')}</td></tr>`).join('')}</tbody></table></div></div>`).join('');
    } catch (err) { T.innerHTML = errBox(err); }
  } else if (tab === 'rede') {
    T.innerHTML = `<p class="sub">Empresa ao centro, sócios em volta e as outras empresas desses sócios. Clique numa empresa para expandir a rede dela; clique duas vezes para abrir a ficha.</p><svg id="graph"></svg>`;
    rede(e.cnpj_basico);
  } else {
    T.innerHTML = `<div class="card"><pre class="mono" style="white-space:pre-wrap;margin:0">${esc(JSON.stringify(d, null, 2))}</pre></div>`;
  }
}
function socioLink(s) {
  if (s.identificador_socio === 1 && s.cnpj_cpf_socio?.length === 14) return `<a class="name" href="#/cnpj/${s.cnpj_cpf_socio}">${esc(s.nome_socio)}</a>`;
  return `<a class="name" href="#/socio?${new URLSearchParams({ nome: s.nome_socio, doc: s.cnpj_cpf_socio || '' })}">${esc(s.nome_socio)}</a>`;
}

// ------------------------------------------------------------------ REDE (d3)
async function rede(basico) {
  if (!window.d3) { await new Promise(r => setTimeout(r, 400)); if (!window.d3) { $('#graph').outerHTML = errBox('Não consegui carregar a biblioteca d3.'); return; } }
  const svg = d3.select('#graph'), W = $('#graph').clientWidth, H = 640;
  svg.attr('viewBox', [0, 0, W, H]);
  const g = svg.append('g');
  svg.call(d3.zoom().scaleExtent([.2, 4]).on('zoom', ev => g.attr('transform', ev.transform)));
  const nodes = new Map(), links = [], seen = new Set();
  const sim = d3.forceSimulation().force('link', d3.forceLink().id(d => d.id).distance(70))
    .force('charge', d3.forceManyBody().strength(-260)).force('center', d3.forceCenter(W / 2, H / 2)).force('collide', d3.forceCollide(22));
  let linkSel = g.append('g').selectAll('line'), nodeSel = g.append('g').selectAll('g');
  async function expand(b) {
    if (seen.has(b)) return; seen.add(b);
    let r; try { r = await api('/api/rede', { basico: b }); } catch (err) { return; }
    r.nodes.forEach(n => { if (!nodes.has(n.id)) nodes.set(n.id, { ...n, x: W / 2 + Math.random() * 40, y: H / 2 + Math.random() * 40 }); });
    r.edges.forEach(l => { const k = l.source + '>' + l.target; if (!links.some(x => x.k === k)) links.push({ ...l, k }); });
    draw();
  }
  function draw() {
    const ns = [...nodes.values()];
    linkSel = linkSel.data(links, d => d.k).join('line');
    nodeSel = nodeSel.data(ns, d => d.id).join(enter => {
      const n = enter.append('g').style('cursor', 'pointer').call(d3.drag()
        .on('start', (ev, d) => { if (!ev.active) sim.alphaTarget(.3).restart(); d.fx = d.x; d.fy = d.y; })
        .on('drag', (ev, d) => { d.fx = ev.x; d.fy = ev.y; })
        .on('end', (ev, d) => { if (!ev.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }));
      n.append('circle');
      n.append('text').attr('dy', 22).attr('text-anchor', 'middle');
      n.append('title');
      n.on('click', (ev, d) => { if (d.tipo === 'empresa') expand(d.basico); else go('/socio', { nome: d.label, doc: d.doc || '' }); })
        .on('dblclick', (ev, d) => { if (d.tipo === 'empresa') go('/cnpj/' + d.basico); });
      return n;
    });
    nodeSel.select('circle').attr('r', d => d.raiz ? 14 : d.tipo === 'empresa' ? 9 : 7)
      .attr('fill', d => d.raiz ? 'var(--c5)' : d.tipo === 'empresa' ? (seen.has(d.basico) ? 'var(--c1)' : 'var(--c2)') : 'var(--c3)')
      .attr('stroke', 'var(--panel)').attr('stroke-width', 2);
    nodeSel.select('text').text(d => d.label.length > 28 ? d.label.slice(0, 27) + '…' : d.label);
    nodeSel.select('title').text(d => d.label + (d.tipo === 'empresa' ? ' (clique: expandir · duplo clique: abrir)' : ''));
    sim.nodes(ns).on('tick', () => {
      linkSel.attr('x1', d => d.source.x).attr('y1', d => d.source.y).attr('x2', d => d.target.x).attr('y2', d => d.target.y);
      nodeSel.attr('transform', d => `translate(${d.x},${d.y})`);
    });
    sim.force('link').links(links); sim.alpha(.8).restart();
  }
  svg.append('g').attr('transform', 'translate(12,18)').html(`
    <circle r="6" fill="var(--c5)"/><text x="10" y="4">empresa consultada</text>
    <circle r="6" cy="18" fill="var(--c2)"/><text x="10" y="22">empresa (clique para expandir)</text>
    <circle r="6" cy="36" fill="var(--c3)"/><text x="10" y="40">sócio pessoa física</text>`);
  expand(basico);
}

// ------------------------------------------------------------------ SÓCIOS
function viewSocios(params) {
  app.innerHTML = `<h1>Sócios</h1><p class="sub">Busque pessoas e empresas que aparecem em quadros societários. Aceita nome, os 6 dígitos do meio do CPF ou um CNPJ.</p>
    <div class="hero"><input type="search" id="q" placeholder="Nome do sócio (ex.: maria silva santos)" value="${esc(params.q || '')}" autofocus>
      <select id="tipo" class="btn"><option value="">todos os tipos</option><option value="2">pessoa física</option><option value="1">pessoa jurídica</option><option value="3">estrangeiro</option></select>
      <button class="btn primary" id="go">Buscar</button></div><div id="res"></div>`;
  $('#tipo').value = params.tipo || '';
  const submit = () => go('/socios', { q: $('#q').value.trim(), tipo: $('#tipo').value });
  $('#go').onclick = submit; $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  if (!params.q) return;
  $('#res').innerHTML = '<div class="card loading">Buscando…</div>';
  api('/api/socios', params).then(r => {
    if (!r.rows.length) { $('#res').innerHTML = '<div class="card empty">Ninguém encontrado.</div>'; return; }
    $('#res').innerHTML = `<p class="sub">${r.rows.length >= 200 ? 'Mostrando os 200 primeiros' : nf.format(r.rows.length) + ' resultado(s)'} · ${nf.format(r.ms)} ms</p>
      <div class="card" style="padding:0"><div class="tw"><table class="t"><thead><tr><th>Nome</th><th>Documento</th><th>Tipo</th><th>Faixa etária</th><th class="n">Empresas</th><th class="n">1ª entrada</th></tr></thead><tbody>
      ${r.rows.map(s => `<tr><td>${s.tipo === 1 && s.cnpj_cpf_socio?.length === 14 ? `<a class="name" href="#/cnpj/${s.cnpj_cpf_socio}">${esc(s.nome_socio)}</a>` : `<a class="name" href="#/socio?${new URLSearchParams({ nome: s.nome_socio, doc: s.cnpj_cpf_socio || '' })}">${esc(s.nome_socio)}</a>`}</td>
        <td class="mono">${esc(s.cnpj_cpf_socio || '—')}</td><td>${esc(META.tipos_socio[s.tipo] || '')}</td><td>${esc(META.faixas[s.faixa_etaria] || '—')}</td>
        <td class="n">${nf.format(s.empresas)}</td><td class="n">${fmtDate(s.primeira_entrada)}</td></tr>`).join('')}</tbody></table></div></div>`;
  }).catch(e => $('#res').innerHTML = errBox(e));
}
async function viewSocio(params) {
  app.innerHTML = '<div class="loading">Carregando…</div>';
  let r; try { r = await api('/api/socio', params); } catch (e) { app.innerHTML = errBox(e); return; }
  const es = r.empresas, ativas = es.filter(x => x.situacao_cadastral === 2).length;
  const cap = es.reduce((a, x) => a + (x.capital_social || 0), 0);
  const anos = {}; es.forEach(x => { const y = x.data_entrada_sociedade?.slice(0, 4); if (y) anos[y] = (anos[y] || 0) + 1; });
  app.innerHTML = `<h1>${esc(r.nome)}</h1><div class="sub">Documento (mascarado): <span class="mono">${esc(r.doc || '—')}</span> · ${esc(META.faixas[es[0]?.faixa_etaria] ? 'faixa etária ' + META.faixas[es[0]?.faixa_etaria] : '')}</div>
    <div class="grid kpis mt">
      <div class="card kpi"><div class="v">${nf.format(es.length)}</div><div class="l">empresas</div></div>
      <div class="card kpi"><div class="v">${nf.format(ativas)}</div><div class="l">ativas</div></div>
      <div class="card kpi"><div class="v">${compact(cap)}</div><div class="l">capital somado (R$)</div></div>
      <div class="card kpi"><div class="v">${fmtDate(es.map(x => x.data_entrada_sociedade).filter(Boolean).sort()[0])}</div><div class="l">primeira entrada</div></div>
    </div>
    ${Object.keys(anos).length > 1 ? `<div class="card mt"><h2>Entradas em sociedades por ano</h2>${columns(Object.entries(anos).sort().map(([k, n]) => ({ label: k, n })))}</div>` : ''}
    <div class="card mt" style="padding:0"><div class="tw"><table class="t"><thead><tr><th>Empresa</th><th>CNPJ</th><th>Situação</th><th>Qualificação</th><th>Atividade</th><th>Local</th><th class="n">Entrada</th><th class="n">Capital</th></tr></thead><tbody>
    ${es.map(x => `<tr><td><a class="name" href="#/cnpj/${x.cnpj}">${esc(x.razao_social)}</a></td><td class="mono nowrap">${fmtCNPJ(x.cnpj)}</td><td>${sitBadge(x.situacao_cadastral)}</td>
      <td>${esc(x.qualificacao || '')}</td><td class="name2" style="max-width:240px">${esc(x.cnae_descricao || '')}</td><td class="nowrap">${esc(x.municipio_nome || '')}/${esc(x.uf || '')}</td>
      <td class="n">${fmtDate(x.data_entrada_sociedade)}</td><td class="n">${x.capital_social != null ? brl.format(x.capital_social) : '—'}</td></tr>`).join('')}</tbody></table></div></div>
    <p class="sub">Vínculos com exatamente o mesmo nome e documento mascarado. Homônimos com o mesmo miolo de CPF são raros, mas possíveis.</p>`;
}

// ------------------------------------------------------------------ ANÁLISE
async function viewAnalise(params) {
  const lab = params._l || '';
  app.innerHTML = `<h1>Análise</h1><p class="sub">Panorama das empresas brasileiras. Filtre por região e atividade; clique nos gráficos para aprofundar.</p>
  <div class="card mt"><div class="af">
    <div class="f"><label>UF</label><select id="a_uf"><option value="">Brasil</option>${META.ufs.map(u => `<option>${u}</option>`).join('')}</select></div>
    <div class="f"><label>Município</label><div id="a_mun" data-ph="ex.: Campinas"></div></div>
    <div class="f"><label>Seção CNAE</label><select id="a_sec"><option value="">todas</option>${META.secoes.map(s => `<option value="${s.codigo}">${s.codigo} · ${esc(s.descricao.slice(0, 60))}</option>`).join('')}</select></div>
    <div class="f"><label>Divisão</label><div id="a_div" data-ph="ex.: 56"></div></div>
    <div class="f"><label>Atividade</label><div id="a_cnae" data-ph="ex.: 5611201"></div></div>
    <div class="f"><label>Situação</label><select id="a_sit"><option value="ativas">só ativas</option><option value="todas">todas</option></select></div>
    <div class="f"><label>MEI</label><select id="a_mei"><option value="">todos</option><option value="S">só MEI</option><option value="N">sem MEI</option></select></div>
  </div></div><div id="ares"><div class="loading">Calculando…</div></div>`;
  const apply = () => go('/analise', {
    uf: $('#a_uf').value, municipio: mun.get()[0] || '', _l: mun.labels()[0]?.label || '', secao: $('#a_sec').value,
    divisao: div.get()[0] || '', _ld: div.labels()[0]?.label || '', cnae: cnae.get()[0] || '', _lc: cnae.labels()[0]?.label || '',
    situacao: $('#a_sit').value, mei: $('#a_mei').value,
  });
  const mun = acField($('#a_mun'), { multi: false, endpoint: '/api/ac/municipio', extra: () => ({ uf: $('#a_uf').value }), render: m => `${esc(m.nome)} <small>${m.uf || ''}</small>`, value: m => m.codigo, label: m => `${m.nome}/${m.uf || ''}`, onChange: apply });
  const div = acField($('#a_div'), { multi: false, endpoint: '/api/ac/divisao', render: d => `<b class="mono">${d.codigo}</b> ${esc(d.descricao)}`, value: d => d.codigo, label: d => `${d.codigo} ${d.descricao}`, onChange: apply });
  const cnae = acField($('#a_cnae'), { multi: false, endpoint: '/api/ac/cnae', render: c => `<b class="mono">${c.codigo}</b> ${esc(c.descricao)}`, value: c => c.codigo, label: c => `${c.codigo} ${c.descricao}`, onChange: apply });
  $('#a_uf').value = params.uf || ''; $('#a_sec').value = params.secao || ''; $('#a_sit').value = params.situacao || 'ativas'; $('#a_mei').value = params.mei || '';
  if (params.municipio) mun.set([{ value: +params.municipio, label: lab || params.municipio }]);
  if (params.divisao) div.set([{ value: params.divisao, label: params._ld || params.divisao }]);
  if (params.cnae) cnae.set([{ value: +params.cnae, label: params._lc || params.cnae }]);
  ['#a_uf', '#a_sec', '#a_sit', '#a_mei'].forEach(s => $(s).onchange = apply);

  const ap = Object.fromEntries(Object.entries(params).filter(([k]) => !k.startsWith('_')));
  let r; try { r = await api('/api/analise', ap); } catch (e) { $('#ares').innerHTML = errBox(e); return; }
  const k = r.kpis || {}, sitTxt = (params.situacao || 'ativas') === 'ativas' ? 'ativos' : 'no total';
  const recorte = [params.uf || (params.municipio ? '' : 'Brasil'), lab, params.secao && 'seção ' + params.secao, params._ld, params._lc].filter(Boolean).join(' · ');
  const buscaLink = { uf: params.uf, municipio: params.municipio, _l_municipio: lab, cnae: params.cnae, _l_cnae: params._lc, divisao: params.divisao, _l_divisao: params._ld, situacao: (params.situacao || 'ativas') === 'ativas' ? '2' : 'todas', mei: params.mei };
  const sitData = (r.situacao || []).map(x => ({ label: SIT()[x.k] || x.k, n: x.n, color: { 2: 'var(--ok)', 8: 'var(--bad)', 4: 'var(--warn)', 3: 'var(--c3)', 1: 'var(--muted)' }[x.k] }));
  const ano = new Date().getFullYear();
  $('#ares').innerHTML = `
    <div class="toolbar mt"><span class="sub"><b>${esc(recorte)}</b></span><a class="btn sm" href="#/?${new URLSearchParams(Object.entries(buscaLink).filter(([, v]) => v))}">Listar essas empresas</a></div>
    <div class="grid kpis">
      <div class="card kpi"><div class="v">${compact(k.ativos)}</div><div class="l">estabelecimentos ativos</div></div>
      <div class="card kpi"><div class="v">${compact(k.total)}</div><div class="l">já registrados (todas as situações)</div></div>
      <div class="card kpi"><div class="v">${pct(k.mei, k.ativos)}</div><div class="l">dos ativos são MEI</div></div>
      <div class="card kpi"><div class="v">${pct(k.simples, k.ativos)}</div><div class="l">dos ativos no Simples</div></div>
      <div class="card kpi"><div class="v">${pct(k.baixados, k.total)}</div><div class="l">já foram baixados</div></div>
      <div class="card kpi"><div class="v">${compact(k.abertos_recentes)}</div><div class="l">abertos em ${ano - 1}–${ano}</div></div>
    </div>
    ${r.mensal ? `<div class="card mt"><h2>Aberturas e baixas por mês (15 anos)</h2>${lines(r.mensal.map(m => ({ label: m.k.slice(0, 7).split('-').reverse().join('/'), short: m.k.slice(0, 4), aberturas: m.aberturas, baixas: m.baixas })), [{ key: 'aberturas', label: 'aberturas', color: 'var(--c1)' }, { key: 'baixas', label: 'baixas', color: 'var(--bad)' }])}</div>` : ''}
    <div class="card mt"><h2>Aberturas por ano e quantas seguem ativas</h2>${columns((r.anos || []).filter(a => a.k >= 1970).map(a => ({ label: String(a.k), n: a.n, ativos: a.ativos })), { series: [{ key: 'n', label: 'abertas no ano', color: 'color-mix(in srgb, var(--c1) 35%, var(--soft))' }, { key: 'ativos', label: 'ainda ativas', color: 'var(--c1)' }] })}</div>
    <div class="grid g2 mt">
      ${r.ufs ? `<div class="card"><h2>Por UF (${sitTxt}) · clique para filtrar</h2>${tileMap(Object.fromEntries(r.ufs.map(u => [u.k, u.n])), uf => go('/analise', { ...params, uf, municipio: '', _l: '' }))}</div>` : ''}
      ${r.municipios ? `<div class="card"><h2>Maiores municípios (${sitTxt})</h2><div id="munbars">${hbars(r.municipios.map(m => ({ label: m.nome, n: m.n })), { onClick: true })}</div></div>` : ''}
      <div class="card"><h2>Situação cadastral</h2>${stack(sitData)}
        <h2 style="margin-top:18px">Porte (${sitTxt})</h2>${stack((r.porte || []).map(p => ({ label: PORTE(p.k), n: p.n })))}
        <h2 style="margin-top:18px">Regime (${sitTxt})</h2>${stack([{ label: 'MEI', n: (r.mei || []).find(x => x.k)?.n || 0 }, { label: 'outros', n: (r.mei || []).find(x => !x.k)?.n || 0, color: 'var(--soft)' }])}
        ${stack([{ label: 'Simples Nacional', n: (r.simples || []).find(x => x.k)?.n || 0, color: 'var(--c2)' }, { label: 'fora do Simples', n: (r.simples || []).find(x => !x.k)?.n || 0, color: 'var(--soft)' }])}
        ${stack([{ label: 'matrizes', n: (r.matriz || []).find(x => x.k === 1)?.n || 0, color: 'var(--c4)' }, { label: 'filiais', n: (r.matriz || []).find(x => x.k === 2)?.n || 0, color: 'var(--soft)' }])}
      </div>
      <div class="card"><h2>Setores (seções CNAE) · clique para filtrar</h2><div id="secbars">${hbars((r.secoes || []).map(s => ({ label: `${s.k} · ${s.descricao}`, n: s.n })), { onClick: true, fmt: compact })}</div></div>
      <div class="card"><h2>Principais atividades · clique para filtrar</h2><div id="cnaebars">${hbars((r.top_cnae || []).map(c => ({ label: `${c.descricao || c.k}`, n: c.n })), { onClick: true, fmt: compact })}</div></div>
      ${r.natureza ? `<div class="card"><h2>Natureza jurídica (matrizes)</h2>${hbars(r.natureza.map(n => ({ label: n.descricao || n.k, n: n.n })), { fmt: compact, color: 'var(--c4)' })}
        <h2 style="margin-top:18px">Capital social (matrizes)</h2>${hbars((r.capital || []).filter(c => c.k != null).map(c => ({ label: META.faixas_capital[c.k], n: c.n })), { fmt: compact, color: 'var(--c2)' })}</div>` : ''}
      ${r.socios_faixa ? `<div class="card"><h2>Sócios pessoa física por faixa etária</h2>${columns(r.socios_faixa.filter(s => s.k > 0).map(s => ({ label: META.faixas[s.k], n: s.n })), { h: 140, labelEvery: 1 })}
        <h2 style="margin-top:14px">Tipo de sócio</h2>${stack(r.socios_tipo.map(s => ({ label: META.tipos_socio[s.k] || s.k, n: s.n })))}</div>` : ''}
    </div>
    ${params.municipio ? '<p class="sub">Com filtro de município, as séries mensais, natureza jurídica e capital ficam ocultas (são pré-calculadas só por UF).</p>' : ''}`;
  $$('#secbars .lb').forEach(el => el.onclick = () => go('/analise', { ...params, secao: r.secoes[+el.dataset.i].k }));
  $$('#cnaebars .lb').forEach(el => el.onclick = () => { const c = r.top_cnae[+el.dataset.i]; go('/analise', { ...params, cnae: c.k, _lc: `${c.k} ${c.descricao}` }); });
  $$('#munbars .lb').forEach(el => el.onclick = () => { const m = r.municipios[+el.dataset.i]; go('/analise', { ...params, municipio: m.k, _l: `${m.nome}/${params.uf}` }); });
}

// ------------------------------------------------------------------ roteador
async function route() {
  const { parts, params } = parseHash();
  const sec = parts[0] === 'socios' || parts[0] === 'socio' ? 'socios' : parts[0] === 'analise' ? 'analise' : 'busca';
  $$('nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === sec));
  scrollTo(0, 0);
  if (parts[0] === 'cnpj' && parts[1]) return viewEmpresa(parts[1], params);
  if (parts[0] === 'socios') return viewSocios(params);
  if (parts[0] === 'socio') return viewSocio(params);
  if (parts[0] === 'analise') return viewAnalise(params);
  return viewBusca(params);
}
(async () => {
  try { META = await api('/api/meta'); } catch (e) { app.innerHTML = errBox('Erro ao abrir a base: ' + e.message); return; }
  if (META.pronto === false) {
    const r = META.release || {}, et = META.etapas || [];
    const nomes = { agg_mun: 'cubo por município', agg_uf: 'cubo por UF', agg_mensal: 'séries mensais', agg_emp: 'natureza e capital', agg_socios: 'perfil dos sócios', totais: 'totais', analyze_extra: 'estatísticas' };
    const falta = Object.keys(nomes).filter(k => !et.some(s => s.step === k));
    app.innerHTML = `<div class="card" style="max-width:640px;margin:40px auto">
      <h1>Preparando a base ${esc(r.mes || '')}</h1>
      <p class="sub">Os dados da Receita já foram baixados e carregados. Faltam as tabelas pré-calculadas do analisador; o site abre sozinho quando terminar.</p>
      <p><b>${et.length}</b> etapas concluídas${et.length ? `, a última: <span class="mono">${esc(et[et.length - 1].step)}</span>` : ''}.</p>
      ${falta.length ? `<p class="sub">Faltam: ${falta.map(k => nomes[k]).join(' · ')}</p>` : ''}
      ${r.error ? `<div class="err">Último erro: ${esc(r.error)}</div>` : ''}
      <p class="sub">Esta página se atualiza a cada minuto.</p></div>`;
    setTimeout(() => location.reload(), 60000);
    return;
  }
  $('#release').textContent = (META.release || '').replace('Dados abertos CNPJ ', 'base da Receita: ') + (META.totais ? ` · ${compact(META.totais.estabelecimentos)} estabelecimentos` : '');
  addEventListener('hashchange', route);
  route();
})();
