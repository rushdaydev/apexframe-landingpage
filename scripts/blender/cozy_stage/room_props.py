"""Room storytelling furniture, wall decor, pet corner, interactive props, and wooden navigation signposts."""

import math
import bpy
from cozy_stage.primitives import (
    create_3d_text,
    create_box,
    create_catenary_lights,
    create_cylinder,
    create_sphere,
    create_torus,
    create_tube_curve,
    join_objects,
)
from cozy_stage.room_shell import SIGNPOST_X, SIGNPOST_Y


def build_room_props(mats, prop_parts):
    # Under-Desk Cozy Storytelling Nook
    box_stack = [
        ((-1.26, -0.18, 0.10), (0.34, 0.28, 0.20), 0.05),
        ((-1.25, -0.16, 0.28), (0.30, 0.25, 0.16), -0.08),
        ((-1.27, -0.19, 0.42), (0.26, 0.22, 0.12), 0.12),
    ]
    for idx, (pos, sz, rz) in enumerate(box_stack):
        prop_parts.append(create_box(f"KraftBox_{idx}", sz, pos, (0, 0, rz), mat=mats["kraft"], bevel=0.014))
        prop_parts.append(create_box(f"KraftLid_{idx}", (sz[0] + 0.025, sz[1] + 0.025, 0.036), (pos[0], pos[1], pos[2] + sz[2] * 0.5), (0, 0, rz), mat=mats["kraft_lid"], bevel=0.01))

    fl_x, fl_y = -1.36, 1.02
    prop_parts.append(create_cylinder("FloorLamp_Base", 0.095, 0.04, (fl_x, fl_y, 0.02), mat=mats["oak_trim"], vertices=20, bevel=0.012))
    prop_parts.append(create_cylinder("FloorLamp_Stem", 0.022, 0.22, (fl_x, fl_y, 0.14), mat=mats["cream"], vertices=14, bevel=0.005))
    prop_parts.append(create_cylinder("FloorLamp_Shade", 0.145, 0.22, (fl_x, fl_y, 0.30), mat=mats["sky_deep"], vertices=24, bevel=0.022))
    prop_parts.append(create_sphere("FloorLamp_Bulb", 0.06, (1, 1, 0.8), (fl_x, fl_y, 0.22), mat=mats["lamp_glow"], segments=12, rings=8))

    for s_idx, (sx, sy, srot) in enumerate([(-0.98, 0.12, 0.25), (-1.02, 0.24, -0.12)]):
        prop_parts.append(create_sphere(f"SlipperSole_{s_idx}", 0.075, (1.45, 0.72, 0.30), (sx, sy, 0.022), (0, 0, srot), mat=mats["sky"], segments=14, rings=10))
        prop_parts.append(create_sphere(f"SlipperTop_{s_idx}", 0.062, (1.05, 0.70, 0.55), (sx - 0.02, sy, 0.045), (0, 0, srot), mat=mats["sky_deep"], segments=14, rings=10))

    prop_parts.append(create_box("Outlet_Left", (0.025, 0.14, 0.095), (-1.69, 0.36, 0.26), mat=mats["cream"], bevel=0.008))
    prop_parts.append(create_box("Plug_Left", (0.045, 0.036, 0.036), (-1.66, 0.34, 0.26), mat=mats["cord"], bevel=0.006))
    prop_parts.append(create_tube_curve("PowerCord_Left", [(-1.65, 0.34, 0.26), (-1.52, 0.52, 0.18), (-1.45, 0.85, 0.42), (-1.40, 1.05, 0.78)], 0.011, mats["cord"]))

    # Pastel Pink Drawer Unit + Books, Pencil Cup & Tiered Terracotta Basket
    prop_parts.append(create_box("Drawer_Body", (0.58, 0.56, 0.68), (-1.32, -0.82, 0.34), mat=mats["blush"], bevel=0.032, segments=4))
    for d_i in range(3):
        dz = 0.14 + d_i * 0.20
        prop_parts.append(create_box(f"DrawerFace_{d_i}", (0.032, 0.46, 0.165), (-1.025, -0.82, dz), mat=mats["blush_soft"], bevel=0.014))
        prop_parts.append(create_box(f"DrawerSlot_{d_i}", (0.02, 0.15, 0.024), (-1.005, -0.82, dz + 0.042), mat=mats["slate"], bevel=0.006))

    book_stack = [
        ((-1.36, -0.94, 0.715), (0.24, 0.28, 0.055), 0.10, "sky"),
        ((-1.35, -0.93, 0.768), (0.22, 0.26, 0.050), -0.08, "blush"),
        ((-1.36, -0.94, 0.816), (0.20, 0.24, 0.046), 0.18, "mint"),
    ]
    for b_i, (bpos, bsz, brot, bmat) in enumerate(book_stack):
        prop_parts.append(create_box(f"BookCov_{b_i}", bsz, bpos, (0, 0, brot), mat=mats[bmat], bevel=0.01))
        prop_parts.append(create_box(f"BookPage_{b_i}", (bsz[0] * 0.92, bsz[1] * 0.92, bsz[2] * 0.65), (bpos[0] + 0.012, bpos[1], bpos[2]), (0, 0, brot), mat=mats["cream"], bevel=0.004))

    pcx, pcy = -1.36, -0.94
    prop_parts.append(create_box("PencilHolder", (0.09, 0.09, 0.115), (pcx, pcy, 0.895), (0, 0, 0.15), mat=mats["oak_desk"], bevel=0.012))
    for p_i, (dx, dy, tilt, pm) in enumerate([
        (-0.02, -0.015, 0.14, "coral"),
        (0.02, -0.01, -0.10, "butter"),
        (-0.01, 0.02, 0.08, "sky"),
        (0.018, 0.018, -0.16, "mint"),
    ]):
        prop_parts.append(create_cylinder(f"Pencil_{p_i}", 0.009, 0.15, (pcx + dx, pcy + dy, 0.955), (tilt, tilt * 0.6, 0), mat=mats[pm], vertices=10, bevel=0.002))

    bx, by = -1.26, -0.66
    prop_parts.append(create_cylinder("Basket_Bot", 0.105, 0.088, (bx, by, 0.726), mat=mats["terracotta"], vertices=28, bevel=0.018))
    prop_parts.append(create_cylinder("Basket_Top", 0.098, 0.082, (bx, by, 0.812), mat=mats["coral"], vertices=28, bevel=0.018))
    prop_parts.append(create_sphere("Basket_Plush", 0.072, (1.08, 1.0, 0.62), (bx, by, 0.864), mat=mats["blush"], segments=18, rings=12))

    # Pegboard + Hanging Vine + Wall Clock
    prop_parts.append(create_box("Pegboard_Panel", (0.045, 0.68, 0.68), (-1.685, -0.68, 1.66), mat=mats["oak_desk"], bevel=0.022, segments=4))
    for r_i in range(4):
        for c_i in range(4):
            prop_parts.append(
                create_cylinder(
                    f"PegHole_{r_i}_{c_i}",
                    0.016,
                    0.015,
                    (-1.660, -0.90 + c_i * 0.145, 1.44 + r_i * 0.145),
                    (0, math.pi / 2, 0),
                    mat=mats["oak_dark"],
                    vertices=12,
                    bevel=0.002,
                )
            )
    prop_parts.append(create_box("PegShelf_Top", (0.20, 0.44, 0.045), (-1.59, -0.56, 1.82), mat=mats["oak_trim"], bevel=0.014))
    prop_parts.append(create_box("PegShelf_Bot", (0.20, 0.42, 0.045), (-1.59, -0.58, 1.44), mat=mats["oak_trim"], bevel=0.014))
    prop_parts.append(create_box("PegFrame", (0.032, 0.15, 0.18), (-1.58, -0.66, 1.93), (0, -0.08, 0), mat=mats["cream"], bevel=0.008))
    prop_parts.append(create_box("PegFrameArt", (0.015, 0.10, 0.13), (-1.564, -0.66, 1.93), (0, -0.08, 0), mat=mats["blush"], bevel=0.003))
    prop_parts.append(create_cylinder("MiniCactusPot", 0.052, 0.085, (-1.58, -0.45, 1.505), mat=mats["coral"], vertices=16, bevel=0.012))
    prop_parts.append(create_sphere("MiniCactus", 0.052, (1.0, 1.0, 1.35), (-1.58, -0.45, 1.59), mat=mats["leaf"], segments=14, rings=10))

    hpx, hpy, hpz = -1.56, -0.96, 1.62
    prop_parts.append(create_cylinder("HangPot", 0.068, 0.11, (hpx, hpy, hpz), mat=mats["kraft"], vertices=18, bevel=0.016))
    prop_parts.append(create_tube_curve("HangCord", [(hpx, hpy - 0.05, hpz + 0.04), (hpx - 0.04, hpy, hpz + 0.22), (hpx, hpy + 0.05, hpz + 0.04)], 0.007, mats["oak_dark"]))
    for v_i, (vy_off, vz_len) in enumerate([(-0.04, 0.34), (0.0, 0.42), (0.045, 0.28)]):
        vine_pts = [
            (hpx + 0.03, hpy + vy_off, hpz + 0.05),
            (hpx + 0.06, hpy + vy_off * 1.2, hpz - vz_len * 0.4),
            (hpx + 0.04, hpy + vy_off * 0.8, hpz - vz_len),
        ]
        prop_parts.append(create_tube_curve(f"VineStem_{v_i}", vine_pts, 0.005, mats["leaf_dark"]))
        for lf in range(5):
            t = lf / 4.0
            lx = hpx + 0.05 + (0.015 if lf % 2 == 0 else -0.015)
            ly = hpy + vy_off + (0.028 if lf % 2 == 0 else -0.028)
            lz = hpz + 0.03 - t * vz_len
            prop_parts.append(create_sphere(f"VineLeaf_{v_i}_{lf}", 0.026, (0.7, 1.2, 0.45), (lx, ly, lz), (0.3, 0.2, lf), mat=mats["leaf" if lf % 2 == 0 else "leaf_dark"], segments=10, rings=8))

    clock_parts = [
        create_cylinder("Clock_Rim", 0.145, 0.05, (-1.69, 0.32, 1.84), (0, math.pi / 2, 0), mat=mats["oak_trim"], vertices=28, bevel=0.014),
        create_cylinder("Clock_Face", 0.115, 0.054, (-1.682, 0.32, 1.84), (0, math.pi / 2, 0), mat=mats["cream"], vertices=28, bevel=0.006),
        create_box("Clock_Hand1", (0.015, 0.014, 0.065), (-1.652, 0.32, 1.865), mat=mats["oak_dark"], bevel=0.003),
        create_box("Clock_Hand2", (0.015, 0.055, 0.014), (-1.652, 0.345, 1.84), mat=mats["coral"], bevel=0.003),
    ]
    prop_clock = join_objects(clock_parts, "Prop_WallClock", pivot=(-1.69, 0.32, 1.84))

    # Right Wall Shelf, Books, Boba Cup, Poster, RUSHDAY DEV! Windowsill Letters
    prop_parts.append(create_box("Shelf_Right", (0.94, 0.26, 0.055), (-0.72, 1.59, 1.86), mat=mats["oak_trim"], bevel=0.016))
    shelf_book_parts = []
    for b_idx, (bx_s, bw, bh, bm) in enumerate([
        (-1.06, 0.062, 0.23, "coral"),
        (-0.99, 0.058, 0.20, "butter"),
        (-0.92, 0.066, 0.25, "mint"),
        (-0.85, 0.058, 0.19, "lilac"),
        (-0.78, 0.062, 0.24, "blush"),
    ]):
        shelf_book_parts.append(create_box(f"RBook_{b_idx}", (bw, 0.17, bh), (bx_s, 1.57, 1.888 + bh / 2), mat=mats[bm], bevel=0.012))
    prop_shelf_books = join_objects(shelf_book_parts, "Prop_ShelfBooks", pivot=(-0.92, 1.57, 1.888))

    boba_parts = [
        create_cylinder("Boba_Cup", 0.055, 0.132, (-0.54, 1.57, 1.956), mat=mats["butter"], vertices=24, bevel=0.013),
        create_cylinder("Boba_Lid", 0.060, 0.022, (-0.54, 1.57, 2.033), mat=mats["cream"], vertices=24, bevel=0.006),
        create_cylinder("Boba_Straw", 0.009, 0.078, (-0.54, 1.57, 2.078), (0.12, 0, 0), mat=mats["coral"], vertices=12, bevel=0.002),
    ]
    prop_boba = join_objects(boba_parts, "Prop_BobaCup", pivot=(-0.54, 1.57, 1.890))

    for k_i, kx in enumerate([-0.38, -0.29]):
        prop_parts.append(create_box(f"ShelfCube_{k_i}", (0.075, 0.075, 0.075), (kx, 1.57, 1.925), mat=mats["oak_desk"], bevel=0.012))

    prop_parts.append(create_box("Poster_Frame", (0.50, 0.032, 0.66), (-0.42, 1.69, 1.24), mat=mats["cream"], bevel=0.012))
    prop_parts.append(create_box("Poster_Bg", (0.42, 0.022, 0.58), (-0.42, 1.675, 1.24), mat=mats["lilac"], bevel=0.005))
    prop_parts.append(create_sphere("Poster_Sun", 0.09, (1.0, 0.2, 1.0), (-0.42, 1.662, 1.38), mat=mats["butter"], segments=16, rings=10))
    prop_parts.append(create_sphere("Poster_Hill1", 0.16, (1.2, 0.2, 0.8), (-0.49, 1.662, 1.09), mat=mats["mint"], segments=16, rings=10))
    prop_parts.append(create_sphere("Poster_Hill2", 0.15, (1.1, 0.2, 0.7), (-0.34, 1.660, 1.07), mat=mats["blush"], segments=16, rings=10))

    sill_letters = create_3d_text(
        "RUSHDAY DEV!",
        (0.80, 1.63, 1.055),
        (math.pi / 2, 0.0, 0.0),
        size=0.115,
        depth=0.022,
        mat=mats["oak_dark"],
        bevel=0.004,
        spacing=1.06,
    )
    prop_parts.append(sill_letters)

    # Mini Stool + Fishbowl + Floor Plant + Fairy String Lights
    stx, sty = -0.78, -1.24
    prop_parts.append(create_cylinder("MiniStool_Top", 0.22, 0.065, (stx, sty, 0.26), mat=mats["oak_desk"], vertices=24, bevel=0.024))
    for l_i in range(4):
        ang = l_i * (math.pi / 2) + math.pi / 4
        prop_parts.append(
            create_cylinder(
                f"MiniStool_Leg_{l_i}",
                0.032,
                0.24,
                (stx + math.cos(ang) * 0.13, sty + math.sin(ang) * 0.13, 0.12),
                (math.sin(ang) * 0.14, -math.cos(ang) * 0.14, 0),
                mat=mats["oak_trim"],
                vertices=14,
                bevel=0.01,
            )
        )
    fishbowl_parts = [
        create_sphere("Bowl_Water", 0.165, (1.0, 1.0, 0.85), (stx, sty, 0.42), mat=mats["sky"], segments=22, rings=14),
        create_torus("Bowl_Rim", 0.115, 0.016, (stx, sty, 0.535), mat=mats["cream"], major_seg=22, minor_seg=10),
        create_sphere("MiniFish_Body", 0.055, (1.25, 0.8, 0.9), (stx, sty, 0.43), (0, 0, 0.4), mat=mats["coral"], segments=14, rings=10),
        create_sphere("MiniFish_Tail", 0.032, (0.9, 0.4, 1.1), (stx - 0.065, sty - 0.025, 0.43), (0, 0, 0.4), mat=mats["butter"], segments=10, rings=8),
    ]
    prop_fishbowl = join_objects(fishbowl_parts, "Prop_Fishbowl", pivot=(stx, sty, 0.292))

    floor_plant_parts = [
        create_cylinder("FloorPot", 0.185, 0.28, (1.42, 1.35, 0.14), mat=mats["coral"], vertices=24, bevel=0.028),
        create_cylinder("FloorPotRim", 0.20, 0.065, (1.42, 1.35, 0.26), mat=mats["terracotta"], vertices=24, bevel=0.02),
    ]
    for l_i, (lx, ly, lz, rx, ry, rz) in enumerate([
        (1.42, 1.35, 0.47, 0.2, 0.2, 0.0),
        (1.29, 1.24, 0.42, 0.45, -0.25, 1.2),
        (1.54, 1.23, 0.40, 0.4, 0.35, -0.8),
        (1.37, 1.47, 0.49, -0.35, 0.1, 2.3),
        (1.51, 1.43, 0.44, -0.25, 0.4, -2.0),
        (1.42, 1.26, 0.56, 0.15, -0.15, 0.5),
    ]):
        floor_plant_parts.append(create_sphere(f"PlantLeaf_{l_i}", 0.145, (1.1, 0.78, 0.28), (lx, ly, lz), (rx, ry, rz), mat=mats["leaf" if l_i % 2 == 0 else "leaf_dark"], segments=16, rings=10))
    prop_floor_plant = join_objects(floor_plant_parts, "Prop_FloorPlant", pivot=(1.42, 1.35, 0.0))

    w1, b1 = create_catenary_lights((-1.64, -0.88, 2.30), (-1.64, 1.56, 2.30), 0.22, 6, mats["oak_dark"], mats["string_bulb"])
    w2, b2 = create_catenary_lights((-1.56, 1.64, 2.30), (0.14, 1.64, 2.30), 0.18, 5, mats["oak_dark"], mats["string_bulb"])
    prop_parts.extend(w1 + w2)
    string_lights = join_objects(b1 + b2, "Prop_StringLights")

    # Separate Interactive Objects: Swivel Chair, Mushroom Lamp, Coffee Mug, Pet Corner, Wooden Signpost
    chair_x, chair_y = -0.58, 0.44
    chair_parts = [
        create_box("Chair_Pan", (0.48, 0.48, 0.085), (chair_x, chair_y, 0.355), mat=mats["cream"], bevel=0.038, segments=4),
        create_box("Chair_Cushion", (0.45, 0.45, 0.085), (chair_x, chair_y, 0.415), mat=mats["blush"], bevel=0.038, segments=4),
        create_box("Chair_BackCushion", (0.11, 0.44, 0.46), (chair_x + 0.21, chair_y, 0.69), (0, 0.07, 0), mat=mats["blush"], bevel=0.048, segments=4),
        create_box("Chair_BackSpine", (0.075, 0.12, 0.36), (chair_x + 0.255, chair_y, 0.56), (0, 0.07, 0), mat=mats["cream"], bevel=0.025, segments=3),
        create_cylinder("Chair_Post", 0.042, 0.22, (chair_x, chair_y, 0.21), mat=mats["cream"], vertices=18, bevel=0.01),
        create_cylinder("Chair_Hub", 0.068, 0.08, (chair_x, chair_y, 0.10), mat=mats["cream"], vertices=18, bevel=0.014),
    ]
    for a_i in range(5):
        ang = a_i * (2.0 * math.pi / 5.0)
        lx = chair_x + math.cos(ang) * 0.15
        ly = chair_y + math.sin(ang) * 0.15
        chair_parts.append(create_box(f"Chair_Leg_{a_i}", (0.27, 0.052, 0.046), (lx, ly, 0.072), (0, 0, ang), mat=mats["cream"], bevel=0.016))
        chair_parts.append(create_cylinder(f"Chair_Wheel_{a_i}", 0.032, 0.036, (chair_x + math.cos(ang) * 0.26, chair_y + math.sin(ang) * 0.26, 0.032), (math.pi / 2, 0, ang), mat=mats["slate"], vertices=14, bevel=0.008))
    prop_chair = join_objects(chair_parts, "Prop_DeskChair", pivot=(chair_x, chair_y, 0.0))

    lamp_x, lamp_y = -1.46, -0.28
    lamp_parts = [
        create_cylinder("Lamp_Base", 0.088, 0.19, (lamp_x, lamp_y, 0.84), mat=mats["cream"], vertices=22, bevel=0.028),
        create_sphere("Lamp_Knob", 0.014, (1.0, 1.0, 1.0), (lamp_x + 0.088, lamp_y, 0.805), mat=mats["gold_accent"], segments=12, rings=8),
        create_sphere("Lamp_Shade", 0.165, (1.0, 1.0, 0.66), (lamp_x, lamp_y, 0.98), mat=mats["butter"], segments=24, rings=16),
        create_sphere("Lamp_Bulb", 0.078, (1.0, 1.0, 0.78), (lamp_x, lamp_y, 0.925), mat=mats["lamp_glow"], segments=16, rings=10),
    ]
    prop_lamp = join_objects(lamp_parts, "Prop_DeskLamp", pivot=(lamp_x, lamp_y, 0.745))

    mug_x, mug_y = -1.03, -0.11
    mug_parts = [
        create_cylinder("Mug_Body", 0.055, 0.106, (mug_x, mug_y, 0.810), mat=mats["sky"], vertices=28, bevel=0.014),
        create_cylinder("Mug_Coffee", 0.043, 0.007, (mug_x, mug_y, 0.866), mat=mats["oak_dark"], vertices=22, bevel=0.002),
        create_sphere("Mug_LatteFoam", 0.017, (1.1, 0.9, 0.24), (mug_x, mug_y, 0.871), mat=mats["cream"], segments=14, rings=8),
        create_torus("Mug_Handle", 0.031, 0.009, (mug_x + 0.054, mug_y, 0.810), (math.pi / 2, 0, 0), mat=mats["sky"], major_seg=20, minor_seg=10),
    ]
    prop_coffee = join_objects(mug_parts, "Prop_CoffeeMug", pivot=(mug_x, mug_y, 0.757))

    pet_x, pet_y = 0.78, 0.92
    pet_parts = [
        create_cylinder("PetBed_Outer", 0.36, 0.14, (pet_x, pet_y, 0.07), mat=mats["coral"], vertices=28, bevel=0.048),
        create_sphere("PetBed_Inner", 1.0, (0.27, 0.27, 0.058), (pet_x, pet_y, 0.115), mat=mats["cream"], segments=24, rings=14),
        create_sphere("Kitty_Body", 0.16, (1.2, 0.95, 0.78), (pet_x - 0.02, pet_y + 0.01, 0.215), (0, 0, 0.4), mat=mats["pet_fur"], segments=22, rings=14),
        create_sphere("Kitty_Head", 0.13, (1.05, 1.0, 0.95), (pet_x + 0.11, pet_y - 0.06, 0.275), (0, 0, -0.5), mat=mats["pet_fur"], segments=22, rings=14),
        create_sphere("Kitty_EarL", 0.05, (0.7, 0.6, 1.35), (pet_x + 0.06, pet_y - 0.12, 0.375), (0.2, -0.2, 0), mat=mats["pet_fur"], segments=12, rings=8),
        create_sphere("Kitty_EarR", 0.05, (0.7, 0.6, 1.35), (pet_x + 0.17, pet_y - 0.02, 0.375), (-0.15, 0.25, 0), mat=mats["pet_fur"], segments=12, rings=8),
        create_sphere("Kitty_Nose", 0.02, (1.1, 0.8, 0.8), (pet_x + 0.19, pet_y - 0.13, 0.265), mat=mats["pet_nose"], segments=10, rings=8),
        create_sphere("Kitty_Tail", 0.045, (2.2, 0.7, 0.7), (pet_x - 0.14, pet_y - 0.08, 0.195), (0, 0, 0.8), mat=mats["pet_fur"], segments=12, rings=8),
        create_cylinder("PetBowl", 0.10, 0.065, (pet_x + 0.44, pet_y - 0.18, 0.032), mat=mats["mint"], vertices=22, bevel=0.016),
        create_cylinder("PetFood", 0.075, 0.02, (pet_x + 0.44, pet_y - 0.18, 0.06), mat=mats["oak_dark"], vertices=16, bevel=0.005),
    ]
    prop_pet = join_objects(pet_parts, "Prop_PetCorner", pivot=(pet_x, pet_y, 0.0))

    sign_specs = [
        ("Sign_Packs",  "PACKS",      1.98,  0.028),
        ("Sign_Cast",   "CAST & RIG", 1.62, -0.024),
        ("Sign_Free",   "FREE RAKA",  1.26,  0.020),
        ("Sign_Studio", "STUDIO",     0.90, -0.028),
    ]
    sign_objs = []
    yaw = math.radians(-34)
    nx, ny = math.cos(yaw), math.sin(yaw)
    plank_cx = SIGNPOST_X + nx * 0.095
    plank_cy = SIGNPOST_Y + ny * 0.095
    for s_name, s_label, sz, tilt_x in sign_specs:
        plank = create_box(f"{s_name}_Plank", (0.085, 0.84, 0.255), (plank_cx, plank_cy, sz), (tilt_x, 0.0, yaw), mat=mats["sign_wood"], bevel=0.026, segments=4)
        tx = plank_cx + nx * 0.048
        ty = plank_cy + ny * 0.048
        text_rot = (math.pi / 2 + tilt_x, 0.0, math.pi / 2 + yaw)
        font_sz = 0.118 if len(s_label) <= 6 else 0.096
        txt_mesh = create_3d_text(s_label, (tx, ty, sz), text_rot, font_sz, 0.013, mats["sign_text"], bevel=0.0045)
        sign_objs.append(join_objects([plank, txt_mesh], s_name, pivot=(plank_cx, plank_cy, sz)))

    # Anchor Empties for Lila, Raka & Lab Center
    def add_empty(name, loc):
        emp = bpy.data.objects.new(name, None)
        emp.empty_display_type = "PLAIN_AXES"
        emp.empty_display_size = 0.25
        emp.location = loc
        bpy.context.collection.objects.link(emp)
        return emp

    add_empty("Spot_Lila", (chair_x, chair_y, 0.0))
    add_empty("Spot_Raka", (0.45, -0.35, 0.032))
    add_empty("Spot_LabCenter", (0.35, -0.44, 0.032))

    return {
        "chair": prop_chair,
        "lamp": prop_lamp,
        "coffee": prop_coffee,
        "pet": prop_pet,
        "clock": prop_clock,
        "shelf_books": prop_shelf_books,
        "boba": prop_boba,
        "fishbowl": prop_fishbowl,
        "floor_plant": prop_floor_plant,
        "string_lights": string_lights,
        "signs": sign_objs,
    }
