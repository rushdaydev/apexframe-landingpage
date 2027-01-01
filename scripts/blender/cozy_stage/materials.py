"""Procedural matte clay, painted wood, mossy pebble, and studio cyclorama shaders."""

import bpy
from cozy_stage.primitives import blend_hex, hex_to_rgba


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
    """Smooth matte clay-painted wood with ultra-subtle organic tone drift."""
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

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 2.6
    noise.inputs["Detail"].default_value = 2.0
    noise.inputs["Roughness"].default_value = 0.45

    soft_ramp = nt.nodes.new("ShaderNodeValToRGB")
    soft_ramp.color_ramp.elements[0].position = 0.25
    soft_ramp.color_ramp.elements[0].color = hex_to_rgba(hex_dark)
    soft_ramp.color_ramp.elements[1].position = 0.78
    soft_ramp.color_ramp.elements[1].color = hex_to_rgba(hex_light)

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
    """Matte infinity studio cyclorama with diagonal blush-cream to periwinkle-lavender gradient."""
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


def build_material_palette():
    return {
        "backdrop": make_backdrop_mat("M_Backdrop"),
        "pond": make_clay_mat("M_Pond", "#ABD5F7", ao_tint_hex="#7BAED6", ao_strength=0.18, roughness=0.38),
        "plinth": make_clay_mat("M_Plinth", "#FCF7F5", ao_tint_hex="#D5C0BA", ao_strength=0.22, roughness=0.80),
        "wall": make_clay_mat("M_Wall", "#FFF9F8", ao_tint_hex="#DFC7CB", ao_strength=0.24, ao_dist=0.65, roughness=0.84),
        "oak_floor_a": make_wood_mat("M_OakFloorA", "#E9BB8D", "#D69D6C", grain_scale=(1.0, 5.5, 1.0)),
        "oak_floor_b": make_wood_mat("M_OakFloorB", "#E2B080", "#CC8F5E", grain_scale=(1.2, 6.2, 1.0)),
        "oak_floor_c": make_wood_mat("M_OakFloorC", "#DFAA7A", "#C78958", grain_scale=(0.9, 5.0, 1.0)),
        "oak_desk": make_wood_mat("M_OakDesk", "#EBC196", "#D6A170", grain_scale=(1.2, 4.5, 1.2), roughness=0.70),
        "oak_trim": make_wood_mat("M_OakTrim", "#DBA372", "#BD8050", grain_scale=(2.0, 4.5, 2.0)),
        "oak_dark": make_wood_mat("M_OakDark", "#A87046", "#875330", grain_scale=(2.0, 5.0, 2.0)),
        "sign_wood": make_wood_mat("M_SignWood", "#E5AE7C", "#C98D5C", grain_scale=(1.5, 4.0, 1.5)),
        "sign_text": make_clay_mat("M_SignText", "#FFFBF4", ao_tint_hex="#E5C8A8", ao_strength=0.16, roughness=0.68),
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
        "screen": make_clay_mat("M_Screen", "#FFF4F8", ao_strength=0.05, roughness=0.30, emission_hex="#FFF4F8", emission_strength=0.55),
        "lamp_glow": make_clay_mat("M_LampGlow", "#FFEAB2", ao_strength=0.05, roughness=0.35, emission_hex="#FFD275", emission_strength=0.45),
        "window_glow": make_clay_mat("M_WindowGlow", "#FFF8E6", ao_strength=0.0, roughness=0.45, emission_hex="#FFF5D8", emission_strength=0.75),
        "string_bulb": make_clay_mat("M_StringBulb", "#FFF4CE", ao_strength=0.05, roughness=0.35, emission_hex="#FFE39E", emission_strength=0.45),
        "pc_glow": make_clay_mat("M_PCGlow", "#FFD6EE", ao_strength=0.02, roughness=0.30, emission_hex="#FFC4E8", emission_strength=1.15),
        "pc_rgb_mint": make_clay_mat("M_PCRgbMint", "#C4F7E2", ao_strength=0.02, roughness=0.30, emission_hex="#A8F0D6", emission_strength=0.95),
        "pet_fur": make_clay_mat("M_PetFur", "#F5CB95", ao_tint_hex="#C7945E", ao_strength=0.24),
        "pet_nose": make_clay_mat("M_PetNose", "#DC7D74", ao_tint_hex="#A8524B", ao_strength=0.20),
    }
