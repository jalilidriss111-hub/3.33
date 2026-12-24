// Central config: asset manifest, world scales, story anchors.
export const VERSION = 'v1.4.0';
export const PATH = 'assets/';

// World scales (house model is authored in ~cm, city is a 17-unit diorama, car in cm)
export const S = { house: 0.0195, city: 18, car: 0.01 };

export const MODELS = {
  house: 'models/house_interior.glb', city: 'models/neighborhood.glb', car: 'models/car.glb',
  player: 'models/player.glb', phone: 'models/phone.glb', car_key: 'models/car_key.glb', flashlight: 'models/flashlight.glb', cinema: 'models/cinema.glb', road: 'models/road.glb', monster: 'models/monster.glb', fridge: 'models/fridge.glb', table: 'models/table.glb', gendarme: 'models/gendarme.glb', gendarme_car: 'models/gendarme_car.glb',
};

// name -> {url, fb: procedural fallback kind if file is missing}
export const AUDIO = {
  menu_music: { url: 'audio/menu_music.mp3', fb: 'drone' },
  ambient: { url: 'audio/ambient_night_house.mp3', fb: 'drone' },
  cinema_laugh: { url: 'audio/cinema_laugh.mp3' }, growl: { url: 'audio/growl.mp3' },
  thud: { url: 'audio/thud_livingroom.mp3', fb: 'thud' }, phone: { url: 'audio/phone_notification.mp3', fb: 'beep' },
  pickup: { url: 'audio/pickup_item.mp3', fb: 'click' }, door: { url: 'audio/door_open_close.mp3', fb: 'thud' },
  car_start: { url: 'audio/car_start_engine.mp3', fb: 'drone' }, footstep: { url: 'audio/footstep.mp3' },
  jump: { url: 'audio/jump.mp3', fb: 'click' }, news_voice: { url: 'audio/news_voice.mp3' }, engine: { url: 'audio/car_throttle.mp3' }, vo19: { url: 'audio/vo_19.mp3' }, skid: { url: 'audio/skid.mp3' }, gun_shot: { url: 'audio/gun_shot.mp3', fb: 'thud' }, gun_reload: { url: 'audio/gun_reload.mp3', fb: 'click' }, gun_empty: { url: 'audio/gun_empty.mp3', fb: 'click' }, stalker_roar: { url: 'audio/stalker_roar.mp3', alias: 'monster_roar' }, stalker_growl: { url: 'audio/stalker_growl.mp3', alias: 'growl' }, wall_break: { url: 'audio/wall_break.mp3', alias: 'thud' }, pickup_item: { url: 'audio/pickup_item.mp3', alias: 'pickup' }, death_bite: { url: 'audio/death_bite.mp3', alias: 'sar5a' }, crash: { url: 'audio/crash.mp3' }, scream: { url: 'audio/scream.mp3' },
  vo12: { url: 'audio/vo_12.mp3' }, vo13: { url: 'audio/vo_13.mp3' }, vo14: { url: 'audio/vo_14.mp3' }, vo15: { url: 'audio/vo_15.mp3' }, vo16: { url: 'audio/vo_16.mp3' }, vo17: { url: 'audio/vo_17.mp3' }, vo18: { url: 'audio/vo_18.mp3' },
  walkie: { url: 'audio/walkie_talkie.mp3', fb: 'click' }, sar5a: { url: 'audio/sar5a.mp3', fb: 'thud' }, scary: { url: 'audio/scary.mp3', fb: 'drone' }, monster_roar: { url: 'audio/monster_roar.mp3', alias: 'growl' },
  vo1: { url: 'audio/vo_1.mp3' }, vo2: { url: 'audio/vo_2.mp3' }, vo3: { url: 'audio/vo_3.mp3' },
  vo4: { url: 'audio/vo_4.mp3' }, vo5: { url: 'audio/vo_5.mp3' }, vo6: { url: 'audio/vo_6.mp3' },
};
export const FRAMES = { cinema: { url: 'video/cinema_frames.jpg', cols: 8, w: 480, h: 270, count: 96, fps: 12, loop: false }, news: { url: 'video/news_frames.jpg', cols: 12, w: 240, h: 180, count: 168, fps: 10, loop: true } };
export const VIDEO = { cinema: PATH + 'video/cinema_scene.mp4', news: PATH + 'video/news_broadcast.mp4' };
Object.assign(AUDIO, {
  raid_surrounded_23: { url: 'audio/23.mp3' },
  final_news_24: { url: 'audio/24.mp3' },
});

// ---- HOUSE anchors: model-local cm (x, z on the floor plane). Converted with S.house at runtime.
// Tip: open the game with ?debug to see live player coords in these units.
export const A = {
  bedLie: { x: -135, z: 560 }, bedStand: { x: -135, z: 478 },
  living: { x: 60, z: 170 },                          // living room (TV room, top-right of plan)
  tvScreen: { x: 42.5, y: 48, z: 263.8, w: 31, h: 24 }, // CRT glass, faces -z
  sofa: { x: -23, z: 151 },                           // items are dropped onto whatever surface is here
  nightSpawn: { x: 60, z: 165 },
  kitchenFood: { x: -100, z: 80 },                    // kitchen (middle room, top wall)
  flashlight: { x: 8, z: 268 },                       // on the TV cabinet
  thud: { x: 60, z: 160 },
  frontDoor: { x: -435, z: 373 },
  fridge: { x: -200, z: 92 },                         // kitchen, against the north wall, front faces +z
  table: { x: 85, z: 190 },                           // small round table in the living room
};
// ---- CINEMA (metres, model world space): seat + screen
export const CIN = { seat: { x: -69.5, y: 1.09, z: -27.45 }, screen: { cx: -69.475, cy: 1.795, z: -22.47, h: 1.85 } };
// ---- CITY anchors: metres in city world space
export const C = { spawn: { x: -9, z: -2 }, car: { x: 8, z: -2, yaw: Math.PI / 2 }, driveDist: 70 };

export const EYE_OFFSET = [0, 0.04, -0.06];   // from head joint to eyes (player root space)
export const DEFAULTS = { lang: 'en', master: 1, menu: 0.35, ambient: 0.35, voice: 0.9, sfx: 0.6, sens: 1, dpr: 'auto', bob: true, bright: 1, grain: 0.16, grainRes: 160, scan: 0.14, vig: 0.75 };

// ---- PART 2 (road units = metres; s = distance along path, lat = metres to the RIGHT of the centre line)
export const P2 = {
  models: { gendarme: 'models/gendarme.glb', gendarmeCar: 'models/gendarme_car.glb' },   // (also listed in MODELS above)
  path: [[19.95, -56], [14.2, -48], [10.75, -40], [8.75, -32], [7.65, -24], [6.45, -16], [5.05, -8], [2.85, 0], [-0.1, 8], [-4.6, 16], [-10, 24], [-14.85, 32], [-19.2, 40], [-22.45, 48], [-23.7, 56], [-23.35, 64], [-22.8, 72], [-21.6, 88], [-20.45, 104], [-20, 112]],
  lane: 3, speed: 10, seat: { x: -0.38, y: 1.17, z: -0.12 },       // driver seat (car.glb local: the real steering wheel is on the -x / right side)
  phoneAt: 14, phoneSec: 5.5, crashS: 118, monsterGap: 24, crashLat: 8.4,
  crashTrees: [[113, 9.2], [115.5, 10.6], [110.8, 10.8]],            // [s, lat]
  trees: { step: 4.4, latMin: 9, latMax: 17, seed: 7 },
  gendCar: { s: 136, lat: 6.6, length: 4.4, seat: { x: 0.37, y: 1.2, z: -0.1 } },   // parked gendarme car placement + driver seat
  gendarme: { height: 1.78, side: -2.7, fwd: 1.2, yawOff: 0 },        // standing spot beside crashed car (local to car)
  lightbarSpeed: 4.0,
};

// ---- PART 4 (finale) audio: drop the mp3 files into assets/audio/; missing files fall back silently / to an alias.
Object.assign(AUDIO, {
  lab_alarm: { url: 'audio/lab_alarm.mp3', alias: 'beep' }, p4_breath: { url: 'audio/p4_breath.mp3' }, p4_vo_car: { url: 'audio/p4_vo_car.mp3' },
  p4_vo_ceo: { url: 'audio/p4_vo_ceo.mp3' }, p4_vo_visitor: { url: 'audio/p4_vo_visitor.mp3' }, p4_evil_laugh: { url: 'audio/p4_evil_laugh.mp3' },
  p4_music_chamber: { url: 'audio/p4_music_chamber.mp3' }, heli_siren: { url: 'audio/heli_siren.mp3' }, p4_vo_megaphone: { url: 'audio/p4_vo_megaphone.mp3' },
  p4_vo_news: { url: 'audio/p4_vo_news.mp3' }, p4_vo_passerby: { url: 'audio/p4_vo_passerby.mp3' }, p4_warm_laugh: { url: 'audio/p4_warm_laugh.mp3' },
  p4_happy_song: { url: 'audio/p4_happy_song.mp3' }, p4_door_scifi: { url: 'audio/p4_door_scifi.mp3', alias: 'door' }, p4_takedown: { url: 'audio/p4_takedown.mp3', alias: 'thud' },
  p4_drag: { url: 'audio/p4_drag.mp3', alias: 'thud' }, p4_glitch: { url: 'audio/p4_glitch.mp3', alias: 'beep' }, p4_camera_rec: { url: 'audio/p4_camera_rec.mp3', alias: 'click' },
  p4_heli: { url: 'audio/p4_heli.mp3' }, p4_siren: { url: 'audio/p4_siren.mp3' },
  p4_vo_cursed: { url: 'audio/p4_vo_cursed.mp3' }, p4_vo_metro: { url: 'audio/p4_vo_metro.mp3' },
  p4_pc_destroy: { url: 'audio/p4_pc_destroy.mp3', alias: 'crash' },
});

Object.assign(AUDIO, { vf50: { url: 'audio/vo_50.mp3' }, vf51: { url: 'audio/vo_51.mp3' }, vf52: { url: 'audio/vo_52.mp3' }, vf53: { url: 'audio/vo_53.mp3' }, vf54: { url: 'audio/vo_54.mp3', alias: 'p4_happy_song' } });
Object.assign(AUDIO, { vv30: { url: 'audio/vo_30.mp3' }, vv31: { url: 'audio/vo_31.mp3' }, vv32: { url: 'audio/vo_32.mp3' }, vv33: { url: 'audio/vo_33.mp3' }, vv36: { url: 'audio/vo_36.mp3' }, vv37: { url: 'audio/vo_37.mp3' }, vv38: { url: 'audio/vo_38.mp3' }, vv39: { url: 'audio/vo_39.mp3' }, vv40: { url: 'audio/vo_40.mp3' }, vv41: { url: 'audio/vo_41.mp3' },
  v_wind: { url: 'audio/v_wind.mp3' }, v_metal: { url: 'audio/v_metal.mp3' }, v_gate: { url: 'audio/v_gate.mp3' }, v_creak: { url: 'audio/v_creak.mp3' }, v_drag: { url: 'audio/v_drag.mp3' }, v_rope: { url: 'audio/v_rope.mp3' } });
