package com.myhomegym.config;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;

import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * BCrypt solo admite 72 bytes, y una contraseña puede tener 128 letras (RN-1.02), que con tildes o eñes
 * ocupan más. Las que no caben se resumen antes con SHA-256; las demás van a BCrypt tal cual, así que las
 * contraseñas ya guardadas siguen valiendo. Ver ADR-0003.
 */
class LongPasswordEncoder implements PasswordEncoder {

    private static final int BCRYPT_MAX_BYTES = 72;
    /** Separa este resumen del SHA-256 corriente de la contraseña, que podría estar en listas filtradas. */
    private static final String PREFIX = "myhomegym:contrasena-larga:";

    private final PasswordEncoder bcrypt;

    LongPasswordEncoder(PasswordEncoder bcrypt) {
        this.bcrypt = bcrypt;
    }

    @Override
    public String encode(CharSequence rawPassword) {
        return bcrypt.encode(fit(rawPassword));
    }

    @Override
    public boolean matches(CharSequence rawPassword, String encodedPassword) {
        return bcrypt.matches(fit(rawPassword), encodedPassword);
    }

    @Override
    public boolean upgradeEncoding(String encodedPassword) {
        return bcrypt.upgradeEncoding(encodedPassword);
    }

    private static CharSequence fit(CharSequence rawPassword) {
        if (rawPassword.toString().getBytes(StandardCharsets.UTF_8).length <= BCRYPT_MAX_BYTES) {
            return rawPassword;
        }
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest((PREFIX + rawPassword).getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
