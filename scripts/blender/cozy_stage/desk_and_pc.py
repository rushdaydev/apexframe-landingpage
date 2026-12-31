"""Creator desk battlestation: monitor, keyboard + coiled cable + wrist rest, right-hand mouse, headset, desk accessories, and open-chamber gaming PC."""

import math
from cozy_stage.primitives import (
    create_box,
    create_cylinder,
    create_fan_rotor,
    create_sphere,
    create_torus,
    create_tube_curve,
    join_objects,
)


def build_desk_and_pc(mats, prop_parts):
    # Chunky Creator Desk
    desk_cx, desk_cy = -1.24, 0.44
    prop_parts.append(create_box("Desk_Top", (0.86, 1.76, 0.105), (desk_cx, desk_cy, 0.695), mat=mats["oak_desk"], bevel=0.03, segments=4))
    for lx, ly in [(-1.58, -0.34), (-0.90, -0.34), (-1.58, 1.22), (-0.90, 1.22)]:
        prop_parts.append(create_cylinder(f"DeskLeg_{lx}_{ly}", 0.04, 0.65, (lx, ly, 0.325), mat=mats["oak_trim"], vertices=18, bevel=0.01))

    # Monitor Riser + Pastel Monitor with Mascot Screen
    prop_parts.append(create_box("Monitor_Riser", (0.24, 0.86, 0.045), (-1.45, 0.42, 0.77), mat=mats["oak_trim"], bevel=0.012))
    prop_parts.append(create_box("Monitor_RiserLegL", (0.20, 0.04, 0.06), (-1.45, 0.04, 0.75), mat=mats["oak_trim"], bevel=0.008))
    prop_parts.append(create_box("Monitor_RiserLegR", (0.20, 0.04, 0.06), (-1.45, 0.80, 0.75), mat=mats["oak_trim"], bevel=0.008))

    prop_parts.append(create_box("Monitor_StandBase", (0.16, 0.24, 0.028), (-1.47, 0.42, 0.805), mat=mats["cream"], bevel=0.01))
    prop_parts.append(create_box("Monitor_Neck", (0.055, 0.075, 0.16), (-1.49, 0.42, 0.89), mat=mats["cream"], bevel=0.01))
    prop_parts.append(create_box("Monitor_Frame", (0.085, 0.74, 0.48), (-1.45, 0.42, 1.14), mat=mats["lilac"], bevel=0.032, segments=4))
    prop_parts.append(create_box("Monitor_Screen", (0.03, 0.64, 0.39), (-1.402, 0.42, 1.14), mat=mats["screen"], bevel=0.008))
    prop_parts.append(create_sphere("Screen_MascotHead", 0.085, (0.22, 1.0, 0.95), (-1.384, 0.42, 1.15), mat=mats["blush"], segments=18, rings=12))
    prop_parts.append(create_sphere("Screen_MascotEarL", 0.032, (0.22, 1.0, 1.0), (-1.384, 0.36, 1.22), mat=mats["blush"], segments=12, rings=8))
    prop_parts.append(create_sphere("Screen_MascotEarR", 0.032, (0.22, 1.0, 1.0), (-1.384, 0.48, 1.22), mat=mats["blush"], segments=12, rings=8))
    prop_parts.append(create_sphere("Screen_EyeL", 0.012, (0.3, 1.0, 1.0), (-1.366, 0.39, 1.155), mat=mats["slate"], segments=10, rings=8))
    prop_parts.append(create_sphere("Screen_EyeR", 0.012, (0.3, 1.0, 1.0), (-1.366, 0.45, 1.155), mat=mats["slate"], segments=10, rings=8))
    prop_parts.append(create_sphere("Screen_CheekL", 0.016, (0.25, 1.1, 0.8), (-1.368, 0.365, 1.135), mat=mats["coral"], segments=10, rings=8))
    prop_parts.append(create_sphere("Screen_CheekR", 0.016, (0.25, 1.1, 0.8), (-1.368, 0.475, 1.135), mat=mats["coral"], segments=10, rings=8))
    prop_parts.append(create_box("Screen_TopBar", (0.012, 0.56, 0.035), (-1.386, 0.42, 1.30), mat=mats["lilac"], bevel=0.004))
    prop_parts.append(create_box("Screen_Pill1", (0.012, 0.14, 0.045), (-1.386, 0.22, 1.02), mat=mats["mint"], bevel=0.005))
    prop_parts.append(create_box("Screen_Pill2", (0.012, 0.18, 0.045), (-1.386, 0.42, 1.02), mat=mats["butter"], bevel=0.005))
    prop_parts.append(create_box("Screen_Pill3", (0.012, 0.12, 0.045), (-1.386, 0.60, 1.02), mat=mats["coral"], bevel=0.005))

    # Monitor Riser Collectibles (Mini Bunny, Retro Digital Clock, Tiny Succulent)
    bx_f, by_f = -1.39, 0.17
    prop_parts.append(create_sphere("BunnyFig_Body", 0.036, (0.95, 0.95, 1.08), (bx_f, by_f, 0.824), mat=mats["cream"], segments=16, rings=10))
    prop_parts.append(create_sphere("BunnyFig_Head", 0.038, (1.0, 1.05, 0.95), (bx_f, by_f, 0.872), mat=mats["cream"], segments=16, rings=10))
    prop_parts.append(create_sphere("BunnyFig_EarL", 0.013, (0.75, 0.75, 2.2), (bx_f, by_f - 0.016, 0.916), (0.14, 0, 0), mat=mats["cream"], segments=12, rings=8))
    prop_parts.append(create_sphere("BunnyFig_EarR", 0.013, (0.75, 0.75, 2.2), (bx_f, by_f + 0.016, 0.916), (-0.14, 0, 0), mat=mats["cream"], segments=12, rings=8))
    prop_parts.append(create_sphere("BunnyFig_EyeL", 0.0055, (0.5, 1.0, 1.0), (bx_f + 0.035, by_f - 0.012, 0.876), mat=mats["slate"], segments=8, rings=6))
    prop_parts.append(create_sphere("BunnyFig_EyeR", 0.0055, (0.5, 1.0, 1.0), (bx_f + 0.035, by_f + 0.012, 0.876), mat=mats["slate"], segments=8, rings=6))
    prop_parts.append(create_sphere("BunnyFig_CheekL", 0.007, (0.4, 1.1, 0.8), (bx_f + 0.034, by_f - 0.022, 0.866), mat=mats["blush"], segments=8, rings=6))
    prop_parts.append(create_sphere("BunnyFig_CheekR", 0.007, (0.4, 1.1, 0.8), (bx_f + 0.034, by_f + 0.022, 0.866), mat=mats["blush"], segments=8, rings=6))

    clx, cly = -1.40, 0.68
    prop_parts.append(create_box("DeskClock_Body", (0.062, 0.115, 0.068), (clx, cly, 0.828), (0, 0, -0.18), mat=mats["blush_soft"], bevel=0.014, segments=3))
    prop_parts.append(create_box("DeskClock_Screen", (0.012, 0.088, 0.044), (clx + 0.028, cly - 0.005, 0.828), (0, 0, -0.18), mat=mats["slate"], bevel=0.004))
    for d_off in [-0.024, -0.010, 0.010, 0.024]:
        prop_parts.append(create_box(f"DeskClock_Digit_{d_off}", (0.004, 0.009, 0.020), (clx + 0.035, cly - 0.005 + d_off, 0.828), (0, 0, -0.18), mat=mats["pc_rgb_mint"], bevel=0.001))
    prop_parts.append(create_cylinder("DeskClock_KnobL", 0.012, 0.010, (clx, cly - 0.032, 0.865), mat=mats["butter"], vertices=14, bevel=0.003))
    prop_parts.append(create_cylinder("DeskClock_KnobR", 0.012, 0.010, (clx, cly + 0.032, 0.865), mat=mats["butter"], vertices=14, bevel=0.003))

    sux, suy = -1.40, 0.80
    prop_parts.append(create_cylinder("MiniSucc_Pot", 0.026, 0.040, (sux, suy, 0.813), mat=mats["terracotta"], vertices=16, bevel=0.006))
    for s_i in range(5):
        ang = s_i * (2.0 * math.pi / 5.0)
        prop_parts.append(
            create_sphere(
                f"MiniSucc_Leaf_{s_i}",
                0.016,
                (1.2, 0.75, 0.55),
                (sux + math.cos(ang) * 0.014, suy + math.sin(ang) * 0.014, 0.840),
                (0, 0.3, ang),
                mat=mats["leaf"],
                segments=10,
                rings=8,
            )
        )
    prop_parts.append(create_sphere("MiniSucc_Center", 0.013, (1.0, 1.0, 0.8), (sux, suy, 0.845), mat=mats["mint"], segments=10, rings=8))

    # Sticky Notes on Left Wall around Monitor
    sticky_specs = [
        ((-1.69, 0.02, 1.34), 0.09, "butter", 0.08),
        ((-1.69, 0.05, 1.22), 0.085, "mint", -0.06),
        ((-1.69, 0.86, 1.38), 0.09, "blush", -0.10),
        ((-1.69, 0.92, 1.25), 0.08, "sky", 0.05),
    ]
    for idx, (pos, sz, m_key, rx) in enumerate(sticky_specs):
        prop_parts.append(create_box(f"StickyNote_{idx}", (0.012, sz, sz), pos, (rx, 0, 0), mat=mats[m_key], bevel=0.003))

    # Mechanical Keyboard + Coiled Aviator Cable + Wrist Rest + Desk Mat + Right-Handed Mouse
    prop_parts.append(create_box("DeskMat", (0.36, 0.74, 0.014), (-1.04, 0.42, 0.752), mat=mats["lilac"], bevel=0.006))
    prop_parts.append(create_box("Keyboard_Base", (0.165, 0.44, 0.028), (-1.08, 0.34, 0.768), (0, 0.06, 0), mat=mats["lilac_deep"], bevel=0.01))
    for row_i, row_x in enumerate([-1.125, -1.08, -1.035]):
        for col_j in range(9):
            ky = 0.168 + col_j * 0.043
            k_mat = mats["blush"] if (col_j == 0 or col_j == 8) else (mats["butter"] if (row_i == 2 and col_j == 4) else mats["cream"])
            prop_parts.append(create_box(f"Key_{row_i}_{col_j}", (0.032, 0.033, 0.016), (row_x, ky, 0.788), (0, 0.06, 0), mat=k_mat, bevel=0.004))
    prop_parts.append(create_box("WristRest", (0.062, 0.42, 0.019), (-0.955, 0.34, 0.764), mat=mats["blush_soft"], bevel=0.009, segments=3))

    prop_parts.append(create_cylinder("KB_Connector", 0.009, 0.024, (-1.175, 0.34, 0.764), (0, math.pi / 2, 0), mat=mats["cream"], vertices=12, bevel=0.002))
    prop_parts.append(create_tube_curve("KB_CableLead", [(-1.186, 0.34, 0.762), (-1.220, 0.34, 0.759), (-1.225, 0.30, 0.761)], 0.0055, mats["blush"]))
    for c_i in range(8):
        cy_coil = 0.295 - c_i * 0.014
        prop_parts.append(create_torus(f"KB_Coil_{c_i}", 0.010, 0.0038, (-1.228, cy_coil, 0.763), (math.pi / 2, 0, 0), mat=mats["blush"], major_seg=14, minor_seg=8))
    prop_parts.append(create_cylinder("KB_AviatorPlug", 0.009, 0.034, (-1.228, 0.165, 0.763), (math.pi / 2, 0, 0), mat=mats["cream"], vertices=12, bevel=0.002))
    prop_parts.append(create_tube_curve("KB_CableTail", [(-1.228, 0.148, 0.762), (-1.27, 0.145, 0.759), (-1.36, 0.19, 0.758)], 0.0055, mats["cream"]))

    mouse_x, mouse_y = -1.04, 0.71
    prop_parts.append(create_sphere("Mouse_Body", 0.048, (1.28, 0.86, 0.56), (mouse_x, mouse_y, 0.774), mat=mats["sky"], segments=18, rings=12))
    prop_parts.append(create_cylinder("Mouse_Wheel", 0.011, 0.012, (mouse_x - 0.026, mouse_y, 0.796), (math.pi / 2, 0, 0), mat=mats["cream"], vertices=14, bevel=0.003))

    # Sculpted Over-Ear Headphones on Wooden Stand (separate hoverable prop)
    hp_x, hp_y = -1.25, -0.06
    hp_yaw = math.radians(22)
    ca, sa = math.cos(hp_yaw), math.sin(hp_yaw)

    def hp_pt(lx, ly, lz):
        return (hp_x + lx * ca - ly * sa, hp_y + lx * sa + ly * ca, lz)

    hp_parts = [
        create_cylinder("HP_Base", 0.072, 0.020, (hp_x, hp_y, 0.757), mat=mats["oak_trim"], vertices=24, bevel=0.007),
        create_cylinder("HP_BaseRing", 0.054, 0.009, (hp_x, hp_y, 0.772), mat=mats["oak_desk"], vertices=22, bevel=0.003),
        create_cylinder("HP_Stem", 0.014, 0.236, (hp_x, hp_y, 0.895), mat=mats["oak_trim"], vertices=14, bevel=0.003),
        create_box("HP_Saddle", (0.042, 0.058, 0.018), (hp_x, hp_y, 1.015), (0, 0, hp_yaw), mat=mats["oak_desk"], bevel=0.006),
    ]
    arch_pts = []
    cushion_pts = []
    for k in range(11):
        theta = math.pi * (k / 10.0)
        ax = math.cos(theta) * 0.088
        az = 0.942 + math.sin(theta) * 0.095
        arch_pts.append(hp_pt(ax, 0.0, az))
        if 2 <= k <= 8:
            cushion_pts.append(hp_pt(ax * 0.92, 0.0, az - 0.008))
    hp_parts.append(create_tube_curve("HP_Arch", arch_pts, 0.0155, mats["sky"]))
    hp_parts.append(create_tube_curve("HP_HeadCushion", cushion_pts, 0.013, mats["cream"]))

    for side in (-1, 1):
        hp_parts.append(create_cylinder(f"HP_Slider_{side}", 0.007, 0.046, hp_pt(side * 0.084, 0.0, 0.922), (0, side * 0.14, hp_yaw), mat=mats["cream"], vertices=12, bevel=0.002))
        hp_parts.append(create_sphere(f"HP_CupShell_{side}", 0.046, (0.52, 0.94, 1.12), hp_pt(side * 0.078, 0.0, 0.868), (0, side * 0.16, hp_yaw), mat=mats["sky"], segments=18, rings=12))
        hp_parts.append(create_sphere(f"HP_CupAccent_{side}", 0.030, (0.28, 0.80, 0.96), hp_pt(side * 0.100, 0.0, 0.868), (0, side * 0.16, hp_yaw), mat=mats["sky_deep"], segments=16, rings=10))
        hp_parts.append(create_sphere(f"HP_EarPad_{side}", 0.043, (0.42, 0.88, 1.06), hp_pt(side * 0.053, 0.0, 0.868), (0, side * 0.16, hp_yaw), mat=mats["cream"], segments=18, rings=12))
    prop_headphones = join_objects(hp_parts, "Prop_Headphones", pivot=(hp_x, hp_y, 0.745))

    # Front-Left Desk Accessories (Notepad, Gel Pen, Washi Tapes, Coaster, Daisy Vase)
    npx, npy, np_yaw = -1.03, -0.32, 0.18
    prop_parts.append(create_box("DeskPad_Cover", (0.155, 0.125, 0.012), (npx, npy, 0.754), (0, 0, np_yaw), mat=mats["blush"], bevel=0.004))
    prop_parts.append(create_box("DeskPad_Pages", (0.142, 0.114, 0.010), (npx + 0.002, npy, 0.761), (0, 0, np_yaw), mat=mats["cream"], bevel=0.003))
    prop_parts.append(create_box("DeskPad_Spine", (0.018, 0.126, 0.016), (npx - 0.072, npy - 0.012, 0.758), (0, 0, np_yaw), mat=mats["coral"], bevel=0.004))

    pen_ang = np_yaw + 0.65
    pen_cx, pen_cy = npx + 0.012, npy + 0.008
    cap_off = 0.062
    prop_parts.append(create_cylinder("DeskPen_Body", 0.0065, 0.135, (pen_cx, pen_cy, 0.772), (math.pi / 2, 0.0, pen_ang), mat=mats["mint"], vertices=12, bevel=0.002))
    prop_parts.append(create_cylinder("DeskPen_Cap", 0.0076, 0.036, (pen_cx + math.sin(pen_ang) * cap_off, pen_cy - math.cos(pen_ang) * cap_off, 0.772), (math.pi / 2, 0.0, pen_ang), mat=mats["cream"], vertices=12, bevel=0.002))

    wtx, wty = -1.24, -0.31
    prop_parts.append(create_torus("WashiTape_Bot", 0.026, 0.010, (wtx, wty, 0.758), mat=mats["butter"], major_seg=20, minor_seg=10))
    prop_parts.append(create_torus("WashiTape_Top", 0.023, 0.009, (wtx + 0.004, wty - 0.003, 0.775), mat=mats["mint"], major_seg=20, minor_seg=10))
    prop_parts.append(create_torus("WashiTape_Side", 0.024, 0.009, (wtx + 0.056, wty + 0.038, 0.757), mat=mats["lilac"], major_seg=20, minor_seg=10))

    prop_parts.append(create_cylinder("Mug_Coaster", 0.072, 0.009, (-1.03, -0.11, 0.752), mat=mats["cream"], vertices=24, bevel=0.004))

    vx, vy = -1.49, -0.05
    prop_parts.append(create_cylinder("Vase_Body", 0.044, 0.125, (vx, vy, 0.810), mat=mats["kraft"], vertices=18, bevel=0.016))
    for f_idx, (fx, fy, fz, fcol) in enumerate([
        (vx - 0.018, vy - 0.022, 0.96, "cream"),
        (vx + 0.024, vy + 0.012, 0.99, "butter"),
        (vx - 0.004, vy + 0.032, 0.935, "blush"),
    ]):
        prop_parts.append(create_tube_curve(f"Stem_{f_idx}", [(vx, vy, 0.855), (fx, fy, fz)], 0.006, mats["leaf"]))
        prop_parts.append(create_sphere(f"FlowerCenter_{f_idx}", 0.016, (1, 1, 0.7), (fx, fy, fz), mat=mats["gold_accent"], segments=10, rings=8))
        for p_i in range(5):
            ang = p_i * (2 * math.pi / 5)
            prop_parts.append(
                create_sphere(
                    f"Petal_{f_idx}_{p_i}",
                    0.016,
                    (1.1, 0.8, 0.5),
                    (fx + math.cos(ang) * 0.02, fy + math.sin(ang) * 0.02, fz),
                    mat=mats[fcol],
                    segments=8,
                    rings=6,
                )
            )

    # Detailed Open-Chamber Pastel Gaming PC Tower + 6 Separate Spinning Fan Rotors
    pc_x, pc_y = -1.30, 1.09
    for fx, fy in [(-1.46, 0.99), (-1.14, 0.99), (-1.46, 1.19), (-1.14, 1.19)]:
        prop_parts.append(create_cylinder(f"PC_Foot_{fx}_{fy}", 0.022, 0.016, (fx, fy, 0.755), mat=mats["slate"], vertices=14, bevel=0.003))

    prop_parts.append(create_box("PC_BottomCap", (0.45, 0.27, 0.042), (pc_x, pc_y, 0.782), mat=mats["lilac_deep"], bevel=0.015, segments=3))
    prop_parts.append(create_box("PC_TopCap", (0.45, 0.27, 0.042), (pc_x, pc_y, 1.226), mat=mats["lilac_deep"], bevel=0.015, segments=3))
    prop_parts.append(create_box("PC_RightWall", (0.44, 0.028, 0.44), (pc_x, 1.208, 1.004), mat=mats["lilac"], bevel=0.008, segments=3))
    prop_parts.append(create_box("PC_RearWall", (0.028, 0.26, 0.44), (-1.508, pc_y, 1.004), mat=mats["lilac"], bevel=0.008, segments=3))
    prop_parts.append(create_box("PC_FrontTop", (0.032, 0.265, 0.145), (-1.094, pc_y, 1.148), mat=mats["lilac"], bevel=0.010, segments=3))
    prop_parts.append(create_box("PC_FrontBot", (0.032, 0.265, 0.056), (-1.094, pc_y, 0.806), mat=mats["lilac"], bevel=0.010, segments=3))
    prop_parts.append(create_box("PC_FrontColL", (0.034, 0.044, 0.36), (-1.094, 0.980, 0.985), mat=mats["lilac"], bevel=0.008))
    prop_parts.append(create_box("PC_FrontColR", (0.034, 0.044, 0.36), (-1.094, 1.200, 0.985), mat=mats["lilac"], bevel=0.008))

    prop_parts.append(create_box("PC_EmblemHead", (0.012, 0.050, 0.040), (-1.075, pc_y, 1.145), mat=mats["lilac_deep"], bevel=0.005))
    prop_parts.append(create_box("PC_EmblemEarL", (0.012, 0.017, 0.020), (-1.075, pc_y - 0.017, 1.170), (0.32, 0, 0), mat=mats["lilac_deep"], bevel=0.003))
    prop_parts.append(create_box("PC_EmblemEarR", (0.012, 0.017, 0.020), (-1.075, pc_y + 0.017, 1.170), (-0.32, 0, 0), mat=mats["lilac_deep"], bevel=0.003))
    for g_i in range(8):
        gz = 0.848 + g_i * 0.030
        prop_parts.append(create_box(f"PC_FrontBar_{g_i}", (0.010, 0.180, 0.007), (-1.082, pc_y, gz), mat=mats["blush_soft"], bevel=0.002))

    prop_parts.append(create_box("PC_TopVentRecess", (0.28, 0.15, 0.010), (-1.33, pc_y, 1.244), mat=mats["lilac"], bevel=0.003))
    for v_i in range(7):
        vx_l = -1.44 + v_i * 0.036
        prop_parts.append(create_box(f"PC_TopLouver_{v_i}", (0.012, 0.132, 0.012), (vx_l, pc_y, 1.247), mat=mats["lilac_deep"], bevel=0.002))
    prop_parts.append(create_cylinder("PC_PowerBtn", 0.014, 0.008, (-1.135, 1.03, 1.248), mat=mats["pc_glow"], vertices=16, bevel=0.002))
    prop_parts.append(create_box("PC_USB_0", (0.010, 0.018, 0.006), (-1.135, 1.085, 1.247), mat=mats["slate"], bevel=0.001))
    prop_parts.append(create_box("PC_USB_1", (0.010, 0.018, 0.006), (-1.135, 1.115, 1.247), mat=mats["slate"], bevel=0.001))

    prop_parts.append(create_box("PC_WinColRear", (0.038, 0.032, 0.435), (-1.504, 0.972, 1.004), mat=mats["lilac_deep"], bevel=0.007))
    prop_parts.append(create_box("PC_WinColFront", (0.038, 0.032, 0.435), (-1.096, 0.972, 1.004), mat=mats["lilac_deep"], bevel=0.007))
    prop_parts.append(create_box("PC_WinRailTop", (0.44, 0.028, 0.024), (pc_x, 0.972, 1.206), mat=mats["lilac_deep"], bevel=0.005))
    prop_parts.append(create_box("PC_WinRailBot", (0.44, 0.028, 0.026), (pc_x, 0.972, 0.802), mat=mats["lilac_deep"], bevel=0.005))

    prop_parts.append(create_box("PC_LED_Top", (0.34, 0.014, 0.010), (pc_x, 0.992, 1.196), mat=mats["pc_glow"], bevel=0.002))
    prop_parts.append(create_box("PC_LED_Bot", (0.30, 0.014, 0.010), (-1.33, 0.992, 0.858), mat=mats["pc_glow"], bevel=0.002))

    prop_parts.append(create_box("PC_Mobo", (0.34, 0.016, 0.345), (-1.32, 1.182, 1.022), mat=mats["blush_soft"], bevel=0.004))
    prop_parts.append(create_box("PC_Mobo_VRM_Top", (0.14, 0.024, 0.026), (-1.33, 1.168, 1.158), mat=mats["cream"], bevel=0.005))
    prop_parts.append(create_box("PC_Mobo_IO", (0.042, 0.028, 0.13), (-1.455, 1.166, 1.105), mat=mats["cream"], bevel=0.006))
    prop_parts.append(create_box("PC_PSUShroud", (0.325, 0.195, 0.056), (-1.332, 1.090, 0.828), mat=mats["cream"], bevel=0.008))
    prop_parts.append(create_box("PC_PSUAccent", (0.15, 0.008, 0.018), (-1.332, 0.990, 0.828), mat=mats["lilac"], bevel=0.003))

    prop_parts.append(create_box("PC_RAM_0", (0.011, 0.026, 0.088), (-1.245, 1.162, 1.088), mat=mats["cream"], bevel=0.002))
    prop_parts.append(create_box("PC_RAM_0_RGB", (0.009, 0.008, 0.084), (-1.245, 1.147, 1.088), mat=mats["pc_glow"], bevel=0.001))
    prop_parts.append(create_box("PC_RAM_1", (0.011, 0.026, 0.088), (-1.224, 1.162, 1.088), mat=mats["cream"], bevel=0.002))
    prop_parts.append(create_box("PC_RAM_1_RGB", (0.009, 0.008, 0.084), (-1.224, 1.147, 1.088), mat=mats["pc_rgb_mint"], bevel=0.001))

    prop_parts.append(create_box("PC_AIO_Block", (0.068, 0.044, 0.068), (-1.325, 1.152, 1.086), mat=mats["cream"], bevel=0.010))
    prop_parts.append(create_torus("PC_AIO_Ring", 0.021, 0.0045, (-1.325, 1.129, 1.086), (math.pi / 2, 0, 0), mat=mats["pc_glow"], major_seg=20, minor_seg=8))
    prop_parts.append(create_box("PC_Radiator", (0.31, 0.135, 0.026), (-1.31, 1.095, 1.192), mat=mats["cream"], bevel=0.005))
    prop_parts.append(create_tube_curve("PC_AIOTube_0", [(-1.292, 1.148, 1.102), (-1.225, 1.108, 1.135), (-1.185, 1.095, 1.184)], 0.0085, mats["cream"]))
    prop_parts.append(create_tube_curve("PC_AIOTube_1", [(-1.292, 1.148, 1.076), (-1.212, 1.092, 1.112), (-1.168, 1.088, 1.184)], 0.0085, mats["cream"]))

    gpu_y, gpu_z = 1.036, 0.946
    prop_parts.append(create_box("PC_GPU_Shroud", (0.295, 0.036, 0.104), (-1.315, gpu_y, gpu_z), mat=mats["cream"], bevel=0.010, segments=3))
    prop_parts.append(create_box("PC_GPU_Backplate", (0.285, 0.010, 0.098), (-1.315, gpu_y + 0.020, gpu_z), mat=mats["lilac_deep"], bevel=0.003))
    prop_parts.append(create_box("PC_GPU_LightBar", (0.23, 0.008, 0.010), (-1.315, gpu_y - 0.016, gpu_z + 0.044), mat=mats["pc_glow"], bevel=0.002))
    prop_parts.append(create_box("PC_GPU_Bracket", (0.28, 0.044, 0.012), (-1.315, gpu_y + 0.005, 0.888), mat=mats["lilac"], bevel=0.003))

    pc_spinning_fans = []
    for g_idx, gx in enumerate([-1.406, -1.315, -1.224]):
        prop_parts.append(create_cylinder(f"PC_GPU_FanWell_{g_idx}", 0.038, 0.008, (gx, gpu_y - 0.016, gpu_z - 0.003), (math.pi / 2, 0, 0), mat=mats["slate"], vertices=22, bevel=0.001))
        prop_parts.append(create_torus(f"PC_GPU_FanTrim_{g_idx}", 0.039, 0.004, (gx, gpu_y - 0.019, gpu_z - 0.003), (math.pi / 2, 0, 0), mat=mats["lilac"], major_seg=22, minor_seg=8))
        pc_spinning_fans.append(create_fan_rotor(f"PC_GPUFan_{g_idx}", (gx, gpu_y - 0.021, gpu_z - 0.003), 0.035, "Y", mats["cream"], mats["blush"]))

    case_fan_specs = [
        ("PC_CaseFan_Rear",     (-1.484, 1.088, 1.090), +1, "pc_glow"),
        ("PC_CaseFan_FrontTop", (-1.128, 1.088, 1.018), +1, "pc_rgb_mint"),
        ("PC_CaseFan_FrontBot", (-1.128, 1.088, 0.902), +1, "pc_glow"),
    ]
    for cf_name, cf_pos, face_dir, ring_mat_key in case_fan_specs:
        fx, fy, fz = cf_pos
        prop_parts.append(create_box(f"{cf_name}_Housing", (0.016, 0.096, 0.096), cf_pos, mat=mats["cream"], bevel=0.006))
        prop_parts.append(create_cylinder(f"{cf_name}_Well", 0.042, 0.012, (fx, fy, fz), (0, math.pi / 2, 0), mat=mats["slate"], vertices=22, bevel=0.001))
        prop_parts.append(create_torus(f"{cf_name}_Ring", 0.042, 0.0045, (fx + face_dir * 0.009, fy, fz), (0, math.pi / 2, 0), mat=mats[ring_mat_key], major_seg=22, minor_seg=8))
        pc_spinning_fans.append(create_fan_rotor(cf_name, (fx + face_dir * 0.010, fy, fz), 0.038, "X", mats["cream"], mats["blush"]))

    return prop_headphones, pc_spinning_fans
