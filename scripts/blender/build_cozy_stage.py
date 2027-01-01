"""
Modular Blender 5.3 CLI entrypoint for Cozy Universe by Rushday.dev.

Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/blender/build_cozy_stage.py

Optional flags (pass after `--`):
  --strip-glb         Strip duplicate embedded textures from existing cozy-room-stage.glb (keeps exact UVs!)
  --preview-pc        Render fast desk peripherals & gaming PC previews
  --preview-day-only  Render fast 768x480 Day lighting preview
  --day-only          Bake Day atlases only (skip Night bake)
"""

import os
import sys
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from cozy_stage.desk_and_pc import build_desk_and_pc
from cozy_stage.lighting_and_bake import (
    assign_atlas_material,
    bake_group_to_image,
    render_preview,
    setup_world_and_lights,
    strip_embedded_textures_from_glb,
    unwrap_group,
)
from cozy_stage.materials import build_material_palette
from cozy_stage.primitives import clear_scene, join_objects
from cozy_stage.room_props import build_room_props
from cozy_stage.room_shell import build_room_shell

REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
STAGE_DIR = os.path.join(REPO_ROOT, "public", "models", "stage")
IMAGES_DIR = os.path.join(REPO_ROOT, "public", "images")
CHAR_DIR = os.path.join(REPO_ROOT, "public", "models", "cafe")

os.makedirs(STAGE_DIR, exist_ok=True)
os.makedirs(IMAGES_DIR, exist_ok=True)


def build_cozy_room():
    mats = build_material_palette()
    stage_room, stage_backdrop, window_glow = build_room_shell(mats)

    prop_parts = []
    prop_headphones, pc_spinning_fans = build_desk_and_pc(mats, prop_parts)
    room_props = build_room_props(mats, prop_parts)
    stage_furniture = join_objects(prop_parts, "Stage_Furniture", pivot=(0.0, 0.0, 0.0))

    atlas_room = [stage_room]
    atlas_props = [
        stage_furniture,
        room_props["chair"],
        room_props["lamp"],
        room_props["coffee"],
        room_props["pet"],
        prop_headphones,
        room_props["clock"],
        room_props["shelf_books"],
        room_props["boba"],
        room_props["fishbowl"],
        room_props["floor_plant"],
        *pc_spinning_fans,
        *room_props["signs"],
    ]
    atlas_backdrop = [stage_backdrop]
    return atlas_room, atlas_props, atlas_backdrop, [window_glow, room_props["string_lights"]], mats


def main():
    args = sys.argv
    glb_path = os.path.join(STAGE_DIR, "cozy-room-stage.glb")

    if "--strip-glb" in args:
        before_kb = os.path.getsize(glb_path) / 1024.0
        print(f"[CozyStage] Stripping duplicate embedded textures from {glb_path} ({before_kb:.1f} KB)...", flush=True)
        strip_embedded_textures_from_glb(glb_path)
        after_kb = os.path.getsize(glb_path) / 1024.0
        print(f"[CozyStage] Done! Slim GLB size: {after_kb:.1f} KB (saved {before_kb - after_kb:.1f} KB)", flush=True)
        return

    preview_day_only = "--preview-day-only" in args
    preview_pc = "--preview-pc" in args
    day_only = "--day-only" in args

    clear_scene()
    atlas_room, atlas_props, atlas_backdrop, _emissive, mats = build_cozy_room()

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
        print("[CozyStage] Rendering Desk Peripherals + PC Interior previews...", flush=True)
        setup_world_and_lights("day", mats)
        render_preview(
            os.path.join(out_dir, "desk-preview-left.png"),
            CHAR_DIR,
            include_chars=False,
            width=1024,
            height=680,
            samples=40,
            cam_loc=(-0.10, -1.02, 1.48),
            cam_target=(-1.22, 0.12, 0.86),
            cam_fov_deg=34,
        )
        render_preview(
            os.path.join(out_dir, "desk-preview-full.png"),
            CHAR_DIR,
            include_chars=False,
            width=1080,
            height=680,
            samples=40,
            cam_loc=(0.25, -0.58, 1.46),
            cam_target=(-1.24, 0.48, 0.94),
            cam_fov_deg=36,
        )
        print("[CozyStage] Desk & PC previews saved!", flush=True)
        return

    if preview_day_only:
        print("[CozyStage] Rendering fast 768x480 Day lighting preview...", flush=True)
        setup_world_and_lights("day", mats)
        render_preview(
            os.path.join(IMAGES_DIR, "cozy-room-day-check.png"),
            CHAR_DIR,
            include_chars=True,
            width=768,
            height=480,
            samples=20,
        )
        print("[CozyStage] Preview saved!", flush=True)
        return

    print("[CozyStage] Unwrapping Room (2K) & Props (3K) Atlases with ADJACENT_FACES clean margins...", flush=True)
    unwrap_group(atlas_room, island_margin=0.006)
    unwrap_group(atlas_props, island_margin=0.005)

    print("[CozyStage] Baking Day Cycles lightmaps...", flush=True)
    setup_world_and_lights("day", mats)
    bake_group_to_image(atlas_room, "RoomDayBaked", os.path.join(STAGE_DIR, "stage-room-day.webp"), res=2048, samples=40)
    bake_group_to_image(atlas_props, "PropsDayBaked", os.path.join(STAGE_DIR, "stage-props-day.webp"), res=3072, samples=48)
    bake_group_to_image(atlas_backdrop, "BackdropDayBaked", os.path.join(STAGE_DIR, "stage-backdrop-day.webp"), res=1024, samples=28)
    render_preview(os.path.join(IMAGES_DIR, "cozy-room-day.png"), CHAR_DIR, include_chars=True)

    if not day_only:
        print("[CozyStage] Baking Night Cycles lightmaps...", flush=True)
        setup_world_and_lights("night", mats)
        bake_group_to_image(atlas_room, "RoomNightBaked", os.path.join(STAGE_DIR, "stage-room-night.webp"), res=2048, samples=40)
        bake_group_to_image(atlas_props, "PropsNightBaked", os.path.join(STAGE_DIR, "stage-props-night.webp"), res=3072, samples=48)
        bake_group_to_image(atlas_backdrop, "BackdropNightBaked", os.path.join(STAGE_DIR, "stage-backdrop-night.webp"), res=1024, samples=28)
        render_preview(os.path.join(IMAGES_DIR, "cozy-room-night.png"), CHAR_DIR, include_chars=True)

    for obj in list(bpy.data.objects):
        if obj.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(obj, do_unlink=True)

    assign_atlas_material(atlas_room, "MAT_RoomBaked")
    assign_atlas_material(atlas_props, "MAT_PropsBaked")
    assign_atlas_material(atlas_backdrop, "MAT_BackdropBaked")

    print(f"[CozyStage] Exporting lean texture-free {glb_path}...", flush=True)
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    print("[CozyStage] Done! Exported lean GLB + Room/Props/Backdrop Day & Night atlases + QA renders.", flush=True)


if __name__ == "__main__":
    main()
