/* Rio Beach Safe: contagem anônima de acessos.
   Envia UMA linha por visita: idioma escolhido, idioma e tipo do aparelho e região
   aproximada. Se a pessoa informar a praia (js/praia.js), envia também o nome dela.
   Não envia nome, IP nem coordenadas. Nunca interfere na página.
   Precisa carregar ANTES do app.js, para ver se o aparelho já tinha visitado o site.
   Aparelhos da equipe: abrir o site uma vez com ?equipe=1 para não entrar na conta
   (e ?equipe=0 para voltar a contar). */
(function () {
  'use strict';
  try {
    var URL_COLETOR = window.RBS_COLETOR || '';
    var qs = new URLSearchParams(location.search);
    var nav = navigator;
    if (qs.get('equipe') === '1') localStorage.setItem('rbs-equipe', '1');
    if (qs.get('equipe') === '0') localStorage.removeItem('rbs-equipe');
    if (!URL_COLETOR || nav.webdriver && !window.RBS_TESTE) return;
    if (/\/previa\//.test(location.pathname)) return;
    if (localStorage.getItem('rbs-equipe')) return;
    // Código sorteado só para esta visita: liga a praia informada depois à linha já gravada.
    var visita = sessionStorage.getItem('rbs-visita') || Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    sessionStorage.setItem('rbs-visita', visita);
    var enviado = !!sessionStorage.getItem('rbs-contado');
    function mandar(o) {
      var corpo = JSON.stringify(o), foi = false;
      try { foi = nav.sendBeacon && nav.sendBeacon(URL_COLETOR, new Blob([corpo], { type: 'text/plain;charset=UTF-8' })); } catch (e) { /* tenta fetch */ }
      if (!foi) fetch(URL_COLETOR, { method: 'POST', body: corpo, mode: 'no-cors', keepalive: true }).catch(function () {});
    }
    // Resposta à pergunta da praia: vai junto com a visita ou, se ela já foi gravada, completa a linha.
    window.RBS_RESPONDER = function (r) {
      if (!enviado) { d.praia = r; pedirEnvio(); }
      else mandar({ k: 'rbs-1efe1335fb966cdf', v: visita, tipo: 'praia', praia: r });
    };
    if (enviado) return;

    var inicio = Date.now(), geoPronta = false, querEnviar = false;
    var escolheuAgora = false;
    var d = {
      k: 'rbs-1efe1335fb966cdf',
      v: visita,
      t: new Date().toISOString(),
      l: (qs.get('l') || '').slice(0, 40),
      lang: qs.get('lang') || '',
      ua_lang: nav.language || '',
      scr: screen.width + 'x' + screen.height,
      plat: (nav.userAgentData && nav.userAgentData.platform) || nav.platform || '',
      mobile: /Mobi|Android|iPhone|iPad|iPod/i.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1) ? 1 : 0,
      ref: document.referrer ? new URL(document.referrer).hostname : '',
      voltou: localStorage.getItem('rbs-lang') || localStorage.getItem('rbs-visto') ? 1 : 0
    };

    function enviar() {
      if (enviado) return;
      enviado = true;
      try { sessionStorage.setItem('rbs-contado', '1'); localStorage.setItem('rbs-visto', '1'); } catch (e) { /* modo privado */ }
      mandar(d);
    }
    // Espera a região chegar (no máximo 4 s desde a abertura) e então envia.
    function pedirEnvio() { querEnviar = true; if (geoPronta) enviar(); }
    function fecharGeo() { geoPronta = true; if (querEnviar) enviar(); }

    setTimeout(fecharGeo, 4000);
    fetch('https://ipwho.is/').then(function (r) { return r.json(); }).then(function (g) {
      if (!g || g.success === false) return;
      var pais = g.country || '';
      try { pais = new Intl.DisplayNames(['pt-BR'], { type: 'region' }).of(g.country_code) || pais; } catch (e) { /* navegador antigo */ }
      d.country = pais; d.region = g.region || ''; d.city = g.city || '';
      d.isp = (g.connection && g.connection.isp) || '';
    }).catch(function () {}).then(fecharGeo);

    // Momento certo de contar: quando a pessoa escolhe o idioma...
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-lang]');
      if (b && !escolheuAgora) { escolheuAgora = true; d.lang = b.dataset.lang; pedirEnvio(); }
    }, true);
    // ...ou, se ela não escolher, depois de 20 s ou ao sair da página.
    setTimeout(pedirEnvio, d.lang ? 0 : 20000);
    // (menos de 2,5 s costuma ser a recarga automática de versão nova: não conta duas vezes)
    function saiu() { if (querEnviar || Date.now() - inicio > 2500) enviar(); }
    window.addEventListener('pagehide', saiu);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') saiu(); });
  } catch (e) { /* nunca atrapalha a página */ }
})();
