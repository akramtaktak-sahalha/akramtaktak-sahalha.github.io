/* Sahalha – animations pas à pas des tris et des recherches (chapitres).
   Chaque algorithme suit exactement le code affiché sur la page du chapitre. */
(() => {
  const CODE = {
    bubble: ["Procédure tri_bulles (@T : Tab, n : entier)", "Début", "  Répéter", "    Echange ← Faux", "    Pour i de 0 à n-2 Faire", "      Si (T[i] > T[i+1]) Alors", "        aux ← T[i]", "        T[i] ← T[i+1]", "        T[i+1] ← aux", "        Echange ← Vrai", "      Fin Si", "    Fin Pour", "    n ← n - 1", "  Jusqu'à ((Echange = Faux) ou (n = 1))", "Fin"],
    selection: ["Procédure tri_sélection (@T : Tab, N : entier)", "Début", "  Pour i de 0 à N-2 Faire", "    indiceMin ← i", "    Pour j de i+1 à N-1 Faire", "      Si T[j] < T[indiceMin] Alors", "        indiceMin ← j", "      Fin Si", "    Fin Pour", "    aux ← T[i]", "    T[i] ← T[indiceMin]", "    T[indiceMin] ← aux", "  Fin Pour", "Fin"],
    insertion: ["Procédure tri_insertion (@T : Tab, n : entier)", "Début", "  Pour i de 1 à n-1 Faire", "    Tmp ← T[i]", "    j ← i", "    Tant que ((j > 0) et (T[j-1] > Tmp)) Faire", "      T[j] ← T[j-1]", "      j ← j - 1", "    Fin Tant que", "    T[j] ← Tmp", "  Fin Pour", "Fin"],
    seq: ["Fonction recherche_Seq (T : Tab, n, x : entier) : booléen", "Début", "  i ← 0", "  test ← Faux", "  Tant que ((test = Faux) et (i < n)) Faire", "    Si (T[i] = x) Alors", "      test ← Vrai", "    Sinon", "      i ← i + 1", "    Fin Si", "  Fin Tant que", "  Retourner test", "Fin"],
    dicho: ["Fonction rech_Dicho (T : Tab, n, x : entier) : booléen", "Début", "  test ← Faux", "  min ← 0", "  max ← n - 1", "  Répéter", "    m ← (min + max) div 2", "    Si T[m] = x Alors", "      test ← Vrai", "    Sinon Si (T[m] > x) Alors", "      max ← m - 1", "    Sinon", "      min ← m + 1", "    Fin Si", "  Jusqu'à ((test = Vrai) ou (min > max))", "  Retourner test", "Fin"]
  };
  const INFO = {
    bubble: { t: "Le tri à bulles en action", k: ["Comparaisons", "Permutations"] },
    selection: { t: "Le tri par sélection en action", k: ["Comparaisons", "Échanges"] },
    insertion: { t: "Le tri par insertion en action", k: ["Comparaisons", "Décalages"] },
    seq: { t: "La recherche séquentielle en action", k: ["Comparaisons"] },
    dicho: { t: "La recherche dichotomique en action", k: ["Comparaisons"] }
  };
  const range = n => [...Array(n).keys()];

  /* Chaque étape = photo complète de l'état : o (ids par case), tmp, fantômes, couleurs, flèches, ligne de code, variables, message. */
  function steps(kind, T, x) {
    const V = T.slice(), n0 = T.length, S = [];
    let o = range(n0), c = 0, p = 0, ok = [], tmp = null, gh = {};
    const snap = (line, msg, e = {}) => S.push({ o: o.slice(), tmp, gh: { ...gh }, ok: ok.slice(), line, msg, c: [c, p], hl: e.hl || {}, ptr: e.ptr || {}, dim: e.dim || [], vars: e.vars || {} });
    const v = s => V[o[s]];

    if (kind === "bubble") {
      let n = n0, ech, pass = 0;
      snap(0, `Tableau de départ : T = ${T.join(" ")} (n = ${n}).`, { vars: { n } });
      do {
        pass++; ech = false;
        snap(3, `Parcours ${pass} : Echange ← Faux.`, { vars: { n, Echange: "Faux" } });
        for (let i = 0; i <= n - 2; i++) {
          const a = v(i), b = v(i + 1); c++;
          snap(5, `T[${i}] = ${a} > T[${i + 1}] = ${b} ? ${a > b ? "Oui : on permute." : "Non : on ne touche à rien."}`, { hl: { [o[i]]: "cmp", [o[i + 1]]: "cmp" }, ptr: { [i]: ["i"], [i + 1]: ["i+1"] }, vars: { n, i, Echange: ech ? "Vrai" : "Faux" } });
          if (a > b) {
            [o[i], o[i + 1]] = [o[i + 1], o[i]]; p++; ech = true;
            snap(8, `Permutation avec aux : ${a} passe à droite, ${b} passe à gauche. Echange ← Vrai.`, { hl: { [o[i]]: "swap", [o[i + 1]]: "swap" }, ptr: { [i]: ["i"], [i + 1]: ["i+1"] }, vars: { n, i, aux: a, Echange: "Vrai" } });
          }
        }
        ok.push(n - 1); n--;
        snap(12, `Fin du parcours ${pass} : ${v(n)} est à sa place définitive. n ← ${n}.`, { vars: { n, Echange: ech ? "Vrai" : "Faux" } });
      } while (!(ech === false || n === 1));
      ok = range(n0);
      snap(13, `${ech ? "n = 1" : "Echange = Faux (aucune permutation dans ce parcours)"} : on s'arrête. T est trié en ${pass} parcours.`, { vars: { n, Echange: ech ? "Vrai" : "Faux" } });
    }

    if (kind === "selection") {
      snap(0, `Tableau de départ : T = ${T.join(" ")} (N = ${n0}).`, { vars: { N: n0 } });
      for (let i = 0; i <= n0 - 2; i++) {
        let im = i;
        snap(3, `Parcours i = ${i} : on suppose que le plus petit est T[${i}] = ${v(i)}. indiceMin ← ${i}.`, { hl: { [o[i]]: "min" }, ptr: { [i]: ["i", "min"] }, vars: { i, indiceMin: im } });
        for (let j = i + 1; j <= n0 - 1; j++) {
          c++;
          const lt = v(j) < v(im), pt = { [i]: ["i"], [j]: ["j"] }; (pt[im] = pt[im] || []).push("min");
          snap(5, `T[${j}] = ${v(j)} < T[indiceMin] = ${v(im)} ? ${lt ? "Oui." : "Non."}`, { hl: { [o[im]]: "min", [o[j]]: "cmp" }, ptr: pt, vars: { i, j, indiceMin: im } });
          if (lt) {
            im = j; const q = { [i]: ["i"], [j]: ["j", "min"] };
            snap(6, `indiceMin ← ${j} : le plus petit trouvé jusqu'ici est ${v(j)}.`, { hl: { [o[im]]: "min" }, ptr: q, vars: { i, j, indiceMin: im } });
          }
        }
        const a = v(i), b = v(im);
        if (im !== i) { [o[i], o[im]] = [o[im], o[i]]; p++; }
        ok.push(i);
        snap(11, im !== i ? `On échange T[${i}] = ${a} et T[${im}] = ${b} : ${b} se place en case ${i}.` : `indiceMin = i : ${a} est déjà en case ${i}, l'échange ne change rien.`, { hl: { [o[i]]: "swap", [o[im]]: "swap" }, ptr: { [i]: ["i"] }, vars: { i, indiceMin: im, aux: a } });
      }
      ok = range(n0);
      snap(13, `Le dernier élément est forcément le plus grand : T est trié en ${n0 - 1} parcours.`, {});
    }

    if (kind === "insertion") {
      ok = [0];
      snap(0, `Départ : T = ${T.join(" ")}. T[0] seul forme une partie triée.`, { vars: { n: n0 } });
      for (let i = 1; i <= n0 - 1; i++) {
        const t = v(i); tmp = { id: o[i], at: i }; gh[i] = t; o[i] = null;
        snap(3, `i = ${i} : Tmp ← T[${i}] = ${t}. On cherche sa place dans la partie triée T[0..${i - 1}].`, { ptr: { [i]: ["i", "j"] }, vars: { i, j: i, Tmp: t } });
        let j = i;
        for (;;) {
          const cond = j > 0 && v(j - 1) > t;
          if (j > 0) c++;
          snap(5, j > 0 ? `j = ${j} : T[${j - 1}] = ${v(j - 1)} > Tmp = ${t} ? ${cond ? "Vrai : on décale." : "Faux : on s'arrête."}` : "j = 0 : on est au début du tableau, on s'arrête.", { hl: j > 0 ? { [o[j - 1]]: "cmp" } : {}, ptr: { [j]: ["j"] }, vars: { i, j, Tmp: t } });
          if (!cond) break;
          const w = v(j - 1); o[j] = o[j - 1]; o[j - 1] = null; delete gh[j]; gh[j - 1] = w; p++; j--; tmp.at = j;
          snap(7, `T[${j + 1}] ← T[${j}] : ${w} glisse d'une case à droite (la case ${j} garde une copie). j ← ${j}.`, { hl: { [o[j + 1]]: "swap" }, ptr: { [j]: ["j"] }, vars: { i, j, Tmp: t } });
        }
        o[j] = tmp.id; delete gh[j]; tmp = null; ok = range(i + 1);
        snap(9, `T[${j}] ← Tmp : ${t} est inséré à sa place. T[0..${i}] est trié.`, { hl: { [o[j]]: "swap" }, ptr: { [j]: ["j"] }, vars: { i, j, Tmp: t } });
      }
      snap(11, `Fin : T est trié avec ${p} décalage${p > 1 ? "s" : ""}.`, {});
    }

    if (kind === "seq") {
      let i = 0;
      snap(3, `On cherche x = ${x} dans T. i ← 0, test ← Faux.`, { ptr: { 0: ["i"] }, vars: { x, i, test: "Faux" } });
      for (;;) {
        if (i >= n0) { snap(4, `i = ${n0} : on a dépassé la dernière case. ${x} n'est pas dans T, la fonction retourne Faux.`, { dim: range(n0), vars: { x, i, test: "Faux" } }); break; }
        c++;
        const eq = v(i) === x;
        snap(5, `T[${i}] = ${v(i)} = ${x} ? ${eq ? "Oui !" : "Non."}`, { hl: { [o[i]]: "cmp" }, dim: range(i), ptr: { [i]: ["i"] }, vars: { x, i, test: "Faux" } });
        if (eq) { snap(11, `test ← Vrai : ${x} est trouvé en case ${i}. La fonction retourne Vrai.`, { hl: { [o[i]]: "found" }, dim: range(i), ptr: { [i]: ["i"] }, vars: { x, i, test: "Vrai" } }); break; }
        i++;
        snap(8, `i ← ${i} : on passe à la case suivante.`, { dim: range(i), ptr: i < n0 ? { [i]: ["i"] } : {}, vars: { x, i, test: "Faux" } });
      }
    }

    if (kind === "dicho") {
      let mn = 0, mx = n0 - 1;
      const out = () => range(n0).filter(s => s < mn || s > mx), pt = (m) => { const q = {}; const add = (s, l) => { if (s >= 0 && s < n0) (q[s] = q[s] || []).push(l); }; add(mn, "min"); add(mx, "max"); if (m != null) add(m, "m"); return q; };
      snap(4, `On cherche x = ${x} dans T trié. min ← 0, max ← ${n0 - 1}.`, { ptr: pt(), vars: { x, min: mn, max: mx } });
      for (;;) {
        const m = (mn + mx) >> 1;
        snap(6, `m ← (${mn} + ${mx}) div 2 = ${m}.`, { hl: { [o[m]]: "cmp" }, dim: out(), ptr: pt(m), vars: { x, min: mn, max: mx, m } });
        c++;
        if (v(m) === x) { snap(8, `T[${m}] = ${x} : trouvé ! test ← Vrai, la fonction retourne Vrai.`, { hl: { [o[m]]: "found" }, dim: out(), ptr: pt(m), vars: { x, min: mn, max: mx, m, test: "Vrai" } }); break; }
        if (v(m) > x) { mx = m - 1; snap(10, `T[${m}] = ${v(m)} > ${x} : x ne peut être qu'à gauche. max ← ${mx}.`, { dim: out(), ptr: pt(), vars: { x, min: mn, max: mx } }); }
        else { mn = m + 1; snap(12, `T[${m}] = ${v(m)} < ${x} : x ne peut être qu'à droite. min ← ${mn}.`, { dim: out(), ptr: pt(), vars: { x, min: mn, max: mx } }); }
        if (mn > mx) { snap(14, `min > max : la zone de recherche est vide. ${x} n'est pas dans T, la fonction retourne Faux.`, { dim: range(n0), vars: { x, min: mn, max: mx, test: "Faux" } }); break; }
      }
    }
    return S;
  }

  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const SPEED = { Lent: 1700, Normal: 1050, Rapide: 550 };

  function mount(root) {
    const kind = root.dataset.viz, info = INFO[kind]; if (!info) return;
    const search = kind === "seq" || kind === "dicho";
    let T = root.dataset.t.split(",").map(Number), x = Number(root.dataset.x || 0), S = [], k = 0, timer = null, cells = {};
    root.innerHTML = "";
    const head = el("div", "vz-head", `<span class="vz-badge">▶ Animation</span><b>${info.t}</b>`);
    const stage = el("div", "vz-stage" + (kind === "insertion" ? " vz-ins" : ""));
    const row = el("div", "vz-row"), ghosts = el("div", "vz-ghosts"), idx = el("div", "vz-idx"), ptr = el("div", "vz-ptr");
    stage.append(row, ghosts);
    const msg = el("p", "vz-msg"); msg.setAttribute("aria-live", "polite");
    const vars = el("div", "vz-vars"), cnt = el("div", "vz-cnt");
    const ctr = el("div", "vz-ctr");
    const b = (lab, t) => { const x = el("button", "vz-b", lab); x.type = "button"; x.setAttribute("aria-label", t); x.title = t; ctr.append(x); return x; };
    const bR = b("⏮", "Recommencer"), bP = b("◀", "Étape précédente"), bPlay = b("▶ Lecture", "Lecture / pause"), bN = b("▶|", "Étape suivante");
    bPlay.classList.add("vz-play");
    const sp = el("select", "vz-sp"); sp.setAttribute("aria-label", "Vitesse"); Object.keys(SPEED).forEach(s => { const op = el("option", null, s); op.value = s; if (s === "Normal") op.selected = true; sp.append(op); }); ctr.append(sp);
    const code = el("pre", "vz-code"); const lines = CODE[kind].map(l => { const s = el("span", null); s.textContent = l || " "; code.append(s); return s; });
    const form = el("form", "vz-form", `<label>T = <input name="t" inputmode="numeric" autocomplete="off" spellcheck="false"></label>${search ? '<label>x = <input name="x" inputmode="numeric" autocomplete="off" size="3"></label>' : ""}<button class="vz-b" type="submit">Essayer</button><button class="vz-b vz-rnd" type="button" aria-label="Tableau au hasard" title="Tableau au hasard">🎲</button><span class="vz-err" role="alert"></span>`);
    const grid = el("div", "vz-grid"), left = el("div", "vz-left");
    left.append(stage, idx, ptr, msg, vars, cnt, ctr);
    grid.append(left, code);
    root.append(head, grid, form);

    function build() {
      stop(); S = steps(kind, T, x); k = 0; cells = {};
      row.innerHTML = ""; idx.innerHTML = ""; ptr.innerHTML = "";
      root.style.setProperty("--n", T.length);
      T.forEach((val, id) => { const c = el("div", "vz-c", `<span>${val}</span>`); row.append(c); cells[id] = c; });
      T.forEach((_, s) => idx.append(el("span", null, `T[${s}]`)));
      form.t.value = T.join(" "); if (form.x) form.x.value = x;
      draw();
    }
    function draw() {
      const st = S[k];
      Object.entries(cells).forEach(([id, c]) => {
        id = +id; let s = st.o.indexOf(id), up = false;
        if (s < 0 && st.tmp && st.tmp.id === id) { s = st.tmp.at; up = true; }
        c.style.setProperty("--x", s);
        c.className = "vz-c" + (up ? " up" : "") + (st.hl[id] ? " " + st.hl[id] : st.ok.includes(s) && !up ? " ok" : "") + (st.dim.includes(s) && !up ? " dim" : "");
      });
      ghosts.innerHTML = ""; Object.entries(st.gh).forEach(([s, val]) => { const g = el("div", "vz-g", `<span>${val}</span>`); g.style.setProperty("--x", s); ghosts.append(g); });
      [...ptr.children].forEach(e => e.remove());
      Object.entries(st.ptr).forEach(([s, labs]) => { const e = el("span", null, "↑ " + labs.join(", ")); e.style.setProperty("--x", s); ptr.append(e); });
      msg.textContent = st.msg;
      vars.innerHTML = Object.entries(st.vars).map(([a, b]) => `<span><i>${a}</i> = ${b}</span>`).join("");
      cnt.innerHTML = info.k.map((lab, j) => `<span>${lab} : <b>${st.c[j]}</b></span>`).join("") + `<span class="vz-step">Étape ${k + 1} / ${S.length}</span>`;
      lines.forEach((l, j) => l.classList.toggle("on", j === st.line));
      const on = lines[st.line]; if (on) { const t = on.offsetTop - code.clientHeight / 2 + on.offsetHeight / 2; code.scrollTop = Math.max(0, t); }
      bP.disabled = k === 0; bN.disabled = k === S.length - 1;
      root.classList.toggle("vz-done", k === S.length - 1);
    }
    function stop() { clearTimeout(timer); timer = null; bPlay.textContent = k >= S.length - 1 && S.length ? "↻ Revoir" : "▶ Lecture"; }
    function tick() { if (k < S.length - 1) { k++; draw(); timer = setTimeout(tick, SPEED[sp.value]); if (k === S.length - 1) stop(); } else stop(); }
    bPlay.onclick = () => { if (timer) return stop(); if (k >= S.length - 1) { k = 0; draw(); } bPlay.textContent = "⏸ Pause"; timer = setTimeout(tick, 350); };
    bN.onclick = () => { stop(); if (k < S.length - 1) { k++; draw(); } stop(); };
    bP.onclick = () => { stop(); if (k > 0) { k--; draw(); } stop(); };
    bR.onclick = () => { stop(); k = 0; draw(); stop(); };
    const err = form.querySelector(".vz-err");
    form.onsubmit = e => {
      e.preventDefault(); err.textContent = "";
      const a = form.t.value.trim().split(/[\s,;]+/).filter(Boolean).map(Number);
      if (a.length < 2 || a.length > 8 || a.some(n => !Number.isInteger(n) || n < 0 || n > 99)) { err.textContent = "Entre 2 à 8 entiers entre 0 et 99, séparés par des espaces."; return; }
      if (search) { const nx = Number(form.x.value); if (!Number.isInteger(nx) || nx < 0 || nx > 99) { err.textContent = "x doit être un entier entre 0 et 99."; return; } x = nx; }
      if (kind === "dicho") { const s = a.slice().sort((p, q) => p - q); if (s.join() !== a.join()) err.textContent = "La dichotomie exige un tableau trié : on l'a trié pour toi."; T = s; } else T = a;
      build();
    };
    form.querySelector(".vz-rnd").onclick = () => {
      const n = search ? 7 : 5 + Math.floor(Math.random() * 2), pool = range(90).map(i => i + 1);
      const a = range(n).map(() => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      if (kind === "dicho") a.sort((p, q) => p - q);
      T = a; if (search) x = Math.random() < .75 ? a[Math.floor(Math.random() * n)] : (a.find(() => false) ?? (a[0] + 1 + Math.floor(Math.random() * 3)));
      err.textContent = ""; build();
    };
    build();
  }

  /* ---------- Lecteur générique (boucles, matrices) ---------- */
  const H = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function Player(root, title) {
    root.innerHTML = "";
    const head = el("div", "vz-head", `<span class="vz-badge">▶ Animation</span><b>${title}</b>`);
    const tabs = el("div", "vz-tabs"), vis = el("div", "vz-vis"), msg = el("p", "vz-msg"), vars = el("div", "vz-vars"), cnt = el("div", "vz-cnt"), ctr = el("div", "vz-ctr");
    const code = el("pre", "vz-code"), grid = el("div", "vz-grid"), left = el("div", "vz-left"), form = el("form", "vz-form");
    msg.setAttribute("aria-live", "polite");
    const b = (lab, t) => { const x = el("button", "vz-b", lab); x.type = "button"; x.setAttribute("aria-label", t); x.title = t; ctr.append(x); return x; };
    const bR = b("⏮", "Recommencer"), bP = b("◀", "Étape précédente"), bPlay = b("▶ Lecture", "Lecture / pause"), bN = b("▶|", "Étape suivante");
    bPlay.classList.add("vz-play");
    const sp = el("select", "vz-sp"); sp.setAttribute("aria-label", "Vitesse"); Object.keys(SPEED).forEach(s => { const op = el("option", null, s); op.value = s; if (s === "Normal") op.selected = true; sp.append(op); }); ctr.append(sp);
    left.append(vis, msg, vars, cnt, ctr); grid.append(left, code); root.append(head, tabs, grid, form);
    let S = [], k = 0, timer = null, lines = [], fn = () => {};
    function draw() {
      const st = S[k]; fn(st);
      msg.textContent = st.msg;
      vars.innerHTML = Object.entries(st.vars || {}).map(([a, v]) => `<span><i>${H(a)}</i> = ${H(v)}</span>`).join("");
      cnt.innerHTML = (st.cnt || "") + `<span class="vz-step">Étape ${k + 1} / ${S.length}</span>`;
      lines.forEach((l, j) => l.classList.toggle("on", j === st.line));
      const on = lines[st.line]; if (on) code.scrollTop = Math.max(0, on.offsetTop - code.clientHeight / 2 + on.offsetHeight / 2);
      bP.disabled = k === 0; bN.disabled = k === S.length - 1; root.classList.toggle("vz-done", k === S.length - 1);
    }
    function stop() { clearTimeout(timer); timer = null; bPlay.textContent = S.length && k >= S.length - 1 ? "↻ Revoir" : "▶ Lecture"; }
    function tick() { if (k < S.length - 1) { k++; draw(); if (k === S.length - 1) return stop(); timer = setTimeout(tick, SPEED[sp.value]); } else stop(); }
    bPlay.onclick = () => { if (timer) return stop(); if (k >= S.length - 1) { k = 0; draw(); } bPlay.textContent = "⏸ Pause"; timer = setTimeout(tick, 350); };
    bN.onclick = () => { stop(); if (k < S.length - 1) { k++; draw(); } stop(); };
    bP.onclick = () => { stop(); if (k > 0) { k--; draw(); } stop(); };
    bR.onclick = () => { stop(); k = 0; draw(); stop(); };
    return {
      vis, form, tabs, err: () => form.querySelector(".vz-err"),
      load(steps, codeLines, f) { stop(); S = steps; k = 0; fn = f; code.innerHTML = ""; lines = codeLines.map(l => { const x = el("span", null); x.textContent = l || " "; code.append(x); return x; }); draw(); stop(); },
      setTabs(names, cur, on) { tabs.innerHTML = ""; names.forEach(n => { const t = el("button", "vz-tab" + (n === cur ? " on" : ""), H(n)); t.type = "button"; t.setAttribute("aria-pressed", n === cur); t.onclick = () => on(n); tabs.append(t); }); }
    };
  }
  const trace = (cols, rows) => `<div class="vz-trace"><table><tr><th></th>${cols.map((c, j) => `<th${j === cols.length - 1 && j ? ' class="new"' : ""}>${H(c.h)}</th>`).join("")}</tr>${rows.map(r => `<tr><th>${H(r)}</th>${cols.map((c, j) => `<td${j === cols.length - 1 && j ? ' class="new"' : ""}>${H(c[r] ?? "")}</td>`).join("")}</tr>`).join("")}</table></div>`;
  const screen = out => `<div class="vz-out"><span>Écran</span>${out.length ? out.map(l => `<div>${H(l)}</div>`).join("") : "<div class=\"vz-none\">(rien d'affiché)</div>"}</div>`;
  const numForm = (P, fields, hint) => { P.form.innerHTML = fields.map(([n, lab, sz]) => `<label>${lab} <input name="${n}" inputmode="numeric" autocomplete="off" size="${sz || 3}"></label>`).join("") + `<button class="vz-b" type="submit">Essayer</button>` + (hint ? `<span class="vz-hint">${hint}</span>` : "") + `<span class="vz-err" role="alert"></span>`; };
  const readInt = (v, a, b) => { const n = Number(String(v).trim()); return Number.isInteger(n) && n >= a && n <= b ? n : null; };

  /* Boucle Pour : s = 1 + 2 + … + n */
  function mPour(root) {
    const P = Player(root, "La boucle Pour pas à pas"); let n = +root.dataset.n || 4;
    numForm(P, [["n", "n ="]], "de 0 à 10");
    const CODE = ["s ← 0", "Pour i de 1 à n Faire", "  s ← s + i", "Fin Pour", 'Écrire("La somme est :", s)'];
    function gen() {
      const S = [], cols = [{ h: "Avant", i: "—", s: 0 }], out = []; let s = 0;
      const snap = (line, msg, e = {}) => S.push({ line, msg, cols: cols.map(c => ({ ...c })), out: out.slice(), s, i: e.i, fx: e.fx, end: e.end, vars: e.vars || {} });
      snap(0, "s ← 0 : la somme part de 0.", { vars: { n, s } });
      for (let i = 1; i <= n; i++) {
        snap(1, `Tour ${i} : le compteur i prend la valeur ${i}.`, { i, vars: { n, i, s } });
        const o = s; s += i; cols.push({ h: "Tour " + i, i, s });
        snap(2, `s ← s + i = ${o} + ${i} = ${s}.`, { i, fx: "+" + i, vars: { n, i, s } });
      }
      snap(3, n > 0 ? `i a pris toutes les valeurs de 1 à ${n} : la boucle s'arrête après ${n} tour${n > 1 ? "s" : ""}.` : "n = 0 : de 1 à 0, il n'y a aucune valeur. La boucle ne fait aucun tour.", { end: 1, vars: { n, s } });
      out.push(`La somme est : ${s}`);
      snap(4, `Le programme affiche : La somme est : ${s}`, { end: 1, vars: { n, s } });
      return S;
    }
    const draw = st => {
      P.vis.innerHTML = `<div class="vz-chips" aria-label="Valeurs de i">${n ? range(n).map(k => { const v = k + 1, c = v === st.i ? "on" : (st.end || (st.i && v < st.i)) ? "done" : ""; return `<span class="${c}">${v}</span>`; }).join("") : '<em class="vz-none">aucune valeur pour i</em>'}</div><div class="vz-acc"><span>s</span><b${st.fx ? ' class="pop"' : ""}>${st.s}</b>${st.fx ? `<em>${st.fx}</em>` : ""}</div>` + trace(st.cols, ["i", "s"]) + screen(st.out);
    };
    const go = () => { P.form.n.value = n; P.load(gen(), CODE, draw); };
    P.form.onsubmit = e => { e.preventDefault(); const v = readInt(P.form.n.value, 0, 10); P.err().textContent = v == null ? "n doit être un entier entre 0 et 10." : ""; if (v != null) { n = v; go(); } };
    go();
  }

  /* Tant que : nombre de divisions par 2 */
  function mDiv(root) {
    const P = Player(root, "La boucle Tant que pas à pas"); let n = +root.dataset.n || 100;
    numForm(P, [["n", "n =", 4]], "de 1 à 1000");
    const CODE = ["nb ← 0", "Tant que n > 1 Faire", "  n ← n div 2", "  nb ← nb + 1", "Fin Tant que", 'Écrire("Nombre de divisions :", nb)'];
    function gen() {
      const S = [], n0 = n, cols = [{ h: "Avant", n: n0, nb: 0 }], out = []; let v = n0, nb = 0;
      const snap = (line, msg, e = {}) => S.push({ line, msg, cols: cols.map(c => ({ ...c })), out: out.slice(), v, nb, n0, test: e.test, vars: { n: v, nb } });
      snap(0, "nb ← 0 : aucune division pour l'instant.");
      for (;;) {
        const ok = v > 1;
        snap(1, `n = ${v} > 1 ? ${ok ? "Vrai : on fait un tour." : "Faux : la boucle s'arrête."}`, { test: ok ? "vrai" : "faux" });
        if (!ok) break;
        const o = v; v = Math.floor(v / 2);
        snap(2, `n ← ${o} div 2 = ${v}.`);
        nb++; cols.push({ h: String(nb), n: v, nb });
        snap(3, `nb ← ${nb} : ${nb} division${nb > 1 ? "s" : ""} faite${nb > 1 ? "s" : ""}.`);
      }
      out.push(`Nombre de divisions : ${nb}`);
      snap(5, `Le programme affiche : Nombre de divisions : ${nb}`);
      return S;
    }
    const draw = st => {
      const w = Math.max(3, st.v / st.n0 * 100);
      P.vis.innerHTML = `<div class="vz-bar${st.test ? " t-" + st.test : ""}"><i style="width:${w}%"></i><b>n = ${st.v}</b></div><div class="vz-acc"><span>nb</span><b>${st.nb}</b></div>` + trace(st.cols, ["n", "nb"]) + screen(st.out);
    };
    const go = () => { P.form.n.value = n; P.load(gen(), CODE, draw); };
    P.form.onsubmit = e => { e.preventDefault(); const v = readInt(P.form.n.value, 1, 1000); P.err().textContent = v == null ? "n doit être un entier entre 1 et 1000." : ""; if (v != null) { n = v; go(); } };
    go();
  }

  /* Répéter … Jusqu'à / Tant que … Fin Tant que */
  function mRep(root) {
    const P = Player(root, "Répéter ou Tant que : vois la différence"); let d = +(root.dataset.d || 1), mode = "Répéter";
    numForm(P, [["d", "Valeur de départ : i ←", 2]], "Essaie i ← 6 dans les deux versions !");
    const CODE = {
      "Répéter": ["i ← " + "D", "Répéter", "  Écrire(i)", "  i ← i + 1", "Jusqu'à i > 5"],
      "Tant que": ["i ← " + "D", "Tant que i ≤ 5 Faire", "  Écrire(i)", "  i ← i + 1", "Fin Tant que"]
    };
    function gen() {
      const S = [], out = [], cols = [{ h: "Avant", i: d }]; let i = d, t = 0;
      const snap = (line, msg, e = {}) => S.push({ line, msg, out: out.slice(), cols: cols.map(c => ({ ...c })), test: e.test, vars: { i, tours: t } });
      snap(0, `i ← ${d}.`);
      if (mode === "Répéter") {
        for (;;) {
          t++; snap(1, `Répéter : on entre dans le tour ${t} sans rien tester.`);
          out.push(String(i)); snap(2, `Écrire(i) : affiche ${i}.`);
          i++; cols.push({ h: "Tour " + t, i }); snap(3, `i ← ${i}.`);
          const stopIt = i > 5;
          snap(4, `Test à la fin du tour : i = ${i} > 5 ? ${stopIt ? "Vrai : on s'arrête." : "Faux : on recommence."}`, { test: stopIt ? "vrai" : "faux" });
          if (stopIt) break;
        }
      } else {
        for (;;) {
          const ok = i <= 5;
          snap(1, `Test avant le tour : i = ${i} ≤ 5 ? ${ok ? "Vrai : on entre dans le tour." : "Faux : la boucle s'arrête."}`, { test: ok ? "vrai" : "faux" });
          if (!ok) break;
          t++; out.push(String(i)); snap(2, `Tour ${t} – Écrire(i) : affiche ${i}.`);
          i++; cols.push({ h: "Tour " + t, i }); snap(3, `i ← ${i}.`);
          snap(4, "Fin Tant que : on remonte au test.");
        }
      }
      const last = S[S.length - 1];
      last.msg += t ? ` Bilan : ${t} tour${t > 1 ? "s" : ""}.` : " Bilan : 0 tour, rien n'est affiché.";
      return S;
    }
    const draw = st => { P.vis.innerHTML = `<div class="vz-pill-row"><span class="vz-pill ${st.test ? "t-" + st.test : ""}">${mode === "Répéter" ? "Test à la fin du tour" : "Test avant le tour"}</span></div>` + trace(st.cols, ["i"]) + screen(st.out); };
    const go = () => { P.form.d.value = d; P.setTabs(["Répéter", "Tant que"], mode, m => { mode = m; go(); }); P.load(gen(), CODE[mode].map((l, j) => j ? l : "i ← " + d), draw); };
    P.form.onsubmit = e => { e.preventDefault(); const v = readInt(P.form.d.value, 0, 9); P.err().textContent = v == null ? "Choisis un entier entre 0 et 9." : ""; if (v != null) { d = v; go(); } };
    go();
  }

  /* Matrices : sommes des lignes, diagonales, maximum, transposée */
  function mMat(root) {
    const P = Player(root, "Les parcours d'une matrice en action");
    const BASE = (root.dataset.m || "2,7,4,9,1,6,5,8,3").split(",").map(Number); let V = BASE.slice(), mode = "Somme des lignes";
    const n = Math.round(Math.sqrt(V.length));
    P.form.innerHTML = `<button class="vz-b vz-rnd" type="button">🎲 Autre matrice</button><button class="vz-b vz-base" type="button">Matrice du cours</button>`;
    const CODE = {
      "Somme des lignes": ["Procédure tab_somme (L, C : entier ; M : Mat ;", "                     @T : Tab)", "Début", "  Pour i de 0 à L - 1 Faire", "    T[i] ← 0", "    Pour j de 0 à C - 1 Faire", "      T[i] ← T[i] + M[i, j]", "    Fin Pour", "  Fin Pour", "Fin"],
      "Diagonales": ["Procédure diagonales (n : entier ; M : Mat ;", "                      @sp, @ss : entier)", "Début", "  sp ← 0", "  ss ← 0", "  Pour i de 0 à n - 1 Faire", "    sp ← sp + M[i, i]", "    ss ← ss + M[i, n - 1 - i]", "  Fin Pour", "Fin"],
      "Maximum": ["Procédure max_pos (L, C : entier ; M : Mat)", "Début", "  lm ← 0", "  cm ← 0", "  Pour i de 0 à L - 1 Faire", "    Pour j de 0 à C - 1 Faire", "      Si M[i, j] > M[lm, cm] Alors", "        lm ← i", "        cm ← j", "      Fin Si", "    Fin Pour", "  Fin Pour", '  Écrire("Max = ", M[lm, cm], " à la ligne ", lm,', '         " colonne ", cm)', "Fin"],
      "Transposée": ["Procédure transposer (n : entier ; @M : Mat)", "Début", "  Pour i de 0 à n - 2 Faire", "    Pour j de i + 1 à n - 1 Faire", "      aux ← M[i, j]", "      M[i, j] ← M[j, i]", "      M[j, i] ← aux", "    Fin Pour", "  Fin Pour", "Fin"]
    };
    let cells = [], tcells = [], rowH = [], colH = [], box;
    function build() {
      P.vis.innerHTML = ""; box = el("div", "vz-mat" + (mode === "Somme des lignes" ? " with-t" : "")); box.style.setProperty("--n", n);
      colH = range(n).map(j => { const e = el("span", "vz-mh", "j=" + j); e.style.setProperty("--c", j); box.append(e); return e; });
      rowH = range(n).map(i => { const e = el("span", "vz-mr", "i=" + i); e.style.setProperty("--r", i); box.append(e); return e; });
      cells = V.map(v => { const e = el("div", "vz-mc", `<span>${v}</span>`); box.append(e); return e; });
      tcells = [];
      if (mode === "Somme des lignes") { const th = el("span", "vz-mh vz-th", "T[i]"); th.style.setProperty("--c", n); box.append(th); tcells = range(n).map(i => { const e = el("div", "vz-mc vz-tc", "<span></span>"); e.style.setProperty("--r", i); e.style.setProperty("--c", n); box.append(e); return e; }); }
      P.vis.append(box); P.vis.insertAdjacentHTML("beforeend", '<div class="vz-outslot"></div>');
    }
    function gen() {
      const S = []; let g = range(n).map(i => range(n).map(j => i * n + j)), cls = {}, keep = {}, T = range(n).map(() => null), out = [];
      const at = (i, j) => V[g[i][j]];
      const snap = (line, msg, e = {}) => { const c = { ...keep }; Object.entries(e.cls || {}).forEach(([id, x]) => c[id] = (c[id] ? c[id] + " " : "") + x); S.push({ line, msg, g: g.map(r => r.slice()), cls: c, T: T.slice(), ri: e.ri, cj: e.cj, out: out.slice(), vars: e.vars || {} }); };
      if (mode === "Somme des lignes") {
        snap(0, `La matrice a ${n} lignes : T[i] recevra la somme de la ligne i.`);
        for (let i = 0; i < n; i++) {
          T[i] = 0; snap(4, `Ligne i = ${i} : T[${i}] ← 0.`, { ri: i, vars: { i, ["T[" + i + "]"]: 0 } });
          for (let j = 0; j < n; j++) { const o = T[i]; T[i] += at(i, j); keep[g[i][j]] = "seen"; snap(6, `T[${i}] ← T[${i}] + M[${i}, ${j}] = ${o} + ${at(i, j)} = ${T[i]}.`, { ri: i, cj: j, cls: { [g[i][j]]: "cmp" }, vars: { i, j, ["T[" + i + "]"]: T[i] } }); }
        }
        snap(9, `Résultat : T = ${T.join(" ")}.`, { vars: { T: T.join(" ") } });
      }
      if (mode === "Diagonales") {
        let sp = 0, ss = 0;
        snap(3, "sp ← 0 : somme de la diagonale principale.", { vars: { sp, ss: "?" } });
        snap(4, "ss ← 0 : somme de la diagonale secondaire.", { vars: { sp, ss } });
        for (let i = 0; i < n; i++) {
          let o = sp; sp += at(i, i); keep[g[i][i]] = (keep[g[i][i]] || "") + " d1";
          snap(6, `i = ${i} : sp ← sp + M[${i}, ${i}] = ${o} + ${at(i, i)} = ${sp}.`, { ri: i, cj: i, cls: { [g[i][i]]: "cmp" }, vars: { i, sp, ss } });
          const jj = n - 1 - i; o = ss; ss += at(i, jj); keep[g[i][jj]] = (keep[g[i][jj]] || "") + " d2";
          snap(7, `ss ← ss + M[${i}, ${n - 1} - ${i}] = M[${i}, ${jj}] : ${o} + ${at(i, jj)} = ${ss}.`, { ri: i, cj: jj, cls: { [g[i][jj]]: "cmp" }, vars: { i, sp, ss } });
        }
        snap(9, `Résultat : sp = ${sp} et ss = ${ss}.${n % 2 ? ` La case du centre M[${(n - 1) / 2}, ${(n - 1) / 2}] compte dans les deux sommes.` : ""}`, { vars: { sp, ss } });
      }
      if (mode === "Maximum") {
        let lm = 0, cm = 0, c = 0;
        keep = { [g[0][0]]: "best" };
        snap(2, "lm ← 0 et cm ← 0 : on part de la première case M[0, 0].", { vars: { lm, cm, "M[lm, cm]": at(0, 0) } });
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          c++; const gt = at(i, j) > at(lm, cm);
          snap(6, `M[${i}, ${j}] = ${at(i, j)} > M[${lm}, ${cm}] = ${at(lm, cm)} ? ${gt ? "Oui." : "Non."}`, { ri: i, cj: j, cls: { [g[i][j]]: "cmp" }, vars: { i, j, lm, cm, "M[lm, cm]": at(lm, cm) } });
          if (gt) { lm = i; cm = j; keep = { [g[lm][cm]]: "best" }; snap(8, `lm ← ${i}, cm ← ${j} : le nouveau maximum est ${at(i, j)}.`, { ri: i, cj: j, vars: { i, j, lm, cm, "M[lm, cm]": at(lm, cm) } }); }
        }
        out.push(`Max = ${at(lm, cm)} à la ligne ${lm} colonne ${cm}`);
        snap(12, `Le programme affiche : Max = ${at(lm, cm)} à la ligne ${lm} colonne ${cm}.`, { vars: { lm, cm, "M[lm, cm]": at(lm, cm) } });
      }
      if (mode === "Transposée") {
        range(n).forEach(i => keep[g[i][i]] = "diag");
        snap(0, "La diagonale principale (en vert) ne bouge pas : chaque case au-dessus s'échange avec sa symétrique en dessous.");
        for (let i = 0; i <= n - 2; i++) for (let j = i + 1; j <= n - 1; j++) {
          const a = at(i, j), b2 = at(j, i);
          snap(4, `i = ${i}, j = ${j} : aux ← M[${i}, ${j}] = ${a}.`, { ri: i, cj: j, cls: { [g[i][j]]: "cmp", [g[j][i]]: "cmp" }, vars: { i, j, aux: a } });
          [g[i][j], g[j][i]] = [g[j][i], g[i][j]];
          snap(6, `M[${i}, ${j}] ← M[${j}, ${i}] = ${b2} et M[${j}, ${i}] ← aux = ${a} : les deux cases sont échangées.`, { ri: i, cj: j, cls: { [g[i][j]]: "swap", [g[j][i]]: "swap" }, vars: { i, j, aux: a } });
        }
        range(n).forEach(i => out.push(range(n).map(j => at(i, j)).join(" ") + " "));
        snap(9, "Fini : la ligne k est devenue la colonne k. afficher(n, n, M) donne :");
      }
      return S;
    }
    const draw = st => {
      st.g.forEach((r, i) => r.forEach((id, j) => { const e = cells[id]; e.style.setProperty("--r", i); e.style.setProperty("--c", j); e.className = "vz-mc " + (st.cls[id] || ""); }));
      tcells.forEach((e, i) => { e.firstChild.textContent = st.T[i] == null ? "" : st.T[i]; e.className = "vz-mc vz-tc" + (st.ri === i && st.T[i] != null ? " cmp" : st.T[i] != null ? " ok" : ""); });
      rowH.forEach((e, i) => e.classList.toggle("on", st.ri === i)); colH.forEach((e, j) => e.classList.toggle("on", st.cj === j));
      P.vis.querySelector(".vz-outslot").innerHTML = st.out.length ? screen(st.out) : "";
    };
    const go = () => { P.setTabs(Object.keys(CODE), mode, m => { mode = m; go(); }); build(); P.load(gen(), CODE[mode], draw); };
    P.form.querySelector(".vz-rnd").onclick = () => { V = V.map(() => Math.floor(Math.random() * 10)); go(); };
    P.form.querySelector(".vz-base").onclick = () => { V = BASE.slice(); go(); };
    go();
  }

  /* ---------- Animations des cours (2026-12) : moteur commun ---------- */
  /* Chaque onglet : code (lignes affichées), fields (champs du formulaire), read (contrôle de saisie), gen (étapes), vis (dessin d'une étape). */
  const fmt = v => typeof v === "number" ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(4))) : String(v);
  const bool = b => b ? "Vrai" : "Faux";
  const q = s => `"${s}"`;
  function arr(vals, o = {}) {
    const n = vals.length, cls = o.cls || {}, ptr = o.ptr || {}, lab = o.lab || "T";
    return `<div class="vz-arr" style="--n:${n}">${vals.map((v, i) => `<div class="vz-ac ${cls[i] || ""}"><b>${v == null ? "" : H(v)}</b><small>${o.noidx ? "" : H(lab + "[" + i + "]")}</small>${ptr[i] ? `<em>↑ ${H(ptr[i].join(", "))}</em>` : ""}</div>`).join("")}</div>`;
  }
  const box = (name, val, pop) => `<div class="vz-acc"><span>${H(name)}</span><b${pop ? ' class="pop"' : ""}>${H(val)}</b></div>`;
  const boxes = (o, pop = []) => `<div class="vz-accs">${Object.entries(o).map(([a, b]) => box(a, b, pop.includes(a))).join("")}</div>`;
  const readList = (s, min, max, a, b) => { const t = String(s).trim().split(/[\s,;]+/).filter(Boolean).map(Number); return t.length >= min && t.length <= max && t.every(n => Number.isInteger(n) && n >= a && n <= b) ? t : null; };

  function Anim(root, title, TABS, first) {
    const P = Player(root, title); let cur = first || Object.keys(TABS)[0];
    const prm = {};
    function go() {
      const t = TABS[cur];
      if (Object.keys(TABS).length > 1) P.setTabs(Object.keys(TABS), cur, m => { cur = m; go(); });
      let fh = "", grp = null;
      t.fields.forEach(([n, lab, sz, , kind, suf, g]) => {
        const one = kind === "sel" ? `<label>${lab} <select name="${n}" class="vz-sp">${t.opts[n].map(v => `<option${String(v) === String(prm[cur][n]) ? " selected" : ""}>${v}</option>`).join("")}</select></label>` : `<label>${lab} <input name="${n}" ${kind === "txt" ? "" : 'inputmode="numeric"'} autocomplete="off" spellcheck="false" style="width:${(sz || 3) + 3}ch">${suf ? " " + suf : ""}</label>`;
        if (g !== grp) { if (grp) fh += "</span>"; if (g) fh += '<span class="vz-grp">'; grp = g; }
        fh += one;
      });
      if (grp) fh += "</span>";
      P.form.innerHTML = fh + (t.fields.length ? `<button class="vz-b" type="submit">Essayer</button>` : "") + (t.extra || "") + (t.hint ? `<span class="vz-hint">${t.hint}</span>` : "") + `<span class="vz-err" role="alert"></span>`;
      t.fields.forEach(([n]) => { const e = P.form.elements[n]; if (e && e.tagName === "INPUT") e.value = prm[cur][n]; });
      if (t.bind) t.bind(P.form, prm[cur], go);
      P.load(t.gen(prm[cur]), typeof t.code === "function" ? t.code(prm[cur]) : t.code, st => { P.vis.innerHTML = t.vis(st, prm[cur]); });
    }
    Object.entries(TABS).forEach(([k, t]) => { prm[k] = {}; t.fields.forEach(([n, , , d]) => prm[k][n] = d); });
    P.form.onsubmit = e => {
      e.preventDefault(); const t = TABS[cur], raw = {};
      t.fields.forEach(([n]) => raw[n] = P.form.elements[n].value);
      const r = t.read(raw);
      if (typeof r === "string") { P.err().textContent = r; return; }
      prm[cur] = r; go();
    };
    go();
  }
  /* Petit enregistreur d'étapes : chaque étape garde une copie de l'état. */
  function rec() { const S = []; return { S, snap(st) { S.push(JSON.parse(JSON.stringify(st))); } }; }

  /* Si … Sinon Si … Sinon */
  function mSi(root) {
    const CODE = ["Si x > 0 Alors", '  Écrire("positif")', "Sinon Si x < 0 Alors", '  Écrire("négatif")', "Sinon", '  Écrire("nul")', "Fin Si"];
    Anim(root, "Si … Sinon Si … Sinon pas à pas", { "Forme généralisée": {
      code: CODE, fields: [["x", "x =", 4, -3]], hint: "Essaie un positif, un négatif, puis 0.",
      read: r => { const x = readInt(r.x, -99, 99); return x == null ? "x doit être un entier entre -99 et 99." : { x }; },
      gen: ({ x }) => {
        const R = rec(), st = { line: 0, msg: "", t: [null, null, null], out: [], vars: { x } }, s = (line, msg) => { st.line = line; st.msg = msg; R.snap(st); };
        st.t[0] = x > 0; s(0, `Première condition : x = ${x} > 0 ? ${bool(x > 0)}.`);
        if (x > 0) { st.out.push("positif"); s(1, "Condition vraie : on exécute son traitement, Écrire(\"positif\")."); }
        else {
          st.t[1] = x < 0; s(2, `La première est fausse, on teste la suivante : x = ${x} < 0 ? ${bool(x < 0)}.`);
          if (x < 0) { st.out.push("négatif"); s(3, "Condition vraie : Écrire(\"négatif\")."); }
          else { st.t[2] = true; s(4, "Aucune condition n'est vraie : on exécute le Sinon."); st.out.push("nul"); s(5, "Écrire(\"nul\")."); }
        }
        s(6, "Fin Si : une seule branche a été exécutée, les autres sont sautées sans être testées.");
        return R.S;
      },
      vis: st => `<div class="vz-pill-row vz-branches">${["x > 0", "x < 0", "Sinon"].map((l, j) => `<span class="vz-pill ${st.t[j] === true ? "t-vrai" : st.t[j] === false ? "t-faux" : "vz-skip"}">${l}${st.t[j] === true ? " ✔" : st.t[j] === false ? " ✘" : ""}</span>`).join("")}</div>` + screen(st.out)
    } });
  }

  /* Exercice : le Bac 2027 à l'envers (div, mod, convch, valeur) */
  function mAn(root) {
    Anim(root, "Exécution à la main, ligne par ligne", { "Ex1": {
      code: p => ["Algorithme Ex1", "Début", "  an ← " + p.an, "  m ← an div 100", "  c ← an mod 100", "  ch ← convch(c) + convch(m)", "  x ← valeur(ch) + 1", "Fin"],
      fields: [["an", "an =", 5, 2027]], hint: "Essaie ton année de naissance, ou 2005.",
      read: r => { const an = readInt(r.an, 1000, 9999); return an == null ? "an doit être un entier de 4 chiffres." : { an }; },
      gen: ({ an }) => {
        const R = rec(), cols = [], cur = {}, st = { line: 2, msg: "", cols, vars: {} };
        const s = (line, h, k, v, msg) => { cur[k] = v; cols.push({ h, ...cur }); st.line = line; st.msg = msg; st.vars = { ...cur }; R.snap(st); };
        const m = Math.floor(an / 100), c = an % 100, ch = String(c) + String(m), x = Number(ch) + 1;
        s(2, "an ←", "an", an, `an ← ${an}.`);
        s(3, "m ←", "m", m, `m ← ${an} div 100 = ${m} : le quotient garde les deux premiers chiffres.`);
        s(4, "c ←", "c", c, `c ← ${an} mod 100 = ${c} : le reste garde les deux derniers chiffres.`);
        s(5, "ch ←", "ch", q(ch), `ch ← convch(${c}) + convch(${m}) = "${c}" + "${m}" = "${ch}" : sur des chaînes, + colle bout à bout.`);
        s(6, "x ←", "x", x, `x ← valeur("${ch}") + 1 = ${Number(ch)} + 1 = ${x}.`);
        st.line = 7; st.msg = `Fin. À comparer : c + m = ${c + m} (addition de nombres), alors que ch = "${ch}" (chaînes collées).`; R.snap(st);
        return R.S;
      },
      vis: st => trace(st.cols.length ? st.cols : [{ h: "" }], ["an", "m", "c", "ch", "x"])
    } });
  }

  /* Tableaux : remplir puis afficher */
  function mTab(root) {
    Anim(root, "Remplir puis afficher un tableau", { "Tableau": {
      code: ["Pour i de 0 à N-1 Faire", '  Écrire("Donner un entier : ")', "  Lire(T[i])", "Fin Pour", "", "Pour i de 0 à N-1 Faire", '  Écrire(T[i], " ")', "Fin Pour"],
      fields: [["t", "Valeurs saisies :", 14, "5 12 7 3"]], hint: "de 2 à 6 entiers",
      read: r => { const t = readList(r.t, 2, 6, -99, 999); return t ? { t: t.join(" ") } : "Entre 2 à 6 entiers séparés par des espaces."; },
      gen: ({ t }) => {
        const V = t.split(" ").map(Number), N = V.length, R = rec(), T = V.map(() => null), out = [];
        const st = { line: 0, msg: "", T, out, ptr: {}, cls: {}, vars: { N } }, s = (line, msg, i, c) => { st.line = line; st.msg = msg; st.ptr = i == null ? {} : { [i]: ["i"] }; st.cls = c || {}; st.vars = i == null ? { N } : { N, i }; R.snap(st); };
        s(0, `T a N = ${N} cases, numérotées de 0 à ${N - 1}. Elles sont vides au départ.`);
        for (let i = 0; i < N; i++) {
          s(0, `Tour ${i + 1} : i ← ${i}.`, i);
          out.push("Donner un entier : "); s(1, "Le programme affiche le message…", i);
          out[out.length - 1] += V[i]; T[i] = V[i]; s(2, `…et l'utilisateur tape ${V[i]} : il est rangé dans T[${i}].`, i, { [i]: "swap" });
        }
        s(3, `Les ${N} cases sont remplies.`, null, Object.fromEntries(T.map((_, i) => [i, "ok"])));
        out.push("");
        for (let i = 0; i < N; i++) { out[out.length - 1] += T[i] + " "; s(6, `i = ${i} : on affiche T[${i}] = ${T[i]}, suivi d'un espace (on reste sur la même ligne).`, i, { [i]: "cmp" }); }
        s(7, "Fin : tous les éléments sont affichés sur une seule ligne.");
        return R.S;
      },
      vis: st => arr(st.T, { cls: st.cls, ptr: st.ptr }) + screen(st.out)
    } });
  }

  /* Sous-programmes : appel, paramètres, passage par adresse */
  function mSP(root) {
    const main = (o, hl) => `<div class="vz-mem"><div class="vz-frame"><span>Programme principal</span>${Object.entries(o.m).map(([a, b]) => `<i class="${hl === a ? "pop" : ""}">${a} = <b>${H(b)}</b></i>`).join("") || "<i>—</i>"}</div><div class="vz-arrow">${H(o.arrow || "")}</div><div class="vz-frame vz-sub${o.on ? " on" : ""}"><span>${H(o.name)}</span>${o.on ? Object.entries(o.f).map(([a, b]) => `<i>${a} = <b>${H(b)}</b></i>`).join("") || "<i>…</i>" : "<i class=\"vz-none\">pas encore appelé</i>"}</div></div>`;
    const proc = withAt => ({
      code: [`Procédure saisie (${withAt ? "@" : ""}n : entier)`, "Début", '  Écrire("Donner n : ")', "  Lire(n)", "Fin", "", "n ← 0", "saisie(n)", 'Écrire("n = ", n)'],
      fields: [["v", "L'utilisateur tape :", 4, 8]],
      read: r => { const v = readInt(r.v, -99, 999); return v == null ? "Choisis un entier." : { v }; },
      gen: ({ v }) => {
        const R = rec(), st = { line: 6, msg: "", m: { n: 0 }, f: {}, on: false, name: "saisie", arrow: "", out: [], hl: "" }, s = (line, msg, hl) => { st.line = line; st.msg = msg; st.hl = hl || ""; R.snap(st); };
        s(6, "Dans le programme principal, n vaut 0.", "n");
        st.on = true; st.f = { n: withAt ? "→ même case" : 0 }; st.arrow = withAt ? "@ : même case mémoire" : "copie de la valeur";
        s(0, withAt ? "Appel saisie(n) avec @ : le paramètre n de la procédure désigne la MÊME case que le n du programme." : "Appel saisie(n) sans @ : la procédure reçoit une COPIE de n (elle vaut 0).");
        st.out.push("Donner n : "); s(2, "La procédure affiche le message…");
        st.out[0] += v;
        if (withAt) { st.m.n = v; st.f.n = v + " (= n du programme)"; s(3, `Lire(n) : on tape ${v}. Avec @, la case du programme principal reçoit ${v}.`, "n"); }
        else { st.f.n = v; s(3, `Lire(n) : on tape ${v}. Seule la copie locale change ; le n du programme vaut toujours 0.`); }
        st.on = false; st.arrow = ""; s(4, withAt ? "Fin de la procédure : sa copie disparaît, mais la modification est restée." : "Fin de la procédure : la copie locale disparaît avec la valeur tapée.");
        st.out.push("n = " + st.m.n); s(8, withAt ? `Le programme affiche n = ${st.m.n} : la saisie est bien récupérée.` : "Le programme affiche n = 0 : la saisie est perdue. C'est pour ça qu'il faut le @ !", "n");
        return R.S;
      },
      vis: st => main(st, st.hl) + screen(st.out)
    });
    Anim(root, "L'appel d'un sous-programme pas à pas", {
      "Fonction somme": {
        code: ["Fonction somme (a : entier, b : entier) : entier", "Début", "  Retourner a + b", "Fin", "", "x ← 7", "s ← somme(x, 5)"],
        fields: [["x", "x =", 4, 7]],
        read: r => { const x = readInt(r.x, -99, 999); return x == null ? "x doit être un entier." : { x }; },
        gen: ({ x }) => {
          const R = rec(), st = { line: 5, msg: "", m: { x }, f: {}, on: false, name: "somme", arrow: "", hl: "" }, s = (line, msg, hl) => { st.line = line; st.msg = msg; st.hl = hl || ""; R.snap(st); };
          s(5, `x ← ${x}.`, "x");
          s(6, "Pour calculer s, il faut d'abord appeler somme(x, 5) : x et 5 sont les paramètres effectifs.");
          st.on = true; st.f = { a: x, b: 5 }; st.arrow = `a ← ${x}, b ← 5`; s(0, `Les paramètres formels reçoivent les valeurs : a ← ${x} (copie de x) et b ← 5.`);
          st.arrow = `retourne ${x + 5}`; s(2, `Retourner a + b = ${x} + 5 = ${x + 5} : le résultat repart vers l'appel.`);
          st.on = false; st.m.s = x + 5; st.arrow = ""; s(6, `s ← ${x + 5}. Les variables a et b n'existent plus après l'appel.`, "s");
          return R.S;
        },
        vis: st => main(st, st.hl)
      },
      "Procédure avec @": proc(true),
      "Sans @ (le piège)": proc(false)
    });
  }

  /* Exercice : la fonction mystère */
  function mMystere(root) {
    Anim(root, "La fonction mystère en action", { "mystere": {
      code: ["Fonction mystere (ch : chaîne) : chaîne", "Début", '  r ← ""', "  Pour i de long(ch)-1 à 0 Pas = -1 Faire", '    Si ch[i] ≠ " " Alors', "      r ← r + ch[i]", "    Fin Si", "  Fin Pour", "  Retourner r", "Fin"],
      fields: [["ch", "ch =", 14, "Bac 2027", "txt"]], hint: "1 à 10 caractères",
      read: r => { const ch = r.ch.replace(/"/g, ""); return ch.length >= 1 && ch.length <= 10 ? { ch } : "ch doit avoir de 1 à 10 caractères."; },
      gen: ({ ch }) => {
        const R = rec(), n = ch.length, st = { line: 2, msg: "", ch, r: "", cls: {}, ptr: {}, vars: {} }, s = (line, msg, i, c) => { st.line = line; st.msg = msg; st.ptr = i == null ? {} : { [i]: ["i"] }; st.cls = c || {}; st.vars = { "long(ch)": n, ...(i == null ? {} : { i }), r: q(st.r) }; R.snap(st); };
        s(2, 'r ← "" : on part d\'une chaîne vide.');
        const done = {};
        for (let i = n - 1; i >= 0; i--) {
          s(3, `i ← ${i} : on parcourt ch de la fin vers le début.`, i, { ...done, [i]: "cmp" });
          const sp = ch[i] === " ";
          s(4, `ch[${i}] = "${ch[i]}" ≠ " " ? ${bool(!sp)}.`, i, { ...done, [i]: "cmp" });
          if (!sp) { st.r += ch[i]; done[i] = "ok"; s(5, `r ← r + "${ch[i]}" = "${st.r}".`, i, { ...done, [i]: "swap" }); }
          else { done[i] = "dim"; s(6, "C'est un espace : on ne l'ajoute pas.", i, { ...done }); }
        }
        s(8, `Retourner "${st.r}" : ch à l'envers, sans les espaces.`, null, done);
        return R.S;
      },
      vis: st => arr([...st.ch], { lab: "ch", cls: st.cls, ptr: st.ptr }) + boxes({ r: q(st.r) }, st.line === 5 ? ["r"] : [])
    } });
  }

  /* Sous-programmes et tableaux : somme, max, indice du min, occurrences, inverser */
  function mTabFn(root) {
    const T0 = "7 3 9 3 5";
    const tf = [["t", "T =", 14, T0]], rd = r => { const t = readList(r.t, 2, 8, 0, 99); return t ? { t: t.join(" ") } : "Entre 2 à 8 entiers entre 0 et 99."; };
    const mk = (code, body) => ({ code, fields: tf, read: rd, hint: "2 à 8 entiers", gen: ({ t }) => { const T = t.split(" ").map(Number), R = rec(), st = { line: 0, msg: "", T: T.slice(), cls: {}, ptr: {}, vars: {}, out: [] }; body(T, st, (line, msg, e = {}) => { st.line = line; st.msg = msg; st.cls = e.cls || {}; st.ptr = e.ptr || {}; st.vars = e.vars || {}; R.snap(st); }); return R.S; }, vis: st => arr(st.T, { cls: st.cls, ptr: st.ptr }) + (st.out.length ? screen(st.out) : "") });
    Anim(root, "Les sous-programmes sur un tableau, pas à pas", {
      "Somme": mk(["Fonction somme (T : TAB, n : entier) : entier", "Début", "  s ← 0", "  Pour i de 0 à n-1 Faire", "    s ← s + T[i]", "  Fin Pour", "  Retourner s", "Fin", "", "moy ← somme(T, n) / n"], (T, st, s) => {
        const n = T.length; let S = 0, seen = {};
        s(2, "s ← 0.", { vars: { n, s: 0 } });
        for (let i = 0; i < n; i++) { const o = S; S += T[i]; s(4, `i = ${i} : s ← ${o} + T[${i}] = ${o} + ${T[i]} = ${S}.`, { cls: { ...seen, [i]: "cmp" }, ptr: { [i]: ["i"] }, vars: { n, i, s: S } }); seen[i] = "ok"; }
        s(6, `Retourner s = ${S}.`, { cls: seen, vars: { n, s: S } });
        s(9, `moy ← ${S} / ${n} = ${fmt(S / n)}.`, { cls: seen, vars: { n, s: S, moy: fmt(S / n) } });
      }),
      "Maximum": mk(["Fonction maximum (T : TAB, n : entier) : entier", "Début", "  m ← T[0]", "  Pour i de 1 à n-1 Faire", "    Si T[i] > m Alors", "      m ← T[i]", "    Fin Si", "  Fin Pour", "  Retourner m", "Fin"], (T, st, s) => {
        const n = T.length; let m = T[0], im = 0;
        s(2, `m ← T[0] = ${m} : le premier élément est le plus grand… pour l'instant.`, { cls: { 0: "best" }, vars: { n, m } });
        for (let i = 1; i < n; i++) {
          const gt = T[i] > m; s(4, `i = ${i} : T[${i}] = ${T[i]} > m = ${m} ? ${bool(gt)}.`, { cls: { [im]: "best", [i]: "cmp" }, ptr: { [i]: ["i"] }, vars: { n, i, m } });
          if (gt) { m = T[i]; im = i; s(5, `m ← ${m} : nouveau maximum.`, { cls: { [i]: "best" }, ptr: { [i]: ["i"] }, vars: { n, i, m } }); }
        }
        s(8, `Retourner m = ${m}.`, { cls: { [im]: "found" }, vars: { n, m } });
      }),
      "Indice du minimum": mk(["Fonction indice_min (T : TAB, n : entier) : entier", "Début", "  p ← 0", "  Pour i de 1 à n-1 Faire", "    Si T[i] < T[p] Alors", "      p ← i", "    Fin Si", "  Fin Pour", "  Retourner p", "Fin"], (T, st, s) => {
        const n = T.length; let p = 0;
        s(2, "p ← 0 : on retient une POSITION, pas une valeur.", { cls: { 0: "best" }, ptr: { 0: ["p"] }, vars: { n, p } });
        for (let i = 1; i < n; i++) {
          const lt = T[i] < T[p], pt = { [i]: ["i"] }; (pt[p] = pt[p] || []).push("p");
          s(4, `i = ${i} : T[${i}] = ${T[i]} < T[p] = T[${p}] = ${T[p]} ? ${bool(lt)}.`, { cls: { [p]: "best", [i]: "cmp" }, ptr: pt, vars: { n, i, p } });
          if (lt) { p = i; s(5, `p ← ${i}.`, { cls: { [p]: "best" }, ptr: { [i]: ["i", "p"] }, vars: { n, i, p } }); }
        }
        s(8, `Retourner p = ${p} (car T[${p}] = ${T[p]}).${T.indexOf(T[p]) === p && T.lastIndexOf(T[p]) !== p ? " Avec < strict, on garde la PREMIÈRE position du minimum." : ""}`, { cls: { [p]: "found" }, ptr: { [p]: ["p"] }, vars: { n, p } });
      }),
      "Occurrences": Object.assign(mk(["Fonction occurrence (T : TAB, n, x : entier) : entier", "Début", "  nb ← 0", "  Pour i de 0 à n-1 Faire", "    Si T[i] = x Alors", "      nb ← nb + 1", "    Fin Si", "  Fin Pour", "  Retourner nb", "Fin"], null), {
        fields: [["t", "T =", 14, T0], ["x", "x =", 3, 3]],
        read: r => { const t = readList(r.t, 2, 8, 0, 99), x = readInt(r.x, 0, 99); return !t ? "Entre 2 à 8 entiers entre 0 et 99." : x == null ? "x doit être un entier entre 0 et 99." : { t: t.join(" "), x }; },
        gen: ({ t, x }) => {
          const T = t.split(" ").map(Number), n = T.length, R = rec(), st = { line: 2, msg: "", T, cls: {}, ptr: {}, vars: {}, out: [] }, s = (line, msg, e = {}) => { st.line = line; st.msg = msg; st.cls = e.cls || {}; st.ptr = e.ptr || {}; st.vars = e.vars || {}; R.snap(st); };
          let nb = 0; const hit = {};
          s(2, `On compte combien de fois x = ${x} apparaît. nb ← 0.`, { vars: { x, nb } });
          for (let i = 0; i < n; i++) {
            const eq = T[i] === x; s(4, `i = ${i} : T[${i}] = ${T[i]} = ${x} ? ${bool(eq)}.`, { cls: { ...hit, [i]: "cmp" }, ptr: { [i]: ["i"] }, vars: { x, i, nb } });
            if (eq) { nb++; hit[i] = "found"; s(5, `nb ← ${nb}.`, { cls: { ...hit }, ptr: { [i]: ["i"] }, vars: { x, i, nb } }); }
          }
          s(8, `Retourner nb = ${nb} : on a parcouru TOUT le tableau, car x peut apparaître plusieurs fois.`, { cls: hit, vars: { x, nb } });
          return R.S;
        }
      }),
      "Inverser": mk(["Procédure inverser (@T : TAB, n : entier)", "Début", "  Pour i de 0 à (n div 2) - 1 Faire", "    aux ← T[i]", "    T[i] ← T[n-1-i]", "    T[n-1-i] ← aux", "  Fin Pour", "Fin"], (T, st, s) => {
        const n = T.length, h = Math.floor(n / 2), ok = {};
        s(2, `n = ${n} : on fait (n div 2) = ${h} échange${h > 1 ? "s" : ""}. Le premier avec le dernier, le deuxième avec l'avant-dernier…`, { vars: { n } });
        for (let i = 0; i < h; i++) {
          const j = n - 1 - i, a = st.T[i];
          s(3, `i = ${i} : aux ← T[${i}] = ${a}.`, { cls: { ...ok, [i]: "cmp", [j]: "cmp" }, ptr: { [i]: ["i"], [j]: ["n-1-i"] }, vars: { n, i, aux: a } });
          st.T[i] = st.T[j]; s(4, `T[${i}] ← T[${j}] = ${st.T[j]}.`, { cls: { ...ok, [i]: "swap", [j]: "cmp" }, ptr: { [i]: ["i"], [j]: ["n-1-i"] }, vars: { n, i, aux: a } });
          st.T[j] = a; ok[i] = ok[j] = "ok"; s(5, `T[${j}] ← aux = ${a} : les deux cases sont échangées.`, { cls: { ...ok, [i]: "swap", [j]: "swap" }, ptr: { [i]: ["i"], [j]: ["n-1-i"] }, vars: { n, i, aux: a } });
        }
        s(7, `T est inversé : ${st.T.join(" ")}.${n % 2 ? ` La case du milieu T[${h}] ne bouge pas.` : ""} Si on allait jusqu'à n-1, on ré-inverserait tout !`, { cls: Object.fromEntries(st.T.map((_, i) => [i, "ok"])), vars: { n } });
      })
    });
  }

  /* Algorithmes arithmétiques */
  function mArith(root) {
    const tr = (st, rows) => trace(st.cols.length ? st.cols : [{ h: "" }], rows);
    const loop = (code, fields, read, body, rows, vis) => ({ code, fields, read, gen: p => { const R = rec(), st = { line: 0, msg: "", cols: [], vars: {}, big: "" }; body(p, st, (line, msg, col) => { st.line = line; st.msg = msg; if (col) st.cols.push(col); R.snap(st); }); return R.S; }, vis: st => (vis ? vis(st) : "") + tr(st, rows) });
    Anim(root, "Les algorithmes arithmétiques pas à pas", {
      "Somme des chiffres": loop(["Fonction somme_chiffres (n : entier) : entier", "Début", "  s ← 0", "  Tant que n ≠ 0 Faire", "    s ← s + n mod 10", "    n ← n div 10", "  Fin Tant que", "  Retourner s", "Fin"],
        [["n", "n =", 6, 2027]], r => { const n = readInt(r.n, 0, 999999); return n == null ? "n doit être un entier entre 0 et 999999." : { n }; },
        ({ n }, st, s) => {
          let S = 0; st.vars = { n, s: S }; s(2, "s ← 0.", { h: "Avant", n, s: 0 });
          for (let t = 1; ; t++) {
            st.vars = { n, s: S }; s(3, `n = ${n} ≠ 0 ? ${bool(n !== 0)}.`); if (n === 0) break;
            const d = n % 10; S += d; st.vars = { n, "n mod 10": d, s: S }; s(4, `n mod 10 = ${d} : c'est le dernier chiffre. s ← ${S - d} + ${d} = ${S}.`);
            const o = n; n = Math.floor(n / 10); st.vars = { n, s: S }; s(5, `n ← ${o} div 10 = ${n} : on enlève le dernier chiffre.`, { h: "Tour " + t, n, s: S });
          }
          s(7, `Retourner s = ${S}.`);
        }, ["n", "s"], st => boxes(st.vars)),
      "Premier": loop(["Fonction premier (n : entier) : booléen", "Début", "  test ← n > 1", "  i ← 2", "  Tant que (test = Vrai) et (i ≤ n div 2) Faire", "    Si n mod i = 0 Alors", "      test ← Faux", "    Sinon", "      i ← i + 1", "    Fin Si", "  Fin Tant que", "  Retourner test", "Fin"],
        [["n", "n =", 4, 29]], r => { const n = readInt(r.n, 0, 120); return n == null ? "n doit être un entier entre 0 et 120." : { n }; },
        ({ n }, st, s) => {
          let test = n > 1, i = 2; st.vars = { n, test: bool(test) }; s(2, `test ← ${n} > 1 = ${bool(test)}.${test ? "" : " 0 et 1 ne sont pas premiers."}`);
          st.vars = { n, test: bool(test), i, "n div 2": Math.floor(n / 2) }; s(3, "i ← 2 : premier diviseur possible.");
          for (;;) {
            const go = test && i <= Math.floor(n / 2); s(4, `test = ${bool(test)} et i = ${i} ≤ ${Math.floor(n / 2)} ? ${bool(go)}.`); if (!go) break;
            const r = n % i; s(5, `${n} mod ${i} = ${r}${r === 0 ? ` : ${i} divise ${n} !` : "."}`, { h: "i = " + i, "n mod i": r });
            if (r === 0) { test = false; st.vars = { ...st.vars, test: "Faux" }; s(6, `test ← Faux : ${n} n'est pas premier.`); }
            else { i++; st.vars = { ...st.vars, i }; s(8, `i ← ${i}.`); }
          }
          s(11, `Retourner ${bool(test)} : ${n} ${test ? "est premier" : "n'est pas premier"}.`);
        }, ["n mod i"], st => boxes(st.vars)),
      "PGCD (Euclide)": loop(["Fonction pgcd (a, b : entier) : entier", "Début", "  Tant que b ≠ 0 Faire", "    r ← a mod b", "    a ← b", "    b ← r", "  Fin Tant que", "  Retourner a", "Fin"],
        [["a", "a =", 4, 84], ["b", "b =", 4, 36]], r => { const a = readInt(r.a, 1, 9999), b = readInt(r.b, 1, 9999); return a == null || b == null ? "a et b doivent être des entiers entre 1 et 9999." : { a, b }; },
        ({ a, b }, st, s) => {
          st.vars = { a, b }; s(0, `pgcd(${a}, ${b}).`, { h: "Avant", a, b, r: "" });
          for (let t = 1; ; t++) {
            s(2, `b = ${b} ≠ 0 ? ${bool(b !== 0)}.`); if (b === 0) break;
            const r = a % b; st.vars = { a, b, r }; s(3, `r ← ${a} mod ${b} = ${r}.`);
            a = b; st.vars = { a, b, r }; s(4, `a ← b = ${a}.`);
            b = r; st.vars = { a, b, r }; s(5, `b ← r = ${b}.`, { h: "Tour " + t, a, b, r });
          }
          s(7, `Retourner a = ${a} : c'est le PGCD.`);
        }, ["a", "b", "r"], st => boxes(st.vars)),
      "Binaire": loop(["Fonction binaire (n : entier) : chaîne", "Début", '  ch ← ""', "  Répéter", "    ch ← convch(n mod 2) + ch", "    n ← n div 2", "  Jusqu'à n = 0", "  Retourner ch", "Fin"],
        [["n", "n =", 4, 13]], r => { const n = readInt(r.n, 0, 1023); return n == null ? "n doit être un entier entre 0 et 1023." : { n }; },
        ({ n }, st, s) => {
          let ch = ""; st.vars = { n, ch: q(ch) }; s(2, 'ch ← "".', { h: "Avant", n, ch: q("") });
          for (let t = 1; ; t++) {
            const r = n % 2; ch = r + ch; st.vars = { n, "n mod 2": r, ch: q(ch) }; s(4, `${n} mod 2 = ${r} : on colle ce chiffre à GAUCHE de ch → "${ch}".`);
            const o = n; n = Math.floor(n / 2); st.vars = { n, ch: q(ch) }; s(5, `n ← ${o} div 2 = ${n}.`, { h: "Tour " + t, n, ch: q(ch) });
            s(6, `n = ${n} = 0 ? ${bool(n === 0)}.${n === 0 ? "" : " On recommence."}`); if (n === 0) break;
          }
          s(7, `Retourner "${ch}".`);
        }, ["n", "ch"], st => boxes(st.vars))
    }, root.dataset.tab);
  }

  /* Conversions de bases */
  function mConv(root) {
    const D = "0123456789ABCDEF";
    Anim(root, "Les conversions de bases pas à pas", {
      "Base 10 → base b": {
        code: ["Fonction conv_10_b (n, b : entier) : chaîne", "Début", '  ch ← ""', "  Tant que n ≠ 0 Faire", "    r ← n mod b", "    Si r < 10 Alors", "      ch ← convch(r) + ch", "    Sinon", "      ch ← Chr(r + 55) + ch", "    Fin Si", "    n ← n div b", "  Fin Tant que", "  Retourner ch", "Fin"],
        fields: [["n", "n =", 5, 75], ["b", "b =", 3, 16]], hint: "b de 2 à 16",
        read: r => { const n = readInt(r.n, 1, 99999), b = readInt(r.b, 2, 16); return n == null ? "n doit être un entier entre 1 et 99999." : b == null ? "b doit être entre 2 et 16." : { n, b }; },
        gen: ({ n, b }) => {
          const R = rec(), st = { line: 2, msg: "", cols: [{ h: "Avant", n, r: "", ch: q("") }], vars: { n, b, ch: q("") } }, s = (line, msg) => { st.line = line; st.msg = msg; R.snap(st); };
          let ch = ""; s(2, `ch ← "" : on va diviser ${n} par ${b} jusqu'à obtenir 0.`);
          for (let t = 1; ; t++) {
            s(3, `n = ${n} ≠ 0 ? ${bool(n !== 0)}.`); if (n === 0) break;
            const r = n % b; st.vars = { n, b, r, ch: q(ch) }; s(4, `r ← ${n} mod ${b} = ${r}.`);
            ch = D[r] + ch; st.vars.ch = q(ch);
            if (r < 10) s(6, `${r} < 10 : on colle "${r}" à gauche → ch = "${ch}".`); else s(8, `${r} ≥ 10 : Chr(${r} + 55) = Chr(${r + 55}) = "${D[r]}" → ch = "${ch}".`);
            const o = n; n = Math.floor(n / b); st.vars.n = n; st.cols.push({ h: "Tour " + t, n, r, ch: q(ch) }); s(10, `n ← ${o} div ${b} = ${n}.`);
          }
          s(12, `Retourner "${ch}" : les restes lus du dernier au premier.`);
          return R.S;
        },
        vis: st => boxes(st.vars) + trace(st.cols, ["n", "r", "ch"])
      },
      "Base b → base 10": {
        code: ["Fonction valeur_chiffre (c : caractère) : entier", "Début", '  Si "0" ≤ c ≤ "9" Alors', "    Retourner Ord(c) - 48", "  Sinon", "    Retourner Ord(c) - 55", "  Fin Si", "Fin", "", "Fonction conv_b_10 (ch : chaîne ; b : entier) : entier", "Début", "  n ← 0", "  Pour i de 0 à long(ch) - 1 Faire", "    n ← n * b + valeur_chiffre(ch[i])", "  Fin Pour", "  Retourner n", "Fin"],
        fields: [["ch", "ch =", 8, "4B", "txt"], ["b", "b =", 3, 16]], hint: "chiffres et lettres majuscules",
        read: r => { const ch = r.ch.trim().toUpperCase(), b = readInt(r.b, 2, 16); if (b == null) return "b doit être entre 2 et 16."; if (!ch || ch.length > 8 || [...ch].some(c => D.indexOf(c) < 0 || D.indexOf(c) >= b)) return `ch doit contenir 1 à 8 chiffres valables en base ${b} (de 0 à ${D[b - 1]}).`; return { ch, b }; },
        gen: ({ ch, b }) => {
          const R = rec(), st = { line: 11, msg: "", cols: [{ h: "Avant", c: "", n: 0 }], vars: { ch: q(ch), b, n: 0 }, ch, i: null }, s = (line, msg) => { st.line = line; st.msg = msg; R.snap(st); };
          let n = 0; s(11, "n ← 0.");
          for (let i = 0; i < ch.length; i++) {
            const c = ch[i], v = D.indexOf(c); st.i = i; st.vars = { b, i, "ch[i]": q(c), n };
            s(12, `i = ${i} : on lit ch[${i}] = "${c}".`);
            s(v < 10 ? 3 : 5, v < 10 ? `valeur_chiffre("${c}") : Ord("${c}") - 48 = ${c.charCodeAt(0)} - 48 = ${v}.` : `valeur_chiffre("${c}") : Ord("${c}") - 55 = ${c.charCodeAt(0)} - 55 = ${v}.`);
            const o = n; n = n * b + v; st.vars.n = n; st.cols.push({ h: '"' + c + '"', c: `${o} × ${b} + ${v}`, n }); s(13, `n ← ${o} × ${b} + ${v} = ${n}.`);
          }
          st.i = null; s(15, `Retourner ${n} : (${ch})${b === 10 ? "" : "₍" + b + "₎"} = ${n} en base 10.`);
          return R.S;
        },
        vis: st => arr([...st.ch], { noidx: false, lab: "ch", cls: st.i == null ? {} : { [st.i]: "cmp" }, ptr: st.i == null ? {} : { [st.i]: ["i"] } }) + boxes(st.vars) + trace(st.cols, ["c", "n"])
      }
    });
  }

  /* Fibonacci */
  function mFibo(root) {
    Anim(root, "fibonacci(n) pas à pas", { "Fibonacci": {
      code: ["Fonction fibonacci (n : entier) : entier", "Début", "  Si n ≤ 1 Alors", "    Retourner n", "  Fin Si", "  a ← 0", "  b ← 1", "  Pour i de 2 à n Faire", "    c ← a + b", "    a ← b", "    b ← c", "  Fin Pour", "  Retourner b", "Fin"],
      fields: [["n", "n =", 3, 6]], hint: "de 0 à 15",
      read: r => { const n = readInt(r.n, 0, 15); return n == null ? "n doit être un entier entre 0 et 15." : { n }; },
      gen: ({ n }) => {
        const R = rec(), F = [0, 1]; for (let k = 2; k <= n; k++) F.push(F[k - 1] + F[k - 2]);
        const st = { line: 2, msg: "", known: 0, ia: null, ib: null, cols: [], vars: { n } }, s = (line, msg) => { st.line = line; st.msg = msg; R.snap(st); };
        s(2, `n = ${n} ≤ 1 ? ${bool(n <= 1)}.`);
        if (n <= 1) { st.known = n + 1; st.ib = n; s(3, `Retourner ${n} : F${n} = ${n}.`); return R.S; }
        let a = 0, b = 1; st.known = 1; st.ia = 0; st.vars = { n, a }; s(5, "a ← 0 : a contient F₀.");
        st.known = 2; st.ib = 1; st.vars = { n, a, b }; s(6, "b ← 1 : b contient F₁.");
        for (let i = 2; i <= n; i++) {
          const c = a + b; st.vars = { n, i, a, b, c }; st.known = i + 1; st.ic = i; s(8, `i = ${i} : c ← a + b = ${a} + ${b} = ${c} (c'est F${i}).`);
          a = b; st.vars.a = a; st.ia = i - 1; s(9, `a ← b = ${a} : on avance d'un cran.`);
          b = c; st.vars.b = b; st.ib = i; st.ic = null; st.cols.push({ h: "i = " + i, c, a, b }); s(10, `b ← c = ${b} : a et b sont maintenant F${i - 1} et F${i}.`);
        }
        s(12, `Retourner b = ${b} : F${n} = ${b}.`);
        return R.S;
      },
      vis: st => `<div class="vz-chips vz-fib">${Array.from({ length: st.vars.n + 1 }, (_, k) => { const c = k >= st.known ? "" : k === st.ib || k === st.ic ? "on" : k === st.ia ? "a" : "done"; return `<span class="${c}"><small>F${k}</small>${k < st.known ? fibv(k) : "?"}${k === st.ia ? "<em>a</em>" : k === st.ib ? "<em>b</em>" : ""}</span>`; }).join("")}</div>` + boxes(st.vars) + (st.cols.length ? trace(st.cols, ["c", "a", "b"]) : "")
    } });
  }
  const fibv = k => { let a = 0, b = 1; for (let i = 0; i < k; i++) [a, b] = [b, a + b]; return a; };

  /* π par la formule de Leibniz */
  function mLeib(root) {
    Anim(root, "π par la formule de Leibniz, tour par tour", { "Leibniz": {
      code: ["Fonction leibniz (eps : réel) : réel", "Début", "  s ← 0", "  k ← 0", "  terme ← 1", "  Tant que terme ≥ eps Faire", "    Si k mod 2 = 0 Alors", "      s ← s + terme", "    Sinon", "      s ← s - terme", "    Fin Si", "    k ← k + 1", "    terme ← 1 / (2 * k + 1)", "  Fin Tant que", "  Retourner 4 * s", "Fin"],
      fields: [["eps", "eps =", 0, "0.15", "sel"]], opts: { eps: ["0.5", "0.2", "0.15", "0.1", "0.05", "0.02"] }, hint: "Plus eps est petit, plus il faut de tours.",
      read: r => ({ eps: r.eps }),
      gen: ({ eps }) => {
        const e = Number(eps), R = rec(), st = { line: 2, msg: "", s: 0, cols: [], vars: {} }, snap = (line, msg) => { st.line = line; st.msg = msg; R.snap(st); };
        let s = 0, k = 0, terme = 1; st.vars = { eps, s: 0, k: 0, terme: 1 }; snap(4, "s ← 0, k ← 0, terme ← 1 : le premier terme de la somme est 1.");
        for (;;) {
          const go = terme >= e; snap(5, `terme = ${fmt(terme)} ≥ ${eps} ? ${bool(go)}.${go ? "" : " Le terme est assez petit : on s'arrête."}`); if (!go) break;
          const o = s; if (k % 2 === 0) { s += terme; st.s = s; st.vars.s = fmt(s); snap(7, `k = ${k} est pair : s ← ${fmt(o)} + ${fmt(terme)} = ${fmt(s)}.`); }
          else { s -= terme; st.s = s; st.vars.s = fmt(s); snap(9, `k = ${k} est impair : s ← ${fmt(o)} - ${fmt(terme)} = ${fmt(s)}.`); }
          k++; terme = 1 / (2 * k + 1); st.vars.k = k; st.vars.terme = fmt(terme); st.cols.push({ h: "Tour " + k, s: fmt(s), "4 × s": fmt(4 * s) });
          snap(12, `k ← ${k}, terme ← 1 / ${2 * k + 1} = ${fmt(terme)}.`);
        }
        st.vars["4 × s"] = fmt(4 * s); snap(14, `Retourner 4 × ${fmt(s)} = ${fmt(4 * s)} après ${k} terme${k > 1 ? "s" : ""}. π ≈ 3.1416 : l'écart est de ${fmt(Math.abs(4 * s - Math.PI))}.`);
        return R.S;
      },
      vis: st => { const v = 4 * st.s, pos = x => Math.max(0, Math.min(100, (x - 2.4) / 1.8 * 100)); return `<div class="vz-line"><i class="pi" style="left:${pos(Math.PI)}%"><span>π</span></i>${st.s ? `<i class="cur" style="left:${pos(v)}%"><span>${fmt(v)}</span></i>` : ""}<small style="left:0">2.4</small><small style="left:100%">4.2</small></div>` + boxes(st.vars) + (st.cols.length ? trace(st.cols, ["s", "4 × s"]) : ""); }
    } });
  }

  /* Trier un tableau d'enregistrements */
  function mRec(root) {
    const BASE = [["Yasmine", 11.5], ["Omar", 14], ["Lina", 9.25], ["Karim", 16]];
    let data = BASE;
    Anim(root, "Trier des élèves par moyenne décroissante", { "Tri": {
      code: ["Procédure trier (@T : Tab ; n : entier)", "Début", "  Répéter", "    echange ← Faux", "    Pour i de 0 à n - 2 Faire", "      Si T[i].moy < T[i + 1].moy Alors", "        aux ← T[i]", "        T[i] ← T[i + 1]", "        T[i + 1] ← aux", "        echange ← Vrai", "      Fin Si", "    Fin Pour", "  Jusqu'à (echange = Faux)", "Fin"],
      fields: [], extra: '<button class="vz-b vz-rnd" type="button">🎲 Autres moyennes</button><button class="vz-b vz-base" type="button">Exemple du cours</button>',
      bind: (f, p, go) => { f.querySelector(".vz-rnd").onclick = () => { data = BASE.map(([nm]) => [nm, Math.round((6 + Math.random() * 13) * 4) / 4]); go(); }; f.querySelector(".vz-base").onclick = () => { data = BASE; go(); }; },
      read: () => ({}),
      gen: () => {
        const T = data.map(([nom, moy]) => ({ nom, moy })), n = T.length, R = rec(), st = { line: 0, msg: "", T, cls: {}, ptr: {}, vars: {} }, s = (line, msg, e = {}) => { st.line = line; st.msg = msg; st.cls = e.cls || {}; st.ptr = e.ptr || {}; R.snap(st); };
        s(0, "Chaque case de T est un enregistrement (nom, moy). On compare les moyennes, mais on déplace l'enregistrement ENTIER.");
        let ech, p = 0;
        do {
          p++; ech = false; st.vars = { parcours: p, echange: "Faux" }; s(3, `Parcours ${p} : echange ← Faux.`);
          for (let i = 0; i <= n - 2; i++) {
            const lt = T[i].moy < T[i + 1].moy; st.vars.i = i;
            s(5, `T[${i}].moy = ${fmt(T[i].moy)} < T[${i + 1}].moy = ${fmt(T[i + 1].moy)} ? ${bool(lt)}.`, { cls: { [i]: "cmp", [i + 1]: "cmp" }, ptr: { [i]: ["i"], [i + 1]: ["i+1"] } });
            if (lt) { [T[i], T[i + 1]] = [T[i + 1], T[i]]; ech = true; st.vars.echange = "Vrai"; s(8, `On échange : ${T[i].nom} passe devant ${T[i + 1].nom} (nom ET moyenne ensemble). echange ← Vrai.`, { cls: { [i]: "swap", [i + 1]: "swap" }, ptr: { [i]: ["i"], [i + 1]: ["i+1"] } }); }
          }
          delete st.vars.i; s(12, `Fin du parcours ${p} : echange = ${bool(ech)}.${ech ? " On recommence." : " Aucun échange : T est trié !"}`, ech ? {} : { cls: Object.fromEntries(T.map((_, i) => [i, "ok"])) });
        } while (ech);
        return R.S;
      },
      vis: st => `<div class="vz-arr vz-recs" style="--n:${st.T.length}">${st.T.map((e, i) => `<div class="vz-ac ${st.cls[i] || ""}"><b>${H(e.nom)}<br><span>${fmt(e.moy)}</span></b><small>T[${i}]</small>${st.ptr[i] ? `<em>↑ ${st.ptr[i].join(", ")}</em>` : ""}</div>`).join("")}</div>`
    } });
  }

  /* Fichier texte : remplir puis somme */
  function mFich(root) {
    Anim(root, "Un fichier texte pas à pas : écrire puis relire", { "nombres.txt": {
      code: ["Procédure remplir ()", "Début", '  Ouvrir("nombres.txt", f, "w")', "  Lire(x)", "  Tant que x ≥ 0 Faire", "    Ecrire_nl(f, Convch(x))", "    Lire(x)", "  Fin Tant que", "  Fermer(f)", "Fin", "", "Fonction somme () : entier", "Début", '  Ouvrir("nombres.txt", f, "r")', "  s ← 0", "  Tant que non Fin_Fichier(f) Faire", "    Lire_Ligne(f, ch)", "    s ← s + Valeur(ch)", "  Fin Tant que", "  Fermer(f)", "  Retourner s", "Fin"],
      fields: [["t", "On tape :", 14, "12 5 30 -1"]], hint: "des entiers, puis un négatif pour finir",
      read: r => { const t = readList(r.t, 1, 7, -99, 999); if (!t) return "Entre 1 à 7 entiers séparés par des espaces."; if (!t.some(v => v < 0)) return "Termine par un nombre négatif (par exemple -1)."; return { t: t.join(" ") }; },
      gen: ({ t }) => {
        const K = t.split(" ").map(Number), R = rec(), st = { line: 2, msg: "", kb: K.map(String), used: 0, file: [], open: "", rd: null, vars: {} }, s = (line, msg) => { st.line = line; st.msg = msg; R.snap(st); };
        st.open = "w"; s(2, 'Ouverture en mode "w" : nombres.txt est créé vide (s\'il existait, son contenu est effacé).');
        let x = K[st.used++]; st.vars = { x }; s(3, `Lire(x) : on tape ${x}.`);
        for (;;) {
          s(4, `x = ${x} ≥ 0 ? ${bool(x >= 0)}.`); if (x < 0) break;
          st.file.push(String(x)); s(5, `Ecrire_nl : la ligne "${x}" est ajoutée au fichier, avec un retour à la ligne.`);
          x = K[st.used++]; st.vars = { x }; s(6, `Lire(x) : on tape ${x}.`);
        }
        st.open = ""; s(8, `Fermer(f) : le fichier contient ${st.file.length} ligne${st.file.length > 1 ? "s" : ""}. Le nombre négatif n'est pas écrit.`);
        st.open = "r"; st.rd = 0; st.vars = {}; s(13, 'Ouverture en mode "r" : la tête de lecture est au début du fichier.');
        let S = 0; st.vars = { s: 0 }; s(14, "s ← 0.");
        for (;;) {
          const fin = st.rd >= st.file.length; s(15, `Fin_Fichier(f) ? ${bool(fin)}.${fin ? " Plus de ligne à lire." : ""}`); if (fin) break;
          const ch = st.file[st.rd]; st.rd++; st.vars = { ch: q(ch), s: S }; s(16, `Lire_Ligne : ch ← "${ch}", et la tête passe à la ligne suivante.`);
          const o = S; S += Number(ch); st.vars.s = S; s(17, `s ← ${o} + Valeur("${ch}") = ${S}.`);
        }
        st.open = ""; s(19, "Fermer(f).");
        s(20, `Retourner s = ${S}.`);
        return R.S;
      },
      vis: st => `<div class="vz-kb"><span>Clavier</span>${st.kb.map((v, i) => `<i class="${i < st.used ? "used" : ""}${i === st.used - 1 && st.line < 11 ? " on" : ""}">${H(v)}</i>`).join("")}</div><div class="vz-file${st.open ? " open" : ""}"><span>📄 nombres.txt ${st.open ? `· ouvert en "${st.open}"` : "· fermé"}</span>${st.file.length ? st.file.map((l, i) => `<div class="${st.rd != null && i === st.rd - 1 && st.open ? "on" : ""}${st.rd != null && i < st.rd - 1 ? " read" : ""}">${H(l)}<small>↵</small></div>`).join("") : '<div class="vz-none">(vide)</div>'}${st.open === "r" ? `<div class="vz-head-r" style="--r:${st.rd}">▶</div>` : ""}</div>` + boxes(st.vars)
    } });
  }

  /* Fonction somme : une seule fonction, plusieurs appels avec des valeurs différentes */
  function mSomme(root) {
    const frames = st => `<div class="vz-mem"><div class="vz-frame"><span>Algorithme principal</span>${Object.keys(st.m).length ? Object.entries(st.m).map(([a, b]) => `<i>${a} = <b>${H(b)}</b></i>`).join("") : '<i class="vz-none">aucune variable</i>'}</div><div class="vz-arrow">${H(st.arrow || "")}</div><div class="vz-frame vz-sub${st.on ? " on" : ""}"><span>somme${st.n ? " · appel n°" + st.n : ""}</span>${st.on ? Object.entries(st.f).map(([a, b]) => `<i>${a} = <b>${H(b)}</b></i>`).join("") : '<i class="vz-none">en attente d\'un appel</i>'}</div></div>`;
    Anim(root, "Une fonction, plusieurs appels", { "somme": {
      code: p => ["Fonction somme (a : entier, b : entier) : entier", "Début", "  Retourner a + b", "Fin", "", "Algorithme principal", "Début", `  Écrire(somme(${p.a}, ${p.b}))`, "  Écrire(somme(10, 7))", `  x ← ${p.x}`, "  Écrire(somme(x, 5))", "Fin"],
      fields: [["a", "1er appel : somme(", 3, 2, null, null, "call"], ["b", ",", 3, 3, null, ")", "call"], ["x", "x =", 3, 4]],
      read: r => { const a = readInt(r.a, -99, 999), b = readInt(r.b, -99, 999), x = readInt(r.x, -99, 999); return a == null || b == null || x == null ? "Choisis des entiers entre -99 et 999." : { a, b, x }; },
      gen: ({ a, b, x }) => {
        const R = rec(), st = { line: 6, msg: "", m: {}, f: {}, on: false, n: 0, arrow: "", out: [], cnt: "" }, s = (line, msg) => { st.line = line; st.msg = msg; st.cnt = `<span>Appels : <b>${st.n}</b></span>`; R.snap(st); };
        const call = (line, ea, eb, va, vb, note) => {
          s(line, `Pour afficher, il faut d'abord calculer somme(${ea}, ${eb}) : on appelle la fonction.`);
          st.n++; st.on = true; st.f = { a: va, b: vb }; st.arrow = `a ← ${va}, b ← ${vb}`;
          s(0, `Appel n°${st.n} : les paramètres formels reçoivent les valeurs des paramètres effectifs : a ← ${va}${note || ""}, b ← ${vb}.`);
          st.arrow = `retourne ${va + vb}`; s(2, `Retourner a + b = ${va} + ${vb} = ${va + vb} : le résultat repart vers l'appel.`);
          st.on = false; st.f = {}; st.arrow = ""; st.out.push(String(va + vb));
          s(line, `Écrire affiche ${va + vb}. Les variables a et b disparaissent jusqu'au prochain appel.`);
        };
        s(6, "Le programme principal commence. La fonction somme est écrite une seule fois, mais on peut l'appeler autant de fois qu'on veut.");
        call(7, a, b, a, b);
        call(8, 10, 7, 10, 7);
        st.m = { x }; s(9, `x ← ${x}.`);
        call(10, "x", 5, x, 5, ` (une copie de x)`);
        s(11, `Fin : la même fonction a été appelée ${st.n} fois, avec des valeurs différentes, et a donné ${st.out.join(", ")}.`);
        return R.S;
      },
      vis: st => frames(st) + screen(st.out)
    } });
  }

  const EXTRA = { pour: mPour, tqdiv: mDiv, reptq: mRep, mat: mMat, si: mSi, an: mAn, tab: mTab, sp: mSP, somme: mSomme, mystere: mMystere, tabfn: mTabFn, arith: mArith, conv: mConv, fibo: mFibo, leibniz: mLeib, trirec: mRec, fich: mFich };
  document.querySelectorAll(".viz[data-viz]").forEach(r => (EXTRA[r.dataset.viz] || mount)(r));
})();
