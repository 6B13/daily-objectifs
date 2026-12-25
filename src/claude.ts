import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

const Food = z.object({
  name: z.string(),
  portion: z.string(),
  kcal: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  score: z.enum(["A", "B", "C", "D", "E"]),
  verdict: z.string(),
});
export type FoodResult = z.infer<typeof Food>;

const SYSTEM =
  "Tu es un nutritionniste. On te donne un aliment ou un repas (description, photo d'assiette, photo de produit ou d'étiquette avec tableau nutritionnel). " +
  "Estime les valeurs pour la portion décrite ou visible, sinon pour une portion habituelle. Si un tableau nutritionnel est lisible, utilise ses valeurs. " +
  "Donne une note de qualité nutritionnelle de A (excellent) à E (à limiter), dans l'esprit d'un Nutri-Score. " +
  "name : nom court en français. portion : portion estimée. kcal, protein, carbs, fat : nombres entiers (grammes pour les macros). " +
  "verdict : une phrase en français, positive et concrète, avec un conseil.";

export class AnalyzeError extends Error {
  constructor(public code: "auth" | "rate" | "refusal" | "network" | "format", message: string) {
    super(message);
  }
}

export async function analyzeFood(
  apiKey: string,
  text: string,
  image?: { base64: string; mediaType: "image/jpeg" | "image/png" | "image/webp" },
): Promise<FoodResult> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const content: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
  if (image) content.push({ type: "image", source: { type: "base64", media_type: image.mediaType, data: image.base64 } });
  content.push({ type: "text", text: text ? `Aliment ou repas : ${text}` : "Analyse l'aliment ou le repas sur la photo." });
  try {
    const res = await client.beta.messages.parse({
      model: "claude-opus-5-6",
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(Food) },
      system: SYSTEM,
      messages: [{ role: "user", content }],
    });
    if (res.stop_reason === "refusal") throw new AnalyzeError("refusal", "Analyse refusée.");
    if (res.stop_reason !== "end_turn" || !res.parsed_output) throw new AnalyzeError("format", String(res.stop_reason));
    return res.parsed_output;
  } catch (e) {
    if (e instanceof AnalyzeError) throw e;
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new AnalyzeError("auth", "Clé invalide.");
    if (e instanceof Anthropic.RateLimitError) throw new AnalyzeError("rate", "Trop de demandes.");
    if (e instanceof Anthropic.APIConnectionError) throw new AnalyzeError("network", "Pas de connexion.");
    throw new AnalyzeError("format", e instanceof Error ? e.message : "Erreur");
  }
}
