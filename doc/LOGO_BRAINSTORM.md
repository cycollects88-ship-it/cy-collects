# CY Collects  -  Logo Brainstorm

**Date:** 2026-12-04  
**Scope:** Brand mark strategy only (docs + concept mockups). No app UI refactor.  
**Current asset reviewed:** Circular IG-style illustration (guy with glasses + Pokéball + Gengar / Mewtwo / Darkrai / Dragonite; text “CY collects” / “never stop collecting”).  
**Brand tokens (from plan / `src/tracking/brand.ts`):** brand `#7D78A3`, soft `#A29CBB`, deep `#5f5a86`; type Syne (display) + Outfit (UI); ink `#2C2A3A`; surface `#F7F6FB`.  
**Product context:** Trading cards; WhatsApp sales; order tracking + QR stickers + monthly batches; storefront + ops in the same mobile-first app.

---

## 1. Critique of the current logo

Honest take: the current piece works as **fan-facing Instagram personality**, not as a **legal or system mark** for a storefront + ops + sticker + tracking product.

### 1.1 Where it works

| Context | Verdict |
| --- | --- |
| **IG / social avatar (large)** | Strong. Instant “this is a collector / trainer personality” read. Dense art rewards a zoomed feed thumbnail better than a 16px favicon. |
| **Story / highlight covers (cropped)** | Acceptable if cropped to face + Pokéball; still IP-heavy. |

### 1.2 Where it fails

| Context | Why it fails |
| --- | --- |
| **App header (mobile)** | At ~32-40px height the five-character scene collapses into purple mush. Brand name and slogan become noise. Header needs a calm wordmark or monogram so search / cart / Login stay readable. |
| **Favicon / PWA icon** | Thin outlines, small slogan, and layered IP characters do not survive 16-32px. Users will not recognize “CY collects”; they will see a blurry circle. |
| **Packing sticker (thermal)** | Stickers need brand + large order code + monthly batch id + QR. A busy full-color illustration fights the QR, prints poorly on thermal, and burns ink. Ops stickers need a high-contrast mark, not a portrait. |
| **Admin chrome** | Ops is batch packing, drop prep, scanners. A cartoon avatar next to “Mark packed” / overdue alerts feels like a fan page, not a fulfillment tool. The app already uses a simple “C” in a brand square in admin  -  that instinct is correct. |
| **Tracking thank-you** | Tracking is trust UX (status, packing photo, pickup QR, handwriting thank-you). The current art says “Nintendo fan commission,” not “your bag is verified and ready.” Personality can stay; system chrome should feel calm and owned. |

### 1.3 Structural problems (beyond size)

1. **IP risk (serious).** Gengar, Mewtwo, Darkrai, Dragonite, and a Pokéball are protected Pokémon IP. Using them as the shop’s primary logo / avatar for commerce (storefront, stickers, paid ads, WhatsApp business presence) invites platform takedowns and brand-ownership ambiguity. Even as “fan art,” it is a weak legal identity for `cycollects.com`.
2. **Density vs scalability.** Five figures + two text lines in a circle is an illustration, not a mark. Marks must hold at sticker corner, favicon, and header lockup.
3. **Mismatch with the product you are building.** The app promise is collecting + **trust** + **pickup / track** (monthly batches, QR stickers, store confirm, branded thank-you). The current logo sells “trainer cosplay,” not “reliable handoff of your cards.” Personality and ops can coexist, but they should not share one mark.
4. **Type conflict.** Overlay purple outline type on busy art fights Syne / Outfit system already locked for tracking. Slogan is too small to survive any chrome use.
5. **Not owned IP.** CY’s face and commissioned art are personal brand assets, but the surrounding characters are not. A durable system mark must be 100% owned geometry / type.

**Bottom line:** Keep the circular illustration (or a cleaned, IP-free version) as an **optional social avatar** if CY wants fan vibe. Do **not** use it as favicon, header, sticker brand block, admin mark, or thank-you lockup.

---

## 2. Better logo directions (7)

Each direction aims at brand personality (collector warmth, soft purple, “never stop collecting”) **and** app jobs (trust, track, pickup, sticker, mobile chrome).

### Direction A  -  “CY Square C” (monogram)

- **Concept:** Bold geometric **C** (Syne-weight) centered on a rounded square filled `#7D78A3`, white letter. Optional deep `#5f5a86` for dark surfaces.
- **Why it fits app + brand:** Matches existing admin “C” instinct; reads instantly at 16px; owns the brand purple; feels like a product, not a commission.
- **Where it shines:** Favicon, PWA, admin, sticker corner, header icon next to wordmark.
- **Risks:** Generic if letterform is too plain; needs distinctive C cut or corner radius locked in a style guide.

### Direction B  -  “Card stack + C”

- **Concept:** Two or three offset rounded rectangles (trading-card silhouette) with a small brand **C** badge overlapping the stack.
- **Why it fits:** Literal collecting without copying any franchise art; pairs storefront merch with ops “bag of cards.”
- **Where it shines:** Storefront header, marketing, thank-you accent; sticker if simplified to 1-color.
- **Risks:** At favicon size the stack may look like a generic app icon; keep a monogram fallback.

### Direction C  -  “CY collects wordmark”

- **Concept:** Horizontal lockup: **CY** in Syne (deep) + **collects** in Outfit (brand). Optional thin tagline only on large surfaces.
- **Why it fits:** Name is the brand; tracking and thank-you already lead with type; WhatsApp / web trust from readable words.
- **Where it shines:** Header (desktop + mobile), tracking thank-you, email / WA message branding references.
- **Risks:** Too long for sticker + favicon alone; always pair with a monogram for tiny sizes.

### Direction D  -  “Stamp / batch seal”

- **Concept:** Circular or rounded-rect seal with “CY” or “CY collects” and a thin ring; optional month/batch-inspired notch (visual metaphor only, not dynamic data).
- **Why it fits:** Echoes QR sticker + monthly batch ops; “verified handoff” energy for tracking.
- **Where it shines:** Stickers, packing photo watermark, collected thank-you.
- **Risks:** Can feel bureaucratic; avoid looking like a postal or courier clone.

### Direction E  -  “Track notch C”

- **Concept:** Letter **C** with a small QR-corner or progress “notch” cut into the stroke (abstract, not a real QR).
- **Why it fits:** Ties collecting identity to order-tracking product without illustrating characters.
- **Where it shines:** Tracking page, Ready-for-pickup states, PWA.
- **Risks:** Metaphor can feel clever-clever; test at 16px that the notch still reads as intentional.

### Direction F  -  “Soft gem / slab”

- **Concept:** Soft rounded slab or gem shape in brand gradient soft→deep, with white **CY** initials.
- **Why it fits:** Soft purple personality from tokens; less “SaaS purple blob” if corners and type stay geometric Syne.
- **Where it shines:** Social profile (IP-safe fun), splash, thank-you.
- **Risks:** Gradient marks reproduce badly on thermal stickers; provide a flat 1-ink variant.

### Direction G  -  “Split system: calm mark + fun avatar”

- **Concept:** Not a single drawing. **System:** Directions A + C. **Social optional:** custom portrait or card-stack illustration **without** third-party characters (or licensed art only).
- **Why it fits:** Lets IG stay personality-led while the app, stickers, and legal surfaces stay owned and scalable.
- **Where it shines:** Everywhere, by role.
- **Risks:** Two assets need a one-page usage rule so ops never pastes the avatar onto stickers.

---

## 3. Recommended primary system

**Primary system: Direction A monogram + Direction C wordmark** (with Direction B as an optional secondary pictorial).

| Role | Asset | Use |
| --- | --- | --- |
| **System mark** | Rounded-square **C** on `#7D78A3` | Favicon, PWA, admin, sticker brand block, mobile header icon |
| **Wordmark** | **CY collects** (Syne + Outfit) | Storefront / tracking headers, thank-you, wide chrome |
| **Lockup** | Monogram left + wordmark right | Desktop header; collapse to monogram-only under ~390px if space is tight |
| **Optional fun avatar** | IP-free illustration or portrait (not the Pokémon circle) | IG / TikTok / personal WA display picture only |

**Do not** treat the current Pokémon circle as the legal or system logo. If CY keeps it on social temporarily, label it avatar-only in brand notes until replaced.

**Why this system:**

1. Survives sticker + QR + favicon (ops reality).
2. Aligns with locked brand tokens and Syne / Outfit.
3. Separates **trust / track** chrome from **fan personality** social.
4. Removes third-party IP from commerce surfaces.
5. Matches the dual product: storefront browse + monthly-batch fulfillment in one app.

---

## 4. Concept mockups (exploratory)

Simple AI mockups (not final production art; **no Pokémon IP**). Saved under `doc/logo-concepts/`.

| File | Maps to | Notes |
| --- | --- | --- |
| [`logo-concepts/01-c-monogram-brand-square.jpg`](logo-concepts/01-c-monogram-brand-square.jpg) | Direction A | Primary system mark candidate |
| [`logo-concepts/02-card-stack-c.jpg`](logo-concepts/02-card-stack-c.jpg) | Direction B | Secondary pictorial; simplify further for thermal |
| [`logo-concepts/03-cy-wordmark.jpg`](logo-concepts/03-cy-wordmark.jpg) | Direction C | Header / thank-you wordmark candidate |

**Next craft steps (out of this task):** redraw monogram as SVG with exact corner radius; set clearspace; 1-color sticker variant; dark/light wordmark; kill slogan on anything smaller than ~120px wide.

---

## 5. Usage cheat sheet (proposed)

| Surface | Use |
| --- | --- |
| Favicon / PWA | Monogram only |
| Mobile header | Monogram; add “CY” text if space |
| Desktop header | Monogram + wordmark |
| Packing sticker | Monogram (1-color) + order code + batch id + QR |
| Admin | Monogram |
| Tracking / thank-you | Wordmark (or monogram + short name) |
| IG avatar | Optional fun avatar (IP-free); never the system-only rule breaker |
| Paid ads / domain trust | System mark + wordmark only |

---

## 6. Summary (v1)

- Current circular art is a **social illustration**, not an app mark: IP risk, density death at small sizes, and a personality mismatch with sticker / tracking / admin trust.
- Prefer a **C monogram + CY collects wordmark** as the primary system; keep a separate fun avatar for social if desired.
- Concept files live in `doc/logo-concepts/` for stakeholder review before any UI swap.

---

## 7. Stanley feedback (Pokemon vibe) + revised recommendation

**Feedback:** Stanley still wants **some Pokemon elements**. The vibe is real for CY Collects (collector personality, purple energy, TCG culture). Ignoring that and shipping a sterile SaaS “C” alone would miss the brand.

**Honest IP line (non-negotiable for commerce):**

- You **cannot** ship official Pokemon characters (Gengar, Mewtwo, Darkrai, Dragonite, etc.) or a recognizable **Pokeball** as the commercial **system mark** (favicon, app header, packing sticker, admin, paid ads, legal surfaces) **without a license** from Nintendo / The Pokemon Company.
- Fan-looking art on IG is a different risk tier than branding your storefront, stickers, and domain with protected IP. Platforms and rights holders treat commerce use more harshly.
- “Inspired by” (TCG card silhouette, foil sheen, energy spark, type-color purple, sleeve / toploader metaphor) is how real shops keep Pokemon *energy* while owning the mark.

**Revised stance:** Keep Pokemon **energy** in the system. Keep Pokemon **characters** (if at all) in a separate social / personality layer. Do not collapse both into one logo.

---

## 8. Two-tier brand system

### Tier 1  -  System mark (must work tiny)

**Surfaces:** app header, favicon / PWA, packing sticker brand block, admin chrome, tracking / thank-you lockup, paid ads, domain trust.

**Rules:**

1. 100% owned geometry and type (or commissioned original art with clear ownership).
2. Pokemon-**inspired** only: card frame, holographic sheen, energy spark, soft ball geometry that is **not** a Pokeball ripoff (no horizontal band + center button), brand purple as “type-color” accent, sleeve / toploader metaphor, **“C” as badge** on a TCG card silhouette.
3. Survives 16px favicon and 1-color thermal sticker.
4. Always pair with **CY collects** wordmark on wide surfaces.

**Primary system (revised):** Pokemon-flavored **card / foil / spark monogram** (Directions H-L below) + **CY collects** wordmark. Prefer Direction H or I as the default system candidate; keep Direction A as the ultra-flat sticker fallback.

### Tier 2  -  Social / personality mark

**Surfaces:** Instagram avatar / stories, TikTok, personal WhatsApp display picture, fan posts. **Not** packing stickers, favicon, admin, or paid ads if the art is IP-heavy.

**Options:**

1. **Keep current illustration temporarily** as IG-only, with an explicit “avatar only, not system logo” rule.
2. **Commission upgrade (preferred long-term):** CY trainer persona + **original creatures** (not Nintendo designs) + collecting props that are not a Pokeball clone. Same vibe, owned IP.
3. Optional lighter social mark: same system monogram with more foil / spark personality for profile use.

**Usage rule in one line:** If it has Nintendo / Pokemon characters or a Pokeball, it stays on social. Ops, stickers, and the app use Tier 1 only.

| Role | Asset | Use |
| --- | --- | --- |
| **System mark** | C on card / foil / spark geometry (owned) | Favicon, PWA, admin, sticker, header icon |
| **Wordmark** | **CY collects** (Syne + Outfit) | Headers, thank-you, wide chrome |
| **Lockup** | System mark + wordmark | Desktop / tracking |
| **Personality mark** | Current circle **or** commissioned trainer + original creatures | IG / social only |
| **Sticker / legal** | System mark 1-color only | Never IP-heavy illustration |

---

## 9. Pokemon-flavored directions (with risk)

Risk key:

- **Safe:** Owned metaphors; no franchise characters; no Pokeball silhouette. Fine for system + commerce.
- **Grey:** Feels “Pokemon-adjacent” to collectors but still original geometry; keep away from near-copies of official marks; designer judgment required.
- **Risky:** Uses or closely copies protected characters / Pokeball / official emblems. Social-only at best; never system / sticker / ads without a license.

### Direction H  -  “C on foil card” (**Safe**)  -  strong system candidate

- **Concept:** Vertical rounded rectangle (TCG card silhouette) with soft holographic purple gradient and a bold white **C** badge. Optional tiny abstract sparks at corners.
- **Why it fits:** Literal collecting energy without any franchise creature. Purple reads as “type color” brand, not stolen IP. Works at favicon if the C stays thick.
- **Where it shines:** Favicon, header, sticker (flat purple + C), storefront.
- **Risk:** Foil streaks may muddy at 16px; provide a flat solid variant.

### Direction I  -  “C monogram + energy sparks” (**Safe**)

- **Concept:** Brand-purple rounded square, white geometric **C**, tiny four-point sparks / stars. Soft circular glow behind the C that is **not** a Pokeball (no band, no button).
- **Why it fits:** Shiny / holo collector vibe; scales like Direction A; still clearly CY.
- **Where it shines:** Favicon, PWA, admin, mobile header.
- **Risk:** Sparks can look generic “app sparkle”; lock spark shape in the style guide.

### Direction J  -  “Sleeve / toploader C” (**Safe**)

- **Concept:** Soft translucent rounded sleeve or hard toploader outline cradling a small purple card with **C**. Suggests “protected pull,” not a creature.
- **Why it fits:** Deep TCG culture (sleeves, grading, care) without Nintendo art. Trust + collect in one metaphor.
- **Where it shines:** Tracking thank-you, packing photo watermark, marketing.
- **Risk:** Detail dies at favicon; use H/I as tiny fallback.

### Direction K  -  “Soft orb + C (not a ball ripoff)” (**Grey**)

- **Concept:** Soft sphere or circular badge with **C** inside; optional subtle rim highlight. Explicitly **avoid** half-and-half split, equatorial band, and center button.
- **Why it fits:** Round “catch / collect” energy collectors associate with the hobby, without cloning the Pokeball trademark silhouette.
- **Where it shines:** Social-leaning system mark, splash, profile if Tier 2 is retired.
- **Risk:** If someone adds a band + button, it becomes **Risky** overnight. Style guide must forbid Pokeball construction.

### Direction L  -  “Type-color frame + wordmark” (**Safe**)

- **Concept:** Thin card-frame border in brand / soft / deep purple steps (like a type palette strip) around **CY collects**. No creatures.
- **Why it fits:** Pokemon *palette language* (type colors) applied as brand purple only; pairs with any monogram.
- **Where it shines:** Headers, thank-you, email / WA brand strips.
- **Risk:** Too subtle alone; always with monogram for tiny sizes.

### Direction M  -  “Trainer + original creatures” (**Grey** for social; **Risky** if creatures look like clones)

- **Concept:** Commissioned piece: CY (glasses, sweater) with **original** companion creatures and a soft collectible orb that is not a Pokeball. Tagline optional on large crops only.
- **Why it fits:** Honors Stanley’s Pokemon preference and current IG chemistry while building **owned** personality IP.
- **Where it shines:** IG avatar, stories, fan posts. Not stickers / favicon / admin.
- **Risk:** If creatures are “Gengar-but-different,” rights holders and fans will still call it a ripoff. Brief the artist: original silhouettes, original colors, no franchise moveset vibes as the selling point.

### Direction N  -  “Current Pokemon circle as-is” (**Risky**)

- **Concept:** Keep Gengar / Mewtwo / Darkrai / Dragonite / Pokeball illustration.
- **Why people want it:** Instant Pokemon recognition; existing audience already associates it with CY.
- **Where it can live (temporary):** IG avatar only, with eyes open to takedown / ad rejection.
- **Where it must not live:** System mark, stickers, storefront chrome, paid ads, app icons.
- **Risk:** Commercial use without license is the legally dumb path. Do not “just use it everywhere because vibe.”

---

## 10. Updated recommendation (honors Pokemon, not legally dumb)

**Ship this:**

1. **Tier 1 system:** Direction **H** (C on foil card) or **I** (C + sparks) as primary monogram + Direction **C** wordmark. Direction **J** or **L** as secondary accents. Direction **A** flat C as thermal 1-ink fallback.
2. **Tier 2 social:** Keep current illustration **avatar-only** short term, **or** commission Direction **M** so the Pokemon *feeling* stays and the IP becomes yours.
3. **Hard split:** Pokemon characters / Pokeball = social maybe. Inspired card / foil / spark / purple type-color = system always.

**Why this is the honest answer to Stanley:**

- The vibe matters; a sterile SaaS mark alone under-sells CY Collects.
- Official Pokemon art as the commercial logo is still a bad bet without a license.
- A two-tier system lets IG stay collector-personality while the app, stickers, and legal surfaces stay owned, tiny-readable, and shippable.

---

## 11. Concept mockups (exploratory, round 2)

Additional AI mockups (not final production art; **no Pokemon characters / no Pokeball**). Saved under `doc/logo-concepts/`.

| File | Maps to | Notes |
| --- | --- | --- |
| [`logo-concepts/01-c-monogram-brand-square.jpg`](logo-concepts/01-c-monogram-brand-square.jpg) | Direction A | Flat system fallback |
| [`logo-concepts/02-card-stack-c.jpg`](logo-concepts/02-card-stack-c.jpg) | Direction B | Secondary pictorial |
| [`logo-concepts/03-cy-wordmark.jpg`](logo-concepts/03-cy-wordmark.jpg) | Direction C | Wordmark |
| [`logo-concepts/04-c-on-foil-card.jpg`](logo-concepts/04-c-on-foil-card.jpg) | Direction H | Pokemon-energy system candidate (Safe) |
| [`logo-concepts/05-c-monogram-sparks.jpg`](logo-concepts/05-c-monogram-sparks.jpg) | Direction I | Spark / energy system candidate (Safe) |

**Next craft steps (still out of app code):** redraw H or I as SVG; forbid Pokeball construction in the style guide; 1-color sticker variant; define Tier 1 vs Tier 2 usage on one page; if commissioning M, brief original creatures only.

---

## 12. Summary (v2)

- Stanley is right that Pokemon energy belongs in the brand; the legally dumb move is putting official characters / Pokeball on the commercial system mark.
- Use a **two-tier** system: **inspired** card / foil / spark / purple type-color for app + stickers; personality illustration (current or commissioned originals) for IG.
- Prefer Directions **H** or **I** + wordmark for Tier 1; treat Direction **N** as social-only risk, not the logo.
