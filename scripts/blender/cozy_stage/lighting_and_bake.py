"""Cycles Day/Night lighting rigs, UV unwrapping, 3K atlas baking, previews, and lean GLB export."""

import math
import os
import bpy
from mathutils import Vector
from cozy_stage.primitives import clear_scene, hex_to_rgba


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

        add_sun_directed("Sun_DawnKey", (7.2, 0.2, 3.7), (0.0, 0.0, 0.7), energy=4.3, color_hex="#FFECD0", angle_deg=8.5)
        add_point("Accent_PinkPC", (-1.15, 0.85, 1.22), energy=9, color_hex="#FF75EC", radius=0.28)

        if mats:
            mats["lamp_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.45
            mats["window_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = hex_to_rgba("#FFF5DA")
            mats["window_glow"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.85
            mats["string_bulb"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.55
            mats["screen"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.70
    else:
        bg.inputs["Color"].default_value = hex_to_rgba("#241C3E")
        bg.inputs["Strength"].default_value = 0.26
        add_area("Moon_Night", (1.2, 3.2, 2.4), (-0.3, -0.2, 0.5), energy=105, color_hex="#92B8FF", size=2.2)
        add_area("Rim_Night", (4.8, -4.8, 5.4), (0.0, 0.0, 0.8), energy=60, color_hex="#8E7CC8", size=5.0)
        add_point("Lamp_Night", (-1.34, -0.20, 0.98), energy=115, color_hex="#FFB04D", radius=0.26)
        add_point("FloorLamp_Night", (-1.28, 0.98, 0.30), energy=42, color_hex="#FFD17A", radius=0.22)
        add_point("Screen_Night", (-1.26, 0.42, 1.12), energy=32, color_hex="#F7AED8", radius=0.28)
        add_point("Strings_Night1", (-1.36, 0.38, 2.08), energy=42, color_hex="#FFCE73", radius=0.40)
        add_point("Strings_Night2", (-0.58, 1.35, 2.08), energy=36, color_hex="#FFCE73", radius=0.40)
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


def assign_atlas_material(objs, mat_name):
    """
    Assigns a lightweight named placeholder material (MAT_RoomBaked / MAT_PropsBaked /
    MAT_BackdropBaked) WITHOUT embedding duplicate Day WebP bytes inside the exported GLB,
    since Three.js binds the external Day & Night WebP atlases directly at runtime.
    """
    baked_mat = bpy.data.materials.new(name=mat_name)
    nt = baked_mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.92
    bsdf.inputs["Metallic"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    for obj in objs:
        obj.data.materials.clear()
        obj.data.materials.append(baked_mat)


def strip_embedded_textures_from_glb(glb_path):
    """
    Re-exports an existing GLB after stripping redundant embedded texture images from
    MAT_RoomBaked / MAT_PropsBaked / MAT_BackdropBaked while preserving 100% bit-exact
    UV coordinates, pivots, and node names for already-baked Day/Night WebP atlases.
    """
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=glb_path)

    for mat in list(bpy.data.materials):
        if not mat.use_nodes or not mat.node_tree:
            continue
        nt = mat.node_tree
        for node in list(nt.nodes):
            if node.type == "TEX_IMAGE":
                nt.nodes.remove(node)

    for img in list(bpy.data.images):
        if img.users == 0:
            bpy.data.images.remove(img)

    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_materials="EXPORT",
    )


def render_preview(
    filename,
    char_dir,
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
        lila_path = os.path.join(char_dir, "cozy-lila-student.glb")
        raka_path = os.path.join(char_dir, "cozy-raka-student.glb")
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
