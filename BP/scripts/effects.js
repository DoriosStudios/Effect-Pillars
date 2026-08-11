// @ts-check

import { system } from '@minecraft/server'

const EFFECT_COMPONENT = 'effect_pillars:effect'
const EFFECT_DURATION_TICKS = 11 * 20
const LEVITATION_DURATION_TICKS = 2 * 20
/** @type {any} Custom block states are not part of the vanilla BlockStateSuperset. */
const PILLAR_STATE = 'effect_pillars:state'

const TARGET = Object.freeze({
    PLAYERS: 'players',
    MONSTERS: 'monsters',
    SNEAKING_PLAYERS: 'sneaking_players',
    DAMAGE_MONSTERS: 'damage_monsters'
})

/**
 * @typedef {{ effectId: string, target: 'players' | 'monsters' | 'sneaking_players' } | { target: 'damage_monsters' }} PillarEffect
 */

/** @type {Readonly<Record<string, PillarEffect>>} */
const EFFECT_BY_BLOCK = Object.freeze({
    'effect_pillars:effect_absorption': { effectId: 'minecraft:absorption', target: TARGET.PLAYERS },
    'effect_pillars:effect_conduit_power': { effectId: 'minecraft:conduit_power', target: TARGET.PLAYERS },
    'effect_pillars:effect_fire_resistance': { effectId: 'minecraft:fire_resistance', target: TARGET.PLAYERS },
    'effect_pillars:effect_haste': { effectId: 'minecraft:haste', target: TARGET.PLAYERS },
    'effect_pillars:effect_health_boost': { effectId: 'minecraft:health_boost', target: TARGET.PLAYERS },
    'effect_pillars:effect_invisibility': { effectId: 'minecraft:invisibility', target: TARGET.PLAYERS },
    'effect_pillars:effect_jump_boost': { effectId: 'minecraft:jump_boost', target: TARGET.PLAYERS },
    'effect_pillars:effect_levitation': { effectId: 'minecraft:levitation', target: TARGET.SNEAKING_PLAYERS },
    'effect_pillars:effect_night_vision': { effectId: 'minecraft:night_vision', target: TARGET.PLAYERS },
    'effect_pillars:effect_regeneration': { effectId: 'minecraft:regeneration', target: TARGET.PLAYERS },
    'effect_pillars:effect_resistance': { effectId: 'minecraft:resistance', target: TARGET.PLAYERS },
    'effect_pillars:effect_saturation': { effectId: 'minecraft:saturation', target: TARGET.PLAYERS },
    'effect_pillars:effect_slow_falling': { effectId: 'minecraft:slow_falling', target: TARGET.PLAYERS },
    'effect_pillars:effect_speed': { effectId: 'minecraft:speed', target: TARGET.PLAYERS },
    'effect_pillars:effect_strength': { effectId: 'minecraft:strength', target: TARGET.PLAYERS },
    'effect_pillars:effect_village_hero': { effectId: 'minecraft:village_hero', target: TARGET.PLAYERS },
    'effect_pillars:effect_water_breathing': { effectId: 'minecraft:water_breathing', target: TARGET.PLAYERS },
    'effect_pillars:effect_poison': { effectId: 'minecraft:poison', target: TARGET.MONSTERS },
    'effect_pillars:effect_slowness': { effectId: 'minecraft:slowness', target: TARGET.MONSTERS },
    'effect_pillars:effect_weakness': { effectId: 'minecraft:weakness', target: TARGET.MONSTERS },
    'effect_pillars:effect_wither': { effectId: 'minecraft:wither', target: TARGET.MONSTERS },
    'effect_pillars:effect_damage_area': { target: TARGET.DAMAGE_MONSTERS }
})

/** @type {Readonly<Record<string, number>>} */
const RANGE_BY_BLOCK = Object.freeze({
    'effect_pillars:iron_range': 25,
    'effect_pillars:gold_range': 50,
    'effect_pillars:diamond_range': 75,
    'effect_pillars:netherite_range': 100,
    'effect_pillars:nether_star_range': 250
})

/** @type {Readonly<Record<string, number>>} */
const AMPLIFIER_BY_BLOCK = Object.freeze({
    'effect_pillars:redstone_level': 0,
    'effect_pillars:glowstone_level': 1,
    'effect_pillars:amethyst_level': 2
})

/** @param {import('@minecraft/server').BlockEvent} event */
function playActivationSound(event) {
    event.dimension.playSound('beacon.activate', event.block.location, { pitch: Math.E })
}

/** @param {import('@minecraft/server').BlockEvent} event */
function playDeactivationSound(event) {
    event.dimension.playSound('beacon.deactivate', event.block.location, { pitch: Math.PI })
}

/**
 * @param {import('@minecraft/server').Entity[]} entities
 * @param {string} effectId
 * @param {number} duration
 * @param {number} amplifier
 */
function applyEffect(entities, effectId, duration, amplifier) {
    for (const entity of entities) {
        entity.addEffect(effectId, duration, { amplifier, showParticles: false })
    }
}

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
    blockComponentRegistry.registerCustomComponent(EFFECT_COMPONENT, {
        onPlayerBreak(event) {
            playDeactivationSound(event)
        },

        onPlace(event) {
            playActivationSound(event)
        },

        onTick({ block }) {
            if (block.permutation.getState(PILLAR_STATE) === 'off') return

            const effect = EFFECT_BY_BLOCK[block.typeId]
            if (effect === undefined) return

            const rangeBlock = block.below()
            if (rangeBlock === undefined) return

            const range = RANGE_BY_BLOCK[rangeBlock.typeId]
            if (range === undefined) return

            const levelBlock = rangeBlock.below()
            if (levelBlock === undefined) return

            const amplifier = AMPLIFIER_BY_BLOCK[levelBlock.typeId]
            if (amplifier === undefined) return

            const query = { location: block.location, maxDistance: range }

            switch (effect.target) {
                case TARGET.PLAYERS:
                    applyEffect(block.dimension.getPlayers(query), effect.effectId, EFFECT_DURATION_TICKS, amplifier)
                    break

                case TARGET.MONSTERS:
                    applyEffect(
                        block.dimension.getEntities({ ...query, families: ['monster'] }),
                        effect.effectId,
                        EFFECT_DURATION_TICKS,
                        amplifier
                    )
                    break

                case TARGET.SNEAKING_PLAYERS:
                    applyEffect(
                        block.dimension.getPlayers(query).filter(player => player.isSneaking),
                        effect.effectId,
                        LEVITATION_DURATION_TICKS,
                        amplifier
                    )
                    break

                case TARGET.DAMAGE_MONSTERS:
                    for (const monster of block.dimension.getEntities({ ...query, families: ['monster'] })) {
                        monster.applyDamage(amplifier + 1)
                    }
                    break
            }
        },

        onPlayerInteract(event) {
            const { block } = event
            const isOn = block.permutation.getState(PILLAR_STATE) === 'on'
            const nextState = isOn ? 'off' : 'on'

            if (isOn) {
                playDeactivationSound(event)
            } else {
                playActivationSound(event)
            }

            block.setPermutation(block.permutation.withState(PILLAR_STATE, nextState))
        }
    })
})
