// Course calculator ("Skonfiguruj swój kurs") on the homepage, Cennik and Zapisy: <form data-calc>.
// Prices are NOT typed here. Each one is read from the visible text of an element with data-cena="<key>"
// on the page (keys as in brief/ceny.json), so node tools/ceny.mjs checks them like every other price.
// Without JavaScript the form still works: radios and checkboxes are a normal form, and the summary
// shows the default configuration (standard course on a manual car, no extras ticked).
// With JavaScript a live promotion (data-promo-do not past) is ticked automatically when the course fits it.
(() => {
  const nbsp = ' ';
  const zl = (n) => `${n.toLocaleString('pl-PL')}${nbsp}zł`;
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' }); // YYYY-MM-DD

  document.querySelectorAll('form[data-calc]').forEach((form) => {
    const price = {};
    form.querySelectorAll('[data-cena]').forEach((el) => {
      const m = el.textContent.match(/(\d[\d\s ]*)\s*zł/);
      if (m && !(el.dataset.cena in price)) price[el.dataset.cena] = Number(m[1].replace(/\D/g, ''));
    });
    const el = form.elements;
    const promo = form.querySelector('[data-promo-do]');
    const promoLive = promo && today <= promo.dataset.promoDo;
    if (promo && !promoLive) { promo.hidden = true; el.promo.checked = false; }
    // A live promotion is applied by itself whenever the course qualifies for it. It stays off
    // only after the person unticks it (or arrives from a link that left it out).
    let promoDeclined = false;
    const hours = el.jazdy;
    const konfiguracja = el.konfiguracja;
    const out = (name) => form.querySelector(`[data-out="${name}"]`);
    const ekspres = form.querySelector('input[name="kurs"][value="ekspresowy"]');

    // Cennik / homepage → Zapisy: the chosen configuration arrives in the address
    // (?skrzynia=manual&kurs=standardowy&promo=tak&egzamin_praktyczny=tak&jazdy=2; a fee missing = unticked).
    const params = new URLSearchParams(window.location.search);
    if (params.has('skrzynia')) {
      const pick = (name, value) => { const r = form.querySelector(`input[name="${name}"][value="${CSS.escape(value || '')}"]`); if (r) r.checked = true; };
      pick('skrzynia', params.get('skrzynia'));
      pick('kurs', params.get('kurs'));
      if (el.promo) promoDeclined = params.get('promo') !== 'tak';
      form.querySelectorAll('input[data-oplata]').forEach((c) => { c.checked = params.has(c.name); });
      if (hours) hours.value = Math.max(0, Math.min(12, parseInt(params.get('jazdy'), 10) || 0));
    }

    const row = (dt, dd, cls) => {
      const d = document.createElement('div');
      if (cls) d.className = cls;
      const t = document.createElement('dt');
      const v = document.createElement('dd');
      t.textContent = dt;
      v.textContent = dd;
      d.append(t, v);
      return d;
    };

    function update() {
      const car = el.skrzynia.value || 'manual';
      const auto = car === 'automat';
      if (ekspres) {
        ekspres.disabled = auto;
        if (auto && ekspres.checked) form.querySelector('input[name="kurs"][value="standardowy"]').checked = true;
      }
      const type = el.kurs.value || 'standardowy';
      form.querySelectorAll('[data-show]').forEach((n) => { n.hidden = n.dataset.show !== car; });

      const promoFits = promoLive && car === 'manual' && type === 'standardowy';
      if (promo) {
        el.promo.checked = promoFits && !promoDeclined;
        el.promo.disabled = !promoFits;
        promo.classList.toggle('is-off', !promoFits);
      }
      const promoOn = promoFits && el.promo.checked;

      const baseKey = auto ? 'automat_standard' : type === 'ekspresowy' ? 'manual_ekspres' : 'manual_standard';
      const course = price[baseKey] || 0;
      const discount = promoOn ? price.promocja_rabat || 0 : 0;
      const h = Math.max(0, Math.min(12, parseInt(hours?.value, 10) || 0));
      const p1 = price[auto ? 'automat_1h' : 'manual_1h_kursant'] || 0;
      const p4 = price[auto ? 'automat_4h' : 'manual_4h_kursant'] || 0;
      const extra = Math.floor(h / 4) * p4 + (h % 4) * p1;

      const fees = [...form.querySelectorAll('input[data-oplata]')]
        .filter((c) => c.checked && !c.closest('[hidden]'))
        .map((c) => {
          const label = c.closest('label');
          return { name: label.querySelector('.calc-fee-name').textContent, cost: price[c.name] || 0, approx: /ok\./.test(label.querySelector('.calc-fee-price').textContent) };
        });
      const feeSum = fees.reduce((a, f) => a + f.cost, 0);
      const approx = fees.some((f) => f.approx);
      const total = course - discount + extra + feeSum;

      const name = `Kurs ${type} kat. B, ${auto ? 'automat (Skoda Kamiq)' : 'manual (Kia Rio 4)'}${promoOn ? ', z promocją' : ''}`;
      out('nazwa').textContent = name;
      const lines = out('linie');
      lines.replaceChildren(row(`Kurs ${type}`, zl(course)));
      if (discount) lines.append(row('Promocja', `−${zl(discount)}`, 'calc-minus'));
      if (h) lines.append(row(`Jazdy dodatkowe: ${h}${nbsp}h`, zl(extra)));
      if (fees.length) {
        lines.append(row('Opłaty poza kursem', `${approx ? 'ok. ' : ''}${zl(feeSum)}`, 'calc-group'));
        fees.forEach((f) => lines.append(row(f.name, `${f.approx ? 'ok. ' : ''}${zl(f.cost)}`, 'calc-sub-line')));
      }
      out('suma').textContent = `${approx ? 'ok. ' : ''}${zl(total)}`;

      if (konfiguracja) {
        konfiguracja.value = [
          name,
          `Kurs: ${zl(course)}${discount ? ` (promocja −${zl(discount)})` : ''}`,
          `Jazdy dodatkowe: ${h ? `${h} h, ${zl(extra)}` : 'brak'}`,
          `Opłaty poza kursem: ${fees.length ? fees.map((f) => `${f.name} ${zl(f.cost)}`).join(', ') : 'nic (ma już wszystko)'}`,
          `Razem: ${approx ? 'ok. ' : ''}${zl(total)}`,
        ].join('\n').replace(/ /g, ' ');
      }
    }

    form.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
      hours.value = Math.max(0, Math.min(12, (parseInt(hours.value, 10) || 0) + Number(b.dataset.step)));
      update();
    }));
    // 'input' on the checkbox runs before the form's own listener, so update() sees the choice.
    if (promo) el.promo.addEventListener('input', () => { promoDeclined = !el.promo.checked; });
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    form.addEventListener('reset', () => { promoDeclined = false; setTimeout(update); }); // after a sent sign-up (main.js resets the form)
    form.classList.add('calc-live');
    update();
    // Arrived from Cennik / homepage with a configuration: go straight to the contact details.
    if (params.has('skrzynia') && window.location.hash) {
      const target = form.querySelector(window.location.hash.replace(/[^#\w-]/g, ''));
      if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
    }
  });
})();
