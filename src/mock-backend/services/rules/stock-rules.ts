/** Pharmacist stock rules (01 PH-03, 03 §3). */

export interface StockMovement {
  readonly newQuantity: number;
  /** Units that could not be covered by stock (0 when stock was sufficient). */
  readonly shortfall: number;
}

/**
 * RULE: Delivering decrements the pharmacist's own stock row when it exists. Stock never goes
 * below 0; delivering with insufficient stock is allowed (warn) and floors at 0.
 */
export function applyDelivery(onHand: number, requested: number): StockMovement {
  return {
    newQuantity: Math.max(0, onHand - requested),
    shortfall: Math.max(0, requested - onHand),
  };
}
