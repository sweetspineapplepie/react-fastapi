export function getApiErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = error.response;
    if (
      typeof response === "object" &&
      response !== null &&
      "data" in response
    ) {
      const data = response.data;
      if (
        typeof data === "object" &&
        data !== null &&
        "detail" in data
      ) {
        if (typeof data.detail === "string" && data.detail) {
          return data.detail;
        }
        if (Array.isArray(data.detail)) {
          const messages = data.detail.flatMap((item) =>
            typeof item === "object" &&
            item !== null &&
            "msg" in item &&
            typeof item.msg === "string"
              ? [item.msg]
              : [],
          );
          if (messages.length > 0) return messages.join("\n");
        }
      }
      if (
        typeof data === "object" &&
        data !== null &&
        "message" in data &&
        typeof data.message === "string" &&
        data.message
      ) {
        return data.message;
      }
    }
  }
  return error instanceof Error ? error.message : "Something went wrong";
}
