/** Commit the credential before sending it. IndexedDB serializes writes across tabs. */
export function deviceCredential(studentId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const random = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
    const open = indexedDB.open('liyun-account', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('device-credentials');
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error('Device credential storage is blocked'));
    open.onsuccess = () => {
      const db = open.result;
      try {
        const transaction = db.transaction('device-credentials', 'readwrite');
        const credentials = transaction.objectStore('device-credentials');
        const lookup = credentials.get(studentId);
        let credential: string;
        lookup.onsuccess = () => {
          credential = lookup.result ?? random;
          if (lookup.result === undefined) credentials.add(credential, studentId);
        };
        transaction.oncomplete = () => resolve(credential);
        transaction.onabort = () => reject(transaction.error);
      } catch (error) {
        reject(error);
      } finally {
        // Pending work can finish, and no open connection can block a later upgrade.
        db.close();
      }
    };
  });
}
