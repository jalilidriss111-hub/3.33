// Central config: asset manifest, world scales, story anchors.
export const VERSION = 'V1.0.0';
export const PATH = 'assets/';

// World scales (house model is authored in ~cm, city is a 17-unit diorama, car in cm)
export const S = { house: 0.0195, city: 18, car: 0.01 };

export const MODELS = {
  house: 'models/house_interior.glb', city: 'models/neighborhood.glb', car: 'models/car.glb',
  player: 'models/player.glb', phone: 'models/phone.glb', car_key: 'models/car_key.glb', flashlight: 'models/flashlight.glb',
};

// name -> {url, fb: procedural fallback kind if file is missing}
export const AUDIO = {
  menu_music: { url: 'audio/menu_music.mp3', fb: 'drone' },
  ambient: { url: 'audio/ambient_night_house.mp3', fb: 'drone' },
  cinema_laugh: { url: 'audio/cinema_laugh.mp3' }, growl: { url: 'audio/growl.mp3' },
  thud: { url: 'audio/thud_livingroom.mp3', fb: 'thud' }, phone: { url: 'audio/phone_notification.mp3', fb: 'beep' },
  pickup: { url: 'audio/pickup_item.mp3', fb: 'click' }, door: { url: 'audio/door_open_close.mp3', fb: 'thud' },
  car_start: { url: 'audio/car_start_engine.mp3', fb: 'drone' }, footstep: { url: 'audio/footstep.mp3' },
  jump: { url: 'audio/jump.mp3', fb: 'click' },
  vo1: { url: 'audio/vo_1.mp3' }, vo2: { url: 'audio/vo_2.mp3' }, vo3: { url: 'audio/vo_3.mp3' },
  vo4: { url: 'audio/vo_4.mp3' }, vo5: { url: 'audio/vo_5.mp3' }, vo6: { url: 'audio/vo_6.mp3' },
};
export const VIDEO = { cinema: PATH + 'video/cinema_scene.mp4', news: PATH + 'video/news_broadcast.mp4' };

// ---- HOUSE anchors: model-local cm (x, z on the floor plane). Converted with S.house at runtime.
// Tip: open the game with ?debug to see live player coords in these units.
export const A = {
  bedLie: { x: -135, z: 560 }, bedStand: { x: -135, z: 478 },
  living: { x: -170, z: 190 },                       // "walk to the living room" trigger
  tvScreen: { x: -100.5, y: 20.5, z: 91.6, w: 55, h: 33 },   // CRT screen plane (faces +z)
  sofa: { x: -170, z: 292 },                         // sofa seat centre
  nightSpawn: { x: -180, z: 245 },
  kitchenFood: { x: 43, z: 268 },                    // kitchen counter
  flashlight: { x: -100, z: 80 },                    // on top of the TV unit
  thud: { x: -170, z: 200 },
  frontDoor: { x: -435, z: 373 },
};
// ---- CITY anchors: metres in city world space
export const C = { spawn: { x: -9, z: -2 }, car: { x: 8, z: -2, yaw: Math.PI / 2 }, driveDist: 70 };

export const EYE_OFFSET = [0, 0.085, -0.07];   // from head joint to eyes (player root space)
export const DEFAULTS = { lang: 'en', master: 1, menu: 0.35, ambient: 0.35, voice: 0.9, sfx: 0.6, sens: 1, dpr: 'auto', bob: true, bright: 1 };
