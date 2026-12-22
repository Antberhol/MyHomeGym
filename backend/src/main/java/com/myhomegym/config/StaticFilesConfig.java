package com.myhomegym.config;

import java.time.Duration;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Vite pone una huella del contenido en el nombre de cada fichero de {@code /assets}: si cambia el fichero,
 * cambia el nombre. El navegador puede guardarlos para siempre. El resto ({@code index.html}, {@code sw.js})
 * se pide cada vez, y es lo que hace que una versión nueva se vea al momento.
 */
@Configuration
class StaticFilesConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/assets/**")
                .addResourceLocations("classpath:/static/assets/")
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
    }
}
