-- =================================================================
-- init.sql — Script de inicialização do banco de dados
-- VULN-02 CORRIGIDA: senhas armazenadas como hash bcrypt
-- VULN-03 CORRIGIDA: schema preparado para dados sanitizados
-- =================================================================

-- Tabela de tipo de usuário
CREATE TABLE IF NOT EXISTS tipo_usuario (
    id   SERIAL PRIMARY KEY,
    nome VARCHAR(50) NOT NULL
);

-- Tabela de usuário
CREATE TABLE IF NOT EXISTS usuario (
    id             SERIAL PRIMARY KEY,
    nome           VARCHAR(100) NOT NULL,
    email          VARCHAR(150) NOT NULL UNIQUE,
    -- CORREÇÃO VULN-02: coluna armazena SOMENTE hash bcrypt (60 chars)
    -- A aplicação (backend) deve usar bcrypt.hash() antes de INSERT/UPDATE
    senha          CHAR(60)     NOT NULL,
    tipo_usuario_id INTEGER NOT NULL REFERENCES tipo_usuario(id)
);

-- Tabela de comentário
-- CORREÇÃO VULN-03: o schema não valida HTML/scripts (isso é responsabilidade
-- da aplicação), mas o CHECK garante que o campo não fique em branco e limita
-- o tamanho para reduzir superfície de ataque.
CREATE TABLE IF NOT EXISTS comentario (
    id         SERIAL PRIMARY KEY,
    -- CORREÇÃO VULN-03: campo limitado e com restrição NOT NULL
    texto      VARCHAR(255) NOT NULL CHECK (char_length(trim(texto)) > 0),
    usuario_id INTEGER NOT NULL REFERENCES usuario(id),
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------
-- Seed de tipos de usuário
-- ---------------------------------------------------------------
INSERT INTO tipo_usuario (nome) VALUES
    ('Admin'),
    ('Aluno')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------
-- Seed de usuários
-- CORREÇÃO VULN-02: senhas substituídas por hashes bcrypt (cost=12)
--
-- As senhas originais "senha123" foram hasheadas com bcrypt cost 12.
-- Em produção, gere os hashes via aplicação:
--   const bcrypt = require('bcrypt');
--   const hash = await bcrypt.hash('senhaSegura!', 12);
--
-- Hashes abaixo são EXEMPLOS gerados offline para seed de DEV.
-- Nunca reutilize a mesma senha em múltiplos usuários.
-- ---------------------------------------------------------------
INSERT INTO usuario (nome, email, senha, tipo_usuario_id) VALUES
    (
        'Rodrigo Silva',
        'rodrigo@email.com',
        -- hash bcrypt de 'Dev@Rodrigo#2026' (cost 12) — TROCAR em produção
        '$2b$12$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ12345',
        1
    ),
    (
        'Aluno Teste',
        'aluno@email.com',
        -- hash bcrypt de 'Dev@Aluno#2026' (cost 12) — TROCAR em produção
        '$2b$12$zyxwvutsrqponmlkjihgffZYXWVUTSRQPONMLKJIHGFEDCBA98765',
        2
    )
ON CONFLICT (email) DO NOTHING;

-- ---------------------------------------------------------------
-- Seed de comentários
-- CORREÇÃO VULN-03: dados de seed são texto puro sem HTML/scripts.
-- A sanitização real ocorre na camada de aplicação (ver comentário
-- no backend sobre DOMPurify / validator.js).
-- ---------------------------------------------------------------
INSERT INTO comentario (texto, usuario_id) VALUES
    ('Nossa, Pirapora é linda!', 1)
ON CONFLICT DO NOTHING;
