# Runner videos

The game uses silent transparent WebM clips from `art/runners/motion/`. Each runner and Strain state has a 144-frame idle loop, a 22-frame takedown signal and a 52-frame victory gesture, all at 30 fps. The filenames retain the old suffixes `idle`, `nod` and `lift` respectively. Each runner also has a 44-frame `greet` clip for selection, using a single head dip around a fixed neck pivot, a blink and a device glint. Rebuild only these clips with `node tools/render-portraits.mjs all steady all greet`. The player in `src/portrait-motion.ts` keeps the original WebP visible until playback starts. Reduced motion uses the still throughout.

`tools/render-portraits.mjs` draws each entire portrait in one fixed position, then adds eyelids, expression details, cyberware lights and an independently animated arm. The rig coordinates span 200 units per axis. The extra 7% margin on each side and 6% above the original crop match the CSS video frame. The first runner of each class already has a hand in the tense and redline drawings, so those reactions use the device signal without adding a second foreground arm.

To rebuild, use Node 24 with `@napi-rs/canvas` 0.1.80 and FFmpeg with libvpx-vp9. Set `CANVAS_MODULE` to an external module directory if the package lives outside this project. A normal game build uses the finished WebMs and needs no encoder. From the project root, run `node tools/render-portraits.mjs corpo steady 0` for one set or omit the three arguments for the entire roster. This replaces the matching WebMs. To inspect sample frames first, set `CEL_CHECK` to a scratch directory. Use `SAMPLE_TIME` to choose a normalized time from 0 to 1.

## Fitting a gesture

Each entry in `arms` places the wrist and an anchor on the hand or prop in a 256 × 144 drawing. The destination and elbow use the portrait’s 200-unit coordinate system. Adjust the landmark and destination first, then set the hand pitch and align the elbow below the near shoulder. The forearm has its own angle. The renderer joins the two at the cuff and samples the original sleeve along its diagonal crop. Lens and headset contacts track the corresponding device positions in the damaged drawings.

Inspect the approach, hold and return at sample times 0.24, 0.42 and 0.76. Check hand clearance, wrist continuity and the sleeve position at the bottom of the portrait. Run `node tools/render-portraits.mjs all all all lift` to replace only the gesture videos.

## Gesture artwork

The built-in image generation tool drew four transparent sheets using the corresponding class portraits for reference. The render sources in `tools/portrait-art/` use a 1536 × 1152 transparent canvas with four rows in roster order. Each row has three 512 × 288 cells aligned at the lower left. Keep the sleeve base consistent across the row. These sheets are used only during video production.

Each prompt joined the following shared direction with the matching class block.

### Shared direction

Draw a production 2D game ANIMATION SPRITE SHEET of ONLY 12 independent right hands and attached sleeve forearms on real transparent alpha. Wide landscape 3 columns x 4 rows, 12 equal cells. Use reference ONLY for ink line style, costume palette, skin color and hard gold rim from upper left. Do NOT draw the people themselves. Absolutely no heads, torsos or background. Sharp gritty cyberpunk comic ink with black outline, slightly chunky graphic highlights, crisp shadow shapes, fine painted hatching.
There are 4 horizontal rows, one different character per row, each with THREE animation frames of the SAME right hand in that row. Each cell has ONLY ONE human hand, FIVE natural fingers, its wrist and an attached long sleeve reaching DOWN toward bottom LEFT from the hand. Forearm MUST be as long as hand or longer and end in a straight crop at the very bottom of its cell, so this can rise out of shot. Show hand from the BACK of the hand where possible. Fingers gesture up and to screen RIGHT. Keep identical camera distance, glove, anatomy, prop and forearm orientation across the three frames in a row. Keep every cutout separate with transparent gutters, completely within its cell. No panel borders, lettering, light rays, effects or floating pieces. Each row aligns to reference reading order.

### corpo

Row 1: elegant charcoal jacket sleeve, narrow gold piping at wrist. Women's slim black leather gloved hand with gold seam flicks out a single gold-edged black bank access card with a golden chip. Frame 1 holds card edge-on between index and middle fingers, 2 rotates card towards camera, 3 confidently shows face of card upright.
Row 2: dark forest green pinstripe formal sleeve, tiny white ruffle, mature light-skinned hand with gold ring. 1 fingers half curled, 2 raises index and middle finger together towards upper right, 3 two fingertips almost straight together pointing upper right to push a monocle into place.
Row 3: red brocade uniform sleeve, cream leather glove, brass seams, displaying a large embossed gold coin held between thumb and finger at the top. 1 coin edge-on, 2 tilted, 3 face visible.
Row 4: rust orange dock jacket sleeve. Weathered black fingerless glove, light tan male hand, 1 curled, 2 index extends upwards, 3 forefinger taps headset earpiece at upper right. No headset in picture.

### underground

Row 1: burnt orange chunky sleeve, a woman's black fingerless glove with orange stripes on tan skin, 1 fingers gathered, 2 hand reaches towards upper right, 3 index and middle fingers extended together to press a headphone earpiece upper right. Don't draw headphones.
Row 2: hot magenta leather jacket sleeve. Punk pale male hand with black nail polish and silver rings, 1 curled fingers, 2 partly opens, 3 shows bold V peace sign, index and middle fingers up in V, others bent.
Row 3: navy blue weathered cuff. Graphite gauntlet with cyan accents, holding a small black retro pocket radio featuring a bright cyan audio meter. 1 radio angled edge-on, 2 rotated partway, 3 upright with face visible. 
Row 4: orange jacket sleeve. Brown-skinned female hand with gold rings and a bracelet. 1 fingers poised for snap, 2 middle fingertip against thumb ready to snap, 3 after finger snap with thumb and index finger apart pointing to upper right.

### specops

Row 1: chunky dark graphite armor vambrace and black padded glove with copper seams, 1 relaxed fist, 2 extending thumb upwards, 3 clear thumbs up.
Row 2: blue winter pilot jacket sleeve with white fur cuff. Navy female flight glove with cobalt panels. 1 loosely curled, 2 raising forefinger and middle finger together, 3 fingertips together pointed diagonally up right for a two-finger salute.
Row 3: dark graphite mechanical armored gauntlet with yellow industrial hazard stripes. Show back of hand with luminous orange module on knuckles. 1 fingers extended slightly, 2 half-curled fingers, 3 firm clenched fist raised in solidarity, back of knuckles facing viewer.
Row 4: purple-black formal uniform gold braid at cuff, black officer's leather glove. 1 half curled, 2 opening flat, 3 four fingers together perfectly straight pointing diagonally up right, a formal salute to the brim of a beret. Don't draw beret.

### biohacker

Row 1: purple ultrahigh tech sleeve with brass seams, woman's medium brown hand, cybernetic gold finger bands, 1 curled loosely, 2 forefinger slides out, 3 forefinger pointing directly diagonally upper right, touching a neural implant. Don't draw the head.
Row 2: off-white lab coat sleeve. Black tight nitrile glove delicately holding a glowing test tube filled with bright lime green fluid at the fingertips. 1 tube tilted, 2 half tilted, 3 upright and visible above fingers.
Row 3: burgundy long jacket sleeve with bronze trim. Deep brown-skinned hand wearing brass rings 1 curled loosely, 2 palm opening, 3 holding upturned open palm extending to the right as if supporting a small floating object. Palm is empty.
Row 4: black jacket sleeve with gold trim. Slender pale hand with branching luminous turquoise nerve circuitry, 1 closed fingers, 2 uncoiling, 3 long fingers spread skywards like branches with cyan lights at tips.

## Earlier sprite sheets

The built-in image generation tool produced eight transparent sheets. Each class used a 4 × 4 reference with one character per row, arranged in roster order. The reference columns were the existing steady, nod, reply and clear portraits. Each request joined the shared direction, one gesture direction, and the words “Row order” followed by that class’s cast line.

## Shared direction

Use the provided sheet as a strict character model reference. Make ONE SQUARE 4x4 animation sprite sheet, exactly FOUR horizontal rows of FOUR carefully registered transparent hand-inked busts per row, 16 separate cels. The four people must remain in the reference's top to bottom order. Across each row repeat the SAME PERSON four times. Each column advances a SINGLE subtle movement. The result will be played as traditional drawn cel animation at 12 FPS. Only vary facial muscles, eyelids and head pitch. Preserve the reference first column's facial structure, hairstyle silhouette, exact skin tone, material colors and gold rim lighting. Keep facing screen right, three-quarter angle. Each shoulder, garment seam and collar is FIXED in place in world space within each cell. Do not pan or zoom. Match the first reference pose exactly as the starting point. Crisp hard edges, detailed thin black ink, no blur, no shadows outside the silhouette. No letters, no counters, no backgrounds, no new features. Each bust including hair and antenna must be fully contained within 90% of its own square, with small equal TRANSPARENT gaps on all sides. Transparent background.

## Nod

Create FOUR sequential IN-BETWEEN frames approaching a single, restrained nod. Use only reference columns ONE and TWO, ignoring the other columns. The source endpoints are neutral and a deliberate chin dip with eyes closing. Column 1: baseline neutral like reference col 1 but gaze beginning to drop. Column 2: chin lowers about 5 degrees and eyelids soften. Column 3: chin lower, about 10 degrees down, half-lidded eyes. Column 4: chin dips 15 degrees towards chest with eyes closed, as in reference column TWO. No smiling, no looking up again. Strictly progressive downward arc to the right in EVERY row, hinge at neck.

## Smile and chin lift

Animate the start of a smile building into a proud chin lift. IGNORE reference column 2. Use reference columns ONE (neutral), THREE (smile), FOUR (chin lifted smile). Column 1: eyes soften, hint of smile with closed lips. Column 2: smile develops, corners raised, still closed mouth. Column 3: clear confident smile, restrained flash of teeth, chin begins to rise. Column 4: chin raised with a slightly broader grin, looking up and right like reference column FOUR. For those with a covered mouth keep their masks on and express it with eyes and a gentle increasing chin lift only. Never dip the head, never turn to the viewer. Keep it subtle and progressively more confident across each row.

## Cast

- **corpo** Claire black bob white streak gold temple circuit gold edged charcoal uniform, Émile bald older man green right monocle forest-green brocade coat, Alix copper bob ivory respirator red gold collar, John salt-and-pepper hair headset orange jacket.
- **underground** Inès black swept hair orange headphones antenna and orange jacket, Milo electric-blue mohawk rose glasses black headphones magenta coat, Nora dark green hair beanie radio cyan waveform mask, Sol dark skin blond locs glowing orange antennas orange hood.
- **specops** Marc heavy cheek armor bronze purple helmet and teal scope, Anja white braid aviator cap cobalt goggles white fur, Idris sealed graphite helmet single amber visor ochre bars, Otto older white moustache red beret high black gold collar.
- **biohacker** Lou brown skin platinum lilac pixie hair temple circuit and violet high collar, Rémi green unruly hair lime lenses white lab coat, Sana dark skin pink bioluminescent mushrooms living respirator burgundy scarf, Elio seafoam hair cyan neural implant black and gold jacket.

## Sheet layout

Each original file in `art/runners/<class>-<slot>-poses.webp` is a 1216 × 608 sheet. Columns are 304 pixels wide. The top four drawings progress into the nod and the bottom four into the smile. Preserve a consistent scale within each row and align the shoulders along the bottom. For Émile, leave out the second smile drawing during playback to keep his lens visible.

The earlier sprite player used the two pairs in each entry of `src/portrait-grade.ts` to control brightness and saturation for the nod and smile respectively. They are calibrated against the resting portrait before the Night Shift print filter. The current video player does not load these sheets.
