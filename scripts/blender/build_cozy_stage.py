"""
Deterministic Blender 5.3 build & Cycles-bake pipeline (Stage V2 — Sooah-Grade Polish)
for Cozy Universe by Rushday.dev.

Upgrades over V1:
- Procedural wood grain, mossy river pebble shading, and warm Ambient Occlusion
  cavity tinting baked directly into all clay & wood surfaces.
- Dual 2048x2048 WebP Cycles lightmap atlases (Atlas 1: Room structure/floor/pond;
  Atlas 2: Furniture, rich storytelling props, and clickable wooden signposts)
  for 2x-4x sharper texel density and ultra-creamy contact shadows.
- Rich lived-in storytelling clutter: staggered chunky floor planks, embossed
  "COZY!" rug, perforated pegboard with cascading vine plant, headphone stand,
  daisy flower vase, mechanical keyboard with keycaps, sticky notes, under-desk
  storage boxes, mini floor lamp, slippers, wall outlets & draped cords, stacked
  books + pencil cup, plump dual-tone swivel chair, and 3D wooden "RUSHDAY DEV!"
  letters on the windowsill.
- Preserves the Cozy & Pets reference corner (bed, sleeping kitty, food bowl)
  and exact Three.js interactive node contract.

Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/blender/build_cozy_stage.py
"""

import math
import os
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STAGE_DIR = os.path.join(REPO_ROOT, "public", "models", "stage")
IMAGES_DIR = os.path.join(REPO_ROOT, "public", "images")
CHAR_DIR = os.path.join(REPO_ROOT, "public", "models", "cafe")

os.makedirs(STAGE_DIR, exist_ok=True)
os.makedirs(IMAGES_DIR, exist_ok=True)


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


def blend_hex(hex_a, hex_b, factor):
    a = hex_to_rgba(hex_a)
    b = hex_to_rgba(hex_b)
    return tuple(a[i] * (1.0 - factor) + b[i] * factor for i in range(4))


def make_clay_mat(
    name,
    hex_color,
    ao_tint_hex="#C89E92",
    ao_strength=0.22,
    ao_dist=0.45,
    roughness=0.80,
    emission_hex=None,
    emission_strength=0.0,
):
    """Matte tactile clay shader with warm Ambient Occlusion cavity softening."""
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.16

    base_col = hex_to_rgba(hex_color)
    cavity_col = blend_hex(hex_color, ao_tint_hex, 0.55)

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 4
    ao.inputs["Distance"].default_value = ao_dist

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.18
    ramp.color_ramp.elements[1].position = 0.95

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["Factor"].default_value = ao_strength
    mix.inputs["A"].default_value = cavity_col
    mix.inputs["B"].default_value = base_col

    # Multiply AO factor softly: where AO is 0 (crevice), pull toward warm cavity_col
    ao_lerp = nt.nodes.new("ShaderNodeMix")
    ao_lerp.data_type = "RGBA"
    ao_lerp.inputs["A"].default_value = tuple(
        base_col[i] * (1.0 - ao_strength) + cavity_col[i] * ao_strength for i in range(4)
    )
    ao_lerp.inputs["B"].default_value = base_col

    nt.links.new(ao.outputs["AO"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], ao_lerp.inputs["Factor"])
    nt.links.new(ao_lerp.outputs["Result"], bsdf.inputs["Base Color"])

    if emission_hex and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emission_hex)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_wood_mat(
    name,
    hex_light,
    hex_dark,
    grain_scale=(0.8, 3.2, 0.8),
    roughness=0.76,
    ao_strength=0.30,
):
    """Smooth matte clay-painted wood with ultra-subtle organic tone drift (no zebra ripples)."""
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.20

    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = grain_scale

    # Very gentle stretched low-frequency noise (gives painterly warmth without wavy stripes)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 2.6
    noise.inputs["Detail"].default_value = 2.0
    noise.inputs["Roughness"].default_value = 0.45

    soft_ramp = nt.nodes.new("ShaderNodeValToRGB")
    soft_ramp.color_ramp.elements[0].position = 0.25
    soft_ramp.color_ramp.elements[0].color = hex_to_rgba(hex_dark)
    soft_ramp.color_ramp.elements[1].position = 0.78
    soft_ramp.color_ramp.elements[1].color = hex_to_rgba(hex_light)

    # Blend subtle variation (only ~28% mix so wood stays clean, smooth & clay-like!)
    wood_col = nt.nodes.new("ShaderNodeMix")
    wood_col.data_type = "RGBA"
    wood_col.inputs["Factor"].default_value = 0.28
    wood_col.inputs["A"].default_value = hex_to_rgba(hex_light)

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 4
    ao.inputs["Distance"].default_value = 0.36

    ao_tint = nt.nodes.new("ShaderNodeMix")
    ao_tint.data_type = "RGBA"
    ao_tint.blend_type = "MULTIPLY"
    ao_tint.inputs["Factor"].default_value = ao_strength

    ao_ramp = nt.nodes.new("ShaderNodeValToRGB")
    ao_ramp.color_ramp.elements[0].position = 0.10
    ao_ramp.color_ramp.elements[0].color = hex_to_rgba("#8E5D46")
    ao_ramp.color_ramp.elements[1].position = 0.90
    ao_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)

    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], soft_ramp.inputs["Fac"])
    nt.links.new(soft_ramp.outputs["Color"], wood_col.inputs["B"])

    nt.links.new(ao.outputs["AO"], ao_ramp.inputs["Fac"])
    nt.links.new(wood_col.outputs["Result"], ao_tint.inputs["A"])
    nt.links.new(ao_ramp.outputs["Color"], ao_tint.inputs["B"])
    nt.links.new(ao_tint.outputs["Result"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_mossy_pebble_mat(name):
    """Smooth off-white river pebble with organic procedural sage moss patches on top."""
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.84
    bsdf.inputs["Metallic"].default_value = 0.0

    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 4.2
    noise.inputs["Detail"].default_value = 3.0

    mult = nt.nodes.new("ShaderNodeMath")
    mult.operation = "MULTIPLY"

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.36
    ramp.color_ramp.elements[0].color = hex_to_rgba("#F1ECE4")
    ramp.color_ramp.elements[1].position = 0.60
    ramp.color_ramp.elements[1].color = hex_to_rgba("#9DC384")

    nt.links.new(geom.outputs["Normal"], sep.inputs["Vector"])
    nt.links.new(geom.outputs["Position"], noise.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], mult.inputs[0])
    nt.links.new(noise.outputs["Fac"], mult.inputs[1])
    nt.links.new(mult.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_backdrop_mat(name):
    """Matte infinity studio cyclorama with diagonal blush-cream (left) to rich periwinkle-lavender (right)."""
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 1.0
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.0

    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")

    # Camera looks from (+X,-Y) so Camera-Right is (+X + Y) and Up is (+Z).
    # Blend diagonally so left floor stays creamy blush while right/upper cove deepens into dreamy lavender-blue!
    add_xy = nt.nodes.new("ShaderNodeMath")
    add_xy.operation = "ADD"
    mul_z = nt.nodes.new("ShaderNodeMath")
    mul_z.operation = "MULTIPLY"
    mul_z.inputs[1].default_value = 1.35
    add_all = nt.nodes.new("ShaderNodeMath")
    add_all.operation = "ADD"

    map_grad = nt.nodes.new("ShaderNodeMapRange")
    map_grad.inputs["From Min"].default_value = -10.0
    map_grad.inputs["From Max"].default_value = 26.0
    map_grad.inputs["To Min"].default_value = 0.0
    map_grad.inputs["To Max"].default_value = 1.0

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = hex_to_rgba("#F2E2E8")
    e_mid = ramp.color_ramp.elements.new(0.46)
    e_mid.color = hex_to_rgba("#D8CEE9")
    ramp.color_ramp.elements[2].position = 1.0
    ramp.color_ramp.elements[2].color = hex_to_rgba("#9293C4")

    nt.links.new(geom.outputs["Position"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["X"], add_xy.inputs[0])
    nt.links.new(sep.outputs["Y"], add_xy.inputs[1])
    nt.links.new(sep.outputs["Z"], mul_z.inputs[0])
    nt.links.new(add_xy.outputs["Value"], add_all.inputs[0])
    nt.links.new(mul_z.outputs["Value"], add_all.inputs[1])
    nt.links.new(add_all.outputs["Value"], map_grad.inputs["Value"])
    nt.links.new(map_grad.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def create_infinity_cyclorama(name, mat, floor_z=-0.505, flat_r=12.5, curve_r=20.0, segs=64):
    """
    Seamless circular photography studio cyclorama (flat floor smoothly curving up
    into a 20m tall soft cove wall) with continuous radial planar UVs (zero UV seams!).
    """
    import bmesh

    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # Ring profile: center + concentric flat floor rings + smooth quarter-circle upward cove rings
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

    # Center fan (CCW looking from +Z so normals point UP/INWARD toward room & camera!)
    first_ring = rings[0]
    for s in range(segs):
        v1 = first_ring[s]
        v2 = first_ring[(s + 1) % segs]
        bm.faces.new((center_v, v1, v2))

    # Quad strips between rings
    for r_i in range(len(rings) - 1):
        r0 = rings[r_i]
        r1 = rings[r_i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r1[s], r1[sn], r0[sn]))

    bm.normal_update()

    # Continuous seamless top-down radial UV mapping (no seam cuts anywhere on the studio floor/cove!)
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
    # Receive cast shadows from the diorama without ever blocking low-angle Sun/Sky rays!
    obj.visible_shadow = False
    return obj


def set_smooth(obj):
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def apply_modifiers(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    for mod in list(obj.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception:
            pass
    obj.select_set(False)


def create_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.025, segments=3, subsurf=0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = segments
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(32)
        mod.use_clamp_overlap = True
    if subsurf > 0:
        sub = obj.modifiers.new(name="Subsurf", type="SUBSURF")
        sub.levels = subsurf
        sub.render_levels = subsurf
    apply_modifiers(obj)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def create_cylinder(name, radius, depth, loc, rot=(0, 0, 0), mat=None, vertices=28, bevel=0.015):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 3
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(32)
        mod.use_clamp_overlap = True
        apply_modifiers(obj)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def create_sphere(name, radius, scale, loc, rot=(0, 0, 0), mat=None, segments=22, rings=14):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def create_torus(name, major_r, minor_r, loc, rot=(0, 0, 0), scale=(1, 1, 1), mat=None, major_seg=28, minor_seg=14):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=major_seg,
        minor_segments=minor_seg,
        major_radius=major_r,
        minor_radius=minor_r,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def create_tube_curve(name, points, bevel_depth, mat):
    curve_data = bpy.data.curves.new(name, type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = bevel_depth
    curve_data.bevel_resolution = 3
    spline = curve_data.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for i, p in enumerate(points):
        bp = spline.bezier_points[i]
        bp.co = Vector(p)
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    mesh_obj = bpy.context.active_object
    mesh_obj.data.materials.append(mat)
    set_smooth(mesh_obj)
    mesh_obj.select_set(False)
    return mesh_obj


def create_3d_text(text_str, loc, rot, size, depth, mat, bevel=0.004, spacing=1.05):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    txt = bpy.context.active_object
    txt.data.body = text_str
    txt.data.align_x = "CENTER"
    txt.data.align_y = "CENTER"
    txt.data.size = size
    txt.data.extrude = depth
    txt.data.bevel_depth = bevel
    txt.data.bevel_resolution = 2
    txt.data.space_character = spacing
    bpy.context.view_layer.objects.active = txt
    txt.select_set(True)
    bpy.ops.object.convert(target="MESH")
    mesh_obj = bpy.context.active_object
    mesh_obj.data.materials.append(mat)
    set_smooth(mesh_obj)
    mesh_obj.select_set(False)
    return mesh_obj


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
    # Apply rotation & scale so every joined prop and spinning fan exports with
    # pure identity (0, 0, 0) local axes around its exact pivot!
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if pivot is not None:
        bpy.context.scene.cursor.location = Vector(pivot)
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    else:
        bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    bpy.ops.object.select_all(action="DESELECT")
    return joined


def create_catenary_lights(p0, p1, sag, count, wire_mat, bulb_mat):
    pts = []
    steps = count + 1
    for i in range(steps + 1):
        t = i / steps
        x = p0[0] + (p1[0] - p0[0]) * t
        y = p0[1] + (p1[1] - p0[1]) * t
        z = p0[2] + (p1[2] - p0[2]) * t - sag * 4.0 * t * (1.0 - t)
        pts.append((x, y, z))

    wire = create_tube_curve("FairyWire", pts, 0.006, wire_mat)
    bulbs = []
    for i in range(1, count + 1):
        p = pts[i]
        bulbs.append(
            create_sphere(
                f"Bulb_{i}",
                0.036,
                (1.0, 1.0, 1.15),
                (p[0], p[1], p[2] - 0.032),
                mat=bulb_mat,
                segments=12,
                rings=8,
            )
        )
    return [wire], bulbs


def build_cozy_room_v2():
    mats = {
        # Surfaces & Structure
        "backdrop": make_backdrop_mat("M_Backdrop"),
        "pond": make_clay_mat("M_Pond", "#ABD5F7", ao_tint_hex="#7BAED6", ao_strength=0.18, roughness=0.38),
        "plinth": make_clay_mat("M_Plinth", "#FCF7F5", ao_tint_hex="#D5C0BA", ao_strength=0.22, roughness=0.80),
        "wall": make_clay_mat("M_Wall", "#FFF9F8", ao_tint_hex="#DFC7CB", ao_strength=0.24, ao_dist=0.65, roughness=0.84),
        # Wood variations with soft procedural grain
        "oak_floor_a": make_wood_mat("M_OakFloorA", "#E9BB8D", "#D69D6C", grain_scale=(1.0, 5.5, 1.0)),
        "oak_floor_b": make_wood_mat("M_OakFloorB", "#E2B080", "#CC8F5E", grain_scale=(1.2, 6.2, 1.0)),
        "oak_floor_c": make_wood_mat("M_OakFloorC", "#DFAA7A", "#C78958", grain_scale=(0.9, 5.0, 1.0)),
        "oak_desk": make_wood_mat("M_OakDesk", "#EBC196", "#D6A170", grain_scale=(1.2, 4.5, 1.2), roughness=0.70),
        "oak_trim": make_wood_mat("M_OakTrim", "#DBA372", "#BD8050", grain_scale=(2.0, 4.5, 2.0)),
        "oak_dark": make_wood_mat("M_OakDark", "#A87046", "#875330", grain_scale=(2.0, 5.0, 2.0)),
        "sign_wood": make_wood_mat("M_SignWood", "#E5AE7C", "#C98D5C", grain_scale=(1.5, 4.0, 1.5)),
        "sign_text": make_clay_mat("M_SignText", "#FFFBF4", ao_tint_hex="#E5C8A8", ao_strength=0.16, roughness=0.68),
        # Pastel Clay Props
        "blush": make_clay_mat("M_Blush", "#F7CEDB", ao_tint_hex="#CE96AA", ao_strength=0.24),
        "blush_soft": make_clay_mat("M_BlushSoft", "#FCE3EC", ao_tint_hex="#D6A9B9", ao_strength=0.20),
        "lilac": make_clay_mat("M_Lilac", "#DFCEF2", ao_tint_hex="#B19AC9", ao_strength=0.24),
        "lilac_deep": make_clay_mat("M_LilacDeep", "#C4AFDF", ao_tint_hex="#927BB0", ao_strength=0.26),
        "sky": make_clay_mat("M_Sky", "#9DC9EC", ao_tint_hex="#6E9CC4", ao_strength=0.24),
        "sky_deep": make_clay_mat("M_SkyDeep", "#6B9CC4", ao_tint_hex="#477396", ao_strength=0.25),
        "cream": make_clay_mat("M_Cream", "#FFF9F0", ao_tint_hex="#DEC9B6", ao_strength=0.20),
        "pebble": make_mossy_pebble_mat("M_MossyPebble"),
        "leaf": make_clay_mat("M_Leaf", "#80B574", ao_tint_hex="#55844C", ao_strength=0.24),
        "leaf_dark": make_clay_mat("M_LeafDark", "#63965A", ao_tint_hex="#416B3A", ao_strength=0.26),
        "coral": make_clay_mat("M_Coral", "#EC947E", ao_tint_hex="#BD6753", ao_strength=0.24),
        "terracotta": make_clay_mat("M_Terracotta", "#D88972", ao_tint_hex="#A35A45", ao_strength=0.26),
        "kraft": make_clay_mat("M_Kraft", "#C99B72", ao_tint_hex="#966A45", ao_strength=0.28),
        "kraft_lid": make_clay_mat("M_KraftLid", "#B5855C", ao_tint_hex="#825836", ao_strength=0.28),
        "butter": make_clay_mat("M_Butter", "#FAD88C", ao_tint_hex="#CCA04E", ao_strength=0.22),
        "mint": make_clay_mat("M_Mint", "#B2DFC9", ao_tint_hex="#7CB098", ao_strength=0.22),
        "slate": make_clay_mat("M_Slate", "#4A4252", ao_tint_hex="#26202C", ao_strength=0.25, roughness=0.62),
        "cord": make_clay_mat("M_Cord", "#3D3744", ao_tint_hex="#1D1922", ao_strength=0.20, roughness=0.58),
        "gold_accent": make_clay_mat("M_GoldAccent", "#E8B058", ao_tint_hex="#B57E2C", ao_strength=0.22, roughness=0.55),
        # Luminous Accents
        "screen": make_clay_mat("M_Screen", "#FFF4F8", ao_strength=0.05, roughness=0.30, emission_hex="#FFF4F8", emission_strength=0.55),
        "lamp_glow": make_clay_mat("M_LampGlow", "#FFEAB2", ao_strength=0.05, roughness=0.35, emission_hex="#FFD275", emission_strength=0.45),
        "window_glow": make_clay_mat("M_WindowGlow", "#FFF8E6", ao_strength=0.0, roughness=0.45, emission_hex="#FFF5D8", emission_strength=0.75),
        "string_bulb": make_clay_mat("M_StringBulb", "#FFF4CE", ao_strength=0.05, roughness=0.35, emission_hex="#FFE39E", emission_strength=0.45),
        "pc_glow": make_clay_mat("M_PCGlow", "#FFD6EE", ao_strength=0.02, roughness=0.30, emission_hex="#FFC4E8", emission_strength=1.15),
        "pc_rgb_mint": make_clay_mat("M_PCRgbMint", "#C4F7E2", ao_strength=0.02, roughness=0.30, emission_hex="#A8F0D6", emission_strength=0.95),
        # Pet Corner
        "pet_fur": make_clay_mat("M_PetFur", "#F5CB95", ao_tint_hex="#C7945E", ao_strength=0.24),
        "pet_nose": make_clay_mat("M_PetNose", "#DC7D74", ao_tint_hex="#A8524B", ao_strength=0.20),
    }

    room_parts = []
    prop_parts = []

    # =========================================================================
    # ATLAS 1 — STAGE ROOM STRUCTURE (Pond, Plinth, Staggered Floor, Walls, Rug)
    # =========================================================================

    # 1. Soft Pastel Pond + Thick Rounded Plinth Slab
    room_parts.append(create_cylinder("Pond", 2.82, 0.22, (0.06, -0.06, -0.40), mat=mats["pond"], vertices=64, bevel=0.085))
    room_parts.append(create_box("Plinth_Upper", (3.88, 3.88, 0.28), (0.0, 0.0, -0.18), mat=mats["plinth"], bevel=0.10, segments=4))
    room_parts.append(create_box("Plinth_Lip", (3.72, 3.72, 0.14), (0.0, 0.0, -0.30), mat=mats["cream"], bevel=0.06, segments=3))

    # Organic Mossy River Pebbles + Plump Teardrop Leaves around pond front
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

    # 2. Staggered Chunky Wooden Floor Planks (real cross-joints like Sooah's Room!)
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
    # Right wall around recessed window opening (X: 0.25..1.35, Z: 0.96..2.10)
    room_parts.append(create_box("Wall_Right_LeftPier", (2.20, 0.24, 2.66), (-0.84, 1.82, 1.33), mat=mats["wall"], bevel=0.035, segments=3))
    room_parts.append(create_box("Wall_Right_RightPier", (0.60, 0.24, 2.66), (1.64, 1.82, 1.33), mat=mats["wall"], bevel=0.035, segments=3))
    room_parts.append(create_box("Wall_Right_BelowWin", (1.16, 0.24, 0.98), (0.80, 1.82, 0.49), mat=mats["wall"], bevel=0.03, segments=3))
    room_parts.append(create_box("Wall_Right_AboveWin", (1.16, 0.24, 0.58), (0.80, 1.82, 2.37), mat=mats["wall"], bevel=0.03, segments=3))

    # Wooden Baseboards
    room_parts.append(create_box("Baseboard_Left", (0.06, 3.58, 0.14), (-1.68, 0.0, 0.07), mat=mats["cream"], bevel=0.016))
    room_parts.append(create_box("Baseboard_Right", (3.58, 0.06, 0.14), (0.0, 1.68, 0.07), mat=mats["cream"], bevel=0.016))

    # Chunky Stepped Oak Roof Cornice with Corner Cap (eliminates V1 top corner seam!)
    room_parts.append(create_box("RoofBeam_Left", (0.44, 4.04, 0.24), (-1.84, -0.02, 2.74), mat=mats["oak_trim"], bevel=0.055, segments=4))
    room_parts.append(create_box("RoofBeam_Right", (4.04, 0.44, 0.24), (-0.02, 1.84, 2.74), mat=mats["oak_trim"], bevel=0.055, segments=4))
    room_parts.append(create_box("RoofBeam_CornerCap", (0.48, 0.48, 0.25), (-1.84, 1.84, 2.745), mat=mats["oak_trim"], bevel=0.055, segments=4))
    # Subtle lower trim molding directly under roof beam (kept flush inside wall width)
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

    # Woven Pastel Front Rug with Subtle Raised "COZY!" Lettering (like Sooah's WELCOME! mat)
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

    # Structural Signpost Pole & Arm (non-coplanar slight X offset avoids Cycles self-intersection)
    post_x, post_y = -1.88, -2.32
    room_parts.append(create_box("SignPost_Arm", (0.11, 0.98, 0.14), (post_x - 0.01, -2.28, 2.28), mat=mats["oak_trim"], bevel=0.026))
    room_parts.append(create_box("SignPost_Pole", (0.13, 0.13, 1.88), (post_x, post_y, 1.48), mat=mats["oak_trim"], bevel=0.026))

    # =========================================================================
    # ATLAS 2 — RICH STORYTELLING FURNITURE, CLUTTER & INTERACTIVE PROPS
    # =========================================================================

    # 4. Chunky Creator Desk + Monitor Riser + Cute Monitor + Mechanical Keyboard
    desk_cx, desk_cy = -1.24, 0.44
    # Thicker, plumper oak desktop (like Sooah's desk!)
    prop_parts.append(create_box("Desk_Top", (0.86, 1.76, 0.105), (desk_cx, desk_cy, 0.695), mat=mats["oak_desk"], bevel=0.03, segments=4))
    for lx, ly in [(-1.58, -0.34), (-0.90, -0.34), (-1.58, 1.22), (-0.90, 1.22)]:
        prop_parts.append(create_cylinder(f"DeskLeg_{lx}_{ly}", 0.04, 0.65, (lx, ly, 0.325), mat=mats["oak_trim"], vertices=18, bevel=0.01))

    # Monitor Stand Shelf (riser) + Cute Pastel Monitor with Character Art!
    prop_parts.append(create_box("Monitor_Riser", (0.24, 0.86, 0.045), (-1.45, 0.42, 0.77), mat=mats["oak_trim"], bevel=0.012))
    prop_parts.append(create_box("Monitor_RiserLegL", (0.20, 0.04, 0.06), (-1.45, 0.04, 0.75), mat=mats["oak_trim"], bevel=0.008))
    prop_parts.append(create_box("Monitor_RiserLegR", (0.20, 0.04, 0.06), (-1.45, 0.80, 0.75), mat=mats["oak_trim"], bevel=0.008))

    prop_parts.append(create_box("Monitor_StandBase", (0.16, 0.24, 0.028), (-1.47, 0.42, 0.805), mat=mats["cream"], bevel=0.01))
    prop_parts.append(create_box("Monitor_Neck", (0.055, 0.075, 0.16), (-1.49, 0.42, 0.89), mat=mats["cream"], bevel=0.01))
    prop_parts.append(create_box("Monitor_Frame", (0.085, 0.74, 0.48), (-1.45, 0.42, 1.14), mat=mats["lilac"], bevel=0.032, segments=4))
    prop_parts.append(create_box("Monitor_Screen", (0.03, 0.64, 0.39), (-1.402, 0.42, 1.14), mat=mats["screen"], bevel=0.008))
    # Adorable relief Cozy mascot & UI accents on the monitor screen!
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

    # Cute Detailed Collectibles on Monitor Riser (Left: Mini Bunny Figurine, Right: Retro Pastel Desk Clock + Tiny Potted Succulent!)
    # 1. Mini Clay Bunny Figurine (left side of riser, peeking clearly between headset & monitor stand!)
    bx_f, by_f = -1.39, 0.17
    prop_parts.append(create_sphere("BunnyFig_Body", 0.036, (0.95, 0.95, 1.08), (bx_f, by_f, 0.824), mat=mats["cream"], segments=16, rings=10))
    prop_parts.append(create_sphere("BunnyFig_Head", 0.038, (1.0, 1.05, 0.95), (bx_f, by_f, 0.872), mat=mats["cream"], segments=16, rings=10))
    prop_parts.append(create_sphere("BunnyFig_EarL", 0.013, (0.75, 0.75, 2.2), (bx_f, by_f - 0.016, 0.916), (0.14, 0, 0), mat=mats["cream"], segments=12, rings=8))
    prop_parts.append(create_sphere("BunnyFig_EarR", 0.013, (0.75, 0.75, 2.2), (bx_f, by_f + 0.016, 0.916), (-0.14, 0, 0), mat=mats["cream"], segments=12, rings=8))
    prop_parts.append(create_sphere("BunnyFig_EyeL", 0.0055, (0.5, 1.0, 1.0), (bx_f + 0.035, by_f - 0.012, 0.876), mat=mats["slate"], segments=8, rings=6))
    prop_parts.append(create_sphere("BunnyFig_EyeR", 0.0055, (0.5, 1.0, 1.0), (bx_f + 0.035, by_f + 0.012, 0.876), mat=mats["slate"], segments=8, rings=6))
    prop_parts.append(create_sphere("BunnyFig_CheekL", 0.007, (0.4, 1.1, 0.8), (bx_f + 0.034, by_f - 0.022, 0.866), mat=mats["blush"], segments=8, rings=6))
    prop_parts.append(create_sphere("BunnyFig_CheekR", 0.007, (0.4, 1.1, 0.8), (bx_f + 0.034, by_f + 0.022, 0.866), mat=mats["blush"], segments=8, rings=6))

    # 2. Cute Retro Pastel Digital Desk Clock (right side of monitor riser)
    clx, cly = -1.40, 0.68
    prop_parts.append(create_box("DeskClock_Body", (0.062, 0.115, 0.068), (clx, cly, 0.828), (0, 0, -0.18), mat=mats["blush_soft"], bevel=0.014, segments=3))
    prop_parts.append(create_box("DeskClock_Screen", (0.012, 0.088, 0.044), (clx + 0.028, cly - 0.005, 0.828), (0, 0, -0.18), mat=mats["slate"], bevel=0.004))
    # Tiny glowing mint digital clock digits
    for d_off in [-0.024, -0.010, 0.010, 0.024]:
        prop_parts.append(create_box(f"DeskClock_Digit_{d_off}", (0.004, 0.009, 0.020), (clx + 0.035, cly - 0.005 + d_off, 0.828), (0, 0, -0.18), mat=mats["pc_rgb_mint"], bevel=0.001))
    prop_parts.append(create_cylinder("DeskClock_KnobL", 0.012, 0.010, (clx, cly - 0.032, 0.865), mat=mats["butter"], vertices=14, bevel=0.003))
    prop_parts.append(create_cylinder("DeskClock_KnobR", 0.012, 0.010, (clx, cly + 0.032, 0.865), mat=mats["butter"], vertices=14, bevel=0.003))

    # 3. Tiny Cream Succulent Pot beside Desk Clock on right end of riser
    sux, suy = -1.40, 0.80
    prop_parts.append(create_cylinder("MiniSucc_Pot", 0.026, 0.040, (sux, suy, 0.813), mat=mats["terracotta"], vertices=16, bevel=0.006))
    for s_i in range(5):
        ang = s_i * (2.0 * math.pi / 5.0)
        prop_parts.append(create_sphere(f"MiniSucc_Leaf_{s_i}", 0.016, (1.2, 0.75, 0.55),
                                        (sux + math.cos(ang) * 0.014, suy + math.sin(ang) * 0.014, 0.840), (0, 0.3, ang), mat=mats["leaf"], segments=10, rings=8))
    prop_parts.append(create_sphere("MiniSucc_Center", 0.013, (1.0, 1.0, 0.8), (sux, suy, 0.845), mat=mats["mint"], segments=10, rings=8))

    # Sticky Notes on Left Wall around Monitor!
    sticky_specs = [
        ((-1.69, 0.02, 1.34), 0.09, "butter", 0.08),
        ((-1.69, 0.05, 1.22), 0.085, "mint", -0.06),
        ((-1.69, 0.86, 1.38), 0.09, "blush", -0.10),
        ((-1.69, 0.92, 1.25), 0.08, "sky", 0.05),
    ]
    for idx, (pos, sz, m_key, rx) in enumerate(sticky_specs):
        prop_parts.append(create_box(f"StickyNote_{idx}", (0.012, sz, sz), pos, (rx, 0, 0), mat=mats[m_key], bevel=0.003))

    # Detailed Mechanical Keyboard + Coiled Aviator Cable + Plush Wrist Rest + Desk Mat + Right-Handed Mouse
    prop_parts.append(create_box("DeskMat", (0.36, 0.74, 0.014), (-1.04, 0.42, 0.752), mat=mats["lilac"], bevel=0.006))
    prop_parts.append(create_box("Keyboard_Base", (0.165, 0.44, 0.028), (-1.08, 0.34, 0.768), (0, 0.06, 0), mat=mats["lilac_deep"], bevel=0.01))
    for row_i, row_x in enumerate([-1.125, -1.08, -1.035]):
        for col_j in range(9):
            ky = 0.168 + col_j * 0.043
            k_mat = mats["blush"] if (col_j == 0 or col_j == 8) else (mats["butter"] if (row_i == 2 and col_j == 4) else mats["cream"])
            prop_parts.append(create_box(f"Key_{row_i}_{col_j}", (0.032, 0.033, 0.016), (row_x, ky, 0.788), (0, 0.06, 0), mat=k_mat, bevel=0.004))
    # Plush Rounded Cream-Blush Cloud Wrist Rest in front of Keyboard
    prop_parts.append(create_box("WristRest", (0.062, 0.42, 0.019), (-0.955, 0.34, 0.764), mat=mats["blush_soft"], bevel=0.009, segments=3))
    # Custom Coiled Aviator Keyboard Cable running back under Monitor Riser!
    prop_parts.append(create_cylinder("KB_Connector", 0.009, 0.024, (-1.175, 0.34, 0.764), (0, math.pi / 2, 0), mat=mats["cream"], vertices=12, bevel=0.002))
    prop_parts.append(create_tube_curve("KB_CableLead", [(-1.186, 0.34, 0.762), (-1.220, 0.34, 0.759), (-1.225, 0.30, 0.761)], 0.0055, mats["blush"]))
    for c_i in range(8):
        cy_coil = 0.295 - c_i * 0.014
        prop_parts.append(create_torus(f"KB_Coil_{c_i}", 0.010, 0.0038, (-1.228, cy_coil, 0.763), (math.pi / 2, 0, 0), mat=mats["blush"], major_seg=14, minor_seg=8))
    prop_parts.append(create_cylinder("KB_AviatorPlug", 0.009, 0.034, (-1.228, 0.165, 0.763), (math.pi / 2, 0, 0), mat=mats["cream"], vertices=12, bevel=0.002))
    prop_parts.append(create_tube_curve("KB_CableTail", [(-1.228, 0.148, 0.762), (-1.27, 0.145, 0.759), (-1.36, 0.19, 0.758)], 0.0055, mats["cream"]))

    # Right-handed cute pastel baby-blue mouse + cream scroll wheel (on Lila's RIGHT side, +Y!)
    mouse_x, mouse_y = -1.04, 0.71
    prop_parts.append(create_sphere("Mouse_Body", 0.048, (1.28, 0.86, 0.56), (mouse_x, mouse_y, 0.774), mat=mats["sky"], segments=18, rings=12))
    prop_parts.append(create_cylinder("Mouse_Wheel", 0.011, 0.012, (mouse_x - 0.026, mouse_y, 0.796), (math.pi / 2, 0, 0), mat=mats["cream"], vertices=14, bevel=0.003))

    # Sculpted Over-Ear Sky-Blue Headphones on Wooden Stand (TRUE open top arch + padded cushion + yokes + plush earpads!)
    hp_x, hp_y = -1.25, -0.06
    hp_yaw = math.radians(22)
    ca, sa = math.cos(hp_yaw), math.sin(hp_yaw)

    def hp_pt(lx, ly, lz):
        return (hp_x + lx * ca - ly * sa, hp_y + lx * sa + ly * ca, lz)

    hp_parts = [
        # Chunky wooden stand base, stem & curved top saddle rest (stacked cleanly without buried overlap!)
        create_cylinder("HP_Base", 0.072, 0.020, (hp_x, hp_y, 0.757), mat=mats["oak_trim"], vertices=24, bevel=0.007),
        create_cylinder("HP_BaseRing", 0.054, 0.009, (hp_x, hp_y, 0.772), mat=mats["oak_desk"], vertices=22, bevel=0.003),
        create_cylinder("HP_Stem", 0.014, 0.236, (hp_x, hp_y, 0.895), mat=mats["oak_trim"], vertices=14, bevel=0.003),
        create_box("HP_Saddle", (0.042, 0.058, 0.018), (hp_x, hp_y, 1.015), (0, 0, hp_yaw), mat=mats["oak_desk"], bevel=0.006),
    ]
    # True 180-degree open top headband arch (zero bottom bar!)
    arch_pts = []
    cushion_pts = []
    for k in range(11):
        theta = math.pi * (k / 10.0)  # 0 (right) -> pi (left)
        ax = math.cos(theta) * 0.088
        az = 0.942 + math.sin(theta) * 0.095
        arch_pts.append(hp_pt(ax, 0.0, az))
        if 2 <= k <= 8:
            cushion_pts.append(hp_pt(ax * 0.92, 0.0, az - 0.008))
    hp_parts.append(create_tube_curve("HP_Arch", arch_pts, 0.0155, mats["sky"]))
    hp_parts.append(create_tube_curve("HP_HeadCushion", cushion_pts, 0.013, mats["cream"]))

    # Left & Right adjustment sliders, yokes, outer sculpted earcup shells, plush cream earpads & accent caps
    for side in (-1, 1):
        hp_parts.append(create_cylinder(f"HP_Slider_{side}", 0.007, 0.046, hp_pt(side * 0.084, 0.0, 0.922), (0, side * 0.14, hp_yaw), mat=mats["cream"], vertices=12, bevel=0.002))
        hp_parts.append(create_sphere(f"HP_CupShell_{side}", 0.046, (0.52, 0.94, 1.12), hp_pt(side * 0.078, 0.0, 0.868), (0, side * 0.16, hp_yaw), mat=mats["sky"], segments=18, rings=12))
        hp_parts.append(create_sphere(f"HP_CupAccent_{side}", 0.030, (0.28, 0.80, 0.96), hp_pt(side * 0.100, 0.0, 0.868), (0, side * 0.16, hp_yaw), mat=mats["sky_deep"], segments=16, rings=10))
        hp_parts.append(create_sphere(f"HP_EarPad_{side}", 0.043, (0.42, 0.88, 1.06), hp_pt(side * 0.053, 0.0, 0.868), (0, side * 0.16, hp_yaw), mat=mats["cream"], segments=18, rings=12))
    prop_headphones = join_objects(hp_parts, "Prop_Headphones", pivot=(hp_x, hp_y, 0.745))

    # Cute Aesthetic Front-Left Desk Accessories (Pastel Notepad + Gel Pen + Stacked Washi Tapes + Mug Coaster!)
    # 1. Pastel Sketch / To-Do Notepad + Diagonal Mint Gel Pen
    npx, npy, np_yaw = -1.03, -0.32, 0.18
    prop_parts.append(create_box("DeskPad_Cover", (0.155, 0.125, 0.012), (npx, npy, 0.754), (0, 0, np_yaw), mat=mats["blush"], bevel=0.004))
    prop_parts.append(create_box("DeskPad_Pages", (0.142, 0.114, 0.010), (npx + 0.002, npy, 0.761), (0, 0, np_yaw), mat=mats["cream"], bevel=0.003))
    prop_parts.append(create_box("DeskPad_Spine", (0.018, 0.126, 0.016), (npx - 0.072, npy - 0.012, 0.758), (0, 0, np_yaw), mat=mats["coral"], bevel=0.004))
    # Cute Mint Gel Pen resting diagonally across the notepad (with cap cleanly snapped on end!)
    pen_ang = np_yaw + 0.65
    pen_cx, pen_cy = npx + 0.012, npy + 0.008
    cap_off = 0.062
    prop_parts.append(create_cylinder("DeskPen_Body", 0.0065, 0.135, (pen_cx, pen_cy, 0.772), (math.pi / 2, 0.0, pen_ang), mat=mats["mint"], vertices=12, bevel=0.002))
    prop_parts.append(create_cylinder("DeskPen_Cap", 0.0076, 0.036, (pen_cx + math.sin(pen_ang) * cap_off, pen_cy - math.cos(pen_ang) * cap_off, 0.772), (math.pi / 2, 0.0, pen_ang), mat=mats["cream"], vertices=12, bevel=0.002))

    # 2. Stacked Pastel Washi Tape Rolls tucked cleanly between lamp, notepad & headphones
    wtx, wty = -1.24, -0.31
    prop_parts.append(create_torus("WashiTape_Bot", 0.026, 0.010, (wtx, wty, 0.758), mat=mats["butter"], major_seg=20, minor_seg=10))
    prop_parts.append(create_torus("WashiTape_Top", 0.023, 0.009, (wtx + 0.004, wty - 0.003, 0.775), mat=mats["mint"], major_seg=20, minor_seg=10))
    prop_parts.append(create_torus("WashiTape_Side", 0.024, 0.009, (wtx + 0.056, wty + 0.038, 0.757), mat=mats["lilac"], major_seg=20, minor_seg=10))

    # 3. Woven Cream Coaster sitting cleanly underneath Prop_CoffeeMug!
    prop_parts.append(create_cylinder("Mug_Coaster", 0.072, 0.009, (-1.03, -0.11, 0.752), mat=mats["cream"], vertices=24, bevel=0.004))

    # Cute Ceramic Vase with 3 Daisy Flowers (repositioned clearly visible beside Lamp & Headphones!)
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
            prop_parts.append(create_sphere(f"Petal_{f_idx}_{p_i}", 0.016, (1.1, 0.8, 0.5),
                                            (fx + math.cos(ang) * 0.02, fy + math.sin(ang) * 0.02, fz), mat=mats[fcol], segments=8, rings=6))

    # Detailed Open-Chamber Pastel Gaming PC Tower (with GPU, AIO cooler, RAM & 6 separate spinning fans!)
    def create_fan_rotor(name, center, radius, axis, blade_mat, hub_mat, blade_count=6):
        cx, cy, cz = center
        rotor_parts = []
        if axis == "Y":
            rotor_parts.append(create_cylinder(f"{name}_Hub", radius * 0.30, 0.014, (cx, cy, cz), (math.pi / 2, 0, 0), mat=hub_mat, vertices=16, bevel=0.002))
            for b_i in range(blade_count):
                ang = b_i * (2.0 * math.pi / blade_count)
                bx = cx + math.cos(ang) * radius * 0.56
                bz = cz + math.sin(ang) * radius * 0.56
                blade = create_box(f"{name}_Blade_{b_i}", (radius * 0.64, 0.007, radius * 0.30), (bx, cy, bz), (0.26, -ang, 0.0), mat=blade_mat, bevel=0.0018)
                rotor_parts.append(blade)
        else:  # axis == "X"
            rotor_parts.append(create_cylinder(f"{name}_Hub", radius * 0.30, 0.014, (cx, cy, cz), (0, math.pi / 2, 0), mat=hub_mat, vertices=16, bevel=0.002))
            for b_i in range(blade_count):
                ang = b_i * (2.0 * math.pi / blade_count)
                by = cy + math.cos(ang) * radius * 0.56
                bz = cz + math.sin(ang) * radius * 0.56
                blade = create_box(f"{name}_Blade_{b_i}", (0.007, radius * 0.64, radius * 0.30), (cx, by, bz), (ang, 0.26, 0.0), mat=blade_mat, bevel=0.0018)
                rotor_parts.append(blade)
        return join_objects(rotor_parts, name, pivot=center)

    pc_x, pc_y = -1.30, 1.09
    # 4 sturdy corner case feet
    for fx, fy in [(-1.46, 0.99), (-1.14, 0.99), (-1.46, 1.19), (-1.14, 1.19)]:
        prop_parts.append(create_cylinder(f"PC_Foot_{fx}_{fy}", 0.022, 0.016, (fx, fy, 0.755), mat=mats["slate"], vertices=14, bevel=0.003))

    # Watertight Hollow Pastel Lilac Mid-Tower Shell (open showcase chamber on -Y facing viewer & monitor)
    prop_parts.append(create_box("PC_BottomCap", (0.45, 0.27, 0.042), (pc_x, pc_y, 0.782), mat=mats["lilac_deep"], bevel=0.015, segments=3))
    prop_parts.append(create_box("PC_TopCap", (0.45, 0.27, 0.042), (pc_x, pc_y, 1.226), mat=mats["lilac_deep"], bevel=0.015, segments=3))
    prop_parts.append(create_box("PC_RightWall", (0.44, 0.028, 0.44), (pc_x, 1.208, 1.004), mat=mats["lilac"], bevel=0.008, segments=3))
    prop_parts.append(create_box("PC_RearWall", (0.028, 0.26, 0.44), (-1.508, pc_y, 1.004), mat=mats["lilac"], bevel=0.008, segments=3))
    # Front panel split into upper solid emblem fascia + recessed lower pastel mesh grille framing
    prop_parts.append(create_box("PC_FrontTop", (0.032, 0.265, 0.145), (-1.094, pc_y, 1.148), mat=mats["lilac"], bevel=0.010, segments=3))
    prop_parts.append(create_box("PC_FrontBot", (0.032, 0.265, 0.056), (-1.094, pc_y, 0.806), mat=mats["lilac"], bevel=0.010, segments=3))
    prop_parts.append(create_box("PC_FrontColL", (0.034, 0.044, 0.36), (-1.094, 0.980, 0.985), mat=mats["lilac"], bevel=0.008))
    prop_parts.append(create_box("PC_FrontColR", (0.034, 0.044, 0.36), (-1.094, 1.200, 0.985), mat=mats["lilac"], bevel=0.008))
    # Front stylized Cozy kitty/fox emblem relief on upper front panel
    prop_parts.append(create_box("PC_EmblemHead", (0.012, 0.050, 0.040), (-1.075, pc_y, 1.145), mat=mats["lilac_deep"], bevel=0.005))
    prop_parts.append(create_box("PC_EmblemEarL", (0.012, 0.017, 0.020), (-1.075, pc_y - 0.017, 1.170), (0.32, 0, 0), mat=mats["lilac_deep"], bevel=0.003))
    prop_parts.append(create_box("PC_EmblemEarR", (0.012, 0.017, 0.020), (-1.075, pc_y + 0.017, 1.170), (-0.32, 0, 0), mat=mats["lilac_deep"], bevel=0.003))
    # Front slatted pastel grille bars (leaving open airflow gaps so BOTH spinning intake fans peek through!)
    for g_i in range(8):
        gz = 0.848 + g_i * 0.030
        prop_parts.append(create_box(f"PC_FrontBar_{g_i}", (0.010, 0.180, 0.007), (-1.082, pc_y, gz), mat=mats["blush_soft"], bevel=0.002))
    # Top recessed louver vents + Top I/O (2 USB ports + glowing power button)
    prop_parts.append(create_box("PC_TopVentRecess", (0.28, 0.15, 0.010), (-1.33, pc_y, 1.244), mat=mats["lilac"], bevel=0.003))
    for v_i in range(7):
        vx_l = -1.44 + v_i * 0.036
        prop_parts.append(create_box(f"PC_TopLouver_{v_i}", (0.012, 0.132, 0.012), (vx_l, pc_y, 1.247), mat=mats["lilac_deep"], bevel=0.002))
    prop_parts.append(create_cylinder("PC_PowerBtn", 0.014, 0.008, (-1.135, 1.03, 1.248), mat=mats["pc_glow"], vertices=16, bevel=0.002))
    prop_parts.append(create_box("PC_USB_0", (0.010, 0.018, 0.006), (-1.135, 1.085, 1.247), mat=mats["slate"], bevel=0.001))
    prop_parts.append(create_box("PC_USB_1", (0.010, 0.018, 0.006), (-1.135, 1.115, 1.247), mat=mats["slate"], bevel=0.001))

    # Seamless Showcase Window Frame Pillars on -Y side (overlapped cleanly into caps & walls, zero slit gaps!)
    prop_parts.append(create_box("PC_WinColRear", (0.038, 0.032, 0.435), (-1.504, 0.972, 1.004), mat=mats["lilac_deep"], bevel=0.007))
    prop_parts.append(create_box("PC_WinColFront", (0.038, 0.032, 0.435), (-1.096, 0.972, 1.004), mat=mats["lilac_deep"], bevel=0.007))
    prop_parts.append(create_box("PC_WinRailTop", (0.44, 0.028, 0.024), (pc_x, 0.972, 1.206), mat=mats["lilac_deep"], bevel=0.005))
    prop_parts.append(create_box("PC_WinRailBot", (0.44, 0.028, 0.026), (pc_x, 0.972, 0.802), mat=mats["lilac_deep"], bevel=0.005))

    # Interior Chamber Glow Strips (soft pink-lavender ambient glow top & bottom)
    prop_parts.append(create_box("PC_LED_Top", (0.34, 0.014, 0.010), (pc_x, 0.992, 1.196), mat=mats["pc_glow"], bevel=0.002))
    prop_parts.append(create_box("PC_LED_Bot", (0.30, 0.014, 0.010), (-1.33, 0.992, 0.858), mat=mats["pc_glow"], bevel=0.002))

    # Interior Components: Motherboard, VRM Heatsinks, PSU Shroud, RAM Sticks, AIO Cooler + Tubes
    prop_parts.append(create_box("PC_Mobo", (0.34, 0.016, 0.345), (-1.32, 1.182, 1.022), mat=mats["blush_soft"], bevel=0.004))
    prop_parts.append(create_box("PC_Mobo_VRM_Top", (0.14, 0.024, 0.026), (-1.33, 1.168, 1.158), mat=mats["cream"], bevel=0.005))
    prop_parts.append(create_box("PC_Mobo_IO", (0.042, 0.028, 0.13), (-1.455, 1.166, 1.105), mat=mats["cream"], bevel=0.006))
    # PSU Shroud at floor of chamber (recessed cleanly back from front intake fans!)
    prop_parts.append(create_box("PC_PSUShroud", (0.325, 0.195, 0.056), (-1.332, 1.090, 0.828), mat=mats["cream"], bevel=0.008))
    prop_parts.append(create_box("PC_PSUAccent", (0.15, 0.008, 0.018), (-1.332, 0.990, 0.828), mat=mats["lilac"], bevel=0.003))
    # 2 Glowing Pastel RGB RAM DIMMs
    prop_parts.append(create_box("PC_RAM_0", (0.011, 0.026, 0.088), (-1.245, 1.162, 1.088), mat=mats["cream"], bevel=0.002))
    prop_parts.append(create_box("PC_RAM_0_RGB", (0.009, 0.008, 0.084), (-1.245, 1.147, 1.088), mat=mats["pc_glow"], bevel=0.001))
    prop_parts.append(create_box("PC_RAM_1", (0.011, 0.026, 0.088), (-1.224, 1.162, 1.088), mat=mats["cream"], bevel=0.002))
    prop_parts.append(create_box("PC_RAM_1_RGB", (0.009, 0.008, 0.084), (-1.224, 1.147, 1.088), mat=mats["pc_rgb_mint"], bevel=0.001))
    # CPU AIO Pump Block + Top Radiator + Dual Curved White AIO Tubes
    prop_parts.append(create_box("PC_AIO_Block", (0.068, 0.044, 0.068), (-1.325, 1.152, 1.086), mat=mats["cream"], bevel=0.010))
    prop_parts.append(create_torus("PC_AIO_Ring", 0.021, 0.0045, (-1.325, 1.129, 1.086), (math.pi / 2, 0, 0), mat=mats["pc_glow"], major_seg=20, minor_seg=8))
    prop_parts.append(create_box("PC_Radiator", (0.31, 0.135, 0.026), (-1.31, 1.095, 1.192), mat=mats["cream"], bevel=0.005))
    prop_parts.append(create_tube_curve("PC_AIOTube_0", [(-1.292, 1.148, 1.102), (-1.225, 1.108, 1.135), (-1.185, 1.095, 1.184)], 0.0085, mats["cream"]))
    prop_parts.append(create_tube_curve("PC_AIOTube_1", [(-1.292, 1.148, 1.076), (-1.212, 1.092, 1.112), (-1.168, 1.088, 1.184)], 0.0085, mats["cream"]))

    # Vertically Mounted Triple-Fan Gaming GPU (facing -Y directly out the showcase window!)
    gpu_y = 1.036
    gpu_z = 0.946
    prop_parts.append(create_box("PC_GPU_Shroud", (0.295, 0.036, 0.104), (-1.315, gpu_y, gpu_z), mat=mats["cream"], bevel=0.010, segments=3))
    prop_parts.append(create_box("PC_GPU_Backplate", (0.285, 0.010, 0.098), (-1.315, gpu_y + 0.020, gpu_z), mat=mats["lilac_deep"], bevel=0.003))
    prop_parts.append(create_box("PC_GPU_LightBar", (0.23, 0.008, 0.010), (-1.315, gpu_y - 0.016, gpu_z + 0.044), mat=mats["pc_glow"], bevel=0.002))
    prop_parts.append(create_box("PC_GPU_Bracket", (0.28, 0.044, 0.012), (-1.315, gpu_y + 0.005, 0.888), mat=mats["lilac"], bevel=0.003))

    pc_spinning_fans = []
    # 3 GPU Fan Recessed Cavities + 3 Separate Spinning GPU Fan Rotors (spin around Y in Blender -> Z in Three.js)
    for g_idx, gx in enumerate([-1.406, -1.315, -1.224]):
        prop_parts.append(create_cylinder(f"PC_GPU_FanWell_{g_idx}", 0.038, 0.008, (gx, gpu_y - 0.016, gpu_z - 0.003), (math.pi / 2, 0, 0), mat=mats["slate"], vertices=22, bevel=0.001))
        prop_parts.append(create_torus(f"PC_GPU_FanTrim_{g_idx}", 0.039, 0.004, (gx, gpu_y - 0.019, gpu_z - 0.003), (math.pi / 2, 0, 0), mat=mats["lilac"], major_seg=22, minor_seg=8))
        pc_spinning_fans.append(create_fan_rotor(f"PC_GPUFan_{g_idx}", (gx, gpu_y - 0.021, gpu_z - 0.003), 0.035, "Y", mats["cream"], mats["blush"]))

    # 1 Rear Exhaust Case Fan + 2 Front Intake Case Fans (crisp 6-blade rotors seated cleanly proud of dark wells!)
    case_fan_specs = [
        ("PC_CaseFan_Rear",     (-1.484, 1.088, 1.090), +1, "pc_glow"),
        ("PC_CaseFan_FrontTop", (-1.128, 1.088, 1.018), +1, "pc_rgb_mint"),
        ("PC_CaseFan_FrontBot", (-1.128, 1.088, 0.902), +1, "pc_glow"),
    ]
    for cf_name, cf_pos, face_dir, ring_mat_key in case_fan_specs:
        fx, fy, fz = cf_pos
        prop_parts.append(create_box(f"{cf_name}_Housing", (0.016, 0.096, 0.096), cf_pos, mat=mats["cream"], bevel=0.006))
        prop_parts.append(create_cylinder(f"{cf_name}_Well", 0.042, 0.012, (fx, fy, fz), (0, math.pi / 2, 0), mat=mats["slate"], vertices=22, bevel=0.001))
        # Glow ring + spinning 6-blade rotor sit proud on the visible side (+X toward viewer/front grille)
        prop_parts.append(create_torus(f"{cf_name}_Ring", 0.042, 0.0045, (fx + face_dir * 0.009, fy, fz), (0, math.pi / 2, 0), mat=mats[ring_mat_key], major_seg=22, minor_seg=8))
        pc_spinning_fans.append(create_fan_rotor(cf_name, (fx + face_dir * 0.010, fy, fz), 0.038, "X", mats["cream"], mats["blush"]))

    # 5. UNDER-DESK COZY STORYTELLING NOOK (Boxes, Mini Floor Lamp, Slippers, Wall Outlet + Cord!)
    # 3 Stacked Kraft Storage Boxes with Overhanging Lids under left side of desk
    box_stack = [
        ((-1.26, -0.18, 0.10), (0.34, 0.28, 0.20), 0.05),
        ((-1.25, -0.16, 0.28), (0.30, 0.25, 0.16), -0.08),
        ((-1.27, -0.19, 0.42), (0.26, 0.22, 0.12), 0.12),
    ]
    for idx, (pos, sz, rz) in enumerate(box_stack):
        prop_parts.append(create_box(f"KraftBox_{idx}", sz, pos, (0, 0, rz), mat=mats["kraft"], bevel=0.014))
        prop_parts.append(create_box(f"KraftLid_{idx}", (sz[0] + 0.025, sz[1] + 0.025, 0.036),
                                     (pos[0], pos[1], pos[2] + sz[2] * 0.5), (0, 0, rz), mat=mats["kraft_lid"], bevel=0.01))

    # Cute Sky-Blue Mini Floor Lamp tucked in back-left corner under desk!
    fl_x, fl_y = -1.36, 1.02
    prop_parts.append(create_cylinder("FloorLamp_Base", 0.095, 0.04, (fl_x, fl_y, 0.02), mat=mats["oak_trim"], vertices=20, bevel=0.012))
    prop_parts.append(create_cylinder("FloorLamp_Stem", 0.022, 0.22, (fl_x, fl_y, 0.14), mat=mats["cream"], vertices=14, bevel=0.005))
    prop_parts.append(create_cylinder("FloorLamp_Shade", 0.145, 0.22, (fl_x, fl_y, 0.30), mat=mats["sky_deep"], vertices=24, bevel=0.022))
    prop_parts.append(create_sphere("FloorLamp_Bulb", 0.06, (1, 1, 0.8), (fl_x, fl_y, 0.22), mat=mats["lamp_glow"], segments=12, rings=8))

    # Tiny Cozy Pastel Slippers resting near chair base
    for s_idx, (sx, sy, srot) in enumerate([(-0.98, 0.12, 0.25), (-1.02, 0.24, -0.12)]):
        prop_parts.append(create_sphere(f"SlipperSole_{s_idx}", 0.075, (1.45, 0.72, 0.30), (sx, sy, 0.022), (0, 0, srot), mat=mats["sky"], segments=14, rings=10))
        prop_parts.append(create_sphere(f"SlipperTop_{s_idx}", 0.062, (1.05, 0.70, 0.55), (sx - 0.02, sy, 0.045), (0, 0, srot), mat=mats["sky_deep"], segments=14, rings=10))

    # Wall Power Outlet + Draped Power Cord under desk (grounded cleanly into desk/PC)
    prop_parts.append(create_box("Outlet_Left", (0.025, 0.14, 0.095), (-1.69, 0.36, 0.26), mat=mats["cream"], bevel=0.008))
    prop_parts.append(create_box("Plug_Left", (0.045, 0.036, 0.036), (-1.66, 0.34, 0.26), mat=mats["cord"], bevel=0.006))
    prop_parts.append(create_tube_curve(
        "PowerCord_Left",
        [(-1.65, 0.34, 0.26), (-1.52, 0.52, 0.18), (-1.45, 0.85, 0.42), (-1.40, 1.05, 0.78)],
        0.011,
        mats["cord"],
    ))

    # 6. Pastel Pink Drawer Unit + Stacked Books, Pencil Cup & Tiered Basket (Front-Left)
    prop_parts.append(create_box("Drawer_Body", (0.58, 0.56, 0.68), (-1.32, -0.82, 0.34), mat=mats["blush"], bevel=0.032, segments=4))
    for d_i in range(3):
        dz = 0.14 + d_i * 0.20
        prop_parts.append(create_box(f"DrawerFace_{d_i}", (0.032, 0.46, 0.165), (-1.025, -0.82, dz), mat=mats["blush_soft"], bevel=0.014))
        prop_parts.append(create_box(f"DrawerSlot_{d_i}", (0.02, 0.15, 0.024), (-1.005, -0.82, dz + 0.042), mat=mats["slate"], bevel=0.006))

    # Stacked Pastel Books (with cream page blocks inside covers!)
    book_stack = [
        ((-1.36, -0.94, 0.715), (0.24, 0.28, 0.055), 0.10, "sky"),
        ((-1.35, -0.93, 0.768), (0.22, 0.26, 0.050), -0.08, "blush"),
        ((-1.36, -0.94, 0.816), (0.20, 0.24, 0.046), 0.18, "mint"),
    ]
    for b_i, (bpos, bsz, brot, bmat) in enumerate(book_stack):
        prop_parts.append(create_box(f"BookCov_{b_i}", bsz, bpos, (0, 0, brot), mat=mats[bmat], bevel=0.01))
        prop_parts.append(create_box(f"BookPage_{b_i}", (bsz[0] * 0.92, bsz[1] * 0.92, bsz[2] * 0.65),
                                     (bpos[0] + 0.012, bpos[1], bpos[2]), (0, 0, brot), mat=mats["cream"], bevel=0.004))

    # Wooden Pencil Cup with Colorful Pencils on Top of Books
    pcx, pcy = -1.36, -0.94
    prop_parts.append(create_box("PencilHolder", (0.09, 0.09, 0.115), (pcx, pcy, 0.895), (0, 0, 0.15), mat=mats["oak_desk"], bevel=0.012))
    for p_i, (dx, dy, tilt, pm) in enumerate([
        (-0.02, -0.015, 0.14, "coral"),
        (0.02, -0.01, -0.10, "butter"),
        (-0.01, 0.02, 0.08, "sky"),
        (0.018, 0.018, -0.16, "mint"),
    ]):
        prop_parts.append(create_cylinder(f"Pencil_{p_i}", 0.009, 0.15, (pcx + dx, pcy + dy, 0.955), (tilt, tilt * 0.6, 0), mat=mats[pm], vertices=10, bevel=0.002))

    # Tiered Terracotta Clay Basket beside Books on Drawer Unit (cleanly stacked, zero buried overlap!)
    bx, by = -1.26, -0.66
    prop_parts.append(create_cylinder("Basket_Bot", 0.105, 0.088, (bx, by, 0.726), mat=mats["terracotta"], vertices=28, bevel=0.018))
    prop_parts.append(create_cylinder("Basket_Top", 0.098, 0.082, (bx, by, 0.812), mat=mats["coral"], vertices=28, bevel=0.018))
    prop_parts.append(create_sphere("Basket_Plush", 0.072, (1.08, 1.0, 0.62), (bx, by, 0.864), mat=mats["blush"], segments=18, rings=12))

    # 7. Perforated Pegboard + Trailing Hanging Vine Plant + Wall Clock (Left Wall)
    prop_parts.append(create_box("Pegboard_Panel", (0.045, 0.68, 0.68), (-1.685, -0.68, 1.66), mat=mats["oak_desk"], bevel=0.022, segments=4))
    # Visible dark pegboard grid dots for authentic tactile craft!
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
    # Framed mini art + tiny cactus on pegboard shelves
    prop_parts.append(create_box("PegFrame", (0.032, 0.15, 0.18), (-1.58, -0.66, 1.93), (0, -0.08, 0), mat=mats["cream"], bevel=0.008))
    prop_parts.append(create_box("PegFrameArt", (0.015, 0.10, 0.13), (-1.564, -0.66, 1.93), (0, -0.08, 0), mat=mats["blush"], bevel=0.003))
    prop_parts.append(create_cylinder("MiniCactusPot", 0.052, 0.085, (-1.58, -0.45, 1.505), mat=mats["coral"], vertices=16, bevel=0.012))
    prop_parts.append(create_sphere("MiniCactus", 0.052, (1.0, 1.0, 1.35), (-1.58, -0.45, 1.59), mat=mats["leaf"], segments=14, rings=10))

    # Hanging Potted Trailing Vine Plant on left edge of Pegboard (iconic Sooah touch!)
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

    # Cute Round Wall Clock with Clock Hands (separate hoverable prop!)
    clock_parts = [
        create_cylinder("Clock_Rim", 0.145, 0.05, (-1.69, 0.32, 1.84), (0, math.pi / 2, 0), mat=mats["oak_trim"], vertices=28, bevel=0.014),
        create_cylinder("Clock_Face", 0.115, 0.054, (-1.682, 0.32, 1.84), (0, math.pi / 2, 0), mat=mats["cream"], vertices=28, bevel=0.006),
        create_box("Clock_Hand1", (0.015, 0.014, 0.065), (-1.652, 0.32, 1.865), mat=mats["oak_dark"], bevel=0.003),
        create_box("Clock_Hand2", (0.015, 0.055, 0.014), (-1.652, 0.345, 1.84), mat=mats["coral"], bevel=0.003),
    ]
    prop_clock = join_objects(clock_parts, "Prop_WallClock", pivot=(-1.69, 0.32, 1.84))

    # 8. Right Wall Shelves, Books, Poster & 3D Wooden "RUSHDAY DEV!" Windowsill Letters
    prop_parts.append(create_box("Shelf_Right", (0.94, 0.26, 0.055), (-0.72, 1.59, 1.86), mat=mats["oak_trim"], bevel=0.016))
    # Books (separate hoverable prop!) + Boba Cup (separate hoverable prop!) + Mini Blocks on Right Shelf
    shelf_book_parts = []
    for b_idx, (bx, bw, bh, bm) in enumerate([
        (-1.06, 0.062, 0.23, "coral"),
        (-0.99, 0.058, 0.20, "butter"),
        (-0.92, 0.066, 0.25, "mint"),
        (-0.85, 0.058, 0.19, "lilac"),
        (-0.78, 0.062, 0.24, "blush"),
    ]):
        shelf_book_parts.append(create_box(f"RBook_{b_idx}", (bw, 0.17, bh), (bx, 1.57, 1.888 + bh / 2), mat=mats[bm], bevel=0.012))
    prop_shelf_books = join_objects(shelf_book_parts, "Prop_ShelfBooks", pivot=(-0.92, 1.57, 1.888))
    # Cute Boba Tea Cup on Right Shelf (separate hoverable prop — seated cleanly above shelf with zero overlap!)
    boba_parts = [
        create_cylinder("Boba_Cup", 0.055, 0.132, (-0.54, 1.57, 1.956), mat=mats["butter"], vertices=24, bevel=0.013),
        create_cylinder("Boba_Lid", 0.060, 0.022, (-0.54, 1.57, 2.033), mat=mats["cream"], vertices=24, bevel=0.006),
        create_cylinder("Boba_Straw", 0.009, 0.078, (-0.54, 1.57, 2.078), (0.12, 0, 0), mat=mats["coral"], vertices=12, bevel=0.002),
    ]
    prop_boba = join_objects(boba_parts, "Prop_BobaCup", pivot=(-0.54, 1.57, 1.890))
    # 3 Mini Wood Cubes ("3 D ♥")
    for k_i, kx in enumerate([-0.38, -0.29]):
        prop_parts.append(create_box(f"ShelfCube_{k_i}", (0.075, 0.075, 0.075), (kx, 1.57, 1.925), mat=mats["oak_desk"], bevel=0.012))

    # Framed Illustrated Poster on Right Wall (with stylized pastel character silhouette!)
    prop_parts.append(create_box("Poster_Frame", (0.50, 0.032, 0.66), (-0.42, 1.69, 1.24), mat=mats["cream"], bevel=0.012))
    prop_parts.append(create_box("Poster_Bg", (0.42, 0.022, 0.58), (-0.42, 1.675, 1.24), mat=mats["lilac"], bevel=0.005))
    prop_parts.append(create_sphere("Poster_Sun", 0.09, (1.0, 0.2, 1.0), (-0.42, 1.662, 1.38), mat=mats["butter"], segments=16, rings=10))
    prop_parts.append(create_sphere("Poster_Hill1", 0.16, (1.2, 0.2, 0.8), (-0.49, 1.662, 1.09), mat=mats["mint"], segments=16, rings=10))
    prop_parts.append(create_sphere("Poster_Hill2", 0.15, (1.1, 0.2, 0.7), (-0.34, 1.660, 1.07), mat=mats["blush"], segments=16, rings=10))

    # 3D Carved Wooden Standing Letters "RUSHDAY DEV!" on the Windowsill (User's Identity!)
    # Window sill top is at Z = 0.988, Y = 1.64, X centered at 0.80, facing -Y into the room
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

    # Cozy Mini Wooden Stool + Glass/Pastel Terrarium Bowl near front-left edge (echoing Sooah's stool!)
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
    # Adorable Pastel Aqua Terrarium Bowl with Mini Clay Fish on Stool (separate hoverable prop!)
    fishbowl_parts = [
        create_sphere("Bowl_Water", 0.165, (1.0, 1.0, 0.85), (stx, sty, 0.42), mat=mats["sky"], segments=22, rings=14),
        create_torus("Bowl_Rim", 0.115, 0.016, (stx, sty, 0.535), mat=mats["cream"], major_seg=22, minor_seg=10),
        create_sphere("MiniFish_Body", 0.055, (1.25, 0.8, 0.9), (stx, sty, 0.43), (0, 0, 0.4), mat=mats["coral"], segments=14, rings=10),
        create_sphere("MiniFish_Tail", 0.032, (0.9, 0.4, 1.1), (stx - 0.065, sty - 0.025, 0.43), (0, 0, 0.4), mat=mats["butter"], segments=10, rings=8),
    ]
    prop_fishbowl = join_objects(fishbowl_parts, "Prop_Fishbowl", pivot=(stx, sty, 0.292))

    # Potted Lush Floor Plant in Back-Right Corner (separate hoverable prop!)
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
        floor_plant_parts.append(create_sphere(f"PlantLeaf_{l_i}", 0.145, (1.1, 0.78, 0.28), (lx, ly, lz), (rx, ry, rz),
                                               mat=mats["leaf" if l_i % 2 == 0 else "leaf_dark"], segments=16, rings=10))
    prop_floor_plant = join_objects(floor_plant_parts, "Prop_FloorPlant", pivot=(1.42, 1.35, 0.0))

    # Overhead Draped Fairy String Lights
    w1, b1 = create_catenary_lights((-1.64, -0.88, 2.30), (-1.64, 1.56, 2.30), 0.22, 6, mats["oak_dark"], mats["string_bulb"])
    w2, b2 = create_catenary_lights((-1.56, 1.64, 2.30), (0.14, 1.64, 2.30), 0.18, 5, mats["oak_dark"], mats["string_bulb"])
    prop_parts.extend(w1 + w2)
    string_lights = join_objects(b1 + b2, "Prop_StringLights")

    # =========================================================================
    # SEPARATE INTERACTIVE / ALIGNED OBJECTS (Baked in Atlas 2!)
    # =========================================================================

    # 9. Plump Dual-Tone Swivel Chair (Prop_DeskChair — Sooah-style white + blush cushion!)
    chair_x, chair_y = -0.58, 0.44
    chair_parts = [
        # Chunky white seat base + plush blush top cushion (seat top at Z = 0.44)
        create_box("Chair_Pan", (0.48, 0.48, 0.085), (chair_x, chair_y, 0.355), mat=mats["cream"], bevel=0.038, segments=4),
        create_box("Chair_Cushion", (0.45, 0.45, 0.085), (chair_x, chair_y, 0.415), mat=mats["blush"], bevel=0.038, segments=4),
        # Soft sculpted backrest cushion + curved white rear spine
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
        chair_parts.append(create_cylinder(f"Chair_Wheel_{a_i}", 0.032, 0.036,
                                           (chair_x + math.cos(ang) * 0.26, chair_y + math.sin(ang) * 0.26, 0.032),
                                           (math.pi / 2, 0, ang), mat=mats["slate"], vertices=14, bevel=0.008))
    prop_chair = join_objects(chair_parts, "Prop_DeskChair", pivot=(chair_x, chair_y, 0.0))

    # 10. Interactive Cozy Mushroom Desk Lamp (Prop_DeskLamp + cute brass dimmer knob)
    lamp_x, lamp_y = -1.46, -0.28
    lamp_parts = [
        create_cylinder("Lamp_Base", 0.088, 0.19, (lamp_x, lamp_y, 0.84), mat=mats["cream"], vertices=22, bevel=0.028),
        create_sphere("Lamp_Knob", 0.014, (1.0, 1.0, 1.0), (lamp_x + 0.088, lamp_y, 0.805), mat=mats["gold_accent"], segments=12, rings=8),
        create_sphere("Lamp_Shade", 0.165, (1.0, 1.0, 0.66), (lamp_x, lamp_y, 0.98), mat=mats["butter"], segments=24, rings=16),
        create_sphere("Lamp_Bulb", 0.078, (1.0, 1.0, 0.78), (lamp_x, lamp_y, 0.925), mat=mats["lamp_glow"], segments=16, rings=10),
    ]
    prop_lamp = join_objects(lamp_parts, "Prop_DeskLamp", pivot=(lamp_x, lamp_y, 0.745))

    # 11. Interactive Ceramic Coffee Mug (Prop_CoffeeMug — warm mocha latte + foam dot, zero cap-overlap black ring!)
    mug_x, mug_y = -1.03, -0.11
    mug_parts = [
        create_cylinder("Mug_Body", 0.055, 0.106, (mug_x, mug_y, 0.810), mat=mats["sky"], vertices=28, bevel=0.014),
        create_cylinder("Mug_Coffee", 0.043, 0.007, (mug_x, mug_y, 0.866), mat=mats["oak_dark"], vertices=22, bevel=0.002),
        create_sphere("Mug_LatteFoam", 0.017, (1.1, 0.9, 0.24), (mug_x, mug_y, 0.871), mat=mats["cream"], segments=14, rings=8),
        create_torus("Mug_Handle", 0.031, 0.009, (mug_x + 0.054, mug_y, 0.810), (math.pi / 2, 0, 0), mat=mats["sky"], major_seg=20, minor_seg=10),
    ]
    prop_coffee = join_objects(mug_parts, "Prop_CoffeeMug", pivot=(mug_x, mug_y, 0.757))

    # 12. Preserved Cozy & Pets Reference Corner (Prop_PetCorner — Bed, Sleeping Kitty & Bowl)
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

    # 13. Left Exterior 3D Wooden Hanging Signpost (4 Full Solid Planks mounted IN FRONT of the vertical pole!)
    sign_specs = [
        ("Sign_Packs",  "PACKS",      1.98,  0.028),
        ("Sign_Cast",   "CAST & RIG", 1.62, -0.024),
        ("Sign_Free",   "FREE RAKA",  1.26,  0.020),
        ("Sign_Studio", "STUDIO",     0.90, -0.028),
    ]
    sign_objs = []
    yaw = math.radians(-34)
    nx = math.cos(yaw)
    ny = math.sin(yaw)
    # Offset plank cleanly forward along its outward normal so the vertical pole sits strictly BEHIND the planks
    plank_offset = 0.095
    plank_cx = post_x + nx * plank_offset
    plank_cy = post_y + ny * plank_offset
    for s_name, s_label, sz, tilt_x in sign_specs:
        plank = create_box(
            f"{s_name}_Plank",
            (0.085, 0.84, 0.255),
            (plank_cx, plank_cy, sz),
            (tilt_x, 0.0, yaw),
            mat=mats["sign_wood"],
            bevel=0.026,
            segments=4,
        )
        tx = plank_cx + nx * 0.048
        ty = plank_cy + ny * 0.048
        text_rot = (math.pi / 2 + tilt_x, 0.0, math.pi / 2 + yaw)
        font_sz = 0.118 if len(s_label) <= 6 else 0.096
        txt_mesh = create_3d_text(s_label, (tx, ty, sz), text_rot, font_sz, 0.013, mats["sign_text"], bevel=0.0045)
        sign_objs.append(join_objects([plank, txt_mesh], s_name, pivot=(plank_cx, plank_cy, sz)))

    # Join static groups cleanly into bake groups (Atlas 1 Room, Atlas 2 Props, Atlas 3 Infinity Cyclorama)
    stage_room = join_objects(room_parts, "Stage_Room", pivot=(0.0, 0.0, 0.0))
    stage_furniture = join_objects(prop_parts, "Stage_Furniture", pivot=(0.0, 0.0, 0.0))
    stage_backdrop = create_infinity_cyclorama("Stage_Backdrop", mats["backdrop"], floor_z=-0.505)

    # 14. Anchor Empties for Lila, Raka & Lab Center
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

    atlas_room = [stage_room]
    atlas_props = [
        stage_furniture,
        prop_chair,
        prop_lamp,
        prop_coffee,
        prop_pet,
        prop_headphones,
        prop_clock,
        prop_shelf_books,
        prop_boba,
        prop_fishbowl,
        prop_floor_plant,
        *pc_spinning_fans,
        *sign_objs,
    ]
    atlas_backdrop = [stage_backdrop]
    return atlas_room, atlas_props, atlas_backdrop, [window_glow, string_lights], mats


def setup_world_and_lights(mode="day", mats=None):
    for obj in list(bpy.data.objects):
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)

    world = bpy.context.scene.world or bpy.data.worlds.new("CozyWorld")
    bpy.context.scene.world = world
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    def add_area(name, loc, target, energy, color_hex, size=4.5):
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

    def add_point(name, loc, energy, color_hex, radius=0.22):
        ldata = bpy.data.lights.new(name=name, type="POINT")
        ldata.energy = energy
        ldata.color = hex_to_rgba(color_hex)[:3]
        ldata.shadow_soft_size = radius
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = Vector(loc)
        bpy.context.collection.objects.link(lobj)
        return lobj

    def add_sun_directed(name, from_pos, to_pos, energy, color_hex, angle_deg=9.5):
        ldata = bpy.data.lights.new(name=name, type="SUN")
        ldata.energy = energy
        ldata.color = hex_to_rgba(color_hex)[:3]
        ldata.angle = math.radians(angle_deg)
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = Vector(from_pos)
        direction = Vector(to_pos) - Vector(from_pos)
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(lobj)
        return lobj

    if mode == "day":
        # Authentic Sooah's Room Folio directional dawn lighting:
        # 1. Atmospheric cool-lavender dawn sky dome (now 100% unobstructed by cyclorama!)
        sky = nt.nodes.new("ShaderNodeTexSky")
        sky.sky_type = "MULTIPLE_SCATTERING"
        sky.sun_disc = False
        sky.sun_elevation = math.radians(16.0)
        sky.sun_rotation = math.radians(120.0)
        sky.air_density = 1.35
        sky.aerosol_density = 1.5
        sky.ozone_density = 4.0
        bg.inputs["Strength"].default_value = 0.15
        nt.links.new(sky.outputs["Color"], bg.inputs["Color"])

        # 2. Dominant low golden sun shining from RIGHT-FRONT (+7.2, +0.2, +3.7) -> (0, 0, 0.7):
        #    - Bathes LEFT wall, desk, pegboard, floor & signpost in warm golden sunlight
        #    - Leaves RIGHT interior wall in cool lavender shadow (strong 2-wall sculptural depth!)
        #    - Casts a long, soft diagonal shadow of the entire house & pond onto the LEFT cyclorama floor!
        add_sun_directed("Sun_DawnKey", (7.2, 0.2, 3.7), (0.0, 0.0, 0.7), energy=4.3, color_hex="#FFECD0", angle_deg=8.5)

        # 3. Signature Andrew Woan subtle pastel pink accent near PC/monitor corner
        add_point("Accent_PinkPC", (-1.15, 0.85, 1.22), energy=9, color_hex="#FF75EC", radius=0.28)

        if mats:
            mats["lamp_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.45
            mats["window_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = hex_to_rgba("#FFF5DA")
            mats["window_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.85
            mats["string_bulb"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.55
            mats["screen"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.70
    else:
        # Cozy Twilight / Night mode: deep lavender dusk + glowing warm lamps & fairy lights!
        bg.inputs["Color"].default_value = hex_to_rgba("#241C3E")
        bg.inputs["Strength"].default_value = 0.26
        # Cool moonlight through right window
        add_area("Moon_Night", (1.2, 3.2, 2.4), (-0.3, -0.2, 0.5), energy=105, color_hex="#92B8FF", size=2.2)
        # Soft twilight rim
        add_area("Rim_Night", (4.8, -4.8, 5.4), (0.0, 0.0, 0.8), energy=60, color_hex="#8E7CC8", size=5.0)
        # Warm glowing mushroom desk lamp
        add_point("Lamp_Night", (-1.34, -0.20, 0.98), energy=115, color_hex="#FFB04D", radius=0.26)
        # Under-desk blue mini floor lamp glow!
        add_point("FloorLamp_Night", (-1.28, 0.98, 0.30), energy=42, color_hex="#FFD17A", radius=0.22)
        # Soft pink-lavender monitor glow
        add_point("Screen_Night", (-1.26, 0.42, 1.12), energy=32, color_hex="#F7AED8", radius=0.28)
        # Overhead warm fairy string lights bounce
        add_point("Strings_Night1", (-1.36, 0.38, 2.08), energy=42, color_hex="#FFCE73", radius=0.40)
        add_point("Strings_Night2", (-0.58, 1.35, 2.08), energy=36, color_hex="#FFCE73", radius=0.40)
        # Gentle lantern pool on front rug & wooden signposts
        add_point("Signs_Night", (-1.35, -2.25, 1.65), energy=42, color_hex="#FFD8A6", radius=0.42)
        add_point("Rug_Night", (0.45, -0.35, 1.35), energy=28, color_hex="#FFE2B8", radius=0.52)
        if mats:
            mats["lamp_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 4.2
            mats["window_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = hex_to_rgba("#6E8AD0")
            mats["window_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.25
            mats["string_bulb"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 3.6
            mats["screen"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.8


def unwrap_group(objs, island_margin=0.006):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=island_margin, scale_to_bounds=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")


def bake_group_to_image(objs, image_name, output_path, res=2048, samples=48):
    # Use 32-bit float linear buffer so Cycles COMBINED bake preserves full HDR range
    # and save_render() applies the exact same AgX view transform as direct Blender PNG renders!
    img = bpy.data.images.new(name=image_name, width=res, height=res, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Linear Rec.709"

    temp_nodes = []
    seen_mats = set()
    for obj in objs:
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
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 6
    scene.cycles.glossy_bounces = 2
    scene.render.bake.use_pass_direct = True
    scene.render.bake.use_pass_indirect = True
    scene.render.bake.use_pass_color = True
    scene.render.bake.margin = 6
    if hasattr(scene.render.bake, "margin_type"):
        scene.render.bake.margin_type = "ADJACENT_FACES"
    scene.render.bake.use_clear = True

    bpy.ops.object.select_all(action="DESELECT")
    for obj in objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type="COMBINED")
    bpy.ops.object.select_all(action="DESELECT")

    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 92
    img.save_render(output_path)

    for nt, node in temp_nodes:
        nt.nodes.remove(node)

    return img


def assign_atlas_material(objs, mat_name, day_img):
    baked_mat = bpy.data.materials.new(name=mat_name)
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

    for obj in objs:
        obj.data.materials.clear()
        obj.data.materials.append(baked_mat)


def render_preview(
    filename,
    include_chars=False,
    width=1280,
    height=800,
    samples=28,
    cam_loc=(8.4, -8.4, 5.9),
    cam_target=(-0.25, -0.15, 0.96),
    cam_fov_deg=32,
):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 6
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens_unit = "FOV"
    cam_data.angle = math.radians(cam_fov_deg)
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    cam_obj.location = Vector(cam_loc)
    direction = Vector(cam_target) - cam_obj.location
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
            for r in [o for o in lila_new if o.parent is None]:
                r.location = Vector((-0.58, 0.44, 0.0))
                r.rotation_mode = "XYZ"
                r.rotation_euler = (0.0, 0.0, math.radians(-90))
            imported_objs.extend(lila_new)
            before = set(bpy.data.objects)
        if os.path.exists(raka_path):
            bpy.ops.import_scene.gltf(filepath=raka_path)
            raka_new = [o for o in bpy.data.objects if o not in before]
            for r in [o for o in raka_new if o.parent is None]:
                r.location = Vector((0.76, -0.58, 0.032))
                r.rotation_mode = "XYZ"
                r.rotation_euler = (0.0, 0.0, math.radians(40))
            imported_objs.extend(raka_new)

    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = filename
    bpy.ops.render.render(write_still=True)

    bpy.data.objects.remove(cam_obj, do_unlink=True)
    for o in imported_objs:
        if o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)


def main():
    import sys

    args = sys.argv
    preview_day_only = "--preview-day-only" in args
    preview_pc = "--preview-pc" in args
    day_only = "--day-only" in args

    clear_scene()
    atlas_room, atlas_props, atlas_backdrop, _emissive, mats = build_cozy_room_v2()

    # Exact Andrew Woan Before Baking.blend color management: AgX, Look=None, Exposure=0.0
    scene = bpy.context.scene
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0

    if preview_pc:
        out_dir = IMAGES_DIR
        if "--preview-out" in args:
            idx = args.index("--preview-out")
            if idx + 1 < len(args):
                out_dir = args[idx + 1]
                os.makedirs(out_dir, exist_ok=True)
        print("[CozyStage V3.3] Rendering Desk Peripherals + PC Interior previews...", flush=True)
        setup_world_and_lights("day", mats)
        # 1. Left-to-center desk close-up (headset, notepad/pen, washi tapes, coaster mug, coiled cable, wrist rest, collectibles)
        render_preview(
            os.path.join(out_dir, "desk-preview-left.png"),
            include_chars=False,
            width=1024,
            height=680,
            samples=40,
            cam_loc=(-0.10, -1.02, 1.48),
            cam_target=(-1.22, 0.12, 0.86),
            cam_fov_deg=34,
        )
        # 2. Full battlestation wide-closeup (right-hand mouse, clock, succulent, open-chamber gaming PC)
        render_preview(
            os.path.join(out_dir, "desk-preview-full.png"),
            include_chars=False,
            width=1080,
            height=680,
            samples=40,
            cam_loc=(0.25, -0.58, 1.46),
            cam_target=(-1.24, 0.48, 0.94),
            cam_fov_deg=36,
        )
        print("[CozyStage V3.3] Desk & PC previews saved!", flush=True)
        return

    if preview_day_only:
        print("[CozyStage V3.1] Rendering fast 768x480 Day lighting preview...", flush=True)
        setup_world_and_lights("day", mats)
        render_preview(
            os.path.join(IMAGES_DIR, "cozy-room-day-check.png"),
            include_chars=True,
            width=768,
            height=480,
            samples=20,
        )
        print("[CozyStage V3.1] Preview saved!", flush=True)
        return

    print("[CozyStage V3.4] Unwrapping Room (2K) & Props (3K) Atlases with ADJACENT_FACES clean margins...", flush=True)
    unwrap_group(atlas_room, island_margin=0.006)
    unwrap_group(atlas_props, island_margin=0.005)

    # 1. DAY Cycles Bakes (Room 2K + Props 3K + Infinity Cyclorama 1K) + QA Render
    print("[CozyStage V3.4] Baking Day Cycles lightmaps...", flush=True)
    setup_world_and_lights("day", mats)
    room_day_img = bake_group_to_image(
        atlas_room, "RoomDayBaked", os.path.join(STAGE_DIR, "stage-room-day.webp"), res=2048, samples=40
    )
    print("[CozyStage V3.4] Saved stage-room-day.webp", flush=True)
    props_day_img = bake_group_to_image(
        atlas_props, "PropsDayBaked", os.path.join(STAGE_DIR, "stage-props-day.webp"), res=3072, samples=48
    )
    print("[CozyStage V3.4] Saved stage-props-day.webp (3072x3072)", flush=True)
    backdrop_day_img = bake_group_to_image(
        atlas_backdrop, "BackdropDayBaked", os.path.join(STAGE_DIR, "stage-backdrop-day.webp"), res=1024, samples=28
    )
    print("[CozyStage V3.4] Saved stage-backdrop-day.webp", flush=True)
    render_preview(os.path.join(IMAGES_DIR, "cozy-room-day.png"), include_chars=True)

    # 2. NIGHT Cycles Bakes (skipped cleanly when --day-only is passed)
    if not day_only:
        print("[CozyStage V3.4] Baking Night Cycles lightmaps...", flush=True)
        setup_world_and_lights("night", mats)
        bake_group_to_image(
            atlas_room, "RoomNightBaked", os.path.join(STAGE_DIR, "stage-room-night.webp"), res=2048, samples=40
        )
        print("[CozyStage V3.4] Saved stage-room-night.webp", flush=True)
        bake_group_to_image(
            atlas_props, "PropsNightBaked", os.path.join(STAGE_DIR, "stage-props-night.webp"), res=3072, samples=48
        )
        print("[CozyStage V3.4] Saved stage-props-night.webp (3072x3072)", flush=True)
        bake_group_to_image(
            atlas_backdrop, "BackdropNightBaked", os.path.join(STAGE_DIR, "stage-backdrop-night.webp"), res=1024, samples=28
        )
        print("[CozyStage V3.4] Saved stage-backdrop-night.webp", flush=True)
        render_preview(os.path.join(IMAGES_DIR, "cozy-room-night.png"), include_chars=True)

    # 3. Export clean GLB with 3 distinct named baked material slots
    for obj in list(bpy.data.objects):
        if obj.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(obj, do_unlink=True)

    assign_atlas_material(atlas_room, "MAT_RoomBaked", room_day_img)
    assign_atlas_material(atlas_props, "MAT_PropsBaked", props_day_img)
    assign_atlas_material(atlas_backdrop, "MAT_BackdropBaked", backdrop_day_img)

    glb_path = os.path.join(STAGE_DIR, "cozy-room-stage.glb")
    print(f"[CozyStage V3] Exporting {glb_path}...", flush=True)
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_image_format="WEBP",
        export_image_quality=85,
        export_materials="EXPORT",
    )
    print("[CozyStage V3] Done! Exported GLB + Room/Props/Backdrop Day & Night atlases + QA renders.", flush=True)


if __name__ == "__main__":
    main()
