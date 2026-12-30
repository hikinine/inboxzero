import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('E-mail inválido.'),
  password: z.string().min(8, 'A senha precisa de pelo menos 8 caracteres.').max(200),
  name: z.string().max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
});

export const createKeySchema = z.object({
  name: z.string().trim().min(1).max(60),
});
