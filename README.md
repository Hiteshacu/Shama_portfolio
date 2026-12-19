# Shama Patwardhan

A responsive, single-page portfolio with an optional Three.js city. The portfolio and its assets are local. GitHub, LinkedIn and event coverage are outbound links.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Run `npm test` for link, content and scout animation checks. Run `npm run build` and `npm run preview` to test the production files. Serve the contents of `dist/` at the web root with a static host.

The site includes the original résumé, email address and phone number. Confirm Shama is comfortable publishing these before deploying. Project card illustrations are examples made for this site.

## Reading mode

The main portfolio uses an illustrated 3D book. Scrolling bends the current page around the spine and reveals the next chapter. The book stays alongside the desktop text and appears after the introduction on a phone. Reduced motion switches chapters without curling the sheets. The headline rises in CSS, which the browser runs off the main thread, and the book is bound only after that and once the browser is idle, so slower canvas engines never hold the introduction invisible. A static frontispiece remains available on browsers without WebGL. The original generated plate is in `art/frontispiece.png`, with a WebP copy in `public/`.

## The Citadel

Open **3D World** for an animated profile of the scout and the city. Choose **Play story** for *The Last Signal*, an original fan story set near Wall Rose, or **Explore freely** for unrestricted traversal. The supplied scout illustration guides the warrior. The Ash Walker, three signal stops and rescue story are original to this project. The mission ends with a shortcut to Shama’s projects. It can be closed or replayed.

| Control | Action |
| --- | --- |
| Click or tap | Select a street to run there, a door to enter or a roof to grapple. Drag to look around and aim. |
| Inside a building | Each hall has two floors and seven rooms. Walk up to a display and press E, click a placard, or pick a room on the bottom bar or in the floor plan (M) and the scout walks there, through doorways and up the stair. Walk out of the front door, choose Back to street or press Escape to return to the same entrance. |
| H or the question mark | Recall the control strip. It appears automatically once per tab session for 6.5 seconds. |
| WASD or arrows | Jog at 4.4 m/s, hold X to walk or Shift to sprint at 8.8 m/s. On touchscreens, push the left stick farther to run. |
| Drag, scroll | Turn the camera, adjust follow distance. |
| Tap Q, right click or Grapple | Fire two cables at the building under the red reticle, up to 90 m away: any house, hall or tower, including the campanile. Right click fires at the building under the cursor. The reticle rings red when it is locked on, and the marker shows where the scout will land. With nothing under the reticle, the nearest roof in the camera's direction is chosen. |
| Hold Q or Grapple, steer with A or D | Swing around the mast. Release to coast or tap Space to vault, then fire again in the air. Touch controls support simultaneous movement and grappling. |
| Space or Jump | Jump from the street or a roof. |
| E or Read | Enter a nearby door or read the closest display. The wide-screen shortcuts lead to the four main halls. |
| M or Map | Open the district map, or the floor plan inside a hall. Run follows streets, Fly uses gas-assisted travel, Warp opens the destination immediately. A run requested above street level uses aerial transfer. Movement cancels automatic travel. |
| P or the portrait icon | Inspect the scout while standing. Drag to turn. |
| Escape | Close an overlay, cancel a route or exit the city. |

Sound starts muted. Enable it for wind, hooks, landings and bell cues. The bottom-right map shows heading, camera direction, progress, routes and four landmarks. Inside a hall it becomes a floor plan of the current storey, with the current room, the displays and the route. Panels are slightly translucent; the map stays solid. The game runs in memory, so leaving the world resets it. Reduced-motion mode skips the introductory sweep and automatic flights and limits camera effects. Only the city requires WebGL 2.

| Direction | Landmark | Portfolio section |
| --- | --- | --- |
| North | Clock Gate | Projects |
| East | Hall of Victory | Achievements |
| South | Courier Tower | Contact |
| West | The Academy | About and education |

### Ink rendering

The scene is rendered to a colour and depth target. The final pass combines depth discontinuities with local changes in brightness, irregular hatching, and fine paper grain. The scout and placards use a separate tonal curve, identified in the alpha channel. Roof strokes and chipped stone joints are drawn in texture coordinates in `src/etching.js`.

The print uses two plates, black and vermilion. Only strongly saturated reds with very little green are separated onto the red plate: the scarf and collar, banners, pennants, balcony flowers and the sun. Warm stone and terracotta stay black. The red plate is offset by a fraction of a pixel and loses ink on high paper tooth, like a second pass through a press. Black still prints contours and shadow hatching over it. The opening and portrait views draw a large red sun behind the scout and clear the sky to bare paper. During play a large red sun stands low in the north, framed by the avenue behind the Clock Gate and the campanile, and the shadow-casting light comes from the north-west. Ink thins with distance, so the far hills print as faint outlines.

Two graphics papers informed the hatching. [Computer-Generated Pen-and-Ink Illustration](https://www.cs.ucdavis.edu/~ma/SIGGRAPH02/course23/notes/papers/Winkenbach.pdf) discusses architectural stroke textures and selective outlines. [Real-Time Hatching](https://doi.org/10.1145/383259.383328) explores density and coherence of strokes. The implementation uses procedural textures and a screen-space shading pass. [Codrops' two-colour risograph article](https://tympanus.net/codrops/2024/06/27/digital-meets-physical-risograph-printing-with-webgl/) informed the separate colour plate. [Runevision's notes on atmospheric perspective](https://blog.runevision.com/2025/06/notes-on-atmospheric-perspective-and.html) explain why the hills are kept out of the fog, which would otherwise tint peaks paler than the sky.

### Character and animation

Run `node scripts/export.mjs` to regenerate `Scarlet-Warrior.glb`. The PNG in `art/` supplies the ink artwork for the export. The website uses the matching compressed hero art on the same meshes. The face follows cross sections traced from the uploaded profile. The invisible side and central forehead were inferred. The rig uses articulated mesh groups and morph targets, with in-place Idle, Walk, Run, Sprint and ODM clips. The browser computes the scarf, jumps, camera, flight and ink effect at runtime.

The walking solver uses longer support phases for walking than for running, following the distinction described in [Motor Patterns in Human Walking and Running](https://journals.physiology.org/doi/full/10.1152/jn.00081.2006). The [University of Wisconsin footplant project](https://research.cs.wisc.edu/graphics/Gallery/PeterBodik/) informed foot contact checks. Navigation uses a visibility graph and A* search, informed by [Amit Patel’s pathfinding guide](https://theory.stanford.edu/~amitp/GameProgramming/AStarComparison.html). The model export uses [Three.js GLTFExporter](https://threejs.org/docs/pages/GLTFExporter.html).

### Exporting the city and car

Run `node scripts/town.mjs` to regenerate `Citadel.glb` and `Gallery.glb`. The town contains the textured building exteriors, all 352 residences, the perimeter landmarks, roads and foliage. It uses EXT_mesh_gpu_instancing, so use a viewer supporting this extension. The standalone exports do not include gameplay logic, sound, wind or AI. Both scripts write their GLBs to the project root. The live site builds the same geometry from source.

### Building the city

The display uses the same 352 residential roof descriptions as the collision solver. A free-standing campanile stands behind the Clock Gate on the north avenue. It has a plinth, a shaft with pilaster strips, an open belfry with paired lancets and an octagonal spire with corner pinnacles. It is solid, and it lies on an axis where it blocks no rooftop grapple from the square. The curtain walls follow [Carcassonne](https://en.wikipedia.org/wiki/Cit%C3%A9_de_Carcassonne). They are 22 m high, with a crenellated wall walk and flanking towers every 26 m that alternate between round towers with conical slate roofs and square crenellated towers. A stretch of the north wall has no towers so the Ash Walker can grip the parapet. Beyond the walls, `src/horizon.js` builds three ranges of hills, each paler and further away, with cypresses on the near slopes and a walled hill town with a keep, cathedral and bell tower on the eastern ridge. They are scenery without collision and are not part of the GLB export. The coupled launchers share one effective line length. Movement integrates gravity, gas thrust and line tension in steps of at most 1/120 second. Automatic reeling assists landings. Decorative objects such as chimneys, flags and tree crowns do not have collision volumes. The playable district spans 424 by 424 metres. Four public halls and 352 houses have street-facing entrances into one of the four halls. `src/interior.js` gives every hall the same two-storey plan: a double-height entrance hall, a gallery wing on each side, a stair hall with a fifteen-step flight to a landing that overlooks the entrance, and two upper rooms. Each hall shows only its own section, spread over the rooms: the Academy hangs education and skills, the Clock Gate each project and the smaller repositories, the Hall of Victory every podium finish by place, and the Courier Tower the contact cards. A project display opens that project's page. Walking, routing through doorways and the stair, and the camera boom all use the same plan, which the tests walk. The remaining windmills and defensive walls are scenery. The game renders dark ink on warm paper with moving clouds, smoke and grain. The GLBs retain their source materials. The gallery GLB in the repository predates the two-storey halls; running `node scripts/town.mjs` exports the new Academy hall in its place. The trees are placed with a margin around building footprints. The generated four-part material atlas in `art/city.png` is served as `public/city.webp` and applied to actual 3D meshes.

[Hitesh’s portfolio](https://hiteshaportfolio.vercel.app/) informed the aerial introduction, optional game mode, map and quick access to work. [Kodansha’s series overview](https://kodansha.us/series/attack-on-titan/) informed the walled-city premise. The camera draws on [Epic’s third-person camera guide](https://www.unrealengine.com/tech-blog/six-ingredients-for-a-dynamic-third-person-camera) and [Godot’s spring-arm documentation](https://docs.godotengine.org/en/stable/tutorials/3d/spring_arm.html). [Box3D’s distance-joint notes](https://box2d.org/documentation3d/md_simulation.html) informed the reel and tension model. The actual controls, solver, city, models and Web Audio cues live in the project.

## Content and sources

Edit `src/data.js` for education, projects, achievements and profile links. The introduction and phone number live in `index.html`. Change the contact email there and in the data file. Replace the PDF in `public/` when the résumé changes.

The supplied résumé is the source for the degree, school records, skills, contact details, four main projects and seven placements. LinkedIn required sign-in. The exact supplied profile is linked without inferring additional employment. [SMVITM’s departmental newsletter, page 15](https://sode-edu.in/smvitm/wp-content/uploads/2025/04/DS_Newsletter1.pdf#page=15) lists the additional Project Nexus award. [Daijiworld’s HackSky report](https://www.daijiworld.com/index.php/news/newsDisplay?newsID=1288435) confirms the team result and Bengaluru campus.

### Public code review

Reviewed the public default branches of [Shama’s repositories](https://github.com/Shama-patwardhan?tab=repositories) on 19 December 2026. This was a source review for portfolio accuracy. The upstream applications were not run or audited. No public SURAKSHA repository appeared on that account.

| Repository | Relevant source |
| --- | --- |
| smart-pdf-assistant | backend/app/services has page extraction, overlapping chunks, FAISS search and Groq study notes. frontend/src contains a React workspace and source cards. |
| untangle_ai-text-rephraser | app/services contains detectors, editing rules and preservation checks. frontend/src/components contains the draft comparison panel. tests covers the API and text features. |
| nordicguard-gdpr_compliance_platform | lib/pii-redactor.ts implements masking, hashing and removal. The Next.js dashboard contains document workflows. Python and RAG are described in the résumé. |
| sentiment-analyzer | backend/sentiment.py uses the Cardiff NLP RoBERTa model and reports confidence. frontend/app.py provides the Streamlit UI. |
| elevator | backend/src/services/QueueProcessor.ts handles movement, Redis coordination and telemetry. frontend/src/App.tsx provides the controls. |
| feedback | app.py, database.py and templates implement a Flask submission form and SQLite storage. |
| flask | app.py routes to two HTML templates. |
| timerjs | script.js implements timer state and display. |
| portfolio | Static HTML and CSS. |
| agentcamp-workshop-langchain | Workshop fork with staged LangChain examples. |
| hack-mysore-1.0 | Empty fork at review time. |
