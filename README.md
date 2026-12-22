# Snowballs in Lasnamäe

## ▶ [Play it in your browser](https://valerykurchev-bit.github.io/lasnamae-snowballs/)

**https://valerykurchev-bit.github.io/lasnamae-snowballs/** · no install, works on desktop and phones · share the link and everyone who opens it plays in the same yard.

[![Snowballs in Lasnamäe: the start yard at night, with a snowman, the TV tower and an icicle rifle](screenshot.jpg)](https://valerykurchev-bit.github.io/lasnamae-snowballs/)

A first-person snowball fight in a Tallinn panel-block courtyard, 30 December 1993. Inspired by "Снежки на Школьной" by SRTNK.

Hit each of the four kids three times before you run out of snowballs. Watch out for grandma. The kids fight back — and pelt the dogs and gulls too — and every so often run off to slide down the snow hill on their plastic ledyankas.

WASD move · Shift run · Space jump · Mouse look · Click throw/fire · 1–9 or mouse wheel switch weapon · right mouse zoom (scoped weapons) · **E use**: sit on a swing (W to swing higher), climb up and go down a slide, ride the carousel (W to push), climb a dome, get into a parked car and drive it (W/S, A/D, Space handbrake, H horn), kick the ball · V voice · B music · Q graphics quality · Esc pause. Touch controls on phones.

The yard opens onto a walkable piece of Lasnamäe — with the Laagna tee canal (the highway sunk into a limestone trench) crossed by bridges, cars and the Ikarus driving the streets, grown-ups walking between stairwells, the shop and the bus stop — more 5-, 9- and 16-storey blocks around new courtyards, Mustakivi tee with a bus stop, a south street with a TOIDUKAUBAD grocery pavilion, parked cars, birches and a second playground. Kids build snowmen together — rolling the balls side by side, heaving them up and decorating as a gang (knock the heads off with a good throw).

What's in the yard: a huge New Year tree in the middle (baubles, tinsel, twinkling fairy lights, a glowing star and presents underneath); 9-storey panel blocks with balconies, roof antennas and New Year garlands in the windows; a decorated spruce; birches; a dozen Žiguli and Moskvich cars (one snowed in, several stacked on top of each other); a slide, swings, dome climber, carousel and fly-agaric sandbox; a carpet on the beating frame; garages with icicles; a kiosk; twenty yard dogs of seven breeds who sniff around, follow you, chase the football, lift a leg on trees and lamp posts (yellow snow) and leave the odd steaming pile — watch your step. Herring gulls circle overhead, perch on lamps and garage roofs, and poop — sometimes on you. Now and then a grandma opens her window and tips the rubbish bucket into the yard, and every gull (and a few dogs) goes berserk over it. Beyond the blocks: the TV tower, an Ikarus bus on Mustakivi tee, the Old Town skyline (Toompea, Pikk Hermann with the flag, St Olaf's, Hotel Viru) and fireworks.

Everything (models, textures, sound, music) is generated in code. Built with [three.js](https://threejs.org) (MIT), bundled as `three.module.min.js`.

The walkable area is roughly 380 × 380 m: ring roads (Läänemere tee, Tähesaju tee, Paekaare, Kivila, Ümera, Kärberi), ~60 more panel blocks, the Lasnamäe klint with the lower city and the Old Town below, Pae park's frozen quarry pond, a boiler house with a striped chimney, steam and above-ground heating mains, a shopping centre and a garage co-op. High-quality mode adds bloom, light cones and contact shadows.

**Weapons & pickups:** 50 toy-and-winter weapons lie around the district (slingshots, snow blasters and SMGs, icicle rifles and scoped snipers, shovel shotguns, snow cannons and firework launchers, ice bombs, water pistols and super soakers, paintball, foam darts, bows and crossbows, bouncy-ball and ping-pong guns, a pea shooter, tomato, confetti, herring and pirukas launchers, a snow minigun…), plus health packs, long-jump boots and fast-feet powerups. Players have 100 HP; get snowed under and you respawn in the yard, and your knock-outs are counted on the scoreboard. NPCs just get splatted.

**Physics:** blasts throw cars (and you: rocket jumps) through the air; they tumble, bounce off walls and each other, and land on their wheels or their roof. Ram parked cars and traffic and they go flying, heavy shots rock cars on their springs, bouncy shots ricochet off walls and car bodies, and darts, arrows, bolts and icicles stay stuck where they hit. 32 big icy snow ramps with red flags: one in the start yard behind the swings, the rest scattered off the roads, and every few a huge one with yellow flags: hit one at speed to jump the car (Shift hops it anywhere). Drive off the klint for a long fall.

**Stunt tracks:** 4 loop-the-loops (hit the orange-chevron boost pad in front to make it round, or fall off the top) and 3 plywood half-pipes (drive across into the walls to launch out of the lip, turn round in the air and drop back in), with TV-style cameras while you're on them.

**Destruction:** shoot the district to bits. Trees topple away from the shots (or when you drive into them), parked cars and traffic smoke, burn out and blow up, setting off the cars next to them (cars stacked on a car you blow up come crashing down), and panel blocks — and every other building: garages, kiosk, grocery, bus shelter, boiler house, shopping centre — get scorched and shed concrete until they collapse into the ground in a cloud of dust, leaving a smoking pile of rubble. Bring down the boiler-house chimney or the TV tower and it topples over, crushing whatever it lands on. Fences and railings break section by section (or when you drive through them), the Laagna canal's retaining walls can be blown out 10 m at a time, and the four bridges can be dropped into the canal, taking anyone and any car on them down too (traffic then stops at the gap). Explosives do the most damage; snowballs don't break anything, so grab a weapon. Destruction is shared: everyone in the session sees the same ruins (and the same burnt-out traffic, where it landed), including people who join later.

**Multiplayer:** everyone who opens the link joins the same yard and sees each other (name tags, snowball fights). Game messages go two ways at once: through public MQTT brokers (EMQX and HiveMQ) over secure WebSockets, which works from almost any network, and directly peer-to-peer over WebRTC via [Trystero](https://github.com/dmotz/trystero) when the networks allow it. Voice chat needs the direct link. Press **V** (or tap 🎙) for proximity voice chat — voices come from the other players and fade with distance; the mic is off until you turn it on. Add `?room=anything` to the link for a private yard. The NPC world is simulated separately on each player's machine.

The streets carry ~32 period-typical car shapes (Žiguli, Samara, Moskvich, Volga, Zaporozhets, Niva, UAZ, RAF minibus, Škoda, Golf, Polo, Passat, BMW 3 and 5, Mercedes saloon and G, Audi, Volvo, Saab, Opel, Ford Sierra and Escort, Peugeot, Fiat Uno, Toyota, Nissan, Honda, Land Cruiser, Hilux, Pajero, VW bus — and a few anachronistic Teslas), playgrounds with kids sit between the blocks, and lots of pedestrians walk around.

Run locally: `python3 -m http.server` and open http://localhost:8000

**Releasing:** run `python3 stamp.py` before committing, so every file gets a fresh `?v=` and browsers never mix old and new files.
