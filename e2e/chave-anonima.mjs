// Imprime a chave anônima de teste (JWT HS256 assinado com o segredo do servidor falso).
import crypto from "node:crypto";
const SEGREDO = process.env.SEGREDO_JWT ?? "segredo-de-teste-com-mais-de-32-caracteres";
const b = (x) => Buffer.from(x).toString("base64url");
const cab = b(JSON.stringify({ alg: "HS256", typ: "JWT" }));
const corpo = b(JSON.stringify({ role: "anon", iss: "supabase", iat: 1700000000, exp: 2100000000 }));
console.log(`${cab}.${corpo}.${crypto.createHmac("sha256", SEGREDO).update(`${cab}.${corpo}`).digest("base64url")}`);
