/* Rio Beach Safe: pergunta opcional "Em que praia você está?" (no menu).
   A posição do celular é comparada com a lista de praias DENTRO do aparelho.
   Só sai dele o nome da praia (ou do bairro); as coordenadas nunca são enviadas. */
(function () {
  'use strict';
  var T = {
    pt: ['Em que praia você está?', 'Usar minha localização', 'Ou escolha na lista', 'Não estou na praia', 'Guardamos só o nome da praia ou do bairro, nunca a sua posição exata.', 'Muito obrigado por responder! Sua resposta ajuda os bombeiros a orientar mais pessoas.', 'Não foi possível localizar. Escolha a praia na lista.', 'Localizando…', 'Opcional, mas importante: sua resposta nos ajuda a melhorar a forma de levar informação a mais pessoas.'],
    en: ['Which beach are you at?', 'Use my location', 'Or choose from the list', 'I am not at the beach', 'We only save the name of the beach or neighborhood, never your exact position.', 'Thank you! Your answer helps firefighters guide more people.', 'We could not find your location. Please choose the beach from the list.', 'Locating…', 'Optional, but important: your answer helps us improve how we share safety information.'],
    es: ['¿En qué playa estás?', 'Usar mi ubicación', 'O elige en la lista', 'No estoy en la playa', 'Solo guardamos el nombre de la playa o del barrio, nunca tu posición exacta.', '¡Gracias! Tu respuesta ayuda a los bomberos a orientar a más personas.', 'No fue posible ubicarte. Elige la playa en la lista.', 'Ubicando…', 'Opcional, pero importante: tu respuesta nos ayuda a mejorar la forma de difundir la información.'],
    de: ['An welchem Strand sind Sie?', 'Meinen Standort verwenden', 'Oder aus der Liste wählen', 'Ich bin nicht am Strand', 'Wir speichern nur den Namen des Strandes oder Stadtteils, nie Ihre genaue Position.', 'Danke! Ihre Antwort hilft der Feuerwehr, mehr Menschen zu informieren.', 'Standort nicht gefunden. Bitte wählen Sie den Strand aus der Liste.', 'Standort wird gesucht…', 'Freiwillig, aber wichtig: Ihre Antwort hilft uns, Informationen besser zu verbreiten.'],
    fr: ['Sur quelle plage êtes-vous ?', 'Utiliser ma position', 'Ou choisissez dans la liste', 'Je ne suis pas à la plage', 'Nous gardons seulement le nom de la plage ou du quartier, jamais votre position exacte.', 'Merci ! Votre réponse aide les pompiers à informer plus de personnes.', 'Position introuvable. Choisissez la plage dans la liste.', 'Localisation…', 'Facultatif, mais important : votre réponse nous aide à mieux diffuser l’information.'],
    zh: ['您在哪个海滩？', '使用我的位置', '或从列表中选择', '我不在海滩', '我们只保存海滩或街区的名称，绝不保存您的确切位置。', '谢谢！您的回答有助于消防员为更多人提供指引。', '无法定位。请从列表中选择海滩。', '正在定位…', '选填，但很重要：您的回答有助于我们更好地传播安全信息。'],
    it: ['In quale spiaggia ti trovi?', 'Usa la mia posizione', 'Oppure scegli dalla lista', 'Non sono in spiaggia', 'Salviamo solo il nome della spiaggia o del quartiere, mai la tua posizione esatta.', 'Grazie! La tua risposta aiuta i vigili del fuoco a informare più persone.', 'Posizione non trovata. Scegli la spiaggia dalla lista.', 'Localizzazione…', 'Facoltativo, ma importante: la tua risposta ci aiuta a diffondere meglio le informazioni.'],
    ja: ['どのビーチにいますか？', '現在地を使う', 'またはリストから選ぶ', 'ビーチにはいません', '保存するのはビーチ名または地区名だけです。正確な位置は保存しません。', 'ありがとうございます。より多くの方への安全案内に役立てます。', '現在地を取得できませんでした。リストからビーチを選んでください。', '位置を確認中…', '回答は任意ですが、とても大切です。安全情報の伝え方の改善に役立ちます。'],
    ar: ['في أي شاطئ أنت؟', 'استخدام موقعي', 'أو اختر من القائمة', 'لست على الشاطئ', 'نحفظ فقط اسم الشاطئ أو الحي، ولا نحفظ موقعك الدقيق أبدًا.', 'شكرًا! إجابتك تساعد رجال الإطفاء على إرشاد المزيد من الناس.', 'تعذّر تحديد موقعك. اختر الشاطئ من القائمة.', 'جارٍ تحديد الموقع…', 'اختياري لكنه مهم: إجابتك تساعدنا على تحسين طريقة نشر المعلومات.'],
    ru: ['На каком вы пляже?', 'Определить моё местоположение', 'Или выберите из списка', 'Я не на пляже', 'Мы сохраняем только название пляжа или района, но не ваше точное местоположение.', 'Спасибо! Ваш ответ помогает спасателям информировать больше людей.', 'Не удалось определить местоположение. Выберите пляж из списка.', 'Определяем…', 'Необязательно, но важно: ваш ответ помогает нам лучше распространять информацию.'],
    hi: ['आप किस समुद्र तट पर हैं?', 'मेरी लोकेशन का उपयोग करें', 'या सूची से चुनें', 'मैं समुद्र तट पर नहीं हूँ', 'हम केवल समुद्र तट या मोहल्ले का नाम सहेजते हैं, आपकी सटीक स्थिति कभी नहीं।', 'धन्यवाद! आपका उत्तर अधिक लोगों का मार्गदर्शन करने में अग्निशमन दल की मदद करता है।', 'लोकेशन नहीं मिली। कृपया सूची से समुद्र तट चुनें।', 'लोकेशन खोजी जा रही है…', 'वैकल्पिक, लेकिन महत्वपूर्ण: आपका उत्तर जानकारी पहुँचाने के हमारे तरीके को बेहतर बनाने में मदद करता है।'],
    ko: ['어느 해변에 계신가요?', '내 위치 사용', '또는 목록에서 선택', '해변에 있지 않아요', '해변이나 동네 이름만 저장하며 정확한 위치는 저장하지 않습니다.', '감사합니다! 더 많은 분께 안전을 안내하는 데 도움이 됩니다.', '위치를 찾을 수 없습니다. 목록에서 해변을 선택해 주세요.', '위치 확인 중…', '선택 사항이지만 중요합니다. 답변은 안전 정보를 더 잘 알리는 데 도움이 됩니다.']
  };
  var D = window.RBS_PRAIAS, RIO = 'Rio de Janeiro';
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  function km(a, b, c, d) { var x = (b - d) * Math.cos(a * Math.PI / 180), y = a - c; return Math.sqrt(x * x + y * y) * 111.2; }

  // Posição → praia a até 1,2 km; senão, bairro da capital; senão, nada.
  function lugar(la, lo) {
    var melhor = null, i, q;
    D.c.forEach(function (g) { g.p.forEach(function (p) { for (i = 2; i < p.length; i += 2) { q = km(la, lo, p[i], p[i + 1]); if (!melhor || q < melhor.q) melhor = { q: q, praia: p[0], cid: g.c, zona: D.z[p[1]] || '' }; } }); });
    if (melhor && melhor.q <= 1.2) return { praia: melhor.praia, cid: melhor.cid, zona: melhor.zona, bairro: '' };
    var b = null;
    D.b.forEach(function (x) { q = km(la, lo, x[2], x[3]); if (q <= x[4] && (!b || q / x[4] < b.q)) b = { q: q / x[4], n: x[0], z: D.z[x[1]] }; });
    return b ? { praia: '', cid: RIO, zona: b.z, bairro: b.n } : { praia: '', cid: '', zona: '', bairro: '' };
  }

  function respondeu() { try { return !!sessionStorage.getItem('rbs-praia'); } catch (e) { return false; } }
  function html(lang) {
    try {
      if (!D || !window.RBS_RESPONDER || respondeu()) return '';
      var t = T[lang] || T.en;
      return '<section class="praia" id="praia" data-l="' + esc(lang) + '"><h2>' + esc(t[0]) + '</h2>'+ '<p class="praia-aviso">' + esc(t[8]) + '</p>' +
        '<button type="button" class="praia-gps" id="praia-gps"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span>' + esc(t[1]) + '</span></button>' +
        '<select id="praia-lista" aria-label="' + esc(t[2]) + '"><option value="">' + esc(t[2]) + '</option><option value="nao">' + esc(t[3]) + '</option>' +
        D.c.map(function (g, i) { return '<optgroup label="' + esc(g.c) + '">' + g.p.map(function (p, j) { return '<option value="' + i + '.' + j + '">' + esc(p[0]) + '</option>'; }).join('') + '</optgroup>'; }).join('') +
        '</select><p class="praia-nota" role="status">' + esc(t[4]) + '</p></section>';
    } catch (e) { return ''; }
  }
  function fim(r, como) {
    r.como = como;
    try { sessionStorage.setItem('rbs-praia', '1'); } catch (e) { /* modo privado */ }
    window.RBS_RESPONDER(r);
    var c = document.getElementById('praia');
    if (c) { c.className = 'praia ok'; c.innerHTML = '<p role="status">✓ ' + esc((T[c.dataset.l] || T.en)[5]) + '</p>'; }
  }
  document.addEventListener('change', function (ev) {
    if (ev.target.id !== 'praia-lista' || !ev.target.value) return;
    if (ev.target.value === 'nao') return fim({ praia: '', cid: '', zona: '', bairro: '' }, 'fora');
    var v = ev.target.value.split('.'), g = D.c[+v[0]], p = g.p[+v[1]];
    fim({ praia: p[0], cid: g.c, zona: D.z[p[1]] || '', bairro: '' }, 'lista');
  });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('#praia-gps');
    if (!b || b.disabled) return;
    var t = T[b.parentNode.dataset.l] || T.en, rot = b.querySelector('span');
    function falhou() { b.disabled = false; rot.textContent = t[1]; var n = b.parentNode.querySelector('.praia-nota'); n.textContent = t[6]; n.classList.add('alerta'); }
    if (!navigator.geolocation) return falhou();
    b.disabled = true; rot.textContent = t[7];
    navigator.geolocation.getCurrentPosition(function (p) {
      if (p.coords.accuracy > 2500) return falhou();   // "localização precisa" desligada: não dá para saber a praia
      fim(lugar(p.coords.latitude, p.coords.longitude), 'gps');
    }, falhou, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  });
  window.RBS_PRAIA = { html: html, lugar: lugar, textos: T };
})();
