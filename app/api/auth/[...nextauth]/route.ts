// Única API route propia del proyecto: la exige Auth.js.
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
