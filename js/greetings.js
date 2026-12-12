(function (global) {
  'use strict';

  var MOODS = [
    { id: 'warm', label: 'Warm', icon: '🕯️', tagline: 'Heartfelt & cozy' },
    { id: 'funny', label: 'Funny', icon: '🦌', tagline: 'Playful & witty' },
    { id: 'formal', label: 'Formal', icon: '✨', tagline: 'Polished & gracious' },
    { id: 'romantic', label: 'Romantic', icon: '💫', tagline: 'Tender & glowing' }
  ];

  var QUICK_RECIPIENTS = [
    'Mom',
    'Best Friend',
    'Colleague',
    'Partner',
    'Dad',
    'Mentor',
    'Family'
  ];

  /**
   * Deterministic Mulberry32 PRNG keyed on a 32-bit seed.
   */
  function createRng(seed) {
    var a = (Number(seed) >>> 0) || 12252026;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pick(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }

  /**
   * Detect relationship category from recipient label (supports English & Chinese).
   */
  function detectRelationship(recipient) {
    var raw = (recipient || '').trim();
    var lower = raw.toLowerCase();
    if (!raw) return 'general';

    var partnerKeys = [
      'partner', 'wife', 'husband', 'girlfriend', 'boyfriend', 'spouse',
      'fiance', 'fiancé', 'fiancee', 'fiancée', 'babe', 'honey', 'love',
      'darling', 'sweetheart', 'soulmate', 'crush',
      '爱人', '老婆', '老公', '对象', '女友', '男友', '恋人', '亲爱的', '宝贝', '另一半'
    ];
    var familyKeys = [
      'mom', 'mum', 'mother', 'dad', 'father', 'parents', 'family', 'sister',
      'brother', 'sis', 'bro', 'grandma', 'grandpa', 'grandmother', 'grandfather',
      'aunt', 'uncle', 'cousin', 'son', 'daughter', 'niece', 'nephew',
      '妈', '爸', '母', '父', '姐', '妹', '哥', '弟', '家', '奶奶', '爷爷', '外婆', '外公', '女儿', '儿子'
    ];
    var colleagueKeys = [
      'colleague', 'coworker', 'co-worker', 'boss', 'manager', 'director',
      'team', 'teammate', 'client', 'partner', 'mentor', 'teacher', 'professor',
      'lead', 'founder', 'ceo', 'exec', 'staff',
      '同事', '领导', '老板', '经理', '总监', '团队', '客户', '导师', '老师', '教授', '伙伴'
    ];
    var friendKeys = [
      'friend', 'bestie', 'bff', 'buddy', 'pal', 'mate', 'roommate', 'bro',
      '朋友', '好友', '闺蜜', '兄弟', '老铁', '同学', '死党', '发小'
    ];

    // Check partner first so "partner" isn't shadowed
    for (var i = 0; i < partnerKeys.length; i++) {
      if (lower.indexOf(partnerKeys[i]) !== -1) {
        // Distinguish "business partner"
        if (lower.indexOf('business') !== -1 || lower.indexOf('work') !== -1) {
          return 'colleague';
        }
        return 'partner';
      }
    }
    for (var j = 0; j < familyKeys.length; j++) {
      if (lower.indexOf(familyKeys[j]) !== -1) return 'family';
    }
    for (var k = 0; k < colleagueKeys.length; k++) {
      if (lower.indexOf(colleagueKeys[k]) !== -1) return 'colleague';
    }
    for (var m = 0; m < friendKeys.length; m++) {
      if (lower.indexOf(friendKeys[m]) !== -1) return 'friend';
    }
    return 'general';
  }

  var RELATIONSHIP_FLAVOR = {
    family: {
      warm: 'having you in my life makes every season feel like home',
      funny: 'surviving another year of family group chats with grace',
      formal: 'your enduring kindness and guidance mean more than words can express',
      romantic: 'our home shines brighter because of your warmth'
    },
    partner: {
      warm: 'every quiet winter evening feels softer and brighter beside you',
      funny: 'you are still the only person I would share my last gingerbread cookie with',
      formal: 'walking through this year together has been my greatest privilege',
      romantic: 'being wrapped in your love is the finest gift any December could bring'
    },
    colleague: {
      warm: 'working alongside you has made even the busiest weeks a genuine joy',
      funny: 'you survived another year of calendar invites and still kept your sense of humor',
      formal: 'your professionalism, generosity, and dedication elevated our entire year',
      romantic: 'even across busy days, your warmth and steady presence bring quiet magic'
    },
    friend: {
      warm: 'your laughter and loyalty turn ordinary days into favorite memories',
      funny: 'no one else could make chaos look quite as festive as we do',
      formal: 'your friendship remains one of the finest constants of the year',
      romantic: 'every shared moment with you carries an effortless, golden glow'
    },
    general: {
      warm: 'your kindness brings genuine light to everyone lucky enough to know you',
      funny: 'you deserve extra cocoa, zero alarms, and only the good holiday snacks',
      formal: 'your thoughtful presence has been deeply appreciated throughout the year',
      romantic: 'you bring a quiet, unforgettable sparkle to this winter season'
    }
  };

  var POOLS = {
    warm: {
      headlines: [
        'Warmest Christmas Wishes',
        'Peace, Joy & Candlelight',
        'A Cozy Christmas Note',
        'Seasons of Warmth'
      ],
      salutations: [
        'Dear {name},',
        'Dearest {name},',
        'To wonderful {name},'
      ],
      signoffs: [
        'With warmth and love,',
        'Warmly yours,',
        'With all my heart,'
      ],
      openers: [
        'As winter settles softly outside, {relFlavor}, and I wanted to send you a quiet pocket of holiday warmth.',
        'Christmas always invites us to pause and cherish what matters most, and {relFlavor}.',
        'May the glow of twinkling lights wrap around your home tonight, because {relFlavor}.',
        'Sending you the softest fireside wishes this December—{relFlavor}.',
        'With pine needles in the air and snowlight on the windows, I am grateful that {relFlavor}.',
        'Before the year turns its final page, I wanted you to know that {relFlavor}.'
      ],
      middles: [
        'I hope your holidays unfold slowly with steaming mugs, unhurried conversations, and comfort that lingers.',
        'May every room you step into feel a little brighter, calmer, and filled with familiar laughter.',
        'Here is to slow mornings, golden candlelight, and moments that feel like a deep breath.',
        'May this season wrap you in peace, good health, and the quiet certainty that you are deeply appreciated.',
        'Wishing you tables full of good food, songs that bring back happy memories, and restful winter nights.',
        'May the gentle magic of Christmas meet you right where you are and stay well into the new year.'
      ],
      closers: [
        'Wishing you a deeply joyful Christmas and a luminous year ahead.',
        'May your new year bloom with kindness, health, and small everyday wonders.',
        'Sending you endless peace and warmth this Christmas and always.',
        'Have the coziest, happiest Christmas surrounded by everything you love.',
        'May every wish you whisper beneath the tree find its way home to you.',
        'Here is to a bright, gentle, and unforgettable holiday season.'
      ]
    },
    funny: {
      headlines: [
        'Sleigh the Holidays!',
        'Naughty List? Never Heard of It',
        'Merry & Slightly Chaotic',
        'All I Want Is More Cocoa'
      ],
      salutations: [
        'Hey {name}!',
        'Dear {name},',
        'To my favorite human, {name},'
      ],
      signoffs: [
        'Eat a cookie for me,',
        'Cheers & reindeer vibes,',
        'Festively yours,'
      ],
      openers: [
        'Official holiday verdict: {relFlavor}, which easily earns you top-tier status on the Nice List.',
        'Santa checked his spreadsheet twice and confirmed that {relFlavor}.',
        'Let us be honest—{relFlavor}, and that deserves extra marshmallows in your hot chocolate.',
        'Breaking North Pole news: {relFlavor}, so you are legally entitled to skip all chores this week.',
        'Before the fruitcake starts circulating again, remember that {relFlavor}.',
        'In a season full of tangled fairy lights and suspiciously loud sweaters, {relFlavor}.'
      ],
      middles: [
        'May your battery stay at 100%, your relatives avoid awkward questions, and your snacks remain strictly hidden from freeloaders.',
        'I hope your presents are wrapped better than mine and your naps last longer than any holiday movie.',
        'May your gravy never lump, your Amazon deliveries arrive on time, and your festive playlist hit zero repeats.',
        'Wishing you elastic waistbands, zero alarm clocks, and at least one gift you do not have to pretend to love.',
        'May the cookies stay soft, the Wi-Fi stay strong, and the holiday chaos stay delightfully entertaining.',
        'Here is to festive carbs that mysteriously have zero calories between December 24th and New Year’s Day.'
      ],
      closers: [
        'Have a ridiculously merry Christmas and an even funnier New Year!',
        'Go sleigh this holiday season like the legend you are.',
        'Stay cozy, stay iconic, and save me the corner brownie!',
        'Wishing you maximum joy and minimum dishwashing this Christmas!',
        'Merry Christmas—may your holidays be brighter than your neighbor’s inflatable lawn display!',
        'Cheers to wrapping up the year with big laughs and zero stress!'
      ]
    },
    formal: {
      headlines: [
        'Season’s Greetings',
        'With Warmest Regards',
        'Joy & Prosperity This Season',
        'Happy Holidays & Best Wishes'
      ],
      salutations: [
        'Dear {name},',
        'Warm greetings, {name},',
        'To {name},'
      ],
      signoffs: [
        'With warmest regards,',
        'Sincerely yours,',
        'With gratitude and best wishes,'
      ],
      openers: [
        'As this remarkable year draws to a close, {relFlavor}.',
        'During this season of reflection and celebration, {relFlavor}.',
        'Please accept my heartfelt holiday wishes, as {relFlavor}.',
        'With the arrival of Christmas and the turning of the year, {relFlavor}.',
        'It is a genuine pleasure to extend season’s greetings to you, knowing {relFlavor}.',
        'At this festive close of the calendar, I want to share my appreciation because {relFlavor}.'
      ],
      middles: [
        'May the holiday season afford you well-deserved rest, meaningful moments with loved ones, and renewed inspiration.',
        'I hope these winter days bring clarity, serenity, and shared joy around your table.',
        'Wishing you an abundance of good health, steady peace, and rewarding milestones in the months to come.',
        'May the quiet grace of the season reward all your thoughtful efforts over the past twelve months.',
        'May your home be filled with warmth and your days marked by calm and celebration.',
        'It has been an honor to share part of this year’s journey with you.'
      ],
      closers: [
        'Wishing you a joyful Christmas and a prosperous, fulfilling New Year.',
        'Please accept my very best wishes for peace, health, and continued success.',
        'May the coming year bring bright opportunities and lasting contentment.',
        'Warmest wishes for a splendid holiday season and a remarkable year ahead.',
        'May every good fortune accompany you into the New Year.',
        'With sincere appreciation, I wish you a peaceful and memorable Christmas.'
      ]
    },
    romantic: {
      headlines: [
        'Under the Winter Stars',
        'All My Love This Christmas',
        'My Favorite Holiday Gift',
        'Snowlight & Forever'
      ],
      salutations: [
        'My dearest {name},',
        'To my darling {name},',
        'Sweet {name},'
      ],
      signoffs: [
        'Forever yours,',
        'With all my love,',
        'Always beside you,'
      ],
      openers: [
        'When December snow turns the world hushed and silver, {relFlavor}.',
        'Every twinkling light along the street reminds me that {relFlavor}.',
        'Out of every season we have shared, winter feels the sweetest because {relFlavor}.',
        'Before we make our wishes beneath the Christmas star, know that {relFlavor}.',
        'No ribbon or wrapping paper could ever hold how deeply I feel, yet {relFlavor}.',
        'Even on the coldest nights of the year, {relFlavor}.'
      ],
      middles: [
        'I want nothing more than slow dances in warm socks, whispered promises, and your hand tucked securely in mine.',
        'Every memory we have woven this year shines brighter than gold ornaments in the firelight.',
        'With you, ordinary winter evenings turn into the stories I want to keep forever.',
        'Thank you for being my softest landing place, my favorite laugh, and my brightest adventure.',
        'I love the quiet magic we build together—one cup of cocoa, one stolen kiss, one December at a time.',
        'No matter how brisk the wind blows outside, being near you feels endlessly like home.'
      ],
      closers: [
        'Merry Christmas, my love—may every tomorrow be just as radiant with you.',
        'Here is to a lifetime of cozy Decembers wrapped in your arms.',
        'You are my heart’s favorite season, today and all the years ahead.',
        'Wishing us a tender, glowing Christmas and a thousand more moments together.',
        'All I truly wished for this Christmas is already reading this card.',
        'May our love keep glowing long after the last winter snow melts.'
      ]
    }
  };

  /**
   * Ensure a custom note ends cleanly as complete sentence(s) and count sentences.
   */
  function normalizeCustomMessage(msg) {
    var trimmed = (msg || '').replace(/\s+/g, ' ').trim();
    if (!trimmed) return { text: '', sentences: 0 };
    if (!/[.!?。！？…]$/.test(trimmed)) {
      trimmed += '.';
    }
    var parts = trimmed.match(/[^.!?。！？]+[.!?。！？]+/g);
    var count = parts ? parts.length : 1;
    return { text: trimmed, sentences: count };
  }

  function countSentences(text) {
    var parts = (text || '').match(/[^.!?。！？]+[.!?。！？]+/g);
    return parts ? parts.length : ((text || '').trim() ? 1 : 0);
  }

  function formatTemplate(tpl, vars) {
    return tpl
      .replace(/\{name\}/g, vars.name)
      .replace(/\{relFlavor\}/g, vars.relFlavor);
  }

  /**
   * Generate a deterministic 2-4 sentence Christmas greeting + metadata.
   */
  function generateGreeting(options) {
    var opts = options || {};
    var recipientRaw = (opts.recipient || '').trim();
    var displayName = recipientRaw || 'Friend';
    var fromName = (opts.from || '').trim() || 'Someone Special';
    var mood = POOLS[opts.mood] ? opts.mood : 'warm';
    var relationship = detectRelationship(displayName);
    var seed = opts.seed !== undefined && opts.seed !== null
      ? Number(opts.seed)
      : hashString(displayName + '|' + mood + '|' + (opts.customMessage || ''));

    var rng = createRng(seed);
    var pool = POOLS[mood];
    var relFlavor = RELATIONSHIP_FLAVOR[relationship][mood];
    var vars = { name: displayName, relFlavor: relFlavor };

    var headline = pick(pool.headlines, rng);
    var salutation = formatTemplate(pick(pool.salutations, rng), vars);
    var signoff = pick(pool.signoffs, rng);

    var opener = formatTemplate(pick(pool.openers, rng), vars);
    var middle = formatTemplate(pick(pool.middles, rng), vars);
    var closer = formatTemplate(pick(pool.closers, rng), vars);

    var custom = normalizeCustomMessage(opts.customMessage);
    var bodyParts;

    if (!custom.text) {
      // Strictly 3 sentences (opener + middle + closer)
      bodyParts = [opener, middle, closer];
    } else if (custom.sentences === 1) {
      // 3 or 4 sentences: opener + middle + custom + closer (if opener/middle/closer each 1 sentence = 4)
      // Check sentence count carefully so it never exceeds 4
      var totalIfFour = countSentences(opener) + countSentences(middle) + custom.sentences + countSentences(closer);
      if (totalIfFour <= 4) {
        bodyParts = [opener, middle, custom.text, closer];
      } else {
        bodyParts = [opener, custom.text, closer];
      }
    } else if (custom.sentences === 2) {
      // 4 sentences: opener + custom(2) + closer
      var totalWithBoth = countSentences(opener) + custom.sentences + countSentences(closer);
      if (totalWithBoth <= 4) {
        bodyParts = [opener, custom.text, closer];
      } else {
        bodyParts = [custom.text, closer];
      }
    } else {
      // 3+ sentences in custom message: cap to keep total in 2-4 sentences
      var rawSentences = custom.text.match(/[^.!?。！？]+[.!?。！？]+/g) || [custom.text];
      var trimmedCustom = rawSentences.slice(0, 3).join(' ');
      bodyParts = [trimmedCustom, closer];
    }

    var greeting = bodyParts.join(' ').replace(/\s+/g, ' ').trim();

    return {
      recipient: displayName,
      from: fromName,
      mood: mood,
      relationship: relationship,
      headline: headline,
      salutation: salutation,
      greeting: greeting,
      signoff: signoff,
      sentenceCount: countSentences(greeting),
      seed: seed >>> 0
    };
  }

  global.ShipmasGreetings = {
    MOODS: MOODS,
    QUICK_RECIPIENTS: QUICK_RECIPIENTS,
    detectRelationship: detectRelationship,
    generateGreeting: generateGreeting,
    countSentences: countSentences
  };
})(window);
