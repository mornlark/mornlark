export function getShoppingPolicies() {
  return {
    shipping: process.env.SHOP_SHIPPING_POLICY?.trim() || undefined,
    returns: process.env.SHOP_RETURN_POLICY?.trim() || undefined,
  };
}
