(function (global) {
  'use strict';

  var TEMPLATES = [
    {
      id: 'classic',
      name: 'Classic Red-Green',
      subtitle: 'Evergreen & Holly',
      swatchPrimary: '#0E3A2C',
      swatchSecondary: '#C92A35',
      swatchAccent: '#E4BE68'
    },
    {
      id: 'snowy',
      name: 'Snowy Night Blue',
      subtitle: 'Moonlit Frost',
      swatchPrimary: '#0B1B3A',
      swatchSecondary: '#5FA8E8',
      swatchAccent: '#F7D98C'
    },
    {
      id: 'gold',
      name: 'Minimal Gold',
      subtitle: 'Foil & Ivory',
      swatchPrimary: '#FAF6EC',
      swatchSecondary: '#C89B3C',
      swatchAccent: '#2C241D'
    }
  ];

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function isWideChar(ch) {
    var code = ch.charCodeAt(0);
    return (
      (code >= 0x4E00 && code <= 0x9FFF) ||
      (code >= 0x3400 && code <= 0x4DBF) ||
      (code >= 0x3040 && code <= 0x30FF) ||
      (code >= 0xAC00 && code <= 0xD7AF) ||
      (code >= 0xFF00 && code <= 0xFFEF)
    );
  }

  /**
   * Estimate visual width units (Latin ~1, uppercase/wide ~1.15, CJK ~1.9).
   */
  function measureUnits(str) {
    var units = 0;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (isWideChar(ch)) {
        units += 1.85;
      } else if (ch >= 'A' && ch <= 'Z') {
        units += 1.15;
      } else if (ch === ' ') {
        units += 0.52;
      } else {
        units += 0.96;
      }
    }
    return units;
  }

  /**
   * Wrap text cleanly across English word boundaries and CJK characters.
   */
  function wrapText(text, maxUnits) {
    var cleaned = String(text || '').replace(/\r\n/g, '\n').trim();
    if (!cleaned) return [];

    var paragraphs = cleaned.split(/\n+/);
    var lines = [];

    for (var p = 0; p < paragraphs.length; p++) {
      var para = paragraphs[p].trim();
      if (!para) continue;

      // Tokenize into words, spaces, and individual CJK characters
      var tokens = [];
      var buf = '';
      for (var i = 0; i < para.length; i++) {
        var ch = para.charAt(i);
        if (isWideChar(ch)) {
          if (buf) {
            tokens.push(buf);
            buf = '';
          }
          tokens.push(ch);
        } else if (ch === ' ') {
          if (buf) {
            tokens.push(buf);
            buf = '';
          }
          tokens.push(' ');
        } else {
          buf += ch;
        }
      }
      if (buf) tokens.push(buf);

      var current = '';
      for (var t = 0; t < tokens.length; t++) {
        var tok = tokens[t];
        if (!current && tok === ' ') continue;
        var candidate = current + tok;
        if (measureUnits(candidate) <= maxUnits || !current) {
          current = candidate;
        } else {
          lines.push(current.trim());
          current = tok === ' ' ? '' : tok;
        }
      }
      if (current.trim()) {
        lines.push(current.trim());
      }
    }

    return lines;
  }

  /**
   * Pick dynamic font size & wrapping width so body fits cleanly in y = 635..875.
   */
  function layoutGreetingBody(text, baseMaxUnits) {
    var lines = wrapText(text, baseMaxUnits);
    var fontSize = 21.5;
    var lineHeight = 31;

    if (lines.length >= 10) {
      lines = wrapText(text, Math.round(baseMaxUnits * 1.24));
      fontSize = 16.5;
      lineHeight = 23.5;
    } else if (lines.length >= 8) {
      lines = wrapText(text, Math.round(baseMaxUnits * 1.16));
      fontSize = 18;
      lineHeight = 26;
    } else if (lines.length >= 6) {
      lines = wrapText(text, Math.round(baseMaxUnits * 1.07));
      fontSize = 19.5;
      lineHeight = 28;
    }

    if (lines.length > 10) {
      lines = lines.slice(0, 10);
      var last = lines[9];
      if (last.length > 3) {
        lines[9] = last.slice(0, last.length - 1).trim() + '…';
      }
    }

    return {
      lines: lines,
      fontSize: fontSize,
      lineHeight: lineHeight
    };
  }

  /**
   * Render an 8-point geometric star centered at (cx, cy).
   */
  function starPath(cx, cy, outerR, innerR, points) {
    var pts = points || 8;
    var d = [];
    for (var i = 0; i < pts * 2; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var angle = (Math.PI * i) / pts - Math.PI / 2;
      var x = (cx + Math.cos(angle) * r).toFixed(1);
      var y = (cy + Math.sin(angle) * r).toFixed(1);
      d.push((i === 0 ? 'M' : 'L') + x + ' ' + y);
    }
    return d.join(' ') + ' Z';
  }

  /**
   * Render an ornate 6-branch vector snowflake centered at (cx, cy).
   */
  function renderSnowflake(cx, cy, radius, stroke, opacity) {
    var branches = '';
    for (var i = 0; i < 6; i++) {
      var deg = i * 60;
      var r1 = (radius * 0.55).toFixed(1);
      var r2 = (radius * 0.78).toFixed(1);
      var arm = (radius * 0.28).toFixed(1);
      branches +=
        '<g transform="rotate(' + deg + ' ' + cx + ' ' + cy + ')">' +
        '<line x1="' + cx + '" y1="' + cy + '" x2="' + cx + '" y2="' + (cy - radius).toFixed(1) + '" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round"/>' +
        '<polyline points="' + (cx - Number(arm)).toFixed(1) + ',' + (cy - Number(r1) - Number(arm) * 0.6).toFixed(1) + ' ' + cx + ',' + (cy - Number(r1)).toFixed(1) + ' ' + (cx + Number(arm)).toFixed(1) + ',' + (cy - Number(r1) - Number(arm) * 0.6).toFixed(1) + '" fill="none" stroke="' + stroke + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polyline points="' + (cx - Number(arm) * 0.65).toFixed(1) + ',' + (cy - Number(r2) - Number(arm) * 0.45).toFixed(1) + ' ' + cx + ',' + (cy - Number(r2)).toFixed(1) + ' ' + (cx + Number(arm) * 0.65).toFixed(1) + ',' + (cy - Number(r2) - Number(arm) * 0.45).toFixed(1) + '" fill="none" stroke="' + stroke + '" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</g>';
    }
    return '<g opacity="' + opacity + '">' + branches + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (radius * 0.14).toFixed(1) + '" fill="' + stroke + '"/></g>';
  }

  /**
   * Render holly corner cluster at (x, y) with optional scale/rotation.
   */
  function renderHolly(x, y, rot) {
    return (
      '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')">' +
      '<path d="M0 0 C-14 -16,-32 -14,-36 2 C-24 2,-18 14,-24 24 C-8 20,-2 12,0 0 Z" fill="#1F6E43" stroke="#114629" stroke-width="1.2"/>' +
      '<path d="M0 0 C14 -16,32 -14,36 2 C24 2,18 14,24 24 C8 20,2 12,0 0 Z" fill="#2A8553" stroke="#114629" stroke-width="1.2"/>' +
      '<circle cx="-5" cy="4" r="5.5" fill="#D62D38"/>' +
      '<circle cx="6" cy="5" r="5.5" fill="#C2222D"/>' +
      '<circle cx="0" cy="-3" r="6" fill="#E63946"/>' +
      '<circle cx="-1.5" cy="-5" r="1.6" fill="#FFD6D9" opacity="0.85"/>' +
      '</g>'
    );
  }

  /**
   * Shared message block SVG markup inside y = 485..930.
   */
  function renderMessageZone(cardData, palette) {
    var headline = escapeXml(cardData.headline || 'Warmest Christmas Wishes');
    var salutation = escapeXml(cardData.salutation || ('Dear ' + (cardData.recipient || 'Friend') + ','));
    var signoff = escapeXml(cardData.signoff || 'Warmly,');
    var fromLine = escapeXml(cardData.from || 'Someone Special');
    var layout = layoutGreetingBody(cardData.greeting || '', palette.wrapUnits);

    // Dynamic headline font size if very long
    var headlineSize = headline.length > 26 ? 34 : 40;
    var bodyStartY = 640;
    var tspans = '';
    for (var i = 0; i < layout.lines.length; i++) {
      tspans +=
        '<text x="400" y="' + (bodyStartY + i * layout.lineHeight) + '" text-anchor="middle" ' +
        'font-family="\'Plus Jakarta Sans\', \'Segoe UI\', system-ui, sans-serif" ' +
        'font-size="' + layout.fontSize + '" font-weight="500" fill="' + palette.bodyColor + '">' +
        escapeXml(layout.lines[i]) +
        '</text>';
    }

    var signoffY = Math.max(878, bodyStartY + layout.lines.length * layout.lineHeight + 12);
    if (signoffY > 888) signoffY = 888;
    var fromY = signoffY + 30;

    return (
      '<g id="message-zone">' +
      // Headline zone: y = 485..555
      '<text x="400" y="532" text-anchor="middle" font-family="\'Fraunces\', \'Georgia\', serif" ' +
      'font-size="' + headlineSize + '" font-weight="700" fill="' + palette.headlineColor + '">' +
      headline +
      '</text>' +
      // Subtle divider
      '<line x1="250" y1="556" x2="550" y2="556" stroke="' + palette.dividerColor + '" stroke-width="1.2" opacity="0.7"/>' +
      '<path d="' + starPath(400, 556, 7, 3, 4) + '" fill="' + palette.accentColor + '"/>' +
      // Salutation
      '<text x="400" y="596" text-anchor="middle" font-family="\'Cormorant Garamond\', \'Georgia\', serif" ' +
      'font-style="italic" font-size="27" font-weight="700" fill="' + palette.salutationColor + '">' +
      salutation +
      '</text>' +
      // Greeting body lines
      tspans +
      // Sign-off + From
      '<text x="400" y="' + signoffY + '" text-anchor="middle" font-family="\'Cormorant Garamond\', \'Georgia\', serif" ' +
      'font-style="italic" font-size="22" font-weight="600" fill="' + palette.salutationColor + '">' +
      signoff +
      '</text>' +
      '<text x="400" y="' + fromY + '" text-anchor="middle" font-family="\'Fraunces\', \'Georgia\', serif" ' +
      'font-size="23" font-weight="700" fill="' + palette.fromColor + '">' +
      fromLine +
      '</text>' +
      '</g>'
    );
  }

  /**
   * Template 1: Classic Red-Green
   */
  function renderClassicSvg(cardData) {
    var stringLights = '';
    var bulbColors = ['#FF5252', '#FFD166', '#4CD986', '#FF9F43', '#FFD166', '#FF5252', '#4CD986', '#FFD166', '#FF5252'];
    for (var i = 0; i < 9; i++) {
      var t = i / 8;
      var bx = 95 + t * 610;
      var by = 52 + Math.sin(t * Math.PI) * 34;
      var col = bulbColors[i];
      stringLights +=
        '<circle cx="' + bx.toFixed(1) + '" cy="' + (by + 8).toFixed(1) + '" r="16" fill="' + col + '" opacity="0.22"/>' +
        '<rect x="' + (bx - 3).toFixed(1) + '" y="' + (by - 2).toFixed(1) + '" width="6" height="6" rx="1" fill="#2B2118"/>' +
        '<ellipse cx="' + bx.toFixed(1) + '" cy="' + (by + 9).toFixed(1) + '" rx="6" ry="8.5" fill="' + col + '"/>' +
        '<ellipse cx="' + (bx - 1.5).toFixed(1) + '" cy="' + (by + 6.5).toFixed(1) + '" rx="1.8" ry="3" fill="#FFFFFF" opacity="0.65"/>';
    }

    // Ornaments on tree
    var ornaments = [
      { x: 375, y: 205, c: '#E63946' },
      { x: 424, y: 215, c: '#F4C95D' },
      { x: 350, y: 270, c: '#F4C95D' },
      { x: 405, y: 262, c: '#E63946' },
      { x: 448, y: 280, c: '#FFF5D6' },
      { x: 325, y: 335, c: '#E63946' },
      { x: 382, y: 328, c: '#F4C95D' },
      { x: 432, y: 342, c: '#E63946' },
      { x: 472, y: 332, c: '#F4C95D' },
      { x: 348, y: 382, c: '#FFF5D6' },
      { x: 410, y: 386, c: '#E63946' },
      { x: 462, y: 380, c: '#F4C95D' }
    ];
    var ornamentSvg = '';
    for (var o = 0; o < ornaments.length; o++) {
      var orn = ornaments[o];
      ornamentSvg +=
        '<circle cx="' + orn.x + '" cy="' + orn.y + '" r="8.5" fill="' + orn.c + '" stroke="#5B1B1B" stroke-width="0.6"/>' +
        '<circle cx="' + (orn.x - 2.5) + '" cy="' + (orn.y - 2.5) + '" r="2.3" fill="#FFFFFF" opacity="0.65"/>';
    }

    // Falling snow dots
    var snowCoords = [
      [115, 130, 3], [168, 220, 4], [210, 145, 2.5], [250, 290, 3.5], [140, 360, 4],
      [660, 140, 3.5], [610, 225, 2.8], [690, 295, 4], [560, 165, 3], [645, 375, 3.2],
      [275, 195, 2.5], [520, 235, 2.5], [185, 420, 3], [615, 425, 3]
    ];
    var snowSvg = '';
    for (var s = 0; s < snowCoords.length; s++) {
      snowSvg += '<circle cx="' + snowCoords[s][0] + '" cy="' + snowCoords[s][1] + '" r="' + snowCoords[s][2] + '" fill="#FFF9EC" opacity="0.65"/>';
    }

    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1040" width="800" height="1040" role="img" aria-label="Classic Red-Green Christmas Card">' +
      '<defs>' +
      '<linearGradient id="classic-bg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#114635"/>' +
      '<stop offset="60%" stop-color="#0B2E22"/>' +
      '<stop offset="100%" stop-color="#071E16"/>' +
      '</linearGradient>' +
      '<radialGradient id="classic-glow" cx="50%" cy="28%" r="45%">' +
      '<stop offset="0%" stop-color="#F8D47A" stop-opacity="0.28"/>' +
      '<stop offset="100%" stop-color="#0B2E22" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<linearGradient id="classic-gold" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#F6DC93"/>' +
      '<stop offset="50%" stop-color="#D4A64A"/>' +
      '<stop offset="100%" stop-color="#B0812D"/>' +
      '</linearGradient>' +
      '</defs>' +
      // Background
      '<rect width="800" height="1040" rx="28" fill="url(#classic-bg)"/>' +
      '<rect width="800" height="1040" rx="28" fill="url(#classic-glow)"/>' +
      // Crimson & Gold Outer Borders
      '<rect x="20" y="20" width="760" height="1000" rx="20" fill="none" stroke="url(#classic-gold)" stroke-width="3"/>' +
      '<rect x="30" y="30" width="740" height="980" rx="15" fill="none" stroke="#C92A35" stroke-width="2" opacity="0.85"/>' +
      // Overhead String Lights
      '<path d="M70 46 Q400 112 730 46" fill="none" stroke="#221912" stroke-width="3"/>' +
      stringLights +
      snowSvg +
      renderSnowflake(135, 190, 22, '#FBF3DC', 0.45) +
      renderSnowflake(665, 195, 22, '#FBF3DC', 0.45) +
      // Tree shadow & snow base
      '<ellipse cx="400" cy="436" rx="175" ry="20" fill="#051711" opacity="0.6"/>' +
      '<ellipse cx="400" cy="430" rx="160" ry="15" fill="#F6F2E7" opacity="0.16"/>' +
      // Tree trunk
      '<rect x="380" y="385" width="40" height="46" rx="4" fill="#5D3A22"/>' +
      // 4-Tier Layered Christmas Tree
      '<polygon points="400,260 250,398 550,398" fill="#135235" stroke="#0C3824" stroke-width="2"/>' +
      '<polygon points="400,205 278,332 522,332" fill="#186642" stroke="#0C3824" stroke-width="2"/>' +
      '<polygon points="400,152 308,266 492,266" fill="#1E7B50" stroke="#0C3824" stroke-width="2"/>' +
      '<polygon points="400,108 338,200 462,200" fill="#258F5D" stroke="#0C3824" stroke-width="2"/>' +
      // Golden Tinsel Garlands
      '<path d="M350 186 Q400 210 450 186" fill="none" stroke="#F4CE6A" stroke-width="3" stroke-linecap="round" opacity="0.9"/>' +
      '<path d="M322 248 Q400 280 478 248" fill="none" stroke="#F4CE6A" stroke-width="3.2" stroke-linecap="round" opacity="0.9"/>' +
      '<path d="M294 316 Q400 356 506 316" fill="none" stroke="#F4CE6A" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>' +
      '<path d="M268 378 Q400 418 532 378" fill="none" stroke="#F4CE6A" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>' +
      // Tree Topper Star
      '<circle cx="400" cy="94" r="28" fill="#FFE68D" opacity="0.28"/>' +
      '<path d="' + starPath(400, 94, 24, 9, 8) + '" fill="url(#classic-gold)" stroke="#FFF5CF" stroke-width="1.2"/>' +
      ornamentSvg +
      // Wrapped Gift Boxes under tree
      // Gift 1 (Left Red)
      '<g transform="translate(274 388)">' +
      '<rect width="62" height="46" rx="4" fill="#C92A35" stroke="#8C1820" stroke-width="1.5"/>' +
      '<rect x="26" width="10" height="46" fill="#F4CE6A"/>' +
      '<rect y="18" width="62" height="9" fill="#F4CE6A"/>' +
      '<path d="M31 0 C22 -12,12 -6,26 0 M31 0 C40 -12,50 -6,36 0" fill="none" stroke="#F4CE6A" stroke-width="3"/>' +
      '</g>' +
      // Gift 2 (Right Gold)
      '<g transform="translate(462 392)">' +
      '<rect width="58" height="42" rx="4" fill="#E0B553" stroke="#9E7622" stroke-width="1.5"/>' +
      '<rect x="24" width="10" height="42" fill="#C92A35"/>' +
      '<rect y="16" width="58" height="9" fill="#C92A35"/>' +
      '<path d="M29 0 C20 -11,11 -5,24 0 M29 0 C38 -11,47 -5,34 0" fill="none" stroke="#C92A35" stroke-width="3"/>' +
      '</g>' +
      // Gift 3 (Front Cream)
      '<g transform="translate(342 402)">' +
      '<rect width="54" height="36" rx="4" fill="#FAF2DE" stroke="#B79E74" stroke-width="1.5"/>' +
      '<rect x="23" width="8" height="36" fill="#1F6E43"/>' +
      '<rect y="14" width="54" height="8" fill="#1F6E43"/>' +
      '</g>' +
      // Cream Vellum Message Medallion (y = 472..948)
      '<rect x="54" y="472" width="692" height="476" rx="22" fill="#FDF8EC" stroke="url(#classic-gold)" stroke-width="3"/>' +
      '<rect x="64" y="482" width="672" height="456" rx="16" fill="none" stroke="#C92A35" stroke-width="1.4" opacity="0.55"/>' +
      // Corner Holly Clusters
      renderHolly(72, 488, -25) +
      renderHolly(728, 488, 25) +
      renderHolly(72, 932, -155) +
      renderHolly(728, 932, 155) +
      renderMessageZone(cardData, {
        headlineColor: '#A81E28',
        salutationColor: '#134D36',
        bodyColor: '#2A221C',
        fromColor: '#A81E28',
        dividerColor: '#D4A64A',
        accentColor: '#C92A35',
        wrapUnits: 50
      }) +
      // Footer colophon stamp (y = 965..1005)
      '<text x="400" y="988" text-anchor="middle" font-family="\'Plus Jakarta Sans\', sans-serif" ' +
      'font-size="13" font-weight="600" letter-spacing="3.2" fill="#E8D297" opacity="0.88">MERRY SHIPMAS</text>' +
      '</svg>'
    );
  }

  /**
   * Template 2: Snowy Night Blue
   */
  function renderSnowySvg(cardData) {
    var stars = [
      [95, 78, 2.2], [155, 120, 1.5], [220, 68, 2.6], [305, 108, 1.8], [390, 72, 2.2],
      [485, 95, 1.6], [565, 65, 2.4], [645, 118, 1.9], [712, 82, 2.3], [122, 200, 1.8],
      [278, 178, 1.5], [440, 160, 2], [690, 185, 1.7], [520, 210, 1.4], [190, 275, 1.6]
    ];
    var starSvg = '';
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      starSvg += '<circle cx="' + st[0] + '" cy="' + st[1] + '" r="' + st[2] + '" fill="#FFF6D6" opacity="0.82"/>';
    }

    // Silhouette snowy pines along snowbanks
    function snowPine(cx, baseY, h, w) {
      return (
        '<g>' +
        '<polygon points="' + cx + ',' + (baseY - h) + ' ' + (cx - w / 2) + ',' + baseY + ' ' + (cx + w / 2) + ',' + baseY + '" fill="#102C52"/>' +
        '<polygon points="' + cx + ',' + (baseY - h) + ' ' + (cx - w * 0.23) + ',' + (baseY - h * 0.54) + ' ' + (cx + w * 0.23) + ',' + (baseY - h * 0.54) + '" fill="#DCEBFA" opacity="0.78"/>' +
        '</g>'
      );
    }

    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1040" width="800" height="1040" role="img" aria-label="Snowy Night Blue Christmas Card">' +
      '<defs>' +
      '<linearGradient id="snowy-sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#071128"/>' +
      '<stop offset="48%" stop-color="#112A56"/>' +
      '<stop offset="100%" stop-color="#1C4278"/>' +
      '</linearGradient>' +
      '<radialGradient id="moon-halo" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0%" stop-color="#FBE8A6" stop-opacity="0.45"/>' +
      '<stop offset="100%" stop-color="#112A56" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<linearGradient id="snow-hill-back" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#B8D5F0"/>' +
      '<stop offset="100%" stop-color="#7EAAD6"/>' +
      '</linearGradient>' +
      '<linearGradient id="snow-hill-front" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#F2F8FF"/>' +
      '<stop offset="100%" stop-color="#CBE1F7"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<rect width="800" height="1040" rx="28" fill="url(#snowy-sky)"/>' +
      '<rect x="22" y="22" width="756" height="996" rx="20" fill="none" stroke="#8CC2F5" stroke-width="1.6" opacity="0.45"/>' +
      starSvg +
      // Twinkling 4-point hero stars
      '<path d="' + starPath(240, 128, 12, 3, 4) + '" fill="#FDE69A" opacity="0.9"/>' +
      '<path d="' + starPath(490, 138, 10, 2.5, 4) + '" fill="#DCEEFF" opacity="0.85"/>' +
      // Crescent Moon
      '<circle cx="605" cy="145" r="88" fill="url(#moon-halo)"/>' +
      '<path d="M616 96 A48 48 0 1 0 656 178 A38 38 0 1 1 616 96 Z" fill="#FCE596"/>' +
      // 5 Intricate Crystalline Snowflakes
      renderSnowflake(145, 135, 34, '#D9EEFF', 0.85) +
      renderSnowflake(365, 185, 28, '#BFE0FF', 0.75) +
      renderSnowflake(685, 255, 26, '#D9EEFF', 0.72) +
      renderSnowflake(225, 265, 20, '#EBF6FF', 0.65) +
      renderSnowflake(495, 252, 22, '#EBF6FF', 0.68) +
      // Distant snowbank & pines
      '<path d="M22 410 Q220 330 440 375 T778 360 L778 465 L22 465 Z" fill="url(#snow-hill-back)"/>' +
      snowPine(125, 385, 88, 46) +
      snowPine(165, 392, 108, 54) +
      snowPine(210, 386, 74, 38) +
      snowPine(605, 380, 96, 48) +
      snowPine(655, 386, 118, 58) +
      snowPine(702, 382, 82, 42) +
      // Cozy Winter Cottage (center-right)
      '<g transform="translate(360 302)">' +
      // Chimney & smoke puffs
      '<rect x="64" y="8" width="14" height="32" fill="#324B6E"/>' +
      '<circle cx="71" cy="-2" r="5" fill="#DCEBFA" opacity="0.55"/>' +
      '<circle cx="77" cy="-12" r="7" fill="#DCEBFA" opacity="0.4"/>' +
      // House body
      '<rect x="12" y="42" width="84" height="62" rx="3" fill="#233E64" stroke="#162845" stroke-width="1.5"/>' +
      // Snow-covered roof
      '<polygon points="4,46 54,10 104,46" fill="#EEF6FF" stroke="#B7D4F0" stroke-width="2"/>' +
      // Glowing warm windows & door
      '<rect x="24" y="60" width="20" height="20" rx="2" fill="#FFCA63"/>' +
      '<line x1="34" y1="60" x2="34" y2="80" stroke="#7A4C14" stroke-width="1.6"/>' +
      '<line x1="24" y1="70" x2="44" y2="70" stroke="#7A4C14" stroke-width="1.6"/>' +
      '<rect x="64" y="60" width="20" height="20" rx="2" fill="#FFCA63"/>' +
      '<line x1="74" y1="60" x2="74" y2="80" stroke="#7A4C14" stroke-width="1.6"/>' +
      '<line x1="64" y1="70" x2="84" y2="70" stroke="#7A4C14" stroke-width="1.6"/>' +
      '<rect x="46" y="74" width="16" height="30" rx="2" fill="#7D4927"/>' +
      '<circle cx="58" cy="90" r="1.8" fill="#FDE69A"/>' +
      '</g>' +
      // Foreground snowdrift
      '<path d="M22 425 Q200 385 390 412 T778 400 L778 468 L22 468 Z" fill="url(#snow-hill-front)"/>' +
      // Frosted Midnight Glass Panel (y = 472..948)
      '<rect x="52" y="472" width="696" height="476" rx="22" fill="#0A1B3B" fill-opacity="0.88" stroke="#96CBFF" stroke-width="1.8" stroke-opacity="0.55"/>' +
      '<rect x="62" y="482" width="676" height="456" rx="16" fill="none" stroke="#F8DA8A" stroke-width="1" opacity="0.35"/>' +
      renderSnowflake(84, 504, 13, '#A7D5FF', 0.65) +
      renderSnowflake(716, 504, 13, '#A7D5FF', 0.65) +
      renderSnowflake(84, 916, 13, '#A7D5FF', 0.65) +
      renderSnowflake(716, 916, 13, '#A7D5FF', 0.65) +
      renderMessageZone(cardData, {
        headlineColor: '#FCE596',
        salutationColor: '#A9D6FF',
        bodyColor: '#F3F8FF',
        fromColor: '#FCE596',
        dividerColor: '#7DB9F2',
        accentColor: '#FCE596',
        wrapUnits: 50
      }) +
      // Footer colophon stamp
      '<text x="400" y="988" text-anchor="middle" font-family="\'Plus Jakarta Sans\', sans-serif" ' +
      'font-size="13" font-weight="600" letter-spacing="3.2" fill="#BFE0FF" opacity="0.88">MERRY SHIPMAS</text>' +
      '</svg>'
    );
  }

  /**
   * Template 3: Minimal Gold
   */
  function renderGoldSvg(cardData) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1040" width="800" height="1040" role="img" aria-label="Minimal Gold Christmas Card">' +
      '<defs>' +
      '<linearGradient id="paper-bg" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#FCF9F2"/>' +
      '<stop offset="55%" stop-color="#F7F1E3"/>' +
      '<stop offset="100%" stop-color="#EFE5D1"/>' +
      '</linearGradient>' +
      '<linearGradient id="foil-gold" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#9B6E23"/>' +
      '<stop offset="35%" stop-color="#DFBA62"/>' +
      '<stop offset="70%" stop-color="#B98B32"/>' +
      '<stop offset="100%" stop-color="#E6C97A"/>' +
      '</linearGradient>' +
      '</defs>' +
      // Cotton paper base
      '<rect width="800" height="1040" rx="28" fill="url(#paper-bg)"/>' +
      // Double Hairline Metallic Gold Foil Frame
      '<rect x="28" y="28" width="744" height="984" rx="18" fill="none" stroke="url(#foil-gold)" stroke-width="2.2"/>' +
      '<rect x="40" y="40" width="720" height="960" rx="12" fill="none" stroke="url(#foil-gold)" stroke-width="1" opacity="0.75"/>' +
      // Art-Deco Corner Diamonds
      '<path d="' + starPath(40, 40, 9, 4, 4) + '" fill="url(#foil-gold)"/>' +
      '<path d="' + starPath(760, 40, 9, 4, 4) + '" fill="url(#foil-gold)"/>' +
      '<path d="' + starPath(40, 1000, 9, 4, 4) + '" fill="url(#foil-gold)"/>' +
      '<path d="' + starPath(760, 1000, 9, 4, 4) + '" fill="url(#foil-gold)"/>' +
      // Delicate Botanical Gold Sprigs flanking emblem
      '<g stroke="url(#foil-gold)" fill="none" stroke-width="1.6" stroke-linecap="round" opacity="0.85">' +
      '<path d="M190 365 Q215 300 265 255"/>' +
      '<path d="M214 322 Q195 308 190 292"/>' +
      '<path d="M234 295 Q218 282 214 265"/>' +
      '<path d="M218 320 Q236 320 248 310"/>' +
      '<path d="M610 365 Q585 300 535 255"/>' +
      '<path d="M586 322 Q605 308 610 292"/>' +
      '<path d="M566 295 Q582 282 586 265"/>' +
      '<path d="M582 320 Q564 320 552 310"/>' +
      '</g>' +
      // Subtle geometric halo circle behind minimal tree
      '<circle cx="400" cy="285" r="142" fill="none" stroke="url(#foil-gold)" stroke-width="1" stroke-dasharray="4 6" opacity="0.75"/>' +
      // Minimalist Geometric Gold Pine Tree (fine line art)
      '<g fill="none" stroke="url(#foil-gold)" stroke-linecap="round" stroke-linejoin="round">' +
      '<polygon points="400,148 346,236 454,236" stroke-width="2.2"/>' +
      '<polygon points="400,194 316,304 484,304" stroke-width="2.2"/>' +
      '<polygon points="400,252 286,376 514,376" stroke-width="2.2"/>' +
      '<line x1="400" y1="376" x2="400" y2="418" stroke-width="2.6"/>' +
      '<line x1="365" y1="418" x2="435" y2="418" stroke-width="2"/>' +
      // Delicate diagonal gold lines inside tree
      '<line x1="358" y1="270" x2="442" y2="270" stroke-width="1.1" opacity="0.65"/>' +
      '<line x1="322" y1="340" x2="478" y2="340" stroke-width="1.1" opacity="0.65"/>' +
      '</g>' +
      // Elongated 8-point North Star
      '<path d="M400 74 L406 108 L434 114 L406 120 L400 154 L394 120 L366 114 L394 108 Z" fill="url(#foil-gold)"/>' +
      '<path d="M400 94 L415 99 L405 114 L415 129 L400 124 L385 129 L395 114 L385 99 Z" fill="url(#foil-gold)" opacity="0.65"/>' +
      // Minimalist small accent stars
      '<path d="' + starPath(288, 175, 8, 2.5, 4) + '" fill="url(#foil-gold)" opacity="0.75"/>' +
      '<path d="' + starPath(512, 175, 8, 2.5, 4) + '" fill="url(#foil-gold)" opacity="0.75"/>' +
      '<circle cx="348" cy="236" r="3.5" fill="url(#foil-gold)"/>' +
      '<circle cx="452" cy="236" r="3.5" fill="url(#foil-gold)"/>' +
      '<circle cx="316" cy="304" r="3.5" fill="url(#foil-gold)"/>' +
      '<circle cx="484" cy="304" r="3.5" fill="url(#foil-gold)"/>' +
      // Subtle ivory inner hairline panel for typography
      '<rect x="64" y="472" width="672" height="468" rx="14" fill="#FFFFFF" fill-opacity="0.45" stroke="url(#foil-gold)" stroke-width="1.2"/>' +
      renderMessageZone(cardData, {
        headlineColor: '#2C241D',
        salutationColor: '#9C7024',
        bodyColor: '#3B3128',
        fromColor: '#2C241D',
        dividerColor: '#C89B3C',
        accentColor: '#C89B3C',
        wrapUnits: 50
      }) +
      // Gold Monogram Wax-style Seal + Colophon
      '<circle cx="400" cy="968" r="14" fill="none" stroke="url(#foil-gold)" stroke-width="1.4"/>' +
      '<text x="400" y="972.5" text-anchor="middle" font-family="\'Fraunces\', serif" font-size="11" font-weight="700" fill="#9C7024">MS</text>' +
      '<text x="400" y="996" text-anchor="middle" font-family="\'Plus Jakarta Sans\', sans-serif" ' +
      'font-size="11" font-weight="600" letter-spacing="3.5" fill="#9C7024" opacity="0.9">MERRY SHIPMAS</text>' +
      '</svg>'
    );
  }

  function renderCardSvg(cardData, templateId) {
    var data = cardData || {};
    if (templateId === 'snowy') return renderSnowySvg(data);
    if (templateId === 'gold') return renderGoldSvg(data);
    return renderClassicSvg(data);
  }

  /**
   * Export pure SVG string to high-resolution 1200x1560 PNG download.
   */
  function exportCardToPng(svgString, filename) {
    var safeName = filename || 'merry-shipmas-card.png';

    var waitFonts = (document.fonts && document.fonts.ready)
      ? Promise.race([
          document.fonts.ready,
          new Promise(function (resolve) { setTimeout(resolve, 600); })
        ])
      : Promise.resolve();

    return waitFonts.then(function () {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        var svgDataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);

        img.onload = function () {
          try {
            var canvas = document.createElement('canvas');
            canvas.width = 1200;
            canvas.height = 1560;
            var ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            var triggerDownload = function (href, revokeAfter) {
              var a = document.createElement('a');
              a.href = href;
              a.download = safeName;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              if (revokeAfter) {
                setTimeout(function () { URL.revokeObjectURL(href); }, 1500);
              }
              resolve({ ok: true, filename: safeName });
            };

            if (canvas.toBlob) {
              canvas.toBlob(function (blob) {
                if (!blob) {
                  triggerDownload(canvas.toDataURL('image/png'), false);
                  return;
                }
                var url = URL.createObjectURL(blob);
                triggerDownload(url, true);
              }, 'image/png');
            } else {
              triggerDownload(canvas.toDataURL('image/png'), false);
            }
          } catch (err) {
            reject(err);
          }
        };

        img.onerror = function () {
          reject(new Error('Could not rasterize card SVG to PNG.'));
        };

        img.src = svgDataUrl;
      });
    });
  }

  global.ShipmasCards = {
    TEMPLATES: TEMPLATES,
    renderCardSvg: renderCardSvg,
    exportCardToPng: exportCardToPng,
    wrapText: wrapText,
    escapeXml: escapeXml
  };
})(window);
