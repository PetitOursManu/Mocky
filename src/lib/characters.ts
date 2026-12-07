/**
 * How to draw a character — the guide a model reads when a screen needs one.
 *
 * Asked for "a little baker waving", a model writes outlines: forty points of
 * path data for a body it cannot see, with arms that leave from the neck and
 * hands that float beside the wrists. Nothing in that is a lack of taste; a
 * figure drawn as outlines needs every point to agree with every other, and a
 * model has no way to check that they do.
 *
 * So the guide changes the METHOD. A limb is not outlined: it is a thick stroke
 * with round ends between three joints, and a joint is two numbers. Moving a
 * hand moves one point and the arm follows. It is how flat illustration is
 * rigged for animation, and it is the one way of drawing a body in which being
 * approximately right looks right. The rig below was drawn on this grid and
 * looked at — five poses, four heads of hair, a mascot, a dog — before its
 * numbers were written here, which is the whole value of giving numbers.
 *
 * Sent only when the request names a character (`requestAsksForCharacter`): it
 * is 5,000 characters, and a dashboard has no use for them. A screen that asks
 * for none builds the prompt it always built, plus the one line LIBRE_SECTION
 * carries for the figures a model decides to draw on its own.
 */

/*
 * The words that ask for a drawn figure. "caractères"/"characters" is text half
 * the time ("140 characters max"), so the English word counts only with an
 * adjective in front and never before "limit" or "count"; "avatar" and "hero"
 * are interface words and never count.
 */
const ASKS = new RegExp(
  [
    '\\bpersonnages?\\b', '\\bmascottes?\\b', '\\bmascots?\\b', '\\bbonshommes?\\b', '\\bbonhommes?\\b', '\\bsuper-?h[ée]ros\\b', '\\bsuperhero(?:es)?\\b',
    '\\bchibi\\b', '\\bkawaii\\b', '\\bcartoons?\\b', '\\bdessins? anim[ée]s?\\b', '\\bbandes? dessin[ée]es?\\b', '\\bcomic strip\\b',
    '\\b(?:cute|little|small|main|illustrated|animated|drawn|flat|3d|funny|friendly)\\s+characters?\\b(?!\\s+(?:limit|count|set|encoding))',
    '\\bcharacter (?:design|illustration|animation)s?\\b',
    "\\b(?:dessin(?:e|er|ez|é|ée|és|ées)?|illustr(?:e|er|ez|é|ée|és|ées|ation|ations))\\b[^.!?\\n]{0,40}\\b(?:personnes?|gens|hommes?|femmes?|enfants?|filles?|gar[çc]ons?|b[ée]b[ée]s?|chats?|chiens?|animal|animaux|robots?|monstres?|dragons?|ours|lapins?|oiseaux?|renards?)\\b",
    '\\b(?:draw|drawing|drawn|illustrat(?:e|ed|ion|ions))\\b[^.!?\\n]{0,40}\\b(?:person|people|man|men|woman|women|child|children|kids?|girls?|boys?|bab(?:y|ies)|cats?|dogs?|animals?|robots?|monsters?|dragons?|bears?|rabbits?|birds?|fox(?:es)?)\\b',
    '\\b(?:people|animal) illustrations?\\b',
  ].join('|'),
  'iu',
)

/** Whether the request asks, in words, for a character to be drawn. */
export function requestAsksForCharacter(text: string | null | undefined): boolean {
  return !!text && ASKS.test(text.normalize('NFC'))
}

/**
 * The rig, as source a screen can hold. Exported apart from the prose because
 * the test compiles and renders it: a sample with a typo would be copied into
 * every character Mocky draws.
 */
export const CHARACTER_RIG = `// joints: shoulder-elbow-hand, hip-knee-ankle. "far" is painted behind the body, "near" in front.
const CHARACTER_POSES = {
  stand: { far: [[92,128],[78,184],[84,236]], near: [[148,128],[162,184],[156,236]], legFar: [[107,246],[105,326],[102,404]], legNear: [[133,246],[135,326],[138,404]] },
  wave: { far: [[92,128],[76,182],[82,234]], near: [[148,128],[190,160],[196,98]], legFar: [[107,246],[105,326],[102,404]], legNear: [[133,246],[138,326],[144,404]] },
  walk: { far: [[96,128],[74,174],[60,218]], near: [[144,128],[160,180],[190,210]], legFar: [[114,246],[100,322],[62,390]], legNear: [[126,246],[150,320],[162,404]] },
  sit: { far: [[94,128],[92,184],[138,222]], near: [[146,128],[150,188],[178,226]], legFar: [[114,246],[178,254],[176,334]], legNear: [[128,250],[200,262],[202,342]] },
  hold: { far: [[92,128],[78,186],[108,214]], near: [[148,128],[164,188],[134,216]], legFar: [[107,246],[105,326],[102,404]], legNear: [[133,246],[135,326],[138,404]] },
};
function Character({ pose = 'stand', skin, skinShade, hair, top, topShade, bottom, bottomShade, shoe, hairBack, hairFront, behind, prop, label, className }) {
  const p = CHARACTER_POSES[pose];
  const line = (j) => 'M' + j.map((q) => q.join(' ')).join(' L');
  const leg = (j, c) => (
    <g>
      <path d={line(j)} stroke={c} strokeWidth="28" />
      <path d={'M' + (j[2][0] - 13) + ' ' + (j[2][1] + 14) + ' v-12 q4 -8 14 -8 h4 q4 8 14 10 q8 2 8 10z'} fill={shoe} />
    </g>
  );
  const arm = (j) => (
    <g>
      <path d={line(j)} stroke={skin} strokeWidth="16" />
      <path d={line(j.slice(0, 2))} stroke={topShade} strokeWidth="24" />
      <circle cx={j[2][0]} cy={j[2][1]} r="10.5" fill={skin} />
      <path d={'M' + j[2].join(' ') + ' l9 -9'} stroke={skin} strokeWidth="6" />
    </g>
  );
  return (
    <svg viewBox="0 0 260 430" role="img" aria-label={label} className={className}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="126" cy="420" rx="70" ry="6" fill="#000" opacity=".1" />
        {behind}
        {hairBack}
        {arm(p.far)}
        {leg(p.legFar, bottomShade)}
        {leg(p.legNear, bottom)}
        <path d="M111 84 h18 v26 q-9 10 -18 0z" fill={skinShade} />
        <path d="M82 130 Q84 112 109 107 Q120 117 131 107 Q156 112 158 130 Q152 190 152 250 Q120 260 88 250 Q88 190 82 130Z" fill={top} />
        <circle cx="92" cy="66" r="6" fill={skin} /><circle cx="148" cy="66" r="6" fill={skin} />
        <path d="M92 56 Q92 26 120 26 Q148 26 148 56 Q148 80 134 91 Q120 100 106 91 Q92 80 92 56Z" fill={skin} />
        <ellipse cx="109" cy="66" rx="3" ry="4" fill="#22191a" /><ellipse cx="131" cy="66" rx="3" ry="4" fill="#22191a" />
        <path d="M103 57 q6 -4 11 -1 M126 56 q5 -3 11 1" stroke={hair} strokeWidth="2.6" />
        <path d="M120 67 q4 8 -1 9" stroke={skinShade} strokeWidth="2.4" />
        <path d="M111 83 q9 8 18 0" stroke="#7b3b33" strokeWidth="2.6" />
        {hairFront}
        {prop}
        {arm(p.near)}
      </g>
    </svg>
  );
}
// hairFront, short:  <path d="M91 62 Q84 20 122 20 Q154 22 149 62 Q145 46 134 40 Q114 48 98 42 Q93 50 91 62Z" fill={hair} />
// hairFront, parted: <path d="M90 66 Q86 22 120 22 Q154 22 150 66 Q146 44 126 38 Q110 52 90 66Z" fill={hair} />
// hairBack, long:    <path d="M86 60 Q84 20 120 20 Q156 20 154 60 L160 128 Q148 138 136 128 H104 Q92 138 80 128Z" fill={hair} />
// hairBack, bun:     <circle cx="120" cy="20" r="15" fill={hair} />`

/** A mascot and a four-legged animal on the same principle, as bare shapes. */
export const CHARACTER_MASCOT = `<svg viewBox="0 0 240 300"><g fill="none" strokeLinecap="round" strokeLinejoin="round">
  <path d="M168 236 q44 0 40 -44" stroke={body} strokeWidth="18" />{/* tail */}
  <path d="M98 256 v20 M142 256 v20" stroke={body} strokeWidth="30" />{/* legs */}
  <path d="M120 150 q48 0 50 70 q0 52 -50 52 q-50 0 -50 -52 q2 -70 50 -70z" fill={body} />
  <path d="M120 186 q28 0 28 42 q0 34 -28 34 q-28 0 -28 -34 q0 -42 28 -42z" fill={belly} />
  <path d="M78 196 q-22 14 -18 40 M162 196 q30 -6 34 -42" stroke={body} strokeWidth="22" />{/* arms, one waving */}
  <circle cx="64" cy="50" r="22" fill={body} /><circle cx="176" cy="50" r="22" fill={body} />{/* ears */}
  <path d="M120 30 q78 0 78 72 q0 64 -78 64 q-78 0 -78 -64 q0 -72 78 -72z" fill={body} />{/* head */}
  <ellipse cx="120" cy="130" rx="36" ry="27" fill={belly} />{/* muzzle */}
  <ellipse cx="86" cy="100" rx="9" ry="12" fill={dark} /><ellipse cx="154" cy="100" rx="9" ry="12" fill={dark} />
  <circle cx="89" cy="95" r="3.4" fill="#fff" /><circle cx="157" cy="95" r="3.4" fill="#fff" />
  <path d="M110 116 h20 q0 12 -10 12 q-10 0 -10 -12z" fill={dark} />
  <path d="M120 128 v6 M106 134 q7 8 14 0 q7 8 14 0" stroke={dark} strokeWidth="4" />
</g></svg>`

export const CHARACTER_SECTION = [
  'DRAWING CHARACTERS — the request calls for a person, a mascot or an animal. When a picture is provided for it, use the picture and skip this. Otherwise draw it as inline SVG (icons still come from Icon), following these steps in order:',
  '1. DECIDE before drawing, in one line of thought: who it is (age, job, one thing they carry or wear that says it), what they are DOING (one action verb), the mood, and at most six flat colours taken from the page direction (skin, skin shade, hair, top, bottom, one accent). Vary people: skin tones, hair, build, age.',
  '2. PROPORTIONS. A person is about 6 heads tall: the waist at the middle, hands at mid-thigh, elbows at the waist. A child is 4 heads; a mascot is 2 to 3 heads, the head wider than the body. Eyes sit at HALF the height of the head, one eye-width apart, and low and far apart to look cute.',
  '3. JOINTS FIRST, never outlines. A limb is ONE path through three joints (shoulder, elbow, hand / hip, knee, ankle) with a thick stroke, round caps and round joins: the stroke width IS the arm. To change a pose, move joints — keep each half of a limb about as long as in the sample — and lean the weight: one hip, one knee bent, the head tilted. A figure with both sides identical looks like a pictogram.',
  '4. PAINT BACK TO FRONT: ground shadow, back of the hair, far arm, legs, neck, torso, head, face, front of the hair, object, near arm. Far limbs take the darker shade; a limb over clothes of its own colour takes the shade too, or it disappears.',
  '5. THE FACE is five marks: two eyes, two brows, a mouth; a small nose if the head is large. The brows and the mouth make the expression. Small figures (under 120 px) get eyes only. A hand is a circle and a thumb, or it grips the object; never five fingers.',
  '6. DETAIL ONCE: one telling object (a whisk, a bag, glasses, an apron), one fold or pattern on the clothes. No gradients on the skin, no outlines around everything, unless the direction is drawn that way.',
  '7. MOVEMENT, if any: wrap the moving part in a <g> with style transformBox "view-box" and transformOrigin at its JOINT in viewBox units (e.g. "148px 128px" for the near shoulder); 4 to 12 degrees of rotation, 2 to 4 s, ease-in-out, alternate; a blink is the eyes scaled to 0.1 on Y for a tenth of a second every 4 s. The resting state must be a good drawing on its own.',
  '8. CHECK before finishing: each hand at the end of its arm, both feet on the same ground line, nothing cut by the viewBox, the head touching the neck, and the object IN the hand. Then give the figure room: it is the subject of its area, at least 260 px tall, not an icon in a corner.',
  'Start from this rig, drawn and checked on this grid. Adapt it — pose, hair, clothes (a skirt is a path from the waist to the knees over the legs, an apron a rounded path on the torso), object in `prop` at the hand — rather than writing a body from nothing. Declare it AFTER your screen component, which must stay the first component of the file:',
  '```jsx',
  CHARACTER_RIG,
  '```',
  'A mascot, on the same principle — change the ears, the muzzle, the tail and the colours to make a cat, a bear, a fox, a robot:',
  '```jsx',
  CHARACTER_MASCOT,
  '```',
  'A four-legged animal in profile: a rounded body, a thick neck stroke, a round head with a muzzle, four legs of three joints (the two far ones darker, painted first), ears and tail last.',
].join('\n')

/** The section for this request, or nothing. */
export function characterSection(text: string | null | undefined): string {
  return requestAsksForCharacter(text) ? CHARACTER_SECTION : ''
}
