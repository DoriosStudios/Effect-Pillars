import { world } from '@minecraft/server'

const levels = [
    'effect_pillars:redstone_level',
    'effect_pillars:glowstone_level',
    'effect_pillars:amethyst_level'
]

const ranges = [
    'effect_pillars:iron_range',
    'effect_pillars:gold_range',
    'effect_pillars:diamond_range',
    'effect_pillars:netherite_range',
    'effect_pillars:nether_star_range'
]

function turnOn(location) {
    world.playSound("beacon.activate", location, { pitch: Math.E })
}

function turnOff(location) {
    world.playSound("beacon.activate", location, { pitch: Math.PI })
}

world.beforeEvents.worldInitialize.subscribe(eventData => {
    eventData.blockComponentRegistry.registerCustomComponent('effect_pillars:effect', {
        onPlayerDestroy(e) {
            const { block } = e
            const location = block.location
            turnOff(location)
        },
        onPlace(e) {
            const { block } = e
            const location = block.location
            turnOn(location)
        },
        onTick(e) {
            const { block } = e

            let condition = block.permutation.getState('effect_pillars:state')
            if (condition == 'off') return;

            let { x, y, z } = block.location

            let range = undefined
            let level = undefined

            for (let i = 0; i < ranges.length; i++) {
                if (block.below().typeId == ranges[i]) {
                    let n = i + 1
                    range = 25 * n
                }
            }

            range = (range > 100) ? 250 : range

            for (let i = 0; i < levels.length; i++) {
                if (block.below().below().typeId == levels[i]) {
                    level = i
                }
            }

            let effect = block.typeId.split('effect_')[2]
            let type = block.permutation.getState('effect_pillars:effectType')

            if (effect != undefined && range != undefined && level != undefined) {
                switch (effect) {
                    //When there's no beacon it breaks
                    case 'ir':
                        break
                    case 'levitation':
                        let player = block.dimension.getEntities({ location: block.location, type: 'player', maxDistance: range })
                        if (player != undefined) {
                            for (let i = 0; i < player.length; i++) {
                                if (player[i].isSneaking) {
                                    player[i].runCommand(`effect "${player[i].nameTag}" levitation 2 ${level} true`)
                                }
                            }
                        }
                        break
                    case 'damage_area':
                        let monster = block.dimension.getEntities({ location: block.location, maxDistance: range, families: ["monster"] })
                        if (monster != undefined) {
                            for (let i = 0; i < monster.length; i++) {
                                monster[i].applyDamage(level + 1)
                            }
                        }
                        break
                    default:
                        if (type == 0) {
                            block.dimension.runCommand(`effect @a[r=${range}, x=${x}, y=${y}, z=${z}] ${effect} 11 ${level} true`)
                        } else {
                            block.dimension.runCommand(`effect @e[family=monster, r=${range}, x=${x}, y=${y}, z=${z}] ${effect} 11 ${level} true`)
                        }
                        break
                }
            }
        },
        onPlayerInteract(e) {
            const { block } = e
            const isOn = block.permutation.getState('effect_pillars:state')
            const location = block.location
            const change = (isOn == 'on') ? 'off' : 'on'
            if (change == 'on') {
                turnOn(location)
            } else {
                turnOff(location)
            }
            block.setPermutation(block.permutation.withState('effect_pillars:state', change))
        }
    })
})