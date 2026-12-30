package org.infinispan.tutorial.simple.remote.junit5;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.infinispan.client.hotrod.RemoteCache;
import org.infinispan.client.hotrod.RemoteCacheManager;
import org.infinispan.client.hotrod.configuration.ClientIntelligence;
import org.infinispan.client.hotrod.configuration.ConfigurationBuilder;
import org.infinispan.commons.util.OS;
import org.infinispan.commons.util.Version;
import org.infinispan.server.test.api.HotRodTestClientDriver;
import org.infinispan.server.test.core.ContainerInfinispanServerDriver;
import org.infinispan.server.test.core.ServerRunMode;
import org.infinispan.server.test.core.TestSystemPropertyNames;
import org.infinispan.server.test.jupiter.InfinispanServerExtension;
import org.infinispan.server.test.jupiter.InfinispanServerExtensionBuilder;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.RegisterExtension;

/**
 * This test is a JUnit 5 test that uses TestContainers under the hood
 */
public class CachingServiceTest {

   // tag::setup-and-test[]
   @RegisterExtension
   static InfinispanServerExtension infinispanServerExtension = buildExtension();

   static InfinispanServerExtension buildExtension() {
      if (Version.getUnbrandedVersion().contains("SNAPSHOT")) {
         // In our dev branch, we need to build with the latest main branch image.
         return InfinispanServerExtensionBuilder
                 .config()
                 .numServers(1)
                 .runMode(ServerRunMode.CONTAINER)
                 .property(TestSystemPropertyNames.INFINISPAN_TEST_SERVER_BASE_IMAGE_NAME, "quay.io/infinispan/server:16.3")
                 .build();
      }

      return InfinispanServerExtensionBuilder.server();
   }

   private static HotRodTestClientDriver hotrod() {
      var client = infinispanServerExtension.hotrod();
      if (OS.getCurrentOs() == OS.MAC_OS &&
            infinispanServerExtension.getServerDriver() instanceof ContainerInfinispanServerDriver driver) {
         // On macOS the container's private IP is only reachable inside the VM.
         var container = driver.getContainers().get(0).getGenericContainer();
         var builder = new ConfigurationBuilder().clientIntelligence(ClientIntelligence.BASIC);
         builder.addServer().host(container.getHost()).port(container.getMappedPort(11222));
         client.withClientConfiguration(builder);
      }
      return client;
   }

   @Test
   public void testUsingRemoteCacheManager(){
      RemoteCacheManager remoteCacheManager = hotrod().createRemoteCacheManager();

      // Create the CachingService passing the RemoteCacheManager
      CachingService cachingService = new CachingService(remoteCacheManager);

      // Use the service to store a name
      cachingService.storeName("123", "Mickey");

      // Assert values
      assertTrue(cachingService.exists("Mickey"));
      assertFalse(cachingService.exists("Donald"));
   }
   // end::setup-and-test[]

   // tag::test-cache[]
   @Test
   public void testUsingACache(){
      // Grab the cache created in the context of this test
      RemoteCache<String, String> cache = hotrod().create();

      // Put some data in the cache
      cache.put("123", "Mickey");
      cache.put("456", "Donald");

      // Create the CachingService, using the cache created in the cycle of this test
      CachingService cachingService = new CachingService(cache);

      // Assert Values
      assertTrue(cachingService.exists("Mickey"));
      assertTrue(cachingService.exists("Donald"));
      assertFalse(cachingService.exists("Minie"));
   }
   // end::test-cache[]
}
