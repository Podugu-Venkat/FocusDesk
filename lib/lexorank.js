/**
 * Lexorank & Fractional Indexing Utility
 * 
 * WHY IS THIS IMPORTANT IN SYSTEM DESIGN?
 * -------------------------------------------------------------
 * Traditional Kanban: Moving a card from position 50 to position 1
 * requires updating 50 database rows in an expensive transaction (O(N)).
 * 
 * Fractional Indexing (Lexorank):
 * Every card has a numeric or string rank with spacing (e.g. 1000, 2000, 3000).
 * Moving a card between 1000 and 2000 computes the midpoint: (1000 + 2000) / 2 = 1500.
 * 
 * Result: ONLY ONE single row in the database is updated (O(1) complexity)!
 * This is the exact algorithm used by Jira, Linear, and Trello.
 */

const DEFAULT_GAP = 1000;

/**
 * Calculates a new position/rank between two existing items.
 * 
 * @param {number|null} prevPosition - Position of the card above (or null if inserting at top)
 * @param {number|null} nextPosition - Position of the card below (or null if inserting at bottom)
 * @returns {number} New fractional position
 */
export function calculatePositionBetween(prevPosition, nextPosition) {
  // Case 1: Inserting into an empty column
  if (prevPosition == null && nextPosition == null) {
    return DEFAULT_GAP;
  }

  // Case 2: Inserting at the very top (before first card)
  if (prevPosition == null && nextPosition != null) {
    return nextPosition > 1 ? nextPosition / 2 : nextPosition - DEFAULT_GAP;
  }

  // Case 3: Inserting at the very bottom (after last card)
  if (prevPosition != null && nextPosition == null) {
    return prevPosition + DEFAULT_GAP;
  }

  // Case 4: Inserting between two existing cards (Midpoint)
  return (prevPosition + nextPosition) / 2;
}

/**
 * Generates initial spaced positions for an array of items.
 * 
 * @param {number} index - 0-indexed position in list
 * @returns {number} Initial spaced rank (e.g. 1000, 2000, 3000...)
 */
export function getInitialPosition(index) {
  return (index + 1) * DEFAULT_GAP;
}
