"""
Deterministic Blender 5.3 build & Cycles-bake pipeline for Cozy Universe by Rushday.dev.

Builds a Sooah's Room Folio-inspired pastel cutaway diorama stage, bakes both
Day and Night Cycles GI/AO lightmaps into a shared 2048px UV atlas across all
static and interactive room meshes, exports `public/models/stage/cozy-room-stage.glb`,
and saves visual QA preview renders (with Lila & Raka staged for scale check).

Run:
  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts/blender/build_cozy_stage.py
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STAGE_DIR = os.path.join(REPO_ROOT, "public", "models", "stage")
IMAGES_DIR = os.path.join(REPO_ROOT, "public", "images")
CHAR_DIR = os.path.join(REPO_ROOT, "public", "models", "cafe")
SCRATCH_DIR = os.path.join(REPO_ROOT, "scripts", "blender", "_renders")

os.makedirs(STAGE_DIR, exist_ok=True)
os.makedirs(IMAGES_DIR, exist_ok=True)
os.makedirs(SCRATCH_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb_to_linear(c):
    def conv(v):
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (conv(c[0]), conv(c[1]), conv(c[2]), c[3] if len(c) > 3 else 1.0)


def hex_to_rgba(hex_str, alpha=1.0):
    h = hex_str.lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    return srgb_to_linear((r, g, b, alpha))


def make_clay_mat(name, hex_color, roughness=0.78, emission_hex=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(hex_color)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.18
    if emission_hex and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emission_hex)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def set_smooth(obj):
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_bevel(obj, width=0.03, segments=3):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(32)
    mod.use_clamp_overlap = True
    return mod


def apply_modifiers(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    for mod in list(obj.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception:
            pass
    obj.select_set(False)


def create_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.025, segments=3):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=segments)
        apply_modifiers(obj)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def create_cylinder(name, radius, depth, loc, rot=(0, 0, 0), mat=None, vertices=32, bevel=0.015):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=3)
        apply_modifiers(obj)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def create_sphere(name, radius, scale, loc, rot=(0, 0, 0), mat=None, segments=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def join_objects(objs, target_name, pivot=None):
    objs = [o for o in objs if o is not None]
    if not objs:
        return None
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = target_name
    if pivot is not None:
        bpy.context.scene.cursor.location = Vector(pivot)
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    else:
        bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    bpy.ops.object.select_all(action="DESELECT")
    return joined


def create_sign_text(text_str, loc, rot, size, depth, mat):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    txt = bpy.context.active_object
    txt.data.body = text_str
    txt.data.align_x = "CENTER"
    txt.data.align_y = "CENTER"
    txt.data.size = size
    txt.data.extrude = depth
    txt.data.bevel_depth = 0.004
    txt.data.bevel_resolution = 2
    txt.data.space_character = 1.05
    bpy.context.view_layer.objects.active = txt
    txt.select_set(True)
    bpy.ops.object.convert(target="MESH")
    mesh_obj = bpy.context.active_object
    mesh_obj.data.materials.append(mat)
    set_smooth(mesh_obj)
    mesh_obj.select_set(False)
    return mesh_obj


def create_catenary_lights(p0, p1, sag, count, wire_mat, bulb_mat):
    wire_objs = []
    bulb_objs = []
    pts = []
    steps = count + 1
    for i in range(steps + 1):
        t = i / steps
        x = p0[0] + (p1[0] - p0[0]) * t
        y = p0[1] + (p1[1] - p0[1]) * t
        z = p0[2] + (p1[2] - p0[2]) * t - sag * 4.0 * t * (1.0 - t)
        pts.append(Vector((x, y, z)))

    # Wire curve
    curve_data = bpy.data.curves.new("StringWire", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.006
    curve_data.bevel_resolution = 2
    spline = curve_data.splines.new("POLY")
    spline.points.add(len(pts) - 1)
    for idx, p in enumerate(pts):
        spline.points[idx].co = (p.x, p.y, p.z, 1.0)
    wire_obj = bpy.data.objects.new("StringWireObj", curve_data)
    bpy.context.collection.objects.link(wire_obj)
    bpy.context.view_layer.objects.active = wire_obj
    wire_obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    wire_mesh = bpy.context.active_object
    wire_mesh.data.materials.append(wire_mat)
    wire_mesh.select_set(False)
    wire_objs.append(wire_mesh)

    for i in range(1, count + 1):
        p = pts[i]
        b = create_sphere(f"Bulb_{i}", 0.036, (1.0, 1.0, 1.12), (p.x, p.y, p.z - 0.032), mat=bulb_mat, segments=12, rings=8)
        bulb_objs.append(b)

    return wire_objs, bulb_objs


def build_cozy_room():
    # Palette inspired by Sooah's Room Folio + harmonized with Lila & Raka warm clay
    mats = {
        "pond": make_clay_mat("M_Pond", "#A5CEF0", roughness=0.45),
        "plinth": make_clay_mat("M_Plinth", "#F7EFEA", roughness=0.82),
        "wall": make_clay_mat("M_Wall", "#FAF3F2", roughness=0.86),
        "oak_light": make_clay_mat("M_OakLight", "#E2B284", roughness=0.76),
        "oak_mid": make_clay_mat("M_OakMid", "#D49B6A", roughness=0.78),
        "oak_warm": make_clay_mat("M_OakWarm", "#C78756", roughness=0.78),
        "oak_dark": make_clay_mat("M_OakDark", "#9C643C", roughness=0.80),
        "sign_text": make_clay_mat("M_SignText", "#FFF7EC", roughness=0.72),
        "blush": make_clay_mat("M_Blush", "#F3C6D3", roughness=0.82),
        "lilac": make_clay_mat("M_Lilac", "#D9C8EC", roughness=0.80),
        "lilac_deep": make_clay_mat("M_LilacDeep", "#B59FD1", roughness=0.78),
        "cream": make_clay_mat("M_Cream", "#FFF6E9", roughness=0.82),
        "pebble": make_clay_mat("M_Pebble", "#ECE7DF", roughness=0.85),
        "moss": make_clay_mat("M_Moss", "#97BE83", roughness=0.86),
        "leaf": make_clay_mat("M_Leaf", "#77AA6F", roughness=0.78),
        "leaf_dark": make_clay_mat("M_LeafDark", "#5E8E5A", roughness=0.80),
        "coral": make_clay_mat("M_Coral", "#E58B76", roughness=0.80),
        "butter": make_clay_mat("M_Butter", "#F6D48A", roughness=0.80),
        "mint": make_clay_mat("M_Mint", "#A9D5C0", roughness=0.80),
        "slate": make_clay_mat("M_Slate", "#4A4352", roughness=0.65),
        "screen": make_clay_mat("M_Screen", "#F8DFEB", roughness=0.35, emission_hex="#FFEBF4", emission_strength=0.45),
        "lamp_glow": make_clay_mat("M_LampGlow", "#FFE6A8", roughness=0.40, emission_hex="#FFCF70", emission_strength=0.35),
        "window_glow": make_clay_mat("M_WindowGlow", "#FFF5DC", roughness=0.50, emission_hex="#FFF2CC", emission_strength=0.55),
        "string_bulb": make_clay_mat("M_StringBulb", "#FFF1C4", roughness=0.35, emission_hex="#FFE094", emission_strength=0.35),
        "pet_fur": make_clay_mat("M_PetFur", "#F2C68F", roughness=0.84),
        "pet_nose": make_clay_mat("M_PetNose", "#D97C73", roughness=0.72),
    }

    static_parts = []

    # 1. Pastel Pond Base (organic soft disc underneath plinth)
    pond = create_cylinder("Pond", 2.72, 0.20, (0.05, -0.05, -0.38), mat=mats["pond"], vertices=56, bevel=0.075)
    static_parts.append(pond)

    # Rounded square ivory plinth sitting in pond
    plinth = create_box("Plinth", (3.86, 3.86, 0.26), (0.0, 0.0, -0.17), mat=mats["plinth"], bevel=0.09, segments=4)
    static_parts.append(plinth)

    # Pebbles + Moss + Leaves around pond front rim (visible from camera at +X, -Y)
    pebble_specs = [
        ((1.88, -1.65, -0.25), (0.28, 0.20, 0.10), 0.4),
        ((1.12, -2.28, -0.26), (0.34, 0.22, 0.11), -0.2),
        ((-0.05, -2.42, -0.26), (0.26, 0.19, 0.10), 0.3),
        ((-1.18, -2.24, -0.25), (0.32, 0.21, 0.11), 0.7),
        ((2.28, -0.62, -0.25), (0.30, 0.21, 0.10), -0.5),
        ((2.32, 0.55, -0.26), (0.27, 0.19, 0.10), 0.2),
        ((1.95, 1.55, -0.25), (0.25, 0.18, 0.10), 0.8),
        ((-2.15, -1.15, -0.25), (0.28, 0.20, 0.10), -0.4),
    ]
    for idx, (pos, sc, rz) in enumerate(pebble_specs):
        static_parts.append(create_sphere(f"Pebble_{idx}", 1.0, sc, pos, (0, 0, rz), mat=mats["pebble"], segments=18, rings=12))
        static_parts.append(create_sphere(f"Moss_{idx}", 1.0, (sc[0] * 0.65, sc[1] * 0.58, sc[2] * 0.52),
                                          (pos[0] + 0.03, pos[1] - 0.02, pos[2] + sc[2] * 0.55), (0, 0, rz),
                                          mat=mats["moss"], segments=12, rings=8))

    leaf_clusters = [
        (1.62, -2.02, -0.18, 0.35),
        (2.15, -1.15, -0.18, -0.4),
        (0.55, -2.35, -0.18, 0.1),
        (-1.68, -1.92, -0.18, 0.65),
        (2.18, 1.08, -0.18, -0.8),
    ]
    for c_idx, (cx, cy, cz, base_rot) in enumerate(leaf_clusters):
        for j, (dx, dy, h, tilt, m_key) in enumerate([
            (0.0, 0.0, 0.34, 0.18, "leaf"),
            (0.11, -0.05, 0.26, 0.35, "leaf_dark"),
            (-0.09, 0.06, 0.22, -0.28, "leaf"),
        ]):
            static_parts.append(
                create_sphere(
                    f"PondLeaf_{c_idx}_{j}",
                    1.0,
                    (0.085, 0.035, h),
                    (cx + dx, cy + dy, cz + h * 0.62),
                    (tilt, 0.12 * (j - 1), base_rot + j * 0.55),
                    mat=mats[m_key],
                    segments=12,
                    rings=10,
                )
            )

    # 2. Wooden Plank Floor (10 individual softly beveled planks, top surface at Z = 0.0)
    num_planks = 10
    plank_w = 3.56 / num_planks
    oak_cycle = [mats["oak_light"], mats["oak_mid"], mats["oak_light"], mats["oak_warm"]]
    for i in range(num_planks):
        px = -1.78 + plank_w * (i + 0.5)
        static_parts.append(
            create_box(
                f"FloorPlank_{i}",
                (plank_w - 0.012, 3.56, 0.06),
                (px, 0.0, -0.03),
                mat=oak_cycle[i % len(oak_cycle)],
                bevel=0.014,
                segments=3,
            )
        )

    # 3. Cutaway Walls (Left wall at X = -1.80, Right wall at Y = +1.80 with window cutout)
    # Left wall (solid)
    static_parts.append(create_box("Wall_Left", (0.22, 3.82, 2.62), (-1.82, 0.0, 1.31), mat=mats["wall"], bevel=0.035, segments=3))

    # Right wall built cleanly around a real recessed window opening (X from 0.25 to 1.35, Z from 0.95 to 2.10)
    static_parts.append(create_box("Wall_Right_LeftPier", (2.18, 0.22, 2.62), (-0.84, 1.82, 1.31), mat=mats["wall"], bevel=0.03, segments=3))
    static_parts.append(create_box("Wall_Right_RightPier", (0.58, 0.22, 2.62), (1.64, 1.82, 1.31), mat=mats["wall"], bevel=0.03, segments=3))
    static_parts.append(create_box("Wall_Right_BelowWin", (1.16, 0.22, 0.98), (0.80, 1.82, 0.49), mat=mats["wall"], bevel=0.025, segments=3))
    static_parts.append(create_box("Wall_Right_AboveWin", (1.16, 0.22, 0.56), (0.80, 1.82, 2.34), mat=mats["wall"], bevel=0.025, segments=3))

    # Baseboards
    static_parts.append(create_box("Baseboard_Left", (0.05, 3.56, 0.14), (-1.69, 0.0, 0.07), mat=mats["cream"], bevel=0.015, segments=2))
    static_parts.append(create_box("Baseboard_Right", (3.56, 0.05, 0.14), (0.0, 1.69, 0.07), mat=mats["cream"], bevel=0.015, segments=2))

    # Chunky beveled wooden roof cornice crowning both walls (signature Sooah silhouette)
    static_parts.append(create_box("RoofBeam_Left", (0.42, 4.02, 0.24), (-1.84, -0.02, 2.71), mat=mats["oak_mid"], bevel=0.055, segments=3))
    static_parts.append(create_box("RoofBeam_Right", (4.02, 0.42, 0.24), (-0.02, 1.84, 2.71), mat=mats["oak_mid"], bevel=0.055, segments=3))

    # 4. Cozy Window Frame, Sill, Blinds & Glowing Sky Backing
    wx, wy, wz = 0.80, 1.72, 1.52
    static_parts.append(create_box("Win_TopFrame", (1.28, 0.14, 0.11), (wx, wy, 2.12), mat=mats["oak_warm"], bevel=0.022))
    static_parts.append(create_box("Win_Sill", (1.30, 0.22, 0.09), (wx, wy - 0.04, 0.94), mat=mats["oak_warm"], bevel=0.022))
    static_parts.append(create_box("Win_LeftFrame", (0.09, 0.12, 1.18), (0.24, wy, wz), mat=mats["oak_warm"], bevel=0.018))
    static_parts.append(create_box("Win_RightFrame", (0.09, 0.12, 1.18), (1.36, wy, wz), mat=mats["oak_warm"], bevel=0.018))
    static_parts.append(create_box("Win_MidBar", (1.10, 0.06, 0.06), (wx, wy + 0.04, 1.52), mat=mats["oak_light"], bevel=0.012))
    # Mini blinds (3 soft cream slats near top)
    for b_i in range(4):
        static_parts.append(create_box(f"Blind_{b_i}", (1.06, 0.04, 0.045), (wx, wy - 0.02, 2.02 - b_i * 0.06), mat=mats["cream"], bevel=0.01))
    # Window glow panel (separate mesh so Night mode can boost glow)
    window_glow = create_box("Prop_WindowGlow", (1.08, 0.04, 1.12), (wx, 1.88, wz), mat=mats["window_glow"], bevel=0.0)

    # 5. Cozy Creator Desk & Accessories (against Left Wall X = -1.80)
    # Desk tabletop at Z = 0.72, legs grounded at Z = 0.0
    desk_cx, desk_cy = -1.26, 0.42
    static_parts.append(create_box("Desk_Top", (0.82, 1.72, 0.075), (desk_cx, desk_cy, 0.70), mat=mats["oak_light"], bevel=0.022))
    for lx, ly in [(-1.58, -0.34), (-0.94, -0.34), (-1.58, 1.18), (-0.94, 1.18)]:
        static_parts.append(create_cylinder(f"DeskLeg_{lx}_{ly}", 0.036, 0.67, (lx, ly, 0.335), mat=mats["oak_mid"], vertices=16, bevel=0.008))

    # Pastel Pink Drawer Unit beside desk (front-left)
    static_parts.append(create_box("Drawer_Body", (0.56, 0.54, 0.68), (-1.32, -0.78, 0.34), mat=mats["blush"], bevel=0.032))
    for d_i in range(3):
        dz = 0.14 + d_i * 0.20
        static_parts.append(create_box(f"DrawerFront_{d_i}", (0.04, 0.44, 0.15), (-1.03, -0.78, dz), mat=mats["cream"], bevel=0.015))
        static_parts.append(create_box(f"DrawerHandle_{d_i}", (0.03, 0.12, 0.025), (-1.00, -0.78, dz), mat=mats["oak_mid"], bevel=0.008))

    # Cute Pastel Monitor on Desk (facing +X toward Lila)
    static_parts.append(create_box("Monitor_StandBase", (0.18, 0.24, 0.03), (-1.44, 0.42, 0.75), mat=mats["cream"], bevel=0.01))
    static_parts.append(create_box("Monitor_Neck", (0.05, 0.07, 0.18), (-1.46, 0.42, 0.85), mat=mats["cream"], bevel=0.01))
    static_parts.append(create_box("Monitor_Frame", (0.08, 0.68, 0.44), (-1.43, 0.42, 1.08), mat=mats["lilac"], bevel=0.028))
    static_parts.append(create_box("Monitor_Screen", (0.03, 0.58, 0.35), (-1.385, 0.42, 1.08), mat=mats["screen"], bevel=0.008))
    # Mini pastel UI blocks on monitor screen
    static_parts.append(create_box("Screen_Card1", (0.015, 0.18, 0.18), (-1.368, 0.54, 1.11), mat=mats["coral"], bevel=0.005))
    static_parts.append(create_box("Screen_Card2", (0.015, 0.16, 0.18), (-1.368, 0.32, 1.11), mat=mats["mint"], bevel=0.005))
    static_parts.append(create_box("Screen_Bar", (0.015, 0.42, 0.06), (-1.368, 0.42, 0.96), mat=mats["butter"], bevel=0.004))

    # Cute Pastel Keyboard + Mouse Pad + Mouse
    static_parts.append(create_box("DeskMat", (0.34, 0.72, 0.012), (-1.08, 0.42, 0.742), mat=mats["lilac"], bevel=0.005))
    static_parts.append(create_box("Keyboard", (0.14, 0.38, 0.026), (-1.12, 0.44, 0.758), mat=mats["cream"], bevel=0.008))
    static_parts.append(create_sphere("Mouse", 0.045, (1.2, 0.85, 0.55), (-1.08, 0.14, 0.762), mat=mats["blush"], segments=14, rings=10))

    # Mini Lilac PC Case on Back Corner of Desk
    static_parts.append(create_box("PC_Tower", (0.38, 0.24, 0.42), (-1.34, 1.08, 0.95), mat=mats["lilac_deep"], bevel=0.025))
    static_parts.append(create_box("PC_Window", (0.28, 0.02, 0.30), (-1.34, 0.955, 0.95), mat=mats["screen"], bevel=0.008))

    # Books stack on Drawer Unit
    static_parts.append(create_box("Book_Stack1", (0.24, 0.30, 0.06), (-1.35, -0.78, 0.71), (0, 0, 0.12), mat=mats["mint"], bevel=0.012))
    static_parts.append(create_box("Book_Stack2", (0.22, 0.28, 0.055), (-1.34, -0.77, 0.765), (0, 0, -0.08), mat=mats["coral"], bevel=0.012))
    static_parts.append(create_box("Book_Stack3", (0.20, 0.25, 0.05), (-1.34, -0.77, 0.815), (0, 0, 0.22), mat=mats["butter"], bevel=0.01))

    # Wall Shelves, Pegboard, Clock & Frames on Left Wall
    static_parts.append(create_box("Pegboard", (0.04, 0.62, 0.64), (-1.69, -0.62, 1.66), mat=mats["oak_light"], bevel=0.016))
    static_parts.append(create_box("Shelf_Left1", (0.22, 0.56, 0.045), (-1.60, -0.62, 1.72), mat=mats["oak_mid"], bevel=0.014))
    static_parts.append(create_box("Shelf_Left2", (0.22, 0.46, 0.045), (-1.60, -0.62, 1.42), mat=mats["oak_mid"], bevel=0.014))
    # Tiny framed art on pegboard
    static_parts.append(create_box("Frame_1", (0.035, 0.16, 0.19), (-1.60, -0.74, 1.84), (0, -0.1, 0), mat=mats["cream"], bevel=0.008))
    static_parts.append(create_box("Frame_1_Art", (0.015, 0.11, 0.14), (-1.58, -0.74, 1.84), (0, -0.1, 0), mat=mats["blush"], bevel=0.003))
    # Small potted plant on pegboard shelf
    static_parts.append(create_cylinder("MiniPot", 0.055, 0.09, (-1.58, -0.46, 1.49), mat=mats["coral"], vertices=16, bevel=0.01))
    static_parts.append(create_sphere("MiniSucc1", 0.055, (1.0, 1.0, 1.3), (-1.58, -0.46, 1.58), mat=mats["leaf"], segments=12, rings=8))

    # Upper Shelf on Right Wall (left of window)
    static_parts.append(create_box("Shelf_Right", (0.88, 0.24, 0.05), (-0.75, 1.60, 1.86), mat=mats["oak_mid"], bevel=0.015))
    # Colorful books on right shelf
    book_specs = [
        (-1.05, 0.06, 0.22, "coral"),
        (-0.98, 0.055, 0.20, "butter"),
        (-0.91, 0.065, 0.24, "mint"),
        (-0.84, 0.055, 0.19, "lilac"),
        (-0.77, 0.06, 0.23, "blush"),
    ]
    for b_idx, (bx, bw, bh, bm) in enumerate(book_specs):
        static_parts.append(create_box(f"ShelfBook_{b_idx}", (bw, 0.17, bh), (bx, 1.58, 1.885 + bh / 2), mat=mats[bm], bevel=0.01))
    # Small ceramic cup & figurine on right shelf
    static_parts.append(create_cylinder("ShelfDecorPot", 0.065, 0.13, (-0.48, 1.58, 1.95), mat=mats["butter"], vertices=18, bevel=0.012))

    # Cute Round Wall Clock on Left Wall (positioned cleanly below fairy string lights)
    static_parts.append(create_cylinder("Clock_Rim", 0.14, 0.045, (-1.69, 0.35, 1.86), (0, math.pi / 2, 0), mat=mats["oak_warm"], vertices=24, bevel=0.012))
    static_parts.append(create_cylinder("Clock_Face", 0.11, 0.05, (-1.68, 0.35, 1.86), (0, math.pi / 2, 0), mat=mats["cream"], vertices=24, bevel=0.005))

    # Poster on Right Wall (below right shelf)
    static_parts.append(create_box("Poster_Frame", (0.48, 0.03, 0.62), (-0.42, 1.69, 1.24), mat=mats["cream"], bevel=0.01))
    static_parts.append(create_box("Poster_Inner", (0.40, 0.02, 0.54), (-0.42, 1.675, 1.24), mat=mats["lilac"], bevel=0.004))

    # Potted Monstera-like Floor Plant in Back-Right Corner (X = 1.38, Y = 1.32)
    static_parts.append(create_cylinder("FloorPot", 0.18, 0.28, (1.42, 1.35, 0.14), mat=mats["coral"], vertices=20, bevel=0.025))
    for l_i, (lx, ly, lz, rx, ry, rz) in enumerate([
        (1.42, 1.35, 0.44, 0.2, 0.2, 0.0),
        (1.30, 1.25, 0.40, 0.45, -0.25, 1.2),
        (1.52, 1.24, 0.38, 0.4, 0.35, -0.8),
        (1.38, 1.46, 0.46, -0.35, 0.1, 2.3),
        (1.50, 1.42, 0.42, -0.25, 0.4, -2.0),
    ]):
        static_parts.append(create_sphere(f"PlantLeaf_{l_i}", 0.14, (1.1, 0.75, 0.28), (lx, ly, lz), (rx, ry, rz),
                                          mat=mats["leaf" if l_i % 2 == 0 else "leaf_dark"], segments=14, rings=10))

    # 6. Overhead String Lights along both walls
    w1, b1 = create_catenary_lights((-1.64, -0.85, 2.28), (-1.64, 1.55, 2.28), 0.22, 6, mats["oak_dark"], mats["string_bulb"])
    w2, b2 = create_catenary_lights((-1.55, 1.64, 2.28), (0.12, 1.64, 2.28), 0.18, 5, mats["oak_dark"], mats["string_bulb"])
    static_parts.extend(w1 + w2)
    string_lights = join_objects(b1 + b2, "Prop_StringLights")

    # 7. Woven Pastel Front Rug (wide open clearance for Raka & Live Lab!)
    static_parts.append(create_box("FrontRug_Main", (1.62, 1.26, 0.028), (0.42, -0.42, 0.014), mat=mats["lilac"], bevel=0.014, segments=3))
    static_parts.append(create_box("FrontRug_Inner", (1.36, 1.00, 0.032), (0.42, -0.42, 0.015), mat=mats["cream"], bevel=0.012, segments=2))

    # 8. Separate Cozy Desk Chair (Prop_DeskChair — aligned to Lila Sit_Type!)
    chair_x, chair_y = -0.60, 0.42
    chair_parts = [
        # Cushion seat top at Z = 0.43
        create_box("Chair_Seat", (0.46, 0.46, 0.11), (chair_x, chair_y, 0.375), mat=mats["blush"], bevel=0.045, segments=4),
        # Soft curved backrest (at +X behind Lila since Lila faces -X desk)
        create_box("Chair_Back", (0.10, 0.44, 0.44), (chair_x + 0.21, chair_y, 0.65), (0, 0.08, 0), mat=mats["blush"], bevel=0.04, segments=4),
        create_box("Chair_Stem", (0.07, 0.07, 0.24), (chair_x, chair_y, 0.20), mat=mats["cream"], bevel=0.015),
        create_cylinder("Chair_BaseHub", 0.06, 0.08, (chair_x, chair_y, 0.09), mat=mats["cream"], vertices=16, bevel=0.01),
    ]
    for a_i in range(5):
        ang = a_i * (2.0 * math.pi / 5.0)
        lx = chair_x + math.cos(ang) * 0.15
        ly = chair_y + math.sin(ang) * 0.15
        chair_parts.append(create_box(f"Chair_Leg_{a_i}", (0.26, 0.045, 0.04), (lx, ly, 0.065), (0, 0, ang), mat=mats["cream"], bevel=0.012))
        chair_parts.append(create_sphere(f"Chair_Wheel_{a_i}", 0.028, (1, 1, 1), (chair_x + math.cos(ang) * 0.25, chair_y + math.sin(ang) * 0.25, 0.028), mat=mats["slate"], segments=10, rings=8))
    prop_chair = join_objects(chair_parts, "Prop_DeskChair", pivot=(chair_x, chair_y, 0.0))

    # 9. Interactive Cozy Mushroom Desk Lamp (Prop_DeskLamp)
    lamp_x, lamp_y = -1.44, -0.22
    lamp_parts = [
        create_cylinder("Lamp_Base", 0.085, 0.18, (lamp_x, lamp_y, 0.825), mat=mats["cream"], vertices=20, bevel=0.025),
        create_sphere("Lamp_Shade", 0.16, (1.0, 1.0, 0.65), (lamp_x, lamp_y, 0.96), mat=mats["butter"], segments=22, rings=14),
        create_sphere("Lamp_Bulb", 0.075, (1.0, 1.0, 0.75), (lamp_x, lamp_y, 0.91), mat=mats["lamp_glow"], segments=14, rings=10),
    ]
    prop_lamp = join_objects(lamp_parts, "Prop_DeskLamp", pivot=(lamp_x, lamp_y, 0.735))

    # 10. Interactive Ceramic Coffee Mug (Prop_CoffeeMug)
    mug_x, mug_y = -1.04, -0.14
    mug_parts = [
        create_cylinder("Mug_Body", 0.055, 0.11, (mug_x, mug_y, 0.79), mat=mats["coral"], vertices=20, bevel=0.012),
        create_cylinder("Mug_Coffee", 0.045, 0.015, (mug_x, mug_y, 0.84), mat=mats["oak_dark"], vertices=16, bevel=0.003),
        create_box("Mug_Handle", (0.04, 0.02, 0.065), (mug_x + 0.058, mug_y, 0.79), mat=mats["coral"], bevel=0.008),
    ]
    prop_coffee = join_objects(mug_parts, "Prop_CoffeeMug", pivot=(mug_x, mug_y, 0.735))

    # 11. Interactive Cozy & Pets Teaser Corner (Prop_PetCorner — front-right)
    pet_x, pet_y = 0.78, 0.92
    pet_parts = [
        # Soft round plush pet bed cushion (smooth beveled ring + plush rounded inner pillow)
        create_cylinder("PetBed_Outer", 0.36, 0.14, (pet_x, pet_y, 0.07), mat=mats["coral"], vertices=28, bevel=0.045),
        create_sphere("PetBed_Inner", 1.0, (0.27, 0.27, 0.055), (pet_x, pet_y, 0.115), mat=mats["cream"], segments=24, rings=14),
        # Cute sleepy clay kitty curled up inside!
        create_sphere("Kitty_Body", 0.16, (1.2, 0.95, 0.78), (pet_x - 0.02, pet_y + 0.01, 0.21), (0, 0, 0.4), mat=mats["pet_fur"], segments=20, rings=14),
        create_sphere("Kitty_Head", 0.13, (1.05, 1.0, 0.95), (pet_x + 0.11, pet_y - 0.06, 0.27), (0, 0, -0.5), mat=mats["pet_fur"], segments=20, rings=14),
        create_sphere("Kitty_EarL", 0.05, (0.7, 0.6, 1.35), (pet_x + 0.06, pet_y - 0.12, 0.37), (0.2, -0.2, 0), mat=mats["pet_fur"], segments=12, rings=8),
        create_sphere("Kitty_EarR", 0.05, (0.7, 0.6, 1.35), (pet_x + 0.17, pet_y - 0.02, 0.37), (-0.15, 0.25, 0), mat=mats["pet_fur"], segments=12, rings=8),
        create_sphere("Kitty_Nose", 0.02, (1.1, 0.8, 0.8), (pet_x + 0.19, pet_y - 0.13, 0.26), mat=mats["pet_nose"], segments=10, rings=8),
        create_sphere("Kitty_Tail", 0.045, (2.2, 0.7, 0.7), (pet_x - 0.14, pet_y - 0.08, 0.19), (0, 0, 0.8), mat=mats["pet_fur"], segments=12, rings=8),
        # Cute mini food bowl beside bed
        create_cylinder("PetBowl", 0.10, 0.065, (pet_x + 0.44, pet_y - 0.18, 0.032), mat=mats["mint"], vertices=20, bevel=0.015),
        create_cylinder("PetFood", 0.075, 0.02, (pet_x + 0.44, pet_y - 0.18, 0.06), mat=mats["oak_dark"], vertices=16, bevel=0.005),
    ]
    prop_pet = join_objects(pet_parts, "Prop_PetCorner", pivot=(pet_x, pet_y, 0.0))

    # 12. Left Exterior 3D Wooden Hanging Signpost (Signature Sooah's Room Navigation!)
    # Structural post + arm (joined into static room)
    post_x, post_y = -1.88, -2.30
    static_parts.append(create_box("SignPost_Arm", (0.12, 0.96, 0.14), (post_x, -2.26, 2.26), mat=mats["oak_warm"], bevel=0.026))
    static_parts.append(create_box("SignPost_Pole", (0.12, 0.12, 1.85), (post_x, post_y, 1.48), mat=mats["oak_warm"], bevel=0.024))

    # 4 Separate Clickable Wooden Planks facing camera (+X, slightly angled toward camera at +X, -Y)
    # Camera is at (+X, -Y); plank faces (+X, -Y) cleanly when rotated slightly around Z by -0.25 rad
    sign_specs = [
        ("Sign_Packs",  "PACKS",      1.98,  0.03),
        ("Sign_Cast",   "CAST & RIG", 1.62, -0.025),
        ("Sign_Free",   "FREE RAKA",  1.26,  0.02),
        ("Sign_Studio", "STUDIO",     0.90, -0.03),
    ]
    sign_objs = []
    for s_name, s_label, sz, tilt_x in sign_specs:
        # Plank spans along Y (width 0.78), thin in X (0.075), tall in Z (0.25)
        # Facing +X (and slightly angled around Z by -0.35 rad so it faces camera at +X,-Y squarely!)
        yaw = math.radians(-34)
        plank = create_box(
            f"{s_name}_Plank",
            (0.08, 0.80, 0.25),
            (post_x + 0.04, post_y, sz),
            (tilt_x, 0.0, yaw),
            mat=mats["oak_mid"],
            bevel=0.022,
            segments=3,
        )
        # Raised 3D cream lettering on front face (+X side of plank)
        nx = math.cos(yaw)
        ny = math.sin(yaw)
        tx = post_x + 0.04 + nx * 0.046
        ty = post_y + ny * 0.046
        # Text default lies on XY facing +Z. Rotate X by +90 deg -> faces -Y. Rotate Z by +90 deg -> faces +X!
        text_rot = (math.pi / 2 + tilt_x, 0.0, math.pi / 2 + yaw)
        font_sz = 0.115 if len(s_label) <= 6 else 0.095
        txt_mesh = create_sign_text(s_label, (tx, ty, sz), text_rot, font_sz, 0.012, mats["sign_text"])
        sign_obj = join_objects([plank, txt_mesh], s_name, pivot=(post_x + 0.04, post_y, sz))
        sign_objs.append(sign_obj)

    # Join static room into one clean mesh
    stage_room = join_objects(static_parts, "Stage_Room", pivot=(0.0, 0.0, 0.0))

    # 13. Anchor Empties for Characters (Blender Z-up -> glTF Y-up)
    def add_empty(name, loc, rot_z=0.0):
        emp = bpy.data.objects.new(name, None)
        emp.empty_display_type = "PLAIN_AXES"
        emp.empty_display_size = 0.25
        emp.location = loc
        emp.rotation_euler = (0.0, 0.0, rot_z)
        bpy.context.collection.objects.link(emp)
        return emp

    # Lila sits at chair (-0.60, 0.42, 0.0) facing the desk (-X -> in Blender +Y is front? Check character forward!)
    # Note: glTF characters face +Z in Three.js (= -Y in Blender). We set clean anchors and orient in Three.js too.
    add_empty("Spot_Lila", (chair_x, chair_y, 0.0), rot_z=0.0)
    add_empty("Spot_Raka", (0.45, -0.35, 0.028), rot_z=0.0)
    add_empty("Spot_LabCenter", (0.35, -0.42, 0.028), rot_z=0.0)

    bake_targets = [
        stage_room,
        prop_chair,
        prop_lamp,
        prop_coffee,
        prop_pet,
        *sign_objs,
    ]
    emissive_targets = [window_glow, string_lights]
    return bake_targets, emissive_targets, mats


def setup_world_and_lights(mode="day", mats=None):
    # Remove existing lights
    for obj in list(bpy.data.objects):
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)

    world = bpy.context.scene.world or bpy.data.worlds.new("CozyWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    def add_area(name, loc, target, energy, color_hex, size=3.0):
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.color = hex_to_rgba(color_hex)[:3]
        ldata.size = size
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = Vector(loc)
        direction = Vector(target) - Vector(loc)
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(lobj)
        return lobj

    def add_point(name, loc, energy, color_hex, radius=0.18):
        ldata = bpy.data.lights.new(name=name, type="POINT")
        ldata.energy = energy
        ldata.color = hex_to_rgba(color_hex)[:3]
        ldata.shadow_soft_size = radius
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = Vector(loc)
        bpy.context.collection.objects.link(lobj)
        return lobj

    if mode == "day":
        bg.inputs["Color"].default_value = hex_to_rgba("#EDE4F3")
        bg.inputs["Strength"].default_value = 0.82
        # Soft pastel warm sun key from front-right
        add_area("Key_Day", (4.8, -4.4, 6.2), (0.0, 0.0, 0.8), energy=360, color_hex="#FFF2E2", size=3.8)
        # Soft lilac-pink fill from left-front (gives Sooah's signature dreamy bounce!)
        add_area("Fill_Day", (-4.2, -4.8, 3.6), (0.0, 0.2, 1.0), energy=150, color_hex="#F4DFF2", size=4.5)
        # Gentle window sunbeam from right wall
        add_area("Window_Day", (1.0, 2.8, 1.8), (-0.4, 0.2, 0.5), energy=95, color_hex="#FFF0C8", size=1.4)
        # Subtle warm interior desk lamp accent
        add_point("Lamp_Day", (-1.42, -0.20, 0.88), energy=10, color_hex="#FFD584", radius=0.15)
        if mats:
            mats["lamp_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.35
            mats["window_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.75
            mats["string_bulb"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.45
            mats["screen"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.55
    else:
        # Cozy Twilight / Night mode: soft plum ambient + glowing warm desk lamp & fairy lights!
        bg.inputs["Color"].default_value = hex_to_rgba("#2B2344")
        bg.inputs["Strength"].default_value = 0.45
        # Cool moonlight from right window
        add_area("Moon_Night", (1.2, 3.2, 2.4), (-0.3, -0.2, 0.5), energy=85, color_hex="#A7C4FF", size=1.8)
        # Gentle twilight rim
        add_area("Rim_Night", (4.5, -4.5, 5.2), (0.0, 0.0, 0.8), energy=75, color_hex="#9B8AD4", size=4.0)
        # Warm cozy desk lamp pool!
        add_point("Lamp_Night", (-1.28, -0.14, 0.94), energy=95, color_hex="#FFB454", radius=0.22)
        # Soft pink-lavender monitor glow
        add_point("Screen_Night", (-1.24, 0.42, 1.06), energy=26, color_hex="#F5A8D4", radius=0.25)
        # Overhead warm string lights bounce
        add_point("Strings_Night1", (-1.35, 0.40, 2.05), energy=36, color_hex="#FFCE73", radius=0.35)
        add_point("Strings_Night2", (-0.60, 1.35, 2.05), energy=32, color_hex="#FFCE73", radius=0.35)
        # Soft warm pool near pet corner & front signs so wooden signs stay legible at night!
        add_point("Signs_Night", (-1.30, -2.25, 1.65), energy=38, color_hex="#FFD59E", radius=0.35)
        add_point("Rug_Night", (0.45, -0.35, 1.35), energy=30, color_hex="#FFE0B5", radius=0.45)
        if mats:
            mats["lamp_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 3.8
            mats["window_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = hex_to_rgba("#6E88C9")
            mats["window_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.15
            mats["string_bulb"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 3.2
            mats["screen"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.6


def unwrap_shared_atlas(bake_targets):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bake_targets:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = bake_targets[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.008, scale_to_bounds=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")


def bake_mode_to_image(bake_targets, image_name, output_path, res=2048):
    img = bpy.data.images.new(name=image_name, width=res, height=res, alpha=False)
    img.colorspace_settings.name = "sRGB"

    # Add an unconnected Image Texture node pointing to `img` in every material on bake_targets
    temp_nodes = []
    seen_mats = set()
    for obj in bake_targets:
        for slot in obj.material_slots:
            mat = slot.material
            if mat and mat not in seen_mats:
                seen_mats.add(mat)
                nt = mat.node_tree
                tex_node = nt.nodes.new("ShaderNodeTexImage")
                tex_node.image = img
                nt.nodes.active = tex_node
                temp_nodes.append((nt, tex_node))

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 2
    scene.render.bake.use_pass_direct = True
    scene.render.bake.use_pass_indirect = True
    scene.render.bake.use_pass_color = True
    scene.render.bake.margin = 6
    scene.render.bake.use_clear = True

    # Bake all targets together into the shared atlas in ONE Cycles call!
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bake_targets:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = bake_targets[0]
    bpy.ops.object.bake(type="COMBINED")
    bpy.ops.object.select_all(action="DESELECT")

    # Save as WebP for crisp lightweight browser loading
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 88
    img.save_render(output_path)

    # Clean up temporary bake nodes
    for nt, node in temp_nodes:
        nt.nodes.remove(node)

    return img


def assign_baked_material(bake_targets, day_img):
    baked_mat = bpy.data.materials.new(name="MAT_StageBaked")
    baked_mat.use_nodes = True
    nt = baked_mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = day_img
    bsdf.inputs["Roughness"].default_value = 0.92
    bsdf.inputs["Metallic"].default_value = 0.0
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    for obj in bake_targets:
        obj.data.materials.clear()
        obj.data.materials.append(baked_mat)


def render_preview(filename, include_chars=False):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 800
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.05

    # Camera matching Three.js isometric FOV 32 deg showing full pond + signpost + roof
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens_unit = "FOV"
    cam_data.angle = math.radians(32)
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    cam_obj.location = Vector((8.4, -8.4, 5.9))
    direction = Vector((-0.25, -0.15, 0.96)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    imported_objs = []
    if include_chars:
        before = set(bpy.data.objects)
        lila_path = os.path.join(CHAR_DIR, "cozy-lila-student.glb")
        raka_path = os.path.join(CHAR_DIR, "cozy-raka-student.glb")
        if os.path.exists(lila_path):
            bpy.ops.import_scene.gltf(filepath=lila_path)
            lila_new = [o for o in bpy.data.objects if o not in before]
            roots = [o for o in lila_new if o.parent is None]
            for r in roots:
                r.location = Vector((-0.60, 0.42, 0.0))
                r.rotation_mode = "XYZ"
                r.rotation_euler = (0.0, 0.0, math.radians(-90))
            imported_objs.extend(lila_new)
            before = set(bpy.data.objects)
        if os.path.exists(raka_path):
            bpy.ops.import_scene.gltf(filepath=raka_path)
            raka_new = [o for o in bpy.data.objects if o not in before]
            roots = [o for o in raka_new if o.parent is None]
            for r in roots:
                r.location = Vector((0.45, -0.35, 0.028))
                r.rotation_mode = "XYZ"
                r.rotation_euler = (0.0, 0.0, math.radians(45))
            imported_objs.extend(raka_new)

    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = filename
    bpy.ops.render.render(write_still=True)

    # Clean up camera & temporary imported characters
    bpy.data.objects.remove(cam_obj, do_unlink=True)
    for o in imported_objs:
        if o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)


def main():
    clear_scene()
    bake_targets, emissive_targets, mats = build_cozy_room()

    # Use Filmic/AgX consistently for crisp pastel tones
    scene = bpy.context.scene
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.1

    print("[CozyStage] Unwrapping shared 2048px UV atlas...")
    unwrap_shared_atlas(bake_targets)

    # 1. DAY lighting & Cycles bake + preview render
    print("[CozyStage] Baking Day Cycles lightmap...")
    setup_world_and_lights("day", mats)
    day_webp = os.path.join(STAGE_DIR, "stage-day.webp")
    day_img = bake_mode_to_image(bake_targets, "StageDayBaked", day_webp, res=2048)
    render_preview(os.path.join(IMAGES_DIR, "cozy-room-day.png"), include_chars=True)

    # 2. NIGHT lighting & Cycles bake + preview render
    print("[CozyStage] Baking Night Cycles lightmap...")
    setup_world_and_lights("night", mats)
    night_webp = os.path.join(STAGE_DIR, "stage-night.webp")
    bake_mode_to_image(bake_targets, "StageNightBaked", night_webp, res=2048)
    render_preview(os.path.join(IMAGES_DIR, "cozy-room-night.png"), include_chars=True)

    # 3. Assign baked material & export clean GLB (without lights/camera/characters)
    for obj in list(bpy.data.objects):
        if obj.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(obj, do_unlink=True)

    # Use day baked image for default GLB material (Three.js loads stage-day.webp & stage-night.webp directly!)
    assign_baked_material(bake_targets, day_img)

    glb_path = os.path.join(STAGE_DIR, "cozy-room-stage.glb")
    print(f"[CozyStage] Exporting {glb_path}...")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_image_format="WEBP",
        export_image_quality=85,
        export_materials="EXPORT",
    )
    print("[CozyStage] Done! Exported GLB + Day/Night baked textures + QA renders.")


if __name__ == "__main__":
    main()
