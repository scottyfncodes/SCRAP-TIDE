// Portraits: the eight faces on the settlement cards and the six who can sign on.
//
// Direction: CUT-PLATE PORTRAITS. Each face is built the way the world's people are (docs/art-direction/STYLE-GUIDE.md
// §2): flat, faceted planes of colour with a sunward side and a shadow side, no ink outline, minimal features (brow,
// nose plane, a beard or moustache mass). Personality comes from the silhouette (headgear, hair), one signature piece
// of salvage, and one sun-faded accent. Drawn on a 64-unit sheet and framed tight (the hat brim breaks the ring) so
// the face reads at 56 px on a phone; inline SVG, so no download and no blur at any pixel density.
//
// Light falls from the upper left on every portrait. Skin, cloth and metal each get a lit tone and a shadow tone and
// nothing else; the backdrop is the character's own colour, sun-bleached.

/** Pip Farthing, trader: a delighted old magpie. Dented bowler with a rag band, a jar-lid monocle on a wire, a
 *  moustache you could lose a coin in, and an old-world coin pinned where a medal would go. */
const PIP = `
<rect width="64" height="64" fill="#b9995c"/><path d="M0 0h64L0 46z" fill="#cbb077"/>
<path d="M4 64 11 55 24 50h16l13 5 7 9z" fill="#5d7073"/><path d="M32 50h8l13 5 7 9H32z" fill="#46575b"/>
<path d="M12 57l8-3 1.5 6.5-7.5 2.5z" fill="#c2693a"/>
<circle cx="45.5" cy="58.5" r="2.8" fill="#b88c3c"/><circle cx="45.5" cy="58.5" r="1.2" fill="#7c5a20"/>
<path d="M26 44h12v7l-6 5-6-5z" fill="#9c6a49"/>
<path d="M23 49.5 32 57l9-7.5-3-2.5H26z" fill="#e6dfcc"/><path d="M32 57l9-7.5-3-2.5h-6z" fill="#bdb49d"/>
<path d="M13.5 28 20 26v12l-4.5 1.5-3.5-5z" fill="#ece6d4"/><path d="M50.5 28 44 26v12l4.5 1.5 3.5-5z" fill="#b9b19b"/>
<path d="M20 25h24l2 10-4.5 10L32 49l-9.5-4L18 35z" fill="#c8906a"/>
<path d="M36 25h8l2 10-4.5 10L32 49l3.5-12z" fill="#a67050"/>
<path d="M32 31l3.5 8-3.5 1.2z" fill="#8a5a3f"/>
<path d="M21.5 29.5 29 27.5v2.3l-7.5 2.2z" fill="#f1ecdc"/><path d="M42.5 29.5 35 27.5v2.3l7.5 2.2z" fill="#d2cab4"/>
<path d="M22 34.5q3.5-4.2 7 0-3.5-1.6-7 0z" fill="#2b1c15"/><path d="M19.5 33.5l2.2 1.3-2 1.2z" fill="#a67050"/><path d="M20.5 38.5l5.5-1.5-3 4z" fill="#d6a07a"/>
<circle cx="39" cy="34" r="5.3" fill="#cfe6df" fill-opacity=".62" stroke="#b88c3c" stroke-width="1.7"/>
<circle cx="39" cy="34.2" r="1.8" fill="#2b1c15"/>
<path d="M35.8 31.5 38.2 30l-2.7 4.3z" fill="#f4f1e4" fill-opacity=".8"/>
<path d="M43.8 36.8Q47 44 44.5 55" fill="none" stroke="#8f6a2a" stroke-width=".9"/>
<path d="M27 43.5h10l-2 4h-6z" fill="#3a2019"/><path d="M28 43.5h8l-.8 1.9h-6.4z" fill="#efe8d6"/><path d="M33.3 43.5h1.5l-.2 1.9h-1.3z" fill="#b88c3c"/>
<path d="M32 39.5l-5-1-7.5 3-2.5 4 8-1 7-1.5z" fill="#f1ecdc"/><path d="M32 39.5l5-1 7.5 3 2.5 4-8-1-7-1.5z" fill="#cfc7b1"/>
<path d="M9 26.5h46l-3.5-4.5h-39z" fill="#2f2a35"/><path d="M9 26.5h23V22H12.5z" fill="#3d3745"/>
<path d="M17 22l1-9.5 6-5h16l6 5 1 9.5z" fill="#39323f"/><path d="M17 22l1-9.5 6-5h7L28 22z" fill="#4f4658"/>
<path d="M17.3 22h29.4l-.4-4H17.7z" fill="#c08a86"/><path d="M32 22h14.7l-.4-4H32z" fill="#a06f6d"/>
<path d="M37.5 10l5 1.5-.8 4-4.8-1z" fill="#6b6372"/>`;

/** Marlo Keelhart, shipwright: gruff, proud, built like a bollard. A welding mask flipped up off a heavy brow, a rust
 *  beard going grey that hides his neck, a scrap of road sign bolted on as a shoulder plate. He does not smile. */
const MARLO = `
<rect width="64" height="64" fill="#9fb5bd"/><path d="M0 0h64L0 46z" fill="#b6c8cd"/>
<path d="M0 64 5 52 22 45h20l17 7 5 12z" fill="#465256"/><path d="M32 45h10l17 7 5 12H32z" fill="#343e42"/>
<path d="M12 49.5l6-2.5 12 17h-8z" fill="#8a5c36"/>
<path d="M44 47.5l12.5 4.5 1.5 7.5L46 56z" fill="#a8483a"/><path d="M45 51.5l12 4 .5 2.5L45.5 54z" fill="#d9d2c0"/>
<path d="M15.5 29 19 28v8l-2.5-1z" fill="#8a5a3f"/><path d="M48.5 29 45 28v8l2.5-1z" fill="#5e3b2a"/>
<path d="M19 21h26l2 13-4 10-11 4-11-4-4-10z" fill="#8a5a3f"/>
<path d="M37 21h8l2 13-4 10-11 4 4-12z" fill="#6a4330"/>
<path d="M19.5 31l3.2 1.6-2.7 1z" fill="#a9755a"/>
<path d="M32 29.5l-3.6 9 3.6 1.7z" fill="#9c694b"/><path d="M32 29.5l4 9-4 1.7z" fill="#573627"/>
<path d="M22.5 32.2l6 .5-.4 1.8-5.2-.3z" fill="#e6dfcc"/><path d="M41.5 32.2l-6 .5.4 1.8 5.2-.3z" fill="#bdb49d"/>
<circle cx="26" cy="33.2" r="1.2" fill="#1c110c"/><circle cx="38" cy="33.2" r="1.2" fill="#1c110c"/>
<path d="M20.5 27 30.5 29.5v2.6L20.5 30z" fill="#2c1b14"/><path d="M43.5 27 33.5 29.5v2.6l10-2.1z" fill="#1f130e"/>
<path d="M17.2 35 23 37.5l9 1.5v19.5l-8-3.5-6.2-8z" fill="#a8532f"/>
<path d="M46.8 35 41 37.5 32 39v19.5l8-3.5 6.2-8z" fill="#7b3a22"/>
<path d="M24 38.5l8-1.7v4.2l-7 1.4z" fill="#bd6538"/><path d="M40 38.5l-8-1.7v4.2l7 1.4z" fill="#8f4527"/>
<path d="M27.5 45.3 32 43.5l4.5 1.8-.4 1.3-4.1-1.5-4.1 1.5z" fill="#2a1410"/>
<path d="M17.2 35 23 37.5l-1.2 5.5-4-2.5z" fill="#c9bfa8"/><path d="M46.8 35 41 37.5l1.2 5.5 4-2.5z" fill="#8f8672"/>
<path d="M17.5 23 15 8.5 22 4h20l7 4.5L46.5 23z" fill="#566064"/><path d="M17.5 23 15 8.5 22 4h10l-3 19z" fill="#778286"/>
<path d="M20 8h24l-1.5 10h-21z" fill="#1b262b"/><path d="M22 9.5h9l-3.5 7h-4.5z" fill="#3f6f78"/>
<circle cx="18" cy="21.5" r="1.9" fill="#c9cfcd"/><circle cx="18" cy="21.5" r=".8" fill="#3a4448"/><circle cx="46" cy="21.5" r="1.9" fill="#8f9997"/><circle cx="46" cy="21.5" r=".8" fill="#2a3236"/>`;

/** Old Wren, cartographer: the Wren's navigator, who stayed ashore. A long, still face, white hair wound into a knot
 *  with a brass chart divider pushed through it, heavy lids, and half a smile she isn't going to explain. */
const WREN = `
<rect width="64" height="64" fill="#8f9c9c"/><path d="M0 0h64L0 46z" fill="#a4b0af"/>
<path d="M45 60l5-17 3.2 1-4.5 17z" fill="#d8ceb2"/><path d="M50 43l3.2 1-.4 1.3-3.1-1z" fill="#8c8368"/>
<path d="M10 64l6-10 10-4h12l10 4 6 10z" fill="#4f5a5c"/><path d="M32 50h6l10 4 6 10H32z" fill="#3e4749"/>
<path d="M28 42h8v8h-8z" fill="#9a7556"/>
<path d="M23 47l9 4 9-4 1 4-10 5.5-10-5.5z" fill="#6f9db3"/><path d="M32 51l9-4 1 4-10 5.5z" fill="#567f94"/>
<path d="M32.5 55.5l4.5 6-3 1.5-3.5-5z" fill="#6f9db3"/>
<path d="M20.5 31l2-.5v6l-1.5-.5z" fill="#b98c62"/><path d="M43.5 31l-2-.5v6l1.5-.5z" fill="#93694a"/>
<circle cx="21.3" cy="39.2" r="1.4" fill="#7fb0ae"/>
<path d="M22 24l4-5h12l4 5 1 10-4 10-7 4-7-4-4-10z" fill="#b98c62"/>
<path d="M34 19h4l4 5 1 10-4 10-7 4 3-13z" fill="#93694a"/>
<path d="M23 37l4 1-2 5z" fill="#a67c55"/><path d="M41 37l-4 1 2 5z" fill="#80583d"/>
<path d="M32 31l2.8 8.5-2.8 1z" fill="#7c563b"/>
<path d="M24 29.5l6-1.5v1.6l-6 1.7z" fill="#f1ecdc"/><path d="M40 29.5l-6-1.5v1.6l6 1.7z" fill="#d2cab4"/>
<path d="M24.3 33h5.4l-.6 1.5h-4.2z" fill="#2b1c15"/><path d="M34.3 33h5.4l-.6 1.5h-4.2z" fill="#2b1c15"/>
<path d="M28.5 43.3l4 .7 3.8-1.6-.4 1.5-3.4 1.4-3.7-.6z" fill="#5a3326"/>
<path d="M21 27.5l1-6.5 5-5h10l5 5 1 6.5-3-4.5-4-3h-8l-4 3z" fill="#e9e4d6"/><path d="M32 16h5l5 5 1 6.5-3-4.5-4-3h-4z" fill="#bfb9a6"/>
<path d="M27 16.5l1-6.5 4-2.5 4 2.5 1 6.5z" fill="#e9e4d6"/><path d="M32 7.5l4 2.5 1 6.5h-5z" fill="#bfb9a6"/>
<path d="M19.5 8.2l1.6-2.3 21 9.6-1.3 2.5z" fill="#b08a3c"/><path d="M19.5 8.2l1.6-2.3-4.3-1z" fill="#4a3a1c"/>`;

/** Odessa Brightly, paint and curios: chin up, one eyebrow higher than the other, a headwrap as tall as her opinion
 *  of herself, washer hoops in her ears and a swipe of her own red on one cheek. */
const ODESSA = `
<rect width="64" height="64" fill="#c7a6a0"/><path d="M0 0h64L0 46z" fill="#d8bbb5"/>
<path d="M4 64l8-11 13-5h14l13 5 8 11z" fill="#cdbf9d"/><path d="M32 48h7l13 5 8 11H32z" fill="#a89b7c"/>
<path d="M14 56.5l6-1.5 2 4-5.5 2z" fill="#b2493b"/>
<path d="M27 42h10v8H27z" fill="#5e3a2a"/>
<circle cx="19.5" cy="38.5" r="3.3" fill="none" stroke="#b88c3c" stroke-width="1.4"/><circle cx="44.5" cy="38.5" r="3.3" fill="none" stroke="#8f6a2a" stroke-width="1.4"/>
<path d="M21 26l4-4h14l4 4 .5 9-4 9-7.5 4-7.5-4-4-9z" fill="#7a4c35"/>
<path d="M35 22h4l4 4 .5 9-4 9-7.5 4 3.5-13z" fill="#5c3727"/>
<path d="M32 30.5l3 8-3 1.1z" fill="#4a2b1e"/>
<path d="M22.5 38.8l4.8-1.600.5 1.6-4.8 1.8z" fill="#b2493b"/>
<path d="M24 28.3l6.5-2.300.3 1.8-6.3 2.5z" fill="#2a1711"/><path d="M40.5 29.3l-6.5-.6v1.8l6.500.8z" fill="#1e100b"/>
<path d="M24.2 32.5l3.1-1.7 3.2 1.5-3.2-.4z" fill="#5f8f94"/><path d="M39.8 33l-3.1-1.2-3.2 1 3.2-.1z" fill="#4a7378"/>
<path d="M24.5 33.3l2.8-.9 3 1-3 1z" fill="#1c0f0a"/><path d="M39.5 33.7l-2.8-.7-3 .8 3 1z" fill="#1c0f0a"/>
<path d="M28 43l4 1 4.5-2.2-.7 2.3-3.8 1.7-3.6-.9z" fill="#a8443a"/>
<path d="M19 27l-1-9 4-8 8-4.5h6l8 4.5 4 8-1 9-5-4.5H24z" fill="#9a6a78"/>
<path d="M32 5.5h4l8 4.5 4 8-1 9-5-4.5H32z" fill="#7a5060"/>
<path d="M19.5 20.5l14-13.5 3.500.8L20.5 24z" fill="#b98893"/><path d="M34 22.5l11.5-10.5 1.5 3.5-9 7z" fill="#8b5d6c"/>
<path d="M28.5 6l3.5-3.5 4.5 1-1.5 3.5z" fill="#b98893"/>`;

/** Old Sal, fish trader: forty mouths on one roof and she feeds them all. A survival-suit hood, bleached from orange,
 *  pulled up round a broad face; one eyebrow asking "and?" while the other eye has already decided. */
const SAL = `
<rect width="64" height="64" fill="#8fb0ad"/><path d="M0 0h64L0 46z" fill="#a6c2bf"/>
<path d="M10 64l1-22 4-16 8-11 9-6 9 6 8 11 4 16 1 22z" fill="#c98350"/><path d="M32 9l9 6 8 11 4 16 1 22H32z" fill="#a5653a"/>
<path d="M17 40l2-13 6-8 7-3 7 3 6 8 2 13-3 10-12 5-12-5z" fill="#6b4f41"/><path d="M32 16l7 3 6 8 2 13-3 10-12 5z" fill="#553c31"/>
<path d="M12.5 38.5l4.5-1 .3 3-4.8 1z" fill="#d9d2c0"/>
<path d="M20 30l4-6h16l4 6v9l-4 8-8 3.5-8-3.5-4-8z" fill="#c08a66"/>
<path d="M36 24h4l4 6v9l-4 8-8 3.5 4-13z" fill="#9c6a4c"/>
<path d="M21.5 36.5l5 .5-2.5 4z" fill="#cc8a6a"/><path d="M42.5 36.5l-5 .5 2.5 4z" fill="#a26347"/>
<path d="M32 31l3.2 7.5-3.2 1.2z" fill="#8f5d42"/>
<path d="M21 31l3-7h7l-5 2.5-2.5 6z" fill="#dcd6c5"/><path d="M43 31l-3-7h-7l5 2.5 2.5 6z" fill="#aea791"/>
<path d="M23.5 29.3l6-1.8v1.8l-6 1.8z" fill="#6b5a4c"/><path d="M40.5 30.6l-6-.4v1.8l6 .4z" fill="#54463b"/>
<circle cx="26.7" cy="33.8" r="1.6" fill="#2b1c15"/><path d="M35 33.4h4.6l-.4 1.4h-3.8z" fill="#2b1c15"/>
<path d="M26.5 42.5l5.5 1.3 5.5-1.3-.5 1.6-5 1.3-5-1.3z" fill="#5a3326"/>
<path d="M27 52.5h1.7l.3 7h-2.2z" fill="#e6dfcc"/><path d="M35.3 52.5H37l.2 6h-2.2z" fill="#bdb49d"/>`;

/** Nori Kettle, raft-wright: young, anxious, and the only thing between the Hollow and the sea. A mop of hair held
 *  back with a strip of rag, ears he hasn't grown into, eyes too wide, and a coil of rope he never puts down. */
const NORI = `
<rect width="64" height="64" fill="#c4b596"/><path d="M0 0h64L0 46z" fill="#d5c8ab"/>
<path d="M9 64l5-9 11-5h14l11 5 5 9z" fill="#6a7480"/><path d="M32 50h7l11 5 5 9H32z" fill="#525b66"/>
<path d="M16 36l6 4 2.5 9-2.5 10-6 4-6-4-2.5-10 2.5-9z" fill="none" stroke="#b89462" stroke-width="5" stroke-linejoin="bevel"/>
<path d="M16 36l6 4 2.5 9-2.5 10-6 4" fill="none" stroke="#7d6240" stroke-width="1.8"/>
<path d="M28.5 43h7v8h-7z" fill="#a57a58"/>
<path d="M19.3 31l2.7-1v7l-2.2-.9z" fill="#d2a57e"/><path d="M44.7 31l-2.7-1v7l2.2-.9z" fill="#ae8360"/>
<path d="M22 24l3-4h14l3 4 .5 10-3.5 9-7 3.5-7-3.5-3.5-9z" fill="#d2a57e"/>
<path d="M35 20h4l3 4 .5 10-3.5 9-7 3.5 3.5-12z" fill="#ae8360"/>
<path d="M32 33l2 5.5-2 .8z" fill="#9a7050"/>
<path d="M24 30.8l6-2.600.4 1.7-6 2.7z" fill="#2a211c"/><path d="M40 30.8l-6-2.6-.4 1.7 6 2.7z" fill="#1f1814"/>
<circle cx="27" cy="34.5" r="2.4" fill="#efe8d6"/><circle cx="37" cy="34.5" r="2.4" fill="#cfc7b1"/>
<circle cx="27.3" cy="34.7" r="1.2" fill="#2b1c15"/><circle cx="36.7" cy="34.7" r="1.2" fill="#2b1c15"/>
<path d="M29.5 42.6l2.5-.9 2.500.9-.5 1.7h-4z" fill="#5a3326"/>
<path d="M20.5 29l.5-8 4-6 3 1.5 1.5-4 3.5 3 3-3 2 4 3.5-.5 2 6 .5 7-3-5-4-1.5-3 2-3.5-2.5-4 2-3 1.5z" fill="#3b3029"/>
<path d="M32 15.5l1-1 3-3 2 4 3.5-.5 2 6 .5 7-3-5-4-1.5-3 2-2-1.4z" fill="#2a211c"/>
<path d="M20.6 21.5h22.8l.3 2.7H20.3z" fill="#c08a86"/><path d="M32 21.5h11.4l.3 2.7H32z" fill="#a06f6d"/>
<path d="M43.5 22.3l5.2-1.500.5 2.1-4.7 1.9zM43.6 24.2l4.2 3.2-1.6 1.2-3-2.6z" fill="#a06f6d"/>`;

/** Foreman Dace, rig trader: rules, numbers and a handshake he means. A scuffed white hard hat, ear defenders he no
 *  longer notices, a jaw like a bollard and a mouth that has never once rounded a price down. */
const DACE = `
<rect width="64" height="64" fill="#8f887a"/><path d="M0 0h64L0 46z" fill="#a39c8d"/>
<path d="M3 64l4-11 16-6h18l16 6 4 11z" fill="#4a4f52"/><path d="M32 47h9l16 6 4 11H32z" fill="#393d40"/>
<path d="M20 48l5 16h-5l-4-13z" fill="#cfc9b6"/><path d="M44 48l-5 16h5l4-13z" fill="#a7a18f"/>
<path d="M26 41h12v8H26z" fill="#7a5238"/>
<path d="M14.5 28.5l5-1 .5 10-5.5-1z" fill="#6e7477"/><path d="M49.5 28.5l-5-1-.5 10 5.5-1z" fill="#4b5154"/>
<path d="M21 23h22l1.5 12-3 9.5-4 3.5h-11l-4-3.5-3-9.5z" fill="#a8744f"/>
<path d="M36 23h7l1.5 12-3 9.5-4 3.5H32l4-12z" fill="#865a3b"/>
<path d="M23.5 40l3.5 4.5h5v3.5h-5.5L24 45z" fill="#96694a"/><path d="M40.5 40L37 44.5h-5V48h5.5l2.5-3z" fill="#74503a"/>
<path d="M32 31l-2.8 7.5 2.8 1z" fill="#b78361"/><path d="M32 31l3.2 7.5-3.2 1z" fill="#6e482f"/>
<path d="M24.5 32.8H30v1.9h-5.5z" fill="#e6dfcc"/><path d="M34 32.8h5.5v1.9H34z" fill="#bdb49d"/>
<circle cx="27.3" cy="33.8" r="1.1" fill="#1c110c"/><circle cx="36.7" cy="33.8" r="1.1" fill="#1c110c"/>
<path d="M23.5 29.5h7v2.1h-7z" fill="#2c1d15"/><path d="M33.5 29.5h7v2.1h-7z" fill="#20140e"/>
<path d="M27.5 42.8h9l-.4 1.5h-8.2z" fill="#4a2a1e"/>
<path d="M18 24l1-9 5-6h16l5 6 1 9z" fill="#e4ddca"/><path d="M32 9h8l5 6 1 9H32z" fill="#b9b29d"/>
<path d="M30 8.5h4V24h-4z" fill="#cfc8b3"/><path d="M21 14.5l4-1-.5 3-3.500.5z" fill="#a9a28e"/>
<path d="M15.5 26.5l2.5-3h28l2.5 3z" fill="#d6cfbb"/><path d="M32 23.5h14l2.5 3H32z" fill="#a59e8a"/>`;

/** Vik Ashby, rig mechanic: a salesman's grin on a mechanic's face. A quiff that survives any weather, sunburn across
 *  the nose, faded blue coveralls with the collar up, and a spanner over his shoulder like he was just leaving. */
const VIK = `
<rect width="64" height="64" fill="#c49a78"/><path d="M0 0h64L0 46z" fill="#d5b092"/>
<path d="M43.5 62l4.5-24 3.5.8-4.5 24z" fill="#5f6b70"/><path d="M45.5 39l-2-7.5 3.5-3 1.5 4.5 3 .8 1-4.5 4 4-3.5 7z" fill="#74828a"/>
<path d="M5 64l5-10 14-5h16l14 5 5 10z" fill="#6c93a8"/><path d="M32 49h8l14 5 5 10H32z" fill="#527589"/>
<path d="M22 46l5 2-2 8-6-5z" fill="#86abbd"/><path d="M42 46l-5 2 2 8 6-5z" fill="#5e8296"/>
<path d="M27 41h10v8H27z" fill="#b98a6c"/>
<path d="M19.5 31l2-.5v6l-1.5-.5z" fill="#dba98a"/><path d="M44.5 31l-2-.5v6l1.5-.5z" fill="#b98263"/>
<path d="M21.5 25l3-4h15l3 4 .5 10-3.5 9-7.5 4-7.5-4-3.5-9z" fill="#dba98a"/>
<path d="M35.5 21h4l3 4 .5 10-3.5 9-7.5 4 3.5-13z" fill="#b98263"/>
<path d="M22.5 37l4.500.5-2 3.5z" fill="#d99378"/><path d="M38.5 37.2l3-.5-.5 2-2.500.5z" fill="#5a4a40"/>
<path d="M32 31l3 7.5-3 1.2z" fill="#b0705a"/>
<path d="M24 29.7l6-1 .2 1.7-6.2 1.3z" fill="#7a5a2e"/><path d="M40 28.5l-6 1.200.2 1.7 6-1.1z" fill="#5f4522"/>
<circle cx="27" cy="33.7" r="1.5" fill="#2b1c15"/><circle cx="37" cy="33.5" r="1.5" fill="#2b1c15"/>
<path d="M25.5 41l13-1.5-1.5 5-5 2-5-1.5z" fill="#3a2019"/><path d="M26.5 41.2l11-1.2-.6 2.2-9.6 1z" fill="#efe8d6"/>
<path d="M32 40.6h.9l-.1 2.2H32z" fill="#3a2019"/>
<path d="M21 28h2l.5 8-2-1z" fill="#b08a4e"/><path d="M43 28h-2l-.5 8 2-1z" fill="#8a693a"/>
<path d="M20.5 28l-.5-7 3-6 7-5 9-1.5 6 3 1 5-2 4.500.5 7-3-6.5-4-2-9 1-4.5 3z" fill="#b08a4e"/>
<path d="M32 9.5l7-1 6 3 1 5-2 4.500.5 7-3-6.5-4-2-5.500.6z" fill="#8a693a"/>
<path d="M23 17.5l8-6 8-1.5-7 4.5-8 5z" fill="#c9a566"/>`;

// ── The six who can sign on. Same plates, same light; the costume matches the 3D cast (creative/3d-cast).

/** Juno Vale, mechanic: lean and quick, a welding mask flipped up like a cap peak with one red stripe she painted
 *  herself, a puff of hair behind it, jumper cables round her neck. */
const JUNO = `
<rect width="64" height="64" fill="#7f9aa6"/><path d="M0 0h64L0 46z" fill="#96afb9"/>
<circle cx="47" cy="22" r="8.5" fill="#2b1e1c"/><path d="M41 16a8.5 8.5 0 0 1 9-2l-6 9z" fill="#443230"/>
<path d="M12 64l5-9 9-4h12l9 4 5 9z" fill="#efe8d8"/><path d="M33 51h5l9 4 5 9H33z" fill="#c3bba8"/>
<path d="M15 64l2-9 5-2.2L25 64z" fill="#5b7f94"/><path d="M49 64l-2-9-5-2.2L39 64z" fill="#3d5b6d"/>
<path d="M27 43h10v7l-5 5-5-5z" fill="#6a4029"/>
<path d="M21 31l-2.2-.4.4 6 2.3.8z" fill="#8a5639"/><path d="M43 31l2.2-.4-.4 6-2.3.8z" fill="#5f3825"/>
<path d="M21 24h22l1.4 9-3.4 9.5L32 49l-9-6.5L19.6 33z" fill="#94603f"/>
<path d="M37 24h6l1.4 9-3.4 9.5L32 49l3-13z" fill="#6d432c"/>
<path d="M23 36.5l4.5 1.2-2.7 4z" fill="#ab7450"/>
<path d="M32 31l-2.7 7.6 2.7 1.3z" fill="#a56e4a"/><path d="M32 31l3 7.6-3 1.3z" fill="#583421"/>
<path d="M22.6 32.8q3.4-2.6 6.4.2-3 2-6.4-.2z" fill="#f0e8d8"/><path d="M41.4 32.8q-3.4-2.6-6.4.2 3 2 6.4-.2z" fill="#cfc5b1"/>
<circle cx="26.3" cy="32.9" r="1.35" fill="#1c110c"/><circle cx="38.3" cy="32.9" r="1.35" fill="#1c110c"/>
<path d="M21.6 29.4l7.6-.8v1.7l-7.4.9z" fill="#1c1413"/><path d="M42.6 27.8l-7.6 1.3v1.6l7.5-1.2z" fill="#1c1413"/>
<path d="M28 42.4l4 .9 5.2-1.9-1.6 3-3.4 1z" fill="#5a2320"/><path d="M29.6 42.9l2.4.5 3.8-1.4-.7 1.2-3 .9z" fill="#efe8d6"/>
<path d="M20 28l1-5h22l1 5-3.5-2.2h-17z" fill="#2b1e1c"/>
<path d="M12.5 21 17 9.5 25 5h15l8 4.5L51.5 21 45 25.5H19z" fill="#8e9a9d"/><path d="M12.5 21 17 9.5 25 5h8l-5 20.5h-9z" fill="#b9c2c3"/>
<path d="M22 11h20l1.4 7.5H20.6z" fill="#1f2b31"/><path d="M23.4 12.2h8l-2.6 5.1h-6.2z" fill="#4b7f8a"/>
<path d="M45 6.9l3 1.7 3.5 12.4-3.2 2.2z" fill="#c2443a"/>
<circle cx="19" cy="25" r="2" fill="#d8dcd8"/><circle cx="19" cy="25" r=".8" fill="#3a4448"/><circle cx="45" cy="25" r="2" fill="#8f9997"/><circle cx="45" cy="25" r=".8" fill="#2a3236"/>
<path d="M22 51.5Q24 60 33 60.5" fill="none" stroke="#c2443a" stroke-width="2.6"/><path d="M42 51.5Q41 61 33 63" fill="none" stroke="#2b2a28" stroke-width="2.6"/>
<path d="M31 58l5.5 1-.6 3.4-5.4-1z" fill="#b88c3c"/>`;

/** Tomas Reyes, fisher: forty years of weather under a yellow sou'wester, a nose that has met every boom, a white
 *  moustache and beard, and a cord of trawl floats. */
const TOMAS = `
<rect width="64" height="64" fill="#6f9390"/><path d="M0 0h64L0 46z" fill="#87a9a4"/>
<path d="M6 64l5-11 13-5h16l13 5 5 11z" fill="#ddb446"/><path d="M33 48h7l13 5 5 11H33z" fill="#ab842b"/>
<path d="M22 48l10 9 10-9 2 4-12 11-12-11z" fill="#efcb68"/><path d="M32 57l10-9 2 4-12 11z" fill="#8f6d22"/>
<path d="M18.5 32 21 31v7l-2-1z" fill="#d3a07c"/><path d="M45.5 32 43 31v7l2-1z" fill="#9d6b4c"/>
<path d="M20.5 24h23l1.8 10-3.8 9L32 49l-9.5-6-3.8-9z" fill="#d3a07c"/>
<path d="M37 24h6.5l1.8 10-3.8 9L32 49l3.5-12z" fill="#ad7a58"/>
<path d="M21 36.5l5.5 1-3.5 3z" fill="#c9785a"/><path d="M43 36.5l-5 1 3 3z" fill="#9c5740"/>
<path d="M22.5 32.4q3.2-1.8 6.3.3-3 1.3-6.3-.3z" fill="#2b1c15"/><path d="M41.5 32.4q-3.2-1.8-6.3.3 3 1.3 6.3-.3z" fill="#2b1c15"/>
<path d="M20.8 35l2.3-1.2-2 2.7z" fill="#ad7a58"/>
<path d="M20.5 30.5 29.5 28v2.8l-8.5 1.6z" fill="#f3ede0"/><path d="M43.5 30.5 34.5 28v2.8l8.5 1.6z" fill="#d0c8b4"/>
<path d="M18.8 36l4.2 3.5 9 1.5 9-1.5 4.2-3.5-.8 9-5.4 7.5-7 3.5-7-3.5-5.4-7.5z" fill="#ede7da"/>
<path d="M32 41l9-1.5 4.2-3.5-.8 9-5.4 7.5-7 3.5z" fill="#c1b9a5"/>
<path d="M28.5 45.5h7l-1.2 2.2h-4.6z" fill="#5a2a22"/>
<path d="M32 40.5l-5.5-.5-5.5 4.5 7.5.5 3.5-1.2z" fill="#fbf7ec"/><path d="M32 40.5l5.5-.5 5.5 4.5-7.5.5-3.5-1.2z" fill="#d5cdb9"/>
<path d="M32 29.5l-4.6 9.5 4.6 2.6z" fill="#dc9874"/><path d="M32 29.5l4.8 9.5-4.8 2.6z" fill="#96573f"/>
<path d="M8.5 29.5 19 21h26l10.5 8.5-10.5-2.3H19z" fill="#b98f2e"/><path d="M8.5 29.5 19 21h13v6.2H19z" fill="#e6c055"/>
<path d="M18.5 23l2-11 6.5-5.5h10l6.5 5.5 2 11z" fill="#c79c35"/><path d="M18.5 23l2-11 6.5-5.5h6L30 23z" fill="#efcb68"/>
<path d="M18.7 23h26.6l-.5-3H19.2z" fill="#8a6720"/>
<path d="M13 52q8 9 22 10.5" fill="none" stroke="#6e6a58" stroke-width="1.4"/>
<circle cx="15.5" cy="55" r="3.5" fill="#d9733a"/><path d="M13 52.6a3.5 3.5 0 0 1 4.4-.6l-4 4.9a3.5 3.5 0 0 1-.4-4.3z" fill="#ee955f"/>
<circle cx="24" cy="60.5" r="3.5" fill="#5a9fbf"/><path d="M21.5 58.1a3.5 3.5 0 0 1 4.4-.6l-4 4.9a3.5 3.5 0 0 1-.4-4.3z" fill="#86c0d8"/>`;

/** Kai, lookout: a small orange tent with eyes. The life-raft canopy they were found under, cut into a hood, its
 *  reflective patch still on it, and the biggest binoculars in the Drift. */
const KAI = `
<rect width="64" height="64" fill="#7ea3ad"/><path d="M0 0h64L0 46z" fill="#9abbc1"/>
<path d="M8 64l6-13 10-6h16l10 6 6 13z" fill="#d9733a"/><path d="M33 45h7l10 6 6 13H33z" fill="#a4512a"/>
<path d="M32 3 19 15l-5.5 17L18 47l14 7 14-7 4.5-15L45 15z" fill="#d9733a"/>
<path d="M32 3l13 12 5.5 17L46 47l-14 7 5-24z" fill="#a4512a"/>
<path d="M32 3 19 15l-5.5 17 6-4L30 13z" fill="#ec935c"/>
<path d="M32 13l-9.5 8.5-3.5 12L23 44l9 5 9-5 4-10.5-3.5-12z" fill="#5a2c1a"/>
<path d="M32 18l-8 5-2.6 10.5L25 42l7 5 7-5 3.6-8.5L40 23z" fill="#c98f66"/>
<path d="M36 20.5l4 2.5 2.6 10.5L39 42l-7 5 2.5-11z" fill="#a06c49"/>
<path d="M23.5 27.5 25 21l7-5 7 5 1.5 6.5-4-3.5-2.5 3-3.5-3.5-3 4z" fill="#2a2220"/><path d="M25 21l7-5-3.5 7.5-1 4-4 0z" fill="#443733"/>
<path d="M23.3 33.3q3.5-3.9 6.8 0-3.3 2.7-6.8 0z" fill="#f4eede"/><path d="M40.7 33.3q-3.5-3.9-6.8 0 3.3 2.7 6.8 0z" fill="#d6ccb8"/>
<circle cx="27" cy="33" r="1.8" fill="#2b1c15"/><circle cx="37.2" cy="33" r="1.8" fill="#2b1c15"/><circle cx="26.4" cy="32.4" r=".6" fill="#f4eede"/><circle cx="36.6" cy="32.4" r=".6" fill="#f4eede"/>
<path d="M32 34l-1.9 4.6 1.9.9z" fill="#dba57d"/><path d="M32 34l2 4.6-2 .9z" fill="#855536"/>
<path d="M23.4 38l3.4.6-1.8 2.3z" fill="#cf7f5c"/>
<path d="M28.8 42q3.2 1.9 6.4-.2-1.2 2.4-3.2 2.4t-3.2-2.2z" fill="#7a3b33"/>
<path d="M39.5 9.9l5 4.6 1.7 5.2-5.7-4z" fill="#e8e6da"/><path d="M41.6 11.8l1.6 1.5 1.5 5.3-1.7-1.2z" fill="#b9bbb2"/>
<path d="M21 49q11 7 22 0" fill="none" stroke="#33302c" stroke-width="1.8"/>
<path d="M18 53h12v11H18z" fill="#3c464a"/><path d="M34 53h12v11H34z" fill="#2a3236"/><path d="M29 55.5h6V62h-6z" fill="#59656a"/>
<circle cx="24" cy="58.5" r="4.9" fill="#7fb9c4"/><circle cx="40" cy="58.5" r="4.9" fill="#55919d"/>
<path d="M20.5 58a4 4 0 0 1 4-3.7l-3 6a4 4 0 0 1-1-2.3z" fill="#d6edea"/><path d="M36.5 58a4 4 0 0 1 4-3.7l-3 6a4 4 0 0 1-1-2.3z" fill="#a9d3d6"/>`;

/** Mara Okonkwo, navigator: the tallest on deck and she knows it. A white rig hard hat with a blue stripe and a lamp,
 *  brass at her ears, a coat of laminated charts and the rolled ones over one shoulder. */
const MARA = `
<rect width="64" height="64" fill="#a98f5e"/><path d="M0 0h64L0 46z" fill="#c0a873"/>
<path d="M45 64 49 33l5 .7L50.5 64z" fill="#efe7d2"/><path d="M51 64l4.5-26 4.5 1L56 64z" fill="#cbc0a3"/><path d="M49 33l5 .7-.3 2.4-5-.7z" fill="#8db7c6"/><path d="M55.5 38l4.5 1-.4 2.2-4.5-1z" fill="#c2443a"/>
<path d="M9 64l5-10 11-5h14l10 5 4 10z" fill="#8db7c6"/><path d="M33 49h6l10 5 4 10H33z" fill="#5f899c"/>
<path d="M14 58l9-3M12 61.5l12-4M40 54l8 3.5M41 58l9 3" stroke="#efe7d2" stroke-width=".8" fill="none"/>
<path d="M28 42h8v9l-4 4-4-4z" fill="#452b1f"/>
<path d="M19.5 53l3-9.5L32 56l9.5-12.5 3 9.5L32 64z" fill="#a9ccd8"/><path d="M32 56l9.5-12.5 3 9.5L32 64z" fill="#4d7587"/>
<path d="M22 28.5l-1.8-.4.3 6 2 .8z" fill="#5e3d2d"/><path d="M42 28.5l1.8-.4-.3 6-2 .8z" fill="#3b251b"/>
<path d="M22 21h20l1 11-3.5 10L32 49l-7.5-7L21 32z" fill="#6b4735"/>
<path d="M37 21h5l1 11-3.5 10L32 49l3-13z" fill="#472d21"/>
<path d="M22.8 35.5l4.4 1.3-2.2 4z" fill="#845a44"/>
<path d="M32 28.5l-2.8 8.7 2.8 1.4z" fill="#7d533e"/><path d="M32 28.5l3.2 8.7-3.2 1.4z" fill="#36211a"/>
<path d="M23.3 31.7q3.2-1.6 6.2.4-3 1.6-6.2-.4z" fill="#efe6d4"/><path d="M40.7 31.7q-3.2-1.6-6.2.4 3 1.6 6.2-.4z" fill="#c8bca6"/>
<circle cx="26.7" cy="31.9" r="1.2" fill="#120b08"/><circle cx="37.3" cy="31.9" r="1.2" fill="#120b08"/>
<path d="M23 31.8q3.3-2.5 6.7.2l-.2-1.5q-3-1.8-6.5-.2z" fill="#4a3024"/><path d="M41 31.8q-3.3-2.5-6.7.2l.2-1.5q3-1.8 6.5-.2z" fill="#2f1d15"/>
<path d="M22.5 28.6l6.8-1 .1 1.2-6.9 1z" fill="#1c1414"/><path d="M41.5 28.6l-6.8-1-.1 1.2 6.9 1z" fill="#1c1414"/>
<path d="M28 42l4-1 4 1-1.6 2.3h-4.8z" fill="#8e3f38"/><path d="M28 42h8l-.4.5h-7.2z" fill="#4c1c1a"/>
<circle cx="21" cy="37" r="1.9" fill="none" stroke="#d9b45a" stroke-width="1.1"/><circle cx="43" cy="37" r="1.9" fill="none" stroke="#a07c30" stroke-width="1.1"/>
<path d="M21 27l.5-5h21l.5 5-3-2.5H24z" fill="#221a19"/>
<path d="M15 23.5 20 20h24l5 3.5-5 1.3H20z" fill="#b5b9b3"/><path d="M15 23.5 20 20h12v4.8H20z" fill="#e3e4dc"/>
<path d="M18.5 21l1.5-10 6.5-6h11L44 11l1.5 10z" fill="#c9ccc4"/><path d="M18.5 21l1.5-10 6.5-6h6.5L30 21z" fill="#f3f2ea"/>
<path d="M18.7 20.5h26.6l-.4-3H19.2z" fill="#4c86a3"/>
<path d="M29 4.5h6l1 10h-8z" fill="#dcded6"/><path d="M28 9.5h8v6h-8z" fill="#3a4448"/><circle cx="32" cy="12.5" r="2.2" fill="#f3dc92"/>`;

/** Bram Steele, salvager: the biggest man in the Drift and the gentlest. A copper corselet with its bolts, dive
 *  goggles shoved up on a bald head, a dark beard, and one of his extinguishers over the shoulder. */
const BRAM = `
<rect width="64" height="64" fill="#6d8790"/><path d="M0 0h64L0 46z" fill="#849ea6"/>
<path d="M48 27h7l2 3v20H46V30z" fill="#c2443a"/><path d="M53 27h2l2 3v20h-4z" fill="#8c2d27"/><path d="M48.5 22h5v5h-5z" fill="#33302c"/><path d="M46 35h11v5H46z" fill="#e6dfcc"/>
<path d="M2 64l3-13 14-6h26l14 6 3 13z" fill="#b0714a"/><path d="M33 45h12l14 6 3 13H33z" fill="#7a482f"/>
<path d="M11 57l6-10 15-3 15 3 6 10-10 5H21z" fill="#d08a4a"/><path d="M32 44l15 3 6 10-10 5H32z" fill="#96592f"/><path d="M11 57l6-10 5-1-3 14z" fill="#e8ae72"/>
<circle cx="17" cy="56" r="1.7" fill="#f0d3a0"/><circle cx="25" cy="59.5" r="1.7" fill="#f0d3a0"/><circle cx="39" cy="59.5" r="1.7" fill="#c79a63"/><circle cx="47" cy="56" r="1.7" fill="#c79a63"/>
<path d="M15 28.5 18.5 28v8.5l-3-1.5z" fill="#dda67e"/><path d="M49 28.5 45.5 28v8.5l3-1.5z" fill="#a26f4e"/>
<path d="M18 22l3-9 7-4.5h8l7 4.5 3 9 1 14-5 10-10 5-10-5-5-10z" fill="#dda67e"/>
<path d="M36 8.5l7 4.5 3 9 1 14-5 10-10 5 4-16z" fill="#b07c58"/>
<path d="M19 34l5.5 1.5-4 3.5z" fill="#cc7f60"/>
<path d="M32 29l-4.6 8.2 4.6 2z" fill="#e6b48f"/><path d="M32 29l4.8 8.2-4.8 2z" fill="#935f41"/>
<path d="M22 31.2q3.4-1.7 6.4.5-3.2 1.5-6.4-.5z" fill="#f1ecdc"/><path d="M42 31.2q-3.4-1.7-6.4.5 3.2 1.5 6.4-.5z" fill="#cdc3ad"/>
<circle cx="25.6" cy="31.4" r="1.3" fill="#2b1c15"/><circle cx="38.4" cy="31.4" r="1.3" fill="#2b1c15"/>
<path d="M20.5 28.8l8.5-1.7.3 2.4-8.5 1z" fill="#3b332f"/><path d="M43.5 28.8l-8.5-1.7-.3 2.4 8.5 1z" fill="#2b2421"/>
<path d="M17.3 34l5.2 4 9.5 1.5 9.5-1.5 5.2-4 .3 6-5.5 9.5L32 54l-9.5-4.5L17 40z" fill="#4e433d"/>
<path d="M32 39.5l9.5-1.5 5.2-4 .3 6-5.5 9.5L32 54z" fill="#332b27"/>
<path d="M32 38.5l-7 1.2-3 3.8 10-1.2z" fill="#6a5c53"/><path d="M32 38.5l7 1.2 3 3.8-10-1.2z" fill="#483d37"/>
<path d="M28 43.3q4 2.5 8 0-1.2 2.6-4 2.6t-4-2.6z" fill="#7a3b33"/>
<path d="M17.5 23.5l.8-4.2h27.4l.8 4.2z" fill="#33302c"/>
<circle cx="25" cy="19.5" r="5.6" fill="#d08a4a"/><circle cx="39" cy="19.5" r="5.6" fill="#96592f"/><path d="M30 18.3h4v2.4h-4z" fill="#a5673a"/>
<circle cx="25" cy="19.5" r="3.8" fill="#9cc3cb"/><circle cx="39" cy="19.5" r="3.8" fill="#6f9ca6"/>
<path d="M22 19a3 3 0 0 1 3.2-2.7L22.9 21a3 3 0 0 1-.9-2z" fill="#e0f0ee"/><path d="M36 19a3 3 0 0 1 3.2-2.7L36.9 21a3 3 0 0 1-.9-2z" fill="#b5d3d6"/>`;

/** Ines Ferro, defender: hair cropped white, a scar she won't discuss, kerb rubber on her shoulders with the
 *  cat's-eyes still in it, and a NO ENTRY sign for a shield. The armour was Rustfang's; the paint is hers. */
const INES = `
<rect width="64" height="64" fill="#8c8f80"/><path d="M0 0h64L0 46z" fill="#a4a793"/>
<path d="M8 64l5-11 12-5h14l12 5 5 11z" fill="#59686f"/><path d="M33 48h6l12 5 5 11H33z" fill="#3e4a50"/>
<path d="M27 42h10v8l-5 5-5-5z" fill="#8a5739"/>
<path d="M24 47.5l8 4.5 8-4.5 1.5 4.5-9.5 5.5-9.5-5.5z" fill="#d9b64a"/><path d="M32 52l8-4.5 1.5 4.5-9.5 5.5z" fill="#a48530"/>
<path d="M44 52l10-1 6 6v7H45z" fill="#2b3236"/><path d="M44 52l10-1 3 3-12 2z" fill="#4a555a"/><circle cx="51" cy="56.5" r="1.9" fill="#f1c24a"/><circle cx="50.5" cy="56" r=".7" fill="#fff3c4"/>
<path d="M20.5 29.5l-2-.4.3 6 2.2.8z" fill="#b67c55"/><path d="M43.5 29.5l2-.4-.3 6-2.2.8z" fill="#7d4f34"/>
<path d="M20.5 21h23l1.3 12-3.8 10L32 48.5 23 43l-3.8-10z" fill="#bd845c"/>
<path d="M37 21h6.5l1.3 12-3.8 10L32 48.5l3.3-13z" fill="#8f5d3e"/>
<path d="M22 36l5 1.5-3 4z" fill="#cf9a72"/>
<path d="M32 29.5l-3 8.3 3 1.4z" fill="#cf9a72"/><path d="M32 29.5l3.3 8.3-3.3 1.4z" fill="#6e432b"/>
<path d="M22.8 32q3.2-1.2 6.3.5-3 1.2-6.3-.5z" fill="#f1ecdc"/><path d="M41.2 32q-3.2-1.2-6.3.5 3 1.2 6.3-.5z" fill="#cdc3ad"/>
<circle cx="26.5" cy="32.2" r="1.1" fill="#1c110c"/><circle cx="37.5" cy="32.2" r="1.1" fill="#1c110c"/>
<path d="M21.5 28l8.3 2v1.9l-8.1-1.7z" fill="#4a3528"/><path d="M42.5 28l-8.3 2v1.9l8.1-1.7z" fill="#36261c"/>
<path d="M24 25.5l1.2-.2 1.5 13-1.1.2z" fill="#e6c0a2"/>
<path d="M28 42.5l8-.5-.6 1.3-7 .3z" fill="#6b3029"/>
<path d="M19.5 30 19 21l3-8h20l3 8-.5 9-2-6.5H21.5z" fill="#8a7358"/><path d="M44.5 30l.5-9-3-8h-5l5 10.5z" fill="#655340"/>
<path d="M18.5 21 21 11.5l3-3.5 1.5 2.5L29 5.5l2 3.5 4-4 1.5 4 4-2 .5 4L45.5 21l-6-3H25z" fill="#d6cba8"/><path d="M18.5 21 21 11.5l3-3.5 1.5 2.5L29 5.5l2 3.5-3 9h-3z" fill="#f5eed8"/>
<circle cx="13" cy="56" r="13" fill="#d8d2c2"/><circle cx="13" cy="56" r="11.6" fill="#b93a30"/><path d="M4.8 47.8A11.6 11.6 0 0 1 20 46.8L9 67z" fill="#cf5145"/><path d="M4.5 53.3h17v5.4h-17z" fill="#ece5d5"/><path d="M17 53.3h4.5v5.4H15z" fill="#c4bca9"/>`;


// Captain Sunday: a stovepipe hat with a hubcap for a brim, one lamp for an eye, and very good manners
const SUNDAY = `<path d="M0 0h64v64H0z" fill="#8c9a98"/><path d="M64 14v50H0V44z" fill="#75827f"/>
<path d="M8 64c1-9 8-13 15-14l9 4 9-4c7 1 14 5 15 14z" fill="#33363d"/><path d="M41 50c7 1 14 5 15 14H44z" fill="#24262b"/>
<path d="M17 52l6-8 6 10-5 10h-5z" fill="#454a53"/><path d="M47 52l-6-8-6 10 5 10h5z" fill="#2b2e34"/><path d="M18.5 51l4.5-7 2 3.4-4.6 7z" fill="#a83a32"/><path d="M45.5 51 41 44l-2 3.4 4.6 7z" fill="#7d2822"/>
<path d="M27 47h10l-1.4 8L32 64l-3.6-9z" fill="#ece5d5"/><path d="M30.4 49h3.4l1 9-2.8 5-2.6-5z" fill="#c2443a"/><path d="M29.8 51.6h4.8v2h-4.8z" fill="#bfc6c9"/>
<path d="M22.5 25h19l.8 10-3.4 8.4-5 4h-4l-5-4L21.600 35z" fill="#c99a78"/><path d="M34 25h7.500l.8 10-3.400 8.400-4.900 4z" fill="#a87a5c"/>
<path d="M22.6 27l-1.600 5 .6 8 3.600 4.600.6-5.600-1.200-5z" fill="#f1ecdf"/><path d="M41.400 27l1.600 5-.6 8-3.600 4.600-.6-5.600 1.200-5z" fill="#cfc8b8"/>
<path d="M30.600 30h2.600l1.400 6.500-2.600 1.500-2.600-1.300z" fill="#b98866"/>
<path d="M23.800 28.600l5.800 1v1.500l-5.700-.9z" fill="#e9e3d5"/><path d="M24.500 32c1.500-1 3.500-1 4.700.2-1.400 1-3.300 1-4.700-.2z" fill="#f4efe2"/><circle cx="27" cy="32" r=".95" fill="#1c110c"/>
<circle cx="37.300" cy="31.800" r="6" fill="#6f777c"/><circle cx="37.300" cy="31.800" r="4.900" fill="#c9cfd1"/><circle cx="37.300" cy="31.800" r="4" fill="#ffe9a8"/><path d="M34 29.600a4 4 0 0 1 5.400-1.300l-4.700 6.300a4 4 0 0 1-.7-5z" fill="#fffbe6"/>
<path d="M43 30.500l2-.6v1.600l-2 .5zM31.400 31.300l-9.700-2.500.2-1.300 9.900 2.600z" fill="#3a2c22"/>
<path d="M32 38.200c-2.600-1.300-5.500-.6-7.300 1.300-1.200 1.300-2.700 1.300-3.800.2.2 2.500 2.300 3.700 4.600 3.200 2.600-.4 4.700-1.300 6.500-3 1.800 1.700 3.900 2.600 6.500 3 2.300.5 4.400-.7 4.600-3.200-1.100 1.100-2.600 1.100-3.800-.2-1.800-1.900-4.700-2.600-7.300-1.300z" fill="#f4efe2"/>
<path d="M29.500 43.600c1.600.9 3.600.9 5 0l-.6 1.500h-3.700z" fill="#6b3029"/>
<path d="M22.500 3h19l-1 19.500h-17z" fill="#454a53"/><path d="M34 3h7.500l-1 19.500H34z" fill="#2b2e34"/><path d="M22.500 3h19l-.1 1.600H22.600zM23 11.300h18.100l-.1 1.100H23z" fill="#5d646e"/>
<path d="M23.300 17.200h17.400l-.3 5H23.600z" fill="#c2443a"/><path d="M34 17.200h6.700l-.3 5H34z" fill="#8f2f28"/><path d="M27 6.500l3.500.6-.5 3-3.400-.4z" fill="#a5573a"/>
<ellipse cx="32" cy="23.800" rx="17" ry="3.300" fill="#8d9599"/><ellipse cx="32" cy="23.200" rx="17" ry="2.900" fill="#c9cfd1"/><path d="M15.500 22.600c4-2 11-2.500 16.500-2.300-5 .7-9 2-11 4.700-3-.6-5-1.300-5.500-2.400z" fill="#eef1f0"/><path d="M23.500 21.500h17v1.900c-5 1.100-12 1.100-17 0z" fill="#8f2f28"/>`;

const PORTRAITS = { sunday: SUNDAY, pip: PIP, marlo: MARLO, wren: WREN, odessa: ODESSA, sal: SAL, nori: NORI, dace: DACE, vik: VIK, juno: JUNO, tomas: TOMAS, kai: KAI, mara: MARA, bram: BRAM, ines: INES };

export type PortraitId = keyof typeof PORTRAITS;

/** A character's portrait, to sit inside a ring. Decorative: the card names them. */
export function portraitSVG(id: PortraitId): string {
  return `<svg class="portrait" viewBox="7 5 50 50" aria-hidden="true">${PORTRAITS[id]}</svg>`;
}
