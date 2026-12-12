(function () {
  'use strict';

  var G = window.ShipmasGreetings;
  var C = window.ShipmasCards;

  var state = {
    recipient: 'Mom',
    from: '',
    mood: 'warm',
    customMessage: '',
    templateId: 'classic',
    seed: 20261225,
    cardData: null,
    isSharedView: false
  };

  var els = {};
  var toastTimer = null;

  function encodeSharePayload(payload) {
    var json = JSON.stringify(payload);
    var bytes = new TextEncoder().encode(json);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeSharePayload(encoded) {
    if (!encoded) return null;
    var b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    var json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  }

  function readShareHash() {
    var hash = window.location.hash || '';
    if (hash.indexOf('#card=') !== 0) return null;
    try {
      var raw = hash.slice(6);
      var data = decodeSharePayload(raw);
      if (data && typeof data === 'object') return data;
    } catch (e) {
      return null;
    }
    return null;
  }

  function buildShareUrl() {
    var payload = {
      r: state.recipient,
      f: state.from,
      m: state.mood,
      c: state.customMessage,
      t: state.templateId,
      s: state.seed,
      g: state.cardData ? state.cardData.greeting : ''
    };
    var encoded = encodeSharePayload(payload);
    var base = window.location.href.split('#')[0];
    return base + '#card=' + encoded;
  }

  function syncUrlHash() {
    try {
      var url = buildShareUrl();
      var hashPart = '#' + url.split('#')[1];
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', hashPart);
      }
    } catch (e) {
      // Ignore if running in restricted context
    }
  }

  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.hidden = true;
    }, 2600);
  }

  function triggerSparkleReveal() {
    if (!els.cardTiltFrame) return;
    els.cardTiltFrame.classList.remove('is-revealing');
    void els.cardTiltFrame.offsetWidth;
    els.cardTiltFrame.classList.add('is-revealing');

    if (els.sparkleBurst) {
      els.sparkleBurst.innerHTML = '';
      var count = 10;
      for (var i = 0; i < count; i++) {
        var dot = document.createElement('span');
        dot.className = 'sparkle-dot';
        var left = 18 + Math.random() * 64;
        var top = 16 + Math.random() * 52;
        var tx = (Math.random() - 0.5) * 90;
        var ty = (Math.random() - 0.5) * 90;
        dot.style.left = left + '%';
        dot.style.top = top + '%';
        dot.style.setProperty('--tx', tx.toFixed(1) + 'px');
        dot.style.setProperty('--ty', ty.toFixed(1) + 'px');
        els.sparkleBurst.appendChild(dot);
      }
      setTimeout(function () {
        if (els.sparkleBurst) els.sparkleBurst.innerHTML = '';
      }, 600);
    }
  }

  function renderRecipientChips() {
    els.recipientChips.innerHTML = '';
    G.QUICK_RECIPIENTS.forEach(function (label) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn' + (state.recipient.trim().toLowerCase() === label.toLowerCase() ? ' is-active' : '');
      btn.textContent = label;
      btn.addEventListener('click', function () {
        state.recipient = label;
        els.recipientInput.value = label;
        updateActiveChips();
      });
      els.recipientChips.appendChild(btn);
    });
  }

  function updateActiveChips() {
    var current = (els.recipientInput.value || '').trim().toLowerCase();
    var chips = els.recipientChips.querySelectorAll('.chip-btn');
    chips.forEach(function (chip) {
      chip.classList.toggle('is-active', chip.textContent.toLowerCase() === current);
    });
  }

  function renderMoodButtons() {
    els.moodGrid.innerHTML = '';
    G.MOODS.forEach(function (m) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mood-card' + (state.mood === m.id ? ' is-selected' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', state.mood === m.id ? 'true' : 'false');
      btn.dataset.mood = m.id;
      btn.innerHTML =
        '<span class="mood-emoji" aria-hidden="true">' + m.icon + '</span>' +
        '<span class="mood-meta"><strong>' + m.label + '</strong><small>' + m.tagline + '</small></span>';
      btn.addEventListener('click', function () {
        state.mood = m.id;
        updateMoodButtons();
        generateCard({ newSeed: true, animate: true });
      });
      els.moodGrid.appendChild(btn);
    });
  }

  function updateMoodButtons() {
    var cards = els.moodGrid.querySelectorAll('.mood-card');
    cards.forEach(function (btn) {
      var active = btn.dataset.mood === state.mood;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
  }

  function renderTemplateSwitcher() {
    els.templateSwitcher.innerHTML = '';
    C.TEMPLATES.forEach(function (tpl) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'template-btn' + (state.templateId === tpl.id ? ' is-active' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', state.templateId === tpl.id ? 'true' : 'false');
      btn.dataset.template = tpl.id;
      btn.innerHTML =
        '<span class="template-swatch" style="background:' + tpl.swatchPrimary + ';">' +
        '<span class="template-swatch-accent" style="background:' + tpl.swatchSecondary + ';border-color:' + tpl.swatchAccent + ';"></span>' +
        '</span>' +
        '<span class="template-meta"><strong>' + tpl.name + '</strong><small>' + tpl.subtitle + '</small></span>';
      btn.addEventListener('click', function () {
        state.templateId = tpl.id;
        updateTemplateButtons();
        renderCardPreview();
        syncUrlHash();
      });
      els.templateSwitcher.appendChild(btn);
    });
  }

  function updateTemplateButtons() {
    var btns = els.templateSwitcher.querySelectorAll('.template-btn');
    btns.forEach(function (btn) {
      var active = btn.dataset.template === state.templateId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
  }

  function updateSentenceBadge(text) {
    var count = G.countSentences(text);
    els.sentenceBadge.textContent = count + (count === 1 ? ' sentence' : ' sentences');
  }

  function renderCardPreview() {
    if (!state.cardData) return;
    var svg = C.renderCardSvg(state.cardData, state.templateId);
    els.cardSvgContainer.innerHTML = svg;
  }

  function generateCard(opts) {
    var options = opts || {};
    state.recipient = (els.recipientInput.value || '').trim() || 'Friend';
    state.from = (els.fromInput.value || '').trim();
    state.customMessage = (els.customMessage.value || '').trim();

    if (options.newSeed) {
      state.seed = (Math.floor(Math.random() * 900000000) + 100000) >>> 0;
    }

    state.cardData = G.generateGreeting({
      recipient: state.recipient,
      from: state.from,
      mood: state.mood,
      customMessage: state.customMessage,
      seed: state.seed
    });

    if (options.overrideGreeting) {
      state.cardData.greeting = options.overrideGreeting;
    }

    els.greetingEditor.value = state.cardData.greeting;
    updateSentenceBadge(state.cardData.greeting);
    renderCardPreview();
    syncUrlHash();

    if (options.animate) {
      triggerSparkleReveal();
    }

    if (options.scrollOnMobile && window.innerWidth < 960 && els.previewStage) {
      els.previewStage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg);
      }).catch(function () {
        fallbackCopy(text, successMsg);
      });
    }
    fallbackCopy(text, successMsg);
    return Promise.resolve();
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (e) {
      showToast('Copy failed — please select and copy manually.');
    }
    document.body.removeChild(ta);
  }

  function init() {
    els = {
      form: document.getElementById('card-form'),
      recipientInput: document.getElementById('recipient-input'),
      recipientChips: document.getElementById('recipient-chips'),
      fromInput: document.getElementById('from-input'),
      moodGrid: document.getElementById('mood-grid'),
      customMessage: document.getElementById('custom-message'),
      customCharCount: document.getElementById('custom-char-count'),
      generateBtn: document.getElementById('generate-btn'),
      remixBtn: document.getElementById('remix-btn'),
      previewStage: document.getElementById('preview-stage'),
      templateSwitcher: document.getElementById('template-switcher'),
      cardTiltFrame: document.getElementById('card-tilt-frame'),
      sparkleBurst: document.getElementById('sparkle-burst'),
      cardSvgContainer: document.getElementById('card-svg-container'),
      greetingEditor: document.getElementById('greeting-editor'),
      sentenceBadge: document.getElementById('sentence-badge'),
      downloadPngBtn: document.getElementById('download-png-btn'),
      copyTextBtn: document.getElementById('copy-text-btn'),
      copyLinkBtn: document.getElementById('copy-link-btn'),
      sharedBanner: document.getElementById('shared-banner'),
      dismissSharedBtn: document.getElementById('dismiss-shared-btn'),
      toast: document.getElementById('toast')
    };

    var shared = readShareHash();
    if (shared) {
      state.recipient = shared.r || 'Friend';
      state.from = shared.f || '';
      state.mood = shared.m || 'warm';
      state.customMessage = shared.c || '';
      state.templateId = shared.t || 'classic';
      state.seed = shared.s || 20261225;
      state.isSharedView = true;

      els.recipientInput.value = state.recipient;
      els.fromInput.value = state.from;
      els.customMessage.value = state.customMessage;
      els.sharedBanner.hidden = false;
    }

    els.customCharCount.textContent = els.customMessage.value.length + ' / 180';

    renderRecipientChips();
    renderMoodButtons();
    renderTemplateSwitcher();

    generateCard({
      newSeed: false,
      animate: false,
      overrideGreeting: shared && shared.g ? shared.g : null
    });

    // Event bindings
    els.recipientInput.addEventListener('input', updateActiveChips);

    els.customMessage.addEventListener('input', function () {
      els.customCharCount.textContent = els.customMessage.value.length + ' / 180';
    });

    els.form.addEventListener('submit', function (e) {
      e.preventDefault();
      generateCard({ newSeed: true, animate: true, scrollOnMobile: true });
      showToast('Fresh Christmas card generated!');
    });

    els.remixBtn.addEventListener('click', function () {
      generateCard({ newSeed: true, animate: true, scrollOnMobile: false });
      showToast('Greeting remixed!');
    });

    els.greetingEditor.addEventListener('input', function () {
      if (!state.cardData) return;
      state.cardData.greeting = els.greetingEditor.value;
      updateSentenceBadge(state.cardData.greeting);
      renderCardPreview();
      syncUrlHash();
    });

    els.downloadPngBtn.addEventListener('click', function () {
      if (!state.cardData) return;
      var svg = C.renderCardSvg(state.cardData, state.templateId);
      var slug = (state.recipient || 'friend')
        .toLowerCase()
        .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
        .replace(/^-|-$/g, '') || 'card';
      var filename = 'merry-shipmas-' + slug + '.png';

      els.downloadPngBtn.disabled = true;
      C.exportCardToPng(svg, filename)
        .then(function () {
          showToast('PNG card downloaded!');
        })
        .catch(function () {
          showToast('Could not export PNG in this browser.');
        })
        .finally(function () {
          els.downloadPngBtn.disabled = false;
        });
    });

    els.copyTextBtn.addEventListener('click', function () {
      if (!state.cardData) return;
      var fullText =
        state.cardData.salutation + '\n\n' +
        state.cardData.greeting + '\n\n' +
        state.cardData.signoff + '\n' +
        state.cardData.from;
      copyToClipboard(fullText, 'Greeting copied to clipboard!');
    });

    els.copyLinkBtn.addEventListener('click', function () {
      var shareUrl = buildShareUrl();
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && navigator.share) {
        navigator.share({
          title: 'Merry Shipmas Card for ' + state.recipient,
          text: state.cardData ? state.cardData.greeting : 'Merry Christmas!',
          url: shareUrl
        }).catch(function () {
          copyToClipboard(shareUrl, 'Share link copied!');
        });
      } else {
        copyToClipboard(shareUrl, 'Share link copied!');
      }
    });

    els.dismissSharedBtn.addEventListener('click', function () {
      els.sharedBanner.hidden = true;
      els.recipientInput.focus();
    });

    window.addEventListener('hashchange', function () {
      var updated = readShareHash();
      if (updated) {
        state.recipient = updated.r || 'Friend';
        state.from = updated.f || '';
        state.mood = updated.m || 'warm';
        state.customMessage = updated.c || '';
        state.templateId = updated.t || 'classic';
        state.seed = updated.s || 20261225;

        els.recipientInput.value = state.recipient;
        els.fromInput.value = state.from;
        els.customMessage.value = state.customMessage;
        updateActiveChips();
        updateMoodButtons();
        updateTemplateButtons();
        generateCard({ newSeed: false, animate: false, overrideGreeting: updated.g || null });
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
