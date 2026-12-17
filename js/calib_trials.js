/*
calib_trials.js: sequence list and stimulus assignment (prime -> probe).
Works in the browser (globals) and in Node (module.exports).

Design: object (repeat / change) x colour (repeat / change) x response (repeat / change),
prime -> probe, balanced within every block (64 = 8 cells x 2 prime keys x 4).
*/

(function (root) {
  'use strict';

  // -------------------------------------------------------------------------
  // DESIGN SETTINGS
  // -------------------------------------------------------------------------
  const KEYS = ['a', 'l'];

  // Two digits per key: a repeated response uses the other digit of the pair,
  // so the digit never repeats on consecutive displays.
  const DIGIT_MAPPINGS = {
    1: { a: [2, 3], l: [7, 8] },
    2: { a: [7, 8], l: [2, 3] },
  };

  const COLOUR_NAMES = ['red', 'green', 'blue', 'purple'];
  const N_BLOCKS = 6;
  const REPS_PER_BLOCK = 4;            // 8 cells x 2 prime keys x 4 = 64 sequences per block
  const N_PRACTICE = 16;
  const MIN_IMAGE_LAG = 30;            // sequences before a concept may come back

  const EXCLUDED_IMAGES = ['ball02', 'cottonpad', 'divider02', 'floortile01', 'floortile02',
    'folder', 'woodboard'];

  const CONCEPT_GROUPS = {
    elephant: ['africanelephant', 'asianelephant'],
    tiger: ['tiger02', 'whitetiger'],
    chair: ['armchair02', 'officechair01', 'officechair03', 'outdoorchair',
      'patiochair', 'rockingchair', 'powerchair', 'wheelchair'],
    wheel: ['wheel01', 'wheel04', 'wagonwheel', 'steeringwheel'],
    key: ['key01', 'key07', 'carkey', 'usbkey'],
    mailbox: ['mailbox01', 'postalmailbox01'],
    mask: ['mask02a', 'mask04', 'masquerademask01', 'hockeygoaliemask'],
  };

  const LEVELS = ['repeat', 'change'];

  // -------------------------------------------------------------------------
  // RANDOM NUMBERS: seeded (mulberry32); the seed is saved in the data.
  // -------------------------------------------------------------------------
  function makeRng(seed) {
    let a = seed >>> 0;
    const random = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      random,
      randint: (lo, hi) => lo + Math.floor(random() * (hi - lo + 1)),   // inclusive
      choice: (arr) => arr[Math.floor(random() * arr.length)],
      uniform: (lo, hi) => lo + random() * (hi - lo),
      shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
      },
      sample(arr, n) { return this.shuffle(arr.slice()).slice(0, n); },
    };
  }

  // -------------------------------------------------------------------------
  // IMAGES
  // -------------------------------------------------------------------------
  function conceptOf(name) {
    for (const [concept, members] of Object.entries(CONCEPT_GROUPS)) {
      if (members.includes(name)) return concept;
    }
    return name.replace(/\d+[a-z]?$/, '');      // vase02 -> vase, mask02a -> mask
  }

  function filterImages(names) {
    return names.filter((n) => !EXCLUDED_IMAGES.includes(n)).sort();
  }

  // -------------------------------------------------------------------------
  // 1. ABSTRACT SEQUENCE LIST
  // -------------------------------------------------------------------------
  function abstractSequence(object, colour, response, primeKey) {
    const probeKey = response === 'repeat' ? primeKey : KEYS.find((k) => k !== primeKey);
    return {
      cell: `obj_${object}_col_${colour}_resp_${response}`,
      object_rel: object, colour_rel: colour, response_rel: response,
      prime_key: primeKey, probe_key: probeKey,
    };
  }

  /** One block: every cell x prime key, `reps` times, shuffled. */
  function balancedBlock(rng, reps = REPS_PER_BLOCK) {
    const list = [];
    for (let r = 0; r < reps; r++) {
      for (const o of LEVELS) for (const c of LEVELS) for (const s of LEVELS) {
        for (const k of KEYS) list.push(abstractSequence(o, c, s, k));
      }
    }
    return rng.shuffle(list);
  }

  function buildPractice(rng, n = N_PRACTICE) {
    return rng.sample(balancedBlock(rng, 1), n);
  }

  /** Put a stopped sequence back at a random LATER position in the block. */
  function putBackLater(rest, repeat, rng) {
    const position = rest.length ? rng.randint(1, rest.length) : 0;
    return rest.slice(0, position).concat([repeat], rest.slice(position));
  }

  // -------------------------------------------------------------------------
  // 2. CONCRETE STIMULI
  // -------------------------------------------------------------------------
  class SequenceMaker {
    constructor(imageNames, mappingVersion, rng) {
      this.rng = rng;
      this.images = imageNames.slice();
      this.concept = {};
      for (const n of this.images) this.concept[n] = conceptOf(n);
      this.digits = DIGIT_MAPPINGS[mappingVersion];
      this.nSeq = 0;
      this.uses = {};               // image -> number of sequences
      this.conceptLast = {};        // concept -> sequence number of last use
      for (const n of this.images) this.uses[n] = 0;
      this.previousColours = [];
      this.previousDigit = null;
    }

    _image(takenConcepts) {
      const free = (name) => {
        const c = this.concept[name];
        const last = this.conceptLast[c];
        return !takenConcepts.includes(c) &&
          (last === undefined || this.nSeq - last >= MIN_IMAGE_LAG);
      };
      let candidates = this.images.filter(free);
      if (!candidates.length) {      // should not happen; relax the lag
        candidates = this.images.filter((n) => !takenConcepts.includes(this.concept[n]));
      }
      const fewest = Math.min(...candidates.map((n) => this.uses[n]));
      return this.rng.choice(candidates.filter((n) => this.uses[n] === fewest));
    }

    /** Returns [sequenceInfo, [prime, probe]]. */
    make(t) {
      const k1 = t.prime_key, k2 = t.probe_key;

      // digits: the prime digit differs from the last digit shown; a repeated
      // response uses the other digit of the same key
      const d1 = this.rng.choice(this.digits[k1].filter((d) => d !== this.previousDigit));
      const d2 = this.rng.choice(this.digits[k2].filter((d) => d !== d1));

      // colours: the prime colour differs from both colours of the previous sequence
      const freeColours = COLOUR_NAMES.filter((c) => !this.previousColours.includes(c));
      const c1 = this.rng.choice(freeColours.length ? freeColours : COLOUR_NAMES);
      const c2 = t.colour_rel === 'repeat' ? c1 : this.rng.choice(COLOUR_NAMES.filter((c) => c !== c1));

      // objects
      const o1 = this._image([]);
      const o2 = t.object_rel === 'repeat' ? o1 : this._image([this.concept[o1]]);

      const displays = [
        { display: 'prime', image: o1, colour: c1, digit: d1, correct_key: k1 },
        { display: 'probe', image: o2, colour: c2, digit: d2, correct_key: k2 },
      ];

      this.nSeq += 1;
      for (const image of new Set([o1, o2])) {
        this.uses[image] += 1;
        this.conceptLast[this.concept[image]] = this.nSeq;
      }
      for (const d of displays) {
        d.concept = this.concept[d.image];
        d.image_use = this.uses[d.image];
      }
      this.previousColours = [c1, c2];
      this.previousDigit = d2;

      const info = Object.assign({}, t, { sequence_serial: this.nSeq });
      return [info, displays];
    }

    /** Call when a sequence was stopped after the prime: the last digit SHOWN. */
    setLastDigit(digit) { this.previousDigit = digit; }
  }

  const api = {
    KEYS, DIGIT_MAPPINGS, COLOUR_NAMES, N_BLOCKS, REPS_PER_BLOCK, N_PRACTICE, MIN_IMAGE_LAG,
    EXCLUDED_IMAGES, LEVELS, makeRng, conceptOf, filterImages, abstractSequence, balancedBlock,
    buildPractice, putBackLater, SequenceMaker,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CalibTrials = api;
})(typeof window !== 'undefined' ? window : globalThis);
