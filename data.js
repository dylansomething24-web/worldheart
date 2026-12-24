// Energy game: every resource, part and machine. This file is the master list; the page and the vault note are made from it.
// All numbers are first drafts. Row: name | stage | made at | recipe | makes | what it is | stats (label:amount:unit; ...) 
const STAGES=['','First world','First moon','Nearby worlds','Far worlds','Late game','New galaxies'];
const TIERS=[['Basic',1],['Improved',4],['Advanced',7],['Master',10]];
const COST_X=[1,1,2,2,3,4,4,5,6,8], OUT_X=[1,1.3,1.6,2.2,2.8,3.5,5,6.5,8,12], TIER_N=[0,0,0,2,3,4,2,3,5,3];
const DATA={
Resources:`
Stone|1|Dig: anywhere|||The first thing you pick up. Good for building when you have nothing.
Iron ore|1|Dig: hills|||Rusty rock. Most early machines start here.
Copper ore|1|Dig: canyons|||Carries power once it's wire. Polished, it makes a mirror.
Sand|1|Dig: flat land|||Melts into glass.
Coal|1|Dig: dark seams|||Black rock that burns. For batteries first, then fuel once the air is back.
Ice|2|Dig: shadowed craters|||Gives water and oxygen.
Aluminum ore|2|Dig: pale plains|||Light metal for things that move.
Quartz|2|Dig: crystal caves|||Clean crystal for better chips and sensors.
Titanium ore|2|Dig: deep craters|||Strong and light. Needs a better drill.
Nickel ore|3|Dig: metal asteroids|||Mixed with iron, it makes magnets.
Lithium|3|Dig: salt flats|||Holds far more charge than coal.
Sulfur|3|Dig: volcano edges|||Yellow, smelly, and good for explosives.
Basalt|3|Dig: lava fields|||Rock that has already survived the heat.
Hydrogen|3|Skim: gas planets|||Light gas that burns as fuel.
Helium|3|Skim: gas planets|||Keeps the strongest magnets cold.
Fiber|3|Gather: living worlds|||Plant material for cloth, seals and compost.
Seeds|3|Gather: living worlds|||Life you can carry to a dead world.
Growing metal|4|Harvest: it grows back|||Metal that grows like a plant. Cut too much and it stops.
Burning ice|4|Dig: black glaciers|||Frozen solid and on fire at the same time.
Humming crystal|4|Dig: singing canyons|||Hums louder the more power is near it.
Dark glass|5|Gather: around dead stars|||Sand melted by a dying star. Light goes in and doesn't come out.
Core ember|5|Drain: planet cores|||A piece of a planet's heart. Taking it kills the planet.
Falling stone|6|Catch: flipped-gravity worlds|||It falls up. Tie it down.
Wild charge|6|Catch: overload galaxy|||Power that builds up by itself and never sits still.`,
Parts:`
Brick|1|Hands|2 Stone|1|Shaped stone.
Iron bar|1|Sun forge|2 Iron ore|1|Clean iron.
Copper bar|1|Sun forge|2 Copper ore|1|Clean copper.
Glass|1|Sun forge|2 Sand|1|Clear and breakable.
Plate|1|Workbench|1 Iron bar|1|Flat iron for shells and panels.
Gear|1|Workbench|1 Iron bar|1|Anything that turns needs these.
Wire|1|Workbench|1 Copper bar|2|Carries power.
Chip|1|Workbench|1 Glass, 2 Wire|1|A tiny brain.
Battery|1|Workbench|1 Plate, 2 Wire, 2 Coal|1|Stored power. Nearly everything runs on these.
Motor|1|Workbench|2 Gear, 3 Wire, 1 Plate|1|Turns power into movement.
Frame|1|Workbench|2 Plate, 2 Iron bar|1|The skeleton of a machine.
Steel bar|2|Smelter|2 Iron bar, 2 Coal|1|Harder than iron.
Aluminum bar|2|Smelter|2 Aluminum ore|1|Light metal.
Titanium bar|2|Smelter|3 Titanium ore, 1 Coal|1|Light and very strong.
Wafer|2|Workshop|2 Quartz, 1 Glass|1|A clean slice of crystal for real computing.
Bearing|2|Workshop|1 Steel bar, 1 Gear|1|Lets heavy things move smoothly.
Pipe|2|Workshop|1 Aluminum bar|2|Moves water and gas.
Pump|2|Workshop|2 Pipe, 1 Motor|1|Pushes water and gas around.
Circuit board|2|Workshop|2 Chip, 1 Wafer, 2 Wire|1|A bigger brain.
Sensor|2|Workshop|1 Circuit board, 2 Quartz|1|Lets a machine see or listen.
Oxygen tank|2|Workshop|4 Ice, 1 Pipe|1|Air, saved for later.
Water tank|2|Workshop|3 Ice, 1 Aluminum bar|1|Melted ice, ready to use.
Rocket fuel|2|Fuel maker|2 Ice|1|Ice split apart with a lot of power. It gets a ship off the ground.
Lithium cell|3|Workshop|2 Lithium, 1 Battery, 1 Aluminum bar|1|A battery that holds much more.
Magnet|3|Workshop|2 Nickel ore, 2 Iron bar, 3 Wire|1|Strong enough to lift a machine.
Cold magnet|3|Factory|2 Magnet, 3 Helium, 1 Pipe|1|A magnet kept so cold it wastes nothing.
Heat shell|3|Factory|4 Basalt, 1 Titanium bar|1|Survives lava and landing fire.
Fuel can|3|Factory|3 Hydrogen, 1 Aluminum bar|1|Gets a ship off the ground.
Seal|3|Factory|2 Fiber, 1 Sulfur|2|Keeps air in and dust out.
Processor|3|Factory|2 Circuit board, 1 Wafer, 1 Copper bar|1|A brain that plans ahead.
Compost|3|Compost pile|4 Fiber|2|Rebuilds soil, or burns for power.
Living plate|4|Factory|3 Growing metal, 1 Titanium bar|1|Armor that heals itself.
Frostfire core|4|Factory|3 Burning ice, 1 Heat shell|1|Heat and cold trapped together, pushing against each other.
Resonator|4|Factory|2 Humming crystal, 1 Magnet|1|Hums in tune with power and makes it stronger.
Thinking core|4|Mind forge|2 Processor, 1 Resonator, 1 Lithium cell|1|A machine mind that makes its own small choices.
Storm bottle|5|Mind forge|2 Dark glass, 1 Resonator, 2 Lithium cell|1|A whole thunderstorm behind glass.
Star glass|5|Mind forge|3 Dark glass, 1 Frostfire core|1|The only thing that can hold a star.
Core cage|5|Mind forge|2 Star glass, 2 Cold magnet, 2 Living plate|1|Holds a core ember without melting.
Gravity hook|6|Mind forge|3 Falling stone, 1 Cold magnet, 1 Thinking core|1|Grabs onto gravity whichever way it points.
Surge plug|6|Mind forge|3 Wild charge, 1 Resonator, 1 Star glass|1|Eats extra power before it explodes.`,
'Work stations':`
Workbench|1|Hands|6 Brick|1|A stone table. You make your first parts here, one at a time.|Makes:12:parts a minute
Sun forge|1|Hands|6 Brick, 4 Copper ore|1|There's no air to burn anything, so polished copper mirrors melt your ore with sunlight.|Melts:12:bars a minute;Holds:20:ore
Smelter|2|Workbench|10 Brick, 4 Frame, 2 Motor, 2 Battery|1|Runs on batteries, day or night, and mixes metals.|Melts:30:bars a minute;Holds:120:ore
Workshop|1|Workbench|3 Frame, 2 Motor, 2 Chip, 6 Brick|1|Makes parts by itself. Tell it what to make and how many.|Makes:20:parts a minute;Holds:50:parts
Fuel maker|2|Workshop|4 Steel bar, 3 Pump, 2 Pipe, 1 Battery|1|Splits ice into rocket fuel. It's always hungry for power.|Makes:4:fuel a minute
Factory|3|Workshop|6 Steel bar, 4 Motor, 2 Circuit board, 2 Pump|1|Big, loud and fast. Makes the harder parts.|Makes:40:parts a minute;Holds:150:parts
Mind forge|4|Factory|6 Living plate, 4 Processor, 2 Resonator, 2 Frostfire core|1|Makes parts that shouldn't be possible.|Makes:2:parts a minute;Holds:40:parts`,
Mining:`
Miner|1|Workbench|2 Frame, 2 Motor, 1 Battery|1|Digs whatever is near it. When it fills up, it stops.|Digs:10:ore a minute;Holds:50:ore;Reach:2:tiles
Ice cutter|2|Workshop|2 Steel bar, 2 Motor, 1 Battery|1|Saws ice out of dark craters.|Cuts:8:ice a minute;Holds:40:ice
Deep miner|3|Factory|4 Titanium bar, 3 Motor, 2 Bearing, 1 Sensor|1|Reaches what a normal miner can't.|Digs:25:ore a minute;Holds:200:ore;Reach:4:tiles
Gas skimmer|3|Factory|3 Aluminum bar, 2 Pump, 2 Seal, 1 Lithium cell|1|Drinks from the clouds of a gas planet.|Skims:15:gas a minute;Holds:120:gas
Metal garden|4|Factory|2 Living plate, 2 Water tank, 1 Sensor|1|Grows metal in rows and only cuts what can grow back.|Grows:6:metal a minute;Holds:60:metal
Mining bomb|6|Factory|4 Sulfur, 2 Steel bar, 1 Chip|2|Drop it from the ring. The planet breaks and the pieces fall up.|Breaks:80:ore a blast
Resource funnel|6|Mind forge|4 Cold magnet, 2 Gravity hook, 6 Titanium bar|1|Catches everything falling out of a flipped planet.|Catches:60:pieces a minute;Holds:500:pieces`,
Power:`
Solar panel|1|Workbench|2 Glass, 2 Wire, 1 Plate|1|Slow, steady power anywhere with sun.|Makes:4:charge a minute;Holds:20:charge
Coal generator|1|Workshop|2 Frame, 4 Brick, 3 Wire|1|Only burns once the air is back.|Makes:18:charge a minute;Burns:1:coal a minute
Wind turbine|1|Workshop|2 Frame, 1 Motor, 4 Plate|1|Useless on a dead world. Once there's air, there's wind.|Makes:12:charge a minute;Holds:40:charge
Water mill|1|Workshop|2 Frame, 1 Motor, 8 Brick|1|Needs moving water, so heal the world first.|Makes:20:charge a minute;Holds:40:charge
Sealed generator|2|Workshop|3 Steel bar, 2 Oxygen tank, 2 Pipe, 1 Frame|1|Burns coal with no air outside, using oxygen from ice.|Makes:25:charge a minute;Holds:80:charge
Compost generator|3|Factory|2 Steel bar, 2 Pump, 1 Seal, 1 Motor|1|Turns compost from your farms into power that never runs out.|Makes:30:charge a minute;Holds:100:charge
Volcano tap|3|Factory|6 Heat shell, 3 Pump, 4 Pipe|1|Reaches into lava and lets the heat do the work.|Makes:60:charge a minute;Holds:150:charge
Lightning tower|3|Factory|4 Steel bar, 3 Magnet, 2 Lithium cell|1|Nothing for hours, then a huge hit. Have batteries ready.|Catches:400:charge a strike;Holds:800:charge
Magnet generator|4|Factory|4 Cold magnet, 2 Bearing, 3 Living plate|1|Spins forever once you get it started.|Makes:140:charge a minute;Holds:400:charge
Frostfire engine|4|Mind forge|3 Frostfire core, 2 Pump, 2 Living plate|1|Runs on ice that burns.|Makes:220:charge a minute;Holds:500:charge
Quantum atom splicer|5|Mind forge|4 Storm bottle, 2 Star glass, 4 Thinking core, 4 Cold magnet|1|Cuts atoms and sews them back wrong. The difference is power.|Makes:900:charge a minute;Holds:3000:charge
Core drainer|5|Mind forge|3 Core cage, 6 Titanium bar, 4 Pump, 2 Thinking core|1|Pulls the heart out of a planet or moon. There's no undoing it.|Makes:2500:charge a minute;Drains:1:core ember an hour`,
Storage:`
Warehouse|1|Workbench|3 Frame, 10 Brick|1|Everything goes through here before it goes anywhere else.|Holds:200:items
Machine warehouse|1|Workbench|3 Frame, 6 Plate|1|Keeps the machines and robots you aren't using, just as you left them.|Fits:4:machines
Battery warehouse|1|Workbench|2 Frame, 4 Battery, 4 Wire|1|Holds power until it's sent out. Drained batteries come back to refill.|Holds:300:charge
Charging station|1|Workbench|1 Frame, 1 Battery, 3 Wire|1|Robots come here when they run low.|Charges:20:charge a minute;Fits:1:robots
Tank farm|3|Workshop|4 Aluminum bar, 4 Pipe, 1 Pump|1|Holds water and gas.|Holds:500:units
Orbit station|3|Factory|8 Aluminum bar, 4 Seal, 2 Processor, 4 Lithium cell|1|A floating base for worlds with no ground.|Holds:800:items;Docks:2:ships`,
Robots:`
Robot bay|1|Workbench|4 Frame, 2 Motor, 2 Chip, 1 Battery|1|Builds robots, and later your new bodies.|Builds:1:robots at a time
Hauler|1|Robot bay|1 Frame, 1 Motor, 1 Chip, 1 Battery|1|Carries things. Send it once with a set amount, or give it a route until you say stop.|Carries:10:items;Runs:8:minutes a charge
Operator|1|Robot bay|1 Frame, 1 Motor, 2 Chip, 1 Battery|1|Runs a station or miner so you don't have to.|Speeds up:20:percent;Runs:10:minutes a charge
Scout|1|Robot bay|1 Plate, 2 Motor, 2 Chip, 2 Battery|1|Goes where you haven't. Farther trips cost more battery.|Range:30:tiles;Runs:12:minutes a charge
Builder|2|Robot bay|2 Frame, 2 Motor, 1 Circuit board, 1 Battery|1|Puts up buildings from the materials in your warehouse.|Builds:1:buildings at a time;Runs:12:minutes a charge
Repair robot|3|Robot bay|1 Titanium bar, 2 Motor, 1 Processor, 1 Lithium cell|1|Finds what stopped and gets it going again.|Fixes:2:machines a trip;Runs:15:minutes a charge
Gardener|3|Robot bay|1 Aluminum bar, 1 Motor, 1 Sensor, 1 Water tank|1|Plants, waters and gathers without hurting anything.|Tends:12:tiles;Runs:15:minutes a charge
Foreman|4|Robot bay|2 Living plate, 2 Bearing, 1 Thinking core|1|Runs a whole base while you're on another planet.|Manages:8:robots;Runs:60:minutes a charge`,
'Vehicles and ships':`
Cart|1|Robot bay|2 Frame, 1 Motor, 4 Gear, 2 Battery|1|Four wheels and a flat bed. It follows you on long trips, or empties far miners.|Carries:40:items;Runs:10:minutes a charge
Truck|2|Workshop|4 Steel bar, 2 Motor, 4 Bearing, 1 Circuit board, 2 Battery|1|Carries real weight over rough ground.|Carries:150:items;Range:150:tiles
Hover truck|4|Factory|4 Living plate, 4 Cold magnet, 1 Processor, 2 Lithium cell|1|Floats over canyons that stop wheels.|Carries:300:items;Range:500:tiles
Lander|2|Workshop|6 Aluminum bar, 4 Steel bar, 2 Oxygen tank, 2 Circuit board, 6 Battery|1|Your first ride off the planet. Gets you to the moon and back.|Carries:100:items;Trips:1:a charge
Launch pad|2|Workshop|10 Brick, 8 Steel bar, 4 Frame|1|Where a spaceship goes together, one piece at a time.
Spaceship|2|Launch pad|24 Titanium bar, 6 Frame, 4 Pump, 6 Pipe, 4 Oxygen tank, 6 Glass, 4 Circuit board, 2 Sensor|1|Your first way to another planet. Leaving the moon takes half the fuel.|Carries:400:items
Cargo ship|3|Factory|8 Titanium bar, 4 Heat shell, 6 Fuel can, 2 Processor|1|Moves materials between planets. Buildings and robots stay behind.|Carries:1000:items
Star ship|5|Mind forge|8 Living plate, 4 Storm bottle, 4 Thinking core, 4 Star glass|1|Leaves the solar system.|Carries:5000:items`,
Healing:`
Air machine|2|Workshop|6 Steel bar, 4 Pump, 4 Oxygen tank, 2 Circuit board|1|Breathes for a whole planet. Clean air spreads slowly from where it stands.|Spreads:2:tiles a minute
Water maker|2|Workshop|4 Aluminum bar, 3 Pump, 2 Water tank|1|Melts ice into streams. Once it flows, water mills can turn.|Fills:3:tiles a minute
Compost pile|3|Workbench|8 Brick, 4 Fiber|1|Turns plants into compost.|Makes:4:compost a minute;Holds:40:compost
Soil spreader|3|Factory|2 Steel bar, 2 Motor, 6 Compost, 1 Pump|1|Turns dust into dirt that can grow something.|Covers:3:tiles a minute
Seed pod|3|Workshop|6 Seeds, 1 Water tank, 2 Compost|1|A start for one patch of life. If the soil and air are right, it spreads by itself.|Plants:6:tiles
Open farm|3|Workshop|4 Seeds, 4 Compost, 2 Pipe, 1 Water tank|1|Grows fiber and seeds under a real sky.|Grows:20:fiber a minute;Holds:100:fiber
Greenhouse|3|Workshop|10 Glass, 4 Aluminum bar, 2 Seal, 4 Seeds|1|Farming where nothing survives outside. Earns less than an open farm.|Grows:8:fiber a minute;Holds:60:fiber
Planet feeder|3|Factory|10 Steel bar, 6 Pump, 4 Circuit board, 2 Motor|1|Feeds a husk. Ships bring compost from your living worlds, and it packs the empty planet full again.|Feeds:200:compost a minute;Holds:500:compost`,
'Tools and tech':`
Hand drill|1|Workbench|2 Iron bar, 1 Gear, 1 Copper bar|1|Your first real tool. No more digging with your fingers.|Digs:3:ore a scoop
Hand cart|1|Workbench|2 Plate, 2 Gear|1|Carry more on every walk.|Adds:15:carrying room
Sonar|1|Workshop|1 Frame, 3 Chip, 1 Battery|1|Shows how much is really left in the ground, and finds ore that's buried.|Sees:7:tiles around you
Route planner|2|Workshop|2 Circuit board, 1 Battery|1|Lets haulers share routes and skip full warehouses.|Links:4:haulers
Weather station|3|Factory|2 Sensor, 1 Circuit board, 2 Aluminum bar|1|Warns you about storms, and tells lightning towers when to get ready.|Warns:5:minutes ahead
Planet link|3|Factory|2 Processor, 1 Magnet, 2 Lithium cell|1|Give orders on one planet while standing on another.|Links:2:planets
Life scanner|3|Factory|2 Sensor, 1 Processor|1|Tells you if a dead world can be healed, before you waste the effort.|Sees:1:planets
Storm shield|4|Mind forge|2 Resonator, 2 Living plate, 1 Processor|1|Holds off weather that would tear a base apart.|Covers:20:tiles`,
'Strange galaxies':`
Ring track|6|Mind forge|10 Titanium bar, 4 Gravity hook, 4 Living plate|1|One piece of a ring around a flipped planet. Buildings hang from the inside.|Holds:6:buildings
Anchor boots|6|Mind forge|1 Gravity hook, 2 Living plate|1|Walk on a planet that's trying to throw you off.|Lasts:10:minutes
Power sink|6|Mind forge|2 Surge plug, 4 Lithium cell, 4 Steel bar|1|In the overload galaxy, machines make power as they run. This swallows the extra.|Eats:300:charge a minute
Bleed tower|6|Mind forge|1 Surge plug, 4 Titanium bar, 2 Cold magnet|1|Throws extra power into the sky as lightning. Loud, wasteful, and better than exploding.|Dumps:1000:charge a minute
Surge bank|6|Mind forge|3 Surge plug, 2 Storm bottle, 2 Living plate|1|Stores wild power so you can ship it to a galaxy that needs it. Never let it fill up.|Holds:20000:charge`};
const BODIES=`
First body|1|You wake up in it||1|Thin, dusty and slow. Charges itself in sunlight, so you're never fully stuck.|Carries:10:items;Runs:15:minutes a charge
Worker body|1|Robot bay|3 Frame, 3 Motor, 3 Chip, 3 Battery|1|Stronger arms and a real battery. The first time you switch bodies.|Carries:30:items;Runs:30:minutes a charge
Moon body|2|Robot bay|6 Aluminum bar, 4 Bearing, 2 Circuit board, 2 Sensor, 4 Battery|1|Light, sealed and quick in low gravity. Drills titanium.|Carries:80:items;Runs:60:minutes a charge
Furnace body|3|Robot bay|6 Heat shell, 4 Seal, 2 Processor, 4 Lithium cell|1|Walks through lava fields and storms.|Carries:200:items;Runs:120:minutes a charge
Living body|4|Robot bay|8 Living plate, 2 Thinking core, 2 Resonator, 6 Lithium cell|1|Heals itself. It doesn't feel like a machine anymore.|Carries:500:items;Runs:300:minutes a charge
Star body|5|Robot bay|2 Core cage, 4 Star glass, 4 Storm bottle, 4 Thinking core|1|Can stand next to a star. Built for one job.|Carries:1500:items;Runs:1000:minutes a charge`;
const CORES=`
Iron core|3|Factory|40 Steel bar, 12 Magnet, 6 Heat shell|1|The easiest heart to build. Compost around it slowly turns into common metals.
Crystal core|3|Factory|60 Quartz, 20 Wafer, 6 Heat shell|1|Grows quartz, and later stranger crystals.
Green core|3|Factory|60 Compost, 40 Seeds, 10 Water tank, 4 Seal|1|Rich soil and fast plants. Makes the compost to save the next world.
Fire core|3|Factory|60 Basalt, 30 Sulfur, 8 Heat shell|1|Heat, volcanoes and dark volcanic rock.
Tide core|3|Factory|80 Ice, 20 Water tank, 10 Pump|1|Ice, deep water and big lakes.
Lodestone core|4|Mind forge|1 Iron core, 1 Crystal core, 4 Resonator|1|Metal and crystal grow together.
Root core|4|Mind forge|1 Iron core, 1 Green core, 4 Living plate|1|Forests with metal in their roots.
Forge core|4|Mind forge|1 Iron core, 1 Fire core, 4 Frostfire core|1|Hot metal close to the surface.
Anchor core|4|Mind forge|1 Iron core, 1 Tide core, 4 Living plate|1|Deep seas over heavy ore.
Bloom core|4|Mind forge|1 Crystal core, 1 Green core, 4 Resonator|1|Plants that grow around crystals.
Prism core|4|Mind forge|1 Crystal core, 1 Fire core, 4 Frostfire core|1|Heat and pressure, for the best crystals.
Frost core|4|Mind forge|1 Crystal core, 1 Tide core, 4 Resonator|1|Ice caves full of clean crystal.
Ash core|4|Mind forge|1 Green core, 1 Fire core, 4 Living plate|1|Volcanic soil, the richest there is.
Marsh core|4|Mind forge|1 Green core, 1 Tide core, 4 Living plate|1|Wet, green and full of compost.
Steam core|4|Mind forge|1 Fire core, 1 Tide core, 4 Frostfire core|1|Hot springs everywhere, and power in every one.
Worldheart|5|Mind forge|1 Forge core, 1 Frost core, 1 Green core, 4 Star glass, 2 Thinking core|1|Every kind of core in one. The hardest thing you'll ever build for a planet.`;
const ENDGAME=`
Star shell|5|Mind forge|12 Star glass, 8 Living plate|1|The outside of the seed. Made where metal grows.
Star heart|5|Mind forge|3 Core ember, 4 Core cage|1|The fast way. Three planets had to die for this.
Kind star heart|5|Mind forge|3 Worldheart, 4 Core cage|1|The slow way. Works like any other star heart, and nothing had to die.
Star spark|5|Mind forge|8 Storm bottle, 6 Frostfire core, 1 Quantum atom splicer|1|Storms, heat, cold and split atoms, all at once.
Star seed|5|Mind forge|1 Star shell, 1 Star heart, 1 Star spark, 2000 Hydrogen|1|Everything a star is made of. Either kind of star heart works.
Star launcher|5|Mind forge|20 Titanium bar, 10 Cold magnet, 6 Thinking core, 4 Magnet generator|1|Throws the seed into a dead star. Fill it up over time, from as many worlds as you can.|Needs:1000000:charge`;
// Extra parts needed from level 4 (Improved), level 7 (Advanced) and level 10 (Master)
const UPS={'Work stations':['Steel bar','Titanium bar','Living plate'],Mining:['Bearing','Titanium bar','Living plate'],Power:['Circuit board','Magnet','Resonator'],Storage:['Steel bar','Titanium bar','Living plate'],Robots:['Bearing','Processor','Thinking core'],'Vehicles and ships':['Bearing','Processor','Thinking core'],Healing:['Pump','Processor','Resonator'],'Tools and tech':['Circuit board','Processor','Thinking core'],late:['Resonator','Thinking core','Star glass']};
const ITEMS={},CATS={};
const parse=(t,c)=>t.trim().split('\n').forEach(l=>{const [name,st,at,rec,mk,desc,stats]=l.split('|');ITEMS[name]={name,cat:c,stage:+st,at,makes:+mk||1,desc,rec:(rec||'').split(', ').filter(Boolean).map(x=>{const i=x.indexOf(' ');return[x.slice(i+1),+x.slice(0,i)]}),stats:(stats||'').split(';').filter(Boolean).map(x=>{const[a,b,u]=x.split(':');return[a,+b,u]})};(CATS[c]=CATS[c]||[]).push(name)});
for(const c in DATA)parse(DATA[c],c);parse(CORES,'Planet cores');parse(BODIES,'Your bodies');parse(ENDGAME,'Relighting a star');
// Building costs grow with distance, or the late game is over in minutes (paper test 2026-12-23). The rows above hold the base amounts.
// Only resources and parts are multiplied, never a machine or core used inside another recipe. Parts themselves stay cheap.
const BUILD_X=[1,1,1,4,10,10,10],CORE_X=[1,1,1,20,5,5];
for(const n in ITEMS){const it=ITEMS[n];if(['Resources','Parts'].includes(it.cat)||n=='Seed pod'||n=='Mining bomb'||n=='Compost pile')continue;const x=(it.cat=='Planet cores'?CORE_X:BUILD_X)[it.stage];it.rec=it.rec.map(([a,q])=>[a,['Resources','Parts'].includes(ITEMS[a].cat)&&a!='Core ember'?q*x:q])}
// Charge a minute while working. It grows half as fast as output, so upgrades also save power.
const USES={'Fuel maker':20,Smelter:4,Workshop:3,Factory:10,'Mind forge':40,Miner:4,'Ice cutter':2,'Deep miner':8,'Gas skimmer':10,'Metal garden':8,'Resource funnel':40,'Robot bay':5,Hauler:1,Operator:1,Scout:1,Builder:1,'Repair robot':2,Gardener:1,Foreman:5,'Air machine':20,'Water maker':10,'Soil spreader':6,'Planet feeder':10,'Open farm':2,Greenhouse:5,Sonar:1,'Weather station':1,'Planet link':5,'Life scanner':2,'Storm shield':20};
for(const n in USES)ITEMS[n].stats.push(['Uses',USES[n],'charge a minute']);
const NOLEVEL=new Set(['Resources','Parts','Planet cores','Your bodies','Relighting a star']),SINGLE=new Set(['Launch pad','Mining bomb','Seed pod']);
const hasLevels=n=>!NOLEVEL.has(ITEMS[n].cat)&&!SINGLE.has(n);
const costAt=(n,l)=>{const it=ITEMS[n];if(l==1)return it.rec.map(x=>[...x]);const out=it.rec.map(([a,q])=>[a,q*COST_X[l-1]]);if(l>=4){const u=(it.stage>=4?UPS.late:UPS[it.cat])||[];const p=u[l>=10?2:l>=7?1:0],e=out.find(x=>x[0]==p);if(p)e?e[1]+=TIER_N[l-1]:out.push([p,TIER_N[l-1]])}return out};
const nice=v=>v>=100?Math.round(v/10)*10:v>=10?Math.round(v):Math.round(v*10)/10;
const statAt=(n,l)=>ITEMS[n].stats.map(([a,b,u])=>[a,a=='Uses'?nice(b*(1+(OUT_X[l-1]-1)/2)):/^(robots|robots at a time|buildings at a time|planets|ships|a charge|machines a trip|core ember an hour|coal a minute|tiles|tiles across)$/.test(u)&&b<=6?b+Math.floor((l-1)/(b<2?3:1.5)):u=='machines'?Math.floor(b*OUT_X[l-1]):nice(b*OUT_X[l-1]),u]);
// Everything needed from scratch, in whole batches
const total=list=>{const need={},made={};const order=[],seen={};const visit=n=>{if(seen[n])return;seen[n]=1;ITEMS[n].rec.forEach(([a])=>visit(a));order.push(n)};list.forEach(([a])=>visit(a));list.forEach(([a,q])=>need[a]=(need[a]||0)+q);for(const n of order.reverse()){if(!need[n]||!ITEMS[n].rec.length)continue;const b=Math.ceil(need[n]/ITEMS[n].makes);made[n]=b*ITEMS[n].makes;ITEMS[n].rec.forEach(([a,q])=>need[a]=(need[a]||0)+q*b)}
const raw=[],parts=[];for(const n in need)(ITEMS[n].rec.length?parts:raw).push([n,ITEMS[n].rec.length?made[n]:need[n]]);return{raw,parts:parts.sort((a,b)=>order.indexOf(b[0])-order.indexOf(a[0]))}};
if(typeof module!='undefined')module.exports={ITEMS,CATS,STAGES,costAt,statAt,total,hasLevels,UPS,TIERS};
