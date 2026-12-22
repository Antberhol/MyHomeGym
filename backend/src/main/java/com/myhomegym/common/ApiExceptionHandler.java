package com.myhomegym.common;

import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;

/**
 * Respuestas de error homogéneas: {@code {"error": "texto", "code": "CODIGO"}}. El cliente muestra el
 * mensaje traducido que corresponde al código; nunca el texto técnico.
 */
@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(NotFoundException.class)
    ResponseEntity<Map<String, String>> notFound(NotFoundException ex) {
        return error(HttpStatus.NOT_FOUND, "NOT_FOUND", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, String>> invalid(MethodArgumentNotValidException ex) {
        String detail = ex.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + ": " + f.getDefaultMessage())
                .collect(Collectors.joining("; "));
        return error(HttpStatus.BAD_REQUEST, "VALIDATION", detail.isBlank() ? "Datos no válidos" : detail);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<Map<String, String>> constraint(ConstraintViolationException ex) {
        // Se compone aquí: el mensaje de Hibernate incluye nombres de clases internas.
        String detail = ex.getConstraintViolations().stream()
                .map(v -> v.getPropertyPath() + ": " + v.getMessage())
                .collect(Collectors.joining("; "));
        return error(HttpStatus.BAD_REQUEST, "VALIDATION", detail);
    }

    /** Listas con elementos no válidos, parámetros de otro tipo y valores que la base de datos no admite. */
    @ExceptionHandler({ HandlerMethodValidationException.class, TypeMismatchException.class,
            DataIntegrityViolationException.class })
    ResponseEntity<Map<String, String>> notStorable(Exception ex) {
        log.debug("Datos rechazados", ex);
        return error(HttpStatus.BAD_REQUEST, "VALIDATION", "Datos no válidos");
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Map<String, String>> unreadable(HttpMessageNotReadableException ex) {
        return error(HttpStatus.BAD_REQUEST, "BAD_JSON", "El cuerpo de la petición no es JSON válido");
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, String>> status(ResponseStatusException ex) {
        HttpStatus status = HttpStatus.valueOf(ex.getStatusCode().value());
        String code = ex instanceof ApiException api ? api.getCode() : status.name();
        return error(status, code, ex.getReason());
    }

    /**
     * Lo demás: errores del propio framework (ruta o método que no existen...) y fallos de programación.
     * El detalle de un fallo inesperado queda en el registro del servidor y no sale en la respuesta.
     */
    @ExceptionHandler(Exception.class)
    ResponseEntity<Map<String, String>> other(Exception ex, HttpServletRequest request) throws Exception {
        // Un fichero de la web que no existe, o un móvil que corta la conexión: lo resuelve Spring como siempre.
        if (!request.getRequestURI().startsWith("/api/") || ex instanceof AsyncRequestNotUsableException) {
            throw ex;
        }
        if (ex instanceof ErrorResponse framework) {
            HttpStatusCode status = framework.getStatusCode();
            HttpHeaders headers = framework.getHeaders();
            return ResponseEntity.status(status).headers(headers).body(body(HttpStatus.valueOf(status.value()), null, null));
        }
        // Lo que Hibernate valida al confirmar la transacción llega envuelto en una TransactionSystemException.
        if (NestedExceptionUtils.getRootCause(ex) instanceof ConstraintViolationException violation) {
            return constraint(violation);
        }
        log.error("Error inesperado en {} {}", request.getMethod(), request.getRequestURI(), ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Error interno del servidor");
    }

    private static ResponseEntity<Map<String, String>> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(body(status, code, message));
    }

    private static Map<String, String> body(HttpStatus status, String code, String message) {
        return Map.of("error", message == null ? status.getReasonPhrase() : message,
                "code", code == null ? status.name() : code);
    }
}
