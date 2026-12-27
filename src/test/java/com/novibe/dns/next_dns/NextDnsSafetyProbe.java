package com.novibe.dns.next_dns;

import com.google.gson.Gson;
import com.novibe.App;
import com.novibe.common.base_structures.DnsProfile;
import com.novibe.common.data_sources.HostsBlockListsLoader;
import com.novibe.common.data_sources.HostsOverrideListsLoader;
import com.novibe.common.data_sources.ExcludeRedirectSettingsLoader;
import com.novibe.common.service.ExcludeRedirectCheckService;
import com.novibe.dns.next_dns.http.NextDnsDenyClient;
import com.novibe.dns.next_dns.http.NextDnsRewriteClient;
import com.novibe.dns.next_dns.http.dto.request.CreateRewriteDto;
import com.novibe.dns.next_dns.service.NextDnsDenyService;
import com.novibe.dns.next_dns.service.NextDnsRewriteService;

import java.net.http.HttpClient;
import org.springframework.context.support.GenericApplicationContext;

/** Runs in an isolated process so environment variables are real and never patched by reflection. */
public class NextDnsSafetyProbe {
    public static void main(String[] args) {
        var context = new GenericApplicationContext();
        context.registerBean(Gson.class, Gson::new);
        context.refresh();
        App.commonContext = context;
        var profile = DnsProfile.builder().dnsProvider("NEXTDNS").clientId("45842f").authSecret("test-only").number(1).build();
        var rewrites = new NextDnsRewriteClient() { @Override protected String apiUrl() { return args[0]; } };
        var denies = new NextDnsDenyClient() { @Override protected String apiUrl() { return args[0]; } };
        rewrites.setDnsProfile(profile); denies.setDnsProfile(profile);
        rewrites.setHttpClient(HttpClient.newHttpClient()); denies.setHttpClient(HttpClient.newHttpClient());
        rewrites.setJsonMapper(new Gson()); denies.setJsonMapper(new Gson());
        try {
            if (args[1].equals("post")) rewrites.saveRewrite(new CreateRewriteDto("example.test", "192.0.2.10"));
            else if (args[1].equals("delete")) rewrites.deleteRewriteById("test");
            else {
                var runner = new NextDnsTaskRunner(new NextDnsRewriteService(rewrites,
                        new ExcludeRedirectCheckService(new ExcludeRedirectSettingsLoader())), new NextDnsDenyService(denies));
                var overrides = new HostsOverrideListsLoader(); overrides.setClient(HttpClient.newHttpClient());
                var blocks = new HostsBlockListsLoader(); blocks.setClient(HttpClient.newHttpClient());
                runner.setDnsProfile(profile); runner.setOverrideListsLoader(overrides); runner.setBlockListsLoader(blocks);
                runner.run();
            }
        } catch (Exception e) {
            System.out.println("STOPPED_SAFELY: " + e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }
}
