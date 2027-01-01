// Kalistenika rozłożona na kroki: każda umiejętność to lista ćwiczeń z bazy od najłatwiejszego do najtrudniejszego.
// To orientacyjna kolejność nauki, a nie lista do zaliczenia: kilka sąsiednich kroków można ćwiczyć równolegle.
export interface Skill { id: string; name: string; steps: string[] }

export const SKILLS: Skill[] = [
  { id: 'stanie', name: 'Stanie na rękach', steps: [
    'wrist_rocks', 'handstand_shoulder_open', 'handstand_line', 'handstand_pike_box', 'wall_walk', 'handstand_head_tripod', 'handstand_head', 'handstand_bail', 'handstand_wall', 'handstand_chest_wall',
    'handstand_shrug', 'handstand_weight_shift', 'handstand_scissor', 'handstand_heel_pull', 'handstand_toe_pull', 'handstand_wall_side_walk', 'handstand_tap', 'handstand_forearm_wall', 'handstand_forearm',
    'handstand_kick', 'handstand_tuck_jump', 'handstand', 'handstand_straddle', 'handstand_split', 'handstand_stag', 'handstand_diamond', 'handstand_tuck', 'handstand_pike', 'handstand_walk', 'handstand_shape_change',
    'handstand_pirouette', 'handstand_hop', 'handstand_mexican', 'handstand_one_arm_wall', 'handstand_one_arm_fingers', 'handstand_one_arm'] },
  { id: 'paraletki', name: 'Stanie na paraletkach', steps: [
    'wrist_rocks', 'paralettes_support', 'paralettes_support_scap', 'frog_paralettes', 'handstand_pike_box_paralettes', 'handstand_wall_paralettes', 'handstand_shrug_paralettes', 'handstand_heel_pull_paralettes',
    'handstand_kick_paralettes', 'handstand_paralettes', 'handstand_straddle_paralettes', 'handstand_tuck_paralettes', 'handstand_weight_shift_paralettes', 'handstand_press_bent_paralettes', 'handstand_press_tuck_paralettes',
    'handstand_press_paralettes', 'handstand_to_lsit', 'handstand_press_lsit', 'handstand_walk_paralettes', 'handstand_one_arm_paralettes'] },
  { id: 'press', name: 'Wejście siłowe na ręce', steps: [
    'straddle_leg_lift', 'l_sit_leg_lift', 'frog_stand', 'frog_straight', 'handstand_press_wall', 'handstand_press_negative', 'handstand_press_elevated', 'frog_to_handstand', 'handstand_press_bent', 'handstand_press_tuck', 'handstand_press', 'handstand_press_pike', 'handstand_press_lsit'] },
  { id: 'hspu', name: 'Pompki w staniu na rękach', steps: [
    'dolphin_pushup', 'pike_pushup', 'pike_pushup_elevated', 'pike_pushup_paralettes', 'hspu_headstand', 'hspu_negative', 'hspu_partial', 'hspu_kipping', 'hspu_wall', 'hspu_wide', 'hspu_close', 'hspu_chest_wall',
    'hspu_negative_paralettes', 'hspu_deep', 'hspu_archer', 'hspu_free', 'hspu_free_paralettes', 'tiger_bend_negative', 'tiger_bend', 'pushup_90'] },
  { id: 'muscleup', name: 'Muscle up', steps: [
    'active_hang', 'scap_pullup', 'australian_row', 'pullup', 'dips_support_bar', 'dips_bar', 'pullup_explosive', 'pullup_chest_bar', 'muscle_up_transition', 'muscle_up_box', 'muscle_up_swing', 'muscle_up_negative', 'muscle_up_band', 'muscle_up_jump',
    'pullup_waist', 'muscle_up_kip', 'muscle_up', 'dead_hang_false_grip', 'pullup_false_high', 'muscle_up_strict', 'muscle_up_wide', 'muscle_up_close', 'muscle_up_lsit', 'muscle_up_clap'] },
  { id: 'podciaganie', name: 'Podciąganie', steps: [
    'dead_hang', 'active_hang', 'scap_pullup', 'australian_row', 'australian_row_elevated', 'pullup_top_hold', 'pullup_negative', 'pullup_band', 'chinup', 'pullup', 'pullup_pause', 'pullup_lsit', 'pullup_explosive',
    'pullup_uneven', 'pullup_typewriter', 'pullup_archer', 'scap_pullup_one_arm', 'pullup_one_arm_hold', 'pullup_one_arm_assisted', 'pullup_one_arm_negative', 'chinup_one_arm', 'pullup_one_arm'] },
  { id: 'planche', name: 'Planche', steps: [
    'wrist_rocks', 'pushup_scap', 'planche_scap_lean', 'planche_lean', 'planche_lean_paralettes', 'frog_stand', 'frog_straight', 'planche_lean_elevated', 'pseudo_planche_pu', 'planche_lean_pushup', 'planche_tuck_hops', 'planche_band', 'planche_tuck', 'planche_tuck_raise',
    'planche_pushup_tuck', 'planche_leg_ext', 'planche_adv_tuck', 'planche_negative', 'planche_one_leg', 'planche_half', 'planche_straddle', 'planche_straddle_pushup', 'planche_full', 'planche_pushup', 'planche_raise', 'planche_one_arm'] },
  { id: 'frontlever', name: 'Front lever', steps: [
    'active_hang', 'scap_pullup', 'hollow_hold', 'front_lever_tuck', 'front_lever_scap', 'front_lever_tuck_raise', 'front_lever_row_tuck', 'front_lever_band', 'front_lever_negative', 'front_lever_adv_tuck', 'front_lever_leg_ext', 'front_lever_row_adv',
    'front_lever_one_leg', 'front_lever_half', 'front_lever_straddle', 'front_lever', 'front_lever_raise', 'ice_cream_maker', 'front_lever_row_straddle', 'front_lever_row', 'front_lever_touch', 'front_lever_one_arm'] },
  { id: 'backlever', name: 'Back lever', steps: [
    'active_hang', 'hang_inverted', 'german_hang', 'skin_the_cat', 'back_lever_tuck', 'back_lever_negative', 'back_lever_adv_tuck', 'back_lever_one_leg', 'back_lever_half', 'back_lever_straddle', 'back_lever', 'back_lever_pull'] },
  { id: 'lsit', name: 'L-sit i V-sit', steps: [
    'paralettes_support', 'dips_support_hold', 'l_sit_leg_lift', 'l_sit_tuck', 'l_sit_one_leg', 'l_sit_leg_ext', 'l_sit', 'l_sit_straddle', 'l_sit_pass', 'pushup_shoot', 'l_sit_planche_tuck', 'l_sit_to_v', 'l_sit_v', 'l_sit_manna'] },
  { id: 'flaga', name: 'Ludzka flaga', steps: [
    'side_plank_high', 'side_plank_star', 'human_flag_support', 'human_flag_tuck', 'human_flag_negative', 'human_flag_one_leg', 'human_flag_straddle', 'human_flag', 'human_flag_raise'] },
  { id: 'dipy', name: 'Dipy', steps: [
    'bench_dips', 'dips_support_hold', 'dips_scap', 'dips_negative', 'dips_band', 'dips_triceps', 'dips_chest', 'dips_pause', 'dips_deep', 'dips_bar', 'dips_lsit', 'dips_korean', 'dips_russian', 'dips_archer', 'dips_clap'] },
  { id: 'pompka1', name: 'Pompka na jednej ręce', steps: [
    'pushup_wall', 'pushup_incline', 'pushup_knee', 'pushup_negative', 'pushup', 'pushup_close', 'pushup_diamond', 'pushup_staggered', 'pushup_decline', 'pushup_archer', 'pushup_typewriter', 'pushup_one_arm_incline', 'pushup_one_arm_negative', 'pushup_one_arm'] },
  { id: 'kolka', name: 'Kółka', steps: [
    'rings_row', 'pushup_rings', 'dips_support_rings', 'dips_support_rings_rto', 'pullup_rings', 'l_sit_rings', 'dips_rings', 'pushup_rings_rto', 'dips_rings_rto', 'pullup_rings_false', 'muscle_up_rings_transition', 'muscle_up_rings_negative', 'muscle_up_rings_kip', 'muscle_up_rings',
    'rings_shoulder_stand', 'rings_roll_fwd', 'rings_roll_back', 'planche_tuck_rings', 'handstand_rings', 'hspu_rings', 'iron_cross_band', 'iron_cross_negative', 'iron_cross', 'iron_cross_inverted', 'maltese_planche', 'victorian_lever'] },
  { id: 'pistol', name: 'Przysiad na jednej nodze', steps: [
    'squat_bw', 'lunge_split_bw', 'bulgarian_bw', 'step_up_bw', 'cossack_squat', 'wall_sit_single', 'pistol_assisted', 'pistol_box', 'pistol_negative', 'pistol_skater', 'shrimp_assisted', 'pistol', 'shrimp_squat', 'pistol_dragon'] },
  { id: 'mostek', name: 'Mostek', steps: ['glute_bridge', 'superman', 'handstand_shoulder_open', 'bridge_hold_short', 'bridge_hold_full', 'bridge_hold_pushup', 'bridge_hold_wall'] },
  { id: 'dragonflag', name: 'Dragon flag', steps: ['dead_bug', 'hollow_hold', 'leg_raise_lying', 'dragon_flag_tuck', 'dragon_flag_one_leg', 'dragon_flag_negative', 'dragon_flag'] }
];
