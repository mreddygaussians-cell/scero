// In-lesson interactions. Each widget renders into a panel and calls api.done() when the learner can continue.
// api: { react(ok, text) presenter reacts and speaks; say(text, voice) speak in another voice; done() }
window.IX = (function () {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const segs = (arr, cls) => (Array.isArray(arr) ? arr : [arr]).map(s => typeof s === "string" ? esc(s)
    : `<button type="button" class="spot ${s.hidden ? "hid" : ""} ${cls || ""}" data-spot="${esc(s.spot)}">${esc(s.t)}</button>`).join("");

  function check(ix, el, api) {
    el.innerHTML = `<p class="ix-q">${esc(ix.q)}</p><div class="ix-opts">${ix.options.map((o, i) => `<button type="button" data-o="${i}">${esc(o)}</button>`).join("")}</div><div class="ix-fb hide"></div>`;
    el.querySelector(".ix-opts").onclick = e => {
      const b = e.target.closest("[data-o]"); if (!b || b.disabled) return;
      const k = +b.dataset.o, ok = k === ix.answer;
      el.querySelectorAll("[data-o]").forEach(x => { x.disabled = true; if (+x.dataset.o === ix.answer) x.classList.add("right"); else if (x === b) x.classList.add("wrong"); });
      const fb = el.querySelector(".ix-fb"); fb.classList.remove("hide"); fb.className = "ix-fb " + (ok ? "good" : "bad");
      fb.innerHTML = `<b>${ok ? "That's right." : "Not quite."}</b> <span></span>`; fb.lastChild.textContent = ix.why;
      api.react(ok, (ok ? "That's right. " : "Not quite. ") + ix.why); api.done();
    };
  }

  function hotspot(ix, el, api) {
    const m = ix.email, n = Object.keys(ix.spots).length, found = new Set();
    el.innerHTML = `<p class="ix-q">${esc(ix.prompt)}</p>
      <div class="mailmock"><div class="mm-bar"><span></span><span></span><span></span><b>${esc(m.app || "Inbox")}</b></div>
        <div class="mm-head"><div class="mm-av">${esc((m.fromName || "?")[0])}</div><div><div class="mm-from"><b>${esc(m.fromName)}</b> ${segs(m.from)}</div><div class="mm-to">to me · ${esc(m.time || "")}</div></div></div>
        <div class="mm-subj">${segs(m.subject)}</div>
        <div class="mm-body">${m.body.map(p => `<p>${segs(p)}</p>`).join("")}</div>
        ${m.attach ? `<div class="mm-att">📎 ${segs(m.attach)}</div>` : ""}
      </div>
      <div class="ix-row"><span class="ix-count">0 of ${n} red flags found</span><button type="button" class="ghost" data-reveal>Show me all</button></div>
      <ol class="ix-found"></ol>`;
    const mark = (id, silent) => {
      if (found.has(id)) return; found.add(id);
      el.querySelectorAll(`[data-spot="${CSS.escape(id)}"]`).forEach(x => x.classList.add("found"));
      const s = ix.spots[id], li = document.createElement("li"); li.innerHTML = `<b></b> <span></span>`;
      li.firstChild.textContent = s.label; li.lastChild.textContent = s.why; el.querySelector(".ix-found").appendChild(li);
      el.querySelector(".ix-count").textContent = `${found.size} of ${n} red flags found`;
      if (!silent) api.react(true, s.label + ". " + s.why);
      if (found.size === n) { el.querySelector("[data-reveal]").classList.add("hide"); if (!silent) api.react(true, "Well spotted. You found every red flag."); api.done(); }
    };
    el.addEventListener("click", e => {
      const s = e.target.closest("[data-spot]"); if (s) return mark(s.dataset.spot);
      if (e.target.closest("[data-reveal]")) { Object.keys(ix.spots).forEach(id => mark(id, true)); api.done(); }
    });
  }

  function inbox(ix, el, api) {
    let left = ix.items.length, right = 0;
    el.innerHTML = `<p class="ix-q">${esc(ix.prompt)}</p><div class="inbox">${ix.items.map((m, i) => `<div class="ib-row" data-i="${i}">
      <div class="ib-av">${esc((m.from || "?")[0])}</div><div class="ib-txt"><b>${esc(m.from)}</b><span class="ib-s">${esc(m.subject)}</span><span class="ib-p">${esc(m.preview)}</span><div class="ib-fb hide"></div></div>
      <div class="ib-act"><button type="button" class="ghost" data-a="safe">Looks safe</button><button type="button" class="ghost" data-a="report">🚩 Report</button></div></div>`).join("")}</div>
      <div class="ix-row"><span class="ix-count">${left} to review</span></div>`;
    el.querySelector(".inbox").onclick = e => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      const row = b.closest(".ib-row"), m = ix.items[+row.dataset.i]; if (row.classList.contains("done")) return;
      const ok = (b.dataset.a === "report") === !!m.phish; row.classList.add("done", ok ? "good" : "bad"); if (ok) right++;
      const fb = row.querySelector(".ib-fb"); fb.classList.remove("hide"); fb.textContent = (ok ? "✓ " : "✗ ") + (m.phish ? "Phishing: " : "Genuine: ") + m.why;
      api.react(ok, (ok ? "Good call. " : "Careful. ") + m.why);
      el.querySelector(".ix-count").textContent = --left ? `${left} to review` : `${right} of ${ix.items.length} correct`;
      if (!left) api.done();
    };
  }

  function sort(ix, el, api) {
    let left = ix.items.length, right = 0;
    el.innerHTML = `<p class="ix-q">${esc(ix.prompt)}</p><div class="sorts">${ix.items.map((it, i) => `<div class="so-row" data-i="${i}"><span class="so-t">${esc(it.t)}</span>
      <div class="so-b">${ix.buckets.map(b => `<button type="button" class="ghost" data-b="${esc(b.id)}">${esc(b.label)}</button>`).join("")}</div><div class="so-fb hide"></div></div>`).join("")}</div>
      <div class="ix-row"><span class="ix-count">${left} to sort</span></div>`;
    el.querySelector(".sorts").onclick = e => {
      const b = e.target.closest("[data-b]"); if (!b) return;
      const row = b.closest(".so-row"), it = ix.items[+row.dataset.i]; if (row.classList.contains("done")) return;
      const ok = b.dataset.b === it.b; if (ok) right++;
      row.classList.add("done", ok ? "good" : "bad");
      row.querySelectorAll("[data-b]").forEach(x => { x.disabled = true; if (x.dataset.b === it.b) x.classList.add("right"); else if (x === b) x.classList.add("wrong"); });
      const fb = row.querySelector(".so-fb"); fb.classList.remove("hide"); fb.textContent = it.why;
      api.react(ok, (ok ? "Correct. " : "Not quite. ") + it.why);
      el.querySelector(".ix-count").textContent = --left ? `${left} to sort` : `${right} of ${ix.items.length} correct`;
      if (!left) api.done();
    };
  }

  function branch(ix, el, api) {
    const ch = (window.CAST || {})[ix.char] || {};
    el.innerHTML = `<p class="ix-q">${esc(ix.setting)}</p><div class="br"><div class="br-ch">${window.drawCharacter(ix.char, "small")}<div class="br-nm"><b>${esc(ch.name || "")}</b><span>${esc(ch.role || "")}</span></div></div>
      <div class="br-main"><div class="bubble"></div><div class="br-ch-opts"></div><div class="br-out hide"></div></div></div>`;
    const go = id => {
      const n = ix.nodes[id]; const bub = el.querySelector(".bubble"), opts = el.querySelector(".br-ch-opts"), out = el.querySelector(".br-out");
      if (n.say) { bub.textContent = n.say; bub.classList.remove("hide"); api.say(n.say, ch.voice, el.querySelector(".br-ch svg")); }
      if (n.end) {
        opts.innerHTML = ""; out.className = "br-out " + (n.good ? "good" : "bad");
        out.innerHTML = `<b>${n.good ? "Great outcome." : "Risky outcome."}</b> <span></span><div><button type="button" class="ghost" data-restart>Try a different choice</button></div>`;
        out.querySelector("span").textContent = n.lesson; api.react(!!n.good, n.lesson); api.done();
      } else {
        out.className = "br-out hide";
        opts.innerHTML = n.choices.map((c, i) => `<button type="button" data-n="${esc(c.next)}">${esc(c.label)}</button>`).join("");
      }
    };
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-n]"); if (b) return go(b.dataset.n);
      if (e.target.closest("[data-restart]")) go(ix.start);
    });
    const sv = el.querySelector(".br-ch svg"); if (sv) sv.dataset.pose = "heart";
    go(ix.start);
  }

  // Live passphrase strength tester.
  function password(ix, el, api) {
    el.innerHTML = `<p class="ix-q">${esc(ix.prompt)}</p>
      <div class="pw"><input id="pw-in" type="text" autocomplete="off" spellcheck="false" placeholder="Try something like: violet kettle orbit tango" aria-label="Practice passphrase">
      <div class="pw-bar"><i></i></div><div class="pw-row"><b class="pw-l">Start typing</b><span class="pw-t"></span></div><ul class="pw-tips"></ul>
      <p class="pw-note">Practice only. Never type a password you actually use.</p></div>
      <div class="ix-row"><span class="muted-s">Try a few ideas and see how the meter reacts.</span><button type="button" class="ghost" data-tried>I'm done</button></div>`;
    let best = 0, praised = false;
    const common = /password|qwerty|12345|letmein|welcome|admin|iloveyou|summer|winter|monsoon|india|2023|2024|2025|2026|2027/i;
    el.querySelector("#pw-in").addEventListener("input", e => {
      const v = e.target.value, words = v.trim().split(/\s+/).filter(w => w.length >= 3).length;
      let sc = Math.min(40, v.length * 2) + Math.min(30, words * 8) + (/[A-Z]/.test(v) ? 5 : 0) + (/\d/.test(v) ? 5 : 0) + (/[^\w\s]/.test(v) ? 5 : 0);
      if (common.test(v)) sc -= 30; if (/(.)\1\1/.test(v)) sc -= 10; if (v.length < 8) sc = Math.min(sc, 15);
      sc = Math.max(0, Math.min(100, sc));
      const lvl = sc < 25 ? ["Very weak", "Cracked instantly", "#d93b3b"] : sc < 45 ? ["Weak", "Cracked in minutes to hours", "#e0590b"] : sc < 65 ? ["Fair", "Could take days to months", "#c99a06"] : sc < 85 ? ["Strong", "Would take many years", "#1aa35a"] : ["Very strong", "Practically uncrackable", "#13804a"];
      const bar = el.querySelector(".pw-bar i"); bar.style.width = Math.max(4, sc) + "%"; bar.style.background = lvl[2];
      el.querySelector(".pw-l").textContent = v ? lvl[0] : "Start typing"; el.querySelector(".pw-l").style.color = v ? lvl[2] : "";
      el.querySelector(".pw-t").textContent = v ? "Estimated: " + lvl[1] : "";
      const tips = [];
      if (v && v.length < 16) tips.push("Make it longer: aim for 16+ characters.");
      if (v && words < 4) tips.push("Use four or more random, unrelated words.");
      if (common.test(v)) tips.push("Avoid common words, seasons and years. Attackers try those first.");
      el.querySelector(".pw-tips").innerHTML = tips.map(t => `<li>${esc(t)}</li>`).join("");
      best = Math.max(best, sc);
      if (sc >= 65 && !praised) { praised = true; api.react(true, "Now that's a strong passphrase. Long, random words beat short, complicated passwords every time."); api.done(); }
    });
    el.addEventListener("click", e => { if (e.target.closest("[data-tried]")) { if (!praised) api.react(best >= 65, best >= 65 ? "Nice work. Longer and more random is always better." : "Try making it longer with a few random words. Length is what really counts."); api.done(); } });
  }

  // Tap the risky items in an illustrated scene.
  function picture(ix, el, api) {
    const n = Object.keys(ix.spots).length, found = new Set();
    el.innerHTML = `<p class="ix-q">${esc(ix.prompt)}</p><div class="pic">${(window.PICS || {})[ix.pic] || ""}</div>
      <div class="ix-row"><span class="ix-count">0 of ${n} risks found</span><button type="button" class="ghost" data-reveal>Show me all</button></div><ol class="ix-found"></ol>`;
    const mark = (id, silent) => {
      if (found.has(id)) return; found.add(id);
      el.querySelectorAll(`[data-spot="${CSS.escape(id)}"]`).forEach(x => x.classList.add("found"));
      const s = ix.spots[id], li = document.createElement("li"); li.innerHTML = `<b></b> <span></span>`;
      li.firstChild.textContent = s.label; li.lastChild.textContent = s.why; el.querySelector(".ix-found").appendChild(li);
      el.querySelector(".ix-count").textContent = `${found.size} of ${n} risks found`;
      if (!silent) api.react(true, s.label + ". " + s.why);
      if (found.size === n) { el.querySelector("[data-reveal]").classList.add("hide"); if (!silent) api.react(true, "Great eye. You found every risk on the desk."); api.done(); }
    };
    el.addEventListener("click", e => {
      const s = e.target.closest("[data-spot]"); if (s) return mark(s.dataset.spot);
      const ok = e.target.closest("[data-safe]"); if (ok) { api.react(false, ok.dataset.safe); return; }
      if (e.target.closest("[data-reveal]")) { Object.keys(ix.spots).forEach(id => mark(id, true)); api.done(); }
    });
    el.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-spot],[data-safe]")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
  }

  // End of a conversation: what should they do? A character replies to each choice.
  function choice(ix, el, api) {
    el.innerHTML = `<p class="ix-q">${esc(ix.q)}</p><div class="ix-opts">${ix.choices.map((c, i) => `<button type="button" data-c="${i}">${esc(c.label)}</button>`).join("")}</div>
      <div class="ch-out hide"><div class="ch-fig"></div><div class="ch-txt"><b></b><p></p></div></div>`;
    el.querySelector(".ix-opts").onclick = e => {
      const b = e.target.closest("[data-c]"); if (!b) return;
      const c = ix.choices[+b.dataset.c], who = (window.CAST || {})[c.who] || {};
      el.querySelectorAll("[data-c]").forEach(x => x.classList.remove("right", "wrong")); b.classList.add(c.good ? "right" : "wrong");
      const out = el.querySelector(".ch-out"); out.className = "ch-out " + (c.good ? "good" : "bad");
      out.querySelector(".ch-fig").innerHTML = window.drawCharacter(c.who, "small");
      const sv = out.querySelector("svg"); if (sv) { sv.dataset.pose = c.good ? "heart" : "chest"; sv.dataset.face = c.good ? "happy" : "concerned"; }
      out.querySelector("b").textContent = (who.name || "") + (c.good ? " · Great choice" : " · Not the best choice");
      out.querySelector("p").textContent = c.say;
      api.say(c.say, who.voice, sv); api.done();
    };
  }

  return { render(ix, el, api) { ({ check, hotspot, inbox, sort, branch, password, picture, choice })[ix.type](ix, el, api); } };
})();
