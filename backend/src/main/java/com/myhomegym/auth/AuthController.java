package com.myhomegym.auth;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.myhomegym.auth.AuthDtos.AuthResponse;
import com.myhomegym.auth.AuthDtos.LoginRequest;
import com.myhomegym.auth.AuthDtos.PasswordChange;
import com.myhomegym.auth.AuthDtos.PasswordConfirmation;
import com.myhomegym.auth.AuthDtos.RegisterRequest;
import com.myhomegym.auth.AuthDtos.UserDto;
import com.myhomegym.common.CurrentUser;
import com.myhomegym.config.AppProperties;

import jakarta.validation.Valid;

/**
 * El token de acceso (JWT, corto) va en el cuerpo y el cliente lo guarda en memoria.
 * El token de refresco (largo) va en una cookie HttpOnly que JavaScript no puede leer.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    static final String REFRESH_COOKIE = "mhg_refresh";

    private final AuthService authService;
    private final AccountService accountService;
    private final AppProperties props;

    public AuthController(AuthService authService, AccountService accountService, AppProperties props) {
        this.authService = authService;
        this.accountService = accountService;
        this.props = props;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return withCookie(HttpStatus.CREATED, authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return withCookie(HttpStatus.OK, authService.login(request));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String token) {
        return withCookie(HttpStatus.OK, authService.refresh(token));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String token) {
        authService.logout(token);
        return withoutCookie();
    }

    /** Cambia la contraseña. Cierra todas las sesiones de la cuenta y devuelve una nueva para este dispositivo. */
    @PutMapping("/password")
    public ResponseEntity<AuthResponse> changePassword(@Valid @RequestBody PasswordChange request,
            @AuthenticationPrincipal Jwt jwt) {
        return withCookie(HttpStatus.OK, accountService.changePassword(CurrentUser.id(jwt), request));
    }

    /** Cierra la sesión en los demás dispositivos y devuelve una nueva para este. */
    @PostMapping("/logout-others")
    public ResponseEntity<AuthResponse> logoutOthers(@Valid @RequestBody PasswordConfirmation request,
            @AuthenticationPrincipal Jwt jwt) {
        return withCookie(HttpStatus.OK, accountService.signOutOthers(CurrentUser.id(jwt), request.password()));
    }

    /** Borra la cuenta y todos sus datos. Es un POST porque algunos proxies descartan el cuerpo de un DELETE. */
    @PostMapping("/delete-account")
    public ResponseEntity<Void> deleteAccount(@Valid @RequestBody PasswordConfirmation request,
            @AuthenticationPrincipal Jwt jwt) {
        accountService.deleteAccount(CurrentUser.id(jwt), request.password());
        return withoutCookie();
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal Jwt jwt) {
        return authService.me(CurrentUser.id(jwt));
    }

    private ResponseEntity<AuthResponse> withCookie(HttpStatus status, AuthService.Session session) {
        ResponseCookie cookie = cookie(session.refreshToken(), authService.refreshTtl().toSeconds());
        return ResponseEntity.status(status).header(HttpHeaders.SET_COOKIE, cookie.toString()).body(session.response());
    }

    private ResponseEntity<Void> withoutCookie() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie("", 0).toString()).build();
    }

    private ResponseCookie cookie(String value, long maxAgeSeconds) {
        return ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(props.cookies() != null && props.cookies().secure())
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(maxAgeSeconds)
                .build();
    }
}
