# User preferences (owner of the project)

- Language: English, casual, short messages with typos. Answer plainly and concisely.
- **Effects are the special thing of this game.** Quality of visuals beats everything else. The owner was willing to remake the whole game on another engine for better effects; the agreed decision was to stay on three.js and upgrade the effect layer (see 03).
- **Be as precise as possible** with effects (match the reference look), but **keep usage mid**: no wasteful exploration, no long logs.
- **Testing policy:** the owner tests the game themselves ("let me do the tests; if something is wrong I'll tell you; if I'm not clear I can give you the OK to test it"). Do not open the browser / take screenshots on your own. Ask first if you really need to.
  - Exception already granted once: a short shader-error check after the particle upgrade.
- No shortcuts and no copy-paste of other powers' effects when building a power's effects ("dont take shortcuts, or do copy paste from other powers").
- Do not touch the Storm Lightning infusion.
- The owner may switch between several PCs and several AIs. Keep this folder accurate when told to update it.
- Reference material: the owner supplies character sheets as images (e.g. a "Yuji Modulo / Cursed Blood Shrine" sheet, which became the Cursed Blood Shrine power; the owner clarified it is really Sukuna-style: Dismantle, Cleave, Malevolent Shrine).
- Owner wants more powers added over time; each new power must be a full module: **all 9 hotkey techniques (they complained when Mia and Aethora first shipped without 3–9)**, a special LMB hold, a **special RMB hold (not just a bigger RMB)**, and an ultimate. **Add creative effects for every new power**; plan first (owner replies "aprove"), build in stages, stop for their test.
- **"push git" means: update everything first (handoff folder, NOTES in ui.ts, Play/ and docs/ builds, check.mjs), then commit and push, without asking.**
- Git: commit and push only when asked ("push git" / "Yes, push it"). Never use passwords or tokens pasted in chat (they did this twice; the answer was to decline and use SSH).
- Owner reports bugs tersely ("aethora rmb crashes the game"); fix from the code, add safety nets, and ask for the console error only if the cause cannot be found.
- Brightness: the owner dislikes washed-out near-white effects, especially when infusions are mixed.
- Owner gave OK for a short browser check twice (particle upgrade; effects/brightness check). Without an explicit OK do not browser-test.
- Formatting for replies: short summary of what changed, what was/wasn't verified, and one clear question only when a decision is needed.
- **Rework preferences (v0.32):** the owner wants every power to look different ("some attacks look like copy paste"), done ONE power at a time with good quality so later edits are small ("pls do good rework so we do less editing"). Effects must not cover the screen; the ult may start away from the player. Animation matters (windup, lunge, hit-stop, camera), and so does ground damage, but ONLY where it suits ("dont add the impact blindly to every power"; no ground cracks on black-hole/tear/clock holds). When they say "the rmb hold" about a power just reworked, it is that power's charged RMB. They like to say "next" to move on, and they edit some powers themselves, so re-read files before editing. They asked to keep Mia's constellations/rings (Mia is "good"). Never test in the browser without OK; report built vs verified. They shared threejs.org as a possible resource (AfterimagePass for dash ghost trails is the one idea worth trying later).
- Library: https://00gamedevs.com/en/ (MIT, free commercial) is allowed; the whole thing is in `References/00GameDevs-VFX-Library`.
