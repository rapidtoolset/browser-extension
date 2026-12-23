import { vi } from "vitest";

/** A stand-in for the website's public API, with one account. */
export class FakeWebsite {
  /** The account's token, or null once it's revoked */
  token: string | null = "token";
  /** The account's bookmarks, by alias */
  bookmarks: string[] = [];
  /** The requests so far, e.g. "GET bookmarks" */
  requests: string[] = [];
  /** The aliases of each request adding bookmarks */
  added: string[][] = [];
  /** Requests that get no answer, as when offline, e.g. "POST bookmarks" */
  unreachable = new Set<string>();
  /** Requests answered only once these resolve */
  waits = new Map<string, Promise<void>>();

  constructor() {
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) =>
      this.answer(url, init),
    );
  }

  private async answer(url: string, init: RequestInit = {}): Promise<Response> {
    const path = new URL(url).pathname.replace("/api/public/", "");
    const request = `${init.method ?? "GET"} ${path}`;
    this.requests.push(request);
    const headers = new Headers(init.headers);
    const allowed = headers.get("Authorization") === `Bearer ${this.token}`;
    // What the account has as the request arrives, not when it's answered
    const bookmarks = this.bookmarks.map((alias) => ({
      alias,
      name: `${alias} name`,
      description: `${alias} description`,
    }));
    await this.waits.get(request);
    if (this.unreachable.has(request) || this.unreachable.has("*")) {
      throw new TypeError("Failed to fetch");
    }

    if (!allowed) return new Response(null, { status: 401 });
    const body = init.body ? JSON.parse(init.body as string) : {};
    switch (request) {
      case "GET user":
        return Response.json({ data: { name: "Name", email: "a@b.c" } });
      case "GET bookmarks":
        return Response.json({ data: { bookmarks } });
      case "POST bookmarks":
        // As on the website
        if (body.aliases.length > 200) return new Response("", { status: 400 });
        this.added.push(body.aliases);
        this.bookmarks = [...new Set([...this.bookmarks, ...body.aliases])];
        return Response.json({ data: {} });
      case "DELETE bookmarks":
        this.bookmarks = this.bookmarks.filter((a) => a !== body.alias);
        return Response.json({ data: {} });
      case "DELETE token":
        this.token = null;
        return Response.json({ data: {} });
      default:
        return new Response("", { status: 404 });
    }
  }
}
