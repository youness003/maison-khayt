import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

import { hashPassword } from "../src/lib/password";

const FILE = ".env.local";
const MIN_LENGTH = 12;

/** Lit une ligne sans l'afficher. */
function askSecret(question: string) {
  return new Promise<string>((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    let value = "";
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          return resolve(value);
        }
        if (char === "\u0003") process.exit(130);
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    };
    stdin.on("data", onData);
  });
}

function save(values: Record<string, string>) {
  const lines = existsSync(FILE) ? readFileSync(FILE, "utf8").split(/\r?\n/) : [];
  for (const [name, value] of Object.entries(values)) {
    const line = `${name}="${value}"`;
    const index = lines.findIndex((l) => l.startsWith(`${name}=`));
    if (index >= 0) lines[index] = line;
    else lines.push(line);
  }
  writeFileSync(FILE, `${lines.join("\n").trimEnd()}\n`);
}

async function main() {
  if (!process.stdin.isTTY) {
    console.error("Lancez cette commande dans un vrai terminal (CMD) : npm run admin:setup");
    process.exit(1);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const email = (await rl.question("E-mail de l'administrateur : ")).trim().toLowerCase();
  rl.close();
  if (!/^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/.test(email)) {
    console.error("Cet e-mail n'est pas valide. Rien n'a été enregistré.");
    process.exit(1);
  }
  const password = await askSecret(`Mot de passe (${MIN_LENGTH} caractères au moins, rien ne s'affiche) : `);
  if (password.length < MIN_LENGTH) {
    console.error("Mot de passe trop court. Rien n'a été enregistré.");
    process.exit(1);
  }
  if ((await askSecret("Le même, une deuxième fois : ")) !== password) {
    console.error("Les deux mots de passe sont différents. Rien n'a été enregistré.");
    process.exit(1);
  }
  save({
    ADMIN_EMAIL: email,
    ADMIN_PASSWORD_HASH: await hashPassword(password),
    // Un nouveau secret ferme les sessions déjà ouvertes.
    SESSION_SECRET: randomBytes(32).toString("base64url"),
  });
  console.log(`C'est fait : trois valeurs enregistrées dans ${FILE}. Aucune n'est affichée ici.`);
}

void main();
