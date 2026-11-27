import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { computeNextAnticlockwiseRotation, SPHERE_VISUAL_SCALE } from "../components/visualization/NeuralSphere";

function mockJsonResponse(data: unknown, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
    headers: new Headers(),
  } as Response);
}

describe("NeuralSphere anticlockwise rotation", () => {
  it("strictly increments +Z rotation for anticlockwise front-facing motion", () => {
    const z0 = 0;
    const z1 = computeNextAnticlockwiseRotation(z0, 0.016, 0.14);
    const z2 = computeNextAnticlockwiseRotation(z1, 0.016, 0.14);
    expect(z1).toBeGreaterThan(z0);
    expect(z2).toBeGreaterThan(z1);
    // Negative speed input still produces anticlockwise (+Z) motion
    const z3 = computeNextAnticlockwiseRotation(z2, 0.016, -0.2);
    expect(z3).toBeGreaterThan(z2);
  });
});

describe("Marketing Agentic AI Command Center", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads dashboard with real status, anticlockwise sphere, and empty states", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.endsWith("/status")) {
        return mockJsonResponse({
          status: "ok",
          gemini: { provider: "gemini", model: "gemini-2.5-flash", configured: false, vertexai: false },
          storage: {
            backend: "json",
            counts: {
              complaints: 0,
              posts: 0,
              leads: 0,
              emails: 0,
              campaigns: 0,
              personas: 0,
              crm_segments: 0,
              has_business_profile: false,
            },
          },
          agents: [
            { id: "complaints", name: "Complaints Agent", available: false },
            { id: "posting", name: "Content / Posting Agent", available: false },
            { id: "funnel", name: "Funnel Agent", available: false },
            { id: "audience_research", name: "Audience Research", available: true },
          ],
        });
      }
      if (url.endsWith("/profile")) return mockJsonResponse({ detail: "No business profile" }, 404);
      return mockJsonResponse([]);
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/SYS: ONLINE/i)).toBeInTheDocument();
    });

    const sphere = screen.getByTestId("neural-sphere");
    expect(sphere).toHaveAttribute("data-rotation-direction", "anticlockwise");
    expect(sphere).toHaveAttribute("data-sphere-scale", "0.48");
    expect(SPHERE_VISUAL_SCALE).toBe(0.48);
    expect(sphere).toHaveAttribute("data-agent-state", "idle");
    expect(screen.getByText(/Saved campaigns: 0/i)).toBeInTheDocument();
    expect(screen.getByText(/No executions in this session/i)).toBeInTheDocument();
    expect(screen.getByText(/LinkedIn Post Generation/i)).toBeInTheDocument();
    expect(screen.getByText(/Marketing Professionals \(Demo\)/i)).toBeInTheDocument();
    expect(screen.getByText(/E\. System Status/i)).toBeInTheDocument();
  });

  it("renders error banner when backend is unreachable", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Connection refused"));
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Backend API unavailable/i)).toBeInTheDocument();
    });
  });

  it("navigates to Content Studio and generates content via /chat", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      if (url.endsWith("/status")) {
        return mockJsonResponse({
          status: "ok",
          gemini: { provider: "gemini", model: "gemini-2.5-flash", configured: true, vertexai: false },
          storage: {
            backend: "json",
            counts: {
              complaints: 0,
              posts: 0,
              leads: 0,
              emails: 0,
              campaigns: 0,
              personas: 0,
              crm_segments: 0,
              has_business_profile: false,
            },
          },
          agents: [],
        });
      }
      if (url.endsWith("/chat") && init?.method === "POST") {
        return mockJsonResponse({ reply: "Generated LinkedIn launch post.", intent: "posting" });
      }
      if (url.endsWith("/profile")) return mockJsonResponse({}, 404);
      return mockJsonResponse([]);
    });

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Content Studio" }));

    const topicInput = screen.getByLabelText(/Topic or Campaign Objective/i);
    fireEvent.change(topicInput, { target: { value: "Announce Q4 launch" } });
    fireEvent.click(screen.getByRole("button", { name: /Generate Content/i }));

    await waitFor(() => {
      expect(screen.getByDisplayValue("Generated LinkedIn launch post.")).toBeInTheDocument();
    });
  });
});
