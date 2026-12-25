import {
  environmentManager,
  QueryClientProvider,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import { act, render, renderHook, screen } from "@testing-library/react";
import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "./query-client";

/** Longer than all retries together, which wait 1, 2 and 4 seconds. */
const ALL_RETRIES_MS = 10_000;

function createWrapper() {
  const queryClient = createQueryClient();

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

/** The error Axios throws when the backend answers with this status. */
function httpError(status: number) {
  const config = {} as InternalAxiosRequestConfig;

  return new AxiosError(
    `Request failed with status code ${status}`,
    status < 500 ? AxiosError.ERR_BAD_REQUEST : AxiosError.ERR_BAD_RESPONSE,
    config,
    undefined,
    { status, statusText: "", headers: {}, config, data: {} },
  );
}

const networkError = new AxiosError("Network Error", AxiosError.ERR_NETWORK);
const timeoutError = new AxiosError("Too slow", AxiosError.ECONNABORTED);

async function countAttempts(error: Error) {
  const request = vi.fn(() => Promise.reject(error));

  renderHook(() => useQuery({ queryKey: ["notes"], queryFn: request }), {
    wrapper: createWrapper(),
  });

  await act(() => vi.advanceTimersByTimeAsync(ALL_RETRIES_MS));

  return request.mock.calls.length;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  environmentManager.setIsServer(() => false);
});

describe("failed queries", () => {
  it.each([
    ["the server fails", httpError(500)],
    ["the server is rate limiting", httpError(429)],
    ["the network is down", networkError],
  ])("are tried 4 times when %s", async (_, error) => {
    await expect(countAttempts(error)).resolves.toBe(4);
  });

  it.each([
    ["the user is signed out", httpError(401)],
    ["the record does not exist", httpError(404)],
    ["the request timed out", timeoutError],
  ])("are tried once when %s", async (_, error) => {
    await expect(countAttempts(error)).resolves.toBe(1);
  });

  it("are tried once while rendering on the server", async () => {
    environmentManager.setIsServer(() => true);

    const error = httpError(500);
    const request = vi.fn(() => Promise.reject(error));

    const result = expect(
      createQueryClient().fetchQuery({ queryKey: ["notes"], queryFn: request }),
    ).rejects.toBe(error);

    await vi.advanceTimersByTimeAsync(ALL_RETRIES_MS);
    await result;

    expect(request).toHaveBeenCalledTimes(1);
  });
});

describe("a mutation", () => {
  it("refreshes the queries named in its meta", async () => {
    const notes = ["First"];

    function Notes() {
      const { data } = useQuery({
        queryKey: ["notes"],
        queryFn: () => Promise.resolve([...notes]),
      });

      const { mutate } = useMutation({
        mutationFn: (title: string) => Promise.resolve(notes.push(title)),
        meta: { invalidateQueries: [["notes"]] },
      });

      return (
        <button onClick={() => mutate("Second")}>{data?.join(", ")}</button>
      );
    }

    render(<Notes />, { wrapper: createWrapper() });
    await act(() => vi.advanceTimersByTimeAsync(0));
    screen.getByRole("button", { name: "First" }).click();
    await act(() => vi.advanceTimersByTimeAsync(0));

    expect(screen.getByRole("button").textContent).toBe("First, Second");
  });
});
