declare module 'bun:test' {
  interface Matchers {
    toBe: (expected: unknown) => void;
    toBeGreaterThanOrEqual: (expected: number) => void;
    toBeLessThanOrEqual: (expected: number) => void;
    toBeNull: () => void;
    toEqual: (expected: unknown) => void;
  }

  export const describe: (name: string, body: () => void) => void;
  export const test: (name: string, body: () => void | Promise<void>) => void;
  export const expect: (actual: unknown) => Matchers;
}
