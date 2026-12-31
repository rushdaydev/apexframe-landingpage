"""Shared Blender mesh primitives, color conversions, and join helpers."""

import math
import bpy
from mathutils import Vector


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
