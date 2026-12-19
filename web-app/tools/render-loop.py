"""Generate Forma's dashboard illustration offline with Blender 4.3 and Cycles.

Run from web-app with a new, background Blender process. Defaults match the
committed WebP. Optional arguments after -- are width, samples and output path.
"""

from math import pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector


def material():
    finish = bpy.data.materials.new("Anodised vermilion")
    finish.use_nodes = True
    surface = finish.node_tree.nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (.96, .112, .006, 1)
    surface.inputs["Metallic"].default_value = .57
    surface.inputs["Roughness"].default_value = .295
    surface.inputs["Coat Weight"].default_value = .36
    surface.inputs["Coat Roughness"].default_value = .14
    return finish


def light(scene, name, location, energy, color, size, width):
    source = bpy.data.lights.new(name, "AREA")
    source.energy = energy
    source.color = color
    source.shape = "RECTANGLE"
    source.size, source.size_y = size, width
    lamp = bpy.data.objects.new(name, source)
    scene.collection.objects.link(lamp)
    lamp.location = location
    lamp.rotation_euler = (-Vector(location)).to_track_quat("-Z", "Y").to_euler()


def rotation(angle, axis):
    return Matrix.Rotation(angle, 3, axis)


def sculpture():
    finish = material()
    count = 72
    tilt = rotation(-.55, "Y") @ rotation(.17, "X")
    for i in range(count):
        angle = i * 2 * pi / count
        basis = tilt @ rotation(angle, "Z")
        # Carry each fin around the ring while twisting its cross-section once.
        center = basis @ Vector((2.02, 0, .24 * sin(2 * angle + .7)))
        bpy.ops.mesh.primitive_cube_add(size=1, location=center)
        fin = bpy.context.object
        fin.dimensions = (1.34, .098, 2)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        fin.rotation_euler = (basis @ rotation(angle + .4, "Y")).to_euler()
        bevel = fin.modifiers.new("Polished edges", "BEVEL")
        bevel.width = .041
        bevel.segments = 5
        bevel.harden_normals = True
        fin.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        fin.data.materials.append(finish)


def render(width=1000, samples=112, path="public/forma-loop.webp"):
    if not bpy.app.background:
        raise RuntimeError("Run in a new background Blender process with -b")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.film_transparent = True
    scene.cycles.samples = int(samples)
    scene.cycles.max_bounces = 5
    scene.cycles.use_denoising = False
    scene.cycles.sample_clamp_indirect = 1.6
    scene.cycles.sample_clamp_direct = 8
    scene.render.resolution_x = int(width)
    scene.render.resolution_y = round(int(width) * .85)
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.view_settings.exposure = -1.1
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs[0].default_value = (.105, .075, .09, 1)

    light(scene, "Key", (-4, -3, 6), 1150, (1, .86, .75), 5, 1.3)
    light(scene, "Rim", (3, 4, 5), 1900, (1, .9, .8), 6, 1)
    light(scene, "Bounce", (1, -4, -1), 240, (1, .3, .13), 4, 2)
    light(scene, "Side", (5, -1, 2), 450, (1, .54, .24), 2, 3)
    light(scene, "Line", (-6, 2, -1), 850, (1, .5, .18), 5, .4)
    sculpture()
    bpy.ops.object.camera_add(location=(1, -11, 6.6))
    scene.camera = camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 7.2
    camera.rotation_euler = (-camera.location).to_track_quat("-Z", "Y").to_euler()

    image = scene.render.image_settings
    image.file_format = "WEBP"
    image.quality = 95
    image.color_mode = "RGBA"
    scene.render.filepath = str(Path(path).resolve())
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    render(*args)
