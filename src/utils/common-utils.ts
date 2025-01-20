/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'crypto';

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

   static decodeEmailBody = (body: string): string => {
    try {
      
      const base64 = body.replace(/-/g, '+').replace(/_/g, '/')
      const padding = '='.repeat((4 - (base64.length % 4)) % 4)
      return atob(base64 + padding);

    } catch (error) {
      console.error('Error decoding email body:', error)
      return body // Return original body if decoding fails
    }
  }

  static selectRandomFromArray(length:number) {
    return Math.floor(Math.random() * length)
  }

  static encryptString(data: string, encryptionKey: string): string {
    try {
      const key = Buffer.from(encryptionKey.padEnd(32).slice(0, 32));
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
      
      let encrypted = cipher.update(data, 'utf8', 'base64');
      encrypted += cipher.final('base64');
      
      return iv.toString('base64') + ':' + encrypted;
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  static decryptString(encryptedData: string, encryptionKey: string): string {
    try {
      const [ivString, encrypted] = encryptedData.split(':');
      const key = Buffer.from(encryptionKey.padEnd(32).slice(0, 32));
      const iv = Buffer.from(ivString, 'base64');
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
      
      let decrypted = decipher.update(encrypted, 'base64', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt data');
    }
  }
}
