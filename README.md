# Effect Pillars

Effect Pillars is a Minecraft Bedrock add-on that applies persistent area effects through a three-block structure.

## Pillar structure

Build the pillar from bottom to top:

1. Level block: Redstone (I), Glowstone (II), or Amethyst (III).
2. Range block: Iron (25), Gold (50), Diamond (75), Netherite (100), or Nether Star (250).
3. Effect block: determines the effect and can be toggled by interacting with it.

Positive effects target players. Negative effects target entities in the monster family. Levitation only affects sneaking players, while Damage Area deals direct damage.

The Base block is a crafting ingredient and is not required under an assembled pillar.

## Guide book

Each player receives the guide on their first spawn. Use the book to advance one spread and use it while sneaking to go back. The guide can also be crafted again with paper and an Effect Pillars Base.

## Compatibility

- Minecraft Bedrock 1.26.40 or newer
- @minecraft/server 2.9.0 stable
- No experimental toggles required

## Development

Install dependencies and run all static checks:

~~~powershell
npm install
npm run check
~~~

Create the script bundle:

~~~powershell
npm run bundle
~~~

The standalone bundle is written to artifacts/scripts/main.js.

The Regolith profiles in config.json can be used for local pack deployment.
