import { calculateTotals } from './pricing';

describe('calculateTotals', () => {
  it('returns zeros (and no shipping) for an empty cart', () => {
    expect(calculateTotals([])).toEqual({ numItemsInCart: 0, cartTotal: 0, tax: 0, shipping: 0, orderTotal: 0 });
  });

  it('sums lines, adds 10% tax and flat shipping', () => {
    const t = calculateTotals([
      { price: 100, amount: 2 },
      { price: 55, amount: 1 },
    ]);
    expect(t).toEqual({ numItemsInCart: 3, cartTotal: 255, tax: 26, shipping: 5, orderTotal: 286 });
  });

  it('rounds tax to whole dollars', () => {
    expect(calculateTotals([{ price: 13, amount: 1 }]).tax).toBe(1);
  });
});
