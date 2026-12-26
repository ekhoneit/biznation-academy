/** Load fail korle abar try kore, taro por na hole shesh bar-er thik value ta dey. */
export function lastGood<T>(load: () => Promise<T | null>, delays = [150, 500]) {
  let good: T | null = null;
  return {
    set(value: T) { good = value; },
    async get(): Promise<T | null> {
      for (let i = 0; ; i++) {
        try {
          const value = await load();
          if (value !== null) good = value;
          return value ?? good;
        } catch (error) {
          if (good !== null) return good;
          if (i >= delays.length) throw error;
          await new Promise((resolve) => setTimeout(resolve, delays[i]));
        }
      }
    },
  };
}
