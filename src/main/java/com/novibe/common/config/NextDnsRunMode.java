package com.novibe.common.config;

import com.novibe.common.exception.ProcessException;

/** Writes require an explicit false value; missing or misspelled flags never enable them. */
public final class NextDnsRunMode {
    private NextDnsRunMode() { }

    public static boolean isReadOnly() {
        String value = System.getenv("NEXTDNS_DRY_RUN");
        if (value == null || value.isBlank() || "true".equalsIgnoreCase(value.strip())) return true;
        if ("false".equalsIgnoreCase(value.strip())) return false;
        throw new ProcessException("NEXTDNS_DRY_RUN must be true or false; no changes made.");
    }
}
