"""Diorama room architecture: pond, plinth, staggered wood planks, walls, rug, signpost pole, and cyclorama."""

import math
import bpy
import bmesh
from cozy_stage.primitives import (
    create_3d_text,
    create_box,
    create_cylinder,
    create_sphere,
    join_objects,
)

SIGNPOST_X = -1.88
SIGNPOST_Y = -2.32


def create_infinity_cyclorama(name, mat, floor_z=-0.505, flat_r=12.5, curve_r=20.0, segs=64):
    """Seamless circular photography studio cyclorama with continuous radial UVs."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    ring_profiles = []
    for k in range(1, 7):
        r = flat_r * (k / 6.0)
        ring_profiles.append((r, floor_z))
    cove_steps = 14
    for k in range(1, cove_steps + 1):
        theta = (math.pi / 2.0) * (k / cove_steps)
        r = flat_r + curve_r * math.sin(theta)
        z = floor_z + curve_r * (1.0 - math.cos(theta))
        ring_profiles.append((r, z))

    center_v = bm.verts.new((0.0, 0.0, floor_z))
    rings = []
    for r, z in ring_profiles:
        ring = []
        for s in range(segs):
            ang = (2.0 * math.pi * s) / segs
            ring.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang), z)))
        rings.append(ring)

    first_ring = rings[0]
    for s in range(segs):
        v1 = first_ring[s]
        v2 = first_ring[(s + 1) % segs]
        bm.faces.new((center_v, v1, v2))

    for r_i in range(len(rings) - 1):
        r0 = rings[r_i]
        r1 = rings[r_i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r1[s], r1[sn], r0[sn]))

    bm.normal_update()

    max_extent = (flat_r + curve_r) * 1.04
    for face in bm.faces:
        face.smooth = True
        for loop in face.loops:
            co = loop.vert.co
            u = 0.5 + co.x / (2.0 * max_extent)
            v = 0.5 + co.y / (2.0 * max_extent)
            loop[uv_layer].uv = (max(0.005, min(0.995, u)), max(0.005, min(0.995, v)))

    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    obj.visible_shadow = False
    return obj


def build_room_shell(mats):
    room_parts = []

    # 1. Soft Pastel Pond + Thick Rounded Plinth Slab
    room_parts.append(create_cylinder("Pond", 2.82, 0.22, (0.06, -0.06, -0.40), mat=mats["pond"], vertices=64, bevel=0.085))
    room_parts.append(create_box("Plinth_Upper", (3.88, 3.88, 0.28), (0.0, 0.0, -0.18), mat=mats["plinth"], bevel=0.10, segments=4))
    room_parts.append(create_box("Plinth_Lip", (3.72, 3.72, 0.14), (0.0, 0.0, -0.30), mat=mats["cream"], bevel=0.06, segments=3))

    pebble_specs = [
        ((1.94, -1.68, -0.26), (0.31, 0.22, 0.12), 0.42),
        ((1.16, -2.32, -0.27), (0.36, 0.24, 0.12), -0.22),
        ((-0.04, -2.48, -0.27), (0.28, 0.20, 0.11), 0.31),
        ((-1.22, -2.28, -0.26), (0.35, 0.23, 0.12), 0.72),
        ((2.34, -0.62, -0.26), (0.32, 0.22, 0.11), -0.48),
        ((2.38, 0.58, -0.27), (0.29, 0.21, 0.11), 0.22),
        ((2.00, 1.60, -0.26), (0.28, 0.20, 0.11), 0.80),
        ((-2.20, -1.16, -0.26), (0.30, 0.21, 0.11), -0.42),
    ]
    for idx, (pos, sc, rz) in enumerate(pebble_specs):
        room_parts.append(create_sphere(f"Pebble_{idx}", 1.0, sc, pos, (0.04, -0.03, rz), mat=mats["pebble"], segments=22, rings=14))

    leaf_clusters = [
        (1.66, -2.06, -0.20, 0.35),
        (2.20, -1.18, -0.20, -0.42),
        (0.56, -2.40, -0.20, 0.12),
        (-1.72, -1.96, -0.20, 0.65),
        (2.24, 1.12, -0.20, -0.78),
        (-0.62, -2.44, -0.20, -0.15),
    ]
    for c_idx, (cx, cy, cz, base_rot) in enumerate(leaf_clusters):
        for j, (dx, dy, h, tilt, m_key) in enumerate([
            (0.0, 0.0, 0.38, 0.16, "leaf"),
            (0.11, -0.05, 0.29, 0.34, "leaf_dark"),
            (-0.09, 0.06, 0.24, -0.26, "leaf"),
        ]):
            room_parts.append(
                create_sphere(
                    f"PondLeaf_{c_idx}_{j}",
                    1.0,
                    (0.095, 0.04, h),
                    (cx + dx, cy + dy, cz + h * 0.62),
                    (tilt, 0.12 * (j - 1), base_rot + j * 0.55),
                    mat=mats[m_key],
                    segments=14,
                    rings=10,
                )
            )

    # 2. Staggered Chunky Wooden Floor Planks
    num_cols = 10
    col_w = 3.56 / num_cols
    floor_mats = [mats["oak_floor_a"], mats["oak_floor_b"], mats["oak_floor_a"], mats["oak_floor_c"]]
    split_patterns = [
        [-1.78, -0.35, 0.95, 1.78],
        [-1.78, -0.95, 0.45, 1.78],
        [-1.78, -0.10, 1.15, 1.78],
        [-1.78, -0.65, 0.68, 1.78],
    ]
    for i in range(num_cols):
        px = -1.78 + col_w * (i + 0.5)
        splits = split_patterns[i % len(split_patterns)]
        for s_idx in range(len(splits) - 1):
            y0, y1 = splits[s_idx], splits[s_idx + 1]
            seg_len = (y1 - y0) - 0.018
            py = (y0 + y1) * 0.5
            z_var = ((i + s_idx) % 3 - 1) * 0.0022
            room_parts.append(
                create_box(
                    f"Plank_{i}_{s_idx}",
                    (col_w - 0.016, seg_len, 0.075),
                    (px, py, -0.036 + z_var),
                    mat=floor_mats[(i + s_idx) % len(floor_mats)],
                    bevel=0.017,
                    segments=3,
                )
            )

    # 3. Cutaway Walls + Baseboards + Seamless L-Shaped Chunky Roof Cornice
    room_parts.append(create_box("Wall_Left", (0.24, 3.84, 2.66), (-1.82, 0.0, 1.33), mat=mats["wall"], bevel=0.04, segments=3))
    room_parts.append(create_box("Wall_Right_LeftPier", (2.20, 0.24, 2.66), (-0.84, 1.82, 1.33), mat=mats["wall"], bevel=0.035, segments=3))
    room_parts.append(create_box("Wall_Right_RightPier", (0.60, 0.24, 2.66), (1.64, 1.82, 1.33), mat=mats["wall"], bevel=0.035, segments=3))
    room_parts.append(create_box("Wall_Right_BelowWin", (1.16, 0.24, 0.98), (0.80, 1.82, 0.49), mat=mats["wall"], bevel=0.03, segments=3))
    room_parts.append(create_box("Wall_Right_AboveWin", (1.16, 0.24, 0.58), (0.80, 1.82, 2.37), mat=mats["wall"], bevel=0.03, segments=3))

    room_parts.append(create_box("Baseboard_Left", (0.06, 3.58, 0.14), (-1.68, 0.0, 0.07), mat=mats["cream"], bevel=0.016))
    room_parts.append(create_box("Baseboard_Right", (3.58, 0.06, 0.14), (0.0, 1.68, 0.07), mat=mats["cream"], bevel=0.016))

    room_parts.append(create_box("RoofBeam_Left", (0.44, 4.04, 0.24), (-1.84, -0.02, 2.74), mat=mats["oak_trim"], bevel=0.055, segments=4))
    room_parts.append(create_box("RoofBeam_Right", (4.04, 0.44, 0.24), (-0.02, 1.84, 2.74), mat=mats["oak_trim"], bevel=0.055, segments=4))
    room_parts.append(create_box("RoofBeam_CornerCap", (0.48, 0.48, 0.25), (-1.84, 1.84, 2.745), mat=mats["oak_trim"], bevel=0.055, segments=4))
    room_parts.append(create_box("RoofTrim_Left", (0.28, 3.82, 0.065), (-1.82, 0.0, 2.61), mat=mats["oak_desk"], bevel=0.018))
    room_parts.append(create_box("RoofTrim_Right", (3.82, 0.28, 0.065), (0.0, 1.82, 2.61), mat=mats["oak_desk"], bevel=0.018))

    # Window Frame, Sill, and Raised Blinds
    wx, wy, wz = 0.80, 1.72, 1.53
    room_parts.append(create_box("Win_TopFrame", (1.30, 0.15, 0.12), (wx, wy, 2.13), mat=mats["oak_trim"], bevel=0.026))
    room_parts.append(create_box("Win_Sill", (1.34, 0.26, 0.095), (wx, wy - 0.05, 0.94), mat=mats["oak_trim"], bevel=0.025))
    room_parts.append(create_box("Win_LeftFrame", (0.10, 0.13, 1.18), (0.24, wy, wz), mat=mats["oak_trim"], bevel=0.02))
    room_parts.append(create_box("Win_RightFrame", (0.10, 0.13, 1.18), (1.36, wy, wz), mat=mats["oak_trim"], bevel=0.02))
    room_parts.append(create_box("Win_MidBar", (1.10, 0.06, 0.065), (wx, wy + 0.04, 1.53), mat=mats["oak_desk"], bevel=0.014))
    for b_i in range(4):
        room_parts.append(create_box(f"Blind_{b_i}", (1.08, 0.045, 0.048), (wx, wy - 0.02, 2.02 - b_i * 0.058), mat=mats["cream"], bevel=0.012))

    window_glow = create_box("Prop_WindowGlow", (1.08, 0.04, 1.12), (wx, 1.88, wz), mat=mats["window_glow"], bevel=0.0)

    # Woven Pastel Front Rug with Raised "COZY!" Lettering
    room_parts.append(create_box("FrontRug_Main", (1.66, 1.30, 0.032), (0.42, -0.44, 0.016), mat=mats["lilac"], bevel=0.016, segments=4))
    room_parts.append(create_box("FrontRug_Inner", (1.44, 1.08, 0.036), (0.42, -0.44, 0.017), mat=mats["blush_soft"], bevel=0.014, segments=3))
    rug_text = create_3d_text(
        "COZY!",
        (0.46, -0.84, 0.037),
        (0.0, 0.0, math.radians(45)),
        size=0.145,
        depth=0.006,
        mat=mats["cream"],
        bevel=0.0025,
        spacing=1.18,
    )
    room_parts.append(rug_text)

    # Structural Signpost Pole & Arm
    room_parts.append(create_box("SignPost_Arm", (0.11, 0.98, 0.14), (SIGNPOST_X - 0.01, -2.28, 2.28), mat=mats["oak_trim"], bevel=0.026))
    room_parts.append(create_box("SignPost_Pole", (0.13, 0.13, 1.88), (SIGNPOST_X, SIGNPOST_Y, 1.48), mat=mats["oak_trim"], bevel=0.026))

    stage_room = join_objects(room_parts, "Stage_Room", pivot=(0.0, 0.0, 0.0))
    stage_backdrop = create_infinity_cyclorama("Stage_Backdrop", mats["backdrop"], floor_z=-0.505)
    return stage_room, stage_backdrop, window_glow
