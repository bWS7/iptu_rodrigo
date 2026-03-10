// =================================================================
// security.js — Middleware e utilitários de segurança
// Correções aplicadas:
//   • VULN-02: hashing de senha com bcrypt antes de persistir
//   • VULN-03: sanitização de entrada com validator antes de salvar
//              + headers de segurança HTTP com helmet
// =================================================================

const bcrypt   = require('bcrypt');
const validator = require('validator');
const helmet   = require('helmet');

// ----------------------------------------------------------------
// VULN-02 — Hashing de senhas
// ----------------------------------------------------------------
const SALT_ROUNDS = 12;

/**
 * Gera hash bcrypt de uma senha em texto simples.
 * NUNCA armazene a senha original; armazene apenas este hash.
 */
async function hashPassword(plaintext) {
    if (!plaintext || plaintext.length < 8) {
        throw new Error('A senha deve ter no mínimo 8 caracteres.');
    }
    return bcrypt.hash(plaintext, SALT_ROUNDS);
}

/**
 * Compara senha informada com o hash armazenado no banco.
 */
async function verifyPassword(plaintext, hash) {
    return bcrypt.compare(plaintext, hash);
}

// ----------------------------------------------------------------
// VULN-03 — Sanitização de entrada (comentários)
// ----------------------------------------------------------------

/**
 * Sanitiza o texto de um comentário antes de persistir no banco.
 * Remove tags HTML, escapa caracteres perigosos e limita tamanho.
 */
function sanitizeComment(text) {
    if (typeof text !== 'string') {
        throw new Error('O comentário deve ser uma string.');
    }

    // Remove qualquer HTML/script
    let safe = validator.stripLow(text, true);  // remove control chars
    safe = validator.escape(safe);              // escapa <, >, &, ", '
    safe = safe.trim();

    if (safe.length === 0) {
        throw new Error('Comentário não pode estar vazio após sanitização.');
    }
    if (safe.length > 255) {
        throw new Error('Comentário excede 255 caracteres.');
    }

    return safe;
}

// ----------------------------------------------------------------
// VULN-03 — Headers HTTP de segurança com Helmet
// Use como middleware no Express: app.use(securityHeaders())
// ----------------------------------------------------------------
function securityHeaders() {
    return helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc:  ["'self'"],
                styleSrc:   ["'self'", "'unsafe-inline'"],
                imgSrc:     ["'self'", "data:"],
                objectSrc:  ["'none'"],
                upgradeInsecureRequests: [],
            },
        },
        hsts: { maxAge: 31536000, includeSubDomains: true },
        frameguard:       { action: 'deny' },
        noSniff:          true,
        xssFilter:        true,
    });
}

module.exports = { hashPassword, verifyPassword, sanitizeComment, securityHeaders };
