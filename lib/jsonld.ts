type JsonObject = Record<string, unknown>;

const requiredByType: Record<string, string[]> = {
  Course: ["name", "provider"],
  LocalBusiness: ["name", "url", "address"],
  Organization: ["name"],
  PostalAddress: ["addressLocality", "addressRegion"]
};

export function validateJsonLd(jsonLd: unknown): string[] {
  if (!isObject(jsonLd) && !Array.isArray(jsonLd)) {
    return ["JSON-LD root must be an object or array."];
  }

  const nodes = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
  const flags: string[] = [];

  nodes.forEach((node, index) => {
    if (!isObject(node)) {
      flags.push(`Node ${index + 1} is not an object.`);
      return;
    }

    validateNode(node, `Node ${index + 1}`, flags);
  });

  return flags;
}

function validateNode(node: JsonObject, label: string, flags: string[]) {
  const type = node["@type"];

  if (!type || typeof type !== "string") {
    flags.push(`${label} is missing @type.`);
  }

  if (type && typeof type === "string") {
    const requiredFields = requiredByType[type] ?? ["name"];
    requiredFields.forEach((field) => {
      if (node[field] === undefined || node[field] === "") {
        flags.push(`${label} ${type} is missing required field "${field}".`);
      }
    });
  }

  if ("address" in node && !isObject(node.address)) {
    flags.push(`${label} address must be a structured object.`);
  }

  if ("provider" in node && !isObject(node.provider)) {
    flags.push(`${label} provider must be a structured object.`);
  }

  Object.entries(node).forEach(([key, value]) => {
    if (key === "address" || key === "provider") {
      if (isObject(value)) {
        validateNode(value, `${label}.${key}`, flags);
      }
    }
  });
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
