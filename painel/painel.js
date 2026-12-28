/* Painel de acessos do Rio Beach Safe. Lê os números somados do coletor
   (window.RBS_COLETOR) com a chave que vem depois do # no link e o login do Google. */
(function () {
  'use strict';
  var NO_AR = '2026-10-17';             // dia em que o site entrou no ar
  var alvo = document.getElementById('painel'), dica = document.getElementById('dica');
  var dados = null, dias = 30, zona = '';
  var EXEMPLO = window.RBS_EXEMPLO || null;   // só existe na demonstração local, nunca no site

  var CLIENTE = window.RBS_CLIENTE || '1011558683455-a4vg23shqpnq4pa66ilk8kvc1td6ouva.apps.googleusercontent.com';   // ID do login Google (não é segredo)

  /* ── ajudas ── */
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (n) { return Number(n).toLocaleString('pt-BR'); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); };
  var vezes = function (n) { return num(n) + (n === 1 ? ' acesso' : ' acessos'); };
  var dt = function (iso) { return new Date(iso + 'T12:00:00Z'); };
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  var mais = function (dia, n) { var d = dt(dia); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  var entre = function (a, b) { return Math.round((dt(b) - dt(a)) / 864e5); };
  var fmt = function (dia, o) { o.timeZone = 'UTC'; return new Intl.DateTimeFormat('pt-BR', o).format(dt(dia)); };
  var curta = function (dia) { return fmt(dia, { day: '2-digit', month: '2-digit' }); };
  var longa = function (dia) { return fmt(dia, { weekday: 'long', day: 'numeric', month: 'long' }); };
  var hojeBR = function () { return new Date(Date.parse(dados.agora) - 3 * 36e5).toISOString().slice(0, 10); };
  function soma(ls) { return ls.reduce(function (s, l) { return s + l.n; }, 0); }
  function agrupa(ls, f) {
    var m = {};
    ls.forEach(function (l) { var k = f(l); if (k) m[k] = (m[k] || 0) + l.n; });
    return Object.keys(m).map(function (k) { return { r: k, n: m[k] }; }).sort(function (a, b) { return b.n - a.n || a.r.localeCompare(b.r); });
  }
  function resumeCauda(l, max) {
    if (l.length <= max) return l;
    return l.slice(0, max - 1).concat({ r: 'Outros', n: soma(l.slice(max - 1)) });
  }

  /* ── nomes em português ── */
  var LINGUAS = { pt: 'Português', en: 'Inglês', es: 'Espanhol', de: 'Alemão', fr: 'Francês', zh: 'Chinês', it: 'Italiano', ja: 'Japonês', ar: 'Árabe', ru: 'Russo', hi: 'Hindi', ko: 'Coreano', libras: 'Libras' };
  function lingua(c) {
    c = String(c).toLowerCase(); if (!c) return '';
    if (LINGUAS[c.split('-')[0]]) return LINGUAS[c.split('-')[0]];
    try { var n = new Intl.DisplayNames(['pt-BR'], { type: 'language' }).of(c.split('-')[0]); return n.charAt(0).toUpperCase() + n.slice(1); } catch (e) { return c; }
  }
  // "es-AR" vira "Argentina (espanhol)"; sem região, só o idioma
  function origem(c) {
    if (!c) return '';
    var p = String(c).replace('_', '-').split('-'), reg = p.slice(1).filter(function (x) { return /^[A-Za-z]{2}$/.test(x); })[0];
    if (!reg) return lingua(c);
    try { return new Intl.DisplayNames(['pt-BR'], { type: 'region' }).of(reg.toUpperCase()) + ' (' + lingua(c).toLowerCase() + ')'; } catch (e) { return lingua(c); }
  }

  /* ── municípios ── */
  var MUN = {}, ORLA = [];
  window.MAPA_RJ.m.forEach(function (m) { MUN[norm(m.n)] = m; if (m.o) ORLA[m.o - 1] = m; });
  var APELIDO = { 'buzios': 'armacao dos buzios', 'parati': 'paraty', 'campos': 'campos dos goytacazes', 'itabapoana': 'sao francisco de itabapoana' };
  var ehRJ = function (l) { return norm(l.uf) === 'rio de janeiro' && (!l.pais || norm(l.pais) === 'brasil' || norm(l.pais) === 'brazil'); };
  function municipio(l) { if (l.pcid && MUN[norm(l.pcid)]) return MUN[norm(l.pcid)]; if (!ehRJ(l)) return null; var c = norm(l.cidade); return MUN[APELIDO[c] || c] || null; }

  /* ── peças ── */
  function barras(lista, vazio, rot) {
    if (!lista.length) return '<p class="vazio">' + (vazio || 'Nenhum acesso neste período.') + '</p>';
    var mx = Math.max.apply(null, lista.map(function (l) { return l.n; })) || 1;
    return '<ul class="barras" style="--rot:' + (rot || 170) + 'px">' + lista.map(function (l) {
      return '<li class="' + (l.n ? '' : 'zero') + '"><span class="r" title="' + esc(l.r) + '">' + esc(l.r) + '</span><span class="t">' +
        (l.n ? '<span class="b" style="width:calc((100% - 52px)*' + (l.n / mx).toFixed(4) + ')"></span>' : '') + '<span class="v">' + num(l.n) + '</span></span></li>';
    }).join('') + '</ul>';
  }
  function tabela(cab, linhas) {
    return '<details><summary>Ver os números em tabela</summary><div class="rola"><table><tr>' + cab.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr>' +
      linhas.map(function (l) { return '<tr>' + l.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div></details>';
  }
  function teto(v) { if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))), r = (p > 1 ? [1, 1.2, 1.6, 2, 3, 4, 6, 8, 10] : [6, 8, 10]).filter(function (x) { return x * p >= v; })[0]; return Math.round(r * p); }
  // colunas: [{r: rótulo do eixo, d: texto da dica, n, fraca}]
  function colunas(itens, L, A, passo) {
    var esq = 38, baixo = 24, topo = 20, mx = teto(Math.max.apply(null, itens.map(function (i) { return i.n; })));
    var w = (L - esq) / itens.length, bw = Math.min(24, Math.max(2, w - Math.max(2, w * .28))), h = A - baixo - topo;
    var y = function (v) { return topo + h - v / mx * h; };
    var pico = itens.reduce(function (p, i, k) { return i.n > itens[p].n ? k : p; }, 0), s = '';
    [0, mx / 2, mx].forEach(function (v) {
      s += '<line class="' + (v ? 'grade' : 'eixo') + '" x1="' + esq + '" x2="' + L + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (esq - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + num(v) + '</text>';
    });
    itens.forEach(function (i, k) {
      var x = esq + k * w + (w - bw) / 2, yy = y(i.n), alt = topo + h - yy, r = Math.min(4, bw / 2, alt);
      s += '<rect class="alvo" tabindex="0" role="img" aria-label="' + esc(i.d + ': ' + vezes(i.n)) + '" data-t="' + esc(i.d) + '" data-n="' + vezes(i.n) + '" x="' + (esq + k * w) + '" y="' + topo + '" width="' + w + '" height="' + h + '"/>';
      if (i.n) s += '<path class="col' + (i.fraca ? ' fraca' : '') + '" pointer-events="none" d="M' + x + ' ' + (yy + alt) + 'V' + (yy + r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (yy + alt) + 'Z"/>';
      if (k % passo === 0) s += '<text x="' + (esq + k * w + w / 2) + '" y="' + (A - 6) + '" text-anchor="middle">' + esc(i.r) + '</text>';
    });
    if (itens[pico].n) s += '<text class="forte" x="' + Math.min(L - 12, esq + pico * w + w / 2) + '" y="' + (y(itens[pico].n) - 6) + '" text-anchor="middle">' + num(itens[pico].n) + '</text>';
    return '<svg viewBox="0 0 ' + L + ' ' + A + '">' + s + '</svg>';
  }
  function mapa(porMun) {
    var M = window.MAPA_RJ, mx = Math.max.apply(null, porMun.map(function (p) { return p.n; }).concat(1));
    var s = '<path class="agua" d="M12 740L20 676L28 615L110 578L177 555L304 568L440 515L560 520L700 470L860 330L985 150L1000 100L1040 60V740Z"/>';
    s += M.m.map(function (m) { return '<path class="mun' + (m.o ? ' o' : '') + '" d="' + m.d + '"/>'; }).join('');
    s += '<text class="mar" x="640" y="' + (M.h - 34) + '">Oceano Atlântico</text>';
    porMun.forEach(function (p) {
      p.raio = 7 + 41 * Math.sqrt(p.n / mx);
      s += '<circle class="bolha" tabindex="0" role="img" aria-label="' + esc(p.r + ': ' + vezes(p.n)) + '" data-t="' + esc(p.r) + '" data-n="' + vezes(p.n) + '" cx="' + p.m.x + '" cy="' + p.m.y + '" r="' + p.raio.toFixed(1) + '"/>';
    });
    // nomes só nos maiores, sem encostar um no outro
    var postos = [], fonte = innerWidth <= 860 ? 32 : 19;
    porMun.slice(0, 7).forEach(function (p) {
      var larg = p.r.length * fonte * .6, meio = p.m.y + fonte * .35, c = [
        { x: p.m.x + p.raio + 6, y: meio }, { x: p.m.x - p.raio - 6 - larg, y: meio },
        { x: p.m.x - larg / 2, y: p.m.y + p.raio + fonte }, { x: p.m.x - larg / 2, y: p.m.y - p.raio - 8 }
      ].filter(function (q) {
        q.w = larg;
        if (q.x < 0 || q.x + larg > M.w || q.y > M.h) return false;
        if (postos.some(function (o) { return Math.abs(o.y - q.y) < fonte * 1.1 && q.x < o.x + o.w + 8 && o.x < q.x + larg + 8; })) return false;
        return !porMun.some(function (o) { return o !== p && o.m.x + o.raio > q.x - 2 && o.m.x - o.raio < q.x + larg + 2 && o.m.y + o.raio > q.y - fonte * .8 && o.m.y - o.raio < q.y + 3; });
      })[0];
      if (!c) return;
      postos.push(c);
      s += '<text pointer-events="none" x="' + c.x.toFixed(0) + '" y="' + c.y.toFixed(0) + '">' + esc(p.r) + '</text>';
    });
    return '<svg viewBox="-14 -14 ' + (M.w + 28) + ' ' + (M.h + 28) + '" role="group" aria-label="Mapa do estado do Rio de Janeiro com os acessos por município">' + s + '</svg>';
  }

  /* ── capital: zonas, praias e bairros ── */
  var CAP = 'Rio de Janeiro', PR = window.RBS_PRAIAS, PONTO = {};
  PR.c[0].p.forEach(function (p) { var k = 2 + 2 * Math.floor((p.length - 2) / 4); PONTO[p[0]] = [p[k], p[k + 1]]; });
  PR.b.forEach(function (b) { PONTO['b:' + b[0]] = [b[2], b[3]]; });
  function mapaCapital(lugares) {
    var C = window.MAPA_CAPITAL, mx = Math.max.apply(null, lugares.map(function (p) { return p.n; }).concat(1)), postos = [];
    // enquadra a cidade toda ou só a zona escolhida, sempre na mesma proporção
    var q4 = [0, 0, C.w, C.h];
    if (zona) { q4 = [1e9, 1e9, -1e9, -1e9]; C.b.forEach(function (b) { if (PR.z[b.z] !== zona || b.n === 'Paquetá') return; (b.d.match(/[\d.-]+ [\d.-]+/g) || []).forEach(function (t) { var a = t.split(' '); q4 = [Math.min(q4[0], a[0]), Math.min(q4[1], a[1]), Math.max(q4[2], a[0]), Math.max(q4[3], a[1])]; }); }); }
    var prop = (C.h + 44) / (C.w + 130), vw = Math.max((q4[2] - q4[0]) * 1.12 + 40, ((q4[3] - q4[1]) * 1.12 + 20) / prop), vh, vx, vy, e;
    if (!zona) vw = C.w + 130; vh = vw * prop; vx = zona ? (q4[0] + q4[2]) / 2 - vw * .47 : -14; vy = zona ? (q4[1] + q4[3]) / 2 - vh / 2 : -14; e = vw / (C.w + 130);
    var fonte = (innerWidth <= 860 ? 34 : 21) * e;
    var s = C.b.map(function (b) { return '<path class="mun' + (zona && PR.z[b.z] === zona ? ' z' : '') + '" d="' + b.d + '"/>'; }).join('');
    lugares = lugares.filter(function (p) { return p.pt; });
    lugares.forEach(function (p) {
      p.x = (p.pt[1] - C.x0) * C.cos * C.k; p.y = (C.y1 - p.pt[0]) * C.k; p.raio = (6 + 24 * Math.sqrt(p.n / mx)) * e;
      s += '<circle class="bolha' + (p.bairro ? ' ba' : '') + '" tabindex="0" role="img" aria-label="' + esc(p.r + ': ' + vezes(p.n)) + '" data-t="' + esc(p.r + ', ' + p.z) + '" data-n="' + vezes(p.n) + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + p.raio.toFixed(1) + '"/>';
    });
    lugares.slice(0, 9).forEach(function (p) {
      var nome = p.r.replace(/ \(.*/, ''), w = nome.length * fonte * .66, q = [
        { x: p.x + p.raio + 5 * e, y: p.y + fonte * .35 }, { x: p.x + p.raio * .8 + 4 * e, y: p.y + p.raio * .5 + fonte * .8 }, { x: p.x - w / 2, y: p.y + p.raio + fonte }, { x: p.x - w * .15, y: p.y + p.raio + fonte }, { x: p.x - w * .85, y: p.y + p.raio + fonte }, { x: p.x - p.raio - 5 * e - w, y: p.y + fonte * .35 }, { x: p.x - w / 2, y: p.y - p.raio - 7 * e }, { x: p.x - w * .8, y: p.y + p.raio + fonte * 2 }
      ].filter(function (c) {
        return c.x > vx + 4 * e && c.x + w < vx + vw - 4 * e && c.y < vy + vh - 4 * e && c.y - fonte > vy &&
          !postos.some(function (o) { return Math.abs(o.y - c.y) < fonte * 1.1 && c.x < o.x + o.w + 8 * e && o.x < c.x + w + 8 * e; }) &&
          !lugares.some(function (o) { return o !== p && o.x + o.raio > c.x && o.x - o.raio < c.x + w && o.y + o.raio > c.y - fonte * .8 && o.y - o.raio < c.y + 3; });
      })[0];
      if (!q) return; q.w = w; postos.push(q);
      s += '<text pointer-events="none" x="' + q.x.toFixed(0) + '" y="' + q.y.toFixed(0) + '">' + esc(nome) + '</text>';
    });
    return '<svg style="--e:' + e.toFixed(3) + '" viewBox="' + [vx, vy, vw, vh].map(function (v) { return v.toFixed(1); }).join(' ') + '" role="group" aria-label="Mapa da cidade do Rio de Janeiro com os acessos por praia e bairro">' + s + '</svg>';
  }
  function secaoPraias(ls, total) {
    var disse = ls.filter(function (l) { return l.praia || l.bairro; }), nd = soma(disse), foraP = soma(ls.filter(function (l) { return l.como && !l.praia && !l.bairro; }));
    var h = '<section class="cartao"><h2>Em que praia a pessoa está</h2><p class="sub">' + (nd ? num(nd) + ' de ' + vezes(total) + ' (' + Math.round(nd / total * 100) + '%) informaram onde estão, pelo botão de localização ou pela lista do site.' : 'Ninguém informou a praia neste período. A resposta é opcional.') + (foraP ? ' Outros ' + num(foraP) + ' disseram que não estão na praia ou estão longe da orla.' : '') + '</p>';
    if (!nd) return h + '</section>';
    var cap = disse.filter(function (l) { return norm(l.pcid) === norm(CAP); }), porZ = {};
    cap.forEach(function (l) { porZ[l.zona] = (porZ[l.zona] || 0) + l.n; });
    h += '<h3>Cidade do Rio de Janeiro</h3><div class="periodo zonas" role="group" aria-label="Zona da cidade">' + [['', 'Cidade toda', soma(cap)]].concat(PR.z.map(function (z) { return [z, z, porZ[z] || 0]; })).map(function (z) {
      return '<button type="button" data-zona="' + z[0] + '" aria-pressed="' + (zona === z[0]) + '">' + z[1] + ' <b>' + num(z[2]) + '</b></button>';
    }).join('') + '</div>';
    var m = {}; cap.forEach(function (l) {
      if (zona && l.zona !== zona) return;
      var k = l.praia || 'b:' + l.bairro; m[k] = m[k] || { r: l.praia || l.bairro + ' (bairro)', z: l.zona, bairro: !l.praia, pt: PONTO[k], n: 0 }; m[k].n += l.n;
    });
    var lug = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.n - a.n || a.r.localeCompare(b.r); });
    h += '<div class="ondecol"><div><div class="mapa cid">' + mapaCapital(lug) + '</div><p class="chave"><span><i></i>Praia</span><span><i class="ba"></i>Bairro fora da orla</span></p></div><div>' + barras(resumeCauda(lug, 14), 'Nenhuma resposta nesta zona.', 190) + '</div></div>';
    var outras = agrupa(disse.filter(function (l) { return l.praia && norm(l.pcid) !== norm(CAP); }), function (l) { return l.praia.indexOf(l.pcid) < 0 ? l.praia + ', ' + l.pcid : l.praia; });
    h += '<h3 class="mais">Outras cidades da orla</h3>' + barras(resumeCauda(outras, 12), 'Nenhuma resposta de outras cidades neste período.', 300);
    return h + tabela(['Local', 'Acessos'], agrupa(disse, function (l) { return (l.praia || l.bairro) + ', ' + l.pcid + (l.zona ? ' (' + l.zona + ')' : ''); }).map(function (p) { return [p.r, num(p.n)]; })) + '</section>';
  }

  /* ── tela ── */
  function desenha() {
    var hoje = hojeBR(), todas = dados.linhas, inicioCont = todas.reduce(function (m, l) { return l.dia < m ? l.dia : m; }, hoje);
    var de = dias ? mais(hoje, -dias + 1) : inicioCont;
    var ls = todas.filter(function (l) { return l.dia >= de; }), total = soma(ls);
    var html = EXEMPLO ? '<p class="exemplo">DEMONSTRAÇÃO: todos os números desta tela são inventados, só para mostrar como o painel fica.</p>' : '';

    html += '<div class="periodo" role="group" aria-label="Período">' + [[7, '7 dias'], [30, '30 dias'], [90, '90 dias'], [0, 'Desde o início']].map(function (p) {
      return '<button type="button" data-dias="' + p[0] + '" aria-pressed="' + (dias === p[0]) + '">' + p[1] + '</button>';
    }).join('') + '<span>Atualizado em ' + new Date(dados.agora).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }) + '</span></div>';

    if (!todas.length) {
      alvo.innerHTML = html + '<p class="aviso">Nenhum acesso registrado ainda. O primeiro aparece aqui assim que alguém abrir o QR Code.</p>' + secaoQuem() + notas(null);
      return;
    }

    /* frase de abertura */
    var temAntes = dias && mais(de, -dias) >= inicioCont, frase;
    var quando = dias ? 'nos últimos ' + dias + ' dias' : 'desde ' + fmt(inicioCont, { day: 'numeric', month: 'long', year: 'numeric' });
    if (temAntes) {
      var antes = soma(todas.filter(function (l) { return l.dia >= mais(de, -dias) && l.dia < de; }));
      var v = antes ? Math.round((total - antes) / antes * 100) : null;
      frase = (total === 1 ? 'acesso ' : 'acessos ') + quando + ', ' + (v === null ? 'depois de um período sem nenhum acesso.' : v === 0 ? 'o mesmo ritmo dos ' + dias + ' dias anteriores.' : Math.abs(v) + '% ' + (v > 0 ? 'a mais' : 'a menos') + ' que nos ' + dias + ' dias anteriores (' + num(antes) + ').');
    } else frase = (total === 1 ? 'acesso ' : 'acessos ') + quando + '.';
    var porDia = {}; ls.forEach(function (l) { porDia[l.dia] = (porDia[l.dia] || 0) + l.n; });
    var pico = Object.keys(porDia).sort(function (a, b) { return porDia[b] - porDia[a] || (a < b ? 1 : -1); })[0];
    html += '<section class="abre"><strong>' + num(total) + '</strong><p>' + frase + (pico ? '<small>Dia mais forte: ' + longa(pico) + ', com ' + vezes(porDia[pico]) + '.</small>' : '') + '</p></section>';

    /* fatos */
    var noHoje = soma(todas.filter(function (l) { return l.dia === hoje; })), ontem = soma(todas.filter(function (l) { return l.dia === mais(hoje, -1); }));
    var nd = entre(de < inicioCont ? inicioCont : de, hoje) + 1, comLing = ls.filter(function (l) { return l.ap; });
    var fora = soma(comLing.filter(function (l) { return norm(l.ap) !== 'pt-br' && norm(l.ap) !== 'pt'; })), volta = soma(ls.filter(function (l) { return l.volta; }));
    var cel = soma(ls.filter(function (l) { return l.cel; }));
    var pct = function (a, b) { return b ? Math.round(a / b * 100) + '%' : '0%'; };
    html += '<dl class="fatos">' + [
      ['Hoje', num(noHoje), 'ontem: ' + num(ontem)],
      ['Média por dia', (total / nd).toLocaleString('pt-BR', { maximumFractionDigits: 1 }), pct(cel, total) + ' pelo celular'],
      ['Aparelho em outro idioma', pct(fora, soma(comLing)), vezes(fora) + (fora === 1 ? ', provável estrangeiro' : ', prováveis estrangeiros')],
      ['Já conheciam o QR Code', pct(volta, total), num(volta) + (volta === 1 ? ' voltou' : ' voltaram') + ' a acessar']
    ].map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '<small>' + f[2] + '</small></dd></div>'; }).join('') + '</dl>';

    /* evolução: por dia; acima de 92 dias, por semana */
    var ini = dias && de < inicioCont ? inicioCont : de, n = entre(ini, hoje) + 1, itens = [], sem = n > 92, k;
    if (n < 7) { ini = mais(hoje, -6); n = 7; }
    if (sem) for (k = ini; k <= hoje; k = mais(k, 7)) {
      var t = 0; for (var j = 0; j < 7; j++) t += porDia[mais(k, j)] || 0;
      itens.push({ r: curta(k), d: 'Semana de ' + curta(k) + ' a ' + curta(mais(k, 6) > hoje ? hoje : mais(k, 6)), n: t, fraca: mais(k, 6) > hoje });
    } else for (k = ini; k <= hoje; k = mais(k, 1)) itens.push({ r: curta(k), d: longa(k), n: porDia[k] || 0, fraca: k === hoje });
    var largo = innerWidth > 860, LG = largo ? 1160 : 380;
    html += '<section class="cartao"><h2>Evolução</h2><p class="sub">Acessos por ' + (sem ? 'semana' : 'dia') + '. ' + (sem ? 'A semana' : 'O dia') + ' de hoje aparece mais ' + (sem ? 'clara' : 'claro') + ' porque ainda não terminou.</p>' +
      colunas(itens, LG, largo ? 260 : 230, Math.ceil(itens.length / (largo ? 16 : 6))) + tabela([sem ? 'Semana' : 'Dia', 'Acessos'], itens.slice().reverse().map(function (i) { return [i.d, num(i.n)]; })) + '</section>';

    /* onde */
    var pm = {}; ls.forEach(function (l) { var m = municipio(l); if (m) (pm[m.n] = pm[m.n] || { r: m.n, m: m, n: 0 }).n += l.n; });
    var porMun = Object.keys(pm).map(function (x) { return pm[x]; }).sort(function (a, b) { return b.n - a.n; });
    var naOrla = ORLA.map(function (m) { return { r: m.n.replace('São Francisco de', 'S. Francisco de'), n: pm[m.n] ? pm[m.n].n : 0 }; }), zero = naOrla.filter(function (o) { return !o.n; }).length;
    var interior = soma(porMun.filter(function (p) { return !p.m.o; }));
    html += '<section class="cartao"><h2>Onde o QR Code está sendo aberto</h2><p class="sub">' + (zero ? (zero === 1 ? '1 dos 20 municípios da orla ainda não aparece' : zero + ' dos 20 municípios da orla ainda não aparecem') + ' neste período.' : 'Todos os 20 municípios da orla aparecem neste período.') + ' Local aproximado, pela internet do celular; quando a pessoa informa a praia, vale a resposta dela.</p>' +
      '<div class="ondecol"><div><div class="mapa">' + mapa(porMun) + '</div><p class="chave"><span><i></i>Quanto maior o círculo, mais acessos</span><span><i class="q"></i>Municípios da orla</span></p></div>' +
      '<div>' + barras(naOrla, '', 200) + (interior ? '<p class="vazio">Outros municípios do estado: ' + vezes(interior) + '.</p>' : '') + '</div></div>' +
      tabela(['Município', 'Acessos'], porMun.map(function (p) { return [p.r, num(p.n)]; })) + '</section>';

    html += secaoPraias(ls, total);

    /* quem */
    var idi = agrupa(ls, function (l) { return lingua(l.idioma); }), sem2 = soma(ls.filter(function (l) { return !l.idioma; }));
    html += '<div class="par"><section class="cartao"><h2>Idioma escolhido no site</h2><p class="sub">' + (sem2 ? vezes(sem2) + ' sem escolher idioma.' : 'Todos escolheram um idioma.') + '</p>' + barras(resumeCauda(idi, 9)) + '</section>' +
      '<section class="cartao"><h2>De onde é o celular do visitante</h2><p class="sub">Pelo idioma e país configurados no aparelho.</p>' + barras(resumeCauda(agrupa(ls, function (l) { return origem(l.ap); }), 9), '', 180) + '</section></div>';

    var hs = []; for (k = 0; k < 24; k++) hs.push({ r: k + 'h', d: 'Das ' + k + 'h às ' + (k + 1) + 'h', n: 0 }); ls.forEach(function (l) { hs[l.hora].n += l.n; });
    var foraRJ = agrupa(ls, function (l) { if (!l.pais || ehRJ(l)) return ''; return /^bra[sz]il$/.test(norm(l.pais)) ? (l.uf || 'Brasil (sem estado)') : l.pais; });
    html += '<div class="par"><section class="cartao"><h2>Horário dos acessos</h2><p class="sub">Soma de todos os dias do período, hora de Brasília.</p>' + colunas(hs, largo ? 560 : 380, 230, largo ? 3 : 4) + tabela(['Hora', 'Acessos'], hs.map(function (h) { return [h.d, num(h.n)]; })) + '</section>' +
      '<section class="cartao"><h2>Acessos de fora do estado do Rio</h2><p class="sub">Outros estados e países.</p>' + barras(resumeCauda(foraRJ, 9), 'Nenhum acesso de fora do estado neste período.') + '</section></div>';

    var loc = agrupa(ls, function (l) { return l.local; });
    if (loc.length) html += '<section class="cartao"><h2>Por local do banner</h2><p class="sub">Só banners com QR Code próprio do local.</p>' + barras(loc.slice(0, 40), '', 220) + '</section>';
    alvo.innerHTML = html + secaoQuem() + notas(inicioCont);
  }
  // Só chega preenchido para o dono do painel (quem decide é o coletor).
  function secaoQuem() {
    if (!dados.quem) return '';
    var hora = function (i) { return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(i)); };
    return '<section class="cartao quem"><h2>Quem abriu este painel</h2><p class="sub">Só você vê esta lista. Aqui ficam as 200 visitas mais recentes; na planilha ficam todas.</p><div class="rola"><table><tr><th>Entrou</th><th>Última atividade</th><th>Nome</th><th>E-mail</th><th>Aparelho</th></tr>' +
      dados.quem.map(function (q) { return '<tr>' + [hora(q[0]), hora(q[1]), q[2], q[3], q[4]].map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div></section>';
  }
  function notas(ini) {
    return '<section class="notas"><h2>Como ler este painel</h2>' +
      '<p>O QR Code está no ar desde ' + fmt(NO_AR, { day: 'numeric', month: 'long', year: 'numeric' }) + (ini && !EXEMPLO ? ', mas a contagem começou em ' + fmt(ini, { day: 'numeric', month: 'long', year: 'numeric' }) : ', mas a contagem só começou depois') + '. Os acessos anteriores não foram registrados e não aparecem aqui.</p>' +
      '<p>O local é aproximado: no Wi-Fi do hotel costuma acertar a cidade; nos dados móveis pode mostrar a cidade da operadora, muitas vezes a capital. A praia e a zona só aparecem quando a própria pessoa informa no site, então representam uma parte dos acessos. Todos os banners usam o mesmo QR Code, então não dá para saber de qual hotel veio cada acesso.</p>' +
      '<p>Cada visita conta uma vez, mesmo que a pessoa navegue por várias telas. Não são guardados nome, telefone, endereço IP nem a posição exata: da localização, só o nome da praia ou do bairro.</p></section>';
  }

  /* ── dica ao passar o mouse, tocar ou focar ── */
  function mostra(ev) {
    var e = ev.target.closest && ev.target.closest('[data-t]');
    if (!e) { dica.hidden = true; return; }
    dica.innerHTML = '<b>' + esc(e.dataset.n) + '</b>' + esc(e.dataset.t); dica.hidden = false;
    var c = e.getBoundingClientRect(), x = ev.clientX || c.left + c.width / 2, y = ev.clientY || c.top;
    dica.style.left = Math.max(8, Math.min(innerWidth - dica.offsetWidth - 8, x + 14)) + 'px';
    dica.style.top = Math.max(8, y - dica.offsetHeight - 12) + 'px';
  }
  alvo.addEventListener('pointermove', mostra); alvo.addEventListener('pointerdown', mostra);
  alvo.addEventListener('focusin', mostra); alvo.addEventListener('pointerleave', function () { dica.hidden = true; });
  alvo.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-dias]'); if (b) { dias = +b.dataset.dias; desenha(); alvo.querySelector('[data-dias="' + dias + '"]').focus(); }
    var z = ev.target.closest('[data-zona]'); if (z) { zona = z.dataset.zona; desenha(); alvo.querySelector('[data-zona="' + zona + '"]').focus({ preventScroll: true }); }
    if (ev.target.id === 'tentar') carrega();
  });
  document.getElementById('imprimir').addEventListener('click', function () { window.print(); });
  document.getElementById('copiar').addEventListener('click', function (ev) {
    var b = ev.currentTarget, diz = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copiar link'; }, 2500); };
    navigator.clipboard.writeText(location.href).then(function () { diz('Link copiado'); }, function () { diz('Copie pela barra de endereço'); });
  });
  var larg = innerWidth; addEventListener('resize', function () { if ((larg > 860) !== (innerWidth > 860) && dados) desenha(); larg = innerWidth; });

  /* ── dados ── */
  function recebe(r) {
    dados = { agora: r.agora, quem: r.quem, linhas: r.linhas.map(function (l) { return { dia: l[0], hora: l[1], idioma: l[2], ap: l[3], pais: l[4], uf: l[5], cidade: l[6], cel: l[7], volta: l[8], local: l[9], n: l[10], praia: l[11] || '', pcid: l[12] || '', zona: l[13] || '', bairro: l[14] || '', como: l[15] || '' }; }) };
    desenha();
  }
  function falha(t, botao) { alvo.innerHTML = '<p class="aviso">' + t + (botao ? '<br><button type="button" id="tentar">Tentar de novo</button>' : '') + '</p>'; }
  // Ficha do login guardada neste aparelho: guarda() lê, guarda(x) grava, guarda(null) apaga.
  var naTela = null;
  function guarda(v) {
    if (v !== undefined) naTela = v;
    try {
      if (v === undefined) return naTela || localStorage.getItem('rbs-painel');
      if (v) localStorage.setItem('rbs-painel', v); else localStorage.removeItem('rbs-painel');
    } catch (e) { /* modo privado: vale só enquanto a página estiver aberta */ }
    return naTela;
  }
  var sair = document.getElementById('sair');
  sair.addEventListener('click', function () { guarda(null); if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); entrar(''); });
  function entrar(recado) {
    dados = null; sair.hidden = true;
    alvo.innerHTML = '<section class="aviso entrar"><h1>Entre para ver o painel</h1>' + (recado ? '<p class="recado" role="alert">' + recado + '</p>' : '') +
      '<p>Use a sua conta Google.</p><div id="google"><span>Carregando o botão do Google…</span></div>' +
      '<p class="nota">Ao entrar, seu nome, seu e-mail e o horário do acesso ficam registrados para a coordenação do projeto. <a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a></p>' +
      // No iPhone, o atalho aberto como app separado pode bloquear a janela do Google.
      (navigator.standalone ? '<p class="nota" id="atalho" style="margin-top:12px">Se o login não abrir por este ícone, apague o atalho e crie de novo pelo Safari com a opção "Abrir como App da Web" desligada.</p>' : '') + '</section>';
    function botao() {
      var g = document.getElementById('google'); if (!g) return;
      google.accounts.id.initialize({ client_id: CLIENTE, callback: function (r) { alvo.innerHTML = '<p class="aviso">Carregando os acessos…</p>'; carrega(r.credential); } });
      g.innerHTML = ''; google.accounts.id.renderButton(g, { theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'pt-BR', width: 280 });
    }
    if (window.google && google.accounts) return botao();
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = botao;
    s.onerror = function () { falha('Não foi possível abrir o login do Google. Confira a internet e tente de novo.', true); };
    document.head.appendChild(s);
  }
  function carrega(cred) {
    if (EXEMPLO) return recebe(EXEMPLO);
    var chave = decodeURIComponent(location.hash.slice(1));
    if (!chave) return falha('Este painel só abre com o link completo. Peça o link a quem coordena o projeto.');
    if (!window.RBS_COLETOR) return falha('A contagem de acessos ainda não foi ligada.');
    var ficha = guarda();
    if (!cred && !ficha) return entrar('');
    fetch(window.RBS_COLETOR, { method: 'POST', body: JSON.stringify({ k: 'rbs-1efe1335fb966cdf', tipo: 'painel', chave: chave, cred: cred || '', ficha: cred ? '' : ficha, mobile: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 1 : 0 }) }).then(function (r) { return r.json(); }).then(function (r) {
      if (r.erro === 'login') { guarda(null); return entrar(cred ? 'O Google não confirmou este login. Tente de novo.' : 'Seu acesso expirou. Entre de novo.'); }
      if (r.erro === 'chave') return falha('Este link não vale mais. Peça o link atual a quem coordena o projeto.');
      if (r.erro) throw new Error(r.erro);
      if (r.ficha) guarda(r.ficha);
      sair.hidden = false; sair.title = r.pessoa.email;
      recebe(r);
    }).catch(function () { if (!dados) falha('Não foi possível buscar os números. Confira a internet e tente de novo.', true); });
  }
  addEventListener('hashchange', function () { carrega(); });
  setInterval(function () { if (!document.hidden && !EXEMPLO && dados) carrega(); }, 300000);
  carrega();
})();
