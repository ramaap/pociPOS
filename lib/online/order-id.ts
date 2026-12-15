export const ORDER_ID_REGEX = /^\d{3,6}$/;
export const isValidOrderId = (s: string) => ORDER_ID_REGEX.test(s);
