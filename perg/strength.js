/* Strength A and B from the Sagwan winter guide: exercises, sets, reps, reps left in reserve and rest.
   kind: load = weight and reps, reps = bodyweight reps, time = seconds (weight optional). */
const STRENGTH = (() => {
  const EX = {
    squat: { name: 'Squat', kind: 'load', cue: 'Push the floor away', how: 'Plant your whole foot and hold the load close to your chest. In as you lower, out as you stand.', easier: 'Sit lightly onto a sturdy chair, then stand, without weight.' },
    split: { name: 'Split squat', kind: 'load', side: true, cue: 'Down like an elevator', how: 'One foot forward, feet apart sideways, both on the floor. Out as you stand in the same stance.', easier: 'Hold a fixed counter and reduce the depth.' },
    row: { name: 'Supported row', kind: 'load', side: true, cue: 'Elbow toward your back pocket', how: 'Rest one hand on a fixed, sturdy support and brace your trunk. Out as you pull. Same reps on both arms.', easier: 'Lighter load and a comfortable support height.' },
    hinge: { name: 'Hip hinge', kind: 'load', cue: 'Close the car door with your hips', how: 'Stand tall, soft knees, load close to your legs. Stop before your back rounds.', easier: 'No load, hips reaching toward a wall behind you.' },
    push: { name: 'Incline push-up', kind: 'reps', cue: 'Move as one long plank', how: 'Hands on a fixed bench, counter or wall. Elbows angled back, hips in line.', easier: 'Use a higher fixed surface or a wall.', up: 'a slightly lower fixed surface' },
    pull: { name: 'Lat pulldown', kind: 'load', cue: 'Elbows down; ribs stay quiet', how: 'Adjust the thigh pad and take a comfortable grip. Pull to your upper chest, never behind your head.', easier: 'Reduce the weight, or switch to the supported row if overhead is uncomfortable.' },
    carry: { name: 'Suitcase carry', kind: 'time', side: true, base: 10, cap: 25, cue: 'Carry the bag without leaning', how: 'Pick it up with a controlled hinge, stand tall, then walk a clear level path or march in place.', easier: 'Lighter bag, or hold it standing still.' },
    dead: { name: 'Dead bug', kind: 'reps', side: true, base: 5, cap: 8, cue: 'Keep your belt line quiet', how: 'On your back, knees above hips, arms up. Breathe out gently as you reach.', easier: 'Keep your arms still and lower one bent-knee heel at a time.' },
    plank: { name: 'Bent-knee side plank', kind: 'time', side: true, bare: true, base: 10, cap: 25, cue: 'Lift your waist away from the floor', how: 'On your side, knees bent, elbow under your shoulder. Stop if that shoulder hurts.', easier: 'Shorter holds.' },
    pallof: { name: 'Pallof press', kind: 'load', side: true, base: 5, cap: 8, cue: 'Keep your shirt facing forward', how: 'Side-on to a cable at chest height, handle at your chest. Out gently as you press.', easier: 'Less resistance or a shorter reach.' },
    slide: { name: 'Forearm wall slide', kind: 'reps', base: 6, cap: 8, cue: 'Reach upward without lifting your ribs', how: 'Forearms resting lightly on a wall, elbows below shoulder height. Never push into pain.', easier: 'A shorter comfortable range.' },
    chair: { name: 'Quick chair rise', kind: 'reps', quick: true, cue: 'Stand promptly. Sit softly', how: 'Stable chair against a wall, both feet planted. No jumping and no added weight. Stop when speed or control drops.', easier: 'A higher stable seat.' },
    wall: { name: 'Quick wall press', kind: 'reps', quick: true, cue: 'Press promptly. Return slowly', how: 'Hands stay on the wall. Stop when speed or control drops.', easier: 'Stand closer to the wall.' }
  };
  // weeks: [sets, lowest reps, highest reps, reps left in reserve]
  const L = [2, 8, 8, 4], P = [3, 6, 8, 3], M = [2, 8, 10, 3];
  const MAIN = [[2, 8, 8, 4], [2, 10, 10, 3], [3, 10, 10, 3], [3, 10, 12, 2], [3, 8, 8, 2], [3, 8, 10, 2], [3, 6, 8, 2], L, [3, 8, 10, 3], [3, 8, 10, 3], P, L, P, P, P, L, P, P, P, L, P, P, P, L, M, M, M, L];
  const LIGHT = [8, 12, 16, 20, 24, 28];
  const HOME = { pull: 'row', pallof: 'carry' };
  function list(w, type, home) {
    const a = type === 'sa';
    const k = w < 9 ? (a ? ['squat', 'row', 'hinge', 'push', 'dead'] : ['split', 'row', 'hinge', 'push', 'plank'])
      : w < 17 ? (a ? ['squat', 'row', 'hinge', 'push', 'carry'] : ['split', 'pull', 'hinge', 'push', 'pallof', 'slide'])
      : (a ? ['chair', 'hinge', 'row', 'push', 'carry'] : ['wall', 'split', 'pull', 'hinge', 'pallof', 'slide']);
    return k.map(x => (home && HOME[x]) || x);
  }
  /* past: earlier results for this exercise, newest first: {w, hi, hard, pain, light, sets:[[weight,reps]]} */
  function plan(k, w, past) {
    const x = EX[k], light = LIGHT.includes(w), last = past[0];
    if (x.quick) return { k, sets: [19, 21, 22, 23].includes(w) ? 3 : 2, lo: 3, hi: 3, rest: 120, tip: '' };
    if (x.base) {
      const step = x.kind === 'time' ? 5 : 1, best = last ? Math.min(...last.sets.map(s => s[1])) : 0;
      const ok = last && !last.hard && !(last.pain >= 4) && best >= last.hi;
      const hi = !last ? x.base : Math.min(x.cap, Math.max(x.base, ok && !light ? best + step : Math.min(best, last.hi)));
      return { k, sets: light ? 1 : 2, lo: hi, hi, rest: 60, tip: ok && !light && hi > best ? 'A small step up from last time.' : '' };
    }
    const [sets, lo, hi, left] = MAIN[w - 1], o = { k, sets, lo, hi, left, rest: w < 9 ? 90 : 120, tip: '' };
    if (!last) { o.tip = `First time: pick a load that leaves about ${left} good reps in reserve.`; return o; }
    const load = s => Math.max(...s.sets.map(t => t[0] || 0)), wt = load(last);
    const good = p => !p.light && !p.hard && !(p.pain >= 4) && p.sets.length >= 2 && p.sets.every(s => s[1] >= p.hi && (s[0] || 0) === wt);
    if (light) o.tip = 'Lighter week. Use a familiar or easier load.';
    else if (last.hard || last.pain >= 4) { o.tip = 'Last time was hard or sore. Repeat it, or go lighter.'; }
    else if (w >= 25) o.tip = 'Keep a familiar load. These weeks do not chase new weight.';
    else if (past.length > 1 && good(past[0]) && good(past[1])) { o.ready = true; o.tip = x.kind === 'load' ? 'Two controlled sessions at the top of the range.' : `Two controlled sessions at the top of the range. Try ${x.up}.`; }
    else o.tip = 'Same load as last time.';
    return o;
  }
  return { EX, LIGHT, list, plan };
})();
