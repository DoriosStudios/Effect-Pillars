import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { MinecraftEffectTypes } from '@minecraft/vanilla-data'

const root = process.cwd()
const expectedPackVersion = [2, 3, 1]
const expectedModuleVersion = [1, 0, 0]
const exceptionalTickIntervals = {
    'effect_pillars:effect_absorption': '500.500',
    'effect_pillars:effect_levitation': '1.1',
    'effect_pillars:effect_wither': '40.40'
}

function fail(message) {
    throw new Error(message)
}

function assert(condition, message) {
    if (!condition) fail(message)
}

function json(path) {
    return JSON.parse(readFileSync(join(root, path), 'utf8'))
}

function walk(directory) {
    return readdirSync(join(root, directory), { withFileTypes: true }).flatMap(entry => {
        const path = join(directory, entry.name)
        return entry.isDirectory() ? walk(path) : [path]
    })
}

function sameVersion(actual, expected) {
    return Array.isArray(actual) && actual.join('.') === expected.join('.')
}

for (const path of [...walk('BP'), ...walk('RP')].filter(path => path.endsWith('.json'))) {
    json(path)
}

const behaviorManifest = json('BP/manifest.json')
const resourceManifest = json('RP/manifest.json')

assert(
    behaviorManifest.metadata?.product_type === 'addon',
    'BP metadata.product_type must be addon for Achievements compatibility'
)
assert(
    resourceManifest.metadata?.product_type === 'addon',
    'RP metadata.product_type must be addon for Achievements compatibility'
)
assert(
    resourceManifest.capabilities?.includes('pbr'),
    'RP must declare the pbr capability for Vibrant Visuals compatibility'
)

assert(sameVersion(behaviorManifest.header.version, expectedPackVersion), 'BP header version must be 2.3.1')
assert(sameVersion(resourceManifest.header.version, expectedPackVersion), 'RP header version must be 2.3.1')
assert(
    behaviorManifest.modules.every(module => sameVersion(module.version, expectedModuleVersion)),
    'BP module versions must remain 1.0.0'
)
assert(
    resourceManifest.modules.every(module => sameVersion(module.version, expectedModuleVersion)),
    'RP module versions must remain 1.0.0'
)

const serverDependency = behaviorManifest.dependencies.find(dependency => dependency.module_name === '@minecraft/server')
assert(serverDependency?.version === '2.9.0', 'BP must depend on @minecraft/server 2.9.0')
assert(
    !behaviorManifest.dependencies.some(dependency => dependency.module_name === '@minecraft/server-ui'),
    'Unused @minecraft/server-ui dependency must not be present'
)

const behaviorResourceDependency = behaviorManifest.dependencies.find(
    dependency => dependency.uuid === resourceManifest.header.uuid
)
const resourceBehaviorDependency = resourceManifest.dependencies.find(
    dependency => dependency.uuid === behaviorManifest.header.uuid
)
assert(
    sameVersion(behaviorResourceDependency?.version, expectedPackVersion),
    'BP dependency on RP must match 2.3.1'
)
assert(
    sameVersion(resourceBehaviorDependency?.version, expectedPackVersion),
    'RP dependency on BP must match 2.3.1'
)

const effectBlockFiles = walk('BP/blocks/effects').filter(path => path.endsWith('.json'))
assert(effectBlockFiles.length === 22, 'Expected 22 effect blocks, found ' + effectBlockFiles.length)

const effectScript = readFileSync(join(root, 'BP/scripts/effects.js'), 'utf8')
const configuredEffectIds = [...effectScript.matchAll(/effectId: '(minecraft:[^']+)'/g)].map(match => match[1])
const vanillaEffectIds = new Set(Object.values(MinecraftEffectTypes))
assert(configuredEffectIds.length === 21, 'Expected 21 addEffect identifiers, found ' + configuredEffectIds.length)
for (const effectId of configuredEffectIds) {
    assert(vanillaEffectIds.has(effectId), effectId + ' is not a vanilla effect in 1.26.40')
}

for (const path of effectBlockFiles) {
    const block = json(path)['minecraft:block']
    const identifier = block.description.identifier
    assert(block.components['effect_pillars:effect'] !== undefined, identifier + ' is missing the v2 component')
    assert(block.components['minecraft:custom_components'] === undefined, identifier + ' still uses v1 components')
    assert(effectScript.includes("'" + identifier + "'"), identifier + ' is missing from EFFECT_BY_BLOCK')
    const expectedTickInterval = exceptionalTickIntervals[identifier] ?? '10.10'
    assert(
        block.components['minecraft:tick']?.interval_range?.join('.') === expectedTickInterval,
        identifier + ' must keep its existing tick interval'
    )
}

const bookFiles = walk('BP/items').filter(path => path.endsWith('.json'))
assert(bookFiles.length === 5, 'Expected 5 guide book items, found ' + bookFiles.length)
for (const path of bookFiles) {
    const item = json(path)['minecraft:item']
    assert(
        item.components['effect_pillars:effect_pillars_book'] !== undefined,
        item.description.identifier + ' is missing the v2 book component'
    )
    assert(
        item.components['minecraft:custom_components'] === undefined,
        item.description.identifier + ' still uses v1 components'
    )
}

const visibleContent = new Map()
for (const path of [...walk('BP/blocks'), ...bookFiles].filter(path => path.endsWith('.json'))) {
    const content = json(path)
    const definition = content['minecraft:block'] ?? content['minecraft:item']
    const { identifier, menu_category: menuCategory } = definition.description
    if (menuCategory?.category !== 'none') {
        visibleContent.set(identifier, menuCategory.category)
    }
}

const craftingCatalog = json('BP/item_catalog/crafting_item_catalog.json')[
    'minecraft:crafting_items_catalog'
]
const catalogItems = []
const catalogGroupNames = new Set()
for (const category of craftingCatalog.categories) {
    for (const group of category.groups) {
        const { icon, name } = group.group_identifier
        assert(visibleContent.has(icon), 'Catalog group icon is not visible content: ' + icon)
        catalogGroupNames.add(name)

        for (const identifier of group.items) {
            assert(visibleContent.has(identifier), 'Catalog contains unknown or hidden content: ' + identifier)
            assert(
                visibleContent.get(identifier) === category.category_name,
                identifier + ' is in the wrong catalog category: ' + category.category_name
            )
            catalogItems.push(identifier)
        }
    }
}

const uniqueCatalogItems = new Set(catalogItems)
assert(uniqueCatalogItems.size === catalogItems.length, 'Crafting catalog contains duplicate items')
assert(
    uniqueCatalogItems.size === visibleContent.size,
    'Crafting catalog must contain all ' + visibleContent.size + ' visible blocks and items'
)
for (const identifier of visibleContent.keys()) {
    assert(uniqueCatalogItems.has(identifier), 'Crafting catalog is missing ' + identifier)
}

for (const language of ['en_US', 'es_ES', 'es_MX']) {
    const translations = readFileSync(join(root, 'RP/texts/' + language + '.lang'), 'utf8')
    for (const name of catalogGroupNames) {
        assert(translations.includes(name + '='), language + ' is missing catalog group ' + name)
    }
}

const scriptSource = walk('BP/scripts')
    .filter(path => path.endsWith('.js'))
    .map(path => readFileSync(join(root, path), 'utf8'))
    .join('\n')

for (const obsolete of ['worldInitialize', 'onPlayerDestroy', 'world.playSound', '.runCommand(']) {
    assert(!scriptSource.includes(obsolete), 'Obsolete scripting API remains: ' + obsolete)
}

console.log(
    'Validated ' + effectBlockFiles.length + ' effect blocks, ' + bookFiles.length +
    ' guide items, ' + catalogItems.length +
    ' catalog entries, manifests, scripts, and all BP/RP JSON files.'
)
