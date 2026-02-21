# Game Style Profile

## Brand Name
`Tactical Codex` (high-fidelity, pixel-heavy)

## Visual Identity
- **Core style**: High-fidelity pixel art with obvious texel structure and clear silhouette language.
- **Art direction**: Strategic fantasy tactical world with a classic RPG readability-first approach.
- **Mood**: Dark-fantasy with heroic accents, constrained contrast, and readable form.
- **Primary materials**: Stone, weathered wood, polished metal, cloth, grass, and earth effects.

## Rendering Constraints
- Keep characters and props compositionally centered and readable at sprite scale.
- Prefer hard edge definition and 1-3 px contour lines.
- Preserve tile legibility by avoiding busy shapes directly behind unit silhouettes.
- Use clean lighting contrast without flattening detail.
- Keep color transitions controlled and stepped; avoid continuous noisy gradients.
- Use nearest-neighbor style behavior in final output (no smooth paint-like upscale look).
- Apply any texture grain only if it improves silhouette clarity.

## Pixelation Rules
- Treat each asset as a pixel sprite first, render art second.
- Keep linework crisp and avoid painterly brush artifacts.
- Favor stepped shading bands over smooth ramps.
- Limit micro detail to high-importance focal regions only.
- Use repeated material cues (patterning, rim, edge wear) for texture at distance.
- Keep all motion and pose changes in clear, discrete silhouette terms.

## Palette
- **Primary colors**: `#1f2328`, `#2f3d4a`, `#4f5b64`, `#7a8a98`, `#b8c8d4`
- **Action accents**: `#ffcb74`, `#ff7b63`, `#76ff76`, `#6ec8ff`
- **UI-safe neutrals**: `#10141a`, `#d8dde8`, `#5a6472`
- Avoid saturated rainbow ramps unless the prompt explicitly calls for magic effects.

## Lighting and Atmosphere
- **Light**: soft directional key with small controlled rim.
- **Shadows**: visible, readable, and clean.
- **Atmosphere**: subtle depth haze or smoke only when it supports readability.
- **Color temperature**: cool shadows with warm highlights.

## Camera and Composition
- **Perspective**: top-down or near-top-down tactical angle.
- **Camera**: stable and low distortion.
- **Frame**: leave breathing room for UI markers and movement cues.

## Prompt language to use consistently
- `high-fidelity pixel art, highly pixelated, pixel-perfect, pixel sprite, pixelated RPG character portrait, clean outlines, readable forms, cinematic lighting, detailed texel textures, consistent world palette`
- Add these tags: `high contrast`, `no text`, `no watermark`, `no UI`, `transparent-ready if possible`, `nearest-neighbor`.

## Profile prompts
- Character profile: `single unit portrait, front-facing and profile variants, heroic stance, costuming consistency, readable silhouette, high-fidelity pixel sprite`
- Environment profile: `single tactical tile, high-fidelity pixel art, readable elevation edges, terrain material consistency`
- Ability profile: `stylized pixel VFX, clean arc geometry, readable impact shape, accent glow`

## Negative Style Rules
- No photoreal textures.
- No blurry hands/faces, no moiré, no over-sharpen artifacts.
- No low-resolution dithering.
- No modern UI elements, icons, logos, or camera artifacts.
- Avoid random fantasy gore.

## Asset-specific Intent
- **Characters**: Maintain costume and silhouette continuity across poses.
- **Environment tiles**: Emphasize edge clarity, path logic, and elevation cues.
- **Weapons/abilities**: stylized but readable pixel VFX shapes and motion.
