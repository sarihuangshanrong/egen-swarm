// Magpie preserves the provider's spelling in its usage export.
export const routes = {
  zhipu: { model: "zhipu/glm-5.3-flash", served: "glm-5.3-flash" },
  zcode: { model: "zcode/GLM-5.3-Flash", served: "GLM-5.3-Flash" },
} as const;
export type MagpieProvider = keyof typeof routes;

export function matchesRoute(row: Record<string, string>, provider: MagpieProvider) {
  return row.provider === provider && row.requested_model === routes[provider].model
    && row.served_model === routes[provider].served && row.status === "200" && row.swapped === "false";
}
