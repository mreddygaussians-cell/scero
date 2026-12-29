// Track (category) list and the category for the original four courses.
window.COURSE_TRACKS = [
  { name: "Security essentials", blurb: "Everyday security habits for every employee." },
  { name: "Privacy & AI", blurb: "Personal data, privacy law and safe use of AI." },
  { name: "Ethics & compliance", blurb: "Integrity, anti-bribery, AML and speaking up." },
  { name: "Workplace & HR", blurb: "POSH, inclusion, safety and acceptable use." },
  { name: "Engineering & standards", blurb: "Secure code, cloud, ISO 27001 and PCI DSS." }
];
(function () {
  const set = { infosec: "Security essentials", privacy: "Privacy & AI", aisec: "Privacy & AI", securecode: "Engineering & standards" };
  (window.BUILTIN_COURSES || []).forEach(c => { if (!c.category && set[c.id]) c.category = set[c.id]; });
})();
