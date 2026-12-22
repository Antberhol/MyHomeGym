package com.myhomegym.auth;

import java.security.SecureRandom;
import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.myhomegym.auth.AuthDtos.PasswordChange;
import com.myhomegym.backup.BackupService;
import com.myhomegym.common.ApiException;

/**
 * Cambiar la contraseña, cerrar las demás sesiones y borrar la cuenta. Las tres piden la contraseña actual
 * aunque la sesión esté abierta: así no basta con coger un móvil desbloqueado (RN-1.15). Restablecerla no la
 * pide, y por eso no se puede hacer por HTTP: solo desde el ordenador del servidor ({@link PasswordResetCommand}).
 */
@Service
public class AccountService {

    /** Sin las letras y los números que se confunden al copiarlos a mano: i, l, o, 0 y 1. */
    private static final String READABLE = "abcdefghjkmnpqrstuvwxyz23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserAccountRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptLimiter limiter;
    private final AuthService authService;
    private final BackupService data;

    public AccountService(UserAccountRepository users, RefreshTokenRepository refreshTokens,
            PasswordEncoder passwordEncoder, LoginAttemptLimiter limiter, AuthService authService, BackupService data) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.limiter = limiter;
        this.authService = authService;
        this.data = data;
    }

    /** Guarda la contraseña nueva, cierra todas las sesiones y abre otra para quien la ha cambiado (RN-1.16). */
    @Transactional
    public AuthService.Session changePassword(Long userId, PasswordChange change) {
        UserAccount user = confirmIdentity(userId, change.currentPassword());
        user.setPasswordHash(passwordEncoder.encode(change.newPassword()));
        closeEverySession(user);
        return authService.startSession(user);
    }

    /** Cierra todas las sesiones y abre otra para quien lo ha pedido (RN-1.18). */
    @Transactional
    public AuthService.Session signOutOthers(Long userId, String password) {
        UserAccount user = confirmIdentity(userId, password);
        closeEverySession(user);
        return authService.startSession(user);
    }

    /** Pone una contraseña al azar, cierra todas las sesiones y la devuelve. Vacío si no existe la cuenta (RN-1.19). */
    @Transactional
    public Optional<String> resetPassword(String username) {
        return users.findByUsernameIgnoreCase(username).map(user -> {
            String password = randomPassword();
            user.setPasswordHash(passwordEncoder.encode(password));
            closeEverySession(user);
            return password;
        });
    }

    @Transactional(readOnly = true)
    public List<String> usernames() {
        return users.findAll().stream().map(UserAccount::getUsername).sorted(String.CASE_INSENSITIVE_ORDER).toList();
    }

    /** Borra la cuenta con todos sus datos y sesiones, en una sola transacción (RN-1.17). */
    @Transactional
    public void deleteAccount(Long userId, String password) {
        UserAccount user = confirmIdentity(userId, password);
        data.clearAll(userId);
        refreshTokens.deleteAllOfUser(userId);
        users.delete(user);
    }

    private void closeEverySession(UserAccount user) {
        user.invalidateAccessTokens();
        // Se borran en vez de revocarse: usar uno revocado cierra todas las sesiones (RN-1.07), y el primer
        // dispositivo antiguo que intentara renovar cerraría también la que se abra después.
        refreshTokens.deleteAllOfUser(user.getId());
    }

    /** Cuatro grupos de cuatro caracteres, unos 79 bits: imposible de adivinar y fácil de copiar a mano. */
    private static String randomPassword() {
        StringBuilder password = new StringBuilder();
        for (int i = 0; i < 16; i++) {
            if (i > 0 && i % 4 == 0) {
                password.append('-');
            }
            password.append(READABLE.charAt(RANDOM.nextInt(READABLE.length())));
        }
        return password.toString();
    }

    /** Los fallos cuentan igual que al iniciar sesión: tras cinco seguidos, la cuenta se bloquea (RN-1.03). */
    private UserAccount confirmIdentity(Long userId, String password) {
        UserAccount user = users.findById(userId).orElseThrow(
                () -> new ApiException(HttpStatus.UNAUTHORIZED, "SESSION_EXPIRED", "La cuenta ya no existe"));
        limiter.checkNotLocked(user.getUsername());
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            limiter.recordFailure(user.getUsername());
            // 403 y no 401: la sesión es válida, y un 401 haría que la app intentase renovarla.
            throw new ApiException(HttpStatus.FORBIDDEN, "WRONG_PASSWORD", "La contraseña no es correcta");
        }
        limiter.recordSuccess(user.getUsername());
        return user;
    }
}
