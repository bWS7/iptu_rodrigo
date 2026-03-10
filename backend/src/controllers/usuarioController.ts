import { Request, Response } from "express";
import db from "../database";
import bcrypt from "bcrypt";

const SALT_ROUNDS = 12;

// VULN-02 CORRIGIDA: busca usuário por email, compara senha com bcrypt
export const login = async (req: Request, res: Response) => {
    const { email, password } = req.body;

    try {
        // Parametrizado — sem concatenação de string na query
        const result = await db.query(
            "SELECT * FROM usuario WHERE email = $1",
            [email]
        );

        if (!result.rowCount || result.rowCount === 0) {
            return res.status(401).json({ success: false, message: "Falha no login" });
        }

        const usuario = result.rows[0];

        // Compara a senha informada com o hash armazenado
        const senhaCorreta = await bcrypt.compare(password, usuario.senha);

        if (senhaCorreta) {
            res.json({ success: true, user: usuario });
        } else {
            res.status(401).json({ success: false, message: "Falha no login" });
        }
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

// VULN-02 CORRIGIDA: senha hasheada com bcrypt antes de persistir
export const novoLogin = async (req: Request, res: Response) => {
    const { email, password, nome } = req.body;

    try {
        const nomeNormalizado = normalizarNome(nome);

        // Parametrizado
        const iptuResult = await db.query(
            "SELECT * FROM iptu WHERE nome = $1",
            [nomeNormalizado]
        );

        if (!iptuResult.rowCount || iptuResult.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: `Nome '${nome}' não encontrado no cadastro de munícipes`,
            });
        }

        // Gera o hash antes de salvar — nunca persiste a senha em texto simples
        const hashSenha = await bcrypt.hash(password, SALT_ROUNDS);

        const result = await db.query(
            "INSERT INTO usuario (email, senha, nome, tipo_usuario_id) VALUES ($1, $2, $3, 3)",
            [email, hashSenha, nome]
        );

        // Busca o id do usuário recém-criado apenas pelo email
        const resultIdUsuario = await db.query(
            "SELECT id FROM usuario WHERE email = $1",
            [email]
        );

        const resultUpdate = await db.query(
            "UPDATE iptu SET usuario_id = $1 WHERE nome = $2",
            [resultIdUsuario.rows[0].id, nomeNormalizado]
        );

        if (
            result.rowCount && result.rowCount > 0 &&
            resultUpdate.rowCount && resultUpdate.rowCount > 0
        ) {
            res.json({ success: true, user: result.rows[0] });
        } else {
            res.status(401).json({ success: false, message: "Falha no cadastro" });
        }
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const atualizarIptu = async (req: Request, res: Response) => {
    const { usuarioId, novoValor } = req.body;

    try {
        await db.query(
            "UPDATE iptu SET valor = $1 WHERE usuario_id = $2",
            [novoValor, usuarioId]
        );
        res.json({ message: "IPTU atualizado" });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const getIptuPorIdUsuario = async (req: Request, res: Response) => {
    const { usuarioId } = req.body;

    try {
        const result = await db.query(
            "SELECT * FROM iptu WHERE usuario_id = $1",
            [usuarioId]
        );
        res.json({ iptu: result.rows });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export function normalizarNome(nome: string): string {
    return nome
        .normalize("NFD")           // separa letra do acento
        .replace(/[\u0300-\u036f]/g, "") // remove os acentos
        .toUpperCase()              // deixa tudo maiúsculo
        .trim();                    // remove espaços extras
}