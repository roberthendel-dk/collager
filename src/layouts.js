/* Collage – layoutkatalog */
'use strict';
const LAYOUTS = (() => {
  let n = 0;
  const nid = () => 'n' + Date.now().toString(36) + (n++).toString(36);
  const Lf = () => ({ k: 'leaf', id: nid() });
  const V = (a, b, c0, c1) => ({ k: 'split', d: 'v', a, b, c: [c0, c1], id: nid() });
  const H = (a, b, c0, c1) => ({ k: 'split', d: 'h', a, b, c: [c0, c1], id: nid() });
  const v = (p, c0, c1) => V(p, p, c0, c1);
  const h = (p, c0, c1) => H(p, p, c0, c1);
  // sekvens af parallelle linjer mellem lo og hi
  function seq(dir, lo, hi, count, mk = Lf) {
    const items = []; for (let i = 0; i < count; i++) items.push(mk(i));
    function rec(i) {
      if (i === count - 1) return items[i];
      const p = lo + (hi - lo) * (i + 1) / count;
      return (dir === 'v' ? v : h)(p, items[i], rec(i + 1));
    }
    return rec(0);
  }
  const cols = (k, mk) => seq('v', 0, 1, k, mk);
  const rows = (k, mk) => seq('h', 0, 1, k, mk);
  const grid = (r, c) => {
    // rækker med kolonner; kolonner i rækker er uafhængige felter
    return seq('h', 0, 1, r, () => cols(c));
  };
  const L = [];
  const add = (cat, id, name, build, extra = {}) => L.push({ cat, id, name, build, ...extra });

  add('single', 'single', 'Ét hovedbillede', () => Lf());
  // To billeder
  add('trad', 't2-side', 'To ved siden af hinanden', () => v(0.5, Lf(), Lf()));
  add('trad', 't2-stack', 'To over hinanden', () => h(0.5, Lf(), Lf()));
  add('trad', 't2-bl', 'Stort billede til venstre', () => v(0.64, Lf(), Lf()));
  add('trad', 't2-br', 'Stort billede til højre', () => v(0.36, Lf(), Lf()));
  add('trad', 't2-bt', 'Stort billede øverst', () => h(0.64, Lf(), Lf()));
  add('trad', 't2-bb', 'Stort billede nederst', () => h(0.36, Lf(), Lf()));
  // Tre billeder
  add('trad', 't3-cols', 'Tre ved siden af hinanden', () => cols(3));
  add('trad', 't3-rows', 'Tre over hinanden', () => rows(3));
  add('trad', 't3-bl', 'Stort og to mindre', () => v(0.62, Lf(), h(0.5, Lf(), Lf())));
  add('trad', 't3-br', 'To mindre og stort', () => v(0.38, h(0.5, Lf(), Lf()), Lf()));
  add('trad', 't3-bt', 'Stort øverst, to nederst', () => h(0.62, Lf(), v(0.5, Lf(), Lf())));
  add('trad', 't3-bb', 'To øverst, stort nederst', () => h(0.38, v(0.5, Lf(), Lf()), Lf()));
  // Fire billeder
  add('trad', 't4-grid', 'Klassisk 2 × 2', () => v(0.5, h(0.5, Lf(), Lf()), h(0.5, Lf(), Lf())));
  add('trad', 't4-bl', 'Stort og tre mindre', () => v(0.66, Lf(), rows(3)));
  add('trad', 't4-bt', 'Stort øverst, tre nederst', () => h(0.66, Lf(), cols(3)));
  add('trad', 't4-hs', 'Vandret stribe med fire', () => cols(4));
  add('trad', 't4-vs', 'Lodret stribe med fire', () => rows(4));
  add('trad', 't4-a1', 'Asymmetrisk 1', () => v(0.5, Lf(), h(0.5, Lf(), v(0.75, Lf(), Lf()))));
  add('trad', 't4-a2', 'Asymmetrisk 2', () => h(0.56, v(0.62, Lf(), Lf()), v(0.38, Lf(), Lf())));
  // Flere billeder
  add('trad', 't6-grid', '3 × 2', () => grid(2, 3));
  add('trad', 't9-grid', '3 × 3', () => grid(3, 3));
  add('trad', 't16-grid', '4 × 4', () => grid(4, 4));
  add('trad', 't5-mos', 'Redaktionel mosaik 5', () => h(0.6, v(0.62, Lf(), h(0.3, Lf(), Lf())), v(0.5, Lf(), Lf())));
  add('trad', 't6-mos', 'Redaktionel mosaik 6', () => v(0.6, h(0.66, Lf(), v(0.3, Lf(), Lf())), rows(3)));
  add('trad', 't5-main', 'Hovedbillede med fire detaljer', () => v(0.7, Lf(), rows(4)));
  add('trad', 't5-mainb', 'Hovedbillede med detaljer nederst', () => h(0.72, Lf(), cols(4)));
  add('trad', 't5-hs', 'Vandret billedstribe med fem', () => cols(5));
  add('trad', 't5-vs', 'Lodret billedstribe med fem', () => rows(5));
  add('trad', 't7-asym', 'Asymmetrisk gitter', () => h(0.5, v(0.4, Lf(), v(0.6, Lf(), Lf())), v(0.3, Lf(), v(0.55, Lf(), v(0.75, Lf(), Lf())))));
  // Skrå collager
  add('skraa', 's2-v', 'To med skrå lodret opdeling', () => V(0.58, 0.42, Lf(), Lf()));
  add('skraa', 's2-h', 'To med skrå vandret opdeling', () => H(0.62, 0.38, Lf(), Lf()));
  add('skraa', 's2-d', 'Diagonal', () => V(0.82, 0.18, Lf(), Lf()));
  add('skraa', 's3-par', 'Tre med parallelle linjer', () => V(0.38, 0.28, Lf(), V(0.72, 0.62, Lf(), Lf())));
  add('skraa', 's3-ind', 'Tre med individuelle vinkler', () => V(0.42, 0.26, Lf(), V(0.6, 0.8, Lf(), Lf())));
  add('skraa', 's3-mix', 'Lige og skrå kombineret', () => v(0.55, Lf(), H(0.56, 0.44, Lf(), Lf())));
  add('skraa', 's4-par', 'Fire med parallelle linjer', () => V(0.3, 0.2, Lf(), V(0.55, 0.45, Lf(), V(0.8, 0.7, Lf(), Lf()))));
  add('skraa', 's4-x', 'Fire med skrå linjer', () => V(0.56, 0.44, H(0.56, 0.44, Lf(), Lf()), H(0.56, 0.44, Lf(), Lf())));
  add('skraa', 's4-asym', 'Asymmetrisk diagonal', () => V(0.62, 0.38, H(0.6, 0.35, Lf(), Lf()), H(0.4, 0.7, Lf(), Lf())));
  add('skraa', 's4-mix', 'Lige stribe og skrå', () => h(0.66, V(0.4, 0.3, Lf(), V(0.72, 0.62, Lf(), Lf())), Lf()));
  // Før og efter
  add('ba', 'ba-side', 'Ved siden af hinanden', () => v(0.5, Lf(), Lf()), { ba: 'side' });
  add('ba', 'ba-stack', 'Over hinanden', () => h(0.5, Lf(), Lf()), { ba: 'side' });
  add('ba', 'ba-v', 'Lodret opdeling', () => v(0.5, Lf(), Lf()), { ba: 'overlap' });
  add('ba', 'ba-h', 'Vandret opdeling', () => h(0.5, Lf(), Lf()), { ba: 'overlap' });
  add('ba', 'ba-d', 'Diagonal opdeling', () => V(0.72, 0.28, Lf(), Lf()), { ba: 'overlap' });

  const byId = Object.fromEntries(L.map(x => [x.id, x]));
  function count(id) { return G.leaves(byId[id].build()).length; }
  L.forEach(x => { x.n = G.leaves(x.build()).length; });

  // Automatisk layout ud fra billedernes proportioner (justerede rækker)
  function auto(aspects, targetAspect) {
    const N = aspects.length;
    if (!N) return Lf();
    if (N === 1) return Lf();
    // prøv antal rækker 1..N og vælg den, hvis samlede proportion ligger tættest på målet
    let best = null;
    for (let r = 1; r <= Math.min(N, 6); r++) {
      const per = Math.ceil(N / r), rowsArr = [];
      for (let i = 0; i < N; i += per) rowsArr.push(aspects.slice(i, i + per));
      // højde af hver række ved bredde 1: 1/sum(aspect)
      const hs = rowsArr.map(rw => 1 / rw.reduce((a, b) => a + b, 0));
      const totalH = hs.reduce((a, b) => a + b, 0);
      const asp = 1 / totalH, score = Math.abs(Math.log(asp / targetAspect));
      if (!best || score < best.score) best = { score, rowsArr, hs, totalH };
    }
    const { rowsArr, hs, totalH } = best;
    function row(rw) {
      const sum = rw.reduce((a, b) => a + b, 0);
      function rc(i, lo) {
        if (i === rw.length - 1) return Lf();
        const p = lo + rw[i] / sum;
        return v(p, Lf(), rc(i + 1, p));
      }
      return rc(0, 0);
    }
    function rr(i, lo) {
      if (i === rowsArr.length - 1) return row(rowsArr[i]);
      const p = lo + hs[i] / totalH;
      return h(p, row(rowsArr[i]), rr(i + 1, p));
    }
    return rr(0, 0);
  }
  function customGrid(r, c) { return grid(Math.max(1, r), Math.max(1, c)); }

  return { list: L, byId, count, auto, customGrid, Lf, V, H, nid };
})();
