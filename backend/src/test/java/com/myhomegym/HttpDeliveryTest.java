package com.myhomegym;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

/** Compresión, caché y cabeceras de seguridad, contra el servidor de verdad (RNF-1.10, RNF-5.07). */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class HttpDeliveryTest {

    @LocalServerPort
    int port;

    private HttpResponse<byte[]> get(String path) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Accept-Encoding", "gzip").build();
        return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofByteArray());
    }

    private static String header(HttpResponse<?> response, String name) {
        return response.headers().firstValue(name).orElse("");
    }

    @Test
    void theCatalogTravelsCompressed() throws Exception {
        HttpResponse<byte[]> catalog = get("/api/catalog/exercises?lang=es");
        assertThat(header(catalog, "Content-Encoding")).isEqualTo("gzip");
        assertThat(catalog.body().length).isLessThan(150_000); // Sin comprimir son unos 850 KB.
    }

    @Test
    void fingerprintedFilesAreCachedForeverAndApiDataIsNot() throws Exception {
        assertThat(header(get("/assets/prueba-a1b2c3.js"), "Cache-Control"))
                .contains("max-age=31536000").contains("immutable");
        assertThat(header(get("/api/health"), "Cache-Control")).contains("no-store");
    }

    @ParameterizedTest
    @ValueSource(strings = { "/api/health", "/assets/prueba-a1b2c3.js" })
    void everyResponseCarriesTheSecurityHeaders(String path) throws Exception {
        HttpResponse<byte[]> response = get(path);
        String policy = header(response, "Content-Security-Policy");
        assertThat(policy).contains("default-src 'self'", "script-src 'self';", "object-src 'none'",
                "frame-ancestors 'none'", "img-src 'self' data: blob: https://raw.githubusercontent.com;");
        assertThat(header(response, "Referrer-Policy")).isEqualTo("no-referrer");
        assertThat(header(response, "Permissions-Policy")).contains("camera=()", "geolocation=()");
        assertThat(header(response, "X-Frame-Options")).isEqualTo("DENY");
    }
}
