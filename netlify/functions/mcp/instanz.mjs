// Gemeinsame Instanz für die Funktionen „mcp“ und „gemini-arbeiter“; ursprünglich: Netlify-Funktion „mcp“: der Claude-Anschluss der KI-Zentrale (MCP-Server mit OAuth). Die Logik steht in anschluss.mjs,
// die Modelle, Unterlagen und Regeln kommen aus dem Kern der KI-Zentrale (../ki). Adresse für Claude: <Website>/mcp
import material from "../../../kern/material.mjs";
import projekt from "../../../kern/projekt.mjs";
import plugins from "../../../kern/plugins/index.mjs";
import { erstelle } from "../../../kern/kern.mjs";
import { erstelleAnschluss } from "./anschluss.mjs";

// Öffentliche Firebase-Kennung der Website (dieselbe wie in src/cloud.json; tests/anschluss_test.mjs prüft das).
export const FIREBASE = {"apiKey": "AIzaSyDi5UpfoQOXfQA0WabKzNNcrpKCV6z5wQE", "authDomain": "ki-zentrale-e6dc0.firebaseapp.com", "projectId": "ki-zentrale-e6dc0", "storageBucket": "ki-zentrale-e6dc0.firebasestorage.app", "messagingSenderId": "336790776667", "appId": "1:336790776667:web:48a6c636737ae1b954087e"};
const env = (k) => (globalThis.Netlify && globalThis.Netlify.env ? globalThis.Netlify.env.get(k) : undefined) ?? process.env[k];
// Jede Anfrage ohne eigene Zeitgrenze bekommt 25 Sekunden (ab 16.12.2026), damit eine hängende Gegenstelle nicht die ganze Funktion blockiert.
const holen = (u, o = {}) => fetch(u, o && o.signal ? o : { ...(o || {}), signal: AbortSignal.timeout(25000) });
// Privater Speicher (Netlify Blobs, Free): gemerkter Zugang für den Gemini-Arbeiter, Zwischenspeicher, Sicherungen, verschlüsselter Google-Zugang für Skripte.
// stark = sofort den neuesten Stand lesen (sonst kann ein gerade gespeicherter Wert bis zu einer Minute fehlen).
const speicher = { async lies(k, stark) { const { getStore } = await import("@netlify/blobs"); if (stark) { try { return (await getStore({ name: "ki-zentrale", consistency: "strong" }).get(k)) || null; } catch (e) { /* hier nicht möglich: normal lesen */ } } return (await getStore("ki-zentrale").get(k)) || null; }, async schreib(k, v) { const { getStore } = await import("@netlify/blobs"); await getStore("ki-zentrale").set(k, v); } };
export const anschluss = erstelleAnschluss({ speicher, env, holen, zentrale: erstelle({ env, fetch: holen, material, projekt, plugins }), material, projekt, firebase: FIREBASE });

