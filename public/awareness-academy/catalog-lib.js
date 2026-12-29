// Compact course format used by the catalog files.
// scenes: [module, title, visual, narration, [points]]   quiz: [question, [options], answerIndex, why]
window.BUILTIN_COURSES = window.BUILTIN_COURSES || [];
window.addCourse = function (meta, scenes, quiz) {
  window.BUILTIN_COURSES.push({
    builtin: true, voice: "airy", rate: 1, passMark: 80, ...meta,
    scenes: scenes.map(([module, title, visual, narration, points]) => ({ module, title, visual, narration, points })),
    quiz: quiz.map(([q, options, answer, why]) => ({ q, options, answer, why }))
  });
};

// Add scenes to an existing course. Each new scene goes at the end of its module
// (before the closing recap), or, for a new module, just before the recap.
// scenes: [module, title, visual, narration, [points], optional title to insert before]
window.extendCourse = function (id, scenes) {
  const c = window.BUILTIN_COURSES.find(x => x.id === id);
  if (!c) return;
  const isRecap = s => /^recap/i.test(s.title);
  scenes.forEach(([module, title, visual, narration, points, before]) => {
    const sc = { module, title, visual, narration, points };
    if (before) { const b = c.scenes.findIndex(s => s.title === before); if (b >= 0) { c.scenes.splice(b, 0, sc); return; } }
    let at = -1;
    c.scenes.forEach((s, i) => { if (s.module === module) at = i; });
    if (at >= 0 && !isRecap(c.scenes[at])) c.scenes.splice(at + 1, 0, sc);
    else {
      const r = c.scenes.findIndex(isRecap);
      c.scenes.splice(r >= 0 ? r : c.scenes.length, 0, sc);
    }
  });
  const r = c.scenes.findIndex(isRecap);
  if (r > 0) c.scenes[r].module = c.scenes[r - 1].module;
};
