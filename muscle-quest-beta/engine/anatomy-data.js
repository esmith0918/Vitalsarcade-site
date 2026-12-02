// Anatomy data layer. Knows nothing about rendering or game rules.
// Joins the pipeline manifest (what meshes exist) with structures.json (what we teach).
//
// Manifest schema 2 (full body): every structure carries its own name, side, twin and navigation
// region straight from the source dataset, so a structure does not need a hand-written entry to be
// shown and named. A structure becomes a quiz "target" only when structures.json has teaching text for it.

export async function loadAnatomy(manifestUrl, dataUrl) {
  const [manifest, data] = await Promise.all([manifestUrl, dataUrl].map(async (u) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(`Could not load ${u} (${r.status})`);
    return r.json();
  }));
  const structures = new Map();
  const problems = [];
  for (const m of manifest.structures) {
    const d = data.structures[m.id];
    if (!d && !m.name) { problems.push(`No data entry for ${m.id}`); continue; }
    const hasNotes = !!(d && d.description);
    structures.set(m.id, {
      id: m.id, system: m.system, side: m.side, twin: m.twin || null,
      nav_region: m.region || null, pack: m.pack || null, bounds_m: m.bounds_m,
      source_parts: (m.parts || []).map((p) => p.bp3d_name), side_source: m.side_source || 'source_name',
      common_name: m.name, verification_status: 'name_only',
      ...(d || {}),
      role: hasNotes ? 'target' : 'context',
    });
  }
  for (const id of Object.keys(data.structures)) {
    if (!structures.has(id)) problems.push(`Data entry has no mesh: ${id}`);
  }
  if (problems.length) console.warn('[anatomy-data]', problems);
  const all = () => [...structures.values()];
  return {
    manifest,
    notice: data.content_notice,
    structures,
    get: (id) => structures.get(id),
    /** Structures that have full teaching content and may be quizzed. */
    targets: () => all().filter((s) => s.role === 'target'),
    /** Same structure on the other side of the body, or null. */
    twinOf: (id) => structures.get(id)?.twin || null,
    /** True when a tapped ID should count as the asked ID (same structure, either side). */
    sameStructure: (a, b) => a === b || (!!a && structures.get(a)?.twin === b),
    inRegion: (regionId) => all().filter((s) => s.nav_region === regionId),
    /** Name search over muscles and connective tissue. One hit per muscle type (right side preferred). */
    search(text, limit = 12) {
      const q = text.trim().toLowerCase(); if (q.length < 2) return [];
      const seen = new Set(), out = [];
      const pool = all().filter((s) => s.system === 'muscle' || s.system === 'connective')
        .sort((a, b) => (a.side === 'left') - (b.side === 'left'));
      for (const s of pool) {
        const key = s.id.replace(/\.(left|right)$/, '');
        if (seen.has(key) || !s.common_name.toLowerCase().includes(q)) continue;
        seen.add(key); out.push(s);
      }
      return out.sort((a, b) => a.common_name.toLowerCase().indexOf(q) - b.common_name.toLowerCase().indexOf(q)
        || a.common_name.localeCompare(b.common_name)).slice(0, limit);
    },
    counts() {
      const mus = all().filter((s) => s.system === 'muscle');
      return { muscleStructures: mus.length, muscleTypes: new Set(mus.map((s) => s.id.replace(/\.[a-z]+$/, ''))).size, all: structures.size };
    },
    problems,
  };
}
