"""
Builds production-ready, standalone matte-clay 3D props for the Cozy & Friends
character release pack (`cozy-phone.glb` & `cozy-coffee-mug.glb`), verifies
their exact placement inside Raka's `Hand.L` across `Look_Phone` (`Hand_Phone`)
and `Sip_Coffee` (`Hand_Grip`), prints exact glTF/Three.js `Hand.L` socket
transforms, and renders close-up Cycles QA previews.

Usage:
  blender --background --python scripts/blender/build_rig_props.py
"""

import json
import math
import os
import sys
import bpy
import bmesh
import mathutils

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PROPS_OUT_DIR = os.path.join(REPO_ROOT, "public", "models", "props")
RAKA_GLB = os.path.join(REPO_ROOT, "public", "models", "cafe", "cozy-raka-student.glb")
QA_DIR = os.path.join(
    os.environ.get("TEMP", REPO_ROOT),
    "cozy_prop_qa",
)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, hex_rgb, roughness=0.82, metallic=0.0, emission_hex=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    r = int(hex_rgb[1:3], 16) / 255.0
    g = int(hex_rgb[3:5], 16) / 255.0
    b = int(hex_rgb[5:7], 16) / 255.0
    # Convert sRGB hex to linear
    def s2l(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    bsdf.inputs["Base Color"].default_value = (s2l(r), s2l(g), s2l(b), 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_hex and emission_strength > 0:
        er = s2l(int(emission_hex[1:3], 16) / 255.0)
        eg = s2l(int(emission_hex[3:5], 16) / 255.0)
        eb = s2l(int(emission_hex[5:7], 16) / 255.0)
        bsdf.inputs["Emission Color"].default_value = (er, eg, eb, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def apply_smooth(obj):
    if obj.type != "MESH":
        return
    for p in obj.data.polygons:
        p.use_smooth = True


def add_rounded_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel_width=0.004, segments=4, mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel_width > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel_width
        mod.segments = segments
        mod.limit_method = "ANGLE"
        mod.use_clamp_overlap = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    apply_smooth(obj)
    if mat:
        obj.data.materials.append(mat)
    return obj


def join_parts(parts, name, origin=(0, 0, 0)):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    # Bake world transform into mesh vertices so origin=(0,0,0) places bottom flush on ground!
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    shift = mathutils.Vector(origin)
    if shift.length > 0:
        for v in obj.data.vertices:
            v.co -= shift
    obj.location = (0, 0, 0)
    obj.rotation_euler = (0, 0, 0)
    obj.scale = (1, 1, 1)
    apply_smooth(obj)
    return obj


def build_cozy_phone():
    """
    Standalone upright pastel clay smartphone centered at origin (0,0,0):
      Blender axes: X = width (0.060 m), Y = thickness (0.012 m, screen faces +Y, back/camera faces -Y),
                    Z = height (0.110 m, resting bottom at Z = 0, top at Z = 0.110 m).
      Exported to glTF Y-up: X = width, Y = height (0..0.110), Z = back/camera (+Z), screen (-Z).
    """
    mat_case = make_pbr_mat("MAT_Phone_Case", "#C7B5E3", roughness=0.68)
    mat_frame = make_pbr_mat("MAT_Phone_Frame", "#EFE7F8", roughness=0.52)
    mat_screen = make_pbr_mat(
        "MAT_Phone_Screen", "#E6F4FF", roughness=0.28, emission_hex="#D6EEFF", emission_strength=0.45
    )
    mat_ui_bubble = make_pbr_mat("MAT_Phone_Accent", "#F7B5A5", roughness=0.55)
    mat_ui_bubble2 = make_pbr_mat("MAT_Phone_Accent2", "#B5DEC2", roughness=0.55)
    mat_cam_island = make_pbr_mat("MAT_Phone_Camera", "#9D8BBF", roughness=0.50)
    mat_lens = make_pbr_mat("MAT_Phone_Lens", "#2E273D", roughness=0.20, metallic=0.15)

    parts = []
    # Main rounded clay phone chassis (Z from 0.0 to 0.110, center Z = 0.055)
    parts.append(
        add_rounded_box(
            "Phone_Body",
            (0.058, 0.011, 0.108),
            loc=(0.0, 0.0, 0.054),
            bevel_width=0.0042,
            segments=4,
            mat=mat_case,
        )
    )
    # Soft raised cream bezel rim on front (+Y)
    parts.append(
        add_rounded_box(
            "Phone_Bezel",
            (0.052, 0.003, 0.100),
            loc=(0.0, 0.0048, 0.054),
            bevel_width=0.0014,
            segments=3,
            mat=mat_frame,
        )
    )
    # Glowing cozy screen (+Y side)
    parts.append(
        add_rounded_box(
            "Phone_Screen",
            (0.046, 0.0018, 0.092),
            loc=(0.0, 0.0059, 0.054),
            bevel_width=0.0008,
            segments=2,
            mat=mat_screen,
        )
    )
    # Two tiny cozy chat bubbles on screen so it reads as a cute smartphone from any angle
    parts.append(
        add_rounded_box(
            "Phone_Chat1",
            (0.024, 0.001, 0.011),
            loc=(-0.006, 0.0068, 0.072),
            bevel_width=0.0004,
            segments=2,
            mat=mat_ui_bubble,
        )
    )
    parts.append(
        add_rounded_box(
            "Phone_Chat2",
            (0.022, 0.001, 0.011),
            loc=(0.007, 0.0068, 0.054),
            bevel_width=0.0004,
            segments=2,
            mat=mat_ui_bubble2,
        )
    )
    # Rounded camera island on back (-Y side, top-right from viewer's perspective)
    parts.append(
        add_rounded_box(
            "Phone_CamIsland",
            (0.020, 0.0035, 0.028),
            loc=(0.012, -0.0056, 0.084),
            bevel_width=0.0015,
            segments=3,
            mat=mat_cam_island,
        )
    )
    # Two glossy mini clay camera lenses on the island
    for lz in (0.090, 0.078):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=20,
            radius=0.0044,
            depth=0.003,
            location=(0.012, -0.0072, lz),
            rotation=(math.pi / 2, 0, 0),
        )
        lens = bpy.context.active_object
        lens.data.materials.append(mat_lens)
        apply_smooth(lens)
        parts.append(lens)

    return join_parts(parts, "Prop_CozyPhone", origin=(0.0, 0.0, 0.0))


def build_cozy_coffee_mug():
    """
    Standalone upright pastel sky-blue clay coffee mug centered at origin (0,0,0):
      Bottom at Z = 0, top rim at Z = 0.078 m, radius = 0.036 m, C-handle on +X.
      Exported to glTF Y-up: bottom at Y = 0, top rim at Y = 0.078 m, handle on +X.
    """
    mat_mug = make_pbr_mat("MAT_Mug_Ceramic", "#A4C9E6", roughness=0.58)
    mat_rim = make_pbr_mat("MAT_Mug_Rim", "#F7EFE8", roughness=0.62)
    mat_coffee = make_pbr_mat("MAT_Mug_Coffee", "#4E3222", roughness=0.35)
    mat_foam = make_pbr_mat("MAT_Mug_LatteFoam", "#F6E3CF", roughness=0.72)

    parts = []
    # Main mug body (gently tapered cylinder with soft beveled rim & base)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=32, radius=0.036, depth=0.076, location=(0, 0, 0.038)
    )
    body = bpy.context.active_object
    # Slightly taper bottom inward for cute ceramic profile
    bm = bmesh.new()
    bm.from_mesh(body.data)
    for v in bm.verts:
        if v.co.z < 0:
            v.co.x *= 0.88
            v.co.y *= 0.88
    bm.to_mesh(body.data)
    bm.free()
    mod = body.modifiers.new("Bevel", "BEVEL")
    mod.width = 0.0055
    mod.segments = 4
    mod.limit_method = "ANGLE"
    mod.use_clamp_overlap = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    body.data.materials.append(mat_mug)
    apply_smooth(body)
    parts.append(body)

    # Cozy cream ceramic lip ring around top rim
    bpy.ops.mesh.primitive_torus_add(
        major_segments=32,
        minor_segments=14,
        major_radius=0.0335,
        minor_radius=0.0046,
        location=(0, 0, 0.074),
    )
    rim = bpy.context.active_object
    rim.data.materials.append(mat_rim)
    apply_smooth(rim)
    parts.append(rim)

    # Rich espresso/coffee liquid surface slightly recessed inside rim
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=28, radius=0.0315, depth=0.008, location=(0, 0, 0.070)
    )
    coffee = bpy.context.active_object
    coffee.data.materials.append(mat_coffee)
    apply_smooth(coffee)
    parts.append(coffee)

    # Tiny cozy cream latte foam dot on top of the coffee
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=18, ring_count=10, radius=0.014, location=(0, 0, 0.0738)
    )
    foam = bpy.context.active_object
    foam.scale = (1.0, 0.85, 0.16)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    foam.data.materials.append(mat_foam)
    apply_smooth(foam)
    parts.append(foam)

    # Rounded C-handle on +X side (centered vertically at Z = 0.040, extending from X=0.032 to X=0.058)
    bpy.ops.mesh.primitive_torus_add(
        major_segments=24,
        minor_segments=12,
        major_radius=0.020,
        minor_radius=0.0062,
        location=(0.036, 0, 0.040),
        rotation=(math.pi / 2, 0, 0),
    )
    handle = bpy.context.active_object
    handle.scale = (1.05, 1.0, 1.12)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    handle.data.materials.append(mat_mug)
    apply_smooth(handle)
    parts.append(handle)

    return join_parts(parts, "Prop_CozyCoffeeMug", origin=(0.0, 0.0, 0.0))


def export_standalone_glb(obj, filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )


def compute_threejs_bone_local_transform(arm, bone_name, prop_obj):
    """
    Computes the exact Three.js local (position, quaternion) to apply to a
    glTF-exported prop (`export_yup=True`) when added as a child of `bone_name`
    (`bone.add(prop)`):
      M_three_local = M_bone_head_world^-1 * M_prop_world * R_gltf^-1
    where R_gltf maps Blender Z-up (x, y, z) -> glTF Y-up (x, z, -y).
    """
    pb = arm.pose.bones[bone_name]
    m_bone = arm.matrix_world @ pb.matrix
    m_prop = prop_obj.matrix_world
    r_gltf = mathutils.Matrix.Rotation(-math.pi / 2.0, 4, "X")
    m_local = m_bone.inverted() @ m_prop @ r_gltf.inverted()
    loc, quat, _scale = m_local.decompose()
    return {
        "position": [round(loc.x, 5), round(loc.y, 5), round(loc.z, 5)],
        # Three.js Quaternion constructor order is (x, y, z, w)
        "quaternion": [round(quat.x, 5), round(quat.y, 5), round(quat.z, 5), round(quat.w, 5)],
    }


def setup_qa_render_scene():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "None"

    world = bpy.data.worlds.new("QAWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.78, 0.75, 0.85, 1.0)
    bg.inputs["Strength"].default_value = 0.85

    bpy.ops.object.light_add(type="SUN", location=(3, -3, 5))
    sun = bpy.context.active_object
    sun.data.energy = 2.4
    sun.rotation_euler = (math.radians(48), math.radians(12), math.radians(35))

    bpy.ops.object.camera_add(location=(0.55, -1.15, 0.92))
    cam = bpy.context.active_object
    scene.camera = cam
    return cam


def point_camera_at(cam, target_pt):
    direction = mathutils.Vector(target_pt) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def reset_pose(arm, hands_mesh):
    for pb in arm.pose.bones:
        pb.location = (0, 0, 0)
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.rotation_euler = (0, 0, 0)
        pb.scale = (1, 1, 1)
    if hands_mesh.data.shape_keys:
        for kb in hands_mesh.data.shape_keys.key_blocks:
            kb.value = 0.0


def main():
    os.makedirs(PROPS_OUT_DIR, exist_ok=True)
    os.makedirs(QA_DIR, exist_ok=True)

    # 1. Build & export standalone Cozy Phone GLB
    clear_scene()
    phone = build_cozy_phone()
    phone_path = os.path.join(PROPS_OUT_DIR, "cozy-phone.glb")
    export_standalone_glb(phone, phone_path)
    print(f"[RigProps] Exported {phone_path} ({os.path.getsize(phone_path)} bytes)")

    # 2. Build & export standalone Cozy Coffee Mug GLB
    clear_scene()
    mug = build_cozy_coffee_mug()
    mug_path = os.path.join(PROPS_OUT_DIR, "cozy-coffee-mug.glb")
    export_standalone_glb(mug, mug_path)
    print(f"[RigProps] Exported {mug_path} ({os.path.getsize(mug_path)} bytes)")

    # 3. Fit both props visually onto Raka's real Hand.L in Look_Phone & Sip_Coffee,
    #    compute exact Three.js bone-local transforms, and render macro QA close-ups!
    clear_scene()
    cam = setup_qa_render_scene()
    bpy.ops.import_scene.gltf(filepath=RAKA_GLB)
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    hands_mesh = next(o for o in bpy.data.objects if o.type == "MESH" and "Hand" in o.name)
    deps = bpy.context.evaluated_depsgraph_get()

    # Build props inside QA scene for fitting
    qa_phone = build_cozy_phone()
    qa_mug = build_cozy_coffee_mug()
    qa_phone.hide_render = True
    qa_mug.hide_render = True

    transforms_out = {}

    # --- A. Fit Phone in Look_Phone (frame 48, Hand_Phone = 1.0) ---
    reset_pose(arm, hands_mesh)
    arm.animation_data.action = bpy.data.actions["Look_Phone"]
    if hands_mesh.data.shape_keys and "Hand_Phone" in hands_mesh.data.shape_keys.key_blocks:
        hands_mesh.data.shape_keys.key_blocks["Hand_Phone"].value = 1.0
    bpy.context.scene.frame_set(48)
    deps.update()

    # Measure evaluated Hand_Phone left-hand bounding box in world space!
    ho = hands_mesh.evaluated_get(deps)
    hm = ho.to_mesh()
    lverts = [ho.matrix_world @ v.co for v in hm.vertices if (ho.matrix_world @ v.co).x > 0.0]
    lx0, lx1 = min(v.x for v in lverts), max(v.x for v in lverts)
    ly0, ly1 = min(v.y for v in lverts), max(v.y for v in lverts)
    lz0, lz1 = min(v.z for v in lverts), max(v.z for v in lverts)
    ho.to_mesh_clear()
    print(f"[Fit Look_Phone] Hand_Phone bbox: X=[{lx0:.3f},{lx1:.3f}] Y=[{ly0:.3f},{ly1:.3f}] Z=[{lz0:.3f},{lz1:.3f}]")

    # Place phone bottom (Z=0) snugly at lower palm/pinky (lz0 + 0.010) inside Hand_Phone cup,
    # shifted forward cleanly (-Y) so fingers cradle the lower back and camera island rises cleanly above index finger!
    palm_cx = (lx0 + lx1) * 0.5
    qa_phone.hide_render = False
    qa_phone.location = (palm_cx - 0.032, ly0 + 0.018, lz0 + 0.010)
    qa_phone.rotation_euler = (math.radians(24), math.radians(-8), math.radians(14))
    deps.update()

    transforms_out["Look_Phone"] = compute_threejs_bone_local_transform(arm, "Hand.L", qa_phone)

    # Render Front-3/4 macro close-up of Look_Phone (showing full hand, phone & face)
    cam.location = (0.34, -0.96, 0.90)
    cam.data.lens = 58
    point_camera_at(cam, (0.04, -0.24, 0.86))
    bpy.context.scene.render.filepath = os.path.join(QA_DIR, "qa-phone-front.png")
    bpy.ops.render.render(write_still=True)

    # Render Side-right close-up of Look_Phone (from -X side looking into Raka's palm & screen!)
    cam.location = (-0.52, -0.52, 0.90)
    point_camera_at(cam, (0.04, -0.24, 0.86))
    bpy.context.scene.render.filepath = os.path.join(QA_DIR, "qa-phone-side.png")
    bpy.ops.render.render(write_still=True)
    qa_phone.hide_render = True

    # --- B. Fit Coffee Mug in Sip_Coffee (frame 54, Hand_Grip = 1.0) ---
    reset_pose(arm, hands_mesh)
    arm.animation_data.action = bpy.data.actions["Sip_Coffee"]
    if hands_mesh.data.shape_keys and "Hand_Grip" in hands_mesh.data.shape_keys.key_blocks:
        hands_mesh.data.shape_keys.key_blocks["Hand_Grip"].value = 1.0
    bpy.context.scene.frame_set(54)
    deps.update()

    ho = hands_mesh.evaluated_get(deps)
    hm = ho.to_mesh()
    lverts = [ho.matrix_world @ v.co for v in hm.vertices if (ho.matrix_world @ v.co).x > 0.0]
    lx0, lx1 = min(v.x for v in lverts), max(v.x for v in lverts)
    ly0, ly1 = min(v.y for v in lverts), max(v.y for v in lverts)
    lz0, lz1 = min(v.z for v in lverts), max(v.z for v in lverts)
    ho.to_mesh_clear()
    print(f"[Fit Sip_Coffee] Hand_Grip bbox: X=[{lx0:.3f},{lx1:.3f}] Y=[{ly0:.3f},{ly1:.3f}] Z=[{lz0:.3f},{lz1:.3f}]")

    # Place mug (bottom at Z=0, rim at Z=0.078) inside Raka's cupped Hand_Grip fingers
    qa_mug.hide_render = False
    palm_cx = (lx0 + lx1) * 0.5
    palm_cy = (ly0 + ly1) * 0.5
    palm_cz = (lz0 + lz1) * 0.5
    qa_mug.location = (palm_cx - 0.042, palm_cy - 0.020, palm_cz - 0.056)
    qa_mug.rotation_euler = (math.radians(-8), math.radians(6), math.radians(-22))
    deps.update()

    transforms_out["Sip_Coffee"] = compute_threejs_bone_local_transform(arm, "Hand.L", qa_mug)

    # Render Front-3/4 macro close-up of Sip_Coffee
    cam.location = (0.36, -0.96, 0.96)
    cam.data.lens = 58
    point_camera_at(cam, (0.04, -0.24, 0.92))
    bpy.context.scene.render.filepath = os.path.join(QA_DIR, "qa-coffee-front.png")
    bpy.ops.render.render(write_still=True)

    # Render Side-right close-up of Sip_Coffee (from -X side looking directly at mug & lips!)
    cam.location = (-0.52, -0.52, 0.96)
    point_camera_at(cam, (0.04, -0.24, 0.92))
    bpy.context.scene.render.filepath = os.path.join(QA_DIR, "qa-coffee-side.png")
    bpy.ops.render.render(write_still=True)

    print("SOCKET_TRANSFORMS_JSON:", json.dumps(transforms_out))


if __name__ == "__main__":
    main()
