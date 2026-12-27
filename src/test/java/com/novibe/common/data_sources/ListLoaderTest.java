package com.novibe.common.data_sources;

import com.sun.net.httpserver.HttpServer;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

import java.net.InetSocketAddress;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.Assert.*;

public class ListLoaderTest {
    private HttpServer server;
    private final AtomicInteger calls = new AtomicInteger();
    private HostsOverrideListsLoader loader;

    @Before public void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.start();
        loader = new HostsOverrideListsLoader();
        loader.setClient(HttpClient.newHttpClient());
    }

    @After public void stop() { server.stop(0); }

    private String source(int failures, int status, String body) {
        server.createContext("/hosts", exchange -> {
            int code = calls.incrementAndGet() <= failures ? status : 200;
            exchange.getResponseHeaders().set("Retry-After", "0");
            byte[] bytes = (code == 200 ? body : "temporarily unavailable").getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(code, bytes.length);
            try (var out = exchange.getResponseBody()) { out.write(bytes); }
        });
        return "http://127.0.0.1:" + server.getAddress().getPort() + "/hosts";
    }

    @Test public void retries503AndReturnsCompleteList() {
        var rows = loader.fetchWebsites(List.of(source(2, 503, "192.0.2.10\texample.test # comment\r\n")));
        assertEquals(3, calls.get());
        assertEquals(List.of(new HostsOverrideListsLoader.BypassRoute("192.0.2.10", "example.test")), rows);
    }

    @Test public void retriesRateLimit() {
        assertEquals(1, loader.fetchWebsites(List.of(source(1, 429, "192.0.2.10 example.test"))).size());
        assertEquals(2, calls.get());
    }

    @Test public void stopsAfterFourTransientFailures() {
        assertThrows(Exception.class, () -> loader.fetchWebsites(List.of(source(99, 503, "unused"))));
        assertEquals(4, calls.get());
    }

    @Test public void doesNotRetry404() {
        assertThrows(Exception.class, () -> loader.fetchWebsites(List.of(source(99, 404, "unused"))));
        assertEquals(1, calls.get());
    }

    @Test public void refusesEmpty200Response() {
        assertThrows(Exception.class, () -> loader.fetchWebsites(List.of(source(0, 200, " \n"))));
        assertEquals(1, calls.get());
    }

    @Test public void refusesHtmlEvenWhenItContainsAHostsLine() {
        assertThrows(Exception.class, () -> loader.fetchWebsites(List.of(source(0, 200,
                "<html>error</html>\n192.0.2.10 example.test\n"))));
    }

    @Test public void aFailedSourceNeverReturnsTheOtherSourcesPartialResult() {
        String good = source(0, 200, "192.0.2.10 example.test");
        assertThrows(Exception.class, () -> loader.fetchWebsites(List.of(good, good.replace("/hosts", "/missing"))));
    }
}
