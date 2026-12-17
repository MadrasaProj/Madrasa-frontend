# Madrasa 3D illustration prompt

Replace the bracketed subject and attach a style reference if you have one. Generate each illustration as its own PNG.

## Image generation prompt

> Create a single stylized 3D illustration for the Madrasa app showing **[describe the subject, action, and up to two supporting objects]**. Give it the look of a hand-sculpted miniature with warm ivory main surfaces, charcoal outlines and accents, and a fine matte texture like unglazed clay or pressed paper. Use rounded bevels, visible thickness, and slightly irregular dark contour lines. Keep the grain subtle enough that the silhouette and interior details read at mobile sizes.
>
> Show the subject from a near-frontal angle with a slight three-quarter turn so the edges reveal its depth. Light it softly from the upper left. Use gentle shading where parts overlap and keep shadows close to the subject. For a matching set, keep the camera angle, scale, lighting, and line weight consistent across files.
>
> Center the composition on a square canvas. Leave about 10% clear padding on every side, including around any floating details. Use warm cream `#EFE4CF` and charcoal `#272622` as the dominant colors. If the subject needs an accent, use one muted color sparingly. Exclude glossy finishes, tiny decorative details, lettering, logos, watermarks, and background scenery. Treat the reference as a guide to material, shape, and lighting. Leave its mint backdrop, grid layout, and cursor out of the image.
>
> Export a **1024 × 1024 sRGB RGBA PNG** with real alpha transparency around the entire illustration and in any open gaps. Keep the full silhouette inside the canvas. Any preview backdrop or checkerboard must be outside the exported image.

## Convert the PNG to optimized WebP

1. Keep the original PNG as the master. Export a WebP copy for the app at roughly **2× the largest intended CSS display dimensions**. For example, use a 128 px bounding box for a 64 px icon or 288 px for a 144 px illustration. Preserve aspect ratio and avoid enlarging the source.
2. From `Madrasa-frontend`, run the following with ImageMagick 7 and WebP support. Set the paths and resize dimensions for your asset. The example exports a 144 px illustration for a 2× display.

   ```bash
   input='input.png'
   output='public/icons/section/asset-name.webp'

   mkdir -p "$(dirname "$output")"
   magick "$input" -auto-orient -colorspace sRGB -resize '288x288>' -strip \
     -quality 82 -define webp:method=6 -define webp:alpha-quality=100 "$output"
   magick identify -format '%f %wx%h %b %[channels]\n' "$output"
   ```

3. Check the WebP at its actual display size on light and dark backgrounds. Look for transparent edges, crisp charcoal lines, and visible texture. Use **about 15 KB for a 128 px icon** and **40 KB for a 288 px illustration** as starting targets. If the file is larger, try quality `78`, then `75`, and keep the smallest version that passes the visual check. Record the final dimensions and file size.
