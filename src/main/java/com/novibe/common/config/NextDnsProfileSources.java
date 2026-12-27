package com.novibe.common.config;

import com.google.gson.JsonParser;
import com.novibe.common.exception.ProcessException;
import com.novibe.common.util.EnvParser;

import java.util.ArrayList;
import java.util.List;

public final class NextDnsProfileSources {
    private NextDnsProfileSources() { }

    public static List<String> redirects(String profileId, String sharedSources) {
        String mapping = System.getenv("NEXTDNS_REDIRECT_BY_PROFILE");
        if (mapping == null || mapping.isBlank()) return EnvParser.parse(sharedSources);
        try {
            var root = JsonParser.parseString(mapping).getAsJsonObject();
            var entry = root.get(profileId);
            if (entry == null || !entry.isJsonArray() || entry.getAsJsonArray().isEmpty()) {
                throw new IllegalArgumentException();
            }
            List<String> urls = new ArrayList<>();
            for (var url : entry.getAsJsonArray()) {
                if (!url.isJsonPrimitive() || !url.getAsJsonPrimitive().isString() || url.getAsString().isBlank()) {
                    throw new IllegalArgumentException();
                }
                urls.add(url.getAsString().strip());
            }
            return List.copyOf(urls);
        } catch (RuntimeException invalid) {
            throw new ProcessException("NEXTDNS_REDIRECT_BY_PROFILE must contain a nonempty source array for each configured profile; no changes made.");
        }
    }
}
