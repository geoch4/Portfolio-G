"use client";
import { sendContact } from "@/app/public-actions";
import PublicForm from "./PublicForm";

export default function ContactForm() {
  return (
    <div style={{ marginTop: 56 }}>
      <h3 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-.035em", marginBottom: 18 }}>Skriv till mig</h3>
      <PublicForm action={sendContact} button="Skicka" />
    </div>
  );
}
