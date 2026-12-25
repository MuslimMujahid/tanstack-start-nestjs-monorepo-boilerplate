import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { describe, expect, it } from "vitest";
import { toApiError } from "./api";

function responseError(status: number, data: unknown) {
  const config = {} as InternalAxiosRequestConfig;

  return new AxiosError(
    `Request failed with status code ${status}`,
    AxiosError.ERR_BAD_RESPONSE,
    config,
    undefined,
    { status, statusText: "", headers: {}, config, data },
  );
}

describe("toApiError", () => {
  it("shows the message the backend sent", () => {
    const error = responseError(409, {
      error: { code: "CONFLICT", message: "Title is taken", details: {} },
    });

    expect(toApiError(error, "Could not save").message).toBe("Title is taken");
  });

  it("copes with an error page that did not come from the backend", () => {
    const error = responseError(502, "<html>Bad Gateway</html>");

    expect(toApiError(error, "Could not save").message).toBe(
      "Request failed with status code 502",
    );
  });
});
