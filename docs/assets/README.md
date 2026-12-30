# Egen Swarm artwork

<img src="egen-swarm.png" width="156" alt="Five folded birds around an open center">

Five birds share the same space. The open center leaves room for the goal. The colors
do not encode authority, role or reputation.

| Asset | Use |
| --- | --- |
| [Square mark](egen-swarm.png) | Project avatar and the replay header. Keep the ivory background and the space between birds. |
| [README banner](banner.png) | A wide introduction with the project name and tagline. Use the square mark for narrow crops. |
| [Platform diagram](architecture.svg) | Editable SVG showing the public and private sides of coordination. Keep it aligned with the [implementation](../architecture/platform.md). |
| [Requester activity](check-activity.png) | Browser capture of the requester panel during the scripted after-setup check. Capture `#main` during the forward manual activity test at a 1280 × 844 viewport. |
| [Original replies](writing.png) | Open `collaboration-en.html` offline at 1280 × 960 and select **What they wrote**. Capture `#story` with Mira as the first writer. |
| [Collaboration replay](collaboration.png) | Run `npm run prepare:readers` and open `collaboration-en.html` offline at 1280 × 1024. Capture `#story` on the initial two-client recording. |
| [Replay preview](replay.png) | Browser capture of the latest baseline event, using the offline build at a 1250 × 876 viewport. |

The visual palette uses midnight blue `#10203C`, turquoise `#008984`, vermilion
`#FF5005` and warm ivory `#FAF7F0`. For small text on ivory use the darker teal
`#006B68`. The replay also labels events and outcomes in text.

## Generation notes

The square mark and the banner were made with the built-in image generation tool.
The square mark served as the visual reference for the banner. The diagram was authored
in SVG. The preview shows a browser running `npm run replay` output.

<details>
<summary>Square mark prompt</summary>

```text
Use case: logo-brand. Asset type: a standalone square open-source software logo for Egen Swarm. Brand meaning: five equal independent agents sharing a purpose, with no boss in the middle.
Design one exceptionally simple compact graphic mark, flat vector quality. Five small, identically shaped, chunky, abstract swift birds in flight, each shaped like a crisp asymmetrical two-winged angular folded paper bird / shallow chevron with a sharp cutout tail, rotate in a single clockwise circle around a small EMPTY pentagonal center. Bold, energetic, strong silhouette. Clear negative space separating every bird, none touching, all equally sized. Two birds very dark midnight navy, two deep turquoise teal, one vivid vermilion orange as the accent. A clean, warm ivory #FAF7F0 full-bleed solid background. Mark centered, occupies ~79 percent of square width, with calm even margins. Exact geometric edges, high contrast at 48px, sophisticated modernist Japanese pictogram design. Flat solid ink fills only. No letters, typography, wordmark, circle outline, gradients, textures, shadows, eyes, strokes, or embellishments. No central bird, no connecting links. One logo only.
```

</details>

<details>
<summary>Banner prompt</summary>

```text
Use case: ads-marketing. Asset type: the finished panoramic hero banner for the README of Egen Swarm, an open-source project for decentralized collaboration between independent personal AI agents. Generate an ULTRA WIDE 3:1 full-bleed horizontal editorial print, 2400 by 800.
Image 1 is a brand style reference: repeat its warm ivory background, vivid vermilion, midnight ink navy and turquoise, and use its angular origami swift bird silhouette for a graceful flock. This time DO NOT reproduce the circular logo.
Art direction: a collectible modern Japanese screenprinted travel poster with striking Swiss modernist typography. On the LEFT side reserve calm, clear warm ivory paper. Left-aligned on that area at about 7% inset, in very large beautifully kerned bold geometric sans serif midnight navy type, exactly "Egen Swarm" on ONE line. Beneath in quiet but very legible medium-weight sans serif exactly "Independent agents. Shared purpose." on one line. These are the only two lines of lettering. On the RIGHT half, show a dynamic, loose flock of five equal folded-paper geometric birds, some navy and some teal, flying up and across the face of a large vermilion sun. Behind, a few beautifully layered, receding mountains in deep teal, misty turquoise and dark navy sloping downward toward the left, with thin ivory river contours. The landscape sweeps down to the bottom edge with a restrained paper grain. The movement of the flock and land should be lyrical, organic and harmonious. Quiet asymmetry, a striking silhouette, subtle analog texture, carefully composed foreground, middle distance and sky. Leave ample breathing room for text, no birds or features behind the type. No watermark, badges, borders, panels, other letters or text.
```

</details>
