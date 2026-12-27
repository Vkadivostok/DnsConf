package com.novibe.dns.next_dns;

import com.sun.net.httpserver.HttpServer;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.Assert.*;

public class NextDnsSafetyTest {
    private HttpServer server;
    private String base;
    private final AtomicInteger writes = new AtomicInteger();
    private final AtomicInteger selected = new AtomicInteger();
    private String written;

    @Before public void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", ex -> {
            boolean write = !ex.getRequestMethod().equals("GET");
            if (write) { writes.incrementAndGet(); written = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8); }
            String path = ex.getRequestURI().getPath();
            if (path.equals("/selected")) selected.incrementAndGet();
            String body = write ? "{\"data\":{\"id\":\"test\",\"name\":\"shared.test\",\"content\":\"192.0.2.10\"}}" :
                    path.equals("/rewrites") || path.equals("/denylist") ? "{\"data\":[]}" :
                    "192.0.2.10 " + (path.equals("/selected") ? "selected.test" : "shared.test");
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            ex.sendResponseHeaders(path.equals("/missing") ? 404 : 200, bytes.length);
            try (var out = ex.getResponseBody()) { out.write(bytes); }
        });
        server.start();
        base = "http://127.0.0.1:" + server.getAddress().getPort();
    }

    @After public void stop() { server.stop(0); }

    private String probe(String dryRun, String scenario, String profileMap, boolean brokenBlocks) throws Exception {
        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        var pb = new ProcessBuilder(java, "--enable-preview", "-cp",
                System.getProperty("surefire.test.class.path", System.getProperty("java.class.path")),
                NextDnsSafetyProbe.class.getName(), base, scenario).redirectErrorStream(true);
        var env = pb.environment();
        env.put("DNS", "NEXTDNS"); env.put("CLIENT_ID", "45842f"); env.put("AUTH_SECRET", "test-only");
        env.put("REDIRECT", base + "/shared"); env.put("BLOCK", brokenBlocks ? base + "/missing" : "");
        env.remove("EXCLUDE_REDIRECT");
        if (dryRun == null) env.remove("NEXTDNS_DRY_RUN"); else env.put("NEXTDNS_DRY_RUN", dryRun);
        if (profileMap == null) env.remove("NEXTDNS_REDIRECT_BY_PROFILE");
        else env.put("NEXTDNS_REDIRECT_BY_PROFILE", profileMap.replace("BASE", base));
        var p = pb.start();
        String output = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        assertEquals(output, 0, p.waitFor());
        return output;
    }

    @Test public void defaultModeDoesNotWrite() throws Exception {
        probe(null, "runner", null, false);
        assertEquals(0, writes.get());
    }

    @Test public void explicitDryRunDoesNotWrite() throws Exception {
        probe("true", "runner", null, false);
        assertEquals(0, writes.get());
    }

    @Test public void invalidModeCannotEnableWrites() throws Exception {
        assertTrue(probe("flase", "runner", null, false).contains("STOPPED_SAFELY"));
        assertEquals(0, writes.get());
    }

    @Test public void applyPathWorksAgainstLocalApiOnly() throws Exception {
        assertFalse(probe("false", "runner", null, false).contains("STOPPED_SAFELY"));
        assertEquals(1, writes.get());
        assertTrue(written.contains("shared.test"));
    }

    @Test public void clientBlocksPostInDefaultMode() throws Exception {
        assertTrue(probe(null, "post", null, false).contains("STOPPED_SAFELY"));
        assertEquals(0, writes.get());
    }

    @Test public void clientBlocksDeleteInReadOnlyMode() throws Exception {
        assertTrue(probe("true", "delete", null, false).contains("STOPPED_SAFELY"));
        assertEquals(0, writes.get());
    }

    @Test public void profileUsesItsOwnSource() throws Exception {
        assertFalse(probe("false", "runner", "{\"45842f\":[\"BASE/selected\"],\"d224ac\":[\"BASE/other\"]}", false).contains("STOPPED_SAFELY"));
        assertEquals(1, selected.get());
        assertEquals(1, writes.get());
        assertTrue(written.contains("selected.test"));
    }

    @Test public void unknownMappedProfileStopsBeforeWrites() throws Exception {
        assertTrue(probe("false", "runner", "{\"d224ac\":[\"BASE/other\"]}", false).contains("STOPPED_SAFELY"));
        assertEquals(0, writes.get());
    }

    @Test public void malformedMapCannotFallBackToSharedSources() throws Exception {
        assertTrue(probe("false", "runner", "not-json", false).contains("STOPPED_SAFELY"));
        assertEquals(0, writes.get());
    }

    @Test public void emptyMappedListCannotFallBackToSharedSources() throws Exception {
        assertTrue(probe("false", "runner", "{\"45842f\":[]}", false).contains("STOPPED_SAFELY"));
        assertEquals(0, writes.get());
    }

    @Test public void failedBlockPreflightPreventsRewriteWrites() throws Exception {
        assertTrue(probe("false", "runner", null, true).contains("STOPPED_SAFELY"));
        assertEquals(0, writes.get());
    }
}
