/* Arcade LIVE: weekly featured game data. No dependencies.
 *
 * Time zone: the visitor's own local time. The featured game changes at local midnight
 * between Sunday and Monday. NOVA's case of the day keeps its own visitor-local daily rotation
 * (assets/nova/nova-cases.js).
 *
 * How the slot is chosen:
 *   1. Launch pin: a newly playable game listed in PINS is featured from its start Monday
 *      for the number of weeks given (2 for new releases).
 *   2. Weekly rotation: ROTATION, in order, counting whole weeks from ANCHOR (a Monday).
 *      Only games marked playable: true take part.
 *   3. Fallback: Acid-Base Arcade, which is also what the page shows without JavaScript.
 *
 * To add pH Rush when its public demo ships: set playable: true and url, add "ph-rush" to
 * ROTATION, and add a pin, for example { game: "ph-rush", from: "2027-01-04", weeks: 2 }.
 */
window.VA_LIVE = {
  ANCHOR: "2026-11-30", /* Monday. Week of Nov 30 = first game in ROTATION. */
  ROTATION: ["acid-base", "pharma-force", "muscle-quest"],
  PINS: [],
  FALLBACK: "acid-base",
  GAMES: {
    "acid-base": {
      title: "Acid-Base Arcade",
      playable: true,
      status: "Play now · free",
      statusClass: "live-stamp-go",
      kicker: "Web demo · pH and ABGs · 30-second rounds",
      blurb: "Send ions to the lungs or kidneys before pH crashes. Then read the ABG.",
      note: "Study aid, not medical advice.",
      url: "#play",
      cta: "Play Acid-Base Arcade",
      art: "acid"
    },
    "pharma-force": {
      title: "Pharma Force: Beta Blockade",
      shortTitle: "Pharma Force",
      playable: true,
      status: "Beta · free",
      statusClass: "live-stamp-beta",
      kicker: "Browser · beta-blockers · 2 to 3 min",
      blurb: "Block beta-1 receptors, hold back adrenaline and keep the heart rate stable for 4 waves.",
      note: "Beta: the drug notes are not yet clinically reviewed.",
      url: "pharma-force-beta/",
      cta: "Play the beta",
      art: "cover",
      cover: "assets/pharma-force-cover.webp",
      coverAlt: "Pharma Force: Beta Blockade cover art, a beating heart surrounded by beta-1 receptors, with adrenaline and metoprolol molecules"
    },
    "muscle-quest": {
      title: "Muscle Quest",
      playable: true,
      status: "Beta · free",
      statusClass: "live-stamp-beta",
      kicker: "Browser · 3D anatomy",
      blurb: "Learn the muscles on a full 3D body. Explore, find muscles by name, and race the clock in Blitz.",
      note: "Beta: the study notes are unverified drafts.",
      url: "muscle-quest-beta/",
      cta: "Play the beta",
      art: "cover",
      cover: "assets/muscle-quest-cover.webp",
      coverAlt: "Muscle Quest cover art: front and back views of a 3D human muscle figure on a dark background"
    },
    "ph-rush": {
      title: "pH Rush: Bloodstream Breakdown",
      playable: false, /* Coming soon. Never featured until its public demo launches. */
      status: "Coming soon"
    }
  }
};
