# Effect Pillars v2.3.2

This maintenance update improves stability and performance across Effect Pillars.

## RELEASE DATE

_2026-08-24_

## CHANGED

- Made minor optimizations across the add-on.

## FIXED

- Fixed several bugs affecting the add-on.

# Effect Pillars v2.3.1

This update organizes Effect Pillars' crafting content and adds Achievements and Vibrant Visuals compatibility.

## HIGHLIGHTS

- Added a localized crafting item catalog for the complete Effect Pillars progression.
- Added Achievements compatibility to both packs.
- Added Vibrant Visuals support through the resource pack's PBR capability.

## RELEASE DATE

_2026-08-12_

## ADDED

- Added a crafting item catalog that organizes the base, level upgraders, range amplifiers, positive effects, negative effects, and guide into localized menu groups.

## COMPATIBILITY

- Added Achievements compatibility by identifying both packs as add-on content.
- Added Vibrant Visuals compatibility through the resource pack's PBR capability.

# Effect Pillars v2.3.0

_2026-08-11_

## CHANGED

- Migrated the add-on from @minecraft/server 1.12.0 to stable 2.9.0 and Custom Components v2.
- Replaced effect commands with Entity.addEffect while preserving every existing tick interval, range, duration, and amplifier.
- Reworked pillar lookup around constant effect, range, and level maps.
- Reworked guide delivery to target only the player who initially spawns and to avoid inventory duplicates.
- Guide page changes now preserve custom name, lore, and dynamic properties.

## FIXED

- The guide now drops safely at the player when their inventory is full.
- Existing guideEP player tags are migrated to the namespaced guide tag.
- Deactivating or breaking a pillar now uses the beacon deactivation sound.
- Corrected the English spelling of Absorption.

## ADDED

- Added Spanish (Mexico and Spain) localization for block and item names.
- Added Node-based content validation and JavaScript type checking against the official 2.9.0 definitions.
- Added project usage and development documentation.

## COMPATIBILITY

- Effect Pillars 2.3.0 requires Minecraft Bedrock 1.26.40 or newer.
