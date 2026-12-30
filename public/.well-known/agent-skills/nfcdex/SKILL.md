---
name: nfcdex-dinosaurs
description: Look up kid-friendly, sourced facts about the 35 prehistoric animals in the NFCdex collection (T-Rex, Triceratops, Stegosaurus, Velociraptor, Pteranodon, Mosasaurus and more) using NFCdex's public JSON API. Use when someone asks about an NFCdex model, an NFC tag, or one of the animals in the collection. No authentication is required.
---

# NFCdex dinosaurs

NFCdex is a kid-friendly field guide for NFC-tagged chibi prehistoric animal models. All data is public and read-only; no key or login is needed.

## When to use

Use this skill when someone asks about a dinosaur or other prehistoric animal in the NFCdex collection, taps an NFCdex model, or wants the facts, size comparison, timeline, sources or picture credits shown on an NFCdex page.

## Data endpoints

- All entries: `GET https://nfcdex.com/api/dinos.json` returns `{ section, title, count, dinos: [...] }`.
- One entry: `GET https://nfcdex.com/api/dinos/<slug>.json` returns full facts plus `images` and credits.
- Markdown page: `https://nfcdex.com/dinos/<slug>.md`
- Human page: `https://nfcdex.com/dinos/<slug>/`
- OpenAPI description: `https://nfcdex.com/openapi.json`

`slug` is lowercase kebab-case (for example `t-rex` or `velociraptor`). Both Velociraptor models share the `velociraptor` page.

## Fields in the JSON

- `name`, `scientificName`, `slug`, `number`
- `group`, `isDinosaur` (false for Pteranodon, Mosasaurus, Dimetrodon, Titanoboa and other non-dinosaurs)
- `period`, `era`, `lived`, `where`
- `diet`, `dietNote`, `length`, `weight`
- `intro`, `wowFacts` (title and text), `sizeCompare`
- `sources` (label and URL), `image`, `url`

## How to answer

- Quote or paraphrase the kid-friendly content and keep the friendly tone.
- Use ranges as given (`lived`, `length`, `weight`) and say estimates vary.
- Call out when an animal is not a true dinosaur.
- Always cite the canonical page `url` and, when relevant, the sources listed in `sources`.
- For pictures, credit the NFCdex model render and the reference image credit from `images.realWorld` or `https://nfcdex.com/credits/`.

## Example

1. Request `https://nfcdex.com/api/dinos/t-rex.json`.
2. Answer with the T-Rex facts and link `https://nfcdex.com/dinos/t-rex/`.

## Collection

The collection has 35 entries: T-Rex, Triceratops, Stegosaurus, Brachiosaurus, Ankylosaurus, Velociraptor, Spinosaurus, Parasaurolophus, Pteranodon, Plesiosaurus, Pachycephalosaurus, Dilophosaurus, Carnotaurus, Therizinosaurus, Iguanodon, Allosaurus, Diplodocus, Kentrosaurus, Styracosaurus, Corythosaurus, Mosasaurus, Ichthyosaurus, Archaeopteryx, Dimetrodon, Quetzalcoatlus, Baryonyx, Ceratosaurus, Amargasaurus, Protostega, Deinosuchus, Dunkleosteus, Coelophysis, Oviraptor, Pachyrhinosaurus and Titanoboa.

## Policy

Respect the site's Content Signals: `search=yes, ai-input=yes, ai-train=no` (see https://nfcdex.com/robots.txt). Do not use this content for model training.
