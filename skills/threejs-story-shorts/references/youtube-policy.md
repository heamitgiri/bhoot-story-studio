# YouTube rules this channel follows (checked Dec 2026; re-check the Help pages every few months)

## 1. Inauthentic content (YPP monetisation)
- On 15 July 2025 YouTube renamed "repetitious content" to **"inauthentic content"**. Mass-produced, templated or highly repetitive
  videos (especially Shorts) are not monetisable. Using AI tools is allowed; spammy sameness is not.
- What we do: every video has a new folk entity, region, cast, sets, structure, hook and twist (enforced by `scripts/freshness.py`);
  a written "human_choices" note per story; no reused footage between videos; each title, thumbnail and description hand-written.
- Do not upload many near-identical videos in a short time. Better 2 strong videos a week than 2 a day.

## 2. Altered or synthetic content disclosure (since March 2024)
- Disclosure is required for **realistic** content made or changed with AI (video, image, audio) that viewers could mistake for real
  people, places or events. Clearly unrealistic content (stylised animation) does not need it. Disclosure does not reduce reach or monetisation.
- Our videos are stylised ink-and-hatch cartoons -> visuals do not need the label. Voices are AI text-to-speech of fictional characters,
  never a clone of a real person. Default: in Studio answer "altered content" = No for these cartoons, and add one honest line in the description:
  "Lok-kathaon se prerit kalpanik animated kahani. Awaazein AI text-to-speech se banayi gayi hain."
- If a video ever shows realistic people, real places presented as real events, or imitates a real person's voice -> answer Yes.

## 3. Other rules that bite horror channels
- **Not made for kids**: horror -> set "No, it's not made for kids" every upload.
- **Misleading metadata**: never title/describe folklore as a true event ("real story", "sachchi ghatna", fake news-style claims).
- **Real people**: no real living persons, no real family names, no real crimes. Fictional village names.
- **Graphic violence**: implied, not shown; no gore with children or animals.
- **Hate**: no caste/religion/community framed as cursed or evil; worshipped deities are respected.
- **Music/SFX rights**: only our own synthesized sound, ai33/ElevenLabs generated SFX and voices (check the provider's commercial terms on
  the account plan), no copyrighted songs.

## Upload checklist (give it to the user with every finished video)
- [ ] Title hand-made, no clickbait lie   - [ ] Description with the honesty line + "kalpanik kahani"
- [ ] Not made for kids                  - [ ] Altered content: No (stylised) / Yes (if realistic)
- [ ] Thumbnail from a real frame of this video (no reused thumbnail layout from last upload)
- [ ] Registered in data/story_registry.json

Sources: support.google.com/youtube/answer/14328491 (Disclosing altered or synthetic content); blog.youtube "How we're helping creators
disclose altered or synthetic content" (2024); Social Media Today "YouTube clarifies changes to monetization rules around inauthentic content" (July 2025).
