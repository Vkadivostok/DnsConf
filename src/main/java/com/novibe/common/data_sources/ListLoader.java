package com.novibe.common.data_sources;

import com.novibe.common.base_structures.HostsLine;
import com.novibe.common.exception.ProcessException;
import com.novibe.common.util.DataParser;
import com.novibe.common.util.Log;
import lombok.Cleanup;
import lombok.Setter;
import lombok.SneakyThrows;
import org.springframework.beans.factory.annotation.Autowired;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.StructuredTaskScope;
import java.util.function.Predicate;
import java.util.stream.Collectors;

@Setter(onMethod_ = @Autowired)
public abstract class ListLoader<T> {

    private HttpClient client;

    protected abstract T toObject(HostsLine hostsLine);

    protected abstract String listType();

    protected abstract Predicate<HostsLine> filterRelatedLines();

    @SneakyThrows
    @SuppressWarnings("preview")
    public List<T> fetchWebsites(List<String> urls) {
        @Cleanup var scope = StructuredTaskScope.open();
        List<StructuredTaskScope.Subtask<String>> requests = new ArrayList<>();
        urls.stream()
                .map(url -> scope.fork(() -> fetchList(url)))
                .forEach(requests::add);
        scope.join();
        return requests.stream()
                .map(StructuredTaskScope.Subtask::get)
                .flatMap(DataParser::splitByEol)
                .map(String::strip)
                .parallel()
                .filter(line -> !line.isBlank())
                .filter(line -> !DataParser.isComment(line))
                .map(String::toLowerCase)
                .map(DataParser::parseHostsLine)
                .filter(Objects::nonNull)
                .filter(filterRelatedLines())
                .distinct()
                .map(this::toObject)
                .collect(Collectors.toCollection(ArrayList::new));
    }

    @SneakyThrows
    private String fetchList(String url) {
        Log.io("Loading %s list from url: %s".formatted(listType(), url));
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(20))
                .GET()
                .build();
        for (int attempt = 1; attempt <= 4; attempt++) {
            try {
                var response = client.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                int code = response.statusCode();
                if (code >= 200 && code < 300) {
                    String body = response.body();
                    if (body.isBlank()) {
                        throw new ProcessException("Empty " + listType() + " source; refusing to use an incomplete list.");
                    }
                    if (response.headers().firstValue("Content-Type").orElse("").toLowerCase(java.util.Locale.ROOT).contains("text/html")
                            || body.stripLeading().startsWith("<")) {
                        throw new ProcessException("HTML received instead of a " + listType() + " list; no changes made.");
                    }
                    return body;
                }
                if (attempt == 4 || !(code == 408 || code == 429 || code == 500 || code == 502 || code == 503 || code == 504)) {
                    throw new ProcessException("Could not load " + listType() + " source: HTTP " + code + " (attempt " + attempt + ")");
                }
                Log.common("Temporary " + listType() + " source failure: HTTP " + code + "; retry " + attempt + "/3");
                pause(retryDelay(response, attempt));
            } catch (IOException unavailable) {
                if (attempt == 4) {
                    throw new ProcessException("Could not load " + listType() + " source after 4 attempts: " + unavailable.getClass().getSimpleName());
                }
                Log.common("Temporary " + listType() + " source network failure; retry " + attempt + "/3");
                pause(500L << (attempt - 1));
            } catch (InterruptedException cancelled) {
                Thread.currentThread().interrupt();
                throw cancelled;
            }
        }
        throw new IllegalStateException("Source retry loop exhausted");
    }

    private static long retryDelay(HttpResponse<?> response, int attempt) {
        String value = response.headers().firstValue("Retry-After").orElse("");
        try {
            return Math.max(0, Math.min(60, Long.parseLong(value))) * 1000;
        } catch (NumberFormatException notSeconds) {
            try {
                long delay = Duration.between(Instant.now(), ZonedDateTime.parse(value, DateTimeFormatter.RFC_1123_DATE_TIME).toInstant()).toMillis();
                return Math.max(0, Math.min(60_000, delay));
            } catch (RuntimeException invalidDate) {
                return 500L << (attempt - 1);
            }
        }
    }

    private static void pause(long millis) throws InterruptedException {
        try {
            if (millis > 0) Thread.sleep(millis);
        } catch (InterruptedException cancelled) {
            Thread.currentThread().interrupt();
            throw cancelled;
        }
    }

}
