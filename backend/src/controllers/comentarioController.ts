import { Request, Response } from "express";
import db from "../database";
import validator from "validator";

export const criarComentario = async (req: Request, res: Response) => {
    const { texto, usuarioId } = req.body;

    // VULN-03 CORRIGIDA: sanitização antes de persistir
    const textoSeguro = validator.escape(validator.stripLow(String(texto), true)).trim();

    if (!textoSeguro || textoSeguro.length === 0) {
        return res.status(400).json({ error: "Comentário inválido." });
    }
    if (textoSeguro.length > 255) {
        return res.status(400).json({ error: "Comentário excede 255 caracteres." });
    }

    const query = `INSERT INTO comentario (texto, usuario_id) VALUES ($1, $2)`;

    try {
        await db.query(query, [textoSeguro, usuarioId]);
        res.status(201).json({ message: "Comentário criado" });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};

export const listarComentarios = async (_req: Request, res: Response) => {
    try {
        const result = await db.query("SELECT * FROM comentario");
        res.json(result.rows);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};