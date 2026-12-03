'use strict';

const ispn = require('infinispan');

const host = process.env.ISPN_HOST || '127.0.0.1';
const port = parseInt(process.env.ISPN_PORT || '11222');
const password = process.env.ISPN_PASSWORD || 'password';

// On Mac and Windows, Docker/Podman containers run in a VM.
// Topology updates return the container-internal IP which is
// unreachable from the host, so we disable them.
const needsBasicIntelligence = process.platform === 'darwin' || process.platform === 'win32';

const CACHES = {
  test: '<distributed-cache statistics="true"><encoding media-type="application/x-protostream"/></distributed-cache>',
  textCache: '<distributed-cache statistics="true"><encoding><key media-type="text/plain"/><value media-type="text/plain"/></encoding></distributed-cache>',
  protoStreamCache: '<distributed-cache statistics="true"><encoding><key media-type="text/plain"/><value media-type="application/x-protostream"/></encoding></distributed-cache>'
};

/**
 * Returns connection options with authentication and platform-aware topology settings.
 * @param {Object} [extra] Additional options to merge.
 * @returns {Object} Connection options.
 */
function connectionOpts(extra) {
  var opts = {
    authentication: {
      enabled: true,
      saslMechanism: 'SCRAM-SHA-256',
      userName: 'admin',
      password
    }
  };
  if (needsBasicIntelligence) {
    opts.topologyUpdates = false;
  }
  return Object.assign(opts, extra);
}

/**
 * Connect to Infinispan and ensure the shared caches exist.
 * Returns the connected client. The caller is responsible for disconnecting.
 * @param {Object} [opts] Extra options to merge (e.g. cacheName, dataFormat).
 * @returns {Promise<Object>} Connected Infinispan client.
 */
async function setup(opts) {
  var adminClient = await ispn.client({port, host}, connectionOpts());

  for (const [name, config] of Object.entries(CACHES)) {
    await adminClient.admin.getOrCreateCache(name, config);
  }

  await adminClient.disconnect();

  if (opts) {
    return ispn.client({port, host}, connectionOpts(opts));
  }

  return ispn.client({port, host}, connectionOpts());
}

module.exports = { setup, host, port, password, connectionOpts };
