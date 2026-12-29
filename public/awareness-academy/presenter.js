// Presenter cast, drawn in a flat illustration style.
// Animation hooks: data-m (mouth shape 0-4), data-pose (rest | present | chest | wave), classes talking / happy / thinking.
window.CAST = {
  maya:  { name: "Maya",  role: "Security Lead",      skin: "#c98d62", shade: "#b0754d", hair: "#1c1a24", hairStyle: "long",  outfit: "sweater", top: "#f4b860", top2: "#e39f45", voice: "airy" },
  arjun: { name: "Arjun", role: "Security Engineer",  skin: "#b77b52", shade: "#9c6440", hair: "#1f1b1b", hairStyle: "short", outfit: "shirt",   top: "#cfe3f7", top2: "#a9c9ea", tie: "#c0392b", beard: true, glasses: true, voice: "rounded" },
  zara:  { name: "Zara",  role: "Privacy Specialist", skin: "#7a4a2e", shade: "#643a22", hair: "#16121a", hairStyle: "curly", outfit: "blazer",  top: "#2b2f4a", top2: "#f2c94c", edge: "#1a1d33", voice: "glassy" },
  leo:   { name: "Leo",   role: "IT Support",         skin: "#f2c4a3", shade: "#e0a883", hair: "#7a4a2b", hairStyle: "wavyshort", outfit: "sweater", top: "#5fb3a1", top2: "#4a9988", voice: "buttery" },
  mei:   { name: "Mei",   role: "AI Governance Lead", skin: "#f5cfb3", shade: "#e6b494", hair: "#8a2e1d", hairStyle: "side",  outfit: "sweater", top: "#f7d6cf", top2: "#ecbdb2", voice: "airy" },
  sam:   { name: "Sam",   role: "Finance Manager",    skin: "#e7a98a", shade: "#d38f6e", hair: "#b8572e", hairStyle: "bob",   outfit: "blazer",  top: "#2a2d45", top2: "#f5c86a", edge: "#191b2e", voice: "glassy" },
  dev:   { name: "Dev",   role: "Developer",          skin: "#9a6240", shade: "#804e31", hair: "#141212", hairStyle: "short", outfit: "sweater", top: "#e2574c", top2: "#c9463c", voice: "buttery" },
  tom:   { name: "Tom",   role: "Sales Executive",    skin: "#f0c09c", shade: "#dca47f", hair: "#5a3a22", hairStyle: "wavyshort", outfit: "hoodie", top: "#3d7dd8", top2: "#2e64b3", edge: "#2e64b3", voice: "buttery" },
  jerry: { name: "Jerry", role: "Operations Analyst", skin: "#d39a72", shade: "#bb8058", hair: "#2a2420", hairStyle: "buzz", outfit: "polo", top: "#e94e77", top2: "#c73b61", glasses: true, edge: "#b83a5e", voice: "rounded" },
  chris: { name: "Chris", role: "IT Security Analyst", skin: "#8a5536", shade: "#714329", hair: "#1a1514", hairStyle: "bald", outfit: "suit", top: "#33384f", top2: "#3aa17e", beard: true, edge: "#232738", voice: "rounded" },
  priya: { name: "Priya", role: "HR Business Partner", skin: "#b9784e", shade: "#9f633d", hair: "#1a1416", hairStyle: "braid", outfit: "saree", top: "#c2185b", top2: "#f3b8c8", gold: true, edge: "#9c1249", voice: "airy" },
  rahul: { name: "Rahul", role: "Procurement Lead",   skin: "#a86c45", shade: "#8f5836", hair: "#161212", hairStyle: "short", outfit: "kurta", top: "#f1e3c6", top2: "#c9a86a", beard: true, edge: "#c9a86a", voice: "buttery" },
  fatima:{ name: "Fatima", role: "Compliance Officer", skin: "#d8a07c", shade: "#c2865f", hair: "#3b4a8a", hairStyle: "hijab", outfit: "cardigan", top: "#8a6fd6", top2: "#f3efe6", edge: "#6f58b8", voice: "glassy" },
  harpreet:{ name: "Harpreet", role: "Engineering Manager", skin: "#c48a62", shade: "#aa714c", hair: "#1b1716", wrap: "#e07a2f", hairStyle: "turban", outfit: "shirt", top: "#ffffff", top2: "#c9d3e6", tie: "#1f4f8b", beard: true, voice: "rounded" },
  ananya:{ name: "Ananya", role: "Data Protection Officer", skin: "#c1825a", shade: "#a76c45", hair: "#231a1c", hairStyle: "ponytail", outfit: "blazer", top: "#0f766e", top2: "#f3efe6", edge: "#0a5650", voice: "airy" },
  kofi:  { name: "Kofi",  role: "Finance Director",   skin: "#5a3622", shade: "#47291a", hair: "#121010", hairStyle: "bald", outfit: "cardigan", top: "#6b7d3a", top2: "#e9e4d8", glasses: true, edge: "#55632c", voice: "buttery" },
  elena: { name: "Elena", role: "Cloud Architect",    skin: "#f4d0b6", shade: "#e3b597", hair: "#c9a15a", hairStyle: "bun", outfit: "labcoat", top: "#f4f6fb", top2: "#7aa2e3", sleeve: "#f4f6fb", edge: "#c9d0e0", voice: "glassy" },
  raj:   { name: "Raj",   role: "Facilities & Safety", skin: "#9b6342", shade: "#825034", hair: "#151111", hairStyle: "short", outfit: "vest", top: "#2f3f63", top2: "#f5d300", edge: "#22304d", voice: "rounded" },
  nisha: { name: "Nisha", role: "Customer Success",   skin: "#c88d66", shade: "#ae744e", hair: "#1d1517", hairStyle: "long", outfit: "kurta", top: "#2a9d8f", top2: "#f2c14e", edge: "#23857a", voice: "airy" },
  omar:  { name: "Omar",  role: "Developer",          skin: "#b98563", shade: "#9f6d4d", hair: "#1c1715", hairStyle: "curlyshort", outfit: "tee", top: "#2f2f3a", top2: "#ef6f6c", beard: true, edge: "#1d1d25", voice: "buttery" },
  lucy:  { name: "Lucy",  role: "Marketing Manager",  skin: "#f6d5c2", shade: "#e5b9a1", hair: "#e3b36a", hairStyle: "bob", outfit: "cardigan", top: "#e9875f", top2: "#ffffff", edge: "#cf6f4a", voice: "glassy" },
  vikram:{ name: "Vikram", role: "Chief Financial Officer", skin: "#b07650", shade: "#96603d", hair: "#6f6a66", hairStyle: "short", outfit: "suit", top: "#1f2433", top2: "#8b1e3f", glasses: true, edge: "#14171f", voice: "rounded" },
  sara:  { name: "Sara",  role: "Team Lead",          skin: "#e6b08f", shade: "#d09474", hair: "#3a2418", hairStyle: "ponytail", outfit: "polo", top: "#2bb3a3", top2: "#1f8f82", edge: "#1f8f82", voice: "airy" }
};

window.drawCharacter = function (id, extraClass) {
  const c = window.CAST[id] || window.CAST.maya;
  const S = c.skin, SH = c.shade, H = c.hair, T = c.top, T2 = c.top2, E = c.edge || c.top2;
  const line = "#2b2233";
  // ---------- hair ----------
  const back = {
    long: `<path d="M78 84 C74 40 100 26 124 26 C150 26 170 42 168 86 C168 140 172 196 182 246 C164 254 148 246 142 228 L100 228 C94 246 78 254 60 246 C72 196 78 140 78 84 Z" fill="${H}"/>`,
    side: `<path d="M80 84 C76 42 100 28 124 28 C150 28 168 44 166 86 C164 130 166 170 156 214 C146 222 136 214 134 200 L102 196 C94 222 76 232 62 222 C74 180 82 132 80 84 Z" fill="${H}"/>`,
    bob: `<path d="M80 86 C74 42 100 30 122 30 C148 30 168 46 164 88 C166 112 172 132 166 150 C156 158 146 150 146 140 L98 140 C96 152 84 160 74 150 C70 130 78 110 80 86 Z" fill="${H}"/>`,
    curly: [[86,60,22],[108,44,22],[134,44,22],[156,60,22],[78,86,18],[164,86,18],[76,112,16],[166,112,16],[82,134,14],[160,134,14]].map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${H}"/>`).join(""),
    braid: `<path d="M80 86 C76 42 100 28 122 28 C148 28 168 44 164 88 C166 110 166 130 160 146 L84 146 C78 128 78 108 80 86 Z" fill="${H}"/>`,
    ponytail: `<path d="M150 56 C182 66 188 112 176 160 C170 170 162 164 164 150 C168 120 164 92 148 72 Z" fill="${H}"/>`,
    bun: `<circle cx="122" cy="30" r="17" fill="${H}"/>`,
    hijab: `<path d="M74 92 C72 44 100 26 122 26 C146 26 172 44 170 92 C172 128 178 156 190 176 C164 190 80 190 54 176 C66 156 72 128 74 92 Z" fill="${H}"/>`,
    turban: "", short: "", wavyshort: "", bald: "", buzz: "", curlyshort: ""
  }[c.hairStyle] || "";
  const front = {
    long: `<path d="M86 92 C82 56 100 38 124 38 C148 38 162 56 158 92 C150 74 140 62 124 58 C116 72 100 84 86 92 Z" fill="${H}"/><path d="M88 96 C82 136 84 180 98 218 C88 222 78 214 74 202 C70 170 74 128 84 100 Z" fill="${H}"/><path d="M156 96 C162 136 160 180 146 218 C156 222 166 214 170 202 C174 170 170 128 160 100 Z" fill="${H}"/>`,
    side: `<path d="M84 96 C80 58 100 38 124 38 C150 38 164 58 160 94 C158 76 150 62 140 56 C128 72 104 82 84 96 Z" fill="${H}"/><path d="M86 94 C78 136 80 186 96 226 C84 230 70 220 66 204 C62 168 70 126 82 98 Z" fill="${H}"/>`,
    bob: `<path d="M84 94 C80 54 102 38 124 38 C148 38 164 56 160 94 C154 72 146 62 132 58 C130 70 116 74 104 70 C96 76 90 84 84 94 Z" fill="${H}"/>`,
    curly: `<path d="M88 88 C88 60 104 50 122 50 C140 50 156 60 156 88 C146 74 136 68 122 68 C108 68 96 74 88 88 Z" fill="${H}"/>`,
    short: `<path d="M86 90 C80 50 104 34 126 36 C150 38 162 56 158 92 C154 76 146 64 132 60 C118 68 100 70 86 90 Z" fill="${H}"/><path d="M87 92 L88 106 M157 92 L156 106" stroke="${H}" stroke-width="6" stroke-linecap="round"/>`,
    wavyshort: `<path d="M86 92 C80 52 102 34 124 34 C150 34 164 54 158 92 C154 80 148 70 138 66 C134 74 124 72 118 66 C110 74 96 76 86 92 Z" fill="${H}"/><path d="M87 92 L88 106 M157 92 L156 106" stroke="${H}" stroke-width="6" stroke-linecap="round"/>`,
    braid: `<path d="M86 92 C82 54 102 38 124 38 C148 38 162 56 158 92 C152 70 138 60 120 60 C104 62 92 74 86 92 Z" fill="${H}"/>${[0,1,2,3,4,5].map(i => `<ellipse cx="${84 - i * 1.5}" cy="${118 + i * 18}" rx="9" ry="11" fill="${H}"/>`).join("")}<circle cx="76" cy="226" r="5" fill="${c.gold ? "#e9b949" : "#c2185b"}"/>`,
    ponytail: `<path d="M86 90 C82 52 102 38 124 38 C148 38 162 54 158 90 C152 70 140 60 122 58 C104 60 92 72 86 90 Z" fill="${H}"/><path d="M87 92 L88 104 M157 92 L156 104" stroke="${H}" stroke-width="5" stroke-linecap="round"/>`,
    bun: `<path d="M86 90 C82 52 102 40 124 40 C148 40 162 56 158 90 C152 70 138 60 122 60 C106 60 92 70 86 90 Z" fill="${H}"/>`,
    hijab: `<path d="M84 88 C84 52 102 40 122 40 C142 40 160 52 160 88 C154 66 140 54 122 54 C104 54 90 66 84 88 Z" fill="${H}"/>`,
    turban: `<path d="M82 80 C78 38 104 22 124 24 C148 24 168 40 162 80 C152 62 138 56 122 56 C106 56 92 62 82 80 Z" fill="${c.wrap || "#e07a2f"}"/><path d="M90 66 Q122 36 156 66 M96 50 Q124 30 150 52" stroke="#000" stroke-opacity=".15" stroke-width="3" fill="none"/>`,
    bald: `<ellipse cx="110" cy="54" rx="14" ry="6" fill="#ffffff" opacity=".18"/>`,
    buzz: `<path d="M87 84 C85 54 104 42 122 42 C140 42 159 54 157 84 C150 66 138 58 122 58 C106 58 94 66 87 84 Z" fill="${H}" opacity=".9"/>`,
    curlyshort: `${[[94,62,12],[108,52,13],[124,48,13],[140,52,13],[152,64,12],[90,78,9],[156,80,9]].map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${H}"/>`).join("")}`
  }[c.hairStyle] || "";
  const fem = ["long", "side", "bob", "curly", "braid", "ponytail", "bun", "hijab"].includes(c.hairStyle);
  const SL = c.sleeve || T;
  // ---------- clothes ----------
  const torso = `<path d="M122 150 C96 150 76 156 66 172 C56 190 54 232 56 300 L188 300 C190 232 188 190 178 172 C168 156 148 150 122 150 Z" fill="${T}"/>`;
  const outfit = {
    sweater: `<path d="M104 152 Q122 174 140 152 Q130 160 122 160 Q114 160 104 152 Z" fill="${SH}"/><path d="M100 150 Q122 178 144 150" fill="none" stroke="${T2}" stroke-width="7" stroke-linecap="round"/><path d="M84 214 Q90 250 86 300 M160 214 Q154 250 158 300" stroke="${T2}" stroke-width="2.5" fill="none" opacity=".7"/>`,
    blazer: `<path d="M100 152 L122 206 L144 152 Z" fill="${T2}"/><path d="M100 152 L122 206 L104 300 L74 300 C70 240 74 190 84 168 Z" fill="${T}"/><path d="M144 152 L122 206 L140 300 L170 300 C174 240 170 190 160 168 Z" fill="${T}"/><path d="M100 152 L112 196 L96 184 L104 168 Z M144 152 L132 196 L148 184 L140 168 Z" fill="${T}" stroke="${line}" stroke-width="1.6" stroke-linejoin="round"/>`,
    hoodie: `<path d="M94 152 C96 134 148 134 150 152 C140 166 104 166 94 152 Z" fill="${T2}"/><path d="M114 160 L112 200 M130 160 L132 200" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="112" cy="202" r="3" fill="#fff"/><circle cx="132" cy="202" r="3" fill="#fff"/><path d="M90 248 h64 v40 h-64 z" fill="none" stroke="${T2}" stroke-width="3" stroke-linejoin="round"/>`,
    polo: `<path d="M106 150 L118 164 L112 172 L98 158 Z M138 150 L126 164 L132 172 L146 158 Z" fill="${T2}"/><path d="M122 160 V196" stroke="${T2}" stroke-width="3"/><circle cx="122" cy="176" r="2.5" fill="#fff"/><circle cx="122" cy="188" r="2.5" fill="#fff"/>`,
    kurta: `<path d="M108 150 Q122 158 136 150 L136 157 Q122 165 108 157 Z" fill="${T2}"/><rect x="119" y="158" width="6" height="64" rx="2" fill="${T2}"/>${[0,1,2,3].map(i => `<circle cx="122" cy="${168 + i * 14}" r="2.2" fill="#fff"/>`).join("")}<path d="M96 156 Q122 176 148 156" stroke="${T2}" stroke-width="2" stroke-dasharray="2 5" fill="none"/>`,
    saree: `<path d="M66 172 C76 158 96 152 112 151 L104 206 C88 200 74 190 66 172 Z" fill="${T2}"/><path d="M112 151 C130 152 160 156 178 172 C188 200 190 240 188 300 L98 300 Z" fill="${T}"/><path d="M112 151 L98 300" stroke="#e9b949" stroke-width="7"/><path d="M118 151 L106 300" stroke="#e9b949" stroke-width="2"/>${[0,1,2,3,4].map(i => `<circle cx="${150 + (i % 2) * 14}" cy="${190 + i * 22}" r="3" fill="#e9b949" opacity=".8"/>`).join("")}`,
    cardigan: `<path d="M106 152 L138 152 L134 300 L110 300 Z" fill="${T2}"/><path d="M106 152 Q122 164 138 152" stroke="${T2}" stroke-width="4" fill="none"/><path d="M106 152 L110 300 M138 152 L134 300" stroke="#000" stroke-opacity=".18" stroke-width="2.5"/>${[0,1,2].map(i => `<circle cx="104" cy="${196 + i * 26}" r="3" fill="#000" opacity=".25"/>`).join("")}`,
    vest: `<path d="M74 176 C80 162 96 155 108 153 L114 300 L70 300 C68 250 70 205 74 176 Z" fill="${T2}"/><path d="M170 176 C164 162 148 155 136 153 L130 300 L174 300 C176 250 174 205 170 176 Z" fill="${T2}"/><path d="M70 236 H114 M130 236 H174 M70 262 H114 M130 262 H174" stroke="#d9dde8" stroke-width="7"/><path d="M108 153 Q122 166 136 153" stroke="#fff" stroke-width="3" fill="none"/>`,
    labcoat: `<path d="M104 152 L122 186 L140 152 Z" fill="${T2}"/><path d="M104 152 L122 186 L112 300 L70 300 C66 240 70 190 80 168 Z" fill="${T}"/><path d="M140 152 L122 186 L132 300 L174 300 C178 240 174 190 164 168 Z" fill="${T}"/><path d="M104 152 L114 196 L98 186 Z M140 152 L130 196 L146 186 Z" fill="${T}" stroke="#c9d0e0" stroke-width="2"/><rect x="140" y="214" width="22" height="26" rx="3" fill="none" stroke="#c9d0e0" stroke-width="2"/><path d="M146 208 V224" stroke="#1d2bd8" stroke-width="3" stroke-linecap="round"/>`,
    suit: `<path d="M104 152 L122 200 L140 152 Z" fill="#ffffff"/><path d="M118 160 L126 160 L129 210 L122 220 L115 210 Z" fill="${T2}"/><path d="M104 152 L122 206 L106 300 L72 300 C68 240 72 190 82 168 Z" fill="${T}"/><path d="M140 152 L122 206 L138 300 L172 300 C176 240 172 190 162 168 Z" fill="${T}"/><path d="M104 152 L114 196 L98 186 Z M140 152 L130 196 L146 186 Z" fill="${T}" stroke="#000" stroke-opacity=".3" stroke-width="1.6"/><path d="M150 186 l10 -4" stroke="#fff" stroke-width="3"/>`,
    tee: `<path d="M106 151 Q122 166 138 151" stroke="${T2}" stroke-width="4" fill="none"/><circle cx="122" cy="214" r="18" fill="${T2}" opacity=".85"/><path d="M114 214 l6 6 10 -12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    shirt: `<path d="M106 150 L122 172 L138 150 Z" fill="#ffffff"/><path d="M106 150 L116 176 L122 170 M138 150 L128 176 L122 170" fill="none" stroke="${T2}" stroke-width="3" stroke-linejoin="round"/><path d="M118 172 L126 172 L130 236 L122 248 L114 236 Z" fill="${c.tie || T2}"/><path d="M118 172 L126 172 L124 182 L120 182 Z" fill="${line}" opacity=".25"/>`
  }[c.outfit] || "";
  // ---------- arms (each pose drawn separately, cross-faded) ----------
  const hand = (d) => `<path d="${d}" fill="${S}"/>`;
  const armL = {
    open: `<g class="pz pz-open"><path d="M70 172 C56 190 44 220 36 244 L52 254 C60 232 72 206 84 190 Z" fill="${SL}" stroke="${E}" stroke-width="2" stroke-linejoin="round"/>
      ${hand("M34 240 C26 244 22 254 24 262 C26 266 30 264 30 260 L31 268 C32 272 37 271 37 267 L37 270 C38 274 43 273 43 269 L44 266 C46 268 50 266 49 262 L50 252 C52 246 48 240 42 238 Z")}</g>`,
    rest: `<g class="pz pz-rest-l"><path d="M70 172 C56 186 50 226 52 300 L76 300 C74 252 76 214 84 190 Z" fill="${SL}" stroke="${E}" stroke-width="2" stroke-linejoin="round"/><path d="M60 214 Q66 256 64 300" stroke="${E}" stroke-width="2.5" fill="none" opacity=".7"/></g>`,
    chest: `<g class="pz pz-chest"><path d="M70 172 C54 194 54 236 70 252 C90 252 106 232 116 214 L104 200 C94 214 86 224 80 228 C78 210 78 192 84 182 Z" fill="${SL}" stroke="${E}" stroke-width="2" stroke-linejoin="round"/><path d="M66 246 C86 246 102 228 110 214" stroke="${E}" stroke-width="2.5" fill="none" opacity=".7"/>
      ${hand("M104 212 C104 198 112 188 124 184 C130 183 132 187 128 191 C138 186 142 189 139 194 C145 192 147 197 142 200 C147 200 147 205 141 207 C134 214 122 220 110 222 Z")}
      <path d="M122 194 L134 192 M124 200 L138 198" stroke="${SH}" stroke-width="1.8" stroke-linecap="round"/></g>`
  };
  const armR = {
    rest: `<g class="pz pz-rest-r"><path d="M174 172 C188 186 194 226 192 300 L168 300 C170 252 168 214 160 190 Z" fill="${SL}" stroke="${E}" stroke-width="2" stroke-linejoin="round"/><path d="M184 214 Q178 256 180 300" stroke="${E}" stroke-width="2.5" fill="none" opacity=".7"/></g>`,
    present: `<g class="pz pz-present"><path d="M174 172 C190 186 196 214 194 240 C208 236 222 226 230 214 L242 226 C228 244 206 258 184 260 C174 240 168 208 160 188 Z" fill="${SL}" stroke="${E}" stroke-width="2" stroke-linejoin="round"/><path d="M186 250 C204 248 222 236 234 222" stroke="${E}" stroke-width="2.5" fill="none" opacity=".7"/>
      ${hand("M232 212 C238 204 248 200 262 200 C266 200 266 204 262 205 L250 207 C258 207 270 207 272 210 C272 214 262 214 254 214 C262 215 268 216 266 220 C258 222 248 222 240 224 C238 220 236 216 232 212 Z")}
      <path d="M250 207 L262 208 M252 214 L262 215" stroke="${SH}" stroke-width="1.6" stroke-linecap="round"/></g>`,
    point: `<g class="pz pz-point"><path d="M174 172 C190 182 204 196 210 214 L198 228 C190 212 180 200 166 192 Z" fill="${SL}" stroke="${E}" stroke-width="2" stroke-linejoin="round"/><path d="M198 226 C212 206 224 186 232 168 L246 175 C238 194 226 214 212 232 Z" fill="${SL}" stroke="${E}" stroke-width="2" stroke-linejoin="round"/>
      ${hand("M232 170 C228 162 232 152 242 152 L258 136 C262 132 267 136 263 141 L250 156 C254 162 250 172 242 174 Z")}<path d="M240 160 q6 2 10 -2" stroke="${SH}" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`,
    wave: `<g class="pz pz-wave"><path d="M174 172 C188 180 200 194 204 214 L196 228 C190 214 180 200 166 192 Z" fill="${SL}" stroke="${E}" stroke-width="2" stroke-linejoin="round"/><path d="M196 226 C204 206 210 186 212 166 L226 168 C224 190 218 212 208 232 Z" fill="${SL}" stroke="${E}" stroke-width="2" stroke-linejoin="round"/>
      <g class="wave-hand">${hand("M212 168 C206 156 204 140 206 128 C207 124 212 124 212 130 L214 144 L214 120 C214 114 220 114 220 120 L221 142 L224 122 C225 116 231 117 230 123 L228 146 L234 132 C236 127 241 129 239 135 L232 156 C230 166 224 172 216 172 Z")}</g></g>`
  };
  // ---------- face ----------
  const lashes = fem ? `<path d="M100 92 L97 89 M140 92 L143 89" stroke="${line}" stroke-width="1.6" stroke-linecap="round"/>` : "";
  const glasses = c.glasses ? `<g fill="none" stroke="${line}" stroke-width="2.2"><rect x="96" y="86" width="20" height="16" rx="6"/><rect x="128" y="86" width="20" height="16" rx="6"/><path d="M116 93 h12"/></g>` : "";
  const beard = c.beard ? `<path d="M92 108 C94 132 106 140 122 140 C138 140 150 132 152 108 C146 122 136 126 128 122 C124 120 120 120 116 122 C108 126 98 122 92 108 Z" fill="${H}" opacity=".9"/>` : "";
  const mouths = `
    <path class="mo mo0" d="M112 116 Q122 124 132 116" fill="none" stroke="${line}" stroke-width="2.4" stroke-linecap="round"/>
    <g class="mo mo1"><path d="M110 114 Q122 130 134 114 Z" fill="#7b2f37"/><path d="M111 114.5 Q122 119 133 114.5 L132 117 Q122 121 112 117 Z" fill="#fff"/></g>
    <g class="mo mo2"><ellipse cx="122" cy="118" rx="8" ry="5" fill="#7b2f37"/><path d="M115 115.5 Q122 113.5 129 115.5 L128.5 117 Q122 116 115.5 117 Z" fill="#fff"/></g>
    <g class="mo mo3"><ellipse cx="122" cy="118" rx="4.5" ry="5.5" fill="#7b2f37"/></g>
    <path class="mo mo5" d="M113 119.5 Q122 114 131 119.5" fill="none" stroke="${line}" stroke-width="2.4" stroke-linecap="round"/>
    <path class="mo mo6" d="M113 117 Q125 121 132 113" fill="none" stroke="${line}" stroke-width="2.4" stroke-linecap="round"/>
    <g class="mo mo4"><path d="M108 113 Q122 134 136 113 Z" fill="#7b2f37"/><path d="M109 113.5 Q122 119 135 113.5 L134 117 Q122 122 110 117 Z" fill="#fff"/><path d="M116 126 Q122 129 128 126" stroke="#e2747e" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  return `<svg class="char ${extraClass || ""}" data-m="0" data-pose="rest" data-face="neutral" viewBox="0 0 280 300" aria-hidden="true">
    <g class="lean"><g class="body">
      <g class="hairback">${back}</g>
      ${torso}${outfit}
      ${armL.rest}${armL.chest}${armL.open}${armR.rest}${armR.present}${armR.point}${armR.wave}
      <path d="M112 126 L112 152 Q122 160 132 152 L132 126 Z" fill="${S}"/><path d="M112 132 Q122 142 132 132 L132 142 Q122 150 112 142 Z" fill="${SH}"/>${c.hairStyle === "hijab" ? `<path d="M98 120 C104 146 140 146 146 120 L156 152 C140 170 104 170 88 152 Z" fill="${H}"/>` : ""}
      <g class="head">
        ${c.hairStyle === "hijab" ? "" : `<ellipse cx="86" cy="100" rx="6" ry="9" fill="${S}"/><ellipse cx="158" cy="100" rx="6" ry="9" fill="${S}"/>`}
        <path d="M86 84 C86 50 104 40 122 40 C140 40 158 50 158 84 L158 98 C156 124 140 138 122 138 C104 138 88 124 86 98 Z" fill="${S}"/>
        ${front}
        <g class="brows" stroke="${line}" stroke-width="2.2" stroke-linecap="round" fill="none">
          <g class="br br-neutral"><path d="M100 82 Q107 78 114 81"/><path d="M130 81 Q137 78 144 82"/></g>
          <g class="br br-happy"><path d="M100 80 Q107 74.5 114 78.5"/><path d="M130 78.5 Q137 74.5 144 80"/></g>
          <g class="br br-concerned"><path d="M100 82 Q107 81.5 114 77"/><path d="M130 77 Q137 81.5 144 82"/></g>
          <g class="br br-surprised"><path d="M99 77 Q107 70 115 75.5"/><path d="M129 75.5 Q137 70 145 77"/></g>
          <g class="br br-thinking"><path d="M100 82 Q107 81 114 81.5"/><path d="M130 78 Q137 72 144 76.5"/></g>
          <g class="br br-serious"><path d="M100 79.5 Q107 80.5 114 83"/><path d="M130 83 Q137 80.5 144 79.5"/></g>
        </g>
        <g class="eyes"><ellipse cx="107" cy="94" rx="4.6" ry="5.2" fill="#fff" opacity=".9"/><ellipse cx="137" cy="94" rx="4.6" ry="5.2" fill="#fff" opacity=".9"/>
          <g class="pupils"><ellipse cx="107" cy="94" rx="3.4" ry="4.2" fill="${line}"/><ellipse cx="137" cy="94" rx="3.4" ry="4.2" fill="${line}"/><circle cx="108.2" cy="92.6" r="1" fill="#fff"/><circle cx="138.2" cy="92.6" r="1" fill="#fff"/></g></g>
        ${lashes}
        <path d="M121 98 Q117 108 123 109" fill="none" stroke="${SH}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="100" cy="108" r="6" fill="#ff7f86" opacity=".35"/><circle cx="144" cy="108" r="6" fill="#ff7f86" opacity=".35"/>
        ${beard}
        <g class="mouth">${mouths}</g>
        ${glasses}
      </g>
    </g></g>
  </svg>`;
};

// Small stroke icons for key points, picked by keywords in the text.
window.ICONS = {
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14-5L4 8M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M20 20v-4h-4"/>',
  wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M8.5 16.5a5 5 0 0 1 7 0"/><circle cx="12" cy="20" r="1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 14h.01M15 14h.01"/><circle cx="12" cy="3" r="1"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14a5 5 0 0 1 6 5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  cloud: '<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>',
  gift: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M12 9v12M3 13h18M12 9c-2-4-7-4-6 0h6zM12 9c2-4 7-4 6 0h-6z"/>',
  money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/>',
  scale: '<path d="M12 3v18M5 21h14M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M6 16a3 3 0 0 1 6 0M14 10h4M14 14h3"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  badge: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>',
  megaphone: '<path d="M3 11v3l12 5V6L3 11zM15 8a4 4 0 0 1 0 8M6 14l1 5h3l-1-4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  fire: '<path d="M12 22c4 0 7-3 7-7 0-5-4-7-5-11-2 3-2 5-1 7-2-1-3-3-3-5-3 3-5 6-5 9 0 4 3 7 7 7z"/>',
  hardhat: '<path d="M3 17h18M5 17v-3a7 7 0 0 1 14 0v3M10 7v5M14 7v5M9 7h6"/>',
  firstaid: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M9 6V4h6v2M12 10v6M9 13h6"/>',
  handshake: '<path d="m2 12 4-4 4 2 3-2 4 2 5 2"/><path d="m6 8 6 7 3-2 3 2 4-3M9 13l2 2M12 11l3 3"/>',
  fingerprint: '<path d="M12 11v4M8 11a4 4 0 0 1 8 0c0 4-1 7-2 9M6 15c0-2-.5-3-1-4a7 7 0 0 1 14 0c0 3 0 5-1 8M10 21c1-2 2-4 2-7"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  stop: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M8 12h8"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5V16h8v-2.5A6 6 0 0 0 12 3z"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M11 21v-3h2v3"/>'
};
window.pickIcon = function (t) {
  t = String(t).toLowerCase();
  const rules = [
    [/\bai\b|model|chatbot|agent|hallucinat|injection/, "bot"], [/report|speak up|tell /, "flag"], [/phish|email|message|sender|inbox|text message|sms/, "mail"], [/password|passphrase|credential/, "key"],
    [/mfa|one-time code|verification code|multi-factor|sign-in|approve/, "phone"], [/lock|screen/, "lock"], [/update|patch|install/, "refresh"],
    [/wi-fi|wifi|vpn|network|public/, "wifi"], [/urgen|hour|fast|speed|quick|first|time/, "clock"], [/ai|model|chatbot|agent|hallucinat|prompt/, "bot"],
    [/data|file|document|classif|record|paste/, "file"], [/link|qr|url|share/, "link"], [/cloud|vendor|supplier/, "cloud"],
    [/people|colleague|attackers|human|leader|voice|face|deepfake/, "users"], [/device|laptop|usb|software/, "laptop"],
    [/gift|hospitality/, "gift"], [/bribe|payment|money|cash|fund|launder|fee/, "money"], [/fair|bias|equal|balance|competition/, "scale"], [/respect|wellbeing|support|care|inclusion|dignity/, "heart"],
    [/fire|evacuat|alarm/, "fire"], [/safety|hazard|lift|ladder/, "hardhat"], [/first aid|injur|medical|health/, "firstaid"], [/harass|stop|no means/, "stop"],
    [/conflict|relationship|partner|vendor relationship/, "handshake"], [/identity|kyc|customer due|passport/, "id"], [/record|audit|report on|evidence/, "calendar"],
    [/code|develop|software|api/, "code"], [/database|query|sql|storage/, "db"], [/card|pci|cardholder/, "card"], [/certif|iso|standard/, "badge"],
    [/speak|whistle|concern|raise/, "megaphone"], [/delete|dispos|retention|erase/, "trash"], [/biometric|fingerprint/, "fingerprint"], [/company|organisation|business/, "building"],
    [/idea|learn|understand|why/, "bulb"], [/conversation|discuss|ask|talk|call/, "chat"], [/country|global|border|transfer|world/, "globe"], [/market|share price|trading|insider/, "chart"],
    [/verify|check|approved|accurate/, "check"], [/watch|spot|notice|look|sign/, "eye"], [/risk|threat|danger|malware|ransom/, "alert"]
  ];
  for (const [re, ic] of rules) if (re.test(t)) return ic;
  return "shield";
};
// All icons matching a text, in rule order, without repeats.
window.pickIcons = function (t, n) {
  const out = [], seen = new Set(); let rest = String(t);
  for (let i = 0; i < 6 && out.length < n; i++) { const k = window.pickIcon(rest); if (seen.has(k)) break; seen.add(k); out.push(k); rest = rest.replace(new RegExp(Object.keys({ [k]: 1 })[0], "ig"), ""); }
  return out;
};
window.iconSVG = k => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${window.ICONS[k] || window.ICONS.shield}</svg>`;
