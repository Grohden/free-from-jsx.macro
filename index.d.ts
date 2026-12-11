/**
 * Identity-typed wrapper: the call is erased at compile time, so the type of
 * the argument expression is preserved.
 *
 * Note that the argument must still be *callable* for TypeScript, which is why
 * class components need to be cast first (see the README).
 */
export default function ffj<T>(element: T): T;
