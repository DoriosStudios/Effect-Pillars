// @ts-check

import { ItemStack, system, world } from '@minecraft/server'

const BOOK_COMPONENT = 'effect_pillars:effect_pillars_book'
const GUIDE_TAG = 'effect_pillars:guide_received'
const LEGACY_GUIDE_TAG = 'guideEP'

const BOOK_IDS = Object.freeze([
    'effect_pillars:effect_pillars_book_0',
    'effect_pillars:effect_pillars_book_1',
    'effect_pillars:effect_pillars_book_2',
    'effect_pillars:effect_pillars_book_3',
    'effect_pillars:effect_pillars_book_4'
])

/** @type {Readonly<Record<string, number>>} */
const PAGE_BY_BOOK_ID = Object.freeze(Object.fromEntries(BOOK_IDS.map((id, page) => [id, page])))

/** @param {import('@minecraft/server').Container} container */
function containsGuideBook(container) {
    for (let slot = 0; slot < container.size; slot++) {
        const item = container.getItem(slot)
        if (item !== undefined && PAGE_BY_BOOK_ID[item.typeId] !== undefined) return true
    }

    return false
}

/** @param {import('@minecraft/server').Player} player */
function giveGuideBook(player) {
    const inventory = player.getComponent('minecraft:inventory')
    const container = inventory?.container
    if (container === undefined) return false

    if (!containsGuideBook(container)) {
        const overflow = container.addItem(new ItemStack(BOOK_IDS[0], 1))
        if (overflow !== undefined) {
            player.dimension.spawnItem(overflow, player.location)
        }
    }

    player.addTag(GUIDE_TAG)
    return true
}

world.afterEvents.playerSpawn.subscribe(({ initialSpawn, player }) => {
    if (!initialSpawn) return

    system.run(() => {
        if (!player.isValid) return
        if (player.hasTag(GUIDE_TAG)) return

        if (player.hasTag(LEGACY_GUIDE_TAG)) {
            player.removeTag(LEGACY_GUIDE_TAG)
            player.addTag(GUIDE_TAG)
            return
        }

        giveGuideBook(player)
    })
})

/**
 * Copies player-visible metadata between book pages.
 * @param {ItemStack} source
 * @param {ItemStack} target
 */
function copyBookMetadata(source, target) {
    if (source.nameTag !== undefined) target.nameTag = source.nameTag

    const lore = source.getLore()
    if (lore.length > 0) target.setLore(lore)

    for (const propertyId of source.getDynamicPropertyIds()) {
        target.setDynamicProperty(propertyId, source.getDynamicProperty(propertyId))
    }
}

system.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
    itemComponentRegistry.registerCustomComponent(BOOK_COMPONENT, {
        onUse({ itemStack, source }) {
            if (itemStack === undefined) return

            const currentPage = PAGE_BY_BOOK_ID[itemStack.typeId]
            if (currentPage === undefined) return

            const nextPage = source.isSneaking ? currentPage - 1 : currentPage + 1
            const nextBookId = BOOK_IDS[nextPage]
            if (nextBookId === undefined) return

            const inventory = source.getComponent('minecraft:inventory')
            const container = inventory?.container
            if (container === undefined) return

            const slot = source.selectedSlotIndex
            const selectedItem = container.getItem(slot)
            if (selectedItem?.typeId !== itemStack.typeId) return

            const nextBook = new ItemStack(nextBookId, 1)
            copyBookMetadata(selectedItem, nextBook)
            container.setItem(slot, nextBook)
            source.playSound('item.book.page_turn')
        }
    })
})
