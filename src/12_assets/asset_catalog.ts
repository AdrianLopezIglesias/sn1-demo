import heroUrl from "./hero.png";
import sprite01Url from "./sprite_01.png";
import champRune from "./champions/rune.png";
import champIvy from "./champions/ivy.png";
import champNyx from "./champions/nyx.png";
import champAsh from "./champions/ash.png";
import champFen from "./champions/fen.png";
import champSol from "./champions/sol.png";
import champWall from "./champions/wall.png";
import champOnn from "./champions/onn.png";
import champVoidspark from "./champions/voidspark.png";
import champEan from "./champions/ean.png";

import gemRed from "./gems/gem_red_hex.png";
import gemBlue from "./gems/gem_blue_diamond.png";
import gemGreen from "./gems/gem_green_emerald.png";
import gemYellow from "./gems/gem_yellow_round.png";
import gemPurple from "./gems/gem_purple_hex.png";
import gemOrange from "./gems/gem_orange_triangle.png";
import gemCyan from "./gems/gem_cyan_teardrop.png";
import gemWhite from "./gems/gem_white_diamond.png";

import biSunFill from "bootstrap-icons/icons/sun-fill.svg";
import biCloudFill from "bootstrap-icons/icons/cloud-fill.svg";
import biBrilliance from "bootstrap-icons/icons/brilliance.svg";
import biLampFill from "bootstrap-icons/icons/lamp-fill.svg";
import biPersonStanding from "bootstrap-icons/icons/person-standing.svg";
import biMusicNoteBeamed from "bootstrap-icons/icons/music-note-beamed.svg";
import biHouseFill from "bootstrap-icons/icons/house-fill.svg";
import biEmojiSmileFill from "bootstrap-icons/icons/emoji-smile-fill.svg";
import biDropletFill from "bootstrap-icons/icons/droplet-fill.svg";
import biDropletHalf from "bootstrap-icons/icons/droplet-half.svg";
import biWind from "bootstrap-icons/icons/wind.svg";
import biCupHotFill from "bootstrap-icons/icons/cup-hot-fill.svg";
import biCup from "bootstrap-icons/icons/cup.svg";
import biNutFill from "bootstrap-icons/icons/nut-fill.svg";
import biThermometerSun from "bootstrap-icons/icons/thermometer-sun.svg";
import biBalloonFill from "bootstrap-icons/icons/balloon-fill.svg";
import biPeaceFill from "bootstrap-icons/icons/peace-fill.svg";
import biEggFried from "bootstrap-icons/icons/egg-fried.svg";
import biMoonStarsFill from "bootstrap-icons/icons/moon-stars-fill.svg";
import biEmojiLaughingFill from "bootstrap-icons/icons/emoji-laughing-fill.svg";

import biEmojiSunglassesFill from "bootstrap-icons/icons/emoji-sunglasses-fill.svg";
import biLightbulbFill from "bootstrap-icons/icons/lightbulb-fill.svg";
import biBriefcaseFill from "bootstrap-icons/icons/briefcase-fill.svg";
import biBinocularsFill from "bootstrap-icons/icons/binoculars-fill.svg";
import biHeartFill from "bootstrap-icons/icons/heart-fill.svg";
import biLeaf from "bootstrap-icons/icons/leaf.svg";
import biCircleHalf from "bootstrap-icons/icons/circle-half.svg";
import biDroplet from "bootstrap-icons/icons/droplet.svg";
import biFlower2 from "bootstrap-icons/icons/flower2.svg";
import biSnow3 from "bootstrap-icons/icons/snow3.svg";
import biGrid3x3GapFill from "bootstrap-icons/icons/grid-3x3-gap-fill.svg";
import biMagnetFill from "bootstrap-icons/icons/magnet-fill.svg";
import biSuitSpadeFill from "bootstrap-icons/icons/suit-spade-fill.svg";
import biDice5Fill from "bootstrap-icons/icons/dice-5-fill.svg";
import biMoisture from "bootstrap-icons/icons/moisture.svg";
import biFileEarmarkTextFill from "bootstrap-icons/icons/file-earmark-text-fill.svg";
import biStickyFill from "bootstrap-icons/icons/sticky-fill.svg";
import biPenFill from "bootstrap-icons/icons/pen-fill.svg";
import biBoxSeamFill from "bootstrap-icons/icons/box-seam-fill.svg";
import biCupFill from "bootstrap-icons/icons/cup-fill.svg";
import biWater from "bootstrap-icons/icons/water.svg";
import biBookFill from "bootstrap-icons/icons/book-fill.svg";
import biBasket2Fill from "bootstrap-icons/icons/basket2-fill.svg";
import biTreeFill from "bootstrap-icons/icons/tree-fill.svg";
import biBasket from "bootstrap-icons/icons/basket-fill.svg";
import biLeafFill from "bootstrap-icons/icons/leaf-fill.svg";
import biSnow2 from "bootstrap-icons/icons/snow2.svg";
import biEggFill from "bootstrap-icons/icons/egg-fill.svg";
import biHexagonFill from "bootstrap-icons/icons/hexagon-fill.svg";
import biCupStraw from "bootstrap-icons/icons/cup-straw.svg";
import biCookie from "bootstrap-icons/icons/cookie.svg";
import biCakeFill from "bootstrap-icons/icons/cake-fill.svg";
import biGenderMale from "bootstrap-icons/icons/gender-male.svg";
import biGenderFemale from "bootstrap-icons/icons/gender-female.svg";
import biCapsulePill from "bootstrap-icons/icons/capsule-pill.svg";
import biCloudHaze2Fill from "bootstrap-icons/icons/cloud-haze2-fill.svg";
import biBucketFill from "bootstrap-icons/icons/bucket-fill.svg";
import biTree from "bootstrap-icons/icons/tree.svg";
import biOctagonFill from "bootstrap-icons/icons/octagon-fill.svg";
import biFeather from "bootstrap-icons/icons/feather.svg";
import biRecordCircleFill from "bootstrap-icons/icons/record-circle-fill.svg";
import biSuitDiamondFill from "bootstrap-icons/icons/suit-diamond-fill.svg";
import biGem from "bootstrap-icons/icons/gem.svg";
import biScissors from "bootstrap-icons/icons/scissors.svg";
import biColumnsGap from "bootstrap-icons/icons/columns-gap.svg";
import biBox2Fill from "bootstrap-icons/icons/box2-fill.svg";
import biLayersFill from "bootstrap-icons/icons/layers-fill.svg";
import biGrid3x3 from "bootstrap-icons/icons/grid-3x3.svg";
import biFire from "bootstrap-icons/icons/fire.svg";
import biFlower1 from "bootstrap-icons/icons/flower1.svg";
import biBasket3Fill from "bootstrap-icons/icons/basket3-fill.svg";
import biMagic from "bootstrap-icons/icons/magic.svg";
import biHouseHeartFill from "bootstrap-icons/icons/house-heart-fill.svg";

/** Static image assets available to the game (id -> bundled URL). */
export const asset_catalog: Record<string, string> = {
    hero: heroUrl,
    sprite_01: sprite01Url,
    champ_rune: champRune,
    champ_ivy: champIvy,
    champ_nyx: champNyx,
    champ_ash: champAsh,
    champ_fen: champFen,
    champ_sol: champSol,
    champ_wall: champWall,
    champ_onn: champOnn,
    champ_voidspark: champVoidspark,
    champ_ean: champEan,

    gem_red: gemRed,
    gem_blue: gemBlue,
    gem_green: gemGreen,
    gem_yellow: gemYellow,
    gem_purple: gemPurple,
    gem_orange: gemOrange,
    gem_cyan: gemCyan,
    gem_white: gemWhite,

    art_firebolt: "/art/abilities/v1/firebolt.jpg",
    art_spear_thrust: "/art/abilities/v1/spear_thrust.jpg",
    art_barbed_tip: "/art/abilities/v1/barbed_tip.jpg",
    art_holy_mend: "/art/abilities/v1/holy_mend.jpg",
    art_veil_step: "/art/abilities/v1/veil_step.jpg",
    art_hex: "/art/abilities/v1/hex.jpg",
    art_cinder_burst: "/art/abilities/v1/cinder_burst.jpg",
    art_fissure: "/art/abilities/v1/fissure.jpg",
    art_tide_lash: "/art/abilities/v1/tide_lash.jpg",
    art_living_stream: "/art/abilities/v1/living_stream.jpg",
    art_lay_on_hands: "/art/abilities/v1/lay_on_hands.jpg",
    art_consecrate_strike: "/art/abilities/v1/consecrate_strike.jpg",
    art_riftwalk: "/art/abilities/v1/riftwalk.jpg",
    art_meditate: "/art/abilities/v1/meditate.jpg",
    art_confrontation: "/art/abilities/v1/confrontation.jpg",
    art_find_the_truth: "/art/abilities/v1/find_the_truth.jpg",
    art_corruption: "/art/abilities/v1/corruption.jpg",
    art_onn_hex: "/art/abilities/v1/onn_hex.jpg",
    art_summon_voidspark: "/art/abilities/v1/summon_voidspark.jpg",
    art_dark_atmosphere: "/art/abilities/v1/dark_atmosphere.jpg",
    art_grim_attack: "/art/abilities/v1/grim_attack.jpg",
    art_fatal_strike: "/art/abilities/v1/fatal_strike.jpg",
    art_saint_call: "/art/abilities/v1/saint_call.jpg",
    art_restore: "/art/abilities/v1/restore.jpg",
    art_mana_red: "/art/resources/v1/red.jpg",
    art_mana_green: "/art/resources/v1/green.jpg",
    art_mana_blue: "/art/resources/v1/blue.jpg",
    art_mana_yellow: "/art/resources/v1/yellow.jpg",
    art_mana_purple: "/art/resources/v1/purple.jpg",

    art_rts2_sun: biSunFill,
    art_rts2_shade: biCloudFill,
    art_rts2_lounge_chair: biLampFill,
    art_rts2_body: biPersonStanding,
    art_rts2_music: biMusicNoteBeamed,
    art_rts2_home: biHouseFill,
    art_rts2_ease: biEmojiSmileFill,
    art_rts2_breeze: biWind,
    art_rts2_water: biDropletFill,
    art_rts2_hot_water: biDropletHalf,
    art_rts2_coffee: biNutFill,
    art_rts2_mug: biCup,
    art_rts2_coffee_beverage: biCupHotFill,
    art_rts2_fruit: biTreeFill,
    art_rts2_flour: biBasket,
    art_rts2_herb: biLeafFill,
    art_rts2_salt: biSnow2,
    art_rts2_egg: biEggFill,
    art_rts2_honey: biHexagonFill,
    art_rts2_juice: biCupStraw,
    art_rts2_dough: biCookie,
    art_rts2_cake: biCakeFill,
    art_rts2_pollen: biGenderMale,
    art_rts2_ovule: biGenderFemale,
    art_rts2_remedy: biCapsulePill,
    art_rts2_wool: biCloudHaze2Fill,
    art_rts2_clay: biBucketFill,
    art_rts2_wood: biTree,
    art_rts2_stone: biOctagonFill,
    art_rts2_silk: biFeather,
    art_rts2_pearl: biRecordCircleFill,
    art_rts2_amber: biSuitDiamondFill,
    art_rts2_crystal: biGem,
    art_rts2_thread: biScissors,
    art_rts2_plank: biColumnsGap,
    art_rts2_pot: biBox2Fill,
    art_rts2_glass: biLayersFill,
    art_rts2_quilt: biGrid3x3,
    art_rts2_lantern: biFire,
    art_rts2_vase: biFlower1,
    art_rts2_banquet: biBasket3Fill,
    art_rts2_charm: biMagic,
    art_rts2_bed: biHouseHeartFill,
    art_rts2_heat: biThermometerSun,
    art_rts2_fun: biBalloonFill,
    art_rts2_peace: biPeaceFill,
    art_rts2_taste: biEggFried,
    art_rts2_sleep: biMoonStarsFill,
    art_rts2_laugh: biEmojiLaughingFill,
    art_rts2_elegant: biBrilliance,
    art_rts2_sassy: biEmojiSunglassesFill,
    art_rts2_smart: biLightbulbFill,
    art_rts2_serious: biBriefcaseFill,
    art_rts2_curiosity: biBinocularsFill,
    art_rts2_berry: biHeartFill,
    art_rts2_leaf: biLeaf,
    art_rts2_nut: biCircleHalf,
    art_rts2_milk: biDroplet,
    art_rts2_reed: biFlower2,
    art_rts2_cotton: biSnow3,
    art_rts2_sand: biGrid3x3GapFill,
    art_rts2_iron: biMagnetFill,
    art_rts2_cocoa: biSuitSpadeFill,
    art_rts2_rice: biDice5Fill,
    art_rts2_oil: biMoisture,
    art_rts2_paper: biFileEarmarkTextFill,
    art_rts2_cloth: biStickyFill,
    art_rts2_ink: biPenFill,
    art_rts2_butter: biBoxSeamFill,
    art_rts2_tea: biCupFill,
    art_rts2_soap: biWater,
    art_rts2_book: biBookFill,
    art_rts2_picnic: biBasket2Fill,

    art_room_outdoor_forest: "/art/rooms/v1/outdoor-forest.jpg",
    art_room_outdoor_garden: "/art/rooms/v1/outdoor-garden.jpg",
    art_room_outdoor_field: "/art/rooms/v1/outdoor-field.jpg",
    art_room_inside_fancy_livingroom: "/art/rooms/v1/inside-fancy-livingroom.jpg",
    art_room_inside_kitchen: "/art/rooms/v1/inside-kitchen.jpg",
    art_room_inside_bedroom: "/art/rooms/v1/inside-bedroom.jpg",
    art_room_inside_blacksmith: "/art/rooms/v1/inside-blacksmith.jpg",
    art_room_inside_church_hall: "/art/rooms/v1/inside-church-hall.jpg",
    art_room_threshold_courtyard: "/art/rooms/v1/threshold-courtyard.jpg",
    art_room_threshold_porch: "/art/rooms/v1/threshold-porch.jpg",
    art_room_wildcard_clearing: "/art/rooms/v1/wildcard-clearing.jpg",
    art_room_wildcard_passage: "/art/rooms/v1/wildcard-passage.jpg",
};

/** Match-3 gem asset ids in a stable order. */
export const gem_asset_ids = [
    "gem_red",
    "gem_blue",
    "gem_green",
    "gem_yellow",
    "gem_purple",
    "gem_orange",
    "gem_cyan",
    "gem_white",
] as const;

export type gem_asset_id_type = (typeof gem_asset_ids)[number];

/** Ring FX / chip palette [light, main, dark] per gem asset (vivid). */
export const gem_fx_palettes: Record<gem_asset_id_type, [string, string, string]> = {
    gem_red: ["#ff6b6b", "#ff0040", "#8b001f"],
    gem_blue: ["#5cdbff", "#0066ff", "#002a99"],
    gem_green: ["#7dff8a", "#00e64d", "#007a29"],
    gem_yellow: ["#fff566", "#ffdd00", "#c9a000"],
    gem_purple: ["#e070ff", "#b300ff", "#5c0080"],
    gem_orange: ["#ffb347", "#ff6200", "#b33f00"],
    gem_cyan: ["#7fffff", "#00f0ff", "#008899"],
    gem_white: ["#ffffff", "#f0f4ff", "#8890aa"],
};

const default_gem_palette: [string, string, string] = ["#ffe066", "#ff3d00", "#990000"];

export function gem_fx_palette(asset_id: string | undefined): [string, string, string] {
    if (asset_id && asset_id in gem_fx_palettes) {
        return gem_fx_palettes[asset_id as gem_asset_id_type];
    }
    return default_gem_palette;
}
