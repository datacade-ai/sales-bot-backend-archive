import { groupBy, map, reduce } from 'lodash';

export type NumericAttribute<T> = {
  [P in keyof T]: T[P] extends Number ? P : never;
};

export class TypeUtils {
  public static createMap<T>(items: T[], keys: (keyof T)[]): Map<string, T[]> {
    const map = new Map<string, T[]>();

    for (const item of items) {
      const key = keys.map((k) => String(item[k])).join('-');
      const values = map.get(key) || [];

      map.set(key, [...values, item]);
    }

    return map;
  }

  public static group<T>(items: T[], keys: (keyof T)[]): Map<string, T> {
    const map = new Map<string, T>();

    for (const item of items) {
      const key = keys.map((k) => String(item[k])).join('-');
      map.set(key, item);
    }

    return map;
  }

  public static toMap<T>(objects: T[], property: keyof T): Map<any, T> {
    const map = new Map();
    objects.forEach((obj) => {
      map.set(obj[property], obj);
    });
    return map;
  }

  public static toArray<T>(it: Iterable<T>) {
    return [...it];
  }

  public static keyMakerFactory<T>(keys: (keyof T)[]): (obj: T) => string {
    return function (obj: T): string {
      return keys.map((key) => obj[key]).join('-');
    };
  }

  public static makeKey<T>(obj: T, keys: (keyof T)[]): string {
    return keys.map((key) => obj[key]).join('-');
  }

  public static groupAndSumBy<T>(
    items: Array<T>,
    groupByKeys: (keyof T)[],
    sumAttributes: NumericAttribute<T>[]
  ): Map<string, T> {
    const groupKeyMaker = TypeUtils.keyMakerFactory<T>(groupByKeys);

    const groups = groupBy(items, groupKeyMaker);

    const reducedMap = map(groups, (group, idx) => {
      return {
        key: idx,
        value: reduce(group, (accumulator, currentItem) => {
          sumAttributes.forEach((attribute) => {
            const key = Object.keys(attribute)[0];
            accumulator[key] += currentItem[key];
          });
          return accumulator;
        }),
      };
    }).reduce((map, currentItem) => {
      map[currentItem.key] = currentItem.value;
      return map;
    }, new Map<string, T>());

    return reducedMap;
  }
}
