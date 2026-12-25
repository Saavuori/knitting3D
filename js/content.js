export const yarns = [['Raspberry', '#c0425f'], ['Oat', '#dcc7a1'], ['Moss', '#74833f'], ['Harbour', '#3a6d86'], ['Marigold', '#d9962b'], ['Plum', '#6b4672'], ['Charcoal', '#4a4d57'], ['Snow', '#e9e7e2']];
export const stitches = {
  stockinette: { name: 'Stockinette', tag: 'Smooth V’s', intro: 'Knit on the right side, purl on the wrong side. The front is all V’s; turn it round and the back is all bumps.', use: 'Sweaters, hats, socks', uses: ['knit', 'purl'] },
  garter: { name: 'Garter', tag: 'Ridges', intro: 'Knit every row. Two rows make one ridge. It lies flat and looks the same on both sides.', use: 'First scarves, blankets', uses: ['knit'] },
  rib1: { name: '1×1 rib', tag: 'Fine and stretchy', intro: 'Alternate one knit and one purl. The purl columns sink back, so the fabric springs in and out.', use: 'Cuffs, necklines', uses: ['knit', 'purl'] },
  rib2: { name: '2×2 rib', tag: 'Bold and stretchy', intro: 'Two knits, two purls, stacked in columns. The deepest stretch of the common ribs.', use: 'Hat brims, cuffs', uses: ['knit', 'purl'] },
  seed: { name: 'Seed', tag: 'Pebbled', intro: 'Alternate knit and purl, then swap them on the next row so every bump sits over a V.', use: 'Cowls, borders', uses: ['knit', 'purl'] },
  basket: { name: 'Basketweave', tag: 'Woven blocks', intro: 'Blocks of knit and purl change places every five rows and look like woven strips.', use: 'Cushions, blankets', uses: ['knit', 'purl'] },
  cable: { name: 'Cable', tag: 'Crossed rope', intro: 'Six stitches cross every eight rows. Purl columns on each side push the rope forward.', use: 'Aran sweaters, scarves', uses: ['knit', 'purl', 'cable'] },
  lace: { name: 'Eyelet lace', tag: 'Open diamond', intro: 'Each hole is a yarn over. A decrease beside it keeps the stitch count the same.', use: 'Shawls, summer tops', uses: ['yo', 'k2tog', 'knit', 'purl'] },
};
// steps: [last row shown, title, text, technique?]
export const projects = {
  beanie: { name: 'Pompom beanie', tag: 'In the round', intro: 'A chunky hat with a 2×2 rib brim and a seven-point swirl crown.', facts: [['Yarn', 'Super bulky, about 100 g'], ['Needles', '8 mm circular and double-pointed'], ['Size', 'Adult, about 56 cm at 10 sts per 10 cm']], steps: [
    [1, 'Cast on 56', 'Cast on 56 stitches and join into a circle. Check that the edge isn’t twisted.', 'caston'],
    [10, 'Knit the brim', 'Rounds 1–9: knit 2, purl 2, all the way around.', 'purl'],
    [21, 'Knit the body', 'Rounds 10–20: knit every stitch.', 'knit'],
    [22, 'Start the crown', 'Knit 6, knit 2 together. Repeat 7 times. 49 stitches remain.', 'k2tog'],
    [27, 'Shape the crown', 'Knit one plain round, then knit 5, k2tog around; knit a plain round, then knit 4, k2tog around; knit a plain round. 35 stitches remain.', 'k2tog'],
    [33, 'Close in', 'Keep going: one fewer stitch between decreases each time, with a plain round between, until 14 stitches remain. Then k2tog all the way around. 7 stitches remain.', 'k2tog'],
    [34, 'Finish', 'Cut the yarn, thread it through the last 7 stitches and pull tight. Sew on a pompom.']] },
  scarf: { name: 'Cable scarf', tag: 'Worked flat', intro: 'One rope cable between purl channels, with garter edges that stay flat and a knotted fringe.', facts: [['Yarn', 'Bulky, about 250 g'], ['Needles', '7 mm and a cable needle'], ['Size', 'Work more repeats for a full-length scarf; the model shows 138 rows']], steps: [
    [1, 'Cast on 22', 'Cast on 22 stitches.', 'caston'],
    [4, 'Garter border', 'Knit 3 rows.', 'knit'],
    [9, 'Set up the columns', 'Work 5 rows, starting on the wrong side. Wrong side: knit 3, purl 3, knit 2, purl 6, knit 2, purl 3, knit 3. Right side: knit 6, purl 2, knit 6, purl 2, knit 6.', 'purl'],
    [10, 'Cross the cable', 'Slip 3 stitches to the cable needle and hold in front. Knit 3, then knit the 3 from the cable needle.', 'cable'],
    [18, 'Repeat', 'Work 7 rows in the column pattern, then cross again. That’s one 8-row repeat.', 'cable'],
    [135, 'Keep going', 'Repeat the 8 rows until the scarf is as long as you like.'],
    [138, 'Garter border', 'Knit 3 rows to match the start.', 'knit'],
    [139, 'Bind off and add fringe', 'Bind off all stitches. Knot bundles of cut yarn along both ends.', 'bindoff']] },
  cowl: { name: 'Seed stitch cowl', tag: 'In the round', intro: 'A thick, reversible neck warmer. An odd stitch count makes the pattern shift by itself.', facts: [['Yarn', 'Super bulky, about 120 g'], ['Needles', '9 mm circular, 60 cm'], ['Size', 'About 66 cm around, 20 cm tall']], steps: [
    [1, 'Cast on 61', 'Cast on 61 stitches and join into a circle without twisting.', 'caston'],
    [2, 'First round', 'Knit 1, purl 1, all the way around. You end on a knit stitch.', 'purl'],
    [3, 'Let it shift', 'Carry on without stopping: purl the knits and knit the purls. The odd count does this for you.', 'knit'],
    [26, 'Build the height', 'Continue the same way until the cowl is 20 cm tall.'],
    [27, 'Bind off', 'Bind off loosely in pattern so the edge stretches over your head.', 'bindoff']] },
  mitt: { name: 'Fingerless mitts', tag: 'Make two', intro: 'Ribbed cuffs, a cable down the back of the hand and an opening for the thumb.', facts: [['Yarn', 'Worsted, about 80 g'], ['Needles', '4.5 mm double-pointed and a cable needle'], ['Size', 'About 18 cm around']], steps: [
    [1, 'Cast on 32', 'Cast on 32 stitches and join into a circle.', 'caston'],
    [14, 'Knit the cuff', 'Rounds 1–13: knit 2, purl 2 rib.', 'purl'],
    [19, 'Set up the cable', 'Knit every stitch, except purl the one on each side of the 6 cable stitches.', 'knit'],
    [20, 'Cross the cable', 'Slip 3 to the cable needle, hold in front, knit 3, then knit the 3 waiting. Cross again every 8th round.', 'cable'],
    [29, 'Up to the thumb', 'Continue until the mitt reaches the base of your thumb.'],
    [38, 'Leave an opening', 'Turn at the end of each row instead of joining, for 9 rows. The gap becomes the thumb hole.', 'purl'],
    [43, 'Close the circle', 'Join again and knit in the round over the knuckles.', 'knit'],
    [51, 'Rib and bind off', 'Work 7 rounds of rib and bind off. Then make the second mitt.', 'bindoff']] },
};
const sym = { k: 'knit', p: 'purl' }, abbr = { k: 'K', p: 'P', o: 'yo', '/': 'k2tog', '\\': 'ssk', c: 'C6F' };
export const legend = { k: 'Knit', p: 'Purl', o: 'Yarn over', '/': 'Knit 2 together', '\\': 'Slip, slip, knit', c: 'Cable 6 front' };
// Written instruction for one row, in the order you work it.
export function writeRow(chart, r) {       // r counts from 1; odd rows are the right side
  const rs = r % 2 === 1; let s = [...chart[r - 1]];
  if (rs) s.reverse(); else s = s.map(x => ({ k: 'p', p: 'k' })[x] || x);
  const t = []; for (const x of s) { const l = t[t.length - 1]; if (l && l[0] === x && 'kpc'.includes(x)) l[1]++; else t.push([x, 1]); }
  const w = t.map(([x, n]) => x === 'c' ? 'C6F' : 'kp'.includes(x) ? abbr[x] + n : abbr[x]);
  if (w.length === 1) return `${t[0][0] === 'k' ? 'Knit' : 'Purl'} all stitches`;
  for (const p of [2, 4]) for (let a = 0; a < 2; a++) {
    let n = 1; while (a + (n + 1) * p <= w.length && w.slice(a, a + p).every((x, i) => x === w[a + n * p + i])) n++;
    if (n > 2 && w.length - a - n * p < p) return [...w.slice(0, a), `(${w.slice(a, a + p).join(', ')}) × ${n}`, ...w.slice(a + n * p)].join(', ');
  }
  return w.join(', ');
}
