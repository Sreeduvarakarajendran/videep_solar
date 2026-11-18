const Module = require('module');
globalThis.require = require;
const orig = Module._load;
Module._load = function(request, parent, isMain) {
  if (request === '@grpc/proto-loader') {
    return { 
      loadSync: () => ({}), 
      fromJSON: () => ({}) 
    };
  }
  if (request === '@grpc/grpc-js' || (typeof request === 'string' && request.includes('@grpc/grpc-js'))) {
    const dummyStream = {
      on: function() { return this; },
      write: function() { return true; },
      end: function() {},
      cancel: function() {},
    };
    const dummyClient = class {
      constructor() {
        return new Proxy(this, {
          get: (target, prop) => {
            if (prop in target) return target[prop];
            return () => dummyStream;
          },
        });
      }
      close() {}
    };
    return {
      credentials: { createInsecure: () => ({}), createSsl: () => ({}) },
      Metadata: class {
        constructor() { this._m = {}; }
        set(k, v) { this._m[k] = v; }
        get(k) { return this._m[k] || []; }
        clone() { return new (this.constructor)(); }
      },
      loadPackageDefinition: () => ({
        google: {
          firestore: {
            v1: {
              Firestore: dummyClient,
            },
          },
        },
      }),
      Client: dummyClient,
      status: { OK: 0 },
    };
  }
  if (request === 'firebase/storage' || request === '@firebase/storage') {
    return {
      getStorage: () => ({}),
      connectStorageEmulator: () => {},
      ref: () => ({}),
      uploadBytes: async () => ({}),
      getDownloadURL: async () => 'https://mock.storage/url',
    };
  }
  if (request === 'firebase/functions' || request === '@firebase/functions') {
    return {
      getFunctions: () => ({}),
      connectFunctionsEmulator: () => {},
      httpsCallable: () => async () => ({ data: {} }),
    };
  }
  return orig.apply(this, arguments);
};
