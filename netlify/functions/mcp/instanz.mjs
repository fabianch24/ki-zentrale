// Gemeinsame Instanz für die Funktionen „mcp“ und „gemini-arbeiter“; ursprünglich: Netlify-Funktion „mcp“: der Claude-Anschluss der KI-Zentrale (MCP-Server mit OAuth). Die Logik steht in anschluss.mjs,
// die Modelle, Unterlagen und Regeln kommen aus dem Kern der KI-Zentrale (../ki). Adresse für Claude: <Website>/mcp
import material from "../../../kern/material.mjs";
import projekt from "../../../kern/projekt.mjs";
import plugins from "../../../kern/plugins/index.mjs";
import { erstelle } from "../../../kern/kern.mjs";
import { erstelleAnschluss } from "./anschluss.mjs";

// Öffentliche Firebase-Kennung der Website (dieselbe wie in src/cloud.json; tests/anschluss_test.mjs prüft das).
export const FIREBASE = {"apiKey": "AIzaSyA2RDFBhYB7TRuGvPVbT-yW67BZLd4Prj8", "authDomain": "prufungstrainer.firebaseapp.com", "projectId": "prufungstrainer", "storageBucket": "prufungstrainer.firebasestorage.app", "messagingSenderId": "464367447614", "appId": "1:464367447614:web:25a9c87901c0015eaaeb6f"};
const env = (k) => (globalThis.Netlify && globalThis.Netlify.env ? globalThis.Netlify.env.get(k) : undefined) ?? process.env[k];
// Jede Anfrage ohne eigene Zeitgrenze bekommt 25 Sekunden (ab 16.12.2026), damit eine hängende Gegenstelle nicht die ganze Funktion blockiert.
const holen = (u, o = {}) => fetch(u, o && o.signal ? o : { ...(o || {}), signal: AbortSignal.timeout(25000) });
// Privater Speicher (Netlify Blobs, Free): hält nur den gemerkten Zugang für den Gemini-Arbeiter.
const speicher = { async lies(k) { const { getStore } = await import("@netlify/blobs"); return (await getStore("ki-zentrale").get(k)) || null; }, async schreib(k, v) { const { getStore } = await import("@netlify/blobs"); await getStore("ki-zentrale").set(k, v); } };
export const anschluss = erstelleAnschluss({ speicher, env, holen, zentrale: erstelle({ env, fetch: holen, material, projekt, plugins }), material, projekt, firebase: FIREBASE });

