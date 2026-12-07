// =====================================================
//  OBJECT 0 — story.js
//  Всички текстове от историята: интро, бележки, задачи,
//  репликите на героя, табелите и стаите на картата
// =====================================================

// Надписите в началото (черния екран)
export const INTRO_LINES = [
  'CLASSIFIED MILITARY FACILITY',
  'NOVEMBER 14, 1986  —  03:17',
];

// Задачите, които се показват горе вляво
export const OBJECTIVES = {
  light: 'Find a light source',
  letter: 'Read the letter on the desk',
  office: "Go to the captain's office",
  generator: 'Go to the generator room',
  fuse: 'Find a spare fuse in the storage room',
  fix: 'Fix the generator',
  start: 'Start the generator',
  command: 'Go to the command center',
  cams: 'Check the security cameras',
  radio: 'Get to the radio room',
  call: 'Call for help on the radio',
  power2: 'Find out what happened to the power',
  survive: "Don't let it hear you",
  escape: 'RUN! Get away from it!',
  goDown: 'Get down to Level 2',
  explore: 'Find a way to stop it',
  findCode: "Find the code for the captain's safe",
  openSafe: "Open the captain's safe",
  marinov: "Get to Dr. Marinov's office",
  searchOffice: "Search Dr. Marinov's office",
  findLabKey: 'Find the key to the laboratory',
  getAntidote: 'Get the antidote from the laboratory',
  escape2: 'RUN! Get to the vents!',
  survive2: "Don't let it see you",
  archive: "Search Dr. Marinov's archive",
  bomb: 'Make an explosive',
  placeBomb: 'Blow up the collapsed corridor',
  gas: 'Turn on the gas in the Maintenance room',
  genFix: 'Repair the generator',
  getBody: "Get Subject 01's body onto a gurney",
  bodyToFurnace: 'Push the body into the incinerator',
  trap: 'Wait for it to take the bait — then pull the lever',
  callHelp: 'Call for help on the radio',
};

// ПОДСКАЗКИ — показват се под целта (къде да отидеш), за да не се луташ
export const OBJECTIVE_HINTS = {
  light: 'Your flashlight is on the desk by your bed. [F] turns it on and off.',
  letter: 'The letter is on the same desk.',
  office: "Follow the signs in the corridor. The captain's office is in the north corridor.",
  generator: 'Take the key from the wall next to the map. The generator room is at the south end of the base.',
  fuse: 'The storage room is in the east wing, next to the stairs.',
  fix: 'Put the new fuse in the generator.',
  start: 'Pull the lever on the generator.',
  command: 'The command center is in the middle of the base. The door is jammed — kick it with [E].',
  cams: 'Use the security console in front of the monitor wall.',
  radio: "The radio room is in the north corridor, next to the captain's office.",
  call: 'Use the radio station.',
  power2: 'Go back to the generator room at the south end.',
  survive: 'It hunts by sound. Walk slowly or stand still. Lockers hide you.',
  escape: 'Break line of sight, then stand still — or hide in a locker.',
  goDown: 'The stairs are in the east wing, behind the broken door.',
  explore: 'Look around Level 2. The dead may have useful things. [M] — map, if you have one.',
  findCode: "Two notes are in the captain's desk. Someone in the Staff Quarters (Level 2) has the other two.",
  openSafe: "The safe is in the captain's office. The code is the numbers in the order of the colors on the safe.",
  marinov: "Dr. Marinov's office is in the south-east part of Level 2.",
  searchOffice: 'Read the notes on his desk.',
  findLabKey: 'Barracks 2 — Level 1, west wing. Search the desk by the door.',
  getAntidote: 'The laboratory is in the north corridor of Level 2. The antidote is on the desk inside.',
  escape2: 'It SEES you. Get into a vent — it cannot follow you there.',
  survive2: 'Stay out of its sight. Crawl through the vents.',
  archive: "The archive is on Level 2, right next to Dr. Marinov's office (south-east).",
  placeBomb: 'The collapsed corridor is on Level 1, at the south end of the west corridor.',
  gas: 'The Maintenance room is behind the collapsed corridor. Open the main gas valve.',
  genFix: 'The generator room is at the south end of Level 1.',
  getBody: "Subject 01's body is in the laboratory. There is a gurney by the door. Wait until Subject 02 leaves.",
  bodyToFurnace: 'The incinerator is in the north-west corner of Level 2. Push the gurney into the furnace.',
  trap: 'Hide (lockers by the east wall) and wait. When it is inside eating — sneak to the panel and pull the lever.',
  callHelp: 'The radio room is in the north corridor of Level 1.',
};
// за експлозива — показва само частите, които още ти липсват
export const BOMB_HINTS = {
  tnt: 'TNT — a dead sapper at the Checkpoint (Level 2, east)',
  detonator: 'Detonator — the explosives box in the Command Center (Level 1)',
  timer: 'Timer — the alarm clock by your bed (Barracks 1)',
};

// Какво казва героят (редник Василев). Чува се и се появява като субтитри.
export const VOICE = {
  wake: 'Oh shit... What the hell is going on here?',
  findCaptain: "Kolev's right. I need to find the captain. Maybe he's still in his office.",
  enterOffice: 'Captain?... Hello? Anyone here?',
  takeKey: 'The generator room key. If I get the power back on, maybe the doors will open.',
  needKey: "It's locked. I need a key.",
  broken: 'Damn it... the main fuse is burned out. There should be spare parts in the storage room.',
  takeFuse: 'A spare fuse. This should work.',
  fuseIn: "Okay... now let's start this thing.",
  powerOn: 'Finally... some light.',
  goCommand: 'The command center... If the cameras work now, I can see what is out there.',
  jammed: "It's jammed... Come on!",
  doorBroke: 'Got it.',
  enterCommand: 'Jesus... What happened in here?',
  noPower: 'No power. The cameras are dead.',
  camMonster: 'What... What the hell is that thing?',
  camGone: 'Where did it go?... I need to get to the radio. Now.',
  radioLocked: 'Locked. The door controls must be in the command center.',
  doorsOpen: 'The door controls work. The radio room is open.',
  bangWhat: 'What was that?...',
  onOurFloor: "It's up here... It broke through the stairs door. It's on this floor.",
  hurry: 'The radio. Hurry.',
  radioStart: 'Come on, come on... Anyone...',
  radioAnswer: 'Yes! I hear you! This is Private Vasilev, Object Zero! We need help, there is something...',
  powerCut: 'No... No, no, no!',
  atGenerator: "The generator... It's at the generator.",
  seeMonster: "God... That's it. That's what killed them all.",
  stayQuiet: "Don't move... Don't make a sound.",
  stairsDown: 'Level 2... Not down there. Not yet.',
  stairsLocked: "It's locked. The stairs to Level 2.",
  readLog: 'Subject 01... in the storage on Level 2.',
  run: 'Oh God... RUN!',
  lostIt: 'I think... I lost it.',
  goDown: "I can't fight that thing up here... The captain took his men down to Level 2. Maybe something's left down there.",
  arriveL2: "God, it's cold down here... There has to be something that can stop it.",
  vents: "The vents... It's too big to follow me in here.",
  foundNotesRed: 'Two colored notes with numbers... Red and green. Could be a code.',
  foundVasileva: 'Doctor Stoyanova... She was holding two more notes. Yellow and blue.',
  safeColors: 'Four colored notes on the safe... Red, yellow, green, blue. That must be the order.',
  safeNotAll: "I don't have the whole code yet.",
  safeOpened: "Got it... A key. Doctor Marinov's office.",
  marinovLocked: "Doctor Marinov's office. Locked... The captain had a safe. Maybe the key is in there.",
  marinovOffice: "Doctor Marinov's office... If there's a way to stop it, it's here.",
  readMarinov: "An antidote... in the lab. That's it. That's how I stop it.",
  tornPage: 'The rest is torn off... Subject 02?',
  labLocked: 'The laboratory... Locked. I need a key.',
  foundLabKey: "A key... 'Laboratory'. Marinov said the guards had a spare.",
  labKeyEarly: 'A key to the laboratory... Might come in handy.',
  foundAmmo: 'Makarov rounds. Every bullet counts.',
  ammoNoGun: "Bullets... Now I just need a gun.",
  labHaveKey: "I have the key. Now the antidote.",
  sceneAntidote: 'There it is... the antidote.',
  sceneBehind: 'No... No, not now!',
  sceneStab: 'GET BACK!',
  sceneWhat: 'What... What is THAT?',
  sceneRun: 'It killed it... and now it sees me. The vents! RUN!',
  lostM2: "It can see me... I have to stay out of its sight.",
  m2Charge: 'Look out!',
  thinkArchive: "Marinov's notes were torn... but he must have kept more files. The archive, next to his office.",
  readArchive: 'The incinerator... It always goes for the biggest prey.',
  readArchive2: "Subject 01's body. That's my bait. But the furnace needs gas and power.",
  readArchive3: "The maintenance corridor upstairs collapsed... I'll have to blow it open.",
  takeTNT: 'TNT. The sappers never got to use it.',
  takeDetonator: 'A detonator. Careful, Vasilev... careful.',
  takeClock: "My alarm clock. It didn't ring this morning... Let's see if it can ring now.",
  bombReady: "TNT, detonator, timer... Tape it all together. That'll do.",
  bombPlaced: 'Ten seconds. MOVE!',
  bombAfter: 'That was loud... Too loud. It heard that.',
  m2Followed: "It's up here... It followed me upstairs.",
  gasOn: 'Gas is on. Now the power.',
  genWrecked: "It's wrecked. Not now.",
  genFixStart: 'Four cables... Match the colors.',
  genStall: 'Damn it! Too loud...',
  genRunning: "It's running! Power's back!",
  loadBody: "God, it's heavy...",
  bodyInFurnace: 'Come on... Come and eat.',
  notYet: 'Not yet. It has to be inside.',
  noGas: 'No gas. The maintenance room...',
  noPowerFurnace: 'No power. The generator...',
  trapPull: 'BURN!',
  trapOver: "It's over... It's finally over.",
  callHelp: 'This is Private Vasilev, Object Zero. Is anyone receiving? Please... answer.',
  // краят
  daylight: 'Light... Daylight...',
  madeIt: 'I made it... I...',
  zhekov1: "Vasilev! Vasilev! We're here!",
  goryanov1: 'Sergeant Zhekov... and I am Sergeant Goryanov. Are you okay?',
  zhekov2: 'Hello? Hello?! Can you hear me?',
  foundL2Map: 'A map of this level... It shows the vents. This could save my life.',
};

// Бележката на д-р Маринов (на бюрото в кабинета му)
export const NOTE_MARINOV = `PROJECT "OBJECT 0" — PERSONAL NOTES
Dr. A. Marinov — 13.XI.1986

SUBJECT 01 (former soldier, volunteer)
Blind. Hunts only by sound. Its tissue regenerates
in seconds — bullets only slow it down.

I have finished the ANTIDOTE (compound M-7).
One injection stops the regeneration —
it will die within a minute.
There is only ONE dose. It is on my desk in the
LABORATORY. The lab is locked — the guards in
Barracks 2 keep a spare key in their desk.

SUBJECT 02 (tank 3)
God forgive me. It is not like 01.
It SEES. It thinks. It is waiting.
Never let it out of the tank.
If it wakes up, the only way to stop it is`;

// Когато чудовището е скочило върху теб
export const PIN_LINES = {
  start: 'NO! NO! Get off me!',
  mid: 'AAARGH! GET OFF!',
  free: 'Get... OFF!',
  die: 'AAAAAAAH!',
};

// Какво казва човекът по радиото (на части, с шум между тях)
export const RADIO_LINES = [
  '...this is Central Command... Object Zero, do you copy?...',
  '...Object Zero, we lost your signal at oh-one-forty... respond...',
  '...Private Vasilev... we hear you. Stay where you are. We are coming for you.',
];

// Досието на Обект 02 — в кутия в архива на Маринов
export const NOTE_SUBJECT02 = `OBSERVATION FILE — SUBJECT 02
Dr. A. Marinov — CLASSIFIED

Day 12. It ate the rats. Then the dog.
Then its own restraints. It eats EVERYTHING.
Day 19. Two bodies were left in the tank room.
It ignored the living guard and went for
the bigger body first. ALWAYS the biggest prey.
Day 23. Once it starts eating, it does not stop.

EMERGENCY PROTOCOL
If containment fails — lure it into
INCINERATOR No.2 and burn it.
 - Gas supply: MAINTENANCE (Level 1).
   Access corridor collapsed on 11.XI.
   Engineering will need charges to clear it.
 - Power: main generator (Level 1).`;

// Писмото на бюрото в казармата
export const LETTER_KOLEV = `NOV 14, 1986

Vasilev,

If you are reading this, you slept through
the alarm. I tried to wake you. You didn't
move. Doc said the injection from yesterday
would knock some of us out for a while.

At 01:40 the lights went red. The scientists
from Sector B ran past the barracks. Nobody
told us anything. Captain Ivanov took the
others down to the lower levels.

They haven't come back.

I can hear something in the ventilation.
It doesn't sound like a man.

On the radio someone kept repeating
"the cells are open, both cells are open"
and then it went quiet.

Take my flashlight. Stay away from the
lower levels. Get to the radio room and
call for help.

I'm going to look for the others.

                                — Kolev`;

// Бележката на бюрото в кабинета на капитана
export const NOTE_IVANOV = `14.XI.1986 — 02:05

To whoever is still alive on Level 1:

Something got out of Sector B. I saw it
with my own eyes. It is not a man anymore.
Bullets slow it down. They do not stop it.

The main power is gone. Without power the
doors to Level 2 will not open and the
radio is dead.

The key to the GENERATOR ROOM is on my
wall, next to the map. Restart the backup
generator. It has been acting up all week —
if it won't start, check the fuses.

Keep quiet. It hunts by sound.

I am taking my men down to find
Dr. Marinov. If we don't come back —
seal the base.

                       — Capt. Ivanov`;

// Надписите над вратите: "колона,ред" -> текст и коя страна гледа към коридора
export const DOOR_SIGNS = {
  '8,3': { text: 'BARRACKS 1', side: 'E' },
  '14,27': { text: 'MAINTENANCE', side: 'N' },
  '8,8': { text: 'SHOWERS', side: 'E' },
  '8,13': { text: 'BARRACKS 2', side: 'E' },
  '8,19': { text: 'BARRACKS 3', side: 'E' },
  '11,4': { text: 'CANTEEN', side: 'W' },
  '22,8': { text: "CAPTAIN'S OFFICE", side: 'S' },
  '32,8': { text: 'RADIO ROOM', side: 'S' },
  '27,11': { text: 'COMMAND CENTER', side: 'N' },
  '39,13': { text: 'STORAGE', side: 'W' },
  '39,20': { text: 'STAIRS - LEVEL 2', side: 'W' },
  '21,27': { text: 'MEDICAL', side: 'N' },
  '30,28': { text: 'GENERATOR ROOM', side: 'N' },

  // ----- ЕТАЖ 2 (мазето) — колоните са +50 (етаж 2 е вдясно в общата карта) -----
  '89,20': { text: 'STAIRS - LEVEL 1', side: 'W' },
  '55,9': { text: 'INCINERATOR', side: 'S' },
  '68,9': { text: 'LABORATORY', side: 'S' },
  '81,9': { text: 'STORAGE B', side: 'S' },
  '56,19': { text: 'SURGERY', side: 'S' },
  '68,19': { text: 'STAFF QUARTERS', side: 'S' },
  '80,19': { text: 'ARMORY', side: 'S' },
  '56,21': { text: 'SECTOR B', side: 'N' },
  '56,24': { text: 'CONTAINMENT', side: 'N' },
  '65,21': { text: 'OBSERVATION', side: 'N' },
  '73,21': { text: 'MORGUE', side: 'N' },
  '81,21': { text: 'DR. MARINOV', side: 'N' },
  '81,28': { text: 'ARCHIVE', side: 'N' },
  '86,23': { text: 'MAINTENANCE TUNNEL', side: 'N' },
  '88,31': { text: 'FREIGHT ELEVATOR', side: 'W' },
};

// Имената на стаите върху картата на стената (колони и редове от картата)
export const MAP_ROOMS = [
  { id: 'b1', name: 'BARRACKS 1', c0: 1, r0: 1, c1: 7, r1: 5 },
  { id: 'showers', name: 'SHOWERS', c0: 1, r0: 7, c1: 7, r1: 9 },
  { id: 'b2', name: 'BARRACKS 2', c0: 1, r0: 11, c1: 7, r1: 15 },
  { id: 'b3', name: 'BARRACKS 3', c0: 1, r0: 17, c1: 7, r1: 21 },
  { id: 'canteen', name: 'CANTEEN', c0: 12, r0: 2, c1: 15, r1: 7 },
  { id: 'post', name: 'GUARD POST', c0: 12, r0: 11, c1: 15, r1: 14 },
  { id: 'office', name: "CAPTAIN'S OFFICE", c0: 19, r0: 2, c1: 26, r1: 7 },
  { id: 'radio', name: 'RADIO ROOM', c0: 29, r0: 2, c1: 36, r1: 7 },
  { id: 'command', name: 'COMMAND CENTER', c0: 20, r0: 12, c1: 35, r1: 23 },
  { id: 'storage', name: 'STORAGE', c0: 40, r0: 11, c1: 43, r1: 15 },
  { id: 'stairs', name: 'STAIRS', c0: 40, r0: 18, c1: 43, r1: 22 },
  { id: 'medical', name: 'MEDICAL', c0: 18, r0: 28, c1: 24, r1: 32 },
  { id: 'generator', name: 'GENERATOR', c0: 27, r0: 30, c1: 34, r1: 34 },
  { id: 'maint', name: 'MAINTENANCE', c0: 10, r0: 28, c1: 16, r1: 33 },

  // ----- ЕТАЖ 2 (мазето) -----
  { id: 'l2stairs', name: 'STAIRS', level: 2, c0: 90, r0: 18, c1: 93, r1: 22 },
  { id: 'checkpoint', name: 'CHECKPOINT', level: 2, c0: 84, r0: 14, c1: 88, r1: 22 },
  { id: 'incinerator', name: 'INCINERATOR', level: 2, c0: 52, r0: 2, c1: 59, r1: 8 },
  { id: 'lab', name: 'LABORATORY', level: 2, c0: 62, r0: 2, c1: 74, r1: 8 },
  { id: 'storageb', name: 'STORAGE B', level: 2, c0: 77, r0: 2, c1: 85, r1: 8 },
  { id: 'surgery', name: 'SURGERY', level: 2, c0: 52, r0: 12, c1: 60, r1: 18 },
  { id: 'quarters', name: 'STAFF QUARTERS', level: 2, c0: 63, r0: 12, c1: 73, r1: 18 },
  { id: 'armory', name: 'ARMORY', level: 2, c0: 78, r0: 12, c1: 82, r1: 18 },
  { id: 'decon', name: 'DECONTAMINATION', level: 2, c0: 54, r0: 22, c1: 58, r1: 23 },
  { id: 'containment', name: 'SECTOR B', level: 2, c0: 52, r0: 25, c1: 61, r1: 33 },
  { id: 'observation', name: 'OBSERVATION', level: 2, c0: 63, r0: 25, c1: 68, r1: 30 },
  { id: 'morgue', name: 'MORGUE', level: 2, c0: 71, r0: 23, c1: 76, r1: 30 },
  { id: 'marinov', name: 'DR. MARINOV', level: 2, c0: 79, r0: 23, c1: 83, r1: 27 },
  { id: 'archive', name: 'ARCHIVE', level: 2, c0: 79, r0: 29, c1: 83, r1: 33 },
  { id: 'elevator', name: 'FREIGHT ELEVATOR', level: 2, c0: 89, r0: 28, c1: 93, r1: 33 },
  { id: 'tunnel', name: 'TUNNEL', level: 2, c0: 86, r0: 24, c1: 87, r1: 33 },
];

// Бележката в казарма 3 (войник, който се е крил там)
export const NOTE_B3 = `02:30?

We pushed the beds against the door.
Me, Mitko and Sasho. The others ran
toward the canteen when it started.

Mitko went to the showers for water.
He didn't come back. We heard him
scream once. Then the water kept running.

Now something is scratching in the vents.
It moves above the ceiling. It stops
when we stop breathing.

Sasho says it can't fit through.
I don't believe him.

If you find this - DON'T GO NEAR
THE VENTS. Don't make noise.

                                — Pvt. Hristov`;

// Дневникът на дежурния в командния център
export const NOTE_LOG = `DUTY LOG — COMMAND CENTER — 14.XI.1986

01:38  Alarm, Sector B. Containment breach.
01:40  Main power lost. Emergency lights on.
       Backup generator — failed to start.
01:47  Lt. Dimov reports: both cells open.
       Subjects 01 and 02 not in cells.
01:52  CAM 4 — something moving in Level 2
       storage. Could not identify.
02:03  Lost contact with Lt. Dimov.
02:10  Capt. Ivanov takes 9 men to Level 2.
       Orders: find Dr. Marinov, find the
       subjects. Stairs door to be LOCKED
       behind them.
02:31  Shots on Level 2. Screaming on the
       intercom. Then nothing.
02:44  Scratching in the ventilation above
       the command center.

       I am locking the door.
       If anyone reads this: the radio room
       door control is on this panel.

                         — Sgt. Petkov`;