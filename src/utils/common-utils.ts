/* eslint-disable @typescript-eslint/no-explicit-any */
export class CommonUtils {
  static toCamelCase<T>(obj: any): T {
    if (Array.isArray(obj)) {
      return obj.map(v => CommonUtils.toCamelCase<any>(v)) as any;
    } else if (obj !== null && obj.constructor === Object) {
      return Object.keys(obj).reduce(
        (result, key) => ({
          ...result,
          [CommonUtils.toCamelCaseString(key)]: CommonUtils.toCamelCase<any>(obj[key]),
        }),
        {},
      ) as T;
    }
    return obj as T;
  }

  static toCamelCaseString(str: string): string {
    return str.replace(/([-_][a-z])/g, group =>
      group.toUpperCase().replace('-', '').replace('_', '')
    );
  }

  static addUserOrganizationId<T extends { baseColumn?: { userOrganizationId?: number } }>(
    entity: T,
    userOrganizationId: number
): T {
    return {
        ...entity,
        baseColumn: {
            ...entity.baseColumn,
            userOrganizationId
        }
    };
}
}