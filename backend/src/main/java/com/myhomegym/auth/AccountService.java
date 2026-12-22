package com.myhomegym.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.myhomegym.auth.AuthDtos.PasswordChange;
import com.myhomegym.backup.BackupService;
import com.myhomegym.common.ApiException;

/**
 * Cambiar la contraseña y borrar la cuenta. Las dos piden la contraseña actual aunque la sesión esté abierta:
 * así no basta con coger un móvil desbloqueado (RN-1.15).
 */
@Service
public class AccountService {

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
        user.invalidateAccessTokens();
        // Se borran en vez de revocarse: usar uno revocado cierra todas las sesiones (RN-1.07), y el primer
        // dispositivo antiguo que intentara renovar cerraría también la que se abre aquí.
        refreshTokens.deleteAllOfUser(userId);
        return authService.startSession(user);
    }

    /** Borra la cuenta con todos sus datos y sesiones, en una sola transacción (RN-1.17). */
    @Transactional
    public void deleteAccount(Long userId, String password) {
        UserAccount user = confirmIdentity(userId, password);
        data.clearAll(userId);
        refreshTokens.deleteAllOfUser(userId);
        users.delete(user);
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
