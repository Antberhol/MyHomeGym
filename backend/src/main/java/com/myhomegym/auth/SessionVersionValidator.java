package com.myhomegym.auth;

import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/**
 * Rechaza un JWT bien firmado y sin caducar si su cuenta ya no existe o ha cerrado todas sus sesiones después
 * de emitirlo. Sin esto, cambiar la contraseña tardaría hasta 15 minutos en echar a un intruso. Ver ADR-0006.
 */
@Component
class SessionVersionValidator implements OAuth2TokenValidator<Jwt> {

    static final String CLAIM = "sv";

    private static final OAuth2TokenValidatorResult CLOSED = OAuth2TokenValidatorResult.failure(
            new OAuth2Error(OAuth2ErrorCodes.INVALID_TOKEN, "La sesión se ha cerrado", null));

    private final UserAccountRepository users;

    SessionVersionValidator(UserAccountRepository users) {
        this.users = users;
    }

    @Override
    public OAuth2TokenValidatorResult validate(Jwt jwt) {
        // Los JWT emitidos por versiones anteriores no llevan el dato: son de la versión 0.
        int version = jwt.getClaim(CLAIM) instanceof Number number ? number.intValue() : 0;
        return users.findSessionVersion(Long.valueOf(jwt.getSubject()))
                .filter(current -> current == version)
                .map(current -> OAuth2TokenValidatorResult.success())
                .orElse(CLOSED);
    }
}
